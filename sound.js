/* Sound: only what you would hear at a real table. Cards, pegs, wood. No music, no jingles, nothing when you press a button.
   Every sound is cut from real recordings (recordings.js) and played a little different each time. */
const Sound = (() => {
  let ac = null, out = null, room = null, on = true, last = {}; const BUF = {};
  function wake() {
    if (!on) return null; try {
      if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); const q = ac.createDynamicsCompressor(), low = ac.createBiquadFilter(), high = ac.createBiquadFilter(); q.threshold.value = -14; q.ratio.value = 3; low.type = 'highpass'; low.frequency.value = 90; high.type = 'highshelf'; high.frequency.value = 6500; high.gain.value = -4; out = ac.createGain(); out.gain.value = 1.5; out.connect(low); low.connect(high); high.connect(q); q.connect(ac.destination);
        /* a small quiet room: you hear the walls for a fifth of a second */
        const n = ac.sampleRate * .22 | 0, b = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { y += (Math.random() * 2 - 1 - y) * .35; d[i] = y * Math.exp(-7 * i / n) * (i < ac.sampleRate * .004 ? 0 : 1) } } const v = ac.createConvolver(); v.buffer = b; room = ac.createGain(); room.gain.value = .5; room.connect(v); v.connect(out);
        const R = window.realSounds; if (R) { const s = atob(R.data), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); const all = new Int16Array(u.buffer); for (const k in R.at) BUF[k] = R.at[k].map(([a, l]) => { const e = ac.createBuffer(1, l, R.rate), d = e.getChannelData(0); for (let i = 0; i < l; i++) d[i] = all[a + i] / 32768; return e }) } }
      if (ac.state !== 'running') ac.resume(); return ac
    } catch (e) { return null }
  }
  /* v loudness, x left to right, r pitch, t later */
  function play(k, { v = .5, x = 0, r = 1, t = 0, wet = .12, soft = 0 } = {}) { if (!on || !wake() || !BUF[k]) return; const l = BUF[k]; let i = Math.random() * l.length | 0; if (l.length > 1 && i === last[k]) i = (i + 1) % l.length; last[k] = i; const s = ac.createBufferSource(), g = ac.createGain(), p = ac.createStereoPanner?.(), t0 = ac.currentTime + t; s.buffer = l[i]; s.playbackRate.value = r * (.94 + Math.random() * .12); g.gain.value = v; s.connect(g); let o = g; if (soft) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = soft; o.connect(f); o = f } if (p) { p.pan.value = Math.max(-1, Math.min(1, x)); o.connect(p); o = p } o.connect(out); if (wet) { const w = ac.createGain(); w.gain.value = wet; o.connect(w); w.connect(room) } s.start(t0) }
  /* what the pegs and the board are made of */
  const made = { board: 'wood', peg: ['stone', 'stone'] };
  const FX = {
    tick(v = .3, x = 0) { play('tick', { v: v * .95, x, soft: 7500 }) }, // one card slipping past a thumb
    fall(n = 5, x = 0) { play('slap', { v: Math.min(.75, .2 + n * .03), x }) }, // a clump of them
    place(v = .4, x = 0) { play('place', { v: v * .6, x, soft: 5200 }) }, land(v = .5, x = 0) { play('land', { v: v * .62, x, soft: 6500 }) }, rub(v = .4, x = 0) { play('rub', { v: v * .34, x, soft: 5000 }) },
    pick(x = 0) { play('rub', { v: .10, x, r: 1.35, soft: 4200, wet: 0 }) }, flip(x = 0) { play('place', { v: .2, x, soft: 4600 }) }, pack(v = .4, x = 0) { play('pack', { v: v * .42, x, soft: 5200 }) },
    square(v = .5) { play('square', { v: v * .42, soft: 5200 }); play('square', { t: .17, v: v * .30, soft: 4800 }) },
    /* out of the hole: next to nothing. Into the hole: a short, dry tock */
    lift(p = 0) { play('tock', { v: .22, r: 2.3, soft: 6000 }) },
    peg(p = 0) { const m = made.peg[p] === 'metal' ? 1.12 : made.peg[p] === 'wood' ? .9 : 1; play('tock', { v: .95, r: 1.55 * m, soft: 7000 }); if (made.board === 'wood') play('wood', { v: .24, r: 1.7 * m, soft: 3200 }); else if (made.board === 'stone') play('stone', { v: .13, r: .72 * m, soft: 5200 }); else play('metal', { v: .06, r: .9 * m, soft: 5200 }) },
    knock() { play('wood', { v: .24, r: .92, soft: 1500 }); play('wood', { t: .16, v: .17, r: .9, soft: 1500 }) }, // knuckles on the table: go
  };
  for (const k of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(k, () => wake(), true);
  return { fx: (k, ...a) => { if (on) try { FX[k](...a) } catch (e) { } }, made, FX, set on(v) { on = v; if (!v && ac) ac.suspend(); else if (v) wake() }, get on() { return on } };
})();
const buzz = ms => { try { if (Sound.on) navigator.vibrate?.(ms) } catch (e) { } };
