// SPUMY V3 — service worker de l'application BORD (OFF-01, 06 § 7). Écrit par scripts/build-bord-v3.mjs : __VERSION__ est l'empreinte des
// fichiers, __COQUILLE__ leur liste. L'application, les fiches, les marées et les icônes viennent de la copie de LEUR version, jamais d'un
// mélange ; les photos sont gardées quand elles ont été vues. Météo, trajets et fond de carte ne passent pas par ici : seule l'origine de
// l'application est servie. Les caches des autres applications de l'adresse (V2 comprise) ne sont jamais touchés.
const CACHE = "spumy-v3-6c921be7fa0d", PHOTOS = "spumy-v3-photos", PHOTOS_MAX = 60;
const COQUILLE = ["../assets/brand/v3/apple-touch-icon-180.png","../assets/brand/v3/favicon-32.png","../assets/brand/v3/icon-192.png","../assets/brand/v3/inshore-128.webp","../assets/brand/v3/inshore-256.webp","../assets/brand/v3/offshore-128.webp","../assets/brand/v3/offshore-256.webp","../assets/brand/v3/spumy-logo-960.webp","../assets/brand/v3/spumy-symbole-128.webp","../assets/brand/v3/spumy-symbole-256.webp","app.css","app.js","avant-coquille.js","avant.js","connaissances.json","ecrans/ajout-spot-CXA46Y4W.js","ecrans/carte-BQKXTC2V.js","ecrans/chunk-AJYSI7YG.js","ecrans/chunk-BBH2USR2.js","ecrans/chunk-CD2BEUCZ.js","ecrans/chunk-EY7PSDPH.js","ecrans/chunk-GBAYQNRU.js","ecrans/chunk-J5HBZ2UC.js","ecrans/chunk-LR7CTDMV.js","ecrans/chunk-MRIDSQ6X.js","ecrans/chunk-NGGEOJBU.js","ecrans/chunk-NVWEOLBN.js","ecrans/chunk-QGYU4VH5.js","ecrans/chunk-SJR6I3SQ.js","ecrans/chunk-SYYAI3YX.js","ecrans/chunk-TFHA7T4I.js","ecrans/chunk-U2OFIFLY.js","ecrans/chunk-WNZSAHFL.js","ecrans/chunk-WPBQEY74.js","ecrans/ecrans-TIYLRPNE.js","ecrans/feuille-PDBAWMTG.js","ecrans/fiche-ecran-EB5P2QKP.js","ecrans/journal-S7ZZRL5U.js","ecrans/meteo-CYG42IAS.js","ecrans/terrain-F3UDGFP3.js","fiches.json","fonts/montserrat-latin-wght-normal-VA4M73IZ.woff2","fonts/roboto-condensed-latin-wght-normal-FHNWD7EH.woff2","fonts/roboto-latin-wght-normal-3ZSHNGCF.woff2","index.html","manifest.webmanifest","ports.json","sources.json"];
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
