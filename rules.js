/* The brain of the game: cards, scoring, whose turn it is, and the computer player.
   Nothing in here draws anything, so it can be tested all by itself.
   A card is a number from 0 to 51. Its rank is 0 (ace) to 12 (king), its suit 0 spades, 1 hearts, 2 clubs, 3 diamonds. */
const Rules = (() => {
  const rank = c => c % 13, suit = c => (c / 13) | 0, value = c => Math.min(10, rank(c) + 1);
  const RANK = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'], SUIT = ['spades', 'hearts', 'clubs', 'diamonds'];
  const RNAME = ['ace', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'jack', 'queen', 'king'];
  const plural = r => RNAME[r] + (r === 5 ? 'es' : 's');
  const nameOf = c => RNAME[rank(c)] + ' of ' + SUIT[suit(c)];

  /* the same seed always gives the same shuffle: that is how two phones deal the same cards */
  const random = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } };
  const shuffle = (list, rnd) => { for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [list[i], list[j]] = [list[j], list[i]] } return list };

  /* ---- counting a hand ----
     Every combination by itself, so the app can show them one by one and the player can look for them. */
  function combos(hand, starter, crib) {
    const all = starter == null ? hand.slice() : [...hand, starter], n = all.length, out = [];
    for (let m = 3; m < 1 << n; m++) { let t = 0; const cs = []; for (let i = 0; i < n; i++) if (m >> i & 1) { t += value(all[i]); cs.push(all[i]) } if (t === 15 && cs.length > 1) out.push({ kind: 'fifteen', cards: cs, pts: 2 }) }
    out.sort((a, b) => a.cards.length - b.cards.length);
    const by = [...Array(13)].map(() => []); for (const c of all) by[rank(c)].push(c);
    for (const k of by) if (k.length > 1) out.push({ kind: ['', '', 'pair', 'royal', 'double'][k.length], cards: k.slice(), pts: k.length * (k.length - 1) }); // three of a kind is 6 and four is 12. Nobody counts those in pairs
    for (let r = 0; r < 13;) { if (!by[r].length) { r++; continue } let e = r; while (e < 13 && by[e].length) e++; if (e - r >= 3) { let runs = [[]]; for (let k = r; k < e; k++) runs = runs.flatMap(x => by[k].map(c => [...x, c])); for (const x of runs) out.push({ kind: 'run', cards: x, pts: x.length }) } r = e }
    if (hand.length === 4 && hand.every(c => suit(c) === suit(hand[0]))) { if (starter != null && suit(starter) === suit(hand[0])) out.push({ kind: 'flush', cards: all, pts: 5 }); else if (!crib) out.push({ kind: 'flush', cards: hand.slice(), pts: 4 }) }
    if (starter != null) { const j = hand.find(c => rank(c) === 10 && suit(c) === suit(starter)); if (j != null) out.push({ kind: 'nobs', cards: [j, starter], pts: 1 }) }
    return out;
  }
  /* the way people see a hand: runs that share cards are one thing together with the pair in them, a double run. parts: what it is made of */
  function groups(list) {
    const runs = list.filter(c => c.kind === 'run'); if (runs.length < 2) return list.map(c => ({ ...c, parts: [c] })); const at = new Set(runs.flatMap(r => r.cards)), inside = list.filter(c => ['pair', 'royal', 'double'].includes(c.kind) && c.cards.every(q => at.has(q))), parts = [...runs, ...inside], one = { kind: 'runs', cards: [...at], pts: parts.reduce((a, c) => a + c.pts, 0), parts, name: runs.length === 2 ? 'Double run' : runs.length === 3 ? 'Triple run' : 'Double double run' };
    return [...list.filter(c => !parts.includes(c)).map(c => ({ ...c, parts: [c] })), one];
  }
  const total = list => list.reduce((a, c) => a + c.pts, 0);

  /* the same score, but fast, for the computer to think with */
  const cnt = new Int8Array(13);
  function quick(a, b, c, d, s, crib) {
    const h = [a, b, c, d, s], sums = new Uint8Array(16); sums[0] = 1; let pts = 0; cnt.fill(0);
    for (const x of h) { const v = value(x); for (let t = 15; t >= v; t--) sums[t] += sums[t - v]; cnt[rank(x)]++ }
    pts += sums[15] * 2;
    let len = 0, mult = 1; for (let r = 0; r < 13; r++) { const k = cnt[r]; if (k) { pts += k * (k - 1); len++; mult *= k } if (!k || r === 12) { if (len >= 3) pts += len * mult; len = 0; mult = 1 } }
    const u = suit(a); if (suit(b) === u && suit(c) === u && suit(d) === u) { if (suit(s) === u) pts += 5; else if (!crib) pts += 4 }
    const v = suit(s); if ((rank(a) === 10 && suit(a) === v) || (rank(b) === 10 && suit(b) === v) || (rank(c) === 10 && suit(c) === v) || (rank(d) === 10 && suit(d) === v)) pts++;
    return pts;
  }

  /* points for the last card laid down. stack: the cards since the count last went back to zero */
  function pegging(stack) {
    const out = [], n = stack.length, t = stack.reduce((a, c) => a + value(c), 0);
    if (t === 15) out.push({ kind: 'fifteen', pts: 2, cards: stack.slice() }); if (t === 31) out.push({ kind: 'thirtyone', pts: 2, cards: stack.slice() });
    let k = 1; while (k < n && rank(stack[n - 1 - k]) === rank(stack[n - 1])) k++;
    if (k > 1) out.push({ kind: ['', '', 'pair', 'royal', 'double'][k], pts: k * (k - 1), cards: stack.slice(n - k) });
    for (let m = n; m >= 3; m--) { const r = stack.slice(n - m).map(rank).sort((a, b) => a - b); if (r.every((x, i) => !i || x === r[i - 1] + 1)) { out.push({ kind: 'run', pts: m, cards: stack.slice(n - m) }); break } }
    return out;
  }

  /* ============ the game ============
     You tell it what a player did, it answers with a list of things that happened, for the screen to show in order. */
  class Game {
    constructor({ seed, target = 121, dealer = null, scores } = {}) {
      this.seed = seed >>> 0; this.target = target; this.scores = scores ? scores.slice() : [0, 0]; this.back = this.scores.map(s => Math.max(-1, s - 1)); this.handNo = 0; this.phase = 'start'; this.winner = null; this.tally = [{ play: 0, hand: 0, crib: 0 }, { play: 0, hand: 0, crib: 0 }]; this.best = [0, 0];
      this.first = dealer; this.dealer = dealer;
    }
    start() { // lowest card deals first
      const rnd = random(this.seed ^ 0x9E3779B9), d = shuffle([...Array(52).keys()], rnd); let i = 0; while (rank(d[i]) === rank(d[i + 1])) i += 2;
      const cut = [d[i], d[i + 1]]; if (this.first == null) this.dealer = rank(cut[0]) < rank(cut[1]) ? 0 : 1; this.phase = 'deal';
      return [{ e: 'cutdeal', cards: cut, dealer: this.dealer, given: this.first != null }];
    }
    /* salt: a number out of the dealer's own shuffle. It really decides how the cards fall */
    deal(salt) {
      if (this.handNo) this.dealer = 1 - this.dealer; this.handNo++;
      this.deck = shuffle([...Array(52).keys()], random(this.seed + Math.imul(this.handNo, 7919) + Math.imul(salt | 0, 0x9E3779B1 | 0)));
      const pone = 1 - this.dealer; this.hands = [[], []]; for (let i = 0; i < 12; i++) this.hands[i % 2 ? this.dealer : pone].push(this.deck.pop());
      this.dealt = this.hands.map(h => h.slice()); this.kept = [null, null]; this.crib = []; this.starter = null; this.stack = []; this.count = 0; this.laid = [[], []]; this.log = []; this.phase = 'discard'; this.showAt = 0; this.last = null;
      return [{ e: 'deal', dealer: this.dealer, no: this.handNo }];
    }
    award(p, pts, why, ev, where = 'play') {
      if (this.phase === 'over' || !pts) return; const from = this.scores[p]; this.back[p] = from; this.scores[p] = Math.min(this.target, from + pts); this.tally[p][where] += pts;
      ev.push({ e: 'points', p, pts, from, to: this.scores[p], why });
      if (this.scores[p] >= this.target) { this.phase = 'over'; this.winner = p; const l = this.scores[1 - p]; ev.push({ e: 'win', p, scores: this.scores.slice(), skunk: this.target === 121 ? (l < 61 ? 2 : l < 91 ? 1 : 0) : 0 }) }
    }
    needs() { // who has to do something right now
      if (this.phase === 'discard') return { what: 'discard', who: [0, 1].filter(p => !this.kept[p]) };
      if (this.phase === 'cut') return { what: 'cut', who: [1 - this.dealer] };
      if (this.phase === 'play') return { what: 'play', who: [this.turn] };
      return { what: this.phase, who: [] };
    }
    discard(p, two) {
      if (this.phase !== 'discard' || this.kept[p] || two.length !== 2 || two[0] === two[1] || !two.every(c => this.hands[p].includes(c))) return null;
      this.hands[p] = this.hands[p].filter(c => !two.includes(c)); this.kept[p] = this.hands[p].slice(); this.crib.push(...two); const ev = [{ e: 'discard', p, cards: two.slice() }];
      if (this.kept[0] && this.kept[1]) this.phase = 'cut'; return ev;
    }
    cut(at) {
      if (this.phase !== 'cut') return null; const n = this.deck.length, i = Math.max(0, Math.min(n - 1, at | 0)); this.starter = this.deck.splice(i, 1)[0]; this.phase = 'play'; this.turn = 1 - this.dealer;
      const ev = [{ e: 'starter', card: this.starter }]; if (rank(this.starter) === 10) this.award(this.dealer, 2, { kind: 'heels', pts: 2, cards: [this.starter] }, ev); return ev;
    }
    can(p) { return this.hands[p].filter(c => this.count + value(c) <= 31) }
    play(p, c) {
      if (this.phase !== 'play' || this.turn !== p || !this.can(p).includes(c)) return null;
      this.hands[p] = this.hands[p].filter(x => x !== c); this.stack.push(c); this.laid[p].push(c); this.count += value(c); this.last = p; this.log.push({ p, c, n: this.count });
      const ev = [{ e: 'play', p, card: c, count: this.count }]; for (const s of pegging(this.stack)) this.award(p, s.pts, s, ev); if (this.phase === 'over') return ev;
      const o = 1 - p, left = this.hands[0].length + this.hands[1].length, reset = () => { this.stack = []; this.count = 0; ev.push({ e: 'reset' }); this.said = [false, false] };
      this.said ??= [false, false];
      if (this.count === 31) { if (left) { reset(); this.turn = this.hands[o].length ? o : p } }
      else if (this.can(o).length) this.turn = o;
      else {
        if (this.hands[o].length && !this.said[o]) { this.said[o] = true; ev.push({ e: 'go', p: o, count: this.count }) }
        if (this.can(p).length) this.turn = p;
        else { this.award(p, 1, { kind: left ? 'go' : 'last', pts: 1, cards: [c] }, ev); if (this.phase === 'over') return ev; if (left) { reset(); this.turn = this.hands[o].length ? o : p } }
      }
      if (!left) { this.phase = 'show'; this.said = null; ev.push({ e: 'played' }) } return ev;
    }
    /* counting: the player who did not deal, then the dealer, then the crib */
    peek() { if (this.phase !== 'show') return null; const p = this.showAt === 0 ? 1 - this.dealer : this.dealer, crib = this.showAt === 2, cards = (crib ? this.crib : this.kept[p]).slice(), list = combos(cards, this.starter, crib); return { p, crib, cards, starter: this.starter, list, pts: total(list) } }
    show() {
      const s = this.peek(); if (!s) return null; const ev = [{ e: 'show', ...s }]; if (!s.crib) this.best[s.p] = Math.max(this.best[s.p], s.pts); this.award(s.p, s.pts, { kind: s.crib ? 'crib' : 'hand', pts: s.pts, cards: s.cards }, ev, s.crib ? 'crib' : 'hand');
      if (this.phase !== 'over') { this.showAt++; if (this.showAt > 2) { this.phase = 'deal'; ev.push({ e: 'handover' }) } } return ev;
    }
  }

  /* ============ the computer player ============ */
  /* what two cards are worth in the crib, on average. Own crib first, then the other player's. Worked out by playing many thousands of hands against itself (tools/crib-table.js) */
  let CRIB = [[], []];
  const setCrib = t => { CRIB = t };
  const cribOf = (a, b, mine) => { const x = rank(a), y = rank(b), t = CRIB[mine ? 0 : 1]; return ((t[Math.min(x, y)] || [])[Math.max(x, y)] ?? 4.5) + (suit(a) === suit(b) ? .08 : 0) + ((x === 10 || y === 10) ? .15 : 0) };
  /* every way to throw two cards, best first. hand: what the four are worth on average, whatever card is cut */
  function throws(six, mine) {
    const rest = [...Array(52).keys()].filter(c => !six.includes(c)), out = [];
    for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) { const k = six.filter((_, x) => x !== i && x !== j); let t = 0, top = 0; for (const s of rest) { const v = quick(k[0], k[1], k[2], k[3], s, false); t += v; if (v > top) top = v } const hand = t / rest.length, crib = cribOf(six[i], six[j], mine); out.push({ toss: [six[i], six[j]], keep: k, hand, crib, top, sure: total(combos(k, null)), net: hand + (mine ? crib : -crib) }) }
    return out.sort((a, b) => b.net - a.net);
  }
  /* laying down cards: guess what the other player may hold, many times over, and play every guess out to the end */
  function solve(me, him, stack, count, mover, last, said) { // the best difference in points for "me" from here on
    const h = mover ? him : me; let any = false, best = mover ? 99 : -99;
    for (let i = 0; i < h.length; i++) { const c = h[i], v = value(c); if (count + v > 31) continue; any = true; const r = rank(c); let dup = false; for (let j = 0; j < i; j++) if (rank(h[j]) === r) { dup = true; break } if (dup) continue;
      stack.push(c); let pts = 0; for (const s of pegging(stack)) pts += s.pts; const rest = h.slice(0, i).concat(h.slice(i + 1)), a = mover ? me : rest, b = mover ? rest : him; let val = mover ? -pts : pts;
      if (!a.length && !b.length) val += (count + v === 31 ? 0 : 1) * (mover ? -1 : 1); else if (count + v === 31) { const nx = (mover ? a : b).length ? 1 - mover : mover; val += solve(a, b, [], 0, nx, mover, false) } else val += solve(a, b, stack, count + v, 1 - mover, mover, false);
      stack.pop(); if (mover ? val < best : val > best) best = val }
    if (any) return best;
    if (said) { const one = last ? -1 : 1, nx = (last ? me : him).length ? 1 - last : last; return one + solve(me, him, [], 0, nx, last, false) }
    return solve(me, him, stack, count, 1 - mover, last, true);
  }
  function choose(g, p, level, rnd = Math.random) {
    const can = g.can(p); if (can.length < 2) return can[0]; const now = c => pegging([...g.stack, c]).reduce((a, s) => a + s.pts, 0);
    if (level === 0) { const good = can.filter(c => now(c)); if (good.length && rnd() < .62) return good[rnd() * good.length | 0]; return can[rnd() * can.length | 0] }
    const o = 1 - p, seen = new Set([...g.dealt[p], g.starter, ...g.laid[o]]), pool = [...Array(52).keys()].filter(c => !seen.has(c)), n = g.hands[o].length, tries = level === 1 ? 5 : n >= 4 ? 44 : 70, sum = can.map(() => 0);
    /* people keep good cards: of two guesses, take the one that looks more like a hand somebody would hold on to */
    for (let t = 0; t < tries; t++) { let him = null, bw = -1; for (let q = 0; q < (level > 1 ? 2 : 1); q++) { const h = shuffle(pool.slice(), rnd).slice(0, n), k = [...g.laid[o], ...h], w = k.length === 4 ? quick(k[0], k[1], k[2], k[3], g.starter, false) : 0; if (w > bw) { bw = w; him = h } }
      can.forEach((c, i) => { const st = [...g.stack, c], pts = now(c), rest = g.hands[p].filter(x => x !== c), cn = g.count + value(c); let v = pts; if (!rest.length && !him.length) v += cn === 31 ? 0 : 1; else if (cn === 31) v += solve(rest, him, [], 0, him.length ? 1 : 0, 0, false); else v += solve(rest, him, st, cn, 1, 0, false); sum[i] += v }) }
    let b = 0; sum.forEach((s, i) => { if (s > sum[b] + 1e-9) b = i }); return can[b];
  }
  function toss(g, p, level, rnd = Math.random) {
    const all = throws(g.dealt[p], g.dealer === p); if (level === 0) { const s = all.slice().sort((a, b) => b.sure - a.sure); return s[Math.min(s.length - 1, rnd() * 5 | 0)].toss } if (level === 1) return all[rnd() < .72 ? 0 : 1 + (rnd() * 2 | 0)].toss; return all[0].toss;
  }
  return { rank, suit, value, RANK, SUIT, RNAME, plural, nameOf, random, shuffle, combos, groups, total, quick, pegging, Game, throws, choose, toss, setCrib, cribOf };
})();
if (typeof module !== 'undefined') module.exports = Rules;
