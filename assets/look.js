/* What players are wearing: frames, nameplates, banners and stickers from the Gweeban Store,
   plus name colors, avatar borders and fonts from the shrines (gweeban-shrines-setup.sql).
   Shared by the home page and the multiplayer games. Needs assets/profile.js first.
   Pictures live in assets/store/. The database (gweeban-store-setup.sql) knows who owns and wears what.

   GLook.name(id, name) is a player's name in their color. GLook.frame(id) is everything around their avatar.
   GLook.frame(id), GLook.plate(id), GLook.box(id): put these inside something with position:relative. They're empty until the
   player wears something, and fill themselves in when the store loads or somebody changes their look. */

/* The 12 basic colors, each in 4 versions (normal, shiny, legendary, gweeban), for names, avatar borders and borders in the online list.
   Version 4 is the 4th Dimensional one: no color of its own, the owner designs all of it.
   GName.html('Nolan', { c: 'red', v: 3, o: {...} }) gives the HTML for a name. o is how a gweeban owner set theirs up. */
(function () {
  if (window.GName) return;
  const C = { // the color, a lighter one for highlights, a darker one for shading
    red: ['Red', '#ff5757', '#ffd9d4', '#b81d2c'], orange: ['Orange', '#ff9138', '#ffe6c9', '#b84d08'], yellow: ['Yellow', '#ffdf3d', '#fffbd6', '#b98a06'], lime: ['Lime', '#b4ec3f', '#f3ffd0', '#5f8f10'],
    green: ['Green', '#3fd46b', '#d3ffdd', '#13803a'], teal: ['Teal', '#2dd4bf', '#d0fff6', '#0c7d73'], sky: ['Sky', '#5fd0ff', '#e2f7ff', '#1480b0'], blue: ['Blue', '#5b93ff', '#dbe7ff', '#2450c4'],
    purple: ['Purple', '#b07aff', '#eee0ff', '#6a30c9'], magenta: ['Magenta', '#f15bf1', '#ffe0ff', '#a11ca6'], pink: ['Pink', '#ff8fc0', '#ffe7f1', '#c43f7c'], brown: ['Brown', '#cd9366', '#f7e2d0', '#7c4a24'] };
  const V = ['Normal', 'Shiny', 'Legendary', 'Gweeban'], RB = '#ff5757,#ff9f38,#ffe23d,#4fdc72,#4fc4ff,#8f86ff,#f36be6,#ff5757', GOLD = '#a8740a,#f5c542 25%,#fff3c4 38%,#ffd75e 50%,#b8860b 72%,#f5c542';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const PICK = { fill: ['own', 'rainbow', ...Object.keys(C)], gild: ['gold', 'rainbow', ...Object.keys(C)], shim: ['gold', 'white', 'rainbow', 'none'], glow: ['none', 'own', 'gold', 'rainbow'], speed: ['slow', 'normal', 'fast'] }, BASE = { fill: 'own', gild: 'gold', shim: 'gold', glow: 'own', speed: 'normal' };
  const clean = o => { const r = {}; for (const k in BASE) r[k] = o && PICK[k].includes(o[k]) ? o[k] : BASE[k]; return r; };
  /* The 4th Dimensional: every setting, what it can be, and how it starts out. HEX ones are any color at all */
  const HEX = ['c1', 'c2', 'c3', 'e1', 'e2', 's1', 'g1'], PICK4 = { fill: ['one', 'two', 'three', 'rainbow'], dir: ['across', 'down'], move: ['yes', 'no'], edge: ['none', 'thin', 'normal', 'thick'], efill: ['one', 'two', 'rainbow'], shim: ['none', 'color', 'rainbow'], glow: ['none', 'color', 'rainbow'], gsize: ['small', 'normal', 'big'], speed: ['slow', 'normal', 'fast'] };
  const BASE4 = { fill: 'three', c1: '#5fd0ff', c2: '#b07aff', c3: '#ff8fc0', dir: 'across', move: 'yes', edge: 'normal', efill: 'one', e1: '#ffffff', e2: '#5fd0ff', shim: 'color', s1: '#ffffff', glow: 'color', g1: '#b07aff', gsize: 'normal', speed: 'normal' };
  const clean4 = o => { const r = {}; for (const k in BASE4) { const x = o && o[k]; r[k] = (HEX.includes(k) ? /^#[0-9a-f]{6}$/.test(x || '') : PICK4[k].includes(x)) ? x : BASE4[k]; } return r; };
  // colors for a background that can slide forever: it ends on the color it starts with. Two colors blend straight across when they hold still
  const blend = (l, dir, loop) => `linear-gradient(${dir === 'down' ? '180deg' : '90deg'},${(l.length > 1 && loop ? [...l, l[0]] : l.length > 1 ? l : [l[0], l[0]]).join(',')})`;
  function four(o) {
    o = clean4(o); const mv = o.move === 'yes', dn = o.dir === 'down', cs = { one: [o.c1], two: [o.c1, o.c2], three: [o.c1, o.c2, o.c3], rainbow: RB.split(',').slice(0, -1) }[o.fill], es = { one: [o.e1], two: [o.e1, o.e2], rainbow: RB.split(',').slice(0, -1) }[o.efill];
    const sh = o.shim === 'rainbow' ? '#ff5757 38%,#ffb238 42%,#fff25a 46%,#5dea80 50%,#58c8ff 54%,#9d8bff 58%,#ff70e6 62%' : o.shim === 'color' ? `${o.s1}b3 45%,${o.s1} 50%,${o.s1}b3 55%` : '';
    return { cls: `v4 e-${o.edge} w4-${o.glow} z-${o.gsize} p-${o.speed} ${dn ? 'dn' : 'ac'}${mv ? ' mv' : ''}`,
      st: `--fill:${blend(cs, o.dir, mv)};--eg:${blend(es, o.dir, mv)};--sh:${sh ? `linear-gradient(110deg,transparent 0 34%,${sh},transparent 66%)` : 'linear-gradient(transparent,transparent)'};--gw:${o.g1}` };
  }
  function html(name, k) {
    if (k && k.v === 4) { const f = four(k.o), n = esc(name); return `<span class="gn ${f.cls}" data-n="${n}" style="${f.st}"><span>${n}</span></span>`; }
    const c = k && C[k.c], n = esc(name); if (!c) return `<span class="gn">${n}</span>`; const v = Math.max(0, Math.min(3, k.v | 0)), vars = x => `--c:${x[1]};--l:${x[2]};--d:${x[3]}`;
    if (v < 3) return `<span class="gn v${v}" style="${vars(c)}">${n}</span>`;
    const o = clean(k.o), f = o.fill === 'own' ? c : C[o.fill], g = C[o.gild];
    return `<span class="gn v3 f-${f ? 'one' : 'rb'} g-${g ? 'one' : o.gild} s-${o.shim} w-${o.glow} p-${o.speed}" data-n="${n}" style="${vars(f || c)}${g ? `;--gc:${g[1]};--gl:${g[2]};--gd:${g[3]}` : ''}"><span>${n}</span></span>`;
  }
  /* A border: 'ring' goes around a round avatar, 'box' around a row in the online list. Put it inside something with position:relative */
  function edge(kind, k) {
    if (k && k.v === 4) { const f = four(k.o); return `<i class="ge ${kind} v3 ${f.cls}" style="${f.st}" aria-hidden="true"><b></b><u></u></i>`; }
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
.gn.w-own{--gw:var(--c)}.gn.w-gold{--gw:#f5b52e}.gn.w-own,.gn.w-gold,.gn.w4-color{filter:drop-shadow(0 0 calc(.16em*var(--gz,1)) color-mix(in srgb,var(--gw) 75%,transparent)) drop-shadow(0 0 calc(.5em*var(--gz,1)) color-mix(in srgb,var(--gw) 60%,transparent))}.gn.w4-rainbow{animation:gnG calc(var(--sp)*2) linear infinite}.gn.w-rainbow{animation:gnG calc(var(--sp)*2) linear infinite}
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
.ge.w-own{--gw:var(--c)}.ge.w-gold{--gw:#f5b52e}.ge.w-own,.ge.w-gold,.ge.w4-color{filter:drop-shadow(0 0 calc(2px*var(--gz,1)) color-mix(in srgb,var(--gw) 85%,transparent)) drop-shadow(0 0 calc(6px*var(--gz,1)) color-mix(in srgb,var(--gw) 65%,transparent))}.ge.w-rainbow,.ge.w4-rainbow{animation:gnG calc(var(--sp)*2) linear infinite}
/* 4th Dimensional */
.z-small{--gz:.55}.z-big{--gz:1.7}.gn.v4,.ge.v4{--sp:3.4s;--fs:100% 100%;--fx:0%;--fy:0%}.gn.v4.p-slow,.ge.v4.p-slow{--sp:6s}.gn.v4.p-fast,.ge.v4.p-fast{--sp:1.7s}.v4.mv.ac{--fs:200% 100%;--fx:-200%}.v4.mv.dn{--fs:100% 200%;--fy:-200%}
.gn.v4{isolation:isolate;padding:0 .06em;letter-spacing:.045em;--ew:.125em}.gn.e-none{--ew:0em;letter-spacing:normal}.gn.e-thin{--ew:.07em}.gn.e-thick{--ew:.2em}
.gn.v4>span{position:relative;background:var(--sh) 125% 0/250% 100%,var(--fill) 0 0/var(--fs);-webkit-background-clip:text;background-clip:text;color:transparent;animation:gn4 var(--sp) linear infinite}
.gn.v4::before{content:attr(data-n);position:absolute;inset:0;padding:inherit;z-index:-1;white-space:inherit;color:transparent;-webkit-text-stroke:var(--ew) transparent;background:var(--sh) 125% 0/250% 100%,var(--eg) 0 0/var(--fs);-webkit-background-clip:text;background-clip:text;animation:gn4 var(--sp) linear infinite}.gn.e-none::before{display:none}
.ge.v4 b::before,.ge.v4.s-rainbow b::before{background:var(--sh) 125% 0/250% 100%,var(--eg) 0 0/var(--fs);animation:gn4 var(--sp) linear infinite}
.ge.v4 u::before{background:var(--sh) 125% 0/250% 100%,var(--fill) 0 0/var(--fs);animation:gn4 var(--sp) linear infinite}
.ge.v4.e-none b{display:none}.ge.box.v4.e-none u::before{inset:0;padding:4px}.ge.box.v4.e-thin u::before{inset:.7px;padding:3.6px}.ge.box.v4.e-thick{--w:6px}.ge.box.v4.e-thick u::before{inset:2px;padding:2px}
.ge.ring.v4.e-none u::before{inset:0;-webkit-mask:radial-gradient(closest-side,transparent 78%,#000 81%);mask:radial-gradient(closest-side,transparent 78%,#000 81%)}.ge.ring.v4.e-thin u::before{inset:1.500%;-webkit-mask:radial-gradient(closest-side,transparent 82%,#000 85%);mask:radial-gradient(closest-side,transparent 82%,#000 85%)}.ge.ring.v4.e-thick u::before{inset:3.500%;-webkit-mask:radial-gradient(closest-side,transparent 89%,#000 92%);mask:radial-gradient(closest-side,transparent 89%,#000 92%)}
@keyframes gn4{to{background-position:-25% 0,var(--fx) var(--fy)}}
@keyframes gnS{from{background-position:125% 0}to{background-position:-25% 0}}@keyframes gnR{to{background-position:-200% 0}}
@keyframes gnG{0%,100%{filter:drop-shadow(0 0 .35em #ff5757)}17%{filter:drop-shadow(0 0 .35em #ffb238)}33%{filter:drop-shadow(0 0 .35em #e9f04a)}50%{filter:drop-shadow(0 0 .35em #4fdc72)}67%{filter:drop-shadow(0 0 .35em #4fc4ff)}83%{filter:drop-shadow(0 0 .35em #c36bff)}}
@media (prefers-reduced-motion:reduce){.gn,.gn *,.gn::before,.gn::after,.ge,.ge *,.ge *::before{animation:none!important}.gn.v1,.gn.v3::after{background-position:50% 0!important}}` }));
  /* ---- Fonts. Same 5 versions, but these change the shape and movement, so any font goes with any name color ----
     0 normal: just the font. 1 shiny: raised letters with a silver shine. 2 legendary: thick 3D letters that float. 3 gweeban: gold 3D letters that sway, and the owner can change
     all of that. 4 4th Dimensional: mixes up to three fonts in one name. Files are in assets/fonts/ and only load when somebody on the page uses them */
  const FONTS = { chunky: ['Chunky', 108], comic: ['Comic', 122], script: ['Script', 100], pixel: ['Pixel', 55], spooky: ['Spooky', 114], gothic: ['Gothic', 125], marker: ['Marker', 92], space: ['Space', 84], western: ['Western', 90], block: ['Block', 82], typewriter: ['Typewriter', 98], royal: ['Royal', 86] };
  const FDIR = window.GFONTS || (document.currentScript ? document.currentScript.src.replace(/look\.js.*$/, 'fonts/') : 'assets/fonts/');
  const face = (fam, id, range) => { const a = FONTS[id][1] / 100, m = x => (x / a).toFixed(1) + '%'; return `@font-face{font-family:"${fam}";src:url("${FDIR}${id}.woff2") format("woff2");font-weight:100 900;font-display:swap;size-adjust:${FONTS[id][1]}%;ascent-override:${m(95)};descent-override:${m(25)};line-gap-override:0%${range ? ';unicode-range:' + range : ''}}`; };
  const fcss = document.head.appendChild(document.createElement('style')); fcss.textContent = Object.keys(FONTS).map(i => face('gf-' + i, i)).join('\n');
  // mixing: every third letter of the alphabet goes to a different font, so a name always looks the same everywhere
  const PART = n => Array.from({ length: n }, (_, k) => { const l = []; for (let c = 33; c < 127; c++) if ((c > 96 ? c - 97 : c > 64 ? c - 65 : c) % n === k) l.push('U+' + c.toString(16)); return l.join(','); }), mixed = new Set();
  const mix = l => { l = [...new Set(l)]; if (l.length < 2) return 'gf-' + l[0]; const f = 'gf-' + l.join('-'); if (!mixed.has(f)) { mixed.add(f); const R = PART(l.length); fcss.append(document.createTextNode('\n' + l.map((id, k) => face(f, id, R[k])).join('\n'))); } return f; };
  const FID = Object.keys(FONTS), GRAY = '#566072', SHAPE = { depth: ['none', 'small', 'big'], slant: ['none', 'right', 'left'], space: ['tight', 'normal', 'wide'], caps: ['typed', 'upper', 'lower'], move: ['none', 'float', 'sway', 'pulse', 'shake'], speed: ['slow', 'normal', 'fast'] };
  const PICKF = { ...SHAPE, dcol: ['gold', 'gray', ...Object.keys(C)] }, BASEF = { depth: 'big', dcol: 'gold', slant: 'none', space: 'normal', caps: 'typed', move: 'sway', speed: 'normal' };
  const PICKF4 = { ...SHAPE, mix: ['one', 'two', 'three'], f1: FID, f2: FID, f3: FID, side: ['right', 'left', 'down'] }, BASEF4 = { mix: 'three', f1: 'chunky', f2: 'gothic', f3: 'comic', depth: 'big', dcol: '#7a4fc4', side: 'right', slant: 'none', space: 'normal', caps: 'typed', move: 'float', speed: 'normal' };
  const cleanF = (o, v) => { const B = v === 4 ? BASEF4 : BASEF, P = v === 4 ? PICKF4 : PICKF, r = {}; for (const k in B) { const x = o && o[k]; r[k] = (v === 4 && k === 'dcol' ? /^#[0-9a-f]{6}$/.test(x || '') : P[k].includes(x)) ? x : B[k]; } return r; };
  /* Puts text (or a colored name from html()) into a font */
  function font(inner, k) {
    if (!k || (k.v !== 4 && !FONTS[k.c])) return inner; const v = Math.max(0, Math.min(4, k.v | 0)); let o = { depth: 'none', slant: 'none', space: 'normal', caps: 'typed', move: 'none', speed: 'normal', side: 'right' }, fam = 'gf-' + k.c, col = GRAY;
    if (v === 1) o.depth = 'small'; else if (v === 2) { o.depth = 'big'; o.move = 'float'; } else if (v === 3) { o = { ...o, ...cleanF(k.o, 3) }; col = o.dcol === 'gold' ? '#8a5a08' : o.dcol === 'gray' ? GRAY : C[o.dcol][3]; } else if (v === 4) { o = { ...o, ...cleanF(k.o, 4) }; col = o.dcol; fam = mix([o.f1, o.f2, o.f3].slice(0, { one: 1, two: 2, three: 3 }[o.mix])); }
    return `<span class="gf d-${o.depth} i-${o.side} sl-${o.slant} sp-${o.space} cs-${o.caps} m-${o.move} p-${o.speed}" style="font-family:'${fam}',Figtree,system-ui,sans-serif;--dc:${col}"><span>${inner}</span></span>`;
  }
  /* A whole name: text, its color and its font */
  // with no name color on, the rarer fonts bring their own metal: shiny silver, legendary steel, gweeban gold
  const look = (text, nameK, fontK) => { const v = fontK && FONTS[fontK.c] ? fontK.v | 0 : 0; return font(!(nameK && (nameK.v === 4 || C[nameK.c])) && v > 0 && v < 4 ? `<span class="gn mt${v}">${esc(text)}</span>` : html(text, nameK), fontK); };

  /* The customizer, for a gweeban (v 3) or a 4th Dimensional (v 4). form() is the controls; each has data-k, and its value is the setting */
  const big = x => x[0].toUpperCase() + x.slice(1), sel = (k, t, l, v) => `<label>${t}<select id="o-${k}" data-k="${k}">${l.map(([a, b]) => `<option value="${a}"${a === v ? ' selected' : ''}>${b}</option>`).join('')}</select></label>`, col = (k, t, v) => `<label>${t}<input type="color" id="o-${k}" data-k="${k}" value="${v}"></label>`;
  function form(kind, v, opts) {
    if (kind === 'font') {
      const o = cleanF(opts, v), L = { typed: 'As typed', upper: 'ALL CAPS', lower: 'all lowercase' }, F = FID.map(x => [x, FONTS[x][0]]), n = { one: 1, two: 2, three: 3 }[o.mix], g = (t, l) => `<fieldset><legend>${t}</legend><div class="opts">${l.filter(Boolean).join('')}</div></fieldset>`, P = k => SHAPE[k].map(x => [x, L[x] || big(x)]);
      return (v === 4 ? g('Fonts', [sel('mix', 'Mix', [['one', 'One font'], ['two', 'Two fonts'], ['three', 'Three fonts']], o.mix), sel('f1', n > 1 ? 'Font 1' : 'Font', F, o.f1), n > 1 && sel('f2', 'Font 2', F, o.f2), n > 2 && sel('f3', 'Font 3', F, o.f3)]) : '') +
        g('3D letters', [sel('depth', 'Thickness', P('depth'), o.depth), o.depth !== 'none' && (v === 4 ? col('dcol', 'Color', o.dcol) : sel('dcol', 'Color', PICKF.dcol.map(x => [x, C[x] ? C[x][0] : big(x)]), o.dcol)), v === 4 && o.depth !== 'none' && sel('side', 'Direction', PICKF4.side.map(x => [x, big(x)]), o.side)]) +
        g('Shape', [sel('slant', 'Slant', P('slant'), o.slant), sel('space', 'Letter spacing', P('space'), o.space), sel('caps', 'Capital letters', P('caps'), o.caps)]) + g('Motion', [sel('move', 'Movement', P('move'), o.move), sel('speed', 'Speed', P('speed'), o.speed)]);
    }
    if (v !== 4) { const o = clean(opts), T = { fill: kind === 'name' ? 'Letters' : 'Middle', gild: 'Edge', shim: 'Shimmer', glow: 'Glow', speed: 'Speed' }; return `<div class="opts">${Object.entries(PICK).map(([k, l]) => sel(k, T[k], l.map(x => [x, x === 'own' ? (k === 'glow' ? 'Same as the color' : 'The color you rolled') : C[x] ? C[x][0] : big(x)]), o[k])).join('')}</div>`; }
    const o = clean4(opts), grp = (t, l) => `<fieldset><legend>${t}</legend><div class="opts">${l.filter(Boolean).join('')}</div></fieldset>`, many = ['one', 'One color'], two = ['two', 'Two colors'], n = { one: 1, two: 2, three: 3, rainbow: 0 };
    return grp(kind === 'name' ? 'Letters' : 'Middle', [sel('fill', 'Colors', [many, two, ['three', 'Three colors'], ['rainbow', 'Rainbow']], o.fill), n[o.fill] > 0 && col('c1', n[o.fill] > 1 ? 'Color 1' : 'Color', o.c1), n[o.fill] > 1 && col('c2', 'Color 2', o.c2), n[o.fill] > 2 && col('c3', 'Color 3', o.c3)]) +
      grp('Edge', [sel('edge', 'Thickness', PICK4.edge.map(x => [x, big(x)]), o.edge), o.edge !== 'none' && sel('efill', 'Colors', [many, two, ['rainbow', 'Rainbow']], o.efill), o.edge !== 'none' && n[o.efill] > 0 && col('e1', n[o.efill] > 1 ? 'Color 1' : 'Color', o.e1), o.edge !== 'none' && n[o.efill] > 1 && col('e2', 'Color 2', o.e2)]) +
      grp('Shimmer', [sel('shim', 'Type', [['none', 'None'], ['color', 'One color'], ['rainbow', 'Rainbow']], o.shim), o.shim === 'color' && col('s1', 'Color', o.s1)]) +
      grp('Glow', [sel('glow', 'Type', [['none', 'None'], ['color', 'One color'], ['rainbow', 'Rainbow']], o.glow), o.glow === 'color' && col('g1', 'Color', o.g1), o.glow === 'color' && sel('gsize', 'Size', PICK4.gsize.map(x => [x, big(x)]), o.gsize)]) +
      grp('Motion', [sel('move', 'Colors slide', [['yes', 'Yes'], ['no', 'No']], o.move), sel('dir', 'Blend direction', [['across', 'Side to side'], ['down', 'Up and down']], o.dir), sel('speed', 'Speed', PICK4.speed.map(x => [x, big(x)]), o.speed)]);
  }
  const fix = (kind, v, o) => kind === 'font' ? cleanF(o, v) : v === 4 ? clean4(o) : clean(o);
  document.head.append(Object.assign(document.createElement('style'), { textContent: `
.gf{display:inline-block;max-width:100%;font-weight:400}.gf>span{display:inline-block;max-width:100%}.gf .gn{letter-spacing:inherit;padding-top:.12em;padding-bottom:.28em;margin:-.12em 0 -.28em}
.gn.mt1{background:linear-gradient(110deg,#aab2c0 0 36%,#fff 47%,#fff 53%,#aab2c0 64%) 0 0/250% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:gnS 3.4s linear infinite}.gn.mt2{background:linear-gradient(#fff 22%,#c3cad6 55%,#8e98a9 88%);-webkit-background-clip:text;background-clip:text;color:transparent}
.gn.mt3{background:linear-gradient(110deg,#e0a526 0%,#f5c542 22%,#fff3c4 34%,#ffd75e 44%,#e0a526 62%,#f5c542 100%) 0 0/250% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:gnS 4s linear infinite}
.gf.i-right{--dx:.036em;--dy:.03em}.gf.i-left{--dx:-.036em;--dy:.03em}.gf.i-down{--dx:0em;--dy:.045em}
.gf.d-small>span{filter:drop-shadow(var(--dx) var(--dy) 0 var(--dc)) drop-shadow(var(--dx) var(--dy) 0 var(--dc))}
.gf.d-big>span{filter:drop-shadow(var(--dx) var(--dy) 0 var(--dc)) drop-shadow(calc(2*var(--dx)) calc(2*var(--dy)) 0 var(--dc)) drop-shadow(var(--dx) var(--dy) 0 rgba(0,0,0,.55))}
.gf.sl-right>span{transform:skewX(-12deg)}.gf.sl-left>span{transform:skewX(12deg)}.gf.sp-tight{letter-spacing:-.04em}.gf.sp-wide{letter-spacing:.12em}.gf.cs-upper{text-transform:uppercase}.gf.cs-lower{text-transform:lowercase}
.gf{--mt:3.2s}.gf.p-slow{--mt:5.5s}.gf.p-fast{--mt:1.6s}.gf.m-float{animation:gfF var(--mt) ease-in-out infinite}.gf.m-sway{animation:gfS var(--mt) ease-in-out infinite;transform-origin:50% 100%}.gf.m-pulse{animation:gfP var(--mt) ease-in-out infinite}.gf.m-shake{animation:gfK calc(var(--mt)/8) linear infinite}
@keyframes gfF{0%,100%{transform:translateY(.07em)}50%{transform:translateY(-.09em)}}@keyframes gfS{0%,100%{transform:rotate(-1.6deg)}50%{transform:rotate(1.6deg)}}@keyframes gfP{0%,100%{transform:scale(.97)}50%{transform:scale(1.03)}}@keyframes gfK{0%,100%{transform:translate(0,0)}25%{transform:translate(.025em,-.02em)}50%{transform:translate(-.02em,.025em)}75%{transform:translate(.02em,.02em)}}
@media (prefers-reduced-motion:reduce){.gf,.gn.mt1,.gn.mt3{animation:none!important}}
` + '.gform fieldset{border:0;margin:0 0 14px;padding:0}.gform legend{padding:0;margin-bottom:6px;font-weight:700;color:#f2f3f5}.gform input[type=color]{padding:4px;height:44px;cursor:pointer}' }));
  window.GName = { COLORS: C, IDS: Object.keys(C), VERSIONS: V, PICK, BASE, BASE4, FONTS, clean, clean4, fix, form, html, edge, font, look };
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
  const inside = e => e.classList.contains('gnw') ? N.look(e.dataset.n, on(e.dataset.p, 'name'), on(e.dataset.p, 'font')) : N.edge(e.classList.contains('grg') ? 'ring' : 'box', on(e.dataset.p, e.classList.contains('grg') ? 'ring' : 'box'));
  const name = (pid, text) => pid ? `<span class="gnw" data-p="${esc(pid)}" data-n="${esc(text)}">${N.look(text, on(pid, 'name'), on(pid, 'font'))}</span>` : esc(text);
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
    /* The same for shrine things: { name, ring, font, box }, each { c: color, v: version, o: gweeban setup } */
    dress(pid, d) { dress[pid] = d || {}; paint(); subs.forEach(f => { try { f(); } catch (e) {} }); },
    /* For the games, which build pages from elements: wraps an avatar and adds the player's frame */
    wrap(img, pid) { if (!pid) return img; const s = document.createElement('i'); s.className = 'gav'; s.append(img); s.insertAdjacentHTML('beforeend', window.GLook.frame(pid)); return s; },
    onChange(f) { subs.push(f); }
  };
  load();
})();
