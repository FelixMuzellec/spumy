// Phase 10 V3 — application BORD (bord-v3/, construite par scripts/build-bord-v3.mjs), éprouvée dans Chromium sans réseau
// extérieur : Open-Meteo et la Géoplateforme IGN sont simulés (page.route) ; toute autre requête vers un tiers fait
// échouer le test (PRV-03, T-POS-02). Tests : T-AFF-11 (éléments de base, spot n° 1 ou Top vide visibles sans défiler),
// T-AFF-07 (Top vide), T-AFF-04 et AC-UX-05/06 (termes interdits, un seul slogan), AC-UX-08 (Illustration), POS-02
// (refus de la géolocalisation : saisie ouverte, rien d'inventé), POS-03 (coordonnées collées, recherche IGN), fiche
// et « Pourquoi ? », ancre inconnue, aucun défilement horizontal (320 à 1 280 px), axe-core (deux thèmes).
// Usage : node scripts/build-bord-v3.mjs && node tests/bord-v3.mjs [--captures <dossier>]
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { termesInterdits } from "../src/app/presentation/index.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2", ".webp": "image/webp", ".png": "image/png", ".json": "application/json" };
const server = http.createServer((req, res) => {
  const p = path.join(root, decodeURIComponent(new URL(req.url, "http://x").pathname));
  if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": TYPES[path.extname(p)] || "application/octet-stream" }); fs.createReadStream(p).pipe(res);
}).listen(0);
const CAP = process.argv.includes("--captures") ? path.resolve(process.argv[process.argv.indexOf("--captures") + 1]) : null;
const ORIGINE = `http://127.0.0.1:${server.address().port}`;
const BASE = `${ORIGINE}/bord-v3/index.html`;

let pass = 0, fail = 0;
const t = (nom, ok, detail = "") => { if (ok) pass++; else { fail++; console.log(`✗ ${nom}${detail ? ` — ${detail}` : ""}`); } };

/** Réponses simulées : temps calme et complet ; IGN : isochrone large, itinéraire de 20 min, géocodage de Brest. */
const H0 = Math.floor(Date.now() / 3.6e6) * 3600 - 24 * 3600, heures = Array.from({ length: 96 }, (_, i) => H0 + i * 3600), plat = (v) => heures.map(() => v);
const prevision = (lat, lon) => ({ latitude: lat, longitude: lon, hourly: { time: heures,
  wind_speed_10m_meteofrance_seamless: plat(4), wind_gusts_10m_meteofrance_seamless: plat(6), wind_direction_10m_meteofrance_seamless: plat(315), cloud_cover_meteofrance_seamless: plat(30),
  wind_speed_10m_ecmwf_ifs025: plat(4), wind_gusts_10m_ecmwf_ifs025: plat(6), wind_direction_10m_ecmwf_ifs025: plat(320), cloud_cover_ecmwf_ifs025: plat(40) } });
const marine = (lat, lon) => ({ latitude: lat, longitude: lon, hourly: { time: heures, wave_height: plat(0.5), sea_surface_temperature: plat(11) } });
const multi = (u, f) => { const q = new URL(u).searchParams, la = q.get("latitude").split(",").map(Number), lo = q.get("longitude").split(",").map(Number); const r = la.map((x, i) => f(x, lo[i])); return r.length === 1 ? r[0] : r; };
const carre = (lat, lon, d) => ({ type: "Polygon", coordinates: [[[lon - d, lat - d], [lon + d, lat - d], [lon + d, lat + d], [lon - d, lat + d], [lon - d, lat - d]]] });

