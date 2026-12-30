/* Wagers on multiplayer games: Gwibble, Gwabble and Gwibbage.
   The database holds the coins and pays them out (gweeban-wagers-setup.sql). This file shows the wager in the lobby,
   tells the database "I'm still here" while a game runs, and reports the result when it ends.
   A game calls GWager.init({ ... }) once, GWager.sync() whenever its state changes, and puts GWager.panel in its lobby and
   end screens and GWager.chip in its top bar. The host calls GWager.start() before starting a game. */
(function () {
  if (window.GWager) return;
  const COIN = '<svg class="wg-coin" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#b8860b"/><circle cx="12" cy="11.4" r="10.4" fill="#f5c542"/><circle cx="12" cy="11.6" r="7.9" fill="none" stroke="#b8860b" stroke-width="1.3"/><path d="M15.4 9.2a4 4 0 1 0 .5 3.6h-3.3" fill="none" stroke="#7a5200" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const css = `
.wg-coin{width:1.05em;height:1.05em;vertical-align:-.16em;flex:none}
.wg{display:grid;gap:8px;width:100%;max-width:340px;align-self:center;justify-self:center;margin:0 auto;text-align:left;font-size:15px;line-height:1.4;color:#dbdee1}
.wg:empty{display:none}
#overlay .box .wg{max-width:none}
.wg .wg-h{font-weight:600;font-size:15px}
.wg .wg-seg{display:flex;background:#1e1f22;border-radius:9px;padding:3px;gap:3px}
.wg .wg-seg button{flex:1;width:auto;min-width:0;margin:0;min-height:36px;padding:5px 6px;border:0;border-radius:7px;background:none;color:#a3a9b3;font-size:14px;font-weight:600;box-shadow:none}
.wg .wg-seg button:hover{background:rgba(255,255,255,.05);color:#dbdee1}
.wg .wg-seg button.on{background:#4e5058;color:#fff}
.wg .wg-amt{display:flex;align-items:center;gap:8px}
.wg .wg-amt input{flex:1;width:auto;min-width:0;margin:0;min-height:40px;padding:6px 10px;border-radius:8px;border:1px solid #4e5058;background:#1e1f22;color:#f2f3f5;font:600 16px Figtree,system-ui,sans-serif}
.wg p{margin:0;font-size:14px;color:#b0b5bd;text-align:left}
.wg p.wg-big{font-size:16px;font-weight:700;color:#f2f3f5}
.wg p.wg-err{color:#ffb4ae;font-weight:600}
.wg ul{list-style:none;margin:0;padding:0;display:grid;gap:3px;font-size:14px;font-weight:600;color:#dbdee1}
.wg li{display:flex;justify-content:space-between;gap:12px;margin:0;padding:0;background:none}
.wg li span:last-child{color:#a3a9b3;font-weight:600}.wg li .y{color:#7ee2a8!important}.wg li .n{color:#ffb4ae!important}
.wg .wg-go{width:100%;margin:0;min-height:44px;border:0;border-radius:8px;background:#c8930f;color:#1e1f22;font-weight:700;font-size:16px}
.wg .wg-go:hover{background:#dca51c}.wg .wg-go:disabled{opacity:.55}
.wg .wg-out{justify-self:start;width:auto;margin:0;min-height:32px;padding:3px 0;border:0;background:none;color:#a3a9b3;font-size:14px;font-weight:600;text-decoration:underline}
.wg .wg-res{background:#2a2c31;border:1px solid #6b5416;border-radius:10px;padding:12px 14px;display:grid;gap:6px}
.wg-chip{display:inline-flex;align-items:center;gap:5px;white-space:nowrap;font-weight:700;color:#f5c542}.wg-chip[hidden]{display:none!important}`;
  const el = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props || {}); kids.forEach(k => k != null && e.append(k)); return e; };
  document.head.append(el('style', { textContent: css }));

  const num = n => Number(n).toLocaleString('en-US'), UUID = /^[0-9a-f]{8}-[0-9a-f-]{27}$/i;
  const panel = el('div', { className: 'wg' }), chip = el('span', { className: 'wg-chip', hidden: true, title: 'The pot for this game' });
  panel.setAttribute('aria-live', 'polite');
  let A = null;                         // the game's side: see init()
  let id = null, st = null;             // the wager in this room, and what the database last said about it
  let done = null;                      // the last finished wager, shown until the next game starts
  let last = null, end = null, was = ''; // players when last seen playing; players at the final whistle; the phase before this one
  let pref = { mode: 'none', pct: 10, coins: 50, pay: 'all' }, err = '', busy = false, setting = 0, again = false, timer = 0, seenKey = '', pidSent = null;

  const pid = () => { const m = window.GP && GP.me(); return m ? m.id : null; };
  const live = () => !!(st && st.state === 'live');
  const rpc = async (fn, body) => {
    try { const r = await GP.rpc(fn, body); if (r && r.ok) return r; return { bad: true, gone: !!(r && r.gone), error: (r && r.error) || 'Something went wrong. Try again.' }; }
    catch (e) { return { bad: true, net: true, status: e && e.status, error: e && (e.status === 404 || /casino_bet/.test(e.message || '')) ? "Wagers aren't open yet." : "Couldn't reach the server. Check your connection and try again." }; }
  };

  /* ---- the result, as this player's browser saw it ---- */
  function rank(players, gone) {
    const ids = st.players.map(p => p.id), here = players.filter(p => ids.includes(p.pid) && !p.away && !gone.includes(p.pid));
    if (!here.some(p => p.pid === pid())) return null;
    const scores = [...new Set(here.map(p => p.score))].sort((a, b) => b - a);
    return { places: scores.map(s => here.filter(p => p.score === s).map(p => p.pid)), left: ids.filter(i => !here.some(p => p.pid === i)) };
  }
  function report() {
    if (!live()) return null;
    if (end) { const r = rank(end, []); return r && Object.assign({ over: true }, r); }
    const s = A.state();
    if (s.phase === 'gone') { const r = last && rank(last.players, [last.host]); return r && Object.assign({ over: false }, r); }
    const r = rank(s.players, []);
    return r && r.left.length ? Object.assign({ over: false }, r) : null;        // nobody missing: nothing to report yet
  }

  /* ---- talking to the database ---- */
  function plan(ms) { clearTimeout(timer); timer = setTimeout(beat, ms); }
  async function beat() {
    clearTimeout(timer);
    if (!id) return;
    if (!pid()) return plan(5000);
    if (busy) { again = true; return; }
    busy = true; again = false; const mine = id, say = report(), r = await rpc('casino_bet_beat', { p_bet: mine, p_say: say }); busy = false;
    if (mine !== id) return plan(50);
    if (r.bad) { if (r.gone) { st = null; if (A.host()) { id = null; A.set(null); } draw(); return; } draw(); return plan(5000); }
    take(r);
    if (id) plan(again ? 50 : st.state === 'open' ? 15000 : say ? (say.over && ++polls < 8 ? 1200 : 5000) : 20000);
  }
  function take(r) {
    const before = st; st = r; if (!(r.state === 'open' && err)) err = '';
    if (r.state === 'live' && (!before || before.state !== 'live')) done = null;
    if (r.state === 'done' || r.state === 'void') {
      done = r; id = null; st = null; end = null;
      if (A.host()) { A.set(null); if (['over', 'lobby'].includes(A.state().phase)) offer(); }     // same wager again, if everyone accepts
      if (A.onPaid) A.onPaid(r, headline(r));
      if (!A.host()) setTimeout(sync, 0);
    }
    draw();
  }
  /* Host: set the wager from the choices in the panel. A change makes a new one that everyone has to accept. */
  async function offer() {
    const mine = ++setting, old = id; err = '';
    if (pref.mode === 'none') { id = null; st = null; A.set(null); draw(); if (old) rpc('casino_bet_join', { p_bet: old, p_in: false }); return; }
    draw();
    const r = await rpc('casino_bet_open', { p_game: A.game, p_mode: pref.mode, p_value: pref.mode === 'pct' ? pref.pct : pref.coins, p_pay: A.two ? 'all' : pref.pay });
    if (mine !== setting) return;
    if (r.bad) { err = r.error; id = null; st = null; A.set(null); if (r.status === 404 || done) pref.mode = 'none'; return draw(); }
    id = r.id; take(r); A.set(id); plan(3000);
  }
  async function accept(yes) {
    const mine = id, r = await rpc('casino_bet_join', { p_bet: mine, p_in: yes }); if (mine !== id) return;
    if (r.bad) { err = r.error; draw(); return plan(500); }
    err = ''; take(r); A.send({ t: 'wager', pid: pid() }); plan(3000);          // telling the host makes everyone's list refresh
  }
  /* Host, just before starting. True means go ahead. */
  async function start() {
    const go = await ready(); if (!go) setTimeout(() => { const e = panel.querySelector('.wg-err'); if (e) e.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 60); return go;
  }
  async function ready() {
    if (pref.mode === 'none' && !id) return true;
    const ps = A.state().players.filter(p => !p.away);
    if (ps.length < 2) { pref.mode = 'none'; await offer(); return true; }          // on your own: no wager
    if (!id || !st || st.state !== 'open') { err = err || 'Still setting the wager. Try again in a moment.'; draw(); return false; }
    const guest = ps.find(p => !p.pid); if (guest) { err = `${guest.name} needs to sign in to a profile to wager. Or set the wager to None.`; draw(); return false; }
    const r = await rpc('casino_bet_start', { p_bet: id, p_players: ps.map(p => p.pid) });
    if (r.bad) { err = r.error; draw(); plan(300); return false; }
    end = last = null; polls = 0; take(r); A.set(id); plan(1500); return true;
  }

  /* ---- called by the game on every change ---- */
  function sync() {
    if (!A) return;
    const s = A.state();
    if (live() && !A.host() && (s.wager || null) !== id && s.phase !== 'gone') plan(100);       // the host saw it settle first: get our result before moving on
    else if (!A.host() && s.phase !== 'gone' && (s.wager || null) !== id) { id = UUID.test(s.wager || '') ? s.wager : null; st = null; err = ''; end = null; }
    if (s.phase === 'playing') { last = { players: s.players.map(p => Object.assign({}, p)), host: s.host }; end = null; if (was !== 'playing') done = null; }
    else if (s.phase === 'over' && was === 'playing') end = s.players.map(p => Object.assign({}, p));
    if (A.host() && was === 'playing' && ['over', 'lobby'].includes(s.phase) && !id && pref.mode !== 'none') setTimeout(offer, 0);     // it was settled during the game
    was = s.phase;
    const me = pid(); if (me && me !== pidSent && s.phase !== 'gone' && s.players.length) { pidSent = me; A.send({ t: 'wager', pid: me }); }
    const k = JSON.stringify([s.phase, id, s.wagerTick, s.players.map(p => [p.pid, !!p.away])]);
    if (k !== seenKey) { seenKey = k; if (st) err = ''; if (id) plan(150); draw(); }
  }

  /* ---- what players see ---- */
  const terms = b => b.mode === 'pct' ? `${b.value}% of the smallest wallet` : `${num(b.value)} Gweebcoin each`;
  const payText = b => A.two ? 'Winner takes the pot.' : b.pay === 'split' ? '1st gets 70% of the pot, 2nd gets 30%.' : 'Winner takes the pot.';
  const WHY = { disagree: "The results didn't match, so everyone got their coins back.", stuck: 'The result never came in from everyone, so everyone got their coins back.', never: "Someone didn't make it into the game, so everyone got their coins back.", empty: 'Everyone left, so everyone got their coins back.', old: 'The game ran for over 6 hours, so everyone got their coins back.' };
  function headline(r) {
    const m = r.players.find(p => p.id === r.me); if (r.state === 'void' || !m) return r.state === 'void' ? 'Wager refunded' : 'The pot was paid out';
    const n = m.paid - r.stake; return n > 0 ? `You won ${num(n)} Gweebcoin` : n < 0 ? `You lost ${num(-n)} Gweebcoin` : 'You broke even';
  }
  const seg = (name, opts, val, pick) => { const d = el('div', { className: 'wg-seg' }); d.setAttribute('role', 'group'); d.setAttribute('aria-label', name); for (const [v, t] of opts) { const b = el('button', { type: 'button', textContent: t, className: v === val ? 'on' : '', onclick: () => { if (v !== val) pick(v); } }); b.setAttribute('aria-pressed', v === val); d.append(b); } return d; };
  let drawn = '', polls = 0;
  function draw() {
    if (!A) return;
    const s = A.state(), k = JSON.stringify([s.phase, id, st, done, err, pref, pid(), A.host(), s.players.map(p => [p.pid, p.name, !!p.away])]);
    if (k === drawn) return; drawn = k;
    chip.hidden = !live(); if (live()) { chip.innerHTML = COIN; chip.append(' Pot ' + num(st.pot)); }
    const typing = document.activeElement && panel.contains(document.activeElement) && document.activeElement.tagName === 'INPUT' ? document.activeElement : null;
    const focus = !typing && panel.contains(document.activeElement) ? document.activeElement.textContent : null, out = [];
    if (done && !live()) {
      const r = done, box = el('div', { className: 'wg-res' }, el('p', { className: 'wg-big' })); box.firstChild.innerHTML = COIN + ' '; box.firstChild.append(headline(r));
      if (r.state === 'void') box.append(el('p', { textContent: WHY[r.why] || 'Everyone got their coins back.' }));
      else box.append(el('ul', {}, ...[...r.players].sort((a, b) => b.paid - a.paid).map(p => { const n = p.paid - r.stake; return el('li', {}, el('span', { textContent: p.name }), el('span', { className: n > 0 ? 'y' : n < 0 ? 'n' : '', textContent: (n > 0 ? '+' : n < 0 ? '\u2212' : '') + num(Math.abs(n)) })); })));
      out.push(box);
    }
    if (live()) {
      const say = report();
      if (end) out.push(el('p', { className: 'wg-big', textContent: `Paying out the pot of ${num(st.pot)}…` }), !st.players.every(p => p.said) ? el('p', { textContent: "Waiting for everyone's game to report the result." }) : null);
      else if (say) { const n = say.left.map(i => (st.players.find(p => p.id === i) || {}).name);
        out.push(el('p', { className: 'wg-big', textContent: `The pot of ${num(st.pot)} is still on` }), el('p', { textContent: `${n.join(' and ')} left. If they're gone for 3 minutes, they lose their wager and the pot is paid out. Keep this page open, or check your wallet in the casino later.` })); }
    } else if (s.phase === 'lobby' || s.phase === 'over') {
      if (A.host()) {
        out.push(el('span', { className: 'wg-h', textContent: 'Wager' }));
        if (!pid()) out.push(el('p', { textContent: 'Sign in to a Gweeban profile to play for Gweebcoin.' }));
        else {
          out.push(seg('Wager', [['none', 'None'], ['pct', 'Percent'], ['coins', 'Coins']], pref.mode, v => { pref.mode = v; offer(); }));
          if (pref.mode === 'pct') out.push(seg('How much', [10, 25, 50, 75, 100].map(n => [n, n + '%']), pref.pct, v => { pref.pct = v; offer(); }));
          if (pref.mode === 'coins') {
            const i = typing || el('input', { type: 'text', inputMode: 'numeric', value: pref.coins, maxLength: 10 }); i.setAttribute('aria-label', 'Gweebcoin each');
            i.onchange = () => { const n = Math.floor(+i.value.replace(/[^0-9]/g, '')); if (n > 0 && n !== pref.coins) { pref.coins = n; offer(); } else i.value = pref.coins; };
            i.onkeydown = e => { if (e.key === 'Enter') i.blur(); };
            const row = el('label', { className: 'wg-amt' }); row.append(i, 'each'); out.push(row);
          }
          if (pref.mode !== 'none' && !A.two) out.push(seg('Who gets the pot', [['all', 'Winner takes all'], ['split', '70% 1st, 30% 2nd']], pref.pay, v => { pref.pay = v; offer(); }));
          if (pref.mode !== 'none' && pref.pay === 'split' && !A.two && s.players.length < 3) out.push(el('p', { textContent: 'With 2 players the winner takes it all.' }));
        }
      } else if (id && st) out.push(el('p', { className: 'wg-big', textContent: `Wager: ${terms(st)}` }), el('p', { textContent: payText(st) }));
      else if (s.wager && !pid()) out.push(el('p', { className: 'wg-big', textContent: 'The host set a wager' }), el('p', { textContent: "Sign in to a Gweeban profile to join in. The game can't start with a wager until you do." }));
      if (id && st && st.state === 'open') {
        const ins = new Map(st.players.map(p => [p.id, p])), inn = ins.has(pid());
        out.push(el('p', { textContent: `${num(st.stake)} each${st.mode === 'pct' ? ' right now' : ''}${st.players.length > 1 ? `, ${num(st.stake * st.players.length)} in the pot` : ''}. You have ${num(st.have ?? 0)}.` }));
        if (s.players.length > 1) out.push(el('ul', {}, ...s.players.filter(p => !p.away).map(p => { const q = ins.get(p.pid); return el('li', {}, el('span', { textContent: p.name }), el('span', { className: q && !q.short ? 'y' : '', textContent: !p.pid ? 'Not signed in' : q ? q.short ? 'Not enough coins' : "I'm in" : 'Waiting' })); })));
        if (!A.host() && pid()) out.push(inn ? el('button', { type: 'button', className: 'wg-out', textContent: 'Back out of the wager', onclick: e => { e.target.disabled = true; accept(false); } }) : el('button', { type: 'button', className: 'wg-go', textContent: 'Accept the wager', onclick: e => { e.target.disabled = true; accept(true); } }));
        out.push(el('p', { textContent: 'Leave the game for more than 3 minutes and you lose your wager.' }));
      }
      if (err) out.push(el('p', { className: 'wg-err', textContent: err }));
    }
    panel.replaceChildren(...out.filter(Boolean));
    if (typing) typing.focus(); else if (focus) [...panel.querySelectorAll('button')].find(b => b.textContent === focus)?.focus();
  }

  window.GWager = {
    panel, chip, sync, start, pid, UUID,
    /* game: its name. two: only ever 2 players. host(): am I the host? send(m): message to the host.
       set(id): host only, put the wager in the room's state. onPaid(result, text): the pot was settled.
       state(): { phase: 'lobby' | 'playing' | 'over' | 'gone', wager, wagerTick, host: the host's profile id, players: [{ pid, name, score, away }] } */
    init(o) { A = o; draw(); if (window.GP) GP.onChange(() => { drawn = ''; sync(); draw(); }); },
    /* Keep a player's profile id if it looks right */
    clean: v => typeof v === 'string' && UUID.test(v) ? v.toLowerCase() : null,
    get live() { return live(); },
    get label() { return id && st && st.state !== 'done' ? [st.mode, st.value] : null; }
  };
  window.addEventListener('beforeunload', e => { if (A && live() && !end && A.state().phase === 'playing') { e.preventDefault(); e.returnValue = ''; } });
})();
