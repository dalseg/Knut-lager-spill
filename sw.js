/* Gjør at spillene virker uten nett etter at de er åpnet én gang.
   Kode hentes alltid ferskt når det er nett. Bilder vises fra lageret og oppdateres i bakgrunnen. */
const LAGER = "knuts-spill-v1";
const SKALL = ["./", "manifest.webmanifest", "felles/app.js", "felles/skrift.css", "felles/skrift/baloo2-600.woff2", "felles/skrift/baloo2-800.woff2",
  ...["fly", "mat", "heks", "halvgud", "edderkopp", "slaass", "spokelse", "flybaner", "monster"].map(n => `felles/forsider/${n}.webp`)];

self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(LAGER).then(c => c.addAll(SKALL))); });
self.addEventListener("activate", e => e.waitUntil((async () => {
  for (const n of await caches.keys()) if (n.startsWith("knuts-spill-") && n !== LAGER) await caches.delete(n);
  await self.clients.claim();
})()));

const lagre = async (req, svar) => { if (svar.ok && svar.status === 200) await (await caches.open(LAGER)).put(req, svar.clone()); return svar; };

self.addEventListener("fetch", e => {
  const { request: req } = e, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin || !url.href.startsWith(self.registration.scope)) return;
  const bilde = /\.(png|jpe?g|webp|woff2)$/.test(url.pathname);
  const nett = () => fetch(req, { cache: "no-cache" }).then(s => lagre(req, s));
  if (bilde) {
    e.respondWith(caches.match(req).then(gammel => {
      const ny = nett();
      if (gammel) { e.waitUntil(ny.catch(() => {})); return gammel; }
      return ny;
    }));
  } else {
    e.respondWith(nett().catch(async () => (await caches.match(req, { ignoreSearch: true })) || Response.error()));
  }
});