const browser = await chromium.launch();
/** @param {{ width: number, height: number }} vue @param {{ geo?: boolean, scheme?: "light" | "dark", hash?: string, csp?: boolean }} o */
async function ouvrir(vue, o = {}) {
  const ctx = await browser.newContext({ viewport: vue, colorScheme: o.scheme ?? "light", bypassCSP: o.csp === false,
    ...(o.geo ? { permissions: ["geolocation"], geolocation: { latitude: 48.3904, longitude: -4.4861, accuracy: 25 } } : {}) });
  const tiers = [], erreurs = [];
  await ctx.route("**/*", async (route) => {
    const u = route.request().url();
    if (u.startsWith(ORIGINE)) return route.continue();
    if (u.startsWith("https://api.open-meteo.com/")) return route.fulfill({ json: multi(u, prevision) });
    if (u.startsWith("https://marine-api.open-meteo.com/")) return route.fulfill({ json: multi(u, marine) });
    if (u.startsWith("https://data.geopf.fr/navigation/isochrone")) { const [lon, lat] = new URL(u).searchParams.get("point").split(",").map(Number); return route.fulfill({ json: { point: `${lon},${lat}`, geometry: carre(lat, lon, 0.5) } }); }
    if (u.startsWith("https://data.geopf.fr/navigation/itineraire")) return route.fulfill({ json: { duration: 20, distance: 15, timeUnit: "minute", distanceUnit: "kilometer" } });
    if (u.startsWith("https://data.geopf.fr/geocodage/")) return route.fulfill({ json: { features: [{ geometry: { coordinates: [-4.4861, 48.3904] }, properties: { label: "Brest" } }] } });
    tiers.push(u); return route.abort();
  });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => erreurs.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) erreurs.push(m.text()); });
  await page.goto(`${BASE}${o.hash ?? ""}`);
  return { ctx, page, tiers, erreurs };
}
const texte = (page) => page.evaluate(() => document.body.innerText);
const sansDefilementHorizontal = (page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);

// 1. Premier écran sans position : éléments de base demandés, rien d'inventé (T-AFF-11, POS-02).
{
  const { ctx, page, tiers, erreurs } = await ouvrir({ width: 390, height: 844 });
  await page.waitForSelector("h1");
  const tx = await texte(page);
  t("T-AFF-11 : sans position, la position est demandée et aucun spot n° 1 n'est montré", /Choisir une position/.test(tx) && !(await page.$("article.rc")));
  t("AC-UX-06 : un seul slogan, en tête de Home, balisé en anglais", (tx.match(/Read the sea\./g) || []).length === 1 && await page.$eval(".slogan6", (e) => e.getAttribute("lang")) === "en");
  t("T-NAV-02 : bascule Shore / Offshore présente ; Offshore mène au mode BATEAU actuel, intact", await page.$eval('a.modecard6[href="../index.html"]', (e) => /Offshore/.test(e.textContent)));
  t("aucune requête vers un tiers, aucune erreur", tiers.length === 0 && erreurs.length === 0, [...tiers, ...erreurs].join(" | "));
  await ctx.close();
}

// 2. Géolocalisation refusée : la saisie s'ouvre, aucune position ni région inventée (POS-02) ; coordonnées collées (POS-03).
{
  const { ctx, page, tiers } = await ouvrir({ width: 375, height: 812 });
  await page.click(".place6-f");
  await page.click("text=Me géolocaliser");
  await page.waitForSelector('[role="dialog"]');
  t("POS-02 : permission refusée : la feuille de saisie reste ouverte, aucune position inventée", await page.isVisible('[role="dialog"] input') && /Choisir une position/.test(await page.textContent(".place6-f")));
  await page.fill('[role="dialog"] input', "48.39, -4.49");
  await page.click('[role="dialog"] button[type="submit"]');
  await page.waitForSelector("article.rc, .zone-verify", { timeout: 15000 });
  t("POS-03 : coordonnées collées acceptées : puce « 48,390 ; -4,490 »", /48,390 ; -4,490/.test(await page.textContent(".place6-f")));
  t("PRV-03 : seules Open-Meteo et l'IGN sont appelées", tiers.length === 0, tiers.join(" | "));
  await ctx.close();
}

