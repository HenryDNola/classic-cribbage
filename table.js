/* The table: one canvas with two layers. Below, the board, seen by a camera that can walk around it. On top, the cards, in a world that is measured in screen pixels. */
const Table = (() => {
  const cv = document.getElementById('c'), gl = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); gl.outputColorSpace = THREE.LinearSRGBColorSpace; gl.autoClear = false;
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches, cardScene = new THREE.Scene(), px = new THREE.PerspectiveCamera(30, 1, 100, 6000), DIST = 1500; let W = 1, H = 1, ratio = 1, dirty = 3;
  Board.init(gl); Board.shared.sun0 = { value: Board.SUN0.clone() }; Cards.init(gl, Board.shared, Board.envCalm);

  /* ---- moving things ---- */
  const hurry = +(new URLSearchParams(location.search).get('speed')) || 1; // only for testing: ?speed=8 plays eight times as fast
  const T = new Set(), ease = { out: t => 1 - (1 - t) ** 3, io: t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2, back: t => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2, lin: t => t };
  function tween(ms, step, { e = 'out', delay = 0, key = null } = {}) { ms /= hurry; delay /= hurry; if (key) for (const t of T) if (t.key === key) { T.delete(t); t.ok() } if (ms <= 0) { step(1); dirty = 2; return Promise.resolve() } return new Promise(ok => { T.add({ t0: performance.now() + delay, ms, step, e: ease[e], ok, key }); dirty = 2 }) }
  const wait = ms => new Promise(r => setTimeout(r, ms / hurry));

  /* ---- where everything goes on this screen ---- */
  const L = {};
  function measure() {
    W = innerWidth; H = innerHeight; const cs = getComputedStyle(document.body), it = parseFloat(cs.getPropertyValue('--it')) || 0, ib = parseFloat(cs.getPropertyValue('--ib')) || 0, wide = W > H * 1.15 && W > 700; Object.assign(L, { W, H, wide, it, ib });
    const col = wide ? { x: W * .58, w: Math.min(W * .42 - 24, 560) } : { x: 0, w: W }; L.col = col; L.cx = col.x + col.w / 2; const top = 58 + it; L.top = top; L.bar = 78 + ib;
    /* your hand: bigger than the cards on the table, held low, with the lower edge out of sight behind your fingers */
    const hw = L.hw = Math.min(wide ? 132 : 116, col.w * .27, H * .148), hh = hw * 1.4; L.handY = H - ib - hh * .32; L.handT = H - ib - hh * .84; L.pw = Math.min(hw * .68, H * .095); const ph = L.pw * 1.4;
    L.ow = Math.min(48, H * .05); L.oppY = top + L.ow * .72 + 2; const bTop = wide ? top : top + L.ow * 1.4 + 6, c = Board.cut, need = c ? (W - 14) * (c.hh / c.hw) * .96 + 16 : W * .66, zone = ph * 2 + 76; L.zB = L.handT - 6;
    const bBot = wide ? H - 30 : Math.min(L.zB - zone, bTop + need); L.zT = wide ? L.oppY + L.ow * .8 + 14 : bBot + 2; L.play = { x: 0, y: bTop, w: wide ? W * .58 : W, h: bBot - bTop };
    /* two rows on the table, theirs above and yours below. The deck lies on the left, the crib on the right of whoever deals */
    const air = Math.min(40, (L.zB - 46 - L.zT - ph * 2) / 3); L.theirY = L.zT + air * .8 + ph / 2; L.mineY = L.zB - 50 - air * .5 - ph / 2; L.playY = (L.theirY + L.mineY) / 2; L.deckX = col.x + 12 + L.pw / 2; L.cribX = col.x + col.w - 16 - L.pw * .62; L.rowX = L.deckX + L.pw + 14; L.rowW = L.cribX - L.pw * .62 - 12 - L.rowX - L.pw / 2;
    L.showW = Math.min(wide ? 104 : 96, (col.w - 24 - 4 * 6 - 12) / 5); L.showY = wide ? L.zT + 60 + L.showW * .7 : bBot + 40 + L.showW * .7;
    const st = document.documentElement.style; for (const [k, v] of [['--county', L.playY], ['--colx', col.x], ['--colw', col.w], ['--handt', L.handT], ['--boardb', bBot], ['--bigt', wide ? L.playY : bBot], ['--boardt', bTop], ['--showt', L.showY - L.showW * .7 - 18], ['--showb', L.showY + L.showW * .7 + 12]]) st.setProperty(k, v + 'px');
    const want = Math.min(devicePixelRatio || 1, slow ? 1.25 : 2.25, Math.sqrt(3.4e6 / (W * H))); if (want !== ratio || cv.width !== Math.round(W * want)) { ratio = want; gl.setPixelRatio(ratio); gl.setSize(W, H, false) } px.fov = 2 * Math.atan(H / 2 / DIST) * 180 / Math.PI; px.aspect = W / H; px.position.set(0, 0, DIST); px.updateProjectionMatrix(); dirty = 3;
  }

  /* ---- the camera around the board. view: where on the screen, how it is tilted, how close ---- */
  const BASE = .40, view = { x: 0, y: 0, w: 100, h: 100, yaw: 0, tilt: BASE, zoom: 1, cx: 0, cy: 0, roll: 0 }, sway = { on: false, a: 0 }, Zax = new THREE.Vector3(0, 0, 1), Yax = new THREE.Vector3(0, 1, 0);
  const unit = v => { const c = Board.cut; return Math.max(2 * c.hw * 1.035 / (v.w - 14) * 1.03, 2 * c.hh * Math.cos(BASE * .9) / (v.h - 8) * 1.06) }; // centimeters in one pixel, when the whole board just fits its place
  function aim() {
    const c = Board.camera, cut = Board.cut; if (!cut) return; const hh = cut.hh, t = view.tilt + (sway.on ? Math.sin(sway.a * .61) * .10 : 0), y = view.yaw + (sway.on ? Math.sin(sway.a * .37) * .16 : 0), f = 26 * Math.PI / 180; c.fov = 26; c.aspect = W / H; const D = unit(view) / (2 * Math.tan(f / 2) / H) / view.zoom;
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(t, 0, 0)).premultiply(new THREE.Quaternion().setFromAxisAngle(Yax, y)).premultiply(new THREE.Quaternion().setFromAxisAngle(Zax, view.roll)); c.quaternion.copy(q); c.position.set(0, 0, D).applyQuaternion(q).add(new THREE.Vector3(view.cx, view.cy - hh * .02, 0)); const ox = W / 2 - (view.x + view.w / 2), oy = H / 2 - (view.y + view.h / 2); c.setViewOffset(W, H, ox, oy, W, H); c.updateProjectionMatrix(); c.updateMatrixWorld();
    const b = new THREE.Quaternion().setFromEuler(new THREE.Euler(BASE, 0, 0)); Board.turnRoom(new THREE.Matrix4().makeRotationFromQuaternion(q.clone().multiply(b.invert()).invert()));
  }
  const goView = (to, ms = 900, e = 'io') => { const a = { ...view }; to = { roll: 0, ...to }; return tween(still ? 0 : ms, t => { for (const k in to) view[k] = a[k] + (to[k] - a[k]) * t }, { e, key: 'view' }) };

  /* ---- cards. What they can do is in felt.js ---- */
  const stop = key => { for (const t of T) if (t.key === key) { T.delete(t); t.ok() } }, F = Felt({ scene: cardScene, size: () => [W, H], tween, stop, still, redraw: () => { dirty = 2 } }), card = F.card, X = x => x - W / 2, Y = y => H / 2 - y, layers = []; // layers: more things to move and draw on top, like the deck while you shuffle it

  /* ---- pegs ---- */
  const pegs = [[null, null], [null, null]], spot = [[0, -1], [0, -1]]; // [front, back] for me and for them
  const shadows = () => { let i = 0; for (const p of [0, 1]) for (const g of pegs[p]) { const v = Board.shared.pegs.value[i++]; if (g?.visible) v.set(g.position.x, g.position.y, g.userData.h, g.userData.r); else v.w = 0 } };
  const seat = () => { if (!Board.cut) return; for (const p of [0, 1]) pegs[p].forEach((g, i) => { if (g) { const [x, y] = Board.at(p, spot[p][i]); g.position.set(x, y, 0) } }); shadows(); dirty = 2 };
  async function setPegs(p, look) { Sound.made.peg[p] = look.k === 'metal' || look.k === 'wood' ? look.k : 'stone'; const two = await Promise.all([0, 1].map(() => Board.makePeg(look, p))); pegs[p].forEach(g => g && Board.scene.remove(g)); pegs[p] = two; Board.scene.add(...two); seat() }
  const putPegs = (p, front, back) => { spot[p] = [front, back]; seat() };
  /* the one behind comes out of its hole, is carried along the row over the other one, and goes in. No hopping: that is how a hand does it */
  async function walk(p, from, to) {
    const g = pegs[p][1]; if (!g) { spot[p] = [to, from]; return } const old = spot[p][1], n = to - from, way = [Board.at(p, old)]; for (let i = from; i <= to; i++) way.push(Board.at(p, i)); pegs[p] = [g, pegs[p][0]]; spot[p] = [to, from]; Sound.fx('lift', p);
    await tween(still ? 0 : 620 + n * 46, t => { const m = Math.max(0, Math.min(1, (t - .14) / .72)), q = (m < .5 ? 2 * m * m : 1 - (-2 * m + 2) ** 2 / 2) * (way.length - 1), i = Math.min(way.length - 2, q | 0), f = q - i, [x0, y0] = way[i], [x1, y1] = way[i + 1]; g.position.set(x0 + (x1 - x0) * f, y0 + (y1 - y0) * f, 1.9 * Math.min(1, t / .14, (1 - t) / .12)); shadows() }, { e: 'lin' }); Sound.fx('peg', p); buzz(8); seat();
  }

  /* ---- your own pegs. You lean in from your chair: the same angle, only closer. You see the holes you need and some more, up to 29: more than that nobody can score at once ---- */
  const AHEAD = 29, ringM = new THREE.ShaderMaterial({ transparent: true, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { a: { value: 0 } }, vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 p;uniform float a;void main(){float r=length(p);gl_FragColor=vec4(vec3(1.,.78,.36)*(smoothstep(.10,.0,abs(r-.42))+.28*smoothstep(.9,.3,r))*a,1.);}' }), halo = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), ringM); halo.position.z = .02; halo.renderOrder = 5; halo.visible = false; Board.scene.add(halo);
  let held = null, beck = null; const at0 = i => Board.at(0, Math.min(121, i));
  /* y: where on the glass you took hold of it. The board grows around that spot */
  function pegView(from, back, need = AHEAD, y = null) { const holes = [at0(back)], far = Math.min(AHEAD, Math.max(10, need + 4)); for (let i = from; i <= from + far; i++) holes.push(at0(i)); const r = { x: 0, y: L.top, w: L.W, h: L.H - L.top - L.ib - 118 }, xs = holes.map(h => h[0]), ys = holes.map(h => h[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), tip = Math.cos(BASE), k = Math.max(1 / unit(r), Math.min((r.w - 24) / (x1 - x0 + 3), (r.h - 40) / ((y1 - y0) * tip + 4), L.wide ? 44 : 34));
    const mid = r.y + r.h / 2, home = holes[0][1], half = (r.h / 2 - 60) / (k * tip); let cy = (y0 + y1) / 2; if (y != null) { cy = home - (mid - y) / (k * tip); const lo = y1 - half, hi = y0 + half; if (lo <= hi) cy = Math.max(lo, Math.min(hi, cy)) } /* and the board stays below the score when it fits */ const hh = Board.cut.hh, room = (r.h / 2 - 8) / (k * tip); if (hh * 2 + 1.4 < room * 2) cy = Math.max(cy, hh + 1.4 - room); return { ...r, yaw: 0, tilt: BASE, zoom: k * unit(r), cx: (x0 + x1) / 2, cy } }
  const under = (x, y, z) => { const c = Board.camera, a = new THREE.Vector3(x / W * 2 - 1, 1 - y / H * 2, .5).unproject(c), d = a.sub(c.position), t = (z - c.position.z) / d.z; return [c.position.x + d.x * t, c.position.y + d.y * t] };
  const onScreen = v => { const q = v.clone().project(Board.camera); return [(q.x + 1) / 2 * W, (1 - q.y) / 2 * H] };
  const beckon = on => { beck = on ? { t: 0 } : null; const g = pegs[0][1]; if (g && !on) { g.userData.lit(0); if (!held) { const [x, y] = Board.at(0, spot[0][1]); g.position.set(x, y, 0) } } dirty = 2 };
  /* the peg moves the way your finger moves, no matter where on the glass it is. While the view is still travelling the peg waits in its hole. At the edge of the screen the board moves along */
  function grabPeg(x, y, tell, need = 1) { const g = pegs[0][1]; if (!g) return; beck = null; g.userData.lit(.7); held = { g, x, y, tell, need, n: 0, was: -1, base: null }; dirty = 2 }
  const dragPeg = (x, y) => { if (held) { held.x = x; held.y = y; dirty = 2 } };
  function holdStep(dt) { const h = held, from = spot[0][0], back = spot[0][1], home = at0(back); let wx = home[0], wy = home[1], going = false; for (const t of T) if (t.key === 'view') going = true;
    if (!going) { if (!h.base) { h.base = onScreen(new THREE.Vector3(home[0], home[1], .9)); h.x0 = h.x; h.y0 = h.y; const far = Math.hypot(h.base[0] - h.x, h.base[1] - h.y) > 80, to = onScreen(new THREE.Vector3(...at0(from + h.need), .9)), tx = to[0] - h.base[0], ty = to[1] - h.base[1], room = (d, p, m) => Math.max(30, d > 0 ? m - 16 - p : p - 16); /* took it from far away: then a short way of the finger must be enough */ h.gain = far ? Math.max(1, Math.min(2.4, Math.max(Math.abs(tx) / room(tx, h.x, W), Math.abs(ty) / room(ty, h.y, H)))) : 1; h.lift = far ? 0 : 46 }
      const dx = h.x - h.x0, dy = h.y - h.y0, sx = h.base[0] + dx * h.gain, sy = h.base[1] + dy * h.gain - h.lift * Math.min(1, Math.hypot(dx, dy) / 34); [wx, wy] = under(Math.max(8, Math.min(W - 8, sx)), Math.max(L.top + 8, Math.min(H - 90, sy)), .9);
      if (Math.hypot(dx, dy) > 24) { const c = Board.cut, m = W * .14, v = 13 * dt, push = (p, a, b) => p < a ? -Math.min(1, (a - p) / 60) : p > b ? Math.min(1, (p - b) / 60) : 0, ax = push(sx, m, W - m) * v, ay = -push(sy, L.top + 70, H - 190) * v; if (ax || ay) { view.cx = Math.max(-c.hw, Math.min(c.hw, view.cx + ax)); view.cy = Math.max(-c.hh, Math.min(c.hh, view.cy + ay)) } } } else h.base = null; let best = 1e9, n = 0; for (let i = from; i <= Math.min(121, from + AHEAD); i++) { const [a, b] = i === from ? at0(back) : at0(i), d = Math.hypot(a - wx, b - wy); if (d < best) { best = d; n = i - from } } const hole = n ? at0(from + n) : at0(back), near = best < 1.5, k = 1 - Math.exp(-dt * 17), p = h.g.position; p.x += ((near ? hole[0] : wx) - p.x) * k; p.y += ((near ? hole[1] : wy) - p.y) * k; p.z += (1.25 - p.z) * k; h.n = near ? n : 0; halo.visible = near && n > 0; halo.position.x = hole[0]; halo.position.y = hole[1]; ringM.uniforms.a.value = 1; if (h.n !== h.was) { if (h.n) buzz(4); h.was = h.n } const [sx, sy] = onScreen(new THREE.Vector3(p.x, p.y, p.z + h.g.userData.h)); h.tell(h.n, sx, sy); shadows(); dirty = 2 }
  /* let go. right: the hole it has to be. Gives back how many holes you counted, or 0 when you did not go anywhere */
  async function letPeg(pts) { const h = held; if (!h) return 0; held = null; halo.visible = false; const from = spot[0][0], back = spot[0][1], n = h.n, good = n === pts, [x, y] = good ? at0(from + n) : Board.at(0, back), a = h.g.position.clone(); await tween(good ? 150 : 380, t => { h.g.position.set(a.x + (x - a.x) * t, a.y + (y - a.y) * t, a.z * (1 - t) + (good ? 0 : Math.sin(t * Math.PI) * .8)); shadows() }, { e: good ? 'out' : 'io' }); h.g.userData.lit(0); if (good) { pegs[0] = [h.g, pegs[0][0]]; spot[0] = [from + n, from]; seat() } return n }

  /* ---- drawing, only when something changed ---- */
  let last = 0, slow = false, took = [], half = 0; function frame(now) {
    requestAnimationFrame(frame); if (document.hidden) return; const dt = now - last; last = now;
    for (const t of [...T]) { const k = Math.max(0, Math.min(1, (now - t.t0) / t.ms)); if (now < t.t0) continue; t.step(k >= 1 ? 1 : t.e(k)); if (k >= 1) { T.delete(t); t.ok() } } if (T.size) dirty = 2; F.tick(Math.min(60, dt) * hurry); for (const l of layers) if (l.step(Math.min(60, dt) * hurry / 1000)) dirty = 2; if (held) holdStep(Math.min(50, dt) / 1000); else if (beck && !still) { const g = pegs[0][1]; beck.t += Math.min(50, dt) / 1000; if (g) { g.position.z = .55 * Math.max(0, Math.sin(beck.t * 4)) ** 2; g.userData.lit(.35 + .35 * Math.sin(beck.t * 4)); dirty = 2 } } if (sway.on && !still) { sway.a += Math.min(50, dt) / 1000; if (half++ % 2 === 0) dirty = Math.max(dirty, 1) }
    if (dirty <= 0) return; dirty--; aim(); gl.clear(); if (Board.mesh) gl.render(Board.scene, Board.camera); gl.clearDepth(); gl.render(cardScene, px); for (const l of layers) if (l.scene.visible) { gl.clearDepth(); gl.render(l.scene, px) }
    if (dt < 200) { took.push(dt); if (took.length > 50) { const a = took.sort((x, y) => x - y)[25]; took = []; if (a > 42 && !slow && ratio > 1.3) { slow = true; measure() } } }
  }
  requestAnimationFrame(frame);
  const showCards = (on, ms) => { for (const l of layers) l.scene.visible = on; return F.showCards(on, ms) };
  return { ...F, showCards, get busy() { return F.busy }, get held() { return F.held }, layers, X, Y, px, cv, gl, L, view, goView, pegView, beckon, grabPeg, dragPeg, letPeg, holding: () => !!held, hurry, sway, BASE, measure, tween, wait, walk, setPegs, putPegs, seat, spot, pegs, still, draw() { dirty = 3 }, boardAt(x, y) { const r = L.play; return x > view.x && x < view.x + view.w && y > view.y && y < view.y + view.h }, pegSpot: () => { const g = held?.g || pegs[0][1]; return onScreen(new THREE.Vector3(g.position.x, g.position.y, .9)) }, onBoard(p, hole) { const [x, y] = Board.at(p, hole), v = new THREE.Vector3(x, y, 1.5).project(Board.camera); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H] } };
})();
