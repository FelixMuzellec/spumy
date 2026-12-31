// Captures écran par écran de la V3 BORD et du prototype validé, pour la comparaison de conformité de la phase 10
// (docs/phases/PHASE-10-CONFORMITE.md, point 4 ; registre data/specifications-v3/ecarts-ecrans-phase-10.json).
// Même environnement que tests/bord-v3.mjs : Open-Meteo et l'IGN simulés (temps calme), géolocalisation à Brest ; aucun
// tiers appelé. Écrit dans docs/rapports/v3/captures-phase-10/<prefixe>-<écran>-<largeur>.png (V3) et proto-<écran>-390.png.
// Usage : node scripts/build-bord-v3.mjs && node scripts/build-prototype-v3.mjs && node scripts/captures-v3.mjs [--prefixe avant]
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { MAINTENANT, figer } from "../tests/heure-v3.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(root, "docs/rapports/v3/captures-phase-10");
const PREFIXE = process.argv.includes("--prefixe") ? process.argv[process.argv.indexOf("--prefixe") + 1] : "v3";
// Thème du système simulé (Félix, 11 déc. 2026, 20 h 39 : « Tu ne m'as pas présenté de version claire et foncée ») :
// « --theme sombre » ou « --theme clair » ; par défaut, celui du navigateur sans préférence (clair).
const THEME = process.argv.includes("--theme") ? process.argv[process.argv.indexOf("--theme") + 1] : null;
const COULEURS = THEME === "sombre" ? "dark" : THEME === "clair" ? "light" : undefined;
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".json": "application/json", ".webmanifest": "application/manifest+json" };
const server = http.createServer((req, res) => {
  const p = path.join(root, decodeURIComponent(new URL(req.url, "http://x").pathname));
  if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": TYPES[path.extname(p)] || "application/octet-stream" }); fs.createReadStream(p).pipe(res);
}).listen(0);
const ORIGINE = `http://127.0.0.1:${server.address().port}`;
// Heure du passage fixée (CT-110) : la même journée à chaque capture, quelle que soit l'heure réelle (tests/heure-v3.mjs).
const H0 = Math.floor(MAINTENANT / 3.6e6) * 3600 - 24 * 3600, heures = Array.from({ length: 96 }, (_, i) => H0 + i * 3600), plat = (v) => heures.map(() => v);
const prevision = (lat, lon) => ({ latitude: lat, longitude: lon, hourly: { time: heures,
  wind_speed_10m_meteofrance_seamless: plat(4), wind_gusts_10m_meteofrance_seamless: plat(6), wind_direction_10m_meteofrance_seamless: plat(315), cloud_cover_meteofrance_seamless: plat(30),
  wind_speed_10m_ecmwf_ifs025: plat(4), wind_gusts_10m_ecmwf_ifs025: plat(6), wind_direction_10m_ecmwf_ifs025: plat(320), cloud_cover_ecmwf_ifs025: plat(40) } });
const marine = (lat, lon) => ({ latitude: lat, longitude: lon, hourly: { time: heures, wave_height: plat(0.5), sea_surface_temperature: plat(11) } });
const multi = (u, f) => { const q = new URL(u).searchParams, la = q.get("latitude").split(",").map(Number), lo = q.get("longitude").split(",").map(Number); const r = la.map((x, i) => f(x, lo[i])); return r.length === 1 ? r[0] : r; };
const carre = (lat, lon, d) => ({ type: "Polygon", coordinates: [[[lon - d, lat - d], [lon + d, lat - d], [lon + d, lat + d], [lon - d, lat + d], [lon - d, lat - d]]] });
const TUILE = fs.readFileSync(path.join(root, "tests/ref/tuile-test.png"));

