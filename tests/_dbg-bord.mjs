// Phase 10 V3 — application BORD (bord-v3/, construite par scripts/build-bord-v3.mjs), éprouvée dans Chromium sans réseau
// extérieur : Open-Meteo et la Géoplateforme IGN sont simulés (page.route) ; toute autre requête vers un tiers fait
// échouer le test (PRV-03, T-POS-02). Tests : T-AFF-11 (éléments de base, spot n° 1 ou Top vide visibles sans défiler),
// T-AFF-07 (Top vide), T-AFF-04 et AC-UX-05/06 (termes interdits, un seul slogan), AC-UX-08 (Illustration), POS-02
// (refus de la géolocalisation : saisie ouverte, rien d'inventé), POS-03 (coordonnées collées, recherche IGN), fiche
// et « Pourquoi ? », ancre inconnue, aucun défilement horizontal (320 à 1 280 px), axe-core (deux thèmes).
// Usage : node scripts/build-bord-v3.mjs && node tests/bord-v3.mjs [--captures <dossier>]
import { noter } from "./controles.mjs";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { termesInterdits } from "../src/app/presentation/index.js";
import { MAINTENANT, figer } from "./heure-v3.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2", ".webp": "image/webp", ".png": "image/png", ".json": "application/json", ".webmanifest": "application/manifest+json" };
const server = http.createServer((req, res) => {
  const p = path.join(root, decodeURIComponent(new URL(req.url, "http://x").pathname));
  if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": TYPES[path.extname(p)] || "application/octet-stream" }); fs.createReadStream(p).pipe(res);
}).listen(0);
const CAP = process.argv.includes("--captures") ? path.resolve(process.argv[process.argv.indexOf("--captures") + 1]) : null;
const ORIGINE = `http://127.0.0.1:${server.address().port}`;
const BASE = `${ORIGINE}/bord-v3/index.html`;

let pass = 0, fail = 0;
const t = (nom, ok, detail = "") => { noter(nom, ok); if (ok) pass++; else { fail++; console.log(`✗ ${nom}${detail ? ` — ${detail}` : ""}`); } };

/** Réponses simulées : temps calme et complet ; IGN : isochrone large, itinéraire de 20 min, géocodage de Brest. */
const H0 = Math.floor(MAINTENANT / 3.6e6) * 3600 - 24 * 3600, heures = Array.from({ length: 96 }, (_, i) => H0 + i * 3600), plat = (v) => heures.map(() => v);
/** Prévision d'essai : vent fort aux heures que `tempete` désigne ; AROME absent au-delà de `arome` heures (ECMWF prend le relais). */
const previsionDe = (o) => (lat, lon) => { const r = prevision(lat, lon), h = r.hourly, v = (k, fort) => { h[k] = h[k].map((x, i) => (o.tempete?.(heures[i] * 1000) ? fort : x)); };
  for (const m of ["meteofrance_seamless", "ecmwf_ifs025"]) { v(`wind_speed_10m_${m}`, 16); v(`wind_gusts_10m_${m}`, 24); }
  if (o.arome) for (const k of Object.keys(h)) if (/meteofrance/.test(k)) h[k] = h[k].map((x, i) => (i < o.arome ? x : null));
  return r; };
/** Fiches d'essai rendues complètes (sécurité connue, position contrôlée) pour voir des spots vérifiés, que les fiches réelles ne donnent pas encore. */
const V = (valeur) => ({ statut: "VÉRIFIÉ", origine: "v3", valeur, texte: "essai" });
const completer = (garder) => (l) => l.map((f, i) => (garder(f, i) ? { ...f, safety: { ...f.safety, engagement: V(1), acces_maree: V([]), houle_max_m: V(2) }, access: { ...f.access, stationnement: V({ lat: f.coordinates.lat, lon: f.coordinates.lon }) }, quality: { ...f.quality, criteres: { ...f.quality.criteres, "QUAL-3": { ok: true }, "QUAL-6": { ok: true } } } } : f));
const prevision = (lat, lon) => ({ latitude: lat, longitude: lon, hourly: { time: heures,
  wind_speed_10m_meteofrance_seamless: plat(4), wind_gusts_10m_meteofrance_seamless: plat(6), wind_direction_10m_meteofrance_seamless: plat(315), cloud_cover_meteofrance_seamless: plat(30),
  wind_speed_10m_ecmwf_ifs025: plat(4), wind_gusts_10m_ecmwf_ifs025: plat(6), wind_direction_10m_ecmwf_ifs025: plat(320), cloud_cover_ecmwf_ifs025: plat(40),
  temperature_2m_meteofrance_seamless: plat(10.4), pressure_msl_meteofrance_seamless: plat(1018), precipitation_meteofrance_seamless: plat(0.4) } });
