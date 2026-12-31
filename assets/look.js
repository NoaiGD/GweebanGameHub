/* What players are wearing: frames, nameplates, banners and stickers from the Gweeban Store,
   plus name colors, avatar borders and online list borders from the shrines (gweeban-shrines-setup.sql).
   Shared by the home page and the multiplayer games. Needs assets/profile.js first.
   Pictures live in assets/store/. The database (gweeban-store-setup.sql) knows who owns and wears what.

   GLook.name(id, name) is a player's name in their color. GLook.frame(id) is everything around their avatar.
   GLook.frame(id), GLook.plate(id), GLook.box(id): put these inside something with position:relative. They're empty until the
   player wears something, and fill themselves in when the store loads or somebody changes their look. */

/* The 12 basic colors, each in 4 versions (normal, shiny, legendary, gweeban), for names, avatar borders and borders in the online list.
   GName.html('Nolan', { c: 'red', v: 3, o: {...} }) gives the HTML for a name. o is how a gweeban owner set theirs up. */
(function () {
  if (window.GName) return;
  const C = { // the color, a lighter one for highlights, a darker one for shading
    red: ['Red', '#ff5757', '#ffd9d4', '#b81d2c'], orange: ['Orange', '#ff9138', '#ffe6c9', '#b84d08'], yellow: ['Yellow', '#ffdf3d', '#fffbd6', '#b98a06'], lime: ['Lime', '#b4ec3f', '#f3ffd0', '#5f8f10'],
    green: ['Green', '#3fd46b', '#d3ffdd', '#13803a'], teal: ['Teal', '#2dd4bf', '#d0fff6', '#0c7d73'], sky: ['Sky', '#5fd0ff', '#e2f7ff', '#1480b0'], blue: ['Blue', '#5b93ff', '#dbe7ff', '#2450c4'],
    purple: ['Purple', '#b07aff', '#eee0ff', '#6a30c9'], magenta: ['Magenta', '#f15bf1', '#ffe0ff', '#a11ca6'], pink: ['Pink', '#ff8fc0', '#ffe7f1', '#c43f7c'], brown: ['Brown', '#cd9366', '#f7e2d0', '#7c4a24'] };
  const V = ['Normal', 'Shiny', 'Legendary', 'Gweeban'], RB = '#ff5757,#ff9f38,#ffe23d,#4fdc72,#4fc4ff,#8f86ff,#f36be6,#ff5757', GOLD = '#a8740a,#f5c542 25%,#fff3c4 38%,#ffd75e 50%,#b8860b 72%,#f5c542';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const PICK = { fill: ['own', 'rainbow', ...Object.keys(C)], gild: ['gold', 'rainbow', ...Object.keys(C)], shim: ['gold', 'white', 'rainbow', 'none'], glow: ['none', 'own', 'gold', 'rainbow'], speed: ['slow', 'normal', 'fast'] }, BASE = { fill: 'own', gild: 'gold', shim: 'gold', glow: 'none', speed: 'normal' };
  const clean = o => { const r = {}; for (const k in BASE) r[k] = o && PICK[k].includes(o[k]) ? o[k] : BASE[k]; return r; };
  function html(name, k) {
    const c = k && C[k.c], n = esc(name); if (!c) return `<span class="gn">${n}</span>`; const v = Math.max(0, Math.min(3, k.v | 0)), vars = x => `--c:${x[1]};--l:${x[2]};--d:${x[3]}`;
    if (v < 3) return `<span class="gn v${v}" style="${vars(c)}">${n}</span>`;
    const o = clean(k.o), f = o.fill === 'own' ? c : C[o.fill], g = C[o.gild];
    return `<span class="gn v3 f-${f ? 'one' : 'rb'} g-${g ? 'one' : o.gild} s-${o.shim} w-${o.glow} p-${o.speed}" data-n="${n}" style="${vars(f || c)}${g ? `;--gc:${g[1]};--gl:${g[2]};--gd:${g[3]}` : ''}"><span>${n}</span></span>`;
  }
  /* A border: 'ring' goes around a round avatar, 'box' around a row in the online list. Put it inside something with position:relative */
  function edge(kind, k) {
    const c = k && C[k.c]; if (!c) return ''; const v = Math.max(0, Math.min(3, k.v | 0)), vars = x => `--c:${x[1]};--l:${x[2]};--d:${x[3]}`, wrap = (cls, st) => `<i class="ge ${kind} ${cls}" style="${st}" aria-hidden="true"><b></b>${v === 3 ? '<u></u>' : ''}</i>`;
    if (v < 3) return wrap('v' + v, vars(c));
    const o = clean(k.o), f = o.fill === 'own' ? c : C[o.fill], g = C[o.gild];
    return wrap(`v3 f-${f ? 'one' : 'rb'} g-${g ? 'one' : o.gild} s-${o.shim} w-${o.glow} p-${o.speed}`, vars(f || c) + (g ? `;--gc:${g[1]};--gl:${g[2]};--gd:${g[3]}` : ''));
  }
  document.head.append(Object.assign(document.createElement('style'), { textContent: `
.gn{display:inline-block;position:relative;max-width:100%;color:inherit}
.gn.v0{color:var(--c)}
.gn.v1{background:linear-gradient(110deg,var(--c) 0 36%,var(--l) 48%,#fff 50%,var(--l) 52%,var(--c) 64%) 0 0/250% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:gnS 3.4s linear infinite}
.gn.v2{background:linear-gradient(var(--l) 12%,var(--c) 52%,var(--c));-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 .05em 0 var(--d)) drop-shadow(0 0 .16em color-mix(in srgb,var(--c) 75%,transparent)) drop-shadow(0 0 .5em color-mix(in srgb,var(--c) 60%,transparent))}
.gn.v3{isolation:isolate;padding:0 .06em;letter-spacing:.045em;--sp:3.4s}.gn.p-slow{--sp:6s}.gn.p-fast{--sp:1.7s}
.gn.v3>span{position:relative;background:linear-gradient(110deg,transparent 0 40%,var(--s3) 50%,transparent 60%) 0 0/250% 100%,linear-gradient(var(--l) -10%,var(--c) 45%,var(--c) 60%,var(--d) 130%);animation:gnS var(--sp) linear infinite;-webkit-background-clip:text;background-clip:text;color:transparent}
.gn.f-rb>span{background:linear-gradient(90deg,${RB}) 0 0/200% 100%;-webkit-background-clip:text;background-clip:text;animation:gnR calc(var(--sp)*1.6) linear infinite}
.gn.v3::before{content:attr(data-n);position:absolute;inset:0;padding:inherit;z-index:-1;white-space:inherit;color:#e2a41f;-webkit-text-stroke:.125em #e2a41f;paint-order:stroke fill;filter:drop-shadow(0 .06em 0 #4a2b00)}
.gn.g-one::before{color:var(--gc);-webkit-text-stroke-color:var(--gc)}
.gn.g-rainbow::before{color:transparent;-webkit-text-stroke-color:transparent;background:linear-gradient(90deg,${RB}) 0 0/200% 100%;-webkit-background-clip:text;background-clip:text;animation:gnR calc(var(--sp)*1.6) linear infinite}
.gn.v3::after{content:attr(data-n);position:absolute;inset:0;padding:inherit;white-space:inherit;color:transparent;z-index:-1;-webkit-text-stroke:.125em transparent;background:linear-gradient(110deg,transparent 0 38%,var(--s1) 46%,var(--s2) 50%,var(--s1) 54%,transparent 62%) 0 0/250% 100%;-webkit-background-clip:text;background-clip:text;animation:gnS var(--sp) linear infinite}
.gn.s-gold{--s1:rgba(255,205,70,.95);--s2:#fffbe6;--s3:rgba(255,236,170,.75)}.gn.s-white{--s1:rgba(255,255,255,.75);--s2:#fff;--s3:rgba(255,255,255,.75)}.gn.s-none{--s3:transparent}.gn.s-none::after{display:none}.gn.s-rainbow{--s3:rgba(255,255,255,.5)}
.gn.s-rainbow::after{background:linear-gradient(110deg,transparent 0 32%,#ff5757 37%,#ffb238 41%,#fff25a 45%,#5dea80 50%,#58c8ff 55%,#9d8bff 59%,#ff70e6 63%,transparent 68%) 0 0/250% 100%;-webkit-background-clip:text;background-clip:text}
.gn.w-own{filter:drop-shadow(0 0 .35em var(--c))}.gn.w-gold{filter:drop-shadow(0 0 .35em #f5b52e)}.gn.w-rainbow{animation:gnG calc(var(--sp)*2) linear infinite}
.ge,.ge b,.ge b::before,.ge u,.ge u::before{position:absolute;display:block;pointer-events:none;box-sizing:border-box}.ge b::before,.ge u::before{content:''}
.ge{--w:8%;--r:50%;inset:-9.500%;--sp:3.4s}.ge.box{--w:2px;--r:8px;inset:0}.ge.ring.v3{--w:10%;inset:-12%}.ge.box.v3{--w:5px}.ge.p-slow{--sp:6s}.ge.p-fast{--sp:1.7s}
.ge b{inset:0}.ge b::before{inset:0;padding:var(--w);border-radius:var(--r);background:var(--c);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0)}
.ge.ring b::before,.ge.ring u::before{-webkit-mask:none;mask:none;padding:0}
.ge.ring b::before{-webkit-mask:radial-gradient(closest-side,transparent calc(97% - 2*var(--w)),#000 calc(100% - 2*var(--w)));mask:radial-gradient(closest-side,transparent calc(97% - 2*var(--w)),#000 calc(100% - 2*var(--w)))}
.ge.v1 b::before{background:linear-gradient(110deg,var(--c) 0 38%,var(--l) 47%,#fff 50%,var(--l) 53%,var(--c) 62%) 0 0/250% 100%;animation:gnS 3.4s linear infinite}
.ge.v2 b::before{background:linear-gradient(var(--l),var(--c) 45%)}
.ge.v2{filter:drop-shadow(0 0 2px color-mix(in srgb,var(--c) 85%,transparent)) drop-shadow(0 0 6px color-mix(in srgb,var(--c) 65%,transparent))}
.ge.v3 b::before{--g1:#c98a14;--g2:#f5c542;background:linear-gradient(110deg,transparent 0 38%,var(--s1,transparent) 46%,var(--s2,transparent) 50%,var(--s1,transparent) 54%,transparent 62%) 0 0/250% 100%,linear-gradient(160deg,var(--g2),var(--g1) 50%,var(--g2));animation:gnS var(--sp) linear infinite}
.ge.v3.s-rainbow b::before{background:linear-gradient(110deg,transparent 0 32%,#ff5757 37%,#ffb238 41%,#fff25a 45%,#5dea80 50%,#58c8ff 55%,#9d8bff 59%,#ff70e6 63%,transparent 68%) 0 0/250% 100%,linear-gradient(160deg,var(--g2),var(--g1) 50%,var(--g2))}
.ge.g-one b::before{--g1:var(--gc)!important;--g2:var(--gl)!important}
.ge.v3.g-rainbow b::before{background:linear-gradient(110deg,transparent 0 40%,var(--s2,transparent) 50%,transparent 60%) 0 0/250% 100%,linear-gradient(100deg,${RB}) 0 0/100% 100%}
.ge u{inset:0}.ge u::before{inset:1.200px;padding:2.700px;border-radius:calc(var(--r) - 1px);background:var(--c);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0)}
.ge.ring u::before{inset:2.500%;border-radius:50%;-webkit-mask:radial-gradient(closest-side,transparent 85%,#000 88%);mask:radial-gradient(closest-side,transparent 85%,#000 88%)}
.ge.f-rb u::before{background:linear-gradient(100deg,${RB}) 0 0/200% 100%;animation:gnR calc(var(--sp)*1.6) linear infinite}
.ge.s-gold{--s1:rgba(255,220,110,.95);--s2:#fffbe6}.ge.s-white{--s1:rgba(255,255,255,.75);--s2:#fff}.ge.s-none{--s1:transparent;--s2:transparent}
.ge.s-gold u,.ge.s-white u,.ge.s-rainbow u{opacity:.96}
.ge.w-own{filter:drop-shadow(0 0 5px var(--c))}.ge.w-gold{filter:drop-shadow(0 0 5px #f5b52e)}.ge.w-rainbow{animation:gnG calc(var(--sp)*2) linear infinite}
@keyframes gnS{from{background-position:125% 0}to{background-position:-25% 0}}@keyframes gnR{to{background-position:-200% 0}}
@keyframes gnG{0%,100%{filter:drop-shadow(0 0 .35em #ff5757)}17%{filter:drop-shadow(0 0 .35em #ffb238)}33%{filter:drop-shadow(0 0 .35em #e9f04a)}50%{filter:drop-shadow(0 0 .35em #4fdc72)}67%{filter:drop-shadow(0 0 .35em #4fc4ff)}83%{filter:drop-shadow(0 0 .35em #c36bff)}}
@media (prefers-reduced-motion:reduce){.gn,.gn *,.gn::before,.gn::after,.ge,.ge *,.ge *::before{animation:none!important}.gn.v1,.gn.v3::after{background-position:50% 0!important}}` }));
  window.GName = { COLORS: C, IDS: Object.keys(C), VERSIONS: V, PICK, BASE, clean, html, edge };
})();

