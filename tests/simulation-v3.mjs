// Phase 10 V3 — simulation commune des suites d'écran tests/acces-v3.mjs et tests/perf-v3.mjs : serveur local compressé (comme
// GitHub Pages), Open-Meteo et Géoplateforme IGN simulés (mêmes réponses que tests/bord-v3.mjs), aucun tiers appelé.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";
import { MAINTENANT, decalerDate, figer } from "./heure-v3.mjs";

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2", ".webp": "image/webp", ".avif": "image/avif", ".png": "image/png", ".json": "application/json", ".webmanifest": "application/manifest+json" };
const COMPRESSE = new Set([".html", ".js", ".css", ".json", ".webmanifest"]), memo = new Map();
/** `cache` : en-tête de cache servi ; « no-store » par défaut. Les mesures de vitesse prennent celui de GitHub Pages (max-age=600). */
export function servir(cache = "no-store") {
  const s = http.createServer((req, res) => {
    const p = path.join(root, decodeURIComponent(new URL(req.url, "http://x").pathname)), ext = path.extname(p);
    if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
    if (!memo.has(p)) memo.set(p, COMPRESSE.has(ext) ? zlib.gzipSync(fs.readFileSync(p), { level: 9 }) : fs.readFileSync(p));
    res.writeHead(200, { "content-type": TYPES[ext] || "application/octet-stream", "cache-control": cache, ...(COMPRESSE.has(ext) ? { "content-encoding": "gzip" } : {}) });
    return res.end(memo.get(p));
  }).listen(0);
  return { s, origine: `http://127.0.0.1:${s.address().port}` };
}
/** Heures simulées : 24 h avant l'instant donné, puis 72 h après. @param {number} ms */
const heuresDe = (ms) => { const H0 = Math.floor(ms / 3.6e6) * 3600 - 24 * 3600; return Array.from({ length: 96 }, (_, i) => H0 + i * 3600); };
const prevision = (heures) => (lat, lon) => ({ latitude: lat, longitude: lon, hourly: { time: heures, ...Object.fromEntries(["meteofrance_seamless", "ecmwf_ifs025"].flatMap((m) => [["wind_speed_10m", 4], ["wind_gusts_10m", 6], ["wind_direction_10m", 315], ["cloud_cover", 30], ["temperature_2m", 10.4], ["pressure_msl", 1018], ["precipitation", 0], ["visibility", 20000], ["weather_code", 2], ["cape", 0]].map(([k, v]) => [`${k}_${m}`, heures.map(() => v)]))) } });
// Champs par modèle (Météo-France vagues, ECMWF WAM) lus par le mode BATEAU (src/bateau/v3), comme dans tests/bateau-ecran-v3.mjs.
const marine = (heures) => (lat, lon) => ({ latitude: lat, longitude: lon, hourly: { time: heures, wave_height: heures.map(() => 0.5), sea_surface_temperature: heures.map(() => 11),
  ...Object.fromEntries(["meteofrance_wave", "ecmwf_wam025"].flatMap((m) => [["wave_height", 0.3], ["wave_period", 7], ["wave_peak_period", 9], ["wave_direction", 280], ["sea_surface_temperature", 15]].map(([k, v]) => [`${k}_${m}`, heures.map(() => v)]))) } });
const multi = (u, f) => { const q = new URL(u).searchParams, la = q.get("latitude").split(",").map(Number), lo = q.get("longitude").split(",").map(Number), r = la.map((x, i) => f(x, lo[i])); return r.length === 1 ? r[0] : r; };
const carre = (lat, lon, d) => ({ type: "Polygon", coordinates: [[[lon - d, lat - d], [lon + d, lat - d], [lon + d, lat + d], [lon - d, lat + d], [lon - d, lat - d]]] });
/** Marques et sortie d'essai du mode BATEAU (fictives), les mêmes que tests/bateau-ecran-v3.mjs. */
export const BATEAU_ESSAI = { spots: [{ id: "b-essai01", name: "Marque d'essai proche", lat: 48.34, lon: -4.52, type: "roche", depth: 18, updatedAt: 1 },
  { id: "b-essai02", name: "Marque d'essai au large", lat: 48.1, lon: -4.95, type: "epave", depth: 60, updatedAt: 2 }],
  trips: [{ id: "t-essai01", spotId: "b-essai01", date: "2026-07-01", start: "07:00", end: "10:00", catches: [{ sp: "vieille", n: 2 }], updatedAt: 3 }] };
