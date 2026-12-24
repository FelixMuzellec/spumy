// SPUMY V3 — service worker de l'application BORD (OFF-01, 06 § 7). Écrit par scripts/build-bord-v3.mjs : __VERSION__ est l'empreinte des
// fichiers, __COQUILLE__ leur liste. L'application, les fiches, les marées et les icônes viennent de la copie de LEUR version, jamais d'un
// mélange ; les photos sont gardées quand elles ont été vues. Météo, trajets et fond de carte ne passent pas par ici : seule l'origine de
// l'application est servie. Les caches des autres applications de l'adresse (V2 comprise) ne sont jamais touchés.
const CACHE = "spumy-v3-99d7f6848fbc", PHOTOS = "spumy-v3-photos", PHOTOS_MAX = 60;
const COQUILLE = ["../assets/brand/v3/apple-touch-icon-180.png","../assets/brand/v3/favicon-32.png","../assets/brand/v3/icon-192.png","../assets/brand/v3/inshore-128.webp","../assets/brand/v3/inshore-256.webp","../assets/brand/v3/offshore-128.webp","../assets/brand/v3/offshore-256.webp","../assets/brand/v3/spumy-logo-960.webp","../assets/brand/v3/spumy-symbole-128.webp","../assets/brand/v3/spumy-symbole-256.webp","app.css","app.js","avant-coquille.js","avant.js","connaissances.json","ecrans/ajout-spot-7FROCZBW.js","ecrans/carte-7ZRCIMDP.js","ecrans/chunk-5Y7RLCSB.js","ecrans/chunk-6HVXDLED.js","ecrans/chunk-6LSFG6W4.js","ecrans/chunk-AWQED45J.js","ecrans/chunk-FZFIMPU4.js","ecrans/chunk-GGCSTL6Z.js","ecrans/chunk-HNJSG3G5.js","ecrans/chunk-IBOSN7QP.js","ecrans/chunk-ID7NQDLU.js","ecrans/chunk-IIYX7LTC.js","ecrans/chunk-KJZ44JD4.js","ecrans/chunk-LL5UNEOT.js","ecrans/chunk-PGKWW6EV.js","ecrans/chunk-PRWVI6C2.js","ecrans/chunk-RSJCXL7L.js","ecrans/chunk-XQM4PWZV.js","ecrans/chunk-Y3NWONNG.js","ecrans/chunk-ZK4DGWLN.js","ecrans/chunk-ZKRDDU33.js","ecrans/chunk-ZSNLWATL.js","ecrans/ecrans-5MUTZKMU.js","ecrans/feuille-3R4NULCD.js","ecrans/fiche-ecran-NT4UNWK7.js","ecrans/journal-SUONWNUE.js","ecrans/meteo-MF5D4MVR.js","ecrans/terrain-JGJ55LBP.js","fiches.json","fonts/montserrat-latin-wght-normal-VA4M73IZ.woff2","fonts/roboto-condensed-latin-wght-normal-FHNWD7EH.woff2","fonts/roboto-latin-wght-normal-3ZSHNGCF.woff2","index.html","manifest.webmanifest","ports.json","sources.json"];
const BASE = self.registration.scope, LISTE = new Set(COQUILLE.map((u) => new URL(u, BASE).href)), ACCUEIL = new URL("index.html", BASE).href, DOSSIER_PHOTOS = new URL("../assets/photos/", BASE).href;

self.addEventListener("install", (e) => {
  // Tout ou rien : une copie incomplète ne remplace jamais une copie complète. « reload » : jamais une version périmée du cache HTTP.
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(COQUILLE.map((u) => new Request(new URL(u, BASE), { cache: "reload" })))));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("spumy-v3-") && k !== CACHE && k !== PHOTOS).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("message", (e) => { if (e.data === "appliquer") self.skipWaiting(); });

const depuisCopie = async (cle, req) => (await (await caches.open(CACHE)).match(cle)) ?? fetch(req);
async function photo(req) {
  const c = await caches.open(PHOTOS), deja = await c.match(req); if (deja) return deja;
  try {
    const r = await fetch(req);
    if (r.ok) { await c.put(req, r.clone()); const l = await c.keys(); if (l.length > PHOTOS_MAX) await c.delete(l[0]); }
    return r;
  } catch (erreur) { // sans réseau : une autre taille déjà vue de la même photo, plutôt qu'un cadre vide
    const base = req.url.replace(/-\d+\.(?:webp|avif)$/, ""), autre = (await c.keys()).find((k) => k.url.replace(/-\d+\.(?:webp|avif)$/, "") === base);
    const r = autre && (await c.match(autre)); if (r) return r; throw erreur;
  }
}
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== self.location.origin) return;
  const adresse = u.origin + u.pathname;
  if (e.request.mode === "navigate" && (adresse === BASE || adresse === ACCUEIL)) e.respondWith(depuisCopie(ACCUEIL, e.request));
  else if (LISTE.has(adresse)) e.respondWith(depuisCopie(adresse, e.request));
  else if (adresse.startsWith(DOSSIER_PHOTOS)) e.respondWith(photo(e.request));
});