const browser = await chromium.launch();
async function ouvrir(url, vue) {
  const ctx = await browser.newContext({ serviceWorkers: "block", viewport: vue, ...(COULEURS ? { colorScheme: COULEURS } : {}), permissions: ["geolocation"], geolocation: { latitude: 48.3904, longitude: -4.4861, accuracy: 25 } });
  await ctx.addInitScript(() => { /** @type {any} */ (window).__NO_LAUNCH__ = true; }); // écran de lancement (C-05) sauté, sauf essais qui le regardent
  await figer(ctx);
  await ctx.route("**/*", async (route) => {
    const u = route.request().url();
    if (u.startsWith(ORIGINE)) return route.continue();
    if (u.startsWith("https://api.open-meteo.com/")) return route.fulfill({ json: multi(u, prevision) });
    if (u.startsWith("https://marine-api.open-meteo.com/")) return route.fulfill({ json: multi(u, marine) });
    if (u.startsWith("https://data.geopf.fr/navigation/isochrone")) { const [lon, lat] = new URL(u).searchParams.get("point").split(",").map(Number); return route.fulfill({ json: { point: `${lon},${lat}`, geometry: carre(lat, lon, 0.5) } }); }
    if (u.startsWith("https://data.geopf.fr/navigation/itineraire")) return route.fulfill({ json: { duration: 20, distance: 15, timeUnit: "minute", distanceUnit: "kilometer" } });
    if (u.startsWith("https://data.geopf.fr/wmts")) return route.fulfill({ body: TUILE, contentType: "image/png" });
    if (u.startsWith("https://data.geopf.fr/geocodage/")) return route.fulfill({ json: { features: [{ geometry: { coordinates: [-4.4861, 48.3904] }, properties: { label: "Brest", city: "Brest" } }] } });
    return route.abort();
  });
  const page = await ctx.newPage();
  await page.goto(url);
  return { ctx, page };
}

fs.mkdirSync(OUT, { recursive: true });
const faites = [];
for (const vue of [{ width: 320, height: 568 }, { width: 390, height: 844 }, { width: 1280, height: 800 }]) {
  const { ctx, page } = await ouvrir(`${ORIGINE}/bord-v3/index.html`, vue);
  await page.click(".place6-f"); await page.click("text=Me géolocaliser");
  await page.waitForSelector("article.rc", { timeout: 20000 }); await page.waitForTimeout(400);
  // Pleine page : les photos différées (chargement paresseux) se chargent d'abord, défilées jusqu'à elles, puis la page revient en haut (contrôle n° 5, CT-103).
  const photos = async () => { await page.evaluate(async () => { for (const i of document.querySelectorAll("img")) { i.loading = "eager"; } const h = document.documentElement.scrollHeight; for (let y = 0; y < h; y += innerHeight / 2) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } scrollTo(0, 0); });
    await page.waitForFunction(() => [...document.querySelectorAll("img")].every((i) => i.complete), null, { timeout: 10000 }).catch(() => null); };
  const cap = async (nom, plein = false) => { const f = `${PREFIXE}-${nom}-${vue.width}.png`; if (plein) await photos(); await page.screenshot({ path: path.join(OUT, f), fullPage: plein }); faites.push(f); };
  await cap("home"); if (vue.width === 390) await cap("home-entiere", true);
  const lien = await page.$("article.rc .rc-name a"); const href = await lien.getAttribute("href");
  // Chaque écran de l'application, Grammage et l'ajout d'un spot compris (CT-90 ; même liste que tests/acces-v3.mjs).
  for (const ecran of ["carte", "meteo", "journal", "profil", "grammage", "ajouter"]) { await page.evaluate((h) => { location.hash = h; }, ecran); await page.waitForTimeout(900); await cap(ecran); if (vue.width === 390 && ecran !== "carte") await cap(`${ecran}-entiere`, true); }
  await page.evaluate((h) => { location.hash = h; }, href.replace(/^.*#/, "")); await page.waitForSelector("text=Pourquoi ?"); await page.waitForTimeout(400);
  await cap("fiche"); if (vue.width === 390) await cap("fiche-entiere", true);
  await ctx.close();
}
// Prototype validé (src/prototype-v3/), mêmes écrans à 390 px.
{
  const { ctx, page } = await ouvrir(`${ORIGINE}/prototype-v3/index.html`, { width: 390, height: 844 });
  await page.waitForTimeout(1500);
  for (const ecran of ["home", "carte", "meteo", "journal", "profil"]) { await page.evaluate((h) => { location.hash = h; }, ecran); await page.waitForTimeout(1000); const f = `proto-${ecran}-390.png`; await page.screenshot({ path: path.join(OUT, f) }); faites.push(f); }
  await ctx.close();
}
await browser.close(); server.close();
console.log(`[captures] ${faites.length} captures dans ${path.relative(root, OUT)}`);