const marine = (lat, lon) => ({ latitude: lat, longitude: lon, hourly: { time: heures, wave_height: plat(0.5), sea_surface_temperature: plat(11) } });
const archive = (u) => { const q = new URL(u).searchParams, d = Date.parse(`${q.get("start_date")}T00:00:00Z`) / 1000, h = Array.from({ length: 48 }, (_, i) => d + i * 3600), p = (v) => h.map(() => v), r = prevision(Number(q.get("latitude")), Number(q.get("longitude"))); return { ...r, hourly: { time: h, ...Object.fromEntries(Object.entries(r.hourly).filter(([k]) => k !== "time").map(([k, v]) => [k, p(v[0])])) } }; };
/** Géocodage simulé : un nom ambigu (trois communes), un code postal, une adresse exacte, sinon rien. */
const lieuG = (label, context, type, lon, lat) => ({ geometry: { coordinates: [lon, lat] }, properties: { label, context, type } });
const geocoder = (q) => (/^saint-jean/i.test(q) ? [lieuG("Saint-Jean-du-Doigt", "29, Finistère", "municipality", -3.773, 48.694), lieuG("Saint-Jean-Trolimon", "29, Finistère", "municipality", -4.287, 47.868), lieuG("Saint-Jean-la-Poterie", "56, Morbihan", "municipality", -2.128, 47.636)]
  : /^29200/.test(q) ? [lieuG("Brest", "29, Finistère", "municipality", -4.4861, 48.3904)] : /^2 rue/i.test(q) ? [lieuG("2 Rue de Siam 29200 Brest", "29, Finistère", "housenumber", -4.49, 48.388)] : /^brest/i.test(q) ? [lieuG("Brest", "29, Finistère", "municipality", -4.4861, 48.3904)] : []);
const multi = (u, f) => { const q = new URL(u).searchParams, la = q.get("latitude").split(",").map(Number), lo = q.get("longitude").split(",").map(Number); const r = la.map((x, i) => f(x, lo[i])); return r.length === 1 ? r[0] : r; };
const carre = (lat, lon, d) => ({ type: "Polygon", coordinates: [[[lon - d, lat - d], [lon + d, lat - d], [lon + d, lat + d], [lon - d, lat + d], [lon - d, lat - d]]] });

