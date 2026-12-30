/* LRSK : application installable. Le stock reste chiffré dans le cache, le code d'accès est toujours demandé. */
try { importScripts('/config.js'); } catch(e) {}
const CFG = self.LRSK_CFG || {};
const V = 'lrsk-app-v2', ETAT = 'lrsk-etat';
const CORE = ['/', '/manifest.webmanifest', '/config.js', '/app.js', '/qr.js', '/espace.js', '/fonts/poppins-400.woff2', '/fonts/poppins-500.woff2', '/fonts/poppins-600.woff2', '/fonts/poppins-700.woff2', '/carte.html', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/apple-touch-icon.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => Promise.all(CORE.map(u => c.add(new Request(u, {cache: 'reload'})).catch(() => null)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== ETAT).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
const keyOf = u => (u.pathname === '/index.html' ? u.origin + '/' : u.origin + u.pathname);
self.addEventListener('fetch', e => {
  const r = e.request;
  if(r.method !== 'GET') return;
  const u = new URL(r.url);
  if(u.origin !== self.location.origin) return;
  if(u.pathname.startsWith('/img/') || u.pathname.startsWith('/icons/') || u.pathname.startsWith('/fonts/')){
    e.respondWith(caches.open(V).then(c => c.match(r.url).then(hit => hit || fetch(r).then(res => { if(res.ok) c.put(r.url, res.clone()); return res; }))));
    return;
  }
  const k = keyOf(u);
  e.respondWith(caches.open(V).then(async c => {
    const net = fetch(r).then(res => { if(res.ok) c.put(k, res.clone()); return res; });
    net.catch(() => {});
    const late = new Promise(ok => setTimeout(ok, 4000, null));
    try {
      const first = await Promise.race([net, late]);
      if(first) return first;
      const hit = await c.match(k);
      return hit || await net;
    } catch(err) {
      const hit = await c.match(k) || (r.mode === 'navigate' ? await c.match(u.origin + '/') : null);
      if(hit) return hit;
      throw err;
    }
  }));
});
/* Notifications. Le push arrive SANS contenu : le texte est lu auprès du script Google (action=message).
   Une notification est toujours affichée à chaque push (exigence iPhone). Inactif tant que config.js est vide. */
const DEFAUT = {title: 'LRSK', body: 'Du nouveau dans votre catalogue professionnel.', url: '/'};
async function texte(e){
  if(e.data){ try { return e.data.json(); } catch(err) { return {body: e.data.text()}; } }
  if(!CFG.API_URL) return DEFAUT;
  let id = '';
  try { const r = await (await caches.open(ETAT)).match(self.location.origin + '/__abo'); if(r) id = await r.text(); } catch(err) {}
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 8000);
  try {
    const r = await fetch(CFG.API_URL + (CFG.API_URL.includes('?') ? '&' : '?') + 'action=message&id=' + encodeURIComponent(id), {signal: ctl.signal, cache: 'no-store'});
    const d = await r.json();
    return d && d.title ? d : DEFAUT;
  } catch(err) { return DEFAUT; } finally { clearTimeout(t); }
}
self.addEventListener('push', e => {
  e.waitUntil(texte(e).then(d => self.registration.showNotification(String(d.title || DEFAUT.title).slice(0, 60), {
    body: String(d.body || '').slice(0, 180), icon: '/icons/icon-192.png', badge: '/icons/icon-192.png', lang: 'fr',
    tag: String(d.tag || 'lrsk'), data: {url: typeof d.url === 'string' && d.url.startsWith('/') ? d.url : '/'}
  })));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = self.location.origin + ((e.notification.data && e.notification.data.url) || '/');
  e.waitUntil(self.clients.matchAll({type: 'window', includeUncontrolled: true}).then(ws => {
    for(const w of ws){ if(new URL(w.url).origin === self.location.origin && 'focus' in w){ if('navigate' in w) w.navigate(url).catch(() => {}); return w.focus(); } }
    return self.clients.openWindow(url);
  }));
});
