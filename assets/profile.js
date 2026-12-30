/* Gweeban profiles: shared by the hub and every game.
   A browser signs in to Supabase anonymously behind the scenes; the player only ever sees a name and a PIN.
   Stats are queued in this browser and merged into the profile a moment later, so playing on two devices
   or in two games at once adds up instead of overwriting. */
(function () {
  if (window.GP) return;
  const SB_URL = window.GP_URL || 'https://stvsfvrppqlzwphkkrrx.supabase.co';
  const SB_KEY = window.GP_KEY || 'sb_publishable_dsLbpOcX8ZqQYNNvt-x7mQ_oVn8bw6i';   // publishable key: safe in the browser
  const SK = 'gp-session', MK = 'gp-me', QK = 'gp-queue', LK = 'gp-lock', IK = 'gp-imported';
  const CHARS = ['c01','c02','c03','c04','c05','c06','c07','c08','c09','c10','c11','c12','c13','c14','c15','c17','c18','c19','c20','c21','c22','c23'];
  const ls = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} }
  };
  const now = () => Math.floor(Date.now() / 1000);
  const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);

  /* ---------------- network ---------------- */
  async function raw(path, method, body, token, prefer) {
    const h = { apikey: SB_KEY };
    if (body !== undefined) h['Content-Type'] = 'application/json';
    if (token) h.Authorization = 'Bearer ' + token;
    if (prefer) h.Prefer = prefer;
    const r = await fetch(SB_URL + path, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) });
    const txt = await r.text();
    let data = null; try { data = txt ? JSON.parse(txt) : null; } catch (e) { data = txt; }
    if (!r.ok) {
      const msg = data && (data.message || data.msg || data.error_description || data.error);
      throw Object.assign(new Error(msg || ('Error ' + r.status)), { status: r.status, data });
    }
    return data;
  }
  async function req(path, { method = 'GET', body, auth = false, prefer } = {}) {
    if (!auth) return raw(path, method, body, null, prefer);
    let s = await session();
    if (!s) throw Object.assign(new Error('Not signed in'), { status: 401 });
    try { return await raw(path, method, body, s.access_token, prefer); }
    catch (e) {
      if (e.status !== 401) throw e;
      s = await refresh(true);
      if (!s) throw e;
      return raw(path, method, body, s.access_token, prefer);
    }
  }

  /* ---------------- hidden login (anonymous Supabase session) ---------------- */
  function saveSession(d) {
    const s = { access_token: d.access_token, refresh_token: d.refresh_token,
      expires_at: d.expires_at || now() + (d.expires_in || 3600), user_id: d.user && d.user.id };
    ls.set(SK, s); return s;
  }
  let refreshing = null;
  function refresh(force) {
    if (refreshing) return refreshing;
    refreshing = (async () => {
      const s = ls.get(SK, null);
      if (!s) return null;
      if (!force && s.expires_at - 60 > now()) return s;
      try { return saveSession(await raw('/auth/v1/token?grant_type=refresh_token', 'POST', { refresh_token: s.refresh_token })); }
      catch (e) {
        const cur = ls.get(SK, null);
        if (cur && cur.refresh_token !== s.refresh_token) return cur;   // another tab or game already refreshed it
        if (e.status === 400 || e.status === 401 || e.status === 403) { ls.del(SK); setMe(null); return null; }
        throw e;   // offline: keep the session and try later
      }
    })();
    return refreshing.finally(() => { refreshing = null; });
  }
  async function session() {
    const s = ls.get(SK, null);
    if (!s) return null;
    return s.expires_at - 60 > now() ? s : refresh(false);
  }
  async function ensureSession() {
    return (await session()) || saveSession(await raw('/auth/v1/signup', 'POST', {}));
  }

  /* ---------------- who is signed in ---------------- */
  let me = ls.get(MK, null);
  const listeners = [];
  function setMe(m) {
    const same = JSON.stringify(m) === JSON.stringify(me);
    me = m;
    if (m) ls.set(MK, m); else ls.del(MK);
    if (!same) listeners.forEach(f => { try { f(me); } catch (e) {} });
  }
  window.addEventListener('storage', e => {           // a game frame or another tab signed in or out
    if (e.key === MK || e.key === null) { me = ls.get(MK, null); listeners.forEach(f => { try { f(me); } catch (x) {} }); }
  });
  async function syncMe() {
    if (!ls.get(SK, null)) { setMe(null); return null; }
    const rows = await req('/rest/v1/profile_devices?select=profile_id,profiles(id,name,avatar,created_at)', { auth: true });
    const p = rows && rows[0] && rows[0].profiles;
    setMe(p ? { id: p.id, name: p.name, avatar: p.avatar, created_at: p.created_at } : null);
    return me;
  }

  async function create(name, pin, avatar) {
    await flush().catch(() => {});
    await ensureSession();
    const r = await req('/rest/v1/rpc/create_profile', { method: 'POST', auth: true, body: { p_name: name, p_pin: pin, p_avatar: avatar || 'c01' } });
    if (!r || !r.ok) throw new Error((r && r.error) || 'Something went wrong');
    await syncMe(); importLocal(); return me;
  }
  async function signIn(name, pin) {
    await flush().catch(() => {});
    await ensureSession();
    const r = await req('/rest/v1/rpc/sign_in_profile', { method: 'POST', auth: true, body: { p_name: name, p_pin: pin } });
    if (!r || !r.ok) throw new Error((r && r.error) || 'Something went wrong');
    await syncMe(); importLocal(); return me;
  }
  async function signOut() {
    await flush().catch(() => {});
    const s = ls.get(SK, null);
    if (s && s.user_id) { try { await req('/rest/v1/profile_devices?user_id=eq.' + s.user_id, { method: 'DELETE', auth: true }); } catch (e) {} }
    ls.set(QK, []);
    setMe(null);
  }
  async function rename(name, pin) {
    let r;
    try { r = await req('/rest/v1/rpc/rename_profile', { method: 'POST', auth: true, body: { p_new_name: name, p_pin: pin } }); }
    catch (e) { if (e.status === 404 || /rename_profile/.test(e.message || '')) throw new Error("Name changes aren't switched on yet."); throw e; }
    if (!r || !r.ok) throw new Error((r && r.error) || 'Something went wrong');
    await syncMe(); return me;
  }
  async function setAvatar(id) {
    if (!me || !CHARS.includes(id)) return;
    await req('/rest/v1/profiles?id=eq.' + me.id + '&select=id', { method: 'PATCH', auth: true, body: { avatar: id }, prefer: 'return=representation' });
    setMe(Object.assign({}, me, { avatar: id }));
  }

  /* ---------------- stats ----------------
     track(game, ops) with any of:
       add:{key:n}  max:{key:n}  min:{key:n}  set:{key:v}
       union:{key:[...]} or union:{key:{sub:[...]}}
       streak:[{k:'streak', b:'best_streak', win:true}]
       top:[{k:'top_times', v:61234, n:10, d:'2026-12-18'}]   keep the n lowest values, each with its date
       best:[{k:'best_move', v:87, item:{word:'SLAYER'}}]       keep the item with the highest v
       guard:{key:value}   skip the whole thing if key already equals value (e.g. today's daily) */
  function applyOps(S, g, o) {
    const t = S[g] && typeof S[g] === 'object' ? S[g] : (S[g] = {});
    const get = k => k.split('.').reduce((a, p) => (a == null ? undefined : a[p]), t);
    const put = (k, v) => { const ps = k.split('.'); let a = t;
      for (let i = 0; i < ps.length - 1; i++) { if (typeof a[ps[i]] !== 'object' || a[ps[i]] === null) a[ps[i]] = {}; a = a[ps[i]]; }
      a[ps[ps.length - 1]] = v; };
    // Gweeble keeps each player's 10 fastest runs. Start the list from the best time saved before this existed.
    if (g === 'gweeble' && o.top && !Array.isArray(t.top_times) && typeof t.best_time === 'number') t.top_times = [{ t: t.best_time, d: null }];
    if (o.guard) { for (const [k, v] of Object.entries(o.guard)) if (get(k) === v) return; for (const [k, v] of Object.entries(o.guard)) put(k, v); }
    for (const [k, n] of Object.entries(o.add || {})) put(k, (+get(k) || 0) + (+n || 0));
    for (const [k, n] of Object.entries(o.max || {})) { const c = get(k); if (c == null || n > c) put(k, n); }
    for (const [k, n] of Object.entries(o.min || {})) { const c = get(k); if (c == null || n < c) put(k, n); }
    for (const [k, v] of Object.entries(o.set || {})) put(k, v);
    const uni = (a, b) => [...new Set([...(Array.isArray(a) ? a : []), ...b])];
    for (const [k, v] of Object.entries(o.union || {})) {
      if (Array.isArray(v)) put(k, uni(get(k), v));
      else for (const [sk, arr] of Object.entries(v)) put(k + '.' + sk, uni(get(k + '.' + sk), arr));
    }
    for (const s of o.top || []) {
      const cur = Array.isArray(get(s.k)) ? get(s.k) : [];
      put(s.k, cur.concat([{ t: s.v, d: s.d || null }]).filter(x => x && typeof x.t === 'number' && x.t > 0).sort((a, b) => a.t - b.t).slice(0, s.n || 10));
    }
    for (const s of o.best || []) {
      const cur = get(s.k);
      if (typeof s.v === 'number' && (!cur || typeof cur.v !== 'number' || s.v > cur.v)) put(s.k, Object.assign({}, s.item || {}, { v: s.v }));
    }
    for (const s of o.streak || []) { const c = s.win ? (+get(s.k) || 0) + 1 : 0; put(s.k, c); if (s.b && c > (+get(s.b) || 0)) put(s.b, c); }
    // counts used by leaderboards
    // "Father Bourban" was a typo for Bourbon: rename old saved finds so they still count once
    if (g === 'gweebillion' && t.found) for (const k in t.found) if (Array.isArray(t.found[k]) && t.found[k].includes('Father Bourban')) t.found[k] = [...new Set(t.found[k].map(x => x === 'Father Bourban' ? 'Father Bourbon' : x))];
    if (g === 'gweeble_all' && Array.isArray(t.fathers) && t.fathers.includes('Bourban')) t.fathers = [...new Set(t.fathers.map(x => x === 'Bourban' ? 'Bourbon' : x))];
    if (g === 'gweebillion' && t.found) t.found_count = Object.values(t.found).reduce((n, a) => n + (Array.isArray(a) ? a.length : 0), 0);
    if ((g === 'gweeble' || g === 'gweeble_all') && t.fathers) t.fathers_count = t.fathers.length;
    if (g === 'gweeble' && t.secrets) t.secrets_count = t.secrets.length;
    if (g === 'wongdle' && t.songs) t.songs_count = t.songs.length;
    if (g === 'gwabble' && t.gweeban_list) t.gweeban_count = t.gweeban_list.length;
    if (g === 'wongdle' && t.secrets) t.secrets_count = t.secrets.length;
  }

  let flushT = 0;
  function schedule(ms) { clearTimeout(flushT); flushT = setTimeout(() => flush().catch(() => {}), ms); }
  function track(game, ops) {
    if (!me || !ops) return;
    const q = ls.get(QK, []);
    q.push({ id: uid(), pid: me.id, g: game, o: ops });
    ls.set(QK, q.slice(-2000));
    schedule(3000);
  }
  let flushing = null;
  function flush() { return flushing || (flushing = doFlush().finally(() => { flushing = null; })); }
  async function doFlush() {
    const lock = ls.get(LK, 0);
    if (lock && Date.now() - lock < 15000) { schedule(4000); return; }   // another game is saving right now
    ls.set(LK, Date.now());
    try {
      if (!me) { ls.set(QK, []); return; }
      const pid = me.id;
      const batch = ls.get(QK, []).filter(x => x.pid === pid);
      if (!batch.length) { ls.set(QK, []); return; }
      for (let attempt = 0; attempt < 6; attempt++) {
        const rows = await req('/rest/v1/profiles?select=stats&id=eq.' + pid);
        if (!rows || !rows.length) { ls.set(QK, []); setMe(null); return; }       // profile was deleted
        const cur = rows[0].stats || {}, v = cur._v;
        const next = JSON.parse(JSON.stringify(cur));
        batch.forEach(x => applyOps(next, x.g, x.o));
        next._v = (+v || 0) + 1;
        const ver = v == null ? 'stats->>_v=is.null' : 'stats->>_v=eq.' + v;
        const up = await req('/rest/v1/profiles?id=eq.' + pid + '&' + ver + '&select=id', { method: 'PATCH', auth: true, body: { stats: next }, prefer: 'return=representation' });
        if (up && up.length) {
          const done = new Set(batch.map(x => x.id));
          ls.set(QK, ls.get(QK, []).filter(x => !done.has(x.id) && x.pid === (me && me.id)));
          lastStats = next; statListeners.forEach(f => { try { f(next); } catch (e) {} });
          return;
        }
        // Nothing saved: either someone else saved first (try again) or this browser isn't linked any more
        const still = await syncMe();
        if (!still || still.id !== pid) { ls.set(QK, []); return; }
      }
      schedule(10000);
    } catch (e) { schedule(30000); }
    finally { ls.del(LK); }
  }
  let lastStats = null; const statListeners = [];

  /* Copy progress this browser earned before profiles existed (once per browser) */
  function importLocal() {
    if (!me || ls.get(IK, false)) return;
    ls.set(IK, me.id);
    const found = ls.get('gweebillion-found', null);
    if (found && typeof found === 'object') {
      const set = {};
      if (localStorage.getItem('gweebillion-dlc') === '1') set.dlc_unlocked = true;
      if (localStorage.getItem('gweebillion-wong') === '1') set.wong_unlocked = true;
      track('gweebillion', { union: { found }, set });
    }
    const fs = ls.get('father-stats', null), ff = ls.get('father-found', null);
    if (fs || ff) {
      const o = { add: {}, max: {}, min: {}, union: {} };
      if (fs) { o.add.rounds_played = fs.played || 0; o.add.rounds_won = fs.won || 0; o.add.rounds_lost = Math.max(0, (fs.played || 0) - (fs.won || 0));
        o.max.streak = fs.streak || 0; o.max.best_streak = fs.best || 0; if (fs.fastest != null) { o.min.best_time = fs.fastest; o.add.runs_completed = 1; } }
      if (Array.isArray(ff)) { const SEC = ['Z', 'Freak', 'Sauce'];
        o.union.fathers = ff.filter(n => !SEC.includes(n)); o.union.secrets = ff.filter(n => SEC.includes(n)); }
      track('gweeble', o);
    }
    const ws = ls.get('wongdle-stats', null), wp = ls.get('wongdle-practice-stats', null);
    const sec = ls.get('wongdle-secrets', []), dy = ls.get('wongdle-daily', null);
    if (ws || wp || (sec && sec.length)) {
      const o = { add: {}, max: {}, set: {}, union: {} };
      const take = (st, p) => { if (!st) return; o.add[p + '_played'] = st.played || 0; o.add[p + '_won'] = st.won || 0;
        o.max[p + '_streak'] = st.streak || 0; o.max[p + '_best_streak'] = st.best || 0;
        (st.dist || []).forEach((n, i) => { if (n) o.add[p + '_dist.' + (i + 1)] = n; }); };
      take(ws, 'daily'); take(wp, 'practice');
      if (Array.isArray(sec) && sec.length) o.union.secrets = sec;
      if (dy && dy.done && dy.date) o.set.last_daily = dy.date;
      track('wongdle', o);
    }
  }

  /* ---------------- time played ----------------
     clock('gweeble') counts seconds while this game is on screen and someone touched it in the last 2 minutes */
  function clock(game, isOn) {
    let acc = 0, last = Date.now();
    const poke = () => { last = Date.now(); };
    ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(ev => addEventListener(ev, poke, { passive: true, capture: true }));
    const shown = () => {
      if (document.visibilityState !== 'visible') return false;
      try { const f = window.frameElement; if (f && !f.getClientRects().length) return false; } catch (e) {}
      return isOn ? !!isOn() : true;
    };
    const save = () => { if (acc >= 5 && me) { track(game, { add: { seconds: acc } }); acc = 0; } };
    setInterval(() => { if (shown() && Date.now() - last < 120000) acc++; if (acc >= 60) save(); }, 1000);
    addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') save(); });
    addEventListener('pagehide', save);
  }

  /* ---------------- reading ---------------- */
  const LB = {
    gweebillion: 'v:stats->gweebillion->found_count',
    gweeble: 'v:stats->gweeble->best_time,n:stats->gweeble->runs_completed,top:stats->gweeble->top_times',
    gweeble_all: 'v:stats->gweeble_all->best_time,n:stats->gweeble_all->runs_completed,top:stats->gweeble_all->top_times',
    wongdle: 'v:stats->wongdle->daily_streak,b:stats->wongdle->daily_best_streak,last:stats->wongdle->last_daily',
    gwibble: 'v:stats->gwibble->points,w:stats->gwibble->wins,n:stats->gwibble->games',
    gwabble: 'v:stats->gwabble->points,w:stats->gwabble->wins,n:stats->gwabble->games',
    gwibbage: 'v:stats->gwibbage->wins,n:stats->gwibbage->games,k:stats->gwibbage->skunks'
  };
  // Database functions. rpc() is for the signed-in player, publicRpc() for things anyone can see.
  const rpc = (name, body) => req('/rest/v1/rpc/' + name, { method: 'POST', auth: true, body: body || {} });
  const publicRpc = (name, body) => req('/rest/v1/rpc/' + name, { method: 'POST', body: body || {} });
  const leaderboard = game => game === 'casino' ? publicRpc('casino_rich') : req('/rest/v1/profiles?select=id,name,avatar,' + LB[game] + ',badges_earned(badge)&limit=1000');
  // The list of every badge (name, colour, whether it shows next to names). Empty until the badge setup has been run.
  let catalog = null;
  function badgeCatalog() {
    return catalog || (catalog = req('/rest/v1/badge_catalog?select=id,name,description,color,by_name,sort&order=sort')
      .catch(() => { setTimeout(() => { catalog = null; }, 60000); return []; }));
  }
  async function profile(id) {
    const [p, b, w] = await Promise.all([
      req('/rest/v1/profiles?select=id,name,avatar,stats,created_at&id=eq.' + encodeURIComponent(id)),
      req('/rest/v1/badges_earned?select=badge,earned_at&profile_id=eq.' + encodeURIComponent(id) + '&order=earned_at'),
      req('/rest/v1/casino_wallets?select=*&profile_id=eq.' + encodeURIComponent(id)).catch(() => null)     // null until the casino is set up
    ]);
    return p && p[0] ? Object.assign(p[0], { badges: b || [], wallet: (w && w[0]) || null }) : null;
  }

  window.GP = {
    CHARS,
    me: () => me,
    onChange(f) { listeners.push(f); },
    onStats(f) { statListeners.push(f); },
    create, signIn, signOut, setAvatar, rename, syncMe, track, flush, clock, leaderboard, profile, rpc, publicRpc,
    players: () => req('/rest/v1/profiles?select=id,name,avatar,sb:stats->hub->shown_badges,badges_earned(badge)&order=name&limit=1000'),
    badgeCatalog,
    config: { url: SB_URL, key: SB_KEY },
    pending: () => ls.get(QK, []).length
  };

  // On load: catch up on anything left unsaved, and (outside the hub's frames) check we're still linked
  setTimeout(() => {
    if (window.parent === window && ls.get(SK, null)) syncMe().then(() => { if (me) importLocal(); }).catch(() => {});
    if (ls.get(QK, []).length) schedule(2500);
  }, 0);
})();
