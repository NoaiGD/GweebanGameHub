/* Sound effects: the on/off switch, the volume and the player. There are no sounds in it yet.
   Used by Gwibbage and by the hub's Settings.
   On/off and volume are shared by the whole site in this browser. */
(function () {
  if (window.GSfx) return;
  const ON = 'gweeba-sfx', VOL = 'gweeba-sfx-volume', DEF = 50;
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  let on = get(ON) !== '0', vol = DEF;
  const readVol = () => { const v = get(VOL); vol = v !== null && v !== '' && !isNaN(+v) ? Math.max(0, Math.min(100, +v)) : DEF; }; readVol();
  let ctx = null, out = null;
  const listeners = [], changed = () => { if (out) out.gain.value = level(); listeners.forEach(f => { try { f(); } catch (e) {} }); };
  const level = () => Math.pow(vol / 100, 1.2) * 1.55;

  /* The sounds. None yet: add one here and it plays wherever the game asks for it by name.
     Each is a function (c, out, t, n): c is the AudioContext, connect to out, start at time t, n is the points scored (if any).
     Gwibbage already asks for: pick, card, crib, deal, cut, peg, score, bell, go, turn, wrong, big, win, lose.
     Settings plays "preview" when the volume is moved. */
  const SOUNDS = {};

  function start() {
    if (!Object.keys(SOUNDS).length) return false;      // nothing to play yet
    if (!ctx) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return false; try { ctx = new A(); } catch (e) { return false; } out = ctx.createGain(); out.gain.value = level(); out.connect(ctx.destination); }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return true;
  }
  // Browsers only allow sound after a click or key press
  ['pointerdown', 'keydown'].forEach(e => addEventListener(e, () => { if (on) start(); }, { capture: true, passive: true }));
  const shown = () => { if (document.visibilityState !== 'visible') return false; try { const f = window.frameElement; if (f && !f.getClientRects().length) return false; } catch (e) {} return true; };
  addEventListener('storage', e => { if (e.key === ON || e.key === VOL || e.key === null) { on = get(ON) !== '0'; readVol(); changed(); } });   // changed in the hub's Settings, or another tab

  window.GSfx = {
    play(name, n, delay = 0) { if (!on || !vol || !SOUNDS[name] || !ctx || ctx.state !== 'running' || !shown()) return; try { SOUNDS[name](ctx, out, ctx.currentTime + .005 + delay / 1000, n); window.GSfx.last = name; } catch (e) {} },
    get on() { return on; }, set on(v) { on = !!v; set(ON, on ? '1' : '0'); if (on) start(); changed(); },
    get volume() { return vol; }, set volume(v) { vol = Math.max(0, Math.min(100, +v || 0)); set(VOL, String(vol)); changed(); },
    onChange(f) { listeners.push(f); },
    SOUNDS, level
  };
})();