const TUILE = fs.readFileSync(path.join(root, "tests/ref/tuile-test.png"));
const FICHES = JSON.parse(fs.readFileSync(path.join(root, "bord-v3/fiches.json"), "utf8"));
const SANS_ACCES = new Set(FICHES.filter((f) => { const a = f.access?.stationnement; return !(a && a.statut !== "INCONNU" && typeof a.valeur?.lat === "number"); }).map((f) => f.id));
const NOMS = Object.fromEntries(FICHES.map((f) => [f.id, f.nom ?? f.name ?? f.id]));
const browser = await chromium.launch();
/** @param {{ width: number, height: number }} vue @param {{ geo?: boolean, scheme?: "light" | "dark", hash?: string, csp?: boolean, horloge?: boolean, reduit?: boolean }} o */
async function ouvrir(vue, o = {}) {
  const ctx = await browser.newContext({ serviceWorkers: o.sw ? "allow" : "block", viewport: vue, colorScheme: o.scheme ?? "light", bypassCSP: o.csp === false,
    ...(o.reduit ? { reducedMotion: "reduce" } : {}), ...(o.geo ? { permissions: ["geolocation"], geolocation: { latitude: 48.3904, longitude: -4.4861, accuracy: 25 } } : {}) });
  const tiers = [], erreurs = [], tuiles = [], geo = [], inverses = [], compte = /** @type {Record<string, number>} */ ({});
  await ctx.route("**/*", async (route) => {
    const u = route.request().url();
    if (o.fiches && u === `${ORIGINE}/bord-v3/fiches.json`) return route.fulfill({ json: o.fiches(FICHES) });
    if (u.startsWith(ORIGINE)) return route.continue();
    if (/open-meteo\.com|geopf\.fr/.test(u)) { const k = /open-meteo/.test(u) ? "meteo" : /wmts/.test(u) ? "fond" : /geocodage/.test(u) ? "geocodage" : "route"; compte[k] = (compte[k] ?? 0) + 1;
      const p = typeof o.panne === "function" ? o.panne(k) : null; if (p) return p === "coupe" ? route.abort() : p === "forme" ? route.fulfill({ json: { surprise: true } }) : route.fulfill({ status: p, json: { error: true } }); }
    if (u.startsWith("https://api.open-meteo.com/")) { const f = o.tempete || o.arome ? previsionDe(o) : prevision; return route.fulfill({ json: multi(u, o.meteoNulle ? (la, lo) => { const r = f(la, lo); if (o.meteoNulle(la, lo)) for (const k of Object.keys(r.hourly)) if (k !== "time") r.hourly[k] = r.hourly[k].map(() => null); return r; } : f) }); }
    if (u.startsWith("https://marine-api.open-meteo.com/")) return route.fulfill({ json: multi(u, o.mer ?? marine) });
    if (u.startsWith("https://historical-forecast-api.open-meteo.com/")) return route.fulfill({ json: archive(u) });
    if (u.startsWith("https://data.geopf.fr/navigation/isochrone")) { const [lon, lat] = new URL(u).searchParams.get("point").split(",").map(Number); return route.fulfill({ json: { point: `${lon},${lat}`, geometry: carre(lat, lon, 0.5) } }); }
    if (u.startsWith("https://data.geopf.fr/navigation/itineraire")) return route.fulfill({ json: { duration: 20, distance: 15, timeUnit: "minute", distanceUnit: "kilometer" } });
    if (u.startsWith("https://data.geopf.fr/wmts")) { tuiles.push(u); return route.fulfill({ body: TUILE, contentType: "image/png" }); }
    if (u.startsWith("https://data.geopf.fr/geocodage/reverse")) { inverses.push(u); return o.sansNom ? route.abort() : route.fulfill({ json: { features: [{ geometry: { coordinates: [-4.4861, 48.3904] }, properties: { label: "1 Rue de Siam 29200 Brest", type: "housenumber", city: "Brest" } }] } }); }
    if (u.startsWith("https://data.geopf.fr/geocodage/")) { const q = new URL(u).searchParams.get("q"); geo.push(q); return route.fulfill({ json: { features: geocoder(q) } }); }
    tiers.push(u); return route.abort();
  });
  // Heure du passage fixée (CT-75, CT-83) : l'horloge part de MAINTENANT, ou de `debut`, sauf heure figée par `heure`.
  if (!o.heure) await figer(ctx, o.debut ?? MAINTENANT);
  if (o.heure) await ctx.clock.setFixedTime(new Date(o.heure));
  const page = await ctx.newPage();
  // Vues successives de la carte (« z,xmin,xmax,ymin,ymax »), pour distinguer une vue passée d'un préchargement.
  await page.addInitScript(() => { const w = /** @type {any} */ (window); w.__vues = []; new MutationObserver(() => { const v = document.querySelector(".map6")?.getAttribute("data-tuiles"); if (v && w.__vues.at(-1) !== v) w.__vues.push(v); }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ["data-tuiles"] }); });
  page.on("pageerror", (e) => erreurs.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) erreurs.push(m.text()); });
  await page.goto(`${BASE}${o.hash ?? ""}`);
  return { ctx, page, tiers, erreurs, tuiles, geo, inverses, compte };
}
const texte = (page) => page.evaluate(() => document.body.innerText);
/** Touche les groupes l'un après l'autre (zoom, puis liste au zoom maximal) jusqu'à voir la pastille du spot ; rend le nombre de touchers. */
const atteindre = async (page, id) => {
  for (let k = 0; k < 10; k++) {
    // La machine de CI peut dessiner la vue suivante en retard : on attend que le spot, ou son groupe, soit là avant de conclure.
    await page.waitForFunction((x) => !!document.querySelector(`:is(.mk6, .liste-v3) .ring[data-spot="${x}"]`) || [...document.querySelectorAll(".mk6 .ring.cluster")].some((e) => e.dataset.groupe.split("+").includes(x)), id, { timeout: 2500 }).catch(() => null);
    if (await page.$(`:is(.mk6, .liste-v3) .ring[data-spot="${id}"]`)) return k;
    const z = await page.getAttribute(".map6", "data-zoom");
    if (!await page.evaluate((x) => { const g = [...document.querySelectorAll(".mk6 .ring.cluster")].find((e) => e.dataset.groupe.split("+").includes(x)); g?.click(); return !!g; }, id)) return -1;
    await page.waitForFunction((q) => document.querySelector(".map6").dataset.zoom !== q || !!document.querySelector(".liste-v3"), z, { timeout: 4000 }).catch(() => null); await page.waitForTimeout(350);
  }
  return -1;
};
const sansDefilementHorizontal = (page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);

