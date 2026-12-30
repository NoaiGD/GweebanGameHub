/* Gweeban Casino: what every table shares. Joe and his moods, the wallet in the corner, percent chips and falling coins.
   Load after profile.js, casino.js and joe.js. A game using this has:
     staked()  coins on the table right now        purse()  coins left to bet
   and sets `frozen` to a number while a result is still being shown, so the wallet doesn't give it away. */
const $ = id => document.getElementById(id);
const EMBEDDED = window.parent !== window; document.documentElement.classList.toggle('inhub', EMBEDDED);
const SPEED = window.CASINO_SPEED || 1, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const el = (t, p = {}, ...k) => { const e = Object.assign(document.createElement(t), p); k.forEach(x => x != null && e.append(x)); return e; };
const pickOne = (a, not) => { const b = a.length > 1 ? a.filter(x => x !== not) : a; return b[Math.floor(Math.random() * b.length)]; };
const coin = n => GCoin.ICON + ' ' + GCoin.fmt(n);

/* ================= Joe =================
   Furious when you win, delighted when you don't. Pictures are from assets/chars.
   What he says is in casino/joe-lines.txt. */
const JOE = {
  idle: ['c01'], spin: ['c22', 'c05', 'c23'],
  mad: ['c10', 'c11', 'c17', 'c21'], rage: ['c21', 'c14', 'c11'], smug: ['c08', 'c15', 'c19', 'c18', 'c13', 'c02', 'c09'], even: ['c20', 'c12']
};
const FEET = new Set(['c02', 'c05', 'c08', 'c10']);       // full-body pictures: a bow tie would end up under his shoes
let faceNow = 'c01';
const SAYS = { idle: 'PLACE YOUR BETS', spin: 'SPINNING', mad: 'YOU WIN', rage: 'BIG WIN', smug: 'YOU LOSE', small: 'SMALL WIN', even: 'BREAK EVEN', broke: 'OUT OF COINS', nomore: 'NOTHING LEFT TO BET', poor: "CAN'T AFFORD IT",
  slotidle: 'SLOTS: WAITING', slotspin: 'SLOTS: SPINNING', slotwin: 'SLOTS: YOU WIN', threejoes: 'THREE JOES', jackpot: 'JACKPOT', deluxeidle: 'DELUXE: WAITING', freespins: 'FREE SPINS',
  bjidle: 'BLACKJACK: WAITING', bjturn: 'BLACKJACK: YOUR MOVE', bjback: 'BLACKJACK: YOU CAME BACK', bjwin: 'BLACKJACK: YOU WIN', bjnatural: 'YOU GOT BLACKJACK', bjdealer: 'JOE GOT BLACKJACK', bjbust: 'YOU BUST' };
const say = k => { $('say').textContent = JoeSays(SAYS[k]); };
for (const id of new Set(Object.values(JOE).flat())) new Image().src = `../assets/chars/${id}.webp`;
function joe(mood, lines = mood) {
  const f = $('face'); faceNow = pickOne(JOE[mood], faceNow); $('joe').src = `../assets/chars/${faceNow}.webp`;
  f.className = 'face'; void f.offsetWidth; f.classList.add(mood); f.classList.toggle('feet', FEET.has(faceNow)); f.dataset.mood = mood;
  say(lines);
}

/* ================= Wallet and chips ================= */
// Chips are a percent of what's in your wallet at the start of the round. The database still gets whole coins.
const CHIPS = [[1, '#6d7480'], [5, '#b8232f'], [10, '#2f6fb0'], [25, '#1f8f4e'], [50, '#24262b'], [75, '#6b2fb3'], ['all', '#b07a0c']];
let chip = 5, frozen = null;
const pctOf = a => GCoin.coins ? a / GCoin.coins * 100 : 0;
const toCoins = p => p >= 100 ? GCoin.coins : Math.max(1, Math.floor(GCoin.coins * p / 100));       // never less than 1 coin
const showP = p => p > 0 && p < 1 ? '<1%' : Math.min(100, Math.round(p)) + '%';
function buildChips(changed) {
  for (const [v, c] of CHIPS) { const b = el('button', { type: 'button', textContent: v === 'all' ? 'All' : v + '%', onclick: () => { chip = v; changed(); } }); b.dataset.v = v; b.style.setProperty('--c', c); b.setAttribute('aria-label', v === 'all' ? 'Everything you have left' : v + ' percent of your wallet'); $('chips').append(b); }
}
function drawPurse() {
  const p = $('purse');
  if (GCoin.state !== 'ready') { p.innerHTML = ''; return; }
  p.innerHTML = `<b>${coin(purse())}</b><small>${staked() ? `${GCoin.fmt(staked())} on the table` : `Next coin mined in ${GCoin.clock(GCoin.next.left)}`}</small>`;
}
setInterval(() => { if (GCoin.state === 'ready') drawPurse(); }, 1000);
function gate() {
  const g = $('gate'), s = GCoin.state, b = $('gateBtn'); g.classList.toggle('hidden', s === 'ready' || s === 'loading');
  $('gateMsg').textContent = s === 'signin' ? 'You need a Gweeban profile to play. Every wallet starts with 1,000 Gweebcoin.' : s === 'setup' ? "The casino isn't open yet. Joe is still counting the coins." : GCoin.message;
  b.classList.toggle('hidden', s === 'setup'); b.textContent = s === 'signin' ? 'Sign in' : 'Try again';
  b.onclick = () => { if (s === 'signin') { if (EMBEDDED) window.parent.postMessage('gweeba-signin', '*'); else location.href = '../'; } else GCoin.load(); };
}
function rain(n) { for (let i = 0; i < n; i++) { const c = el('i', { className: 'conf' }); c.innerHTML = GCoin.ICON; Object.assign(c.style, { left: Math.random() * 98 + '%', animationDuration: 1.8 + Math.random() * 1.8 + 's', animationDelay: Math.random() * .7 + 's' }); document.body.append(c); setTimeout(() => c.remove(), 4600); } }

document.querySelector('.back').addEventListener('click', e => { if (EMBEDDED) { e.preventDefault(); window.parent.postMessage('gweeba-home', '*'); } });
if (window.GP) GP.clock('casino');
