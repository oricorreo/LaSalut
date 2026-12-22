// Permet fer servir l'audioguia sense connexió dins del Santuari.
// Quan canvieu els textos, pugeu el número de VERSIO perquè els mòbils agafin la versió nova.
const VERSIO = 'salut-v1';
const FITXERS = ['./', './index.html', './manifest.webmanifest', './icons/icon.svg', './icons/icon-192.png', './icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSIO).then(c => c.addAll(FITXERS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== VERSIO && k !== 'salut-audio').map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  // Àudios: si l'usuari els ha desat ("Desa els àudios"), es serveixen des del mòbil, també a trossos (Range)
  if (url.origin === location.origin && url.pathname.includes('/audio/') && url.pathname.endsWith('.mp3')) {
    e.respondWith(caches.open('salut-audio').then(c => c.match(e.request.url)).then(hit => hit ? perTrossos(hit, e.request) : fetch(e.request)));
    return;
  }
  // La pàgina: primer la xarxa (textos al dia), si no n'hi ha, la còpia desada
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).then(r => {
      const c = r.clone(); caches.open(VERSIO).then(x => x.put('./index.html', c)); return r;
    }).catch(() => caches.match('./index.html')));
    return;
  }
  // Icones i tipografies: primer la còpia desada
  if (url.origin === location.origin || /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(r => {
      if (r.ok || r.type === 'opaque') { const c = r.clone(); caches.open(VERSIO).then(x => x.put(e.request, c)); }
      return r;
    })));
  }
});

async function perTrossos(resp, req) {
  const rang = req.headers.get('range');
  if (!rang) return resp;
  const dades = await resp.arrayBuffer();
  const [, a, b] = /bytes=(\d*)-(\d*)/.exec(rang) || [];
  const ini = a ? +a : 0, fi = b ? Math.min(+b, dades.byteLength - 1) : dades.byteLength - 1;
  return new Response(dades.slice(ini, fi + 1), {
    status: 206,
    headers: {'Content-Type': 'audio/mpeg', 'Content-Range': `bytes ${ini}-${fi}/${dades.byteLength}`, 'Content-Length': String(fi - ini + 1), 'Accept-Ranges': 'bytes'},
  });
}
