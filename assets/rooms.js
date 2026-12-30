/* Open rooms: the list on the start screen of Gwibble, Gwabble and Gwibbage.
   While a room is open, its host's browser announces it on a Supabase Realtime "presence" channel, the same way
   the hub shows who's online. Nothing is stored: when the host leaves, the room disappears by itself.
   A room is either open (its code is announced, so anyone can join with one click) or code only (it's listed,
   but the code is not sent, so you have to be told it). */
(function () {
  if (window.GRooms) return;
  const SJS = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/dist/umd/supabase.js';
  const CHANNEL = 'gweeban-rooms', OPEN_KEY = 'gweeba-room-open';
  const here = document.currentScript ? document.currentScript.src.replace(/rooms\.js.*$/, '') : 'assets/';
  const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
  const el = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props || {}); kids.forEach(k => k != null && e.append(k)); return e; };
  let open = store.get(OPEN_KEY) !== '0';
  let cfg = null, hostInfo = null, box = null, note = '';
  let client = null, chan = null, live = false, failed = false, starting = false, sig = '', idle = 0, retryAt = 0, drawn = '';
  const key = Math.random().toString(36).slice(2) + Date.now().toString(36);

  const css = `
.rl-slot{position:relative}
.rl{background:#2b2d31;border-radius:12px;padding:14px;box-shadow:0 8px 24px rgba(0,0,0,.25);text-align:left}
.rl h2{margin:0 0 8px;font-size:16px;font-weight:700;color:#f2f3f5;line-height:1.3}
.rl-rows{display:flex;flex-direction:column;gap:6px;max-height:300px;overflow-y:auto}
.rl-row{display:flex;align-items:center;gap:10px;background:#383a40;border-radius:8px;padding:7px 8px}
.rl-row img{width:36px;height:36px;object-fit:contain;flex:none}
.rl-row div{flex:1;min-width:0}
.rl-row b{display:block;color:#f2f3f5;font-weight:700;font-size:15px;line-height:1.3;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rl-row small{display:block;color:#b0b5bd;font-size:13px;line-height:1.3}
.rl-row button{flex:none;min-height:36px;padding:5px 14px;font-size:14px;border-radius:8px;border:0;background:#1f8f4e;color:#fff;font-weight:600}
.rl-row button:hover{background:#1a7a42}
.rl-row button.rl-code{background:#4e5058}.rl-row button.rl-code:hover{background:#6d6f78}
.rl-row button:disabled{opacity:.5;cursor:default}
.rl-row em{font-style:normal;font-weight:600;font-size:14px;color:#a3a9b3;padding:0 6px;flex:none}
.rl p{margin:0;color:#a3a9b3;font-size:14px;line-height:1.4}
.rl p.rl-note{color:#ffd75e;font-weight:600;margin-top:8px}
@media(min-width:1080px){.rl-slot{height:0;margin-bottom:-12px;z-index:1}.rl{position:absolute;left:calc(100% + 14px);top:0;width:300px}.rl-rows{max-height:480px}}
.rl-pick{display:grid;gap:6px;width:100%;max-width:300px;align-self:center;text-align:left}
#overlay .box .rl-pick{max-width:none}
.rl-pick>span{font-weight:600;font-size:15px}
.rl-pick>div{display:flex;background:#1e1f22;border-radius:9px;padding:3px;gap:3px}
.rl-pick button{flex:1;min-height:36px;padding:5px 8px;border:0;border-radius:7px;background:none;color:#a3a9b3;font-size:14px;font-weight:600}
.rl-pick button:hover{background:rgba(255,255,255,.05);color:#dbdee1}
.rl-pick button.on{background:#4e5058;color:#fff}
.rl-pick p{margin:0;font-size:13px;color:#a3a9b3}`;
  document.head.append(el('style', { textContent: css }));

  /* ---- connection: only while it's needed, so idle tabs don't use up the free plan ---- */
  const shown = () => { if (document.visibilityState !== 'visible') return false; try { const f = window.frameElement; if (f && !f.getClientRects().length) return false; } catch (e) {} return true; };
  const viewing = () => !!cfg && !hostInfo && cfg.active() && shown();
  function loadScript() { return new Promise((ok, no) => { if (window.supabase) return ok(); const s = el('script', { src: SJS, onload: ok, onerror: no }); document.head.append(s); }); }
  async function connect() {
    if (chan || starting || Date.now() < retryAt) return;
    if (!(window.GP && GP.config)) { failed = true; return draw(); }
    starting = true;
    try {
      await loadScript();
      client = window.supabase.createClient(GP.config.url, GP.config.key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'gweeba-rooms' } });
      const ch = chan = client.channel(CHANNEL, { config: { presence: { key } } });
      ch.on('presence', { event: 'sync' }, draw);
      ch.subscribe(st => {
        if (ch !== chan) return;
        if (st === 'SUBSCRIBED') { live = true; failed = false; sig = ''; announce(); }
        else if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT' || st === 'CLOSED') { live = false; failed = true; if (st === 'CLOSED') { disconnect(); retryAt = Date.now() + 5000; } }
        draw();
      });
    } catch (e) { failed = true; chan = null; retryAt = Date.now() + 15000; draw(); }
    starting = false;
  }
  function disconnect() { const c = client; client = chan = null; live = false; sig = ''; if (c) { try { c.removeAllChannels(); c.realtime.disconnect(); } catch (e) {} } }

  /* ---- hosting ---- */
  function payload() {
    const i = hostInfo && hostInfo(); if (!i) return null;
    const p = { g: cfg.game, n: String(i.name || 'Player').slice(0, 20), a: i.char, p: i.players, m: i.max || 0, s: i.playing ? 1 : 0, f: i.full ? 1 : 0, o: open ? 1 : 0, w: (i.away || []).slice(0, 6) };
    const b = window.GWager && GWager.label; if (b) p.b = b;      // the wager: ['pct' or 'coins', how much]
    if (open) p.c = i.code;            // a code-only room never sends its code
    return p;
  }
  async function announce() {
    if (!chan || !live || !hostInfo) return;
    const p = payload(), s = JSON.stringify(p); if (!p || s === sig) return; sig = s;
    try { const r = await chan.track(p); if (r && r !== 'ok') sig = ''; } catch (e) { sig = ''; }
  }

  /* ---- the list. Anything in it came from someone else's browser, so check every field ---- */
  function rooms() {
    const out = []; if (!chan || !live) return out;
    let st = {}; try { st = chan.presenceState(); } catch (e) {}
    for (const [k, arr] of Object.entries(st)) {
      const r = Array.isArray(arr) ? arr[arr.length - 1] : null;
      if (k === key || !r || r.g !== cfg.game || typeof r.n !== 'string' || !r.n.trim()) continue;
      const code = r.o && typeof r.c === 'string' && /^[A-Z0-9]{4,6}$/.test(r.c) ? r.c : '';
      out.push({ k, name: r.n.slice(0, 20), char: r.a, n: Math.max(1, Math.min(99, +r.p | 0)), max: Math.max(0, Math.min(99, +r.m | 0)), playing: !!r.s, full: !!r.f, code, bet: Array.isArray(r.b) && +r.b[1] > 0 && +r.b[1] <= 1e9 ? (r.b[0] === 'pct' ? Math.min(100, r.b[1] | 0) + '% wager' : r.b[0] === 'coins' ? (r.b[1] | 0).toLocaleString('en-US') + ' coin wager' : '') : '', away: Array.isArray(r.w) ? r.w.filter(x => typeof x === 'string').slice(0, 6) : [] });
    }
    return out.sort((a, b) => a.full - b.full || a.playing - b.playing || !a.code - !b.code || a.name.localeCompare(b.name)).slice(0, 40);
  }
  function draw() {
    if (!box || hostInfo) return;
    const list = rooms(), me = (cfg.name() || '').trim().toLowerCase(), k = JSON.stringify([list, live, failed, me, note]);
    if (k === drawn) return; drawn = k;
    const body = el('div', { className: 'rl-rows' });
    for (const r of list) {
      const back = me && r.away.some(w => w.trim().toLowerCase() === me), chars = (window.GP && GP.CHARS) || [];
      const count = r.max ? `${r.n} of ${r.max} players` : `${r.n} player${r.n === 1 ? '' : 's'}`;
      let act;
      if (r.full && !back) act = el('em', { textContent: 'Full' });
      else if (r.code) act = el('button', { type: 'button', textContent: back ? 'Rejoin' : 'Join', onclick: () => join(r.code) });
      else act = el('button', { type: 'button', className: 'rl-code', textContent: 'Enter code', onclick: () => { say(`Ask ${r.name} for the room code.`); cfg.askCode(); } });
      act.setAttribute('aria-label', `${act.textContent}: ${r.name}'s room`);
      body.append(el('div', { className: 'rl-row' }, el('img', { src: here + 'chars/' + (chars.includes(r.char) ? r.char : 'c01') + '.webp', alt: '' }),
        el('div', {}, el('b', { textContent: r.name + "'s room" }), el('small', { textContent: `${r.playing ? 'Playing' : 'Waiting to start'}, ${count}${r.bet ? ', ' + r.bet : ''}` })), act));
    }
    const focus = document.activeElement && box.contains(document.activeElement) ? document.activeElement.getAttribute('aria-label') : null;
    box.replaceChildren(el('h2', { textContent: 'Open rooms' }), list.length ? body : el('p', { textContent: live ? "No rooms right now. Create one and it'll show up here for everyone." : failed ? "Couldn't load the room list. You can still join with a code." : 'Looking for rooms…' }));
    if (note) box.append(el('p', { className: 'rl-note', textContent: note }));
    if (focus) [...box.querySelectorAll('button')].find(b => b.getAttribute('aria-label') === focus)?.focus();
  }
  let noteT = 0, joining = 0;
  function say(t) { note = t; clearTimeout(noteT); if (t) noteT = setTimeout(() => { note = ''; draw(); }, 6000); draw(); }
  function join(code) {
    if (Date.now() - joining < 2500) return;            // ignore double clicks
    if (!(cfg.name() || '').trim()) { say('Enter your name first, then join.'); return cfg.askName(); }
    joining = Date.now(); say(''); cfg.join(code);
  }

  const choose = v => { open = v; store.set(OPEN_KEY, v ? '1' : '0'); announce(); };
  window.GRooms = {
    /* game: 'gwibble' | 'gwabble' | 'gwibbage'. active(): is the start screen showing? name(): what's typed as their name.
       join(code), askName(), askCode(): what the buttons do. */
    init(o) {
      cfg = o; box = el('div', { className: 'rl' }); box.setAttribute('aria-live', 'polite'); o.slot.classList.add('rl-slot'); o.slot.append(box); draw();
      setInterval(tick, 1000); setTimeout(tick, 50);
    },
    /* info(): { code, name, char, players, max, playing, full, away: [names who dropped out] } */
    host(info) { hostInfo = info; tick(); },
    get open() { return open; },
    /* The open / code only choice for the host's lobby. row(cls) is a one-line version with a dropdown. */
    row(cls) {
      const s = el('select'); s.append(el('option', { value: '1', textContent: 'Anyone' }), el('option', { value: '0', textContent: 'Code only' }));
      s.value = open ? '1' : '0'; s.onchange = () => choose(s.value === '1');
      return el('label', { className: cls || '', title: 'Your room is listed on the start screen either way' }, 'Who can join', s);
    },
    picker() {
      const w = el('div', { className: 'rl-pick' }), seg = el('div'), p = el('p');
      const paint = () => { [...seg.children].forEach((b, i) => { const on = open === !i; b.className = on ? 'on' : ''; b.setAttribute('aria-pressed', on); }); p.textContent = open ? 'Your room is on the start screen and anyone can join it.' : 'Your room is on the start screen, but people need the code to join.'; };
      for (const [t, v] of [['Anyone', true], ['Code only', false]]) seg.append(el('button', { type: 'button', textContent: t, onclick: () => { choose(v); paint(); } }));
      paint(); w.append(el('span', { textContent: 'Who can join' }), seg, p); return w;
    },
    _rooms: rooms
  };
  function tick() {
    if (!cfg) return;
    if (hostInfo || viewing()) { idle = 0; if (!chan) connect(); else { announce(); draw(); } }
    else if (chan && ++idle > 10) disconnect();         // in someone's game, or the tab is in the background
  }
})();
