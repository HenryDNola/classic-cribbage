/* Table talk: how cribbage players say what they have. Every line carries the running total: 15-2, 15-4, double run of 8 is 12 */
const Talk = (() => {
  /* list: every combination in a hand (Rules.combos). Gives back the lines in the order they are said, with the cards that belong to each and the total so far */
  function hand(list) {
    const out = [], uniq = q => [...new Set(q.flatMap(c => c.cards))], of = k => list.filter(c => c.kind === k); let t = 0;
    const line = (pts, cards, first, then) => { t += pts; out.push({ text: t === pts ? first : then(t), t, pts, cards }) };
    for (const f of of('fifteen')) line(2, f.cards, '15-2', n => `15-${n}`);
    /* a pair inside a run is never counted by itself: it makes the run a double one, and the run is named after what it is worth */
    const runs = of('run'), inRun = new Set(runs.flatMap(r => r.cards)), pairs = list.filter(c => ['pair', 'royal', 'double'].includes(c.kind)), inside = runs.length > 1 ? pairs.filter(p => p.cards.every(c => inRun.has(c))) : [], rest = pairs.filter(p => !inside.includes(p));
    for (const g of rest.sort((a, b) => b.pts - a.pts)) if (g.pts === 2) line(2, g.cards, 'Pair for 2', v => `pair is ${v}`); else { const n = g.pts === 6 ? 'Three' : 'Four'; line(g.pts, g.cards, `${n} of a kind for ${g.pts}`, v => `and ${g.pts} is ${v}`) }
    if (runs.length) { const len = runs[0].cards.length, pts = runs.length * len + inside.reduce((a, c) => a + c.pts, 0), cards = uniq([...runs, ...inside]); if (runs.length === 1) line(pts, cards, `Run of ${len}`, v => `run of ${len} is ${v}`); else { const name = inside.length === 1 && runs.length === 2 ? 'double run' : runs.length === 3 ? 'triple run' : runs.length === 4 ? 'double double run' : 'runs'; line(pts, cards, `${name[0].toUpperCase()}${name.slice(1)} of ${pts}`, v => `${name} of ${pts} is ${v}`) } }
    for (const f of of('flush')) line(f.pts, f.cards, `Flush of ${f.pts}`, v => `flush of ${f.pts} is ${v}`);
    for (const f of of('nobs')) line(1, f.cards, 'Nobs for 1', v => `nobs is ${v}`);
    return out;
  }
  /* while laying down cards: say the count, then what it is good for. whys: everything this one card scored */
  function peg(count, whys) {
    const k = whys.map(w => w.kind), pts = whys.filter(w => w.kind !== 'last' && w.kind !== 'go').reduce((a, w) => a + w.pts, 0), end = k.includes('go') ? '1 for the go' : k.includes('last') ? '1 for last' : '';
    if (k[0] === 'heels') return ['2 for his heels', 'A jack was cut']; if (!pts) return [end, k[0] === 'go' ? `${count} for 1` : ''];
    const more = whys.filter(w => ['pair', 'royal', 'double', 'run'].includes(w.kind)), names = { pair: 'Pair', royal: 'Three of a kind', double: 'Four of a kind' }, nm = w => w.kind === 'run' ? `Run of ${w.pts}` : names[w.kind]; let a, b = more.map(nm).join(', ');
    if (k.includes('fifteen')) a = '15-2' + (more.length ? `, and ${more[0].kind === 'pair' ? 'a pair' : more[0].pts} is ${pts}` : ''); else a = `${count} for ${pts}`; if (end) a += `, and ${end}`; return [a, b];
  }
  return { hand, peg, all: l => hand(l).map(x => x.text).join(', ') };
})();
if (typeof module !== 'undefined') module.exports = Talk;
