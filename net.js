/* Playing with somebody who is somewhere else. Both phones run the same game from the same shuffle, so only the choices travel: which cards were thrown, which one was laid down.
   Every message holds everything one side has done so far. If one gets lost the next one makes up for it, and after a dropped line the game simply goes on.
   Three ways to reach each other: inside Claude through the page's own room, on a normal website straight from phone to phone, and between two tabs for trying it out. */
const Net = (() => {
  let link = null, mine = {}, theirs = null, on = {}, beat = 0, lastSeen = 0, code = '', host = false; const waiters = new Set();
  const heard = m => { if (!m || typeof m !== 'object' || m.v !== 1 || !Array.isArray(m.acts)) return; lastSeen = Date.now(); const first = !theirs; theirs = m; if (first) on.join?.(m); on.news?.(m); for (const w of [...waiters]) w() };
  const push = patch => { Object.assign(mine, patch); link?.send(mine) };
  const viaRoom = async c => { const room = await Promise.race([window.claude?.use?.('room'), new Promise(r => setTimeout(() => r(null), 12000))]); if (!room) return null; const r = await room.join('crib-' + c.toLowerCase()); r.onPeers(({ peers }) => { for (const p of peers) if (!p.sameTab && p.presence?.m) heard(p.presence.m); if (theirs && !peers.some(p => !p.sameTab && p.presence?.m)) on.gone?.() }); return { how: 'room', send: m => r.presence({ m: JSON.parse(JSON.stringify(m)) }).catch(() => { }), close: () => r.leave() } };
  const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s) });
  const viaPeer = async (c, isHost) => { if (!window.Peer) await script('peerjs.min.js').catch(() => script('https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js')); const id = 'classic-cribbage-29-' + c.toLowerCase(), opt = window.CRIB_BROKER || {}; let conn = null, peer, shut = false; const use = k => { conn = k; k.on('data', heard); k.on('open', () => k.send(mine)); k.on('close', () => { if (conn === k) { conn = null; on.gone?.(); if (!isHost && !shut) setTimeout(dial, 1500) } }) }, dial = () => { if (!shut && !conn?.open) { const k = peer.connect(id, { reliable: true }); if (k) use(k) } };
    await new Promise((ok, no) => { peer = isHost ? new Peer(id, opt) : new Peer(opt); const t = setTimeout(() => no(new Error('slow')), 12000); peer.on('open', () => { clearTimeout(t); ok() }); peer.on('error', e => { if (e.type === 'peer-unavailable') { on.nobody?.(); if (!shut) setTimeout(dial, 2500); return } clearTimeout(t); no(e) }); peer.on('disconnected', () => { if (!shut) setTimeout(() => { try { peer.reconnect() } catch (e) { } }, 1500) }) }); if (isHost) peer.on('connection', use); else dial();
    return { how: 'peer', send: m => { if (conn?.open) conn.send(m) }, close: () => { shut = true; peer.destroy() } } };
  const viaTab = c => { const b = new BroadcastChannel('crib-' + c); b.onmessage = e => heard(e.data); return { how: 'tab', send: m => b.postMessage(m), close: () => b.close() } };
  const LET = 'ABCDEFGHJKMNPQRSTUVWXYZ', newCode = () => [...crypto.getRandomValues(new Uint8Array(4))].map(n => LET[n % LET.length]).join('');
  async function open(c, isHost, hooks, start) {
    close(); on = hooks; code = c; host = isHost; mine = { v: 1, acts: [], ...start }; theirs = null; const tab = new URLSearchParams(location.search).has('tabs');
    if (tab) link = viaTab(c); else { link = await viaRoom(c).catch(() => null); if (!link) { if (window.claude?.use) throw new Error('claude'); link = await viaPeer(c, isHost) } } link.send(mine); beat = setInterval(() => { link?.send(mine); if (theirs && link?.how !== 'room') on.quiet?.(Date.now() - lastSeen > 9000) }, 2500); return link.how;
  }
  function close() { clearInterval(beat); try { link?.close() } catch (e) { } link = null; theirs = null; waiters.clear() }
  /* wait until the other side has done something that we are waiting for */
  const until = test => new Promise(ok => { const go = () => { const v = theirs && test(theirs); if (v != null && v !== false) { waiters.delete(go); ok(v) } }; waiters.add(go); go() });
  return { open, close, push, until, newCode, get theirs() { return theirs }, get mine() { return mine }, get live() { return !!link }, get code() { return code }, get host() { return host } };
})();
