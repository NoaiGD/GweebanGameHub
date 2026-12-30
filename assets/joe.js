/* Joe's lines live in casino/joe-lines.txt, so they can be changed without touching any code.
   This reads that file. If it's missing, or a heading has nothing under it, Joe falls back to one plain line. */
(function () {
  if (window.JoeSays) return;
  const PLAIN = { 'WELCOME': 'Welcome to my casino.', 'PLACE YOUR BETS': 'Place your bets.', 'SPINNING': 'No more bets.', 'YOU WIN': 'You win.', 'BIG WIN': 'You win big.', 'YOU LOSE': 'You lose.',
    'SMALL WIN': 'You got some of it back.', 'BREAK EVEN': 'You broke even.', 'OUT OF COINS': "You're out of Gweebcoin.", 'NOTHING LEFT TO BET': "That's everything you've got.", "CAN'T AFFORD IT": "You can't afford that.",
    'SLOTS: WAITING': 'Pull the lever.', 'SLOTS: SPINNING': 'Here we go.', 'SLOTS: YOU WIN': 'You win.', 'THREE JOES': 'Three of me.', 'JACKPOT': 'Jackpot.', 'DELUXE: WAITING': 'Go on then.', 'FREE SPINS': 'Free spins.',
    'STORE: WELCOME': 'Take a look around.', 'STORE: YOU BUY SOMETHING': 'Pleasure doing business.', 'STORE: EMPTY SHELVES': "Nothing yet. Come back later.",
    'BLACKJACK: WAITING': 'Sit down.', 'BLACKJACK: YOUR MOVE': 'Your move.', 'BLACKJACK: YOU CAME BACK': 'We were in the middle of a hand.', 'BLACKJACK: YOU WIN': 'You win.', 'YOU GOT BLACKJACK': 'Blackjack.', 'JOE GOT BLACKJACK': 'Blackjack. Mine.', 'YOU BUST': 'Too many.' };
  const tidy = s => s.toUpperCase().replace(/[\u2018\u2019`]/g, "'").replace(/\s+/g, ' ').trim();      // Word and phones like to swap in curly quotes
  const here = document.currentScript ? document.currentScript.src.replace(/assets\/joe\.js.*$/, '') : '';
  let lines = {}; const last = {};
  function parse(txt) {
    const out = {}; let h = null;
    for (const raw of txt.replace(/^\uFEFF/, '').split(/\r\n|\r|\n/)) {
      const s = raw.trim(); if (!s || s[0] === '#') continue;
      const m = /^\[(.+)\]$/.exec(s); if (m) { h = tidy(m[1]); out[h] = out[h] || []; continue; }
      if (h) out[h].push(s);
    }
    return out;
  }
  const ready = fetch(here + 'casino/joe-lines.txt', { cache: 'no-cache' }).then(r => { if (!r.ok) throw 0; return r.text(); }).then(t => { lines = parse(t); }).catch(() => {});
  window.JoeSays = Object.assign(kind => {          // a random line for this moment, never the same one twice in a row
    const all = lines[kind] && lines[kind].length ? lines[kind] : [PLAIN[kind] || '...'], a = all.length > 1 ? all.filter(x => x !== last[kind]) : all;
    return last[kind] = a[Math.floor(Math.random() * a.length)] || all[0];
  }, { ready, parse, KINDS: Object.keys(PLAIN), all: () => lines });
})();