// 3. Position de l'appareil (Brest) : journée réelle, à 320 × 568 et 390 × 844 (T-AFF-11, T-AFF-07).
for (const [nom, vue] of [["320 × 568", { width: 320, height: 568 }], ["390 × 844", { width: 390, height: 844 }], ["bureau", { width: 1280, height: 800 }]]) {
  const { ctx, page, tiers, erreurs } = await ouvrir(vue, { geo: true });
  await page.click(".place6-f");
  await page.click("text=Me géolocaliser");
  await page.waitForSelector(".zone-verify", { timeout: 20000 });
  await page.waitForTimeout(300);
  const tx = await texte(page);
  const premier = await page.$("article.rc");
  if (premier) {
    const r = await page.$eval("article.rc .badge", (e) => { const b = e.getBoundingClientRect(); return b.bottom <= innerHeight; });
    t(`T-AFF-11 ${nom} : spot n° 1 et son libellé de sécurité visibles sans défiler`, r);
  } else {
    t(`T-AFF-07 ${nom} : Top vide : phrase « Aucun spot documenté aujourd'hui », zone « À vérifier » ouverte`, /Aucun spot documenté aujourd'hui/.test(tx) && await page.$eval(".zone-verify", (e) => e.open));
    const h1 = await page.$eval("h1", (e) => { const b = e.getBoundingClientRect(); return b.bottom <= innerHeight && !/\d{2}:\d{2}/.test(e.textContent); });
    t(`T-AFF-11 ${nom} : phrase de synthèse visible sans défiler, sans heure promise`, h1);
  }
  t(`AC-UX-05 ${nom} : aucun terme interdit à l'écran`, termesInterdits(tx).length === 0, termesInterdits(tx).join());
  t(`AC-UX-08 ${nom} : chaque photo marquée « Illustration »`, (await page.$$eval("img[src*='/photos/']", (l) => l.length)) <= (tx.match(/Illustration/g) || []).length);
  t(`${nom} : aucun défilement horizontal`, await sansDefilementHorizontal(page));
  t(`${nom} : vigilance « non lue » écrite, jamais « aucune vigilance »`, /Vigilance non lue/.test(tx) && !/aucune vigilance/i.test(tx));
  t(`${nom} : source et âge de la météo écrits`, /Météo : Open-Meteo \(AROME\), il y a \d+ min/.test(tx), tx.match(/Météo[^\n]*/)?.[0]);
  t(`${nom} : aucun tiers, aucune erreur`, tiers.length === 0 && erreurs.length === 0, [...tiers, ...erreurs].join(" | "));
  if (CAP) { fs.mkdirSync(CAP, { recursive: true }); await page.screenshot({ path: path.join(CAP, `home-${vue.width}.png`), fullPage: true }); }
  if (nom === "390 × 844") {
    // Fiche et « Pourquoi ? » depuis la liste « à vérifier ».
    const lien = await page.$(".zone-verify a.btn");
    const id = await lien.getAttribute("href");
    await lien.click();
    await page.waitForSelector("text=Pourquoi ?");
    const fx = await texte(page);
    t("fiche : sécurité, Favorabilité, Confiance « ne change pas le rang », fenêtre, route", /Favorabilité/.test(fx) && /ne change pas le rang/.test(fx) && /Fenêtre/.test(fx) && /Route/.test(fx), id);
    await page.click("text=Pourquoi ?");
    if (CAP) await page.screenshot({ path: path.join(CAP, "fiche-390.png"), fullPage: true });
    t("« Pourquoi ? » : créneau, sécurité, critères, calcul, non évalués", /Créneau retenu/.test(await texte(page)) && /Non évalués/.test(await texte(page)));
    t("AC-UX-05 fiche : aucun terme interdit", termesInterdits(await texte(page)).length === 0, termesInterdits(await texte(page)).join());
    await page.goto(`${BASE}#spot=inconnu-xyz`);
    await page.waitForSelector("text=Spot introuvable");
    t("ancre d'un spot inconnu : « Spot introuvable », jamais un autre spot", true);
  }
  await ctx.close();
}

// 4. Accessibilité (axe-core), deux thèmes, Home avec la journée réelle.
{
  const axe = fs.readFileSync(path.join(root, "node_modules/axe-core/axe.min.js"), "utf8");
  for (const scheme of /** @type {const} */ (["light", "dark"])) {
    const { ctx, page } = await ouvrir({ width: 390, height: 844 }, { geo: true, scheme, csp: false });
    await page.click(".place6-f");
    await page.click("text=Me géolocaliser");
    await page.waitForSelector(".zone-verify", { timeout: 20000 });
    await page.addScriptTag({ content: axe });
    const v = await page.evaluate(async () => (await window.axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"] })).violations.map((x) => ({ id: x.id, impact: x.impact, n: x.nodes.length,
      ex: x.nodes.slice(0, 5).map((n) => `${n.target.join(" ")} : ${(n.any[0]?.message || "").slice(0, 120)}`) })));
    const grave = v.filter((x) => x.impact === "serious" || x.impact === "critical");
    t(`axe ${scheme} : aucune violation grave (WCAG 2.2 AA)`, grave.length === 0, JSON.stringify(grave));
    await ctx.close();
  }
}

await browser.close();
server.close();
console.log(`[bord-v3] ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