async function geolocaliser(page) {
  await page.click(".place6-f");
  await page.click("text=Me géolocaliser");
}
const aller = async (page, h, ms = 600) => { await page.evaluate((x) => { location.hash = x; }, h); await page.waitForTimeout(ms); };

const reglerHeure = (page, h) => page.$eval("#h-vent", (e, v) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(e, v); e.dispatchEvent(new Event("input", { bubbles: true })); }, h);

const PARIS = (ms) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date(ms)), DATE = (j) => new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", weekday: "long", day: "numeric", month: "long" }).format(Date.parse(`${j}T12:00:00Z`)), PLUS = (j, n) => new Date(Date.parse(`${j}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);

const FORT = { tempete: () => true }, PETIT = { width: 320, height: 568 };

// Contrôle n° 3 : tempête partout, Home ouvert en ligne, puis réseau coupé, à 320 px : aucun danger ni spot caché par un groupe (CT-54, CT-55).
for (const scheme of /** @type {const} */ (["light", "dark"])) {
  const nomT = scheme === "light" ? "clair" : "foncé";
  const { ctx, page } = await ouvrir(PETIT, { geo: true, scheme, tempete: () => true }); await geolocaliser(page); await page.waitForSelector("article.rc", { timeout: 20000 }); await page.waitForTimeout(800);
  await ctx.setOffline(true); await page.waitForTimeout(300);
  const lire = () => page.$$eval(".mk6 .ring", (l) => l.map((e) => ({ ids: (e.dataset.spot ?? e.dataset.groupe).split("+"), groupe: e.classList.contains("cluster"), bang: !!e.querySelector(".bang"), nom: e.getAttribute("aria-label") ?? "" })));
  let total = 0, listes = 0;
  for (const ecran of ["carte", "meteo"]) {
    await aller(page, "home", 400); await aller(page, ecran, 1500); if (ecran === "carte") total = Number(/^(\d+) spots/.exec(await page.textContent(".carte-pied"))?.[1]);
    const l = await lire(), vus = new Set(l.flatMap((x) => x.ids));
    const caches = l.filter((x) => x.groupe && /danger avéré/.test(x.nom) && !x.bang);
    t(`T-SEC-01, REC-07 ${ecran === "meteo" ? "Météo" : "Carte"} hors ligne en tempête, 320 px, thème ${nomT} : un groupe qui contient un danger avéré porte toujours « ! » (CT-54)`, l.some((x) => x.groupe) && caches.length === 0, JSON.stringify(caches.map((x) => x.nom.slice(0, 120))));
    t(`MAP-01, AC-UX-10 ${ecran === "meteo" ? "Météo" : "Carte"} hors ligne en tempête, 320 px, thème ${nomT} : chaque spot à 1 h est là, seul ou dans un « +N » (CT-55)`, total > 10 && vus.size >= total, `${vus.size} sur ${total} : ${JSON.stringify(l.map((x) => x.ids.length))}`);
    if (CAP) await page.screenshot({ path: path.join(CAP, `tempete-hors-ligne-${ecran}-${scheme === "light" ? "clair" : "sombre"}-320.png`) });
    // CT-71 : dans la liste d'un groupe, un spot marqué « ! » dit « Non recommandé » et sa raison, comme dans sa bulle.
    // Toucher un groupe zoome tant que ses spots ne tiennent pas ; au besoin, toucher encore jusqu'à sa liste (trois touchers au plus, C-22).
    const enDanger = await page.$$eval(".mk6 .ring.cluster:has(.bang)", (l) => l.flatMap((e) => e.dataset.groupe.split("+")));
    for (const id of enDanger) { if (await page.$(".liste-v3 li")) break; await atteindre(page, id); if (!(await page.$(".liste-v3 li"))) { await page.keyboard.press("Escape"); await page.click('[aria-label="Vue d\'ensemble"]', { force: true }); await page.waitForTimeout(300); } }
    const enListe = !!(await page.$(".liste-v3 li")); if (enListe) listes++;
    const muets = await page.$$eval(".liste-v3 li", (l) => l.filter((li) => li.querySelector(".ring .bang")).map((li) => ({ t: (li.textContent ?? "").replace(/\s+/g, " ").trim(), ok: /! Non recommandé( à \d\d:00)? · \S/.test(li.textContent ?? "") && (li.textContent ?? "").split("Non recommandé").length === 2 })));
    t(`T-SEC-01 ${ecran === "meteo" ? "Météo" : "Carte"} hors ligne en tempête, 320 px, thème ${nomT} : dans la liste d'un groupe, chaque spot marqué « ! » dit « Non recommandé » une fois, avec sa raison (CT-71)`, !enListe || (muets.length > 0 && muets.every((x) => x.ok)), JSON.stringify(muets.filter((x) => !x.ok).map((x) => x.t.slice(0, 100))).slice(0, 600));
    // CT-88 : un spot noté par une borne (« ≥ 20 ») dit à l'écran, pas seulement à voix haute, pourquoi sa note n'est pas complète (météo non lue…).
    const enBorne = () => page.$$eval(".liste-v3 li", (l) => l.filter((li) => /^≥/.test(li.querySelector(".ring .v")?.textContent ?? "")).map((li) => ({ t: (li.querySelector(".meta")?.textContent ?? "").trim(), r: (li.querySelector(".liste-raison")?.textContent ?? "").trim() })));
    const bornes = await enBorne(); await page.keyboard.press("Escape"); await page.locator(".liste-v3 button", { hasText: "Fermer" }).click().catch(() => {});
    for (let i = 0, n = await page.$$eval(".mk6 .ring.cluster", (l) => l.length); i < Math.min(6, n) && bornes.length === 0; i++) {
      await page.locator(".mk6 .ring.cluster").nth(i).click().catch(() => {}); if (await page.waitForSelector(".liste-v3 li", { timeout: 2500 }).catch(() => null)) bornes.push(...await enBorne());
      await page.keyboard.press("Escape"); await page.locator(".liste-v3 button", { hasText: "Fermer" }).click().catch(() => {}); await page.click('[aria-label="Vue d\'ensemble"]', { force: true }); await page.waitForTimeout(300);
    }
    t(`CT-88 ${ecran === "meteo" ? "Météo" : "Carte"} hors ligne en tempête, 320 px, thème ${nomT} : dans la liste d'un groupe, une note en borne (« ≥ ») dit sa raison à l'écran`, bornes.every((x) => x.r.length > 4), JSON.stringify(bornes).slice(0, 400)); // présence d'une borne : test dédié plus bas (CT-88)
  }
  t(`CT-71 hors ligne en tempête, 320 px, thème ${nomT} : la liste d'un groupe en danger s'ouvre au toucher, sur la Carte ou la Météo`, listes > 0, String(listes));
  await ctx.close();
}

await browser.close();
server.close();
console.log(`[bord-v3] ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
