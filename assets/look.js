/* What players are wearing from the Gweeban Store: frames, nameplates, banners and stickers.
   Shared by the home page and the multiplayer games. Needs assets/profile.js first.
   Pictures live in assets/store/. The database (gweeban-store-setup.sql) knows who owns and wears what.

   GLook.frame(id), GLook.plate(id): put these inside something with position:relative. They're empty until the
   player wears something, and fill themselves in when the store loads or somebody changes their look. */
(function () {
  if (window.GLook) return;
  const here = document.currentScript ? document.currentScript.src.replace(/assets\/look\.js.*$/, '') : '';
  const IMG = /^[a-z0-9._-]{1,80}\.(png|webp|gif|jpe?g)$/i;
  let items = new Map(), looks = {}, state = 'loading', at = 0, busy = null;
  const subs = [];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const src = it => it && IMG.test(it.img || '') ? here + 'assets/store/' + it.img : '';
  const worn = (pid, kind) => { const it = items.get((looks[pid] || {})[kind]); return it && it.kind === kind ? it : null; };
  const num = (v, lo, hi, or) => { v = +v; return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : or; };
  const stickers = pid => { const l = (looks[pid] || {}).stickers; return (Array.isArray(l) ? l : []).slice(0, 12).filter(s => s && (items.get(s.i) || {}).kind === 'sticker').map(s => ({ i: s.i, x: num(s.x, 0, 100, 50), y: num(s.y, 0, 100, 50), s: num(s.s, 6, 30, 14), r: num(s.r, -180, 180, 0) })); };
  const place = s => `left:${s.x}%;top:${s.y}%;width:${s.s}%;transform:translate(-50%,-50%) rotate(${s.r}deg)`;
  const bg = u => u ? `url("${u}")` : '';

  function paint(root) {
    (root || document).querySelectorAll('.gfr[data-p],.gpl[data-p]').forEach(e => {
      const u = bg(src(worn(e.dataset.p, e.classList.contains('gfr') ? 'frame' : 'nameplate')));
      if ((e._u || '') !== u) { e._u = u; e.style.setProperty('--u', u || 'none'); e.classList.toggle('on', !!u); }
    });
  }
  const layer = (cls, kind) => pid => { const u = bg(src(worn(pid, kind))); return pid ? `<i class="${cls}${u ? ' on' : ''}" data-p="${esc(pid)}" aria-hidden="true"${u ? ` style="--u:${esc(u)}"` : ''}></i>` : ''; };

  function load(force) {
    if (!window.GP) return Promise.resolve();
    if (busy) return force ? busy.then(() => load(true)) : busy;
    if (!force && Date.now() - at < 60000) return Promise.resolve();
    at = Date.now();
    return busy = GP.publicRpc('store_shelf').then(r => {
      if (!r || !r.ok) throw 0;
      items = new Map((Array.isArray(r.items) ? r.items : []).map(i => [i.id, i])); looks = r.looks || {}; state = 'ready';
      paint(); subs.forEach(f => { try { f(); } catch (e) {} });
    }).catch(e => { if (state !== 'ready') { state = e && e.status === 404 ? 'setup' : 'error'; subs.forEach(f => { try { f(); } catch (x) {} }); } }).finally(() => { busy = null; });
  }
  document.head.append(Object.assign(document.createElement('style'), { textContent:
    '.gfr,.gpl{display:none;position:absolute;pointer-events:none}.gfr.on,.gpl.on{display:block}' +
    '.gfr{inset:-10%;background:var(--u) center/contain no-repeat}' +                    // a frame picture is 1.2 times as wide as the avatar inside it
    '.gpl{inset:0;border-radius:inherit;background:linear-gradient(90deg,rgba(30,31,34,.72),rgba(30,31,34,.28) 60%,rgba(30,31,34,.05)),var(--u) right center/cover no-repeat}' +
    '.gav{position:relative;display:inline-block;flex:none;align-self:center;line-height:0;font-style:normal}.gstk{position:absolute;display:block;height:auto}' }));
  window.GLook = {
    load, paint, src, worn, stickers, place, frame: layer('gfr', 'frame'), plate: layer('gpl', 'nameplate'),
    get state() { return state; }, get items() { return [...items.values()]; }, item: id => items.get(id) || null,
    /* My own change, shown right away without asking the database again */
    set(pid, look) { looks[pid] = look || {}; paint(); subs.forEach(f => { try { f(); } catch (e) {} }); },
    /* For the games, which build pages from elements: wraps an avatar and adds the player's frame */
    wrap(img, pid) { if (!pid) return img; const s = document.createElement('i'); s.className = 'gav'; s.append(img); s.insertAdjacentHTML('beforeend', window.GLook.frame(pid)); return s; },
    onChange(f) { subs.push(f); }
  };
  load();
})();
