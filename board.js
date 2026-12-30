/* The board: where the holes go, how it is sawn, what is let into it, the pegs, and the table it lies on.
   One unit is one centimeter. x runs to the right, y away from you, z up. */
const Board = (() => {
  const TH = 1.9, BEV = .34, HOLE = .235, RIB = 1.05, MARGIN = 6, SUN0 = new THREE.Vector3(-.40, .46, .79).normalize();
  const H = Math.PI / 2, gap = i => Math.floor(i / 5) * .55;

  /* ---- the cuts. Each one gives an outline, and for both players a list of holes: two to start from, 120 to walk, and the last one that they share ---- */
  function snake(hw, hh) { // five rows of twenty, with five holes in every bend
    const P = 3.8, W = 19 + 3 * .55, x0 = -W / 2, bx = W / 2 + .78, lanes = [[], []], mid = [], ticks = [], labels = [], at = (l, x, y) => lanes[l].push([x, y]);
    for (let l = 0; l < 2; l++) { const y = -2 * P + (l ? .5 : -.5); at(l, x0 - 2.75, y); at(l, x0 - 1.55, y) }
    mid.push([x0 - 2.75, -2 * P]); let n = 0;
    for (let r = 0; r < 5; r++) { const d = r % 2 ? -1 : 1, y = (r - 2) * P; for (let i = 0; i < 20; i++) { const x = d * (x0 + i + gap(i)); for (let l = 0; l < 2; l++) at(l, x, y + (l ? .5 : -.5) * d); n++; if (n % 10 === 0) labels.push({ t: n, x, y: y - 1.90 }); if (i % 5 === 0) { const tx = x - d * .775; ticks.push([tx, y - RIB * d, tx, y + RIB * d]) } } mid.push([d * x0, y], [d * bx, y]);
      ticks.push([d * bx, y - RIB * d, d * bx, y + RIB * d]);
      if (r < 4) { const cy = y + P / 2; for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + (k + .5) / 5 * Math.PI; for (let l = 0; l < 2; l++) { const R = P / 2 + ((l ? -.5 : .5)) * d; at(l, d * bx + d * Math.cos(a) * R, cy + Math.sin(a) * R) } n++ } for (let k = 1; k < 24; k++) { const a = -Math.PI / 2 + k / 24 * Math.PI; mid.push([d * bx + d * Math.cos(a) * P / 2, cy + Math.sin(a) * P / 2]) } } }
    const end = [bx + 1.15, 2 * P]; mid.push(end); lanes[0].push(end); lanes[1].push(end); return { lanes, mid, ticks, labels, hw, hh };
  }
  function spiral() { // a slab off the end of the log: the track winds in to the middle
    const lanes = [[], []], mid = [], ticks = [], labels = [], R0 = 12.35, pitch = 2.95; let t = -Math.PI / 2 - .32; const t0 = t, R = a => R0 - pitch * (a - t0) / 6.2832, go = d => { t += d / R(t) }, put = l => { for (let i = 0; i < 2; i++) { const r = R(t) + (i ? -.5 : .5); lanes[i].push([r * Math.cos(t), r * Math.sin(t)]) } };
    const spot = [R(t) * Math.cos(t), R(t) * Math.sin(t)]; mid.push(spot); put(); go(1.2); put(); go(1.55);
    for (let n = 1; n <= 120; n++) { put(); if (n % 5 === 1) { const a = t - .775 / R(t), r = R(a); ticks.push([(r - RIB) * Math.cos(a), (r - RIB) * Math.sin(a), (r + RIB) * Math.cos(a), (r + RIB) * Math.sin(a)]) } if (n % 10 === 0) { const r = R(t) - pitch / 2; labels.push({ t: n, x: r * Math.cos(t), y: r * Math.sin(t), a: t + Math.PI / 2, s: .56 }) } go(n % 5 ? 1 : 1.55) }
    const tE = t - .775 / R(t); for (let k = 1; k <= 180; k++) { const a = t0 + (tE - t0) * k / 180; mid.push([R(a) * Math.cos(a), R(a) * Math.sin(a)]) } const r = R(tE); ticks.push([(r - RIB) * Math.cos(tE), (r - RIB) * Math.sin(tE), (r + RIB) * Math.cos(tE), (r + RIB) * Math.sin(tE)]); lanes[0].push([0, 0]); lanes[1].push([0, 0]);
    return { lanes, mid, ticks, labels, hw: 14.8, hh: 14.8, rose: 1 };
  }
  /* the old board: thirty holes out on the outside row, thirty back on the inside one, and then the same again. Four streets. The last hole is in the middle, where you started */
  function streets() {
    const S = 1.35, W = 29 + 5 * .55, x0 = S - W / 2, Q = 2.35, lanes = [[], []], mid = [], ticks = [], end = [x0 - 2.15, 0], xs = [...Array(30)].map((_, i) => x0 + i + gap(i));
    for (const l of [0, 1]) { const s = l ? 1 : -1, y = s * Q, out = xs.map(x => [x, y + s * .5]), back = xs.map(x => [x, y - s * .5]).reverse(); lanes[l].push([x0 - 2.75, y], [x0 - 1.55, y], ...out, ...back, ...out, ...back, end); if (l) mid.push(null); mid.push([x0 - 2.75, y], [x0 + W, y]); xs.forEach((x, i) => { if (i % 5 === 0) ticks.push([x - .775, y - RIB, x - .775, y + RIB]) }) } mid.push(null, end, end);
    const word = (t, x, y) => ({ t, x, y, s: .78, w: 6 }), labels = [-1, 1].flatMap(s => [word('1st street', x0 + 5.1, s * 4.12), word('3rd street', x0 + W - 5.1, s * 4.12)]).concat(word('4th street', x0 + 5.1, 0), word('2nd street', x0 + W - 5.1, 0));
    return { lanes, mid, ticks, labels, hw: 18.6, hh: 5.25 };
  }
  /* the long track: thirty-five up, a wide bend, thirty-five down, a tight bend, and the last thirty-five up the middle */
  function bends() {
    const S = -1, P = 3.5, W = 34 + 6 * .55, x0 = -W / 2, bx = W / 2 + .78, lanes = [[], []], mid = [], ticks = [], labels = [], m = (x, y) => mid.push([x + S, y]), tick = (a, b, c, d) => ticks.push([a + S, b, c + S, d]); let n = 0;
    const put = f => { for (const l of [0, 1]) { const [x, y] = f(l ? -.5 : .5); lanes[l].push([x + S, y]) } }, line = (y, d, ly) => { m(-d * bx, y); for (let i = 0; i < 35; i++) { const x = d * (x0 + i + gap(i)); put(o => [x, y - o * d]); if (++n % 10 === 0) labels.push({ t: n, x: x + S, y: ly }); if (i % 5 === 0) tick(x - d * .775, y - RIB * d, x - d * .775, y + RIB * d) } tick(d * bx, y - RIB * d, d * bx, y + RIB * d); m(d * bx, y) };
    const bend = (cx, cy, r, a0, k) => { for (let i = 0; i < k; i++) { const a = a0 + (i + .5) / k * Math.PI; put(o => [cx + (r + o) * Math.cos(a), cy + (r + o) * Math.sin(a)]); n++; if (n % 10 === 0) labels.push({ t: n, x: cx + (r + 1.62) * Math.cos(a) + S, y: cy + (r + 1.62) * Math.sin(a), s: .8 }) } for (let i = 1; i < 32; i++) { const a = a0 + i / 32 * Math.PI; m(cx + r * Math.cos(a), cy + r * Math.sin(a)) } if (k > 5) tick(cx + (r - RIB) * Math.cos(a0 + H), cy + (r - RIB) * Math.sin(a0 + H), cx + (r + RIB) * Math.cos(a0 + H), cy + (r + RIB) * Math.sin(a0 + H)) };
    for (const x of [x0 - 2.75, x0 - 1.55]) put(o => [x, -P - o]); m(x0 - 2.75, -P); line(-P, 1, -P - 1.78); bend(bx, 0, P, -H, 10); line(P, -1, P + 1.78); bend(-bx, P / 2, P / 2, H, 5); line(0, 1, -1.75);
    const end = [bx + .85 + S, 0]; mid.push(end); lanes[0].push(end); lanes[1].push(end); return { lanes, mid, ticks, labels, hw: 24.6, hh: 6.35 };
  }
  const arc = (x, y, r, a, b, n = 10) => [...Array(n + 1)].map((_, i) => { const t = a + (b - a) * i / n; return [x + r * Math.cos(t), y + r * Math.sin(t)] });
  const CUTS = {
    bends: { name: 'Two bends', make() { const c = bends(), { hw, hh } = c, r = 1.7; c.outline = [...arc(hw - hh, 0, hh, -H, H, 60), ...arc(r - hw, hh - r, r, H, 2 * H), ...arc(r - hw, r - hh, r, 2 * H, 3 * H)]; return c } },
    streets: { name: 'Four streets', make() { const c = streets(), { hw, hh } = c, r = 1.3; c.outline = [...arc(hw - r, hh - r, r, 0, H), ...arc(r - hw, hh - r, r, H, 2 * H), ...arc(r - hw, r - hh, r, 2 * H, 3 * H), ...arc(hw - r, r - hh, r, 3 * H, 4 * H)]; return c } },
    classic: { name: 'Five rows', make() { const c = snake(15.4, 10.1), r = 1.5, { hw, hh } = c; c.outline = [...arc(hw - r, hh - r, r, 0, H), ...arc(r - hw, hh - r, r, H, 2 * H), ...arc(r - hw, r - hh, r, 2 * H, 3 * H), ...arc(hw - r, r - hh, r, 3 * H, 4 * H)]; return c } },
    live: { name: 'Live edge', make() { const c = snake(16.6, 12.1), rnd = Rules.random(11), f = [...Array(7)].map((_, i) => [(.16 + .17 * i) * (rnd() > .5 ? 1 : 1.13), rnd() * 6.28, .62 / (i + 1.4)]), g = f.map(([k, p, a]) => [k * 1.09, p + 2.2, a]), wave = (F, x) => F.reduce((s, [k, p, a]) => s + a * Math.sin(k * x + p), 0), top = x => 11.0 + wave(f, x), bot = x => -11.0 + wave(g, x), o = [], X = 16.1, n = 90; for (let i = 0; i <= n; i++) { const x = X - 2 * X * i / n, e = Math.max(0, Math.abs(x) - X + .5); o.push([x, top(x) - e * e * .9]) } for (let i = 0; i <= n; i++) { const x = -X + 2 * X * i / n, e = Math.max(0, Math.abs(x) - X + .5); o.push([x, bot(x) + e * e * .9]) } c.outline = o; c.live = 1; return c } },
    round: { name: 'Round', make() { const c = spiral(); c.outline = arc(0, 0, 14.4, 0, Math.PI * 2, 128).slice(0, -1); return c } },
    chamfer: { name: 'Cut corners', make() { const c = snake(15.6, 10.3), k = 2.3, { hw, hh } = c; c.outline = [[hw, hh - k], [hw - k, hh], [k - hw, hh], [-hw, hh - k], [-hw, k - hh], [k - hw, -hh], [hw - k, -hh], [hw, k - hh]].flatMap((p, i, a) => { const q = a[(i + 1) % a.length]; return [0, .02, .25, .5, .75, .98].map(t => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]) }); return c } },
  };

  /* metals and stones that lines and rivers are made of */
  const INLAY = {
    brass: { name: 'Brass', f0: [1.0, .50, .075] }, silver: { name: 'Silver', f0: [.93, .93, .95] }, copper: { name: 'Copper', f0: [.92, .33, .17] }, ebony: { name: 'Ebony', solid: '#120c0a' }, maple: { name: 'Maple', solid: '#e2bd84' },
    pearl: { name: 'Mother of pearl', pearl: 1 }, turquoise: { name: 'Turquoise', stone: 1 }, black: { name: 'Black opal', opal: 'black' }, boulder: { name: 'Blue opal', opal: 'boulder' }, fire: { name: 'Fire opal', opal: 'fire' }, white: { name: 'White opal', opal: 'white' },
  };

  let gl, env, envCalm, noiseT; const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(26, 1, 1, 400), shared = { sun: { value: SUN0.clone() }, expo: { value: 1.12 }, envR: { value: new THREE.Matrix3() }, pegs: { value: [...Array(6)].map(() => new THREE.Vector4(0, 0, 0, 0)) }, shade: { value: 1 } };
  let cut = null, mesh = null, table = null, maps = null, now = {}, job = 0;

  const texF = (data, w, h, ch, type, filter) => { const t = new THREE.DataTexture(data, w, h, ch === 4 ? THREE.RGBAFormat : THREE.RedFormat, type); t.minFilter = t.magFilter = filter; t.needsUpdate = true; return t };
  const seg = (px, py, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, k = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(px - ax - dx * k, py - ay - dy * k) };
  /* how far every spot is from the track, from the nearest dividing line and from the edge. That keeps every line razor sharp, however close you look */
  function fieldOf(c) {
    const W = c.hw + MARGIN, Hh = c.hh + MARGIN, w = c.hw > 17 ? 420 : 300, h = Math.round(w * Hh / W), d = new Uint16Array(w * h * 4), half = THREE.DataUtils.toHalfFloat, O = c.outline, M = c.mid;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = ((i + .5) / w * 2 - 1) * W, y = ((j + .5) / h * 2 - 1) * Hh; let a = 9, b = 9, e = 99, lv = 99, inn = false; const inside = Math.abs(x) < c.hw && Math.abs(y) < c.hh;
      if (inside) { for (let k = 1; k < M.length; k++) { if (!M[k] || !M[k - 1]) continue; if (c.rose && Math.min(Math.abs(M[k][1] - y), Math.abs(M[k - 1][1] - y)) > 4) continue; const s = seg(x, y, M[k - 1][0], M[k - 1][1], M[k][0], M[k][1]); if (s < a) a = s } let near = 9; c.ticks.forEach((t, i) => { if (Math.abs(t[0] - x) > 4) return; const s = seg(x, y, t[0], t[1], t[2], t[3]); if (s < near) { near = s; const dx = t[2] - t[0], dy = t[3] - t[1]; b = ((x - t[0]) * dy - (y - t[1]) * dx) / Math.hypot(dx, dy) * (i % 2 ? -1 : 1) } }) } // which side of the line, and every other one the other way around: so the middle of a line is exactly zero
      for (let k = 0, q = O.length - 1; k < O.length; q = k++) { const s = seg(x, y, O[q][0], O[q][1], O[k][0], O[k][1]); if (s < e) e = s; if (c.live && s < lv && Math.abs(O[q][0] + O[k][0]) < 2 * c.hw - 1.35) lv = s; if ((O[k][1] > y) !== (O[q][1] > y) && x < (O[q][0] - O[k][0]) * (y - O[k][1]) / (O[q][1] - O[k][1]) + O[k][0]) inn = !inn }
      const o = (j * w + i) * 4; d[o] = half(a); d[o + 1] = half(b); d[o + 2] = half(inn ? -e : e); d[o + 3] = half(lv) }
    const f = texF(d, w, h, 4, THREE.HalfFloatType, THREE.LinearFilter);
    /* which hole is the nearest one */
    const all = [...c.lanes[0].slice(0, -1), ...c.lanes[1]], w2 = c.hw > 17 ? 420 : 260, h2 = Math.round(w2 * c.hh / c.hw), g = new Float32Array(w2 * h2 * 4); for (let j = 0; j < h2; j++) for (let i = 0; i < w2; i++) { const x = ((i + .5) / w2 * 2 - 1) * c.hw, y = ((j + .5) / h2 * 2 - 1) * c.hh; let b = 1e9, bi = 0; for (let k = 0; k < all.length; k++) { const s = (all[k][0] - x) ** 2 + (all[k][1] - y) ** 2; if (s < b) { b = s; bi = k } } const o = (j * w2 + i) * 4; g[o] = all[bi][0]; g[o + 1] = all[bi][1]; g[o + 2] = bi === all.length - 1 ? 1 : 0; g[o + 3] = 1 }
    return { field: f, holes: texF(g, w2, h2, 4, THREE.FloatType, THREE.NearestFilter) };
  }
  /* the numbers, as distances too, so they can be let in like metal */
  function artOf(c) {
    const w = 1536, big = document.createElement('canvas'), h = Math.round(w * c.hh / c.hw), k = w / (2 * c.hw), out = new Uint8Array(w * h), S = 6, cv = document.createElement('canvas'), n = Math.ceil(2.6 * k); cv.width = cv.height = n; const x = cv.getContext('2d', { willReadFrequently: true });
    const edt = (g, f, v, z, len, off, st) => { let q = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20; f[0] = g[off]; for (let i = 1; i < len; i++) { f[i] = g[off + i * st]; let s; do { const r = v[q]; s = (f[i] - f[r] + i * i - r * r) / (i - r) / 2 } while (s <= z[q] && --q > -1); q++; v[q] = i; z[q] = s; z[q + 1] = 1e20 } for (let i = 0, j = 0; i < len; i++) { while (z[j + 1] < i) j++; const r = v[j]; g[off + i * st] = f[r] + (i - r) ** 2 } };
    const n0 = n, stamp = (px, py, draw, wide = 0) => { const n = wide ? Math.ceil(wide * k) : n0; cv.width = cv.height = n;  x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, n, n); big.width = big.height = n * 4; const b = big.getContext('2d'); b.setTransform(k * 4, 0, 0, k * 4, n * 2, n * 2); b.fillStyle = '#000'; draw(b); x.imageSmoothingQuality = 'high'; x.drawImage(big, 0, 0, n, n); /* four times too big and then shrunk: some computers draw letters without soft edges */ const im = x.getImageData(0, 0, n, n).data, A = new Float64Array(n * n), B = new Float64Array(n * n); for (let i = 0; i < n * n; i++) { const a = im[i * 4 + 3] / 255; A[i] = a >= 1 ? 0 : a <= 0 ? 1e20 : Math.max(0, .5 - a) ** 2; B[i] = a <= 0 ? 0 : a >= 1 ? 1e20 : Math.max(0, a - .5) ** 2 } const f = new Float64Array(n), v = new Uint16Array(n), z = new Float64Array(n + 1); for (const g of [A, B]) { for (let i = 0; i < n; i++) edt(g, f, v, z, n, i, n); for (let i = 0; i < n; i++) edt(g, f, v, z, n, i * n, 1) }
      const cx = Math.round((px / c.hw * .5 + .5) * w - n / 2), cy = Math.round((py / c.hh * .5 + .5) * h - n / 2); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const X = cx + i, Y = cy + n - 1 - j; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const d = Math.sqrt(B[j * n + i]) - Math.sqrt(A[j * n + i]), o = Y * w + X, q = Math.max(0, Math.min(255, 128 + d / S * 127)); if (q > out[o]) out[o] = q } };
    for (const l of c.labels) stamp(l.x, l.y, x => { if (l.a) x.rotate(-l.a); const k = (l.s || .98) / 100; x.scale(k, k); x.font = '700 100px "Red Hat Display",sans-serif'; /* set big and then shrunk: at one dot high, Windows rounds the space between the numbers */ x.textAlign = 'center'; x.fillText(l.t, 0, 36) }, l.w);
    if (c.rose) for (const [r, big] of [[1.2, 1]]) stamp(0, 0, x => { for (let i = 0; i < 8; i++) { x.save(); x.rotate(i * Math.PI / 4); const R = i % 2 ? .82 : 1.18; x.beginPath(); x.moveTo(0, -R); x.lineTo(.17, -.46); x.lineTo(-.17, -.46); x.fill(); x.restore() } });
    const t = texF(out, w, h, 1, THREE.UnsignedByteType, THREE.LinearFilter); t.unpackAlignment = 1; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
  }

  /* ---- the shape of the wood ---- */
  function shape(c) {
    const O = c.outline, n = O.length; let area = 0; O.forEach((p, i) => { const q = O[(i + 1) % n]; area += p[0] * q[1] - q[0] * p[1] }); const cc = area > 0 ? 1 : -1;
    const nor = O.map((p, i) => { const a = O[(i + n - 1) % n], b = O[(i + 1) % n], u = Math.hypot(p[0] - a[0], p[1] - a[1]) || 1, w = Math.hypot(b[0] - p[0], b[1] - p[1]) || 1, x = ((p[1] - a[1]) / u + (b[1] - p[1]) / w) * cc, y = -((p[0] - a[0]) / u + (b[0] - p[0]) / w) * cc, l = Math.hypot(x, y) || 1; return [x / l, y / l] });
    const len = [0]; O.forEach((p, i) => { const q = O[(i + 1) % n]; len.push(len[i] + Math.hypot(q[0] - p[0], q[1] - p[1])) }); const per = len[n], ratio = c.hh / c.hw, KT = ratio / (ratio + .085), P = [], N = [], U = [], T = [], I = [], uvT = (x, y) => [x / (2 * c.hw) + .5, (y / (2 * c.hh) + .5) * KT];
    const inner = O.map((p, i) => [p[0] - nor[i][0] * BEV, p[1] - nor[i][1] * BEV]); for (const p of inner) { P.push(p[0], p[1], 0); N.push(0, 0, 1); U.push(...uvT(...p)); T.push(1) }
    for (const f of THREE.ShapeUtils.triangulateShape(inner.map(p => new THREE.Vector2(...p)), [])) I.push(...f);
    const STEP = 5; for (let k = 0; k <= STEP; k++) { const a = k / STEP * H; for (let i = 0; i < n; i++) { const x = O[i][0] - nor[i][0] * BEV * (1 - Math.sin(a)), y = O[i][1] - nor[i][1] * BEV * (1 - Math.sin(a)); P.push(x, y, -BEV * (1 - Math.cos(a))); N.push(nor[i][0] * Math.sin(a), nor[i][1] * Math.sin(a), Math.cos(a)); U.push(...uvT(x, y)); T.push(1) } }
    const quad = (a, b, c1, d) => cc > 0 ? I.push(a, c1, b, b, c1, d) : I.push(a, b, c1, b, d, c1); for (let k = 0; k < STEP; k++) for (let i = 0; i < n; i++) { const a = n * (k + 1) + i, b = n * (k + 1) + (i + 1) % n; quad(a, b, a + n, b + n) }
    const s0 = P.length / 3, v0 = KT + (1 - KT) * .12; for (const z of [-BEV, -TH]) for (let i = 0; i <= n; i++) { const j = i % n; P.push(O[j][0], O[j][1], z); N.push(nor[j][0], nor[j][1], 0); U.push(len[i] / per, z === -BEV ? v0 : 1); T.push(0) } for (let i = 0; i < n; i++) quad(s0 + i, s0 + i + 1, s0 + n + 1 + i, s0 + n + 2 + i);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('top1', new THREE.Float32BufferAttribute(T, 1)); g.setIndex(I);
    /* the same thing unrolled, for growing the wood into it */
    const A = [], V = [], E = [], J = [], q = (a, v, e) => { A.push(...a); V.push(...v); E.push(e) }; const { hw, hh } = c; q([-hw, -hh, 0], [0, 0], -9); q([hw, -hh, 0], [1, 0], -9); q([-hw, hh, 0], [0, KT], -9); q([hw, hh, 0], [1, KT], -9); J.push(0, 1, 2, 2, 1, 3);
    for (const [z, v] of [[-BEV + .1, KT + .001], [-TH, 1]]) for (let i = 0; i <= n; i++) q([...O[i % n], z], [len[i] / per, v], 0); for (let i = 0; i < n; i++) { const a = 4 + i, b = a + n + 1; J.push(a, a + 1, b, b, a + 1, b + 1) }
    const f = new THREE.BufferGeometry(); f.setAttribute('at', new THREE.Float32BufferAttribute(A, 3)); f.setAttribute('position', new THREE.Float32BufferAttribute(A, 3)); f.setAttribute('uv', new THREE.Float32BufferAttribute(V, 2)); f.setAttribute('edge1', new THREE.Float32BufferAttribute(E, 1)); f.setIndex(J); return { geo: g, flat: f, tex: (ratio + .085) };
  }

  const VS = 'varying vec3 w,nw;varying vec2 u;varying float top;attribute float top1;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;nw=mat3(modelMatrix)*normal;u=uv;top=top1;gl_Position=projectionMatrix*viewMatrix*q;}';
  const bankOf = ink => ink.pearl || ink.opal === 'white' || ink.opal === 'boulder' ? '.93,.93,.95' : ink.f0 && ink.f0[2] < .3 ? '.13,.12,.13' : '1.,.50,.075';
  const boardFrag = (o, ink, style, fin) => `varying vec3 w,nw;varying vec2 u;varying float top;uniform sampler2D A,B,field,holes,art;uniform vec2 half2;uniform float gloss,zoom;uniform vec4 pegs[6];
    ${Mat.SOFT}${Mat.LIGHT}${ink?.opal ? Mat.OPAL : ''}${o.gem ? Mat.GEM(o).replace(ink?.opal ? 'uniform sampler2D sheets,dust;' : '~', '') : ''}
    ${fin ? Finish.glsl(fin) : ''}
    ${!ink ? '' : ink.f0 ? `vec3 inlaid(vec2 p,vec3 v,vec3 N){vec3 n=normalize(N+vec3(sn(p*vec2(1.,9.))-.5,sn(p*vec2(9.,1.)+4.)-.5,0.)*.05);return metal(vec3(${ink.f0}),n,v,1.6)*.8+vec3(${ink.f0})*(.30+strand(vec3(1.,0.,0.),N,sun,-v,.3)*.55);}`
      : ink.opal ? `vec3 inlaid(vec2 p,vec3 v,vec3 N){return polished(opal(p*.40,v,vec3(1.,0.,0.),vec3(0.,1.,0.),N),v,N,1.,1.);}`
      : ink.pearl ? `vec3 inlaid(vec2 p,vec3 v,vec3 N){float a=sn(p*.9),b=sn(p*vec2(2.1,3.3)+7.),c=sn(p*7.);float t=dot(v,vec3(1.1,.8,.4))*1.6+a*1.5+b*.8;vec3 i=.5+.5*cos(6.2832*(t+vec3(0.,.33,.67)));vec3 n=normalize(N+vec3(a-.5,b-.5,0.)*.5);float s=pow(max(0.,dot(reflect(v,n),sun)),5.);vec3 k=mix(vec3(.62,.62,.60),i,.42)*(.62+.35*c);return polished(k*(amb(N)*.8+s*1.3),v,N,1.2,1.);}`
      : ink.stone ? `vec3 inlaid(vec2 p,vec3 v,vec3 N){float a=sn(p*3.),b=sn(p*8.+3.),m=abs(sn(p*2.3+a)-.5);vec3 k=mix(vec3(.02,.36,.36),vec3(.10,.56,.52),a*.6+b*.4);k=mix(k,vec3(.045,.025,.015),smoothstep(.055,.0,m)*.85);return polished(k*(amb(N)+max(0.,dot(N,sun))*.7),v,N,1.4,1.);}`
      : `vec3 inlaid(vec2 p,vec3 v,vec3 N){vec3 k=${Mat.L(ink.solid)}*(.82+.36*sn(p*vec2(1.2,22.)));return polished(k*(amb(N)+max(0.,dot(N,sun))*.75),v,N,2.,1.);}`}
    ${style === 'river' ? `vec3 bank(vec2 p,vec3 v,vec3 N){vec3 n=normalize(N+vec3(sn(p*vec2(1.,9.))-.5,sn(p*vec2(9.,1.)+4.)-.5,0.)*.05),f=vec3(${bankOf(ink)});return metal(f,n,v,1.6)*.8+f*(.30+strand(vec3(1.,0.,0.),N,sun,-v,.3)*.55);}` : ''}
    void main(){vec3 N=normalize(nw),v=normalize(w-cameraPosition);vec4 a=texture2D(A,u,-.5),b=texture2D(B,u,-.5);vec3 al=a.rgb*a.rgb;vec2 f=b.rg*2.-1.;float sh=b.b/.7,px=max(length(dFdx(w.xy)),length(dFdy(w.xy)));vec3 X=vec3(1.,0.,0.),Y=vec3(0.,1.,0.);if(top<.5){X=abs(N.x)>.7?vec3(0.,1.,0.):X;Y=vec3(0.,0.,1.);if(abs(N.x)>.7){f=vec2(0.,.86);sh*=.35;al*=.74;}}
      /* threads finer than the picture can hold, for when you come close */
      float nearK=smoothstep(.030,.006,px);if(nearK>0.&&top>.5){float t=sn(w.xy*vec2(3.,110.)),t2=sn(w.xy*vec2(9.,260.));al*=1.+((t-.5)*.26+(t2-.5)*.18)*nearK*(1.-a.a);f.y+=(t-.5)*.10*nearK;}
      vec3 N0=N;${fin ? 'coat(al,sh,N,X,Y,top>.5?w.xy:vec2(dot(w,X),w.z),b.a,-texture2D(field,w.xy/(2.*(half2+'+MARGIN.toFixed(1)+'))+.5).z,px);' : ''}
      vec3 c;vec3 Nm=normalize(N+vec3(f.y,f.x,0.)*.55*a.a);c=timber(al,f,sh*(1.-a.a),X,Y,N,v);vec3 Ns=N;N=N0;if(a.a>.01){vec3 m=metal(al,Nm,v,${o.id === 'damascus' ? '1.5' : '1.3'})+al*strand(X,N,sun,-v,.24)*.55;c=mix(c,m,a.a);}
      ${o.gem ? 'c=gem(top>.5?w.xy*.27:vec2(dot(w,X),w.z)*.27,v,X,Y,N);' : ''}
      float lay=0.,cov=0.;vec3 q=vec3(0.);
      if(top>.5){vec2 g=w.xy/(2.*(half2+${MARGIN.toFixed(1)}))+.5;vec4 F=texture2D(field,g);vec4 hc=texture2D(holes,w.xy/(2.*half2)+.5);vec2 o=w.xy-hc.xy;float r=length(o),R=hc.z>.5?${(HOLE * 1.18).toFixed(3)}:${HOLE},e=px*.75;
        ${!ink ? '' : `{float ar=(texture2D(art,w.xy/(2.*half2)+.5).r-.502)*${(6 / 127 * 255).toFixed(3)}*(2.*half2.x/1536.);
          float edge2=min(abs(F.x-${RIB})-.058,max(abs(F.y)-.036,F.x-${RIB}));float d=min(edge2,-ar);
          ${style === 'river' ? `float rv=smoothstep(e,-e,F.x-${RIB});if(rv>.002){vec3 k=inlaid(w.xy,v,N);k*=.40+.60*smoothstep(0.,.20,${RIB}-F.x);k*=.62+.38*smoothstep(.02,.12,abs(F.y));c=mix(c,k,rv);}` : ''}
          lay=smoothstep(e,-e,d);if(lay>.002){vec3 k=${style === 'river' ? 'bank(w.xy,v,N)' : 'inlaid(w.xy,v,N)'};k*=.72+.28*smoothstep(0.,.03,-d);k*=1.+.45*smoothstep(-.02,.02,ar);c=mix(c,k,lay);}${style === 'river' ? 'lay=max(lay,rv);' : ''}
          c*=1.-.34*smoothstep(.10,.0,d)*(1.-lay);c*=1.-.45*smoothstep(.20,.0,-ar)*(1.-lay);}`}
        cov=lay;
        /* a hole is a real little well: the look goes in and lands on its wall or on its floor */
        float rim=R+.075;if(r<rim+e){vec3 n2=normalize(vec3(-o/max(r,.001)*.75,1.));float k=smoothstep(rim+e,rim-e,r);vec3 bv=${ink?.f0 ? 'metal(vec3(' + ink.f0 + '),n2,v,2.2)' : ink ? `metal(vec3(${bankOf(ink)}),n2,v,2.2)*.8` : 'al*(amb(n2)*.55+max(0.,dot(n2,sun))*1.1)'};c=mix(c,bv,k);
          if(r<R+e){vec2 d=v.xy;float A2=dot(d,d),B2=dot(o,d),C2=dot(o,o)-R*R,t=(-B2+sqrt(max(0.,B2*B2-A2*C2)))/max(A2,1e-5),z=t*-v.z;vec3 wl;float D=1.15;vec3 inn=al*.62+.004;if(z<D){vec2 hp=(o+d*t)/R;float li=max(0.,dot(-hp,normalize(sun.xy)))*smoothstep(.75,.0,z);wl=inn*(.06+.34*exp(-z*3.2)+.85*li);}else wl=inn*.035;c=mix(c,wl,smoothstep(R+e,R-e,r));cov=1.;}else cov=max(cov,k*.6);}
        /* the pegs stand in the light */
        vec2 L=-sun.xy/sun.z;float s=0.;for(int i=0;i<6;i++){vec4 p=pegs[i];if(p.w<=0.)continue;vec2 d=w.xy-p.xy,l=L*p.z;float k=clamp(dot(d,l)/max(dot(l,l),1e-4),0.,1.),m=length(d-l*k),bl=.10+.34*k;s=max(s,smoothstep(p.w+bl,p.w-bl,m)*(1.-.62*k)*.62);s=max(s,smoothstep(.75,.15,length(d))*.35*step(.05,p.z));}c*=1.-s;}
      c=polished(c,v,${fin ? 'normalize(mix(Ns,N0,cov)),pol.x,pol.y' : 'N,mix(3.4,.9,gloss),mix(.55,1.25,gloss)'}*(1.-.5*a.a)*(1.-.6*b.a*(1.-a.a)*step(b.a,.99))*(1.-cov*.75)${o.gem ? '*.42' : ''});
      c*=1.-.45*smoothstep(-.6,-${TH},w.z)*step(top,.5);gl_FragColor=vec4(shown(c),1.);}`;

  /* ---- the table ---- */
  const TABLES = {
    midnight: { name: 'Midnight velvet', c: ['#10162c', '#26345f'], k: 'felt' }, emerald: { name: 'Emerald felt', c: ['#06281d', '#0f5a40'], k: 'felt' }, wine: { name: 'Wine velvet', c: ['#260710', '#651527'], k: 'felt' }, plum: { name: 'Plum velvet', c: ['#1c0f2c', '#4a2a72'], k: 'felt' }, sand: { name: 'Camel felt', c: ['#6b4e33', '#b58d5f'], k: 'felt', day: 1 },
    leather: { name: 'Saddle leather', c: ['#2a130a', '#6a3519'], k: 'leather' }, slate: { name: 'Slate', c: ['#0e1114', '#2b3238'], k: 'slate' }, grid: { name: 'Light grid', c: ['#03050d', '#0a1330'], k: 'grid' },
  };
  const tableFrag = o => `varying vec3 w,nw;uniform sampler2D field;uniform vec2 half2;uniform float shade;${Mat.SOFT}${Mat.LIGHT}
    void main(){vec3 v=normalize(w-cameraPosition),N=vec3(0.,0.,1.),c;vec3 c0=${Mat.L(o.c[0])},c1=${Mat.L(o.c[1])};vec2 p=w.xy;float r=length(p*vec2(.036,.030)-vec2(-.10,.16)),pool=.14+1.05*exp(-r*r*1.5);
      ${o.k === 'felt' ? `float nap=sn(p*.09)*.6+sn(p*.27+4.)*.4,f=sn(p*vec2(5.,17.))*.5+sn(p*vec2(19.,6.)+3.)*.5;float g=pow(1.-abs(dot(v,N)),1.5);c=mix(c0,c1,.42+.38*(nap-.5)+.16*(f-.5));c*=pool*1.35;c+=c1*g*.7*pool+c1*pow(sn(p*23.),6.)*.06*pool;`
      : o.k === 'leather' ? `vec2 pp=p*3.4+vec2(sn(p*1.3),sn(p*1.3+5.))*1.2,i=floor(pp),q=fract(pp);float a=9.,b=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(float(x),float(y)),h=g+.15+.7*vec2(SH((i+g)),SH((i+g+7.7)))-q;float d=dot(h,h);if(d<a){b=a;a=d;}else if(d<b)b=d;}float cr=.55+.45*smoothstep(.0,.42,sqrt(b)-sqrt(a));vec3 n=normalize(vec3((sn(p*3.8)-.5)*.5,(sn(p*3.8+9.)-.5)*.5,1.));c=mix(c0*.6,mix(c0,c1,.5+.5*(sn(p*.2)-.3)),.35+.65*cr)*pool*1.3;c+=M(reflect(v,n),3.6)*.030*cr*pool;`
      : o.k === 'slate' ? `float a=sn(p*.22+sn(p*.5)*1.4),b=sn(p*vec2(1.1,2.2)+a*3.),gr=sn(p*9.);float st=floor(a*5.+b*1.4)/6.;vec3 n=normalize(vec3((b-.5)*.35+(gr-.5)*.12,(sn(p*vec2(2.,1.2)+7.)-.5)*.35,1.));c=mix(c0,c1,st*.8+gr*.25)*pool*1.3*(.7+.6*max(0.,dot(n,sun)));c+=M(reflect(v,n),3.8)*.022*pool;`
      : `vec2 q=abs(fract(p/3.2)-.5)*3.2,fw=fwidth(p)*1.2;vec2 l=smoothstep(1.6-.03-fw,vec2(1.6-.03),q);float g=max(l.x,l.y),gl2=exp(-(1.6-max(q.x,q.y))*3.2);vec3 hue=mix(vec3(.02,.55,1.),vec3(1.,.30,.05),smoothstep(-22.,22.,p.y+sin(p.x*.08)*6.));c=mix(c0,c1,.4)*pool*1.2+hue*(g*1.5+gl2*.16)*(pool*.9);`}
      vec2 h=half2+${MARGIN.toFixed(1)};vec2 k=(p+sun.xy/sun.z*1.1)/(2.*h)+.5,k2=p/(2.*h)+.5;float d=texture2D(field,clamp(k,.004,.996)).z,d2=texture2D(field,clamp(k2,.004,.996)).z;vec2 far=max(vec2(0.),abs(p)-h);float fade=exp(-dot(far,far)*.3);c*=1.-shade*fade*(.72*smoothstep(3.2,-.8,d)+.24*smoothstep(1.,-.2,d2));gl_FragColor=vec4(shown(c),1.);}`;
  const setTable = id => { const o = TABLES[id] || TABLES.midnight; now.table = id; const m = new THREE.ShaderMaterial({ vertexShader: 'varying vec3 w,nw;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;nw=normal;gl_Position=projectionMatrix*viewMatrix*q;}', fragmentShader: tableFrag(o), uniforms: { ...shared, env: { value: envCalm }, field: { value: maps?.field || null }, half2: { value: new THREE.Vector2(cut?.hw || 15, cut?.hh || 10) } } }); if (!table) { table = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), m); table.position.z = -TH; scene.add(table) } else { table.material.dispose(); table.material = m } };

  /* put a board together. quality: how many dots across */
  async function build({ mat, cut: cutId, style, inlay, gloss, fin }, { quality = 2048, onSwap = () => { } } = {}) {
    const me = ++job, o = Mat.ALL[mat] || Mat.ALL.koa, newCut = !cut || now.cut !== cutId, C = newCut ? CUTS[cutId].make() : cut, M = newCut ? { ...fieldOf(C), art: artOf(C) } : maps, G = newCut ? shape(C) : now.G, ink = style === 'none' ? null : INLAY[inlay] || INLAY.brass; if (o.kind !== 'wood') fin = null;
    let rt = now.rt; const grow = newCut || now.mat !== mat; if (grow) { const w = quality, h = Math.round(w * G.tex); rt = await Mat.bake(gl, o.id, G.flat, w, h, { live: C.live && o.kind === 'wood' ? 1 : 0, field: fieldForBake(C, M), half: new THREE.Vector2(C.hw + MARGIN, C.hh + MARGIN), seed: 3 + [...mat].reduce((a, x) => a + x.charCodeAt(0), 0) % 9, strips: quality > 1200 ? 14 : 4, stop: () => me !== job }); if (!rt || me !== job) { rt?.dispose(); return false } }
    const m = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: boardFrag(o, ink, style, fin), uniforms: { ...shared, env: { value: o.id === 'damascus' || ink?.f0 ? env : envCalm }, A: { value: rt.texture[0] }, B: { value: rt.texture[1] }, field: { value: M.field }, holes: { value: M.holes }, art: { value: M.art }, half2: { value: new THREE.Vector2(C.hw, C.hh) }, gloss: { value: gloss ?? .6 }, zoom: { value: 1 }, ...(o.gem ? Mat.gemU(gl, o) : {}), ...(fin ? Finish.uniforms(fin, o) : {}), ...(ink?.opal ? Mat.opalU(gl, ink.opal, .5) : {}) } });
    if (o.id !== 'damascus' && o.kind !== 'metal') m.uniforms.env.value = envCalm;
    const old = mesh, oldRt = now.rt; mesh = new THREE.Mesh(G.geo, m); mesh.frustumCulled = false; if (old) { scene.remove(old); old.material.dispose() } scene.add(mesh); if (grow && oldRt) oldRt.dispose(); if (newCut) { if (maps) { maps.field.dispose(); maps.holes.dispose(); maps.art.dispose(); now.G?.geo.dispose() } cut = C; maps = M; if (table) { table.material.uniforms.field.value = M.field; table.material.uniforms.half2.value.set(C.hw, C.hh) } }
    Object.assign(now, { mat, cut: cutId, style, inlay, gloss, rt, G }); onSwap(newCut); return true;
  }
  const fieldForBake = (C, M) => M.field;

  /* ---- pegs ---- */
  const lathe = (pts, seg = 40, flat) => { const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), seg); g.rotateX(Math.PI / 2); return flat ? (() => { const t = g.toNonIndexed(); t.computeVertexNormals(); return t })() : g }, curve = (a, b, n, f) => [...Array(n + 1)].map((_, i) => f(a + (b - a) * i / n));
  const SHAPES = { // [what it is made of, the metal part]. The bottom goes into the hole
    classic: { name: 'Classic', h: 2.5, r: .30, make: () => [lathe([[.17, -.9], [.21, 0], [.27, .9], [.33, 1.75], [.35, 2.05], ...curve(0, H, 9, t => [.35 * Math.cos(t), 2.12 + .22 * Math.sin(t)])]), lathe([[.245, .34], [.285, .36], [.295, .42], [.29, .48], [.25, .5]])] },
    orb: { name: 'Orb', h: 2.6, r: .42, make: () => [lathe(curve(-H * .80, H, 26, t => [.61 * Math.cos(t), 2.02 + .62 * Math.sin(t)]), 48), lathe([[.16, -.9], [.185, 0], [.20, .15], [.15, .45], [.135, .85], [.16, 1.15], [.27, 1.32], [.34, 1.42], [.36, 1.50], [.33, 1.56], [.2, 1.58]])] },
    turned: { name: 'Turned', h: 2.6, r: .34, make: () => [lathe([[.17, -.9], [.20, 0], [.24, .28], ...curve(0, 1, 14, t => [.22 + .13 * Math.sin(t * Math.PI) ** 1.3 - .05 * t, .62 + 1.0 * t]), [.30, 1.86], [.35, 2.02], ...curve(-.5, H, 12, t => [.33 * Math.cos(t), 2.26 + .30 * Math.sin(t)])], 48), lathe([[.21, .30], [.31, .33], [.335, .41], [.31, .49], [.21, .53]])] },
    spire: { name: 'Spire', h: 2.9, r: .32, flat: 1, make: () => [lathe([[.17, -.9], [.20, .3], [.36, .52], [.40, .95], [.26, 2.15], [.001, 2.85]], 7, true), lathe([[.19, .0], [.29, .04], [.31, .14], [.28, .24], [.2, .27]])] },
  };
  const PEGMATS = { opal: Object.keys(Mat.OPALS), gem: ['ruby', 'sapphire', 'emerald', 'amethyst', 'citrine', 'diamond'], metal: ['gold', 'silver', 'rose', 'gunmetal', 'damascus', 'blued'], stone: ['malachite', 'lapis', 'tiger', 'portoro', 'calacatta'], wood: ['snake', 'cocobolo', 'macassar', 'purple', 'padauk', 'amboyna', 'buckeye', 'walnut', 'olive', 'flame', 'koa', 'kingwood', 'zebra', 'bocote', 'leopard'] };
  const GEM = { ruby: ['Ruby', '.28,3.2,2.4', '2.0,.20,.32', '.10,.0,.008'], sapphire: ['Sapphire', '3.2,1.9,.3', '.34,.72,2.2', '.0,.010,.11'], emerald: ['Emerald', '3.2,.5,1.9', '.22,1.25,.62', '.0,.045,.018'], amethyst: ['Amethyst', '1.1,2.6,.35', '1.15,.45,1.9', '.035,.004,.08'], citrine: ['Citrine', '.06,.7,3.4', '2.2,1.15,.18', '.11,.035,.0'], diamond: ['Diamond', '.05,.03,.01', '1.7,1.75,1.85', '.05,.055,.065'] }, METAL = { gold: ['Gold', '1.05,.51,.060'], silver: ['Silver', '.94,.94,.96'], rose: ['Rose gold', '.90,.42,.30'], gunmetal: ['Gunmetal', '.16,.17,.20'] };
  const matName = (k, id) => k === 'opal' ? Mat.OPALS[id].name : k === 'gem' ? GEM[id][0] : METAL[id]?.[0] || Mat.ALL[id].name;
  const PV = 'varying vec3 w,nw,p,ax;varying vec2 u;varying float ang;uniform float turn;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;nw=mat3(modelMatrix)*normal;ax=mat3(modelMatrix)*vec3(0.,0.,1.);p=position;u=uv;gl_Position=projectionMatrix*viewMatrix*q;}';
  const pegFrag = (k, id) => `varying vec3 w,nw,p,ax;varying vec2 u;uniform vec2 seed;uniform float lit;${Mat.SOFT}${Mat.LIGHT}${k === 'opal' ? Mat.OPAL : ''}uniform sampler2D A,B;
    void main(){vec3 N=normalize(nw),v=normalize(w-cameraPosition),Z=normalize(ax),Y=normalize(cross(Z,N)+vec3(1e-4)),X=cross(Y,N);X=dot(X,Z)<0.?-X:X;vec3 c;float dn=max(0.,dot(-v,N));
      ${k === 'opal' ? 'vec2 q=vec2(p.x+p.y*.7,p.z*.8-p.y*.5+p.x*.2)*.95+seed;c=polished(opal(q,v,Y,X,N),v,N,.5,1.35);'
      : k === 'gem' ? `vec3 r1=refract(v,N,.565),m=normalize(vec3(-p.xy,.18)),r2=reflect(r1,m);float t=.55+.6*dn;vec3 ink=vec3(${GEM[id][1]});c=(M(refract(r1,-m,1.6)+r1*.2,.4)*exp(-t*ink)*.9+M(r2,.6)*exp(-t*1.5*ink)*.9+E(reflect(v,-N),2.5)*exp(-t*2.*ink)*.5)*vec3(${GEM[id][2]})+vec3(${GEM[id][3]})*(.8+.9*dn);c=polished(c,v,N,.2,1.6);`
      : METAL[id] ? `c=metal(vec3(${METAL[id][1]}),N,v,.9);`
      : `vec4 a=texture2D(A,u),b=texture2D(B,u);vec3 al=a.rgb*a.rgb;vec2 f=b.rg*2.-1.;c=timber(al,f,b.b/.7*(1.-a.a),X,Y,N,v)*1.45+al*.10;c=mix(c,metal(al,normalize(N+X*f.y*.5+Y*f.x*.5),v,1.6),a.a);c=polished(c,v,N,1.,1.25);`}
      c*=.40+.60*smoothstep(-.1,.9,p.z);c+=c*lit*.8+vec3(1.,.86,.5)*lit*.10*(1.-dn);gl_FragColor=vec4(shown(c),1.);}`;
  const geoCache = {}, matCache = {};
  const accentOf = (k, id) => k === 'metal' ? (id === 'gold' ? 'gunmetal' : 'gold') : ['white', 'pink', 'sapphire', 'diamond', 'purple', 'calacatta', 'zebra'].includes(id) ? 'rose' : ['peacock', 'emerald', 'malachite', 'buckeye'].includes(id) ? 'silver' : 'gold';
  async function pegMat(k, id, shape, who) { // the wood of a peg is grown into its own shape, so the rings really go through it
    const key = [k, id, shape, who].join(); if (matCache[key]) return matCache[key]; const U = { ...shared, env: { value: env }, seed: { value: new THREE.Vector2(who * 2.3 + 1, who * 1.1) }, lit: { value: 0 }, A: { value: null }, B: { value: null } }; if (k === 'opal') Object.assign(U, Mat.opalU(gl, id));
    if (Mat.ALL[id] && k !== 'opal' && !METAL[id]) { const g = geoOf(shape)[0], q = g.attributes.position, f = new THREE.BufferGeometry(), at = new Float32Array(q.count * 3); for (let i = 0; i < q.count; i++) { at[i * 3] = q.getZ(i) * 1.6 + who * 9; at[i * 3 + 1] = q.getX(i) * 2.6 + 2; at[i * 3 + 2] = q.getY(i) * 2.6 - 1 } f.setAttribute('at', new THREE.BufferAttribute(at, 3)); f.setAttribute('position', new THREE.BufferAttribute(at, 3)); f.setAttribute('uv', g.attributes.uv); f.setAttribute('edge1', new THREE.BufferAttribute(new Float32Array(q.count), 1)); if (g.index) f.setIndex(g.index); const rt = await Mat.bake(gl, id, f, 384, 384, { strips: 1, seed: 5 + who }); U.A.value = rt.texture[0]; U.B.value = rt.texture[1] }
    return matCache[key] = { frag: pegFrag(k, id), U };
  }
  const geoOf = s => geoCache[s] ??= SHAPES[s].make();
  async function makePeg(o, who) { const s = SHAPES[o.shape] ? o.shape : 'orb', g = geoOf(s), grp = new THREE.Group(), m = await pegMat(o.k, o.id, s, who), a = await pegMat('metal', accentOf(o.k, o.id), s, who); for (const [i, x] of [m, a].entries()) grp.add(new THREE.Mesh(g[i], new THREE.ShaderMaterial({ vertexShader: PV, fragmentShader: x.frag, uniforms: { ...x.U, lit: { value: 0 } } }))); grp.userData = { h: SHAPES[s].h, r: SHAPES[s].r, lit: v => grp.children.forEach(c => c.material.uniforms.lit.value = v) }; return grp }

  const at = (p, hole) => { const l = cut.lanes[p]; return l[Math.max(0, Math.min(l.length - 1, hole + 1))] }; // hole -1 and 0 are where the pegs start, 121 is home
  function init(renderer) { gl = renderer; env = Mat.room(gl); envCalm = Mat.room(gl, true) }
  /* the light and the room turn along with your eyes when you hold the board in your hands */
  const turnRoom = m4 => { shared.envR.value.setFromMatrix4(m4); const inv = new THREE.Matrix4().copy(m4).invert(); shared.sun.value.copy(SUN0).applyMatrix4(inv).normalize() };
  return { CUTS, INLAY, TABLES, SHAPES, PEGMATS, TH, SUN0, scene, camera, shared, init, build, setTable, makePeg, matName, at, turnRoom, get cut() { return cut }, get now() { return now }, get mesh() { return mesh }, get table() { return table }, get env() { return env }, get envCalm() { return envCalm }, pegFrag, PV };
})();
