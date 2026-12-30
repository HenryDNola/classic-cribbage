/* What turns the page into an app: it works without internet, and it tells you how to get it on your home screen. Only in the version on the web, not inside Claude. */
(() => {
  const app = matchMedia('(display-mode:standalone)').matches || navigator.standalone, ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1; let ask = null;
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').then(r => { document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => { }) }) }).catch(() => { });
  if (app) return; const b = document.createElement('button'); b.id = 'getapp'; b.textContent = 'Get the app'; document.querySelector('#home .three').after(b);
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e }); addEventListener('appinstalled', () => b.remove());
  b.onclick = async () => { if (ask) { ask.prompt(); const { outcome } = await ask.userChoice; ask = null; if (outcome === 'accepted') b.remove(); return }
    sheet('<img src="icon-192.png" alt="" class="appicon"><h2>Get the app</h2><p>It opens full screen, like any other app, and plays without internet.</p>' + (ios ? '<ol><li>Tap the Share button in Safari</li><li>Scroll down and tap Add to Home Screen</li><li>Tap Add</li></ol>' : '<ol><li>Open the menu of your browser, the three dots</li><li>Tap Install app or Add to Home screen</li></ol>'), [{ t: 'Got it', main: 1 }]) };
})();
