/* Cutting the deck, the way it goes at a real table: one of you takes hold of the deck somewhere and lifts the top part off, the other one takes the next card,
   the top part goes back on, and the card goes on top of that, face up.
   Every card is there. Where you take hold decides how many come along: far away only a few, close to you nearly all of them.
   Knows nothing about cribbage. */
const Cut = (() => {
  const LONG = Cards.H / Cards.W, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), gauss = () => { let a = 0; for (let i = 0; i < 4; i++) a += Math.random(); return (a - 2) * 1.7 };
  function create({ x, y, w, n = 40, tilt = .92, quiet = 1 }) {
    const scene = new THREE.Scene(), G = new THREE.Group(), long = LONG * w, t = long * .172 / 52 * 1.35, co = Math.cos(tilt), si = Math.sin(tilt), pan = v => v / innerWidth; scene.add(G);
    const shade = new THREE.Mesh(new THREE.PlaneGeometry(long * 9, long * 9), new THREE.ShaderMaterial({ ...Shuffle.SHADE, transparent: true, depthWrite: false, uniforms: { a: { value: new THREE.Vector4(0, 0, w / 2, long / 2) }, b: { value: new THREE.Vector4(0, 1e5, 1, 1) }, h: { value: new THREE.Vector2(7, 7) }, dk: { value: .9 } } })); shade.renderOrder = -99; G.add(shade);
    const cards = [...Array(n)].map((_, i) => { const m = Cards.solid(w, t); m.renderOrder = -i; G.add(m); return { m, i, p: [0, 0, (i + 1) * t, 0], v: [0, 0, 0, 0], mx: gauss() * .4, my: gauss() * .4, mr: gauss() * .0025 } });
    /* U: the part that was lifted off. k cards, and where the lowest of them is. T: the card that is taken */
    const U = { k: 0, x: 0, y: 0, z: 0 }, T = { on: false, x: 0, y: 0, z: 0, r: 0, flat: 0, hidden: false }, on = {}; let hold = null, moved = 0, home = null, wake = 2, back = false;
    const low = () => n - U.k - (T.on ? 1 : 0), nextUp = () => cards[n - U.k - 1];

    function want(c) { if (T.on && c === nextUp()) return [T.x, T.y, T.z, T.r, 1700]; if (U.k && c.i >= n - U.k) { const j = c.i - (n - U.k); return [U.x + c.mx, U.y + c.my, U.z + (j + 1) * t, c.mr, 2400 - 1300 * j / U.k] } return [c.mx, c.my, (c.i + 1) * t, c.mr, 700] }
    function step(dt) {
      if (!scene.visible) return false; const m = Math.max(1, Math.ceil(dt / .006)), d = dt / m; let still = true;
      for (const c of cards) { const q = want(c), p = c.p, v = c.v, K = q[4], D = 2 * Math.sqrt(K); for (let i = 0; i < m; i++) for (let j = 0; j < 4; j++) { v[j] += ((q[j] - p[j]) * K - v[j] * D) * d; p[j] += v[j] * d } if (Math.abs(v[0]) + Math.abs(v[1]) + Math.abs(v[2]) > .5) still = false; c.m.position.set(p[0], p[1], p[2]); c.m.rotation.set(T.on && c === nextUp() ? tilt * T.flat : 0, 0, p[3]) }
      const u = shade.material.uniforms, s = U.k ? cards[n - U.k].p : null, up = s ? Math.max(0, s[2] - t) : 0, apart = s && Math.hypot(s[0], s[1]) > 2; if (apart) { u.b.value.set(s[0] + up * .22, s[1] - 2 - up * .30, w / 2, long / 2); u.h.value.y = 7 + up * .55 } else u.b.value.set(0, 1e5, 1, 1); u.a.value.set(1, -3, w / 2, long / 2);
      wake = !still || hold ? 3 : wake - 1; return wake > 0;
    }

    /* ---- the glass and the table ---- */
    const gx = () => x, ref = o => [x + o.x, y - (o.y * co + o.z * si)]; // where a spot on the table is on the screen
    const put = (o, sx, sy, z) => { o.x = sx - x; o.z = z; o.y = (y - sy - z * si) / co };
    const inside = (sx, sy, o, h) => Math.abs(sx - x - o.x) < w / 2 + 14 && sy > y - (o.y + long / 2) * co - (o.z + h) * si - 12 && sy < y - (o.y - long / 2) * co - o.z * si + 16;
    const away = () => U.k > 0 && (Math.abs(U.x) > w * .56 || Math.abs(U.y) > long * .52), fly = (o, to, ms, hop = 0) => { const a = { ...o }; return Table.tween(ms, q => { for (const k in to) o[k] = a[k] + (to[k] - a[k]) * q; o.z += Math.sin(q * Math.PI) * hop; wake = 3 }, { e: 'io', key: 'cut' + (o === U ? 'U' : 'T') }) };
    const start = k => { U.k = clamp(Math.round(k), 1, n - 2); U.x = U.y = 0; U.z = (n - U.k) * t; wake = 3 };

    /* ---- one finger ---- */
    function down(sx, sy) {
      moved = 0; if (!U.k) { if (!inside(sx, sy, { x: 0, y: 0, z: 0 }, n * t)) return false; const a = y - long / 2 * co - n * t * si, b = y + long / 2 * co; start(clamp(Math.round(n * (.12 + .76 * clamp((sy - a) / (b - a))) + gauss() * 1.1), 4, n - 5)); take(U, sx, sy); Sound.fx('pick', .7 * quiet, pan(U.x)); on.grab?.(); return true }
      if (api.free && !T.on && away() && inside(sx, sy, { x: 0, y: 0, z: 0 }, low() * t)) { T.on = true; T.z = (n - U.k) * t; take(T, sx, sy); Sound.fx('pick', .8 * quiet); on.card?.(); return true }
      if (api.free && T.on && !T.hidden && inside(sx, sy, T, 0)) { take(T, sx, sy); return true }
      if (!api.free && !back && inside(sx, sy, U, U.k * t)) { take(U, sx, sy); Sound.fx('pick', .6 * quiet, pan(U.x)); return true } return false;
    }
    const take = (o, sx, sy) => { const r = ref(o); Table.stop('cut' + (o === U ? 'U' : 'T')); hold = { o, dx: r[0] - sx, dy: r[1] - sy, x0: sx, y0: sy, z: o.z }; move(sx, sy) };
    function move(sx, sy) { if (!hold) return; const o = hold.o; moved = Math.max(moved, Math.hypot(sx - hold.x0, sy - hold.y0)); const d = Math.hypot(o.x, o.y), floor = (n - U.k) * t; if (o === U) { const z = floor + 7 + Math.min(20, d * .22); put(U, sx + hold.dx, sy + hold.dy, z) } else { put(T, sx + hold.dx, sy + hold.dy, floor + 6 + Math.min(34, d * .3)); T.flat = clamp(Math.hypot(T.x, T.y) / (w * .7)) } wake = 3; on.move?.() }
    async function up() {
      const h = hold; hold = null; if (!h) return; if (h.o === T) { on.drop?.(); if (moved < 10 && Math.hypot(T.x, T.y) < w * .3) on.tapcard?.(); return }
      if (moved < 10 && !T.on) { aside(-1); return } if (moved < 10 && T.on) { close(); return }
      const near = Math.abs(U.x) < w * .62 && Math.abs(U.y) < long * .6; if (T.on && near) { close(); return } if (!away()) { if (on.locked) { aside(); return } await fly(U, { x: 0, y: 0, z: (n - U.k) * t }, 170); Sound.fx('square', .4 * quiet); if (!hold) U.k = 0; return } lay();
    }
    const lay = () => fly(U, { z: 0 }, 170).then(() => { if (U.z < 1) Sound.fx('place', .8 * quiet, pan(U.x)) });
    /* the same without a finger */
    const aside = async (s = 1, o = {}) => { await fly(U, { x: s * w * 1.16, y: long * .04, z: 0, ...o }, 430, 30); if (!o.z) Sound.fx('place', .8 * quiet, pan(U.x)) };
    async function close() { if (back) return; back = true; if (hold?.o === U) hold = null; await fly(U, { x: 0, y: 0, z: low() * t }, 90 + Math.min(330, Math.hypot(U.x, U.y) * 1.7), 22); Sound.fx('square', .6 * quiet); on.back?.() }
    const pull = (sx, sy, ms = 460) => { T.on = true; const z = (n - U.k) * t; if (T.z < z) T.z = z; Sound.fx('pick', .6 * quiet); const up2 = z + 34; return fly(T, { x: sx - x, z: up2, y: (y - sy - up2 * si) / co, flat: 1, r: gauss() * .07 }, ms) };
    /* from here on somebody else carries the card: where it is, and how it lies */
    function hand() { const m = nextUp().m, v = new THREE.Vector3(); m.updateWorldMatrix(true, false); m.getWorldPosition(v); T.hidden = true; m.visible = false; wake = 3; return { x: v.x + innerWidth / 2, y: innerHeight / 2 - v.y, z: v.z, w, rx: tilt * (1 - T.flat), rz: -nextUp().p[3], up: 0 } }

    const pose = q => { G.position.set(Table.X(q.x), Table.Y(q.y), 0); G.scale.setScalar(q.s); G.rotation.set(-q.r, 0, 0) }, glide = (a, b, ms) => Table.tween(ms, q => { const c = {}; for (const k in a) c[k] = a[k] + (b[k] - a[k]) * q; pose(c); wake = 3 }, { e: 'io', key: 'cutG' }), here = () => ({ x, y, s: 1, r: tilt });
    const api = { scene, step, down, move, up, start, aside, close, pull, hand, on, w, tilt, U, T, free: false, get k() { return U.k }, get away() { return away() }, get back() { return back }, get holding() { return hold ? (hold.o === U ? 'part' : 'card') : null }, get moved() { return moved },
      /* where words go: on top of the deck, or on top of the part that lies next to it */
      spot(part) { const r = ref(part ? { x: U.x, y: U.y, z: U.z + U.k * t } : { x: 0, y: 0, z: (U.k ? low() : n) * t }); return { x: r[0], y: r[1] } },
      top() { const h = low() + U.k; return { x, y: y - h * t * si, z: h * t * co, w, rx: tilt } },
      show(from, ms = 420) { return glide({ x: from.x, y: from.y, s: from.w / w, r: 0 }, here(), ms) }, hide(to, ms = 420) { return glide(here(), { x: to.x, y: to.y, s: to.w / w, r: 0 }, ms) },
      at(nx, ny) { x = nx; y = ny; pose(here()); wake = 3 }, gone() { Table.above(null); const i = Table.layers.indexOf(api); if (i >= 0) Table.layers.splice(i, 1); for (const k of ['U', 'T', 'G']) Table.stop('cut' + k); for (const c of cards) c.m.material.dispose(); shade.material.dispose(); shade.geometry.dispose(); Table.draw() } };
    pose(here()); Table.layers.push(api); return api;
  }
  return { create };
})();