(function () {
  if (window.GLook) return;
  const here = document.currentScript ? document.currentScript.src.replace(/assets\/look\.js.*$/, '') : '';
  const IMG = /^[a-z0-9._-]{1,80}\.(png|webp|gif|jpe?g)$/i;
  let items = new Map(), looks = {}, dress = {}, state = 'loading', at = 0, busy = null;
  const subs = [];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const src = it => it && IMG.test(it.img || '') ? here + 'assets/store/' + it.img : '';
  const worn = (pid, kind) => { const it = items.get((looks[pid] || {})[kind]); return it && it.kind === kind ? it : null; };
  const num = (v, lo, hi, or) => { v = +v; return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : or; };
  const stickers = pid => { const l = (looks[pid] || {}).stickers; return (Array.isArray(l) ? l : []).slice(0, 12).filter(s => s && (items.get(s.i) || {}).kind === 'sticker').map(s => ({ i: s.i, x: num(s.x, 0, 100, 50), y: num(s.y, 0, 100, 50), s: num(s.s, 6, 30, 14), r: num(s.r, -180, 180, 0) })); };
  const place = s => `left:${s.x}%;top:${s.y}%;width:${s.s}%;transform:translate(-50%,-50%) rotate(${s.r}deg)`;
  const bg = u => u ? `url("${u}")` : '';

  const N = window.GName, on = (pid, kind) => (dress[pid] || {})[kind];
  // a colored name or a border. Each remembers whose it is, so paint() can change it later
  const inside = e => e.classList.contains('gnw') ? N.html(e.dataset.n, on(e.dataset.p, 'name')) : N.edge(e.classList.contains('grg') ? 'ring' : 'box', on(e.dataset.p, e.classList.contains('grg') ? 'ring' : 'box'));
  const name = (pid, text) => pid ? `<span class="gnw" data-p="${esc(pid)}" data-n="${esc(text)}">${N.html(text, on(pid, 'name'))}</span>` : esc(text);
  const border = (cls, kind) => pid => pid ? `<span class="${cls}" data-p="${esc(pid)}" aria-hidden="true">${N.edge(kind, on(pid, kind))}</span>` : '', ring = border('grg', 'ring'), box = border('gbx', 'box');
  function paint(root) {
    (root || document).querySelectorAll('.gnw[data-p],.grg[data-p],.gbx[data-p]').forEach(e => { const h = inside(e); if (e._h !== h) { if (e._h !== undefined || e.innerHTML !== h) e.innerHTML = h; e._h = h; } });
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
    const worn2 = GP.publicRpc('shrine_wearing').then(d => { if (d && typeof d === 'object') { dress = d; paint(); subs.forEach(f => { try { f(); } catch (e) {} }); } }, () => {});      // fine if that script hasn't been run
    return busy = GP.publicRpc('store_shelf').then(r => {
      if (!r || !r.ok) throw 0;
      items = new Map((Array.isArray(r.items) ? r.items : []).map(i => [i.id, i])); looks = r.looks || {}; state = 'ready';
      paint(); subs.forEach(f => { try { f(); } catch (e) {} });
    }).catch(e => { if (state !== 'ready') { state = e && e.status === 404 ? 'setup' : 'error'; subs.forEach(f => { try { f(); } catch (x) {} }); } }).then(() => worn2).finally(() => { busy = null; });
  }
  document.head.append(Object.assign(document.createElement('style'), { textContent:
    '.gfr,.gpl{display:none;position:absolute;pointer-events:none}.gfr.on,.gpl.on{display:block}' +
    '.gfr{inset:-10%;background:var(--u) center/contain no-repeat}' +                    // a frame picture is 1.2 times as wide as the avatar inside it
    '.gpl{inset:0;border-radius:inherit;background:linear-gradient(90deg,rgba(30,31,34,.72),rgba(30,31,34,.28) 60%,rgba(30,31,34,.05)),var(--u) right center/cover no-repeat}' +
    '.grg,.gbx{display:contents}.gav{position:relative;display:inline-block;flex:none;align-self:center;line-height:0;font-style:normal}.gstk{position:absolute;display:block;height:auto}' }));
  window.GLook = {
    load, paint, src, worn, stickers, place, frame: (f => pid => f(pid) + ring(pid))(layer('gfr', 'frame')), plate: layer('gpl', 'nameplate'), name, box,
    /* For pages built from elements: the name in its color */
    nameEl(text, pid) { const s = document.createElement('span'); s.innerHTML = name(pid, text); return pid ? s.firstChild : document.createTextNode(text); },
    get state() { return state; }, get items() { return [...items.values()]; }, item: id => items.get(id) || null,
    /* My own change, shown right away without asking the database again */
    set(pid, look) { looks[pid] = look || {}; paint(); subs.forEach(f => { try { f(); } catch (e) {} }); },
    /* The same for shrine things: { name, ring, box }, each { c: color, v: version, o: gweeban setup } */
    dress(pid, d) { dress[pid] = d || {}; paint(); subs.forEach(f => { try { f(); } catch (e) {} }); },
    /* For the games, which build pages from elements: wraps an avatar and adds the player's frame */
    wrap(img, pid) { if (!pid) return img; const s = document.createElement('i'); s.className = 'gav'; s.append(img); s.insertAdjacentHTML('beforeend', window.GLook.frame(pid)); return s; },
    onChange(f) { subs.push(f); }
  };
  load();
})();
