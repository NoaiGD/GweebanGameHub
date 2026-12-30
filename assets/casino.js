/* Gweeban Casino: the Gweebcoin wallet, shared by the casino tab and every casino game.
   The database holds the balance and decides every result (gweeban-casino-setup.sql). This file only asks and shows. */
(function () {
  if (window.GCoin) return;
  const perCoin = () => (w && +w.per) || 1728;            // seconds to mine one coin. The database sets it (casino_rate): 1728 is 50 a day
  let w = null, at = 0, state = 'loading', msg = '', held = 0;      // held: coins on the table or on a spinning wheel
  const subs = [], tell = () => subs.forEach(f => { try { f(); } catch (e) {} });
  const elapsed = () => w ? Math.max(0, +w.since + (Date.now() - at) / 1000) : 0;
  function take(r) { w = r; at = Date.now(); state = 'ready'; msg = ''; tell(); return r; }
  function fail(e) {
    if (e && (e.status === 404 || /casino_/.test(e.message || ''))) { state = 'setup'; msg = "The casino isn't open yet."; }
    else if (e && e.status === 401) { state = 'signin'; msg = 'Sign in to get a wallet.'; }
    else { state = w ? 'ready' : 'error'; msg = "Couldn't reach the server. Check your connection and try again."; }
    tell();
  }
  const signedIn = () => !!(window.GP && GP.me());
  let loading = null;
  function load() {
    if (!window.GP) { state = 'error'; msg = "Profiles couldn't load. Refresh the page to try again."; tell(); return Promise.resolve(); }
    if (!signedIn()) { w = null; state = 'signin'; msg = 'Sign in to get a wallet.'; tell(); return Promise.resolve(); }
    return loading || (loading = GP.rpc('casino_wallet').then(r => { if (r && r.ok) take(r); else fail({ status: 401 }); }, fail).finally(() => { loading = null; }));
  }
  /* Play a game. Returns the result, or throws an error with a message to show. */
  async function play(fn, body) {
    let r; try { r = await GP.rpc(fn, body); } catch (e) { if (w && e && e.status === 404) throw new Error("This game isn't open yet."); fail(e); throw new Error(msg); }
    if (!r || !r.ok) { load(); throw new Error((r && r.error) || 'Something went wrong. Try again.'); }
    return r;
  }
  const ICON = '<svg class="gcoin" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#b8860b"/><circle cx="12" cy="11.4" r="10.4" fill="#f5c542"/><circle cx="12" cy="11.6" r="7.9" fill="none" stroke="#b8860b" stroke-width="1.3"/><path d="M15.4 9.2a4 4 0 1 0 .5 3.6h-3.3" fill="none" stroke="#7a5200" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  document.head.append(Object.assign(document.createElement('style'), { textContent: '.gcoin{width:1.05em;height:1.05em;vertical-align:-.16em;flex:none}' }));
  window.GCoin = {
    ICON, load, play, take,
    get state() { return state; }, get message() { return msg; }, get wallet() { return w; },
    get coins() { return w ? w.coins + Math.floor(elapsed() / perCoin()) : 0; },        // includes what's been mined since we last asked
    get perCoin() { return perCoin(); }, get perDay() { return Math.round(86400 / perCoin()); },
    get next() { const s = elapsed() % perCoin(); return { left: Math.ceil(perCoin() - s), part: s / perCoin() }; },
    fmt: n => Math.round(n).toLocaleString('en-US'),
    clock: s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'),
    onChange(f) { subs.push(f); }
  };
  if (window.GP) GP.onChange(load);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && state === 'ready' && Date.now() - at > 60000) load(); });
})();
