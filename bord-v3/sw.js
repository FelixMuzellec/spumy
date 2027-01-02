// SPUMY V3 — service worker de l'application BORD (OFF-01, 06 § 7). Écrit par scripts/build-bord-v3.mjs : __VERSION__ est l'empreinte des
// fichiers, __COQUILLE__ leur liste. L'application, les fiches, les marées et les icônes viennent de la copie de LEUR version, jamais d'un
// mélange ; les photos sont gardées quand elles ont été vues. Météo, trajets et fond de carte ne passent pas par ici : seule l'origine de
// l'application est servie. Les caches des autres applications de l'adresse (V2 comprise) ne sont jamais touchés.
const CACHE = "spumy-v3-0c892e5c16eb", PHOTOS = "spumy-v3-photos", PHOTOS_MAX = 60;
const COQUILLE = ["../assets/brand/v3/apple-touch-icon-180.png","../assets/brand/v3/favicon-32.png","../assets/brand/v3/icon-192.png","../assets/brand/v3/inshore-128.webp","../assets/brand/v3/inshore-256.webp","../assets/brand/v3/offshore-128.webp","../assets/brand/v3/offshore-256.webp","../assets/brand/v3/spumy-logo-960.webp","../assets/brand/v3/spumy-symbole-128.webp","../assets/brand/v3/spumy-symbole-256.webp","app.css","app.js","avant-coquille.js","avant.js","connaissances.json","ecrans/ajout-spot-BTLEK5U4.js","ecrans/bateau-GUYJZD5C.js","ecrans/carte-ZVJSCOVX.js","ecrans/carte-bateau-NBOLIVRU.js","ecrans/chunk-2X462AUX.js","ecrans/chunk-4L52R7W4.js","ecrans/chunk-5INJIWDF.js","ecrans/chunk-5Q6OM2E4.js","ecrans/chunk-64NDWDRQ.js","ecrans/chunk-6GDM7RDU.js","ecrans/chunk-6Q2U7SWE.js","ecrans/chunk-73NIHQZE.js","ecrans/chunk-B4TX6LGM.js","ecrans/chunk-C2YKRL4P.js","ecrans/chunk-CSGMQANJ.js","ecrans/chunk-D3YUAVAD.js","ecrans/chunk-DTKFQTJ2.js","ecrans/chunk-F5NEMQLA.js","ecrans/chunk-FVMASXWE.js","ecrans/chunk-I7F3YSIW.js","ecrans/chunk-IV3IFU2O.js","ecrans/chunk-J4CTIFWZ.js","ecrans/chunk-JKBBC5VO.js","ecrans/chunk-KKKI53L3.js","ecrans/chunk-KNQYEBSJ.js","ecrans/chunk-LKLYLHMT.js","ecrans/chunk-M7DEPG4R.js","ecrans/chunk-PGGF3WRB.js","ecrans/chunk-QBGOBNET.js","ecrans/chunk-QCO4UOMU.js","ecrans/chunk-RR24FRCR.js","ecrans/chunk-RV33MOYT.js","ecrans/chunk-RXDIFTIM.js","ecrans/chunk-SHQISOKS.js","ecrans/chunk-TPCZ2NGT.js","ecrans/chunk-TZZHGDMN.js","ecrans/chunk-X2OJVYER.js","ecrans/chunk-XRCICWH6.js","ecrans/ecrans-3D2JQS5O.js","ecrans/feuille-6DCINKUR.js","ecrans/fiche-ecran-RBPA7YSN.js","ecrans/journal-2JH3H7TE.js","ecrans/meteo-QP7QEXML.js","ecrans/meteo-bateau-2C2ESKUW.js","ecrans/moteur-X5DKYSMF.js","ecrans/terrain-WB3XMNZN.js","fiches-moteur.json","fiches.json","fonts/montserrat-latin-wght-normal-VA4M73IZ.woff2","fonts/roboto-condensed-latin-wght-normal-FHNWD7EH.woff2","fonts/roboto-latin-wght-normal-3ZSHNGCF.woff2","index.html","manifest.webmanifest","ports.json","sources.json"];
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
