// @ts-nocheck — contexte de service worker (pas de page) ; essayé dans un vrai navigateur par tests/bord-v3.mjs.
/* global __COQUILLE__ */
// SPUMY V3 — service worker de l'application BORD (OFF-01, 06 § 7). Écrit par scripts/build-bord-v3.mjs : __VERSION__ est l'empreinte des
// fichiers, __COQUILLE__ leur liste. L'application, les fiches, les marées et les icônes viennent de la copie de LEUR version, jamais d'un
// mélange ; les photos sont gardées quand elles ont été vues. Météo, trajets et fond de carte ne passent pas par ici : seule l'origine de
// l'application est servie. Les caches des autres applications de l'adresse (V2 comprise) ne sont jamais touchés.
const CACHE = "spumy-v3-__VERSION__", PHOTOS = "spumy-v3-photos", PHOTOS_MAX = 60;
const COQUILLE = __COQUILLE__;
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