export const TUILE = fs.readFileSync(path.join(root, "tests/ref/tuile-test.png"));
/** Contexte simulé ; `panne` : services coupés (expressions des adresses) ; `sansPermission`, `position` : géolocalisation ; `retardMs` retarde la météo (écrans de chargement) ; `horloge: "date"` : heure fixée par `Date` seul (mesures de vitesse, CT-110). `vu(url)` reçoit chaque demande vers un tiers connu. */
export async function contexte(browser, origine, o = {}) {
  const ctx = await browser.newContext({ serviceWorkers: "block", viewport: o.vue ?? { width: 390, height: 844 }, deviceScaleFactor: o.dpr ?? 1, colorScheme: o.scheme ?? "light", bypassCSP: o.csp === false, ...(o.reduit ? { reducedMotion: "reduce" } : {}), ...(o.sansPermission ? {} : { permissions: ["geolocation"] }), geolocation: o.position ?? { latitude: 48.3904, longitude: -4.4861, accuracy: 25 } });
  // Heure du passage fixée (CT-75, CT-83). `horloge: "date"` (mesures de vitesse, CT-110) : même instant fixé, mais par `Date` seul, sans
  // l'horloge simulée de Playwright, qui efface les mesures d'affichage du navigateur. Les réponses simulées partent du même instant.
  const tiers = [], erreurs = [], demandes = [], heures = heuresDe(MAINTENANT);
  await ctx.route((u) => u.origin !== origine, async (route) => {
    const u = route.request().url(); demandes.push(u);
    if (/open-meteo\.com/.test(u) && o.retardMs) await new Promise((r) => setTimeout(r, o.retardMs));
    if (o.panne?.some((/** @type {RegExp} */ r) => r.test(u))) return route.abort("failed"); // service en panne (CR-04)
    if (u.startsWith("https://api.open-meteo.com/")) return route.fulfill({ json: multi(u, prevision(heures)) });
    if (u.startsWith("https://marine-api.open-meteo.com/")) return route.fulfill({ json: multi(u, marine(heures)) });
    if (u.startsWith("https://data.geopf.fr/navigation/isochrone")) { const [lon, lat] = new URL(u).searchParams.get("point").split(",").map(Number); return route.fulfill({ json: { point: `${lon},${lat}`, geometry: carre(lat, lon, 0.5) } }); }
    if (u.startsWith("https://data.geopf.fr/navigation/itineraire")) return route.fulfill({ json: { duration: 20, distance: 15, timeUnit: "minute", distanceUnit: "kilometer" } });
    if (u.startsWith("https://data.geopf.fr/wmts")) return route.fulfill({ body: TUILE, contentType: "image/png" });
    if (u.startsWith("https://data.geopf.fr/geocodage/reverse")) return route.fulfill({ json: { features: [{ geometry: { coordinates: [-4.4861, 48.3904] }, properties: { label: "1 Rue de Siam 29200 Brest", type: "housenumber", city: "Brest" } }] } });
    if (u.startsWith("https://data.geopf.fr/geocodage/")) return route.fulfill({ json: { features: [{ geometry: { coordinates: [-4.4861, 48.3904] }, properties: { label: "Brest", type: "municipality" } }] } });
    tiers.push(u); return route.abort();
  });
  // `bateau` : spots bateau et sorties de la V2 posés comme la V2 les garde (marques fictives, aucune marque réelle), pour les écrans BATEAU.
  if (o.bateau) await ctx.addInitScript((b) => { if (localStorage.getItem("bar:offshore:spots")) return; localStorage.setItem("bar:offshore:spots", JSON.stringify(b.spots)); localStorage.setItem("bar:offshore:trips", JSON.stringify(b.trips)); }, BATEAU_ESSAI);
  if (!o.lancement) await ctx.addInitScript(() => { /** @type {any} */ (window).__NO_LAUNCH__ = true; }); // écran de lancement (C-05) sauté, sauf essais qui le regardent
  if (o.horloge === "date") await decalerDate(ctx); else await figer(ctx);
  const page = await ctx.newPage(); if (o.grand) await (await ctx.newCDPSession(page)).send("Page.setFontSizes", { fontSizes: { standard: 32, fixed: 26 } }); // texte doublé par le réglage du navigateur
  page.on("pageerror", (e) => erreurs.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) erreurs.push(m.text()); });
  return { ctx, page, tiers, erreurs, demandes };
}
/** Position du téléphone autorisée : lue à l'ouverture (AC-P14-01) ; sinon (refusée, lente), demandée par « Me géolocaliser ». Évite une seconde
 * lecture pendant que la première se calcule. */
export async function positionner(page) {
  const lu = await page.waitForFunction(() => /Brest|Ma position/.test(document.querySelector(".place6-f, .hbar6-place")?.textContent ?? ""), null, { timeout: 8000 }).then(() => true, () => false);
  if (!lu) await geolocaliser(page);
}
export async function geolocaliser(page) { await page.click(".place6-f, .hbar6-place >> visible=true"); await page.click("text=Me géolocaliser"); }
