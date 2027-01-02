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
import { MAINTENANT, figer, parisVersMs } from "./heure-v3.mjs";
import { ficheMoteur } from "../src/app/v3/fiche-moteur.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2", ".webp": "image/webp", ".png": "image/png", ".json": "application/json", ".webmanifest": "application/manifest+json" };
let SW_SUITE = "";
const server = http.createServer((req, res) => {
  const p = path.join(root, decodeURIComponent(new URL(req.url, "http://x").pathname));
  if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  // Nouvelle version simulée : le service worker servi change d'un octet (essai de la mise à jour, Félix, 26 déc. 2026).
  if (SW_SUITE && p.endsWith(`${path.sep}bord-v3${path.sep}sw.js`)) { res.writeHead(200, { "content-type": "text/javascript" }); return res.end(fs.readFileSync(p, "utf8") + SW_SUITE); }
  res.writeHead(200, { "content-type": TYPES[path.extname(p)] || "application/octet-stream" }); fs.createReadStream(p).pipe(res);
}).listen(0);
const CAP = process.argv.includes("--captures") ? path.resolve(process.argv[process.argv.indexOf("--captures") + 1]) : null;
const ORIGINE = `http://127.0.0.1:${server.address().port}`;
const BASE = `${ORIGINE}/bord-v3/index.html`;

let pass = 0, fail = 0;
const t = (nom, ok, detail = "") => { noter(nom, ok); if (ok) pass++; else { fail++; console.log(`✗ ${nom}${detail ? ` — ${detail}` : ""}`); } };

/** Réponses simulées : temps calme et complet ; IGN : isochrone large, itinéraire de 20 min, géocodage de Brest. */
// Début comme Open-Meteo (`past_days=1`) : minuit UTC de la veille, quelle que soit l'heure du passage ; fin inchangée (72 h après l'heure du passage).
// Avant : 24 h seulement avant l'heure du passage ; le soir (CI « aujourdhui », 21 h 40), la fenêtre de la fiche tombait dans les 3 premières
// heures de la série et la tendance de la pression (écart sur 3 h) manquait : SPOT-09 rouge selon l'heure (CI du 2 janv. 2027, d7bf5c3).
const H0 = Math.floor(MAINTENANT / 864e5) * 86400 - 86400, FIN = Math.floor(MAINTENANT / 3.6e6) * 3600 + 72 * 3600;
const heures = Array.from({ length: (FIN - H0) / 3600 }, (_, i) => H0 + i * 3600), plat = (v) => heures.map(() => v);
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
/** @param {{ width: number, height: number }} vue @param {{ retardApp?: number, lancement?: boolean, geo?: boolean, geoOuverture?: boolean, scheme?: "light" | "dark", hash?: string, csp?: boolean, horloge?: boolean, reduit?: boolean }} o */
async function ouvrir(vue, o = {}) {
  const ctx = await browser.newContext({ serviceWorkers: o.sw ? "allow" : "block", viewport: vue, colorScheme: o.scheme ?? "light", bypassCSP: o.csp === false,
    ...(o.reduit ? { reducedMotion: "reduce" } : {}), ...(o.geo || o.geoOuverture ? { geolocation: { latitude: 48.3904, longitude: -4.4861, accuracy: 25 } } : {}), ...(o.geoOuverture ? { permissions: ["geolocation"] } : {}) });
  if (!o.lancement) await ctx.addInitScript(() => { /** @type {any} */ (window).__NO_LAUNCH__ = true; }); // écran de lancement (C-05) sauté, sauf essais qui le regardent
  const tiers = [], erreurs = [], tuiles = [], geo = [], inverses = [], compte = /** @type {Record<string, number>} */ ({});
  await ctx.route("**/*", async (route) => {
    const u = route.request().url();
    if (o.fiches && u === `${ORIGINE}/bord-v3/fiches.json`) return route.fulfill({ json: o.fiches(FICHES) });
    // Fiches d'essai : la liste allégée de Home et les fiches seules en sont tirées de la même façon que par la construction (P11-PERF-POS).
    if (o.fiches && u === `${ORIGINE}/bord-v3/fiches-moteur.json`) return route.fulfill({ json: o.fiches(FICHES).map(ficheMoteur) });
    if (o.fiches && u.startsWith(`${ORIGINE}/bord-v3/fiches/`)) { const id = decodeURIComponent(u.split("/").pop().replace(/\.json$/, "")), f = o.fiches(FICHES).find((x) => x.id === id); return f ? route.fulfill({ json: f }) : route.continue(); }
    if (o.retardApp && u === `${ORIGINE}/bord-v3/app.js`) await new Promise((f) => setTimeout(f, o.retardApp)); // réseau lent : l'application arrive tard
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
  const page = await ctx.newPage(); if (o.grand) await (await ctx.newCDPSession(page)).send("Page.setFontSizes", { fontSizes: { standard: 32, fixed: 26 } }); // texte doublé par le réglage du navigateur
  // Vues successives de la carte (« z,xmin,xmax,ymin,ymax »), pour distinguer une vue passée d'un préchargement.
  await page.addInitScript(() => { const w = /** @type {any} */ (window); w.__vues = []; new MutationObserver(() => { const v = document.querySelector(".map6")?.getAttribute("data-tuiles"); if (v && w.__vues.at(-1) !== v) w.__vues.push(v); }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ["data-tuiles"] }); });
  page.on("pageerror", (e) => erreurs.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) erreurs.push(m.text()); });
  await page.goto(`${BASE}${o.hash ?? ""}`, o.retardApp ? { waitUntil: "commit" } : undefined); // application retardée : on regarde pendant qu'elle arrive
  // `geo` : position du téléphone autorisée après l'ouverture (la demande de l'ouverture est refusée, AC-P14-01), donc obtenue par « Me géolocaliser » ;
  // `geoOuverture` : autorisée d'avance, donc lue dès l'ouverture.
  if (o.geo) { await page.waitForFunction(() => localStorage.getItem("spumy:v3:position-demandee") === "1", null, { timeout: 5000 }).catch(() => null); await ctx.grantPermissions(["geolocation"]); }
  return { ctx, page, tiers, erreurs, tuiles, geo, inverses, compte };
}
const texte = (page) => page.evaluate(() => document.body.innerText);
/**
 * Sonde d'un écran resté « en calcul » (AC-P13-04, instable en CI les 1er janv. 2027 à d915a3b et 597dd28, jamais reproduit sur la machine de
 * travail, même processeur ralenti six fois) : dit si les minuteurs de la page tournent encore (horloge simulée arrêtée, ou application en boucle),
 * combien de changements l'écran subit en 1,5 s réelle, l'heure de la page et les dernières ressources lues. Appelée seulement après un échec (jamais
 * avant un contrôle vert) ; ses 1,5 s d'attente peuvent laisser finir un chargement avant le contrôle suivant (revue R1) ; une page plantée rend l'erreur, la suite continue.
 */
const sonde = async (page) => {
  const d0 = await page.evaluate(() => { const w = /** @type {any} */ (window); w.__sonde = { minuteur: false, changements: 0 }; setTimeout(() => { w.__sonde.minuteur = true; }, 10);
    w.__sondeObs?.disconnect(); w.__sondeObs = new MutationObserver((l) => { w.__sonde.changements += l.length; }); w.__sondeObs.observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true }); return Date.now(); });
  await page.waitForTimeout(1500);
  return page.evaluate((d) => { const w = /** @type {any} */ (window); w.__sondeObs.disconnect(); const r = performance.getEntriesByType("resource");
    return { ...w.__sonde, heurePage: new Date(Date.now()).toISOString(), avanceMs: Date.now() - d, enLigne: navigator.onLine, occupes: [...document.querySelectorAll("[aria-busy=true]")].map((e) => e.className).slice(0, 4),
      cartes: document.querySelectorAll("article.rc").length, attente: document.documentElement.getAttribute("data-attente"), miseAJour: !!document.querySelector("[data-pret]")?.hasAttribute("data-mise-a-jour"), ressources: r.length, dernieres: r.slice(-3).map((x) => x.name.replace(/^.*\//, "").slice(0, 40)) }; }, d0);
};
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

// 1. Premier écran sans position : éléments de base demandés, rien d'inventé (T-AFF-11, POS-02).
{
  const { ctx, page, tiers, erreurs } = await ouvrir({ width: 390, height: 844 });
  await page.waitForSelector("h1");
  const tx = await texte(page);
  t("T-AFF-11 : sans position, la position est demandée et aucun spot n° 1 n'est montré", /Choisir une position/.test(tx) && !(await page.$("article.rc")));
  t("AC-UX-06 : un seul slogan, en tête de Home, balisé en anglais", (tx.match(/Read the sea\./g) || []).length === 1 && await page.$eval(".slogan6", (e) => e.getAttribute("lang")) === "en");
  t("T-NAV-02 : bascule Shore / Offshore présente ; Offshore mène au mode BATEAU V3 (verdict publié, P12-N01)", await page.$eval('a.modecard6[href="#bateau"]', (e) => /Offshore/.test(e.textContent) && /En bateau · Toutes espèces/.test(e.textContent))); // libellé du prototype validé (MODES, src/prototype-v3/home.jsx)
  t("P12-L01 : Home BORD : Shore choisi avec le logo INSHORE, Offshore avec le logo OFFSHORE ; marque BRAND en tête (matrice des usages, BRAND-MANIFEST § 6)", JSON.stringify(await page.$$eval(".modes6 a.modecard6", (l) => l.map((a) => [a.querySelector("b")?.textContent, a.getAttribute("aria-current"), a.querySelector("img")?.getAttribute("src")?.replace(/^.*\//, "")])))
    === JSON.stringify([["Shore", "page", "inshore-256.webp"], ["Offshore", null, "offshore-256.webp"]]) && !!(await page.$('.hbrand6 img[src$="spumy-symbole-256.webp"]')));
  // Revue R4 : tailles rendues (pas seulement les attributs) : logos de mode des cartes à 36 px au moins (maquettes de Félix, V3-028 ; matrice mise à jour),
  // médaillon BRAND à 40 px au moins (BRAND-MANIFEST § 6) ; chaque fichier au moins deux fois plus grand que son rendu.
  const rendus = await page.evaluate(() => [...document.querySelectorAll(".modes6 .modecard6 img, .hbrand6 img")].map((i) => ({ f: (i.currentSrc || i.src).replace(/^.*\//, ""), l: Math.round(i.getBoundingClientRect().width), n: Math.max(i.srcset ? 0 : i.naturalWidth, ...(i.srcset.match(/ (\d+)w/g) ?? []).map((x) => Number(x.trim().slice(0, -1)))) }))); // n : plus grand fichier proposé (srcset), sinon largeur du fichier
  t("P12-L01 (revue R4) : logos rendus : modes à 36 px au moins, BRAND à 40 px au moins, fichiers au moins deux fois plus grands", rendus.length === 3 && rendus.every((r) => r.l >= (/^spumy/.test(r.f) ? 40 : 36) && r.n >= 2 * r.l), JSON.stringify(rendus));
  t("aucune requête vers un tiers, aucune erreur", tiers.length === 0 && erreurs.length === 0, [...tiers, ...erreurs].join(" | "));
  await ctx.close();
}

// 1 ter. Ouverture de l'application (Félix, 26 déc. 2026 : « rien ne marche : se géolocaliser automatiquement, l'affichage des cartes sans
// géolocalisation, le logo quand on ouvre pour la première fois l'application ») : écran de lancement du prototype (C-05), position du
// téléphone demandée à l'ouverture une seule fois (AC-P14-01), cartes montrées sans position (AC-P14-02 : aucune position devinée). Deux thèmes.
for (const scheme of /** @type {const} */ (["light", "dark"])) {
  const th = scheme === "light" ? "clair" : "sombre";
  {
    const { ctx, page } = await ouvrir({ width: 390, height: 844 }, { scheme, lancement: true });
    await page.waitForSelector("#lancement", { state: "attached", timeout: 5000 }).catch(() => null);
    // Logo en fond du pseudo-élément (aucune balise d'image dans la page, CT-52) ; téléchargé et dessiné.
    const l = await page.evaluate(() => { const e = document.getElementById("lancement"); if (!e) return null; const s = getComputedStyle(e), b = getComputedStyle(e, "::before");
      return { fond: s.backgroundColor, fixe: s.position === "fixed", src: (/url\("?([^")]+)"?\)/.exec(b.backgroundImage) ?? [])[1] ?? "", w: parseFloat(b.width),  plein: e.getBoundingClientRect().height >= innerHeight - 1, dessus: document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.closest("#lancement") === e }; });
    t(`C-05 (${th}) : à l'ouverture, le logo complet d'origine sur son fond crème, plein écran, devant l'application`, !!l && l.fond === "rgb(233, 226, 210)" && l.fixe && l.plein && l.dessus && /\/assets\/brand\/v3\/spumy-logo-960\.webp$/.test(l.src) && l.w >= 200
      && await page.evaluate((u) => { const i = new Image(); i.src = u; return i.decode().then(() => i.naturalWidth === 960, () => false); }, l.src), JSON.stringify(l));
    await page.waitForFunction(() => !document.getElementById("lancement"), null, { timeout: 4000 }).catch(() => null);
    t(`C-05 (${th}) : il s'efface tout seul (1,5 s) et quitte la page ; l'application est alors utilisable`, !!l && !(await page.$("#lancement")) && !!(await page.$(".place6-f, .hbar6-place")));
    await ctx.close();
  }
  {
    const { ctx, page } = await ouvrir({ width: 390, height: 844 }, { scheme, lancement: true });
    await page.waitForSelector("#lancement", { timeout: 5000 }).catch(() => null);
    const passe = await page.evaluate(() => { const e = document.getElementById("lancement"); if (!e) return false; e.click(); return !document.getElementById("lancement"); });
    t(`C-05 (${th}) : un appui le passe aussitôt`, passe);
    await ctx.close();
  }
  // Téléchargement lent (Félix, 26 déc. 2026 : deux logos superposés) : l'écran de lancement reste entier jusqu'au premier rendu de l'application.
  {
    const { ctx, page } = await ouvrir({ width: 390, height: 844 }, { scheme, lancement: true, retardApp: 3500 });
    await page.waitForTimeout(2600);
    const l = await page.evaluate(() => { const e = document.getElementById("lancement"); return e ? { op: getComputedStyle(e).opacity, vis: getComputedStyle(e).visibility } : null; });
    await page.waitForFunction(() => !document.getElementById("lancement"), null, { timeout: 8000 }).catch(() => null);
    t(`C-05 (${th}) : téléchargement lent : l'écran de lancement reste entier tant que l'application n'est pas rendue, puis s'efface`, !!l && l.op === "1" && l.vis === "visible" && !(await page.$("#lancement")), JSON.stringify(l));
    await ctx.close();
  }
  // Position du téléphone : autorisée, elle est lue dès l'ouverture, sans geste, sans feuille ouverte ; jamais écrite (POS-04).
  {
    const { ctx, page } = await ouvrir({ width: 390, height: 844 }, { scheme, geoOuverture: true });
    const vu = await page.waitForFunction(() => /Brest|Ma position/.test(document.querySelector(".place6-f, .hbar6-place")?.textContent ?? ""), null, { timeout: 8000 }).then(() => true, () => false);
    const st = await page.evaluate(() => ({ demande: localStorage.getItem("spumy:v3:position-demandee"), tout: JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage }) }));
    t(`AC-P14-01 (${th}) : à l'ouverture, la position du téléphone est lue sans aucun geste, et aucune feuille ne s'ouvre`, vu && !(await page.$(".modal")), String(vu));
    t(`AC-P14-01, POS-04 (${th}) : seul le fait de l'avoir demandée est gardé, jamais la position du téléphone`, st.demande === "1" && !/48\.39|-4\.48/.test(st.tout), st.tout.slice(0, 300));
    await ctx.close();
  }
  // Refusée : rien ne s'ouvre, rien n'insiste ; la saisie reste au même écran (AC-P14-01, AC-P2-04).
  {
    const { ctx, page } = await ouvrir({ width: 390, height: 844 }, { scheme });
    await page.waitForFunction(() => localStorage.getItem("spumy:v3:position-demandee") === "1", null, { timeout: 5000 }).catch(() => null);
    await page.waitForTimeout(400);
    t(`AC-P14-01 (${th}) : position refusée à l'ouverture : aucune feuille ouverte d'office, le choix d'une position reste proposé`, !(await page.$(".modal")) && /Choisir une position/.test(await texte(page)));
    await ctx.close();
  }
  // Déjà demandée sur cet appareil et pas autorisée : plus jamais redemandée ; autorisée : relue sans rien demander.
  for (const autorise of [false, true]) {
    const ctx = await browser.newContext({ serviceWorkers: "block", viewport: { width: 390, height: 844 }, colorScheme: scheme, ...(autorise ? { permissions: ["geolocation"], geolocation: { latitude: 48.3904, longitude: -4.4861, accuracy: 25 } } : {}) });
    // Autorisée : le téléphone tarde à répondre (intérieur) ; aucune fenêtre du système n'est ouverte, donc aucune « demande d'autorisation » n'est affichée.
    await ctx.addInitScript((muet) => { const w = /** @type {any} */ (window); w.__NO_LAUNCH__ = true; localStorage.setItem("spumy:v3:position-demandee", "1"); w.__demandes = 0; const g = navigator.geolocation, f = g.getCurrentPosition.bind(g); g.getCurrentPosition = (...a) => { w.__demandes++; if (!muet) f(...a); }; }, autorise);
    await ctx.route((u) => !u.href.startsWith(ORIGINE), (r) => r.abort());
    await figer(ctx); const page = await ctx.newPage(); await page.goto(BASE); await page.waitForSelector(".place6-f, .hbar6-place"); await page.waitForTimeout(800);
    const n = await page.evaluate(() => /** @type {any} */ (window).__demandes);
    const dit = /Demande d'autorisation du système/i.test(await texte(page));
    t(`AC-P14-01 (${th}) : déjà demandée, ${autorise ? "autorisée : relue une fois sans fenêtre, sans « demande d'autorisation » affichée" : "non autorisée : jamais redemandée"}`, n === (autorise ? 1 : 0) && !dit, `${n} ${dit}`);
    await ctx.close();
  }
  // Mode de la position dissocié de la position (Félix, 27 déc. 2026) : « Manuelle » gardé, rien n'est lu d'office ; « Automatique » gardé,
  // le téléphone est redemandé à chaque ouverture, même sans autorisation durable ; le mode se lit sur les deux boutons de la feuille.
  for (const [mode, autorise, attendu] of /** @type {const} */ ([["manuel", true, 0], ["auto", false, 1]])) {
    const ctx = await browser.newContext({ serviceWorkers: "block", viewport: { width: 390, height: 844 }, colorScheme: scheme, ...(autorise ? { permissions: ["geolocation"], geolocation: { latitude: 48.3904, longitude: -4.4861, accuracy: 25 } } : {}) });
    await ctx.addInitScript((m) => { const w = /** @type {any} */ (window); w.__NO_LAUNCH__ = true; localStorage.setItem("spumy:v3:position-demandee", "1"); localStorage.setItem("spumy:v3:mode-position", m); w.__demandes = 0; const g = navigator.geolocation, f = g.getCurrentPosition.bind(g); g.getCurrentPosition = (...a) => { w.__demandes++; return f(...a); }; }, mode);
    await ctx.route((u) => !u.href.startsWith(ORIGINE), (r) => r.abort());
    await figer(ctx); const page = await ctx.newPage(); await page.goto(BASE); await page.waitForSelector(".place6-f, .hbar6-place"); await page.waitForTimeout(800);
    const n = await page.evaluate(() => /** @type {any} */ (window).__demandes);
    await page.click(".place6-f, .hbar6-place >> visible=true"); await page.waitForSelector('[role="dialog"] .seg2');
    const presse = await page.$$eval('[role="dialog"] .seg2 button', (b) => b.map((x) => `${x.textContent}:${x.getAttribute("aria-pressed")}`).join(" "));
    t(`Mode de la position (${th}) : « ${mode === "auto" ? "Automatique" : "Manuelle"} » gardé : ${mode === "auto" ? "le téléphone est redemandé à l'ouverture" : "rien n'est lu d'office, même autorisé"}, et le bouton du mode est enfoncé`,
      n === attendu && presse === (mode === "auto" ? "Automatique:true Manuelle:false" : "Automatique:false Manuelle:true"), `${n} ${presse}`);
    await ctx.close();
  }
  {
    const { ctx, page } = await ouvrir({ width: 390, height: 844 }, { scheme, geo: true });
    const feuille = async () => { await page.click(".place6-f, .hbar6-place >> visible=true"); await page.waitForSelector('[role="dialog"] .seg2'); };
    const presse = () => page.$$eval('[role="dialog"] .seg2 button', (b) => b.map((x) => x.getAttribute("aria-pressed")).join(","));
    // « Manuelle » touché pour regarder, puis feuille fermée sans lieu choisi : rien ne change, l'automatique reste (relecture séparée).
    await feuille(); await page.click('[role="dialog"] .seg2 button:has-text("Manuelle")'); const vu = await presse(); await page.keyboard.press("Escape"); await page.waitForSelector('[role="dialog"]', { state: "detached" }).catch(() => null);
    t(`Mode de la position (${th}) : « Manuelle » touché sans choisir de lieu : bouton enfoncé, mais aucun mode gardé`, vu === "false,true" && await page.evaluate(() => localStorage.getItem("spumy:v3:mode-position")) === null, vu);
    await feuille(); await page.fill('[role="dialog"] .searchf input', "48.20, -4.40"); await page.press('[role="dialog"] .searchf input', "Enter");
    await page.waitForFunction(() => /48,200/.test(document.querySelector(".place6-f, .hbar6-place")?.textContent ?? ""), null, { timeout: 8000 }).catch(() => null);
    const apresManuel = await page.evaluate(() => localStorage.getItem("spumy:v3:mode-position"));
    await feuille(); const p1 = await presse();
    await page.click('[role="dialog"] .seg2 button:has-text("Automatique")');
    await page.waitForFunction(() => /Brest|Ma position/.test(document.querySelector(".place6-f, .hbar6-place")?.textContent ?? ""), null, { timeout: 10000 }).catch(() => null);
    const apresAuto = await page.evaluate(() => localStorage.getItem("spumy:v3:mode-position")), lieu = await page.textContent(".place6-f, .hbar6-place");
    await feuille(); const p2 = await presse();
    t(`Mode de la position (${th}) : un lieu choisi passe en « Manuelle » ; « Automatique » touché relit le téléphone et le garde, sans coordonnée stockée`,
      apresManuel === "manuel" && p1 === "false,true" && apresAuto === "auto" && /Brest|Ma position/.test(lieu ?? "") && p2 === "true,false" && !/48\.39|-4\.48/.test(await page.evaluate(() => JSON.stringify({ ...localStorage }))), `${apresManuel} ${p1} ${apresAuto} ${lieu} ${p2}`);
    await ctx.close();
  }
  // Cartes sans position : toute la France métropolitaine sur le fond Plan IGN, aucun spot ni aucune position (AC-P14-02).
  for (const ecran of ["carte", "meteo"]) {
    const { ctx, page, tuiles } = await ouvrir({ width: 390, height: 844 }, { scheme, hash: `#${ecran}` });
    await page.waitForFunction(() => document.querySelector(".map6")?.getAttribute("data-zoom"), null, { timeout: 6000 }).catch(() => null);
    await page.waitForTimeout(500);
    const v = await page.evaluate(() => { const e = /** @type {HTMLElement} */ (document.querySelector(".map6")); return { z: Number(e?.dataset.zoom), tuiles: e?.dataset.tuiles ?? "", charge: document.querySelectorAll(".map6 .leaflet-tile-loaded").length, pastilles: document.querySelectorAll(".mk6 .ring").length }; });
    // Tuiles de la vue (« z,xmin,xmax,ymin,ymax ») : de Brest à Strasbourg et de Dunkerque à Marseille, donc toute la France, pas une région.
    const [tz, x0, x1, y0, y1] = v.tuiles.split(",").map(Number), lon = (x) => (x / 2 ** tz) * 360 - 180, lat = (y) => (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / 2 ** tz))) * 180) / Math.PI;
    const toute = lon(x0) <= -4.5 && lon(x1 + 1) >= 7.8 && lat(y0) >= 51 && lat(y1 + 1) <= 43.3;
    t(`AC-P14-02 (${th}) : ${ecran === "carte" ? "Carte" : "Météo"} sans position montre la France sur le fond de carte, sans aucun spot`, toute && v.z >= 5 && v.z <= 6 && v.charge > 0 && tuiles.length > 0 && v.pastilles === 0 && /Choisis une position/.test(await texte(page)), JSON.stringify(v));
    await ctx.close();
  }
  {
    const { ctx, page, tuiles } = await ouvrir({ width: 390, height: 844 }, { scheme });
    await page.click(".place6-f, .hbar6-place >> visible=true");
    await page.waitForSelector(".minimap .leaflet-v3", { timeout: 5000 }).catch(() => null); await page.waitForTimeout(500);
    const m = await page.evaluate(() => ({ carte: !!document.querySelector(".minimap .leaflet-v3"), charge: document.querySelectorAll(".minimap .leaflet-tile-loaded").length, vide: !!document.querySelector(".minimap-vide"), bouton: /** @type {HTMLButtonElement | null} */ (document.querySelector(".minimap .pinbtn"))?.disabled }));
    t(`AC-P14-02 (${th}) : feuille de position sans position : la petite carte montre la France (fond chargé), l'épingle attend un geste`, m.carte && m.charge > 0 && tuiles.length > 0 && !m.vide && m.bouton === true, JSON.stringify(m));
    // Glisser puis zoomer au niveau de la rue : l'épingle se pose et la position se choisit, comme avec une position.
    const b = await page.$eval(".minimap .leaflet-v3", (e) => { const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
    await page.mouse.move(b.x, b.y); await page.mouse.down(); await page.mouse.move(b.x + 30, b.y + 10, { steps: 4 }); await page.mouse.up();
    for (let k = 0; k < 12 && await page.$eval(".minimap .pinbtn", (e) => e.disabled); k++) { await page.click('.minimap [aria-label="Zoomer sur l\'épingle"]'); await page.waitForTimeout(400); }
    await page.click(".minimap .pinbtn"); await page.click("text=Utiliser cette position");
    await page.waitForFunction(() => !document.querySelector(".modal"), null, { timeout: 4000 }).catch(() => null);
    const lieu = await page.$eval(".place6-f, .hbar6-place", (e) => e.textContent ?? "").catch(() => "");
    t(`AC-P14-02 (${th}) : sans position, l'épingle posée sur la petite carte devient la position`, !(await page.$(".modal")) && !!lieu.trim() && !/Choisir une position/.test(lieu), lieu);
    await ctx.close();
  }
}

// Avertissement de vent fort (Félix, 26 déc. 2026 : « l'indication concernant le vent doit disparaître si la zone de la carte / spots affichés
// ne sont pas concernés ») : tempête partout, mais sans position aucun spot n'est affiché, donc aucun avertissement ; avec la position, il revient.
for (const scheme of /** @type {const} */ (["light", "dark"])) {
  const th = scheme === "light" ? "clair" : "sombre";
  const { ctx, page } = await ouvrir({ width: 390, height: 844 }, { scheme, geo: true, hash: "#meteo", fiches: completer(() => true), tempete: () => true });
  await page.waitForFunction(() => /Vent : [^\n]*(il y a|aucune)/.test(document.body.innerText), null, { timeout: 15000 }).catch(() => null); await page.waitForTimeout(800);
  const sans = await page.$$(".alerte6");
  await geolocaliser(page); const avec = await page.waitForSelector(".alerte6", { timeout: 20000 }).then(() => true, () => false);
  t(`Félix, 26 déc. 2026 (${th}) : Météo sans position, tempête sur la carte : aucun avertissement de vent ; position choisie, spots concernés : avertissement`, sans.length === 0 && avec && /Vent fort sur les spots affichés/.test(await texte(page)), `${sans.length} ${avec}`);
  await ctx.close();
}

// Mise à jour après une publication (Félix, 26 déc. 2026 : son téléphone gardait l'ancienne version, faute d'avoir touché « Recharger ») :
// un toucher n'empêche plus la nouvelle version de s'appliquer ; l'onglet ouvert est gardé, l'écran de lancement n'est pas remontré.
for (const scheme of /** @type {const} */ (["light", "dark"])) {
  const th = scheme === "light" ? "clair" : "sombre";
  const { ctx, page } = await ouvrir({ width: 390, height: 844 }, { scheme, sw: true, lancement: true, hash: "#carte" });
  const tenue = await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 20000 }).then(() => true, () => false);
  await page.close(); SW_SUITE = `\n// version suivante (${th})\n`;
  const p2 = await ctx.newPage(); let navs = 0; p2.on("framenavigated", (f) => { if (f === p2.mainFrame()) navs++; });
  await p2.goto(`${BASE}#carte`); await p2.waitForSelector(".place6-f, .hbar6-place", { timeout: 15000 }); await p2.mouse.click(195, 500); // un toucher, tout de suite
  for (let k = 0; k < 40 && navs < 2; k++) await p2.waitForTimeout(500); // rechargement par la nouvelle version
  const recharge = navs >= 2;
  await p2.waitForSelector(".place6-f, .hbar6-place", { timeout: 15000 }).catch(() => null);
  const apres = await p2.evaluate(() => ({ ancre: location.hash, bandeau: !!document.querySelector(".maj6"), lancement: document.documentElement.hasAttribute("data-sans-lancement") && getComputedStyle(document.getElementById("lancement") ?? document.body).display === "none" })).catch(() => null);
  SW_SUITE = "";
  // Écran de formulaires (Journal) : la saisie vit dans la page ; la version attend, annoncée (relecture séparée, 26 déc. 2026).
  SW_SUITE = `\n// version d'après (${th})\n`;
  const p3 = await ctx.newPage(); let navs3 = 0; p3.on("framenavigated", (f) => { if (f === p3.mainFrame()) navs3++; });
  await p3.goto(`${BASE}#journal`); await p3.waitForTimeout(800); await p3.mouse.click(195, 300).catch(() => null);
  const annonce = await p3.waitForSelector(".maj6", { timeout: 20000 }).then(() => true, () => false); await p3.waitForTimeout(2500);
  SW_SUITE = "";
  t(`OFF-01 (${th}) : nouvelle version sur le Journal : annoncée, jamais rechargée d'office`, annonce && navs3 === 1, `${annonce} ${navs3}`);
  t(`OFF-01 (${th}) : nouvelle version publiée, écran touché : appliquée d'elle-même, même onglet, sans bandeau ni second écran de lancement`, tenue && recharge && navs >= 2 && apres?.ancre === "#carte" && !apres.bandeau && apres.lancement, JSON.stringify({ tenue, recharge, navs, apres }));
  await ctx.close();
}

// Fluidité des cartes (Félix, 27 déc. 2026, « vérifie la fluidité des différentes cartes ») : en déplaçant la carte Météo, le champ de vent
// n'est ni recalculé ni animé à chaque image ; ses couches glissent avec la carte et se recalculent une fois, à l'arrêt ; la nappe n'a plus
// de flou refait à chaque image. Deux thèmes.
for (const scheme of /** @type {const} */ (["light", "dark"])) {
  const th = scheme === "light" ? "clair" : "sombre";
  const { ctx, page } = await ouvrir({ width: 390, height: 844 }, { scheme, geo: true, hash: "#meteo" });
  await geolocaliser(page); await page.waitForSelector(".mk6 .ring", { timeout: 20000 }); await page.waitForFunction(() => Number(document.querySelector(".wind-field")?.dataset.calculs) > 0, null, { timeout: 10000 }).catch(() => null); await page.waitForTimeout(1200);
  const avant = await page.evaluate(() => ({ n: Number(document.querySelector(".wind-field")?.dataset.calculs), flou: getComputedStyle(document.querySelector(".wind-field")).filter }));
  // Départ du glisser sur la carte même, jamais sur une pastille, un bandeau ou un bouton posé dessus (selon la météo du jour, CI « aujourdhui »).
  const { cx, cy } = await page.evaluate(() => { const r = document.querySelector(".map6").getBoundingClientRect();
    for (let fy = 0.4; fy < 0.9; fy += 0.05) for (let fx = 0.2; fx < 0.8; fx += 0.1) { const x = r.left + r.width * fx, y = r.top + r.height * fy, e = document.elementFromPoint(x, y), e2 = document.elementFromPoint(x - 90, y - 40);
      if (e?.closest(".map6") && e2?.closest(".map6")) return { cx: x, cy: y }; }
    return { cx: r.left + r.width / 2, cy: r.top + r.height * 0.62 }; });
  await page.mouse.move(cx, cy); await page.mouse.down(); await page.mouse.move(cx - 90, cy - 40, { steps: 25 });
  const pendant = await page.evaluate(() => ({ n: Number(document.querySelector(".wind-field")?.dataset.calculs), glisse: document.querySelector(".wind-parts")?.style.transform ?? "" }));
  await page.mouse.up(); await page.waitForTimeout(900);
  const apres = await page.evaluate(() => ({ n: Number(document.querySelector(".wind-field")?.dataset.calculs), glisse: document.querySelector(".wind-parts")?.style.transform ?? "" }));
  t(`Fluidité Météo (${th}) : pendant le glisser, aucun calcul du vent, les couches suivent la carte ; recalcul à l'arrêt (et à l'arrivée du vent de la nouvelle vue) ; aucun flou refait à chaque image`,
    avant.n > 0 && avant.flou === "none" && pendant.n === avant.n && /translate\(-?\d+px, -?\d+px\)/.test(pendant.glisse) && apres.n >= avant.n + 1 && apres.n <= avant.n + 2 && apres.glisse === "", JSON.stringify({ avant, pendant, apres }));
  await ctx.close();
}

// 1 bis. Application installable avec l'icône validée (critère 11 de la phase 10 ; Félix, 11 déc. 2026, 10 h 24 :
// « symbole sur marine ») : manifeste propre à la V3, icônes de assets/brand/v3/, identifiant distinct de la V2.
{
  const { ctx, page } = await ouvrir({ width: 390, height: 844 });
  await page.waitForSelector("h1");
  const href = await page.$eval('link[rel="manifest"]', (e) => e.getAttribute("href")).catch(() => null);
  const url = href && new URL(href, BASE).href;
  const m = url ? await (await page.request.get(url)).json() : null;
  const icones = m?.icons ?? [];
  const existeIcone = icones.length >= 3 && icones.every((i) => { const p = new URL(i.src, url).pathname; return p.startsWith("/assets/brand/v3/") && fs.existsSync(path.join(root, p)); });
  t("OFF-01 : la page V3 déclare son manifeste (nom SPUMY, marine #172B3A)", !!m && m.name === "SPUMY" && m.theme_color === "#172B3A" && m.background_color === "#172B3A" && m.display === "standalone");
  t("OFF-01 : chaque icône déclarée existe et vient de assets/brand/v3/ (192, 512, à masque)", existeIcone && icones.some((i) => i.purpose === "maskable") && ["192x192", "512x512"].every((s) => icones.some((i) => i.sizes === s)));
  const v2 = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));
  t("OFF-01 : identifiant du manifeste V3 distinct de celui de la V2", !!m?.id && m.id !== (v2.id ?? v2.start_url) && new URL(m.id, "https://felixmuzellec.github.io/spumy/").pathname !== "/spumy/");
  const cdp = await ctx.newCDPSession(page);
  const am = await cdp.send("Page.getAppManifest").catch(() => ({ errors: [{ message: "illisible" }] }));
  t("OFF-01 : manifeste lu par le navigateur sans erreur", (am.errors ?? []).length === 0, JSON.stringify(am.errors));
  const ie = await cdp.send("Page.getInstallabilityErrors").catch(() => ({ installabilityErrors: [{ errorId: "inconnu" }] }));
  t("OFF-01 : application installable (aucune erreur d'installation)", (ie.installabilityErrors ?? []).length === 0, JSON.stringify(ie.installabilityErrors));
  t("icône iPhone : apple-touch-icon de assets/brand/v3/ (symbole sur marine)", await page.$eval('link[rel="apple-touch-icon"]', (e) => e.getAttribute("href")) === "../assets/brand/v3/apple-touch-icon-180.png");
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
  await page.press('[role="dialog"] .searchf input', "Enter"); // touche « Rechercher » du clavier (le prototype n'a pas de bouton « Chercher »)
  await page.waitForSelector("article.rc", { timeout: 15000 });
  t("POS-03 : coordonnées collées acceptées : puce « 48,390 ; -4,490 »", /48,390 ; -4,490/.test(await page.textContent(".place6-f")));
  t("PRV-03 : seules Open-Meteo et l'IGN sont appelées", tiers.length === 0, tiers.join(" | "));
  await ctx.close();
}

// 2 bis. POS-01, POS-05 : depuis Home et Carte, à 320 et 1 280 px, la puce de position (libellé visible) ouvre en un geste
// la feuille où « Me géolocaliser » et la saisie sont visibles ensemble ; la position se change en 2 gestes au plus.
for (const [nom, vue] of [["320 × 568", { width: 320, height: 568 }], ["bureau", { width: 1280, height: 800 }]]) {
  for (const ecran of ["#home", "#carte"]) {
    const { ctx, page } = await ouvrir(vue, { geo: true, hash: ecran });
    await page.waitForSelector(".place6-f"); // les écrans autres que Home arrivent par morceaux
    // Permission accordée pour toujours : la position est prise à l'ouverture (P11-POS, Félix, 26 déc. 2026, 12 h 00) ; la puce montre son libellé, ou « Choisir une position » tant qu'elle arrive.
    const puce = await page.$eval(".place6-f", (e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.top >= 0 && b.bottom <= innerHeight && /Choisir une position|Ma position|Brest/.test(e.textContent); });
    await page.click(".place6-f"); await page.waitForSelector('[role="dialog"] input');
    const geo = await page.evaluate(() => { const r = (e) => { if (!e) return null; const b = e.getBoundingClientRect(); return [Math.round(b.top), Math.round(b.bottom), Math.round(b.width)]; };
      return { me: r([...document.querySelectorAll('[role="dialog"] .optrow')].find((x) => /Me géolocaliser/.test(x.textContent))), champ: r(document.querySelector('[role="dialog"] input')), haut: innerHeight, puce: document.querySelector(".place6-f")?.textContent ?? "" }; });
    const vu = (b) => !!b && b[2] > 0 && b[0] >= 0 && b[1] <= geo.haut, deux = vu(geo.me) && vu(geo.champ); // détail écrit en cas d'échec (CI, phase 11)
    await page.click("text=Me géolocaliser");
    await page.waitForFunction(() => /Brest/.test(document.querySelector(".place6-f")?.textContent ?? ""), null, { timeout: 15000 });
    t(`POS-01 ${nom} ${ecran} : « Me géolocaliser » et « Saisir une position » visibles ensemble, en un geste depuis la puce`, puce && deux, JSON.stringify({ puce, ...geo }));
    t(`POS-05 ${nom} ${ecran} : libellé de la position active visible, changé en 2 gestes`, /Brest/.test(await page.textContent(".place6-f")));
    await ctx.close();
  }
}

// 2 ter. Saisie d'une position (POS-03, AC-P2-04, AC-P14-01) : propositions, lieu ambigu choisi, commune confirmée ou précisée à l'épingle.
{
  const { ctx, page, erreurs, tiers, geo } = await ouvrir({ width: 390, height: 844 });
  const ouvrirFeuille = async () => { await page.click(".place6-f"); await page.waitForSelector('[role="dialog"] .searchf input'); };
  const taper = async (x) => { await page.fill('[role="dialog"] .searchf input', ""); await page.locator('[role="dialog"] .searchf input').pressSequentially(x, { delay: 20 }); };
  await ouvrirFeuille(); await taper("Saint-Jean"); await page.waitForSelector(".suggest button");
  const l = await page.$$eval(".suggest button", (b) => b.map((x) => x.innerText.replace(/\s+/g, " ")));
  t("POS-03 : recherche ambiguë : chaque lieu avec son département, rien n'est choisi d'office", l.length === 3 && /Finistère/.test(l[0]) && /Morbihan/.test(l[2]) && /3 lieux possibles/.test(await texte(page)) && /Choisir une position/.test(await page.textContent(".place6-f")), l.join(" | "));
  t("POS-03 : une seule demande pour une frappe continue", geo.length === 1, geo.join());
  await page.click(".suggest button:nth-child(2)"); await page.waitForSelector(".confirme-v3");
  t("POS-03 : une commune se confirme ou se précise à l'épingle", /centre du lieu/.test(await page.textContent(".confirme-v3")) && /Partir du centre/.test(await page.textContent(".confirme-v3")));
  await page.click("text=Préciser à l'épingle"); await page.waitForSelector(".epingle-carte .leaflet-v3.leaflet-container"); await page.waitForTimeout(300);
  const lu = async () => (await page.textContent(".epingle-v3 .meta")).match(/-?\d+,\d+/g).map((x) => Number(x.replace(",", ".")));
  // La feuille dit d'abord le refus de la demande faite à l'ouverture (AC-P14-01) : la carte peut être plus bas, on la fait venir à l'écran.
  await page.locator(".epingle-carte").scrollIntoViewIfNeeded(); await page.waitForTimeout(200);
  const p0 = await lu(); const b = await page.locator(".epingle-carte").boundingBox();
  await page.mouse.move(b.x + 150, b.y + 130); await page.mouse.down(); await page.mouse.move(b.x + 60, b.y + 90, { steps: 8 }); await page.mouse.up(); await page.waitForTimeout(400);
  const p1 = await lu(); await page.focus(".epingle-carte .leaflet-v3"); await page.keyboard.press("ArrowUp"); await page.waitForTimeout(500); const p2 = await lu();
  t("POS-03 : épingle déplaçable au doigt et au clavier", Math.abs(p0[0] - 47.868) < 0.001 && p1[1] > p0[1] && p1[0] < p0[0] && p2[0] > p1[0], JSON.stringify([p0, p1, p2]));
  await page.click("text=Partir d'ici"); await page.waitForSelector('[role="dialog"]', { state: "detached" });
  t("POS-03 : la position est celle de l'épingle, dite telle", /Saint-Jean-Trolimon, épingle/.test(await page.textContent(".place6-f")));
  await ouvrirFeuille(); await taper("29200"); await page.waitForSelector(".suggest button"); await page.click(".suggest button"); await page.click("text=Partir du centre"); await page.waitForTimeout(200);
  t("POS-03 : code postal", /Brest/.test(await page.textContent(".place6-f")));
  await ouvrirFeuille(); await taper("2 rue de Siam"); await page.waitForSelector(".suggest button"); await page.click(".suggest button"); await page.waitForSelector('[role="dialog"]', { state: "detached" });
  t("POS-03 : adresse exacte : choisie en un toucher", /2 Rue de Siam/.test(await page.textContent(".place6-f")));
  await page.waitForSelector(".maj-v3");
  t("AC-P2-02 : après un changement de position, l'heure de mise à jour de la liste est écrite", /Liste mise à jour à \d{2}:\d{2}, depuis 2 Rue de Siam/.test(await page.textContent(".maj-v3")));
  await ouvrirFeuille(); await taper("zzzz"); await page.waitForSelector("text=Aucun lieu trouvé");
  t("POS-07, AC-P2-01 : recherche sans résultat : ce qui se passe et quoi faire", /reformule, colle des coordonnées ou pose l'épingle/.test(await texte(page)));
  t("POS-03 : aucun tiers, aucune erreur", tiers.length === 0 && erreurs.length === 0, [...tiers, ...erreurs].join(" | "));
  await ctx.close();
}
// 2 ter bis. Nom du lieu et dernières positions (UX-V3 § 5, points 2 et 4 ; C-21 ; PRV-01).
{
  const { ctx, page, erreurs, inverses } = await ouvrir({ width: 390, height: 844 }, { geo: true });
  const ouvrirFeuille = async () => { await page.click(".place6-f"); await page.waitForSelector('[role="dialog"] .searchf input'); };
  const champ = () => page.inputValue('[role="dialog"] .searchf input'), gardees = () => page.evaluate(() => JSON.parse(localStorage.getItem("spumy:v3:positions") ?? "[]"));
  await geolocaliser(page); await page.waitForFunction(() => /^Brest$/.test(document.querySelector(".place6-f")?.textContent.trim() ?? ""), null, { timeout: 15000 });
  t("C-21 : après « Me géolocaliser », la commune remplace « Ma position » ; seule la position arrondie à 100 m part vers l'IGN", inverses.length === 1 && !/48\.3904(&|$)|-4\.4861(&|$)/.test(inverses[0]), inverses.join());
  t("PRV-01 : une position du téléphone n'est jamais gardée", (await gardees()).length === 0);
  await ouvrirFeuille(); await page.waitForTimeout(700);
  t("C-21 : le champ montre le lieu actuel, sans proposition avant la frappe", await champ() === "Brest" && await page.$(".suggest") === null && await page.$(".recentes-v3") === null);
  await page.click('[aria-label="Effacer le lieu"]'); await page.waitForFunction(() => document.activeElement?.tagName === "INPUT", null, { timeout: 3000 }).catch(() => null); t("C-21 : « Effacer » vide le champ et y remet le clavier", await champ() === "" && await page.evaluate(() => document.activeElement?.tagName) === "INPUT");
  await page.evaluate(() => { dispatchEvent(new Event("offline")); dispatchEvent(new Event("online")); }); await page.waitForTimeout(600); // l'application se redessine pendant la saisie
  t("C-21 : pendant la saisie, une donnée reçue ne retire pas le clavier du champ", await page.evaluate(() => document.activeElement?.tagName) === "INPUT");
  for (const c of ["48.10, -4.30", "48.20, -4.40", "48.30, -4.50", "48.40, -4.60"]) { if (!await page.$('[role="dialog"]')) await ouvrirFeuille(); await page.fill('[role="dialog"] .searchf input', c); await page.press('[role="dialog"] .searchf input', "Enter"); await page.waitForSelector('[role="dialog"]', { state: "detached" }); }
  await ouvrirFeuille(); const l = await page.$$eval(".recentes-v3 .chip", (b) => b.map((x) => x.textContent));
  t("C-21 : trois positions récentes au plus, la dernière d'abord", l.length === 4 && /^48,400/.test(l[0]) && /^48,200/.test(l[2]) && l[3] === "Effacer", l.join(" | "));
  const coupes = () => page.$$eval('[role="dialog"] button, [role="dialog"] input, [role="dialog"] .meta', (b) => b.filter((x) => { const r = x.getBoundingClientRect(); return r.left < 0 || r.right > innerWidth + 0.5; }).map((x) => x.textContent || x.tagName));
  for (const width of [320, 390]) { await page.setViewportSize({ width, height: 844 }); await page.waitForTimeout(200); const c = await coupes(); t(`C-21 ${width} px : feuille de position entière, « Utiliser cette position » et « Effacer » compris`, c.length === 0, c.join(" | ")); }
  await page.setViewportSize({ width: 320, height: 568 }); await page.waitForTimeout(200);
  t("C-21 320 × 568 : les lignes de la feuille ne se tassent pas (texte dans sa carte), la feuille défile", await page.$$eval('[role="dialog"] .optrow', (b) => b.every((x) => x.scrollHeight <= x.clientHeight + 1)));
  await page.setViewportSize({ width: 390, height: 844 });
  if (CAP) await page.screenshot({ path: path.join(CAP, "position-recentes-390.png") });
  await page.click(".recentes-v3 .chip:nth-child(2)"); await page.waitForSelector('[role="dialog"]', { state: "detached" });
  t("C-21 : une position récente se reprend en un geste", /48,300 ; -4,500/.test(await page.textContent(".place6-f")));
  await page.reload(); await page.waitForSelector(".place6-f");
  // Mode Manuelle respecté à l'ouverture (P11-POS, Félix, 26 déc. 2026, 12 h 00) : la dernière position choisie à la main revient, jamais celle du téléphone.
  t("PRV-01, P11-POS : au rechargement, seule la dernière position choisie à la main revient (mode Manuelle), jamais celle du téléphone", /48,300 ; -4,500/.test(await page.textContent(".place6-f")) && !/Brest/.test(await page.textContent(".place6-f")));
  await ouvrirFeuille(); await page.click('[aria-label="Effacer les positions récentes"]');
  t("PRV-04 : positions récentes effacées de l'appareil", (await gardees()).length === 0 && await page.$(".recentes-v3") === null);
  t("C-21 : aucune erreur", erreurs.length === 0, erreurs.join(" | ")); await ctx.close();
  const s = await ouvrir({ width: 320, height: 568 }, { geo: true, sansNom: true }); await geolocaliser(s.page); await s.page.waitForSelector("article.rc", { timeout: 20000 });
  await s.page.click(".place6-f"); await s.page.waitForSelector('[role="dialog"] .searchf input');
  t("C-21 : nom introuvable : « Ma position », et les coordonnées dans le champ ; aucun nom inventé", /Ma position/.test(await s.page.textContent(".place6-f")) && await s.page.inputValue('[role="dialog"] .searchf input') === "48,390 ; -4,486");
  await s.ctx.close();
}
// 2 quater. Ajout d'un spot (SPOT-06, T-SPOT-01) : privé, rattaché à rien, classé depuis la position comme les autres.
{
  const { ctx, page, erreurs, tiers } = await ouvrir({ width: 390, height: 844 }, { geo: true });
  await geolocaliser(page); await page.waitForSelector("article.rc", { timeout: 20000 });
  await page.evaluate(() => { location.hash = "#profil"; }); await page.click("text=Ajouter un spot"); await page.waitForSelector("h1:has-text('Ajouter un spot')");
  await page.click("text=Enregistrer sur cet appareil"); t("SPOT-06 : saisie incomplète : ce qui manque est dit", /Place d'abord l'épingle/.test(await texte(page)));
  await page.getByLabel("Nom", { exact: true }).fill("Mon coin d'essai");
  await page.fill('.ajout-v3 input[placeholder="Ou colle des coordonnées"]', "48.35, -4.60"); await page.click("text=Utiliser");
  await page.getByLabel("Pointe ou côte rocheuse").check(); await page.getByLabel("Marée montante").check();
  t("SPOT-06 : l'écran dit que le spot est privé ; aucun défilement horizontal, aucun terme interdit", /n'est publié nulle part et n'est rattaché à aucun guide/.test(await texte(page)) && await sansDefilementHorizontal(page) && termesInterdits(await texte(page)).length === 0);
  if (CAP) await page.screenshot({ path: path.join(CAP, "ajout-390.png"), fullPage: true });
  await page.click("text=Enregistrer sur cet appareil"); await page.waitForSelector(".carte-v3 .ring", { timeout: 20000 });
  await page.click(".chip6:nth-child(3)"); await page.waitForTimeout(900);
  const n = await page.evaluate(() => ({ c: document.querySelector('.chip6[aria-pressed="true"] b').textContent, r: [...document.querySelectorAll(".mk6 .ring[data-spot]")].map((e) => e.getAttribute("aria-label")) }));
  t("T-SPOT-01 : filtre « Mes spots » : le spot ajouté, avec son temps de route", n.c === "1" && n.r.length === 1 && /Mon coin d'essai/.test(n.r[0]) && /\d+ min/.test(n.r[0]), JSON.stringify(n));
  await page.click(".mk6 .ring[data-spot]"); await page.click(".pop6 >> text=Fiche"); await page.waitForSelector("text=Pourquoi ?");
  const f = await texte(page);
  t("T-SPOT-01 : fiche calculée comme les autres (créneaux de marée, route) ; sécurité « À vérifier », jamais au vert", /Mon coin d'essai/.test(f) && /À vérifier/.test(f) && /Fenêtre : \d{2}:\d{2}–\d{2}:\d{2}/.test(f) && !/Aucune alerte connue/.test(f), f.slice(0, 300));
  await page.reload(); await page.evaluate(() => { location.hash = "#profil"; }); await page.waitForSelector("text=Mon coin d'essai");
  await page.click(`[aria-label="Retirer Mon coin d'essai"]`); t("SPOT-06 : retrait confirmé dans la page", await page.evaluate(() => document.activeElement?.textContent) === "Garder"); await page.click(".danger-v3 >> text=Retirer"); await page.waitForTimeout(200);
  t("SPOT-06 : spot retiré de l'appareil", !/Mon coin d'essai/.test(await texte(page)));
  t("SPOT-06 : aucun tiers, aucune erreur", tiers.length === 0 && erreurs.length === 0, [...tiers, ...erreurs].join(" | "));
  await ctx.close();
}

// 3. Position de l'appareil (Brest) : journée réelle, à 320 × 568 et 390 × 844 (T-AFF-11, T-AFF-07).
for (const [nom, vue] of [["320 × 568", { width: 320, height: 568 }], ["390 × 844", { width: 390, height: 844 }], ["bureau", { width: 1280, height: 800 }]]) {
  const { ctx, page, tiers, erreurs } = await ouvrir(vue, { geo: true });
  await page.click(".place6-f");
  await page.click("text=Me géolocaliser");
  await page.waitForSelector("article.rc", { timeout: 20000 });
  await page.waitForTimeout(300);
  const tx = await texte(page);
  const premier = await page.$("article.rc:not(.nv)");
  if (premier) {
    const r = await page.$eval("article.rc .badge", (e) => { const b = e.getBoundingClientRect(); return b.bottom <= innerHeight; });
    t(`T-AFF-11 ${nom} : spot n° 1 et son libellé de sécurité visibles sans défiler`, r);
  } else {
    // Décision de Félix (11 déc. 2026) : Top vide → 3 cartes « Sécurité non vérifiée » (devenue « Sécurité à vérifier », Félix, 25 déc. 2026), chacune avec ce qui n'est pas vérifié.
    const nv = await page.$$eval("article.rc.nv", (l) => l.map((e) => e.textContent));
    t(`T-AFF-07 ${nom} : Top vide : « Aucun spot vérifié », 5 cartes « À vérifier » avec leur raison`, /Aucun spot vérifié aujourd'hui/.test(tx) && nv.length === 5 && nv.every((x) => /À vérifier : \S/.test(x) && !/Non vérifié/.test(x)), String(nv.length));
    const h1 = await page.$eval("h1", (e) => { const b = e.getBoundingClientRect(); return b.bottom <= innerHeight && !/\d{2}:\d{2}/.test(e.textContent); });
    t(`T-AFF-11 ${nom} : phrase de synthèse visible sans défiler, sans heure promise`, h1);
  }
  t(`AC-UX-05, T-AFF-04 ${nom} : aucun terme interdit à l'écran`, termesInterdits(tx).length === 0, termesInterdits(tx).join());
  t(`AC-UX-08 ${nom} : chaque photo marquée « Illustration »`, (await page.$$eval("img[src*='/photos/']", (l) => l.length)) <= (tx.match(/Illustration/g) || []).length);
  t(`${nom} : aucun défilement horizontal`, await sansDefilementHorizontal(page));
  t(`${nom} : vigilance « non lue » écrite, jamais « aucune vigilance »`, /Vigilance non lue/.test(tx) && !/aucune vigilance/i.test(tx));
  t(`${nom} : source et âge de la météo écrits`, /Météo : Open-Meteo \(AROME\), il y a \d+ min/.test(tx), tx.match(/Météo[^\n]*/)?.[0]);
  t(`${nom} : aucun tiers, aucune erreur`, tiers.length === 0 && erreurs.length === 0, [...tiers, ...erreurs].join(" | "));
  if (CAP) { fs.mkdirSync(CAP, { recursive: true }); await page.screenshot({ path: path.join(CAP, `home-${vue.width}.png`), fullPage: true }); }
  if (nom === "390 × 844") {
    // Fiche et « Pourquoi ? » depuis une carte de Home.
    const lien = await page.$("article.rc .rc-name a");
    const id = await lien.getAttribute("href");
    await lien.click();
    await page.waitForSelector("text=Pourquoi ?");
    const fx = await texte(page);
    t("fiche : sécurité, Favorabilité, Confiance « ne change pas le rang », fenêtre, route", /Favorabilité/.test(fx) && /ne change pas le rang/.test(fx) && /Fenêtre/.test(fx) && /Route/.test(fx), id);
    await page.click("text=Pourquoi ?");
    if (CAP) await page.screenshot({ path: path.join(CAP, "fiche-390.png"), fullPage: true });
    t("« Pourquoi ? » : créneau, sécurité, critères, calcul, non évalués", /créneau retenu/.test(await texte(page)) && /non évalués/.test(await texte(page)));
    // Fiche complète (reprise de conformité, 11 déc. 2026) : toutes les rubriques ouvertes.
    await page.$$eval("details", (l) => l.forEach((d) => { d.open = true; }));
    const fiche = await page.evaluate(() => ({
      phases: [...document.querySelectorAll(".maree-phase")].map((e) => [e.dataset.phase, e.textContent]),
      fenetres: [...document.querySelectorAll(".fenetre-fiche")].map((e) => e.textContent),
      ind: [...document.querySelectorAll(".ind-v3 li")].map((e) => e.textContent),
      etapes: [...document.querySelectorAll(".pourquoi-v3 li")].map((e) => [e.dataset.etape, e.textContent]),
      regles: [...document.querySelectorAll(".regle-v3")].map((e) => e.textContent) }));
    t("T-FIC-01 : fiche : approche de chaque moment de la marée affichée, ou « non documentée »", fiche.phases.map((x) => x[0]).join() === "basse,montante,haute,descendante" && fiche.phases.every(([, x]) => x.length > 15));
    t("T-FIC-01, T-FIC-02 : fenêtres de la fiche avec leur statut, ou « Fenêtre non déterminable » et sa raison", fiche.fenetres.length > 0 && fiche.fenetres.every((x) => /\((vérifié|déduit)/.test(x) || /^Fenêtre non déterminable : \S/.test(x)), fiche.fenetres.join(" | "));
    const courbe = await page.$eval("svg.courbe-maree", (e) => e.getAttribute("aria-label")).catch(() => "");
    t("SPOT-09 : courbe de marée du jour : pleine et basse mer avec l'heure et le coefficient, nuit, « maintenant », heures favorables écrites", /pleine mer \d{2}:\d{2}, coefficient \d+/.test(courbe) && /basse mer \d{2}:\d{2}/.test(courbe) && /Heures favorables : /.test(courbe)
      && /maintenant \(trait pointillé\)/.test(await page.textContent(".courbe-lu")) && /Port de référence : \S/.test(await texte(page)), courbe);
    t("SPOT-09 : indicateurs du jour : vent, vagues, ciel, eau", ["Vent", "Vagues", "Ciel", "Eau"].every((k) => fiche.ind.some((x) => x.startsWith(`${k} : `))), fiche.ind.map((x) => x.split(" :")[0]).join());
    t("AC-P3-02 : chaque indicateur du jour porte sa source et son heure", fiche.ind.length >= 3 && fiche.ind.filter((x) => !/calculée sur l'appareil/.test(x)).every((x) => /Open-Meteo[^,]*,? ?(\([^)]*\))?,? reçue à \d{2}:\d{2}/.test(x)), fiche.ind.join(" | "));
    const ordre = fiche.etapes.map((x) => x[0]).filter((x, i, a) => a[i - 1] !== x);
    t("T-FIC-04, AC-P3-05 : « Pourquoi ? » dans l'ordre du contrat (règle, sécurité, fenêtre, présence, critères, manquants, note, Confiance, rang, alternatives)", ordre.join() === "regle,securite,fenetre,presence,critere,manquants,publication,confiance,rang,alternatives", ordre.join());
    t("T-FIC-04 : aucune part de la note attribuée à un critère non calculé", fiche.etapes.filter(([e]) => e === "critere").every(([, x]) => /: \d+(,\d)? \/ \d+ —/.test(x)) && !/inconnu[^)]*\d+ \/ /.test(fiche.etapes.find(([e]) => e === "manquants")?.[1] ?? ""));
    t("T-FIC-03, AC-P3-03 : chaque règle affichée porte sa source et sa date", fiche.regles.length > 0 && fiche.regles.every((x) => /source : \S/.test(x) && / le \d{1,2} \S+ \d{4}/.test(x)), fiche.regles[0]);
    // Comparaison (P6, T-CMP-01) depuis la fiche : tableau des deux spots, écart ou « Avantage non établi » et sa raison.
    const urlFiche = page.url();
    await page.click("a.btn >> text=Comparer"); await page.waitForSelector(".comparer-v3 table.cmp"); await page.waitForFunction(() => /15,0 km/.test(document.querySelector(".comparer-v3 tbody")?.textContent ?? ""), null, { timeout: 10000 }).catch(() => null); // itinéraires reçus l'un après l'autre
    const cmp = await page.evaluate(() => ({ cols: document.querySelectorAll(".comparer-v3 thead th").length, lignes: [...document.querySelectorAll(".comparer-v3 tbody th")].map((e) => e.textContent).join(), corps: document.querySelector(".comparer-v3 tbody")?.textContent ?? "", res: document.querySelector(".cmp-res")?.textContent ?? "" }));
    t("T-CMP-01, AC-P6-01, AC-P6-02 : comparaison depuis la fiche : sécurité, Favorabilité, Confiance, horaires, vent pendant la fenêtre, route, kilomètres, réglementation, raison du rang ; écart ou « Avantage non établi » avec sa raison, sans verdict", cmp.cols === 3 && /^Sécurité,Favorabilité,Confiance,Horaires,Vent pendant la fenêtre,Route,Kilomètres,Réglementation,Raison du rang,À vérifier$/.test(cmp.lignes) && /\d nœuds de NO, rafales 12/.test(cmp.corps) && /15,0 km/.test(cmp.corps) && /bar 42 cm · \d par jour au plus · règle locale/.test(cmp.corps) && /Ce qui le distingue|Son point fort|Le plus proche/.test(cmp.corps)
      && (/min de route pour [+−]\d+ points de Favorabilité/.test(cmp.res) || /Avantage non établi\S/.test(cmp.res)) && !/vaut le détour|recommandé :/i.test(cmp.res), JSON.stringify(cmp));
    t("AC-UX-05, T-AFF-04 comparaison : aucun terme interdit", termesInterdits(await texte(page)).length === 0, termesInterdits(await texte(page)).join());
    await page.goto(urlFiche); await page.waitForSelector("text=Pourquoi ?");
    await page.$$eval("details", (l) => l.forEach((d) => { d.open = true; }));
    t("AC-UX-05, T-AFF-04 fiche : aucun terme interdit, toutes rubriques ouvertes", termesInterdits(await texte(page)).length === 0, termesInterdits(await texte(page)).join());
    await page.goto(`${BASE}#spot=inconnu-xyz`);
    await page.waitForSelector("text=Spot introuvable");
    t("ancre d'un spot inconnu : « Spot introuvable », jamais un autre spot", true);
  }
  await ctx.close();
}

/** Position de l'appareil (Brest), puis l'onglet demandé. */
async function geolocaliser(page) {
  // Permission accordée : la position est prise à l'ouverture, sans rien toucher (P11-POS, Félix, 26 déc. 2026, 12 h 00) ; « Me géolocaliser » seulement à défaut.
  // (Le chemin du toucher reste éprouvé à part : POS-01, POS-05 et tests/position-v3.mjs.) La puce est tout de même touchée, puis la feuille refermée :
  // ce premier geste lit les écrans d'avance (main.jsx), comme le faisait le toucher de « Me géolocaliser » ; l'horloge du passage n'est pas avancée.
  if (await page.waitForFunction(() => /automatique/.test(document.querySelector(".place6-f")?.getAttribute("aria-label") ?? ""), null, { timeout: 5000 }).then(() => true, () => false)) {
    await page.click(".place6-f"); await page.waitForSelector('[role="dialog"]'); await page.click('[role="dialog"] [aria-label="Fermer"]'); await page.waitForSelector('[role="dialog"]', { state: "detached" });
    return;
  }
  await page.click(".place6-f");
  await page.click("text=Me géolocaliser");
}

// 4 ter. Jours (C-04) et haut de Home (UX-09, prototype validé HomeTop) : Aujourd'hui, Demain, 7 jours, choix gardé
// entre les onglets ; mode actif marqué ; en faisant défiler, bande fixe resserrée (mode, lieu, jour).
{
  const { ctx, page, erreurs } = await ouvrir({ width: 390, height: 844 }, { geo: true });
  await geolocaliser(page);
  await page.waitForSelector("article.rc", { timeout: 20000 });
  t("UX-05 : la carte du mode actif (Shore) est marquée comme choisie", await page.$eval('a.modecard6[aria-current="page"]', (e) => /Shore/.test(e.textContent) && getComputedStyle(e).borderTopWidth !== "0px"));
  const presse = () => page.$$eval(".days6 .chip6", (l) => l.map((e) => `${e.textContent}:${e.getAttribute("aria-pressed")}`).join());
  t("C-04 : Aujourd'hui, Demain, 7 jours ; Aujourd'hui choisi au départ", await presse() === "Aujourd'hui:true,Demain:false,7 jours:false");
  await page.click(".days6 >> text=Demain"); await page.waitForTimeout(400);
  const h1 = await page.textContent("h1");
  t("C-04 : Demain recalcule la journée du lendemain (phrase et liste)", /demain/.test(h1) || /Meilleur créneau vérifié/.test(h1), h1);
  await page.evaluate(() => { location.hash = "carte"; }); await page.waitForTimeout(300); await page.evaluate(() => { location.hash = "home"; }); await page.waitForTimeout(300);
  t("C-04 : le choix du jour est gardé entre les onglets", /Demain:true/.test(await presse()));
  await page.click(".days6 >> text=7 jours"); await page.waitForSelector(".semaine-v3 .jour-v3", { timeout: 20000 });
  const jours = await page.$$eval(".semaine-v3 .jour-v3", (l) => l.map((e) => e.textContent));
  t("C-04 : 7 jours : une ligne par jour ; au-delà de la prévision reçue, « Prévision non disponible », jamais une note inventée", jours.length === 7 && /^Aujourd'hui/.test(jours[0]) && /^Demain/.test(jours[1])
    && jours.some((x) => /Prévision non disponible/.test(x)) && jours.every((x) => /Prévision non disponible|Aucun spot vérifié|\d{2}:\d{2}/.test(x)), jours.join(" | "));
  await page.click(".days6 >> text=Aujourd'hui"); await page.waitForTimeout(300);
  await page.evaluate(() => scrollTo(0, 900)); await page.waitForTimeout(500);
  const barre = await page.evaluate(() => { const b = document.querySelector(".hbar6"); const r = b?.getBoundingClientRect(); return !!b && b.classList.contains("on") && r.top >= -1 && r.bottom <= 120 && /Shore/.test(b.textContent) && /Brest/.test(b.textContent) && /Aujourd'hui/.test(b.textContent); });
  t("UX-09 : en faisant défiler, la partie haute reste fixe, resserrée (mode, lieu, jour)", barre);
  await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(400);
  t("UX-09 : en remontant, la bande resserrée disparaît", !(await page.$eval(".hbar6", (e) => e.classList.contains("on"))));
  t("jours et haut de Home : aucune erreur", erreurs.length === 0, erreurs.join(" | "));
  await ctx.close();
}

// 4 quater. Profil (PRO-01, PRO-03, T-PRO-01) : pêcheur, ordre des onglets, photo de fond, thème, mode plein soleil, gardés
// après rechargement.
{
  const { ctx, page, erreurs } = await ouvrir({ width: 390, height: 844 }, { scheme: "light", hash: "#profil" });
  await page.waitForSelector(".champ-v3");
  await page.fill(".champ-v3", "Pêcheur d'essai");
  await page.selectOption(".sel-theme", "sombre");
  const photo = await page.$$eval(".sel-photo option", (l) => l[2]?.value);
  await page.selectOption(".sel-photo", photo);
  await page.click('[aria-label="Monter Journal"]');
  await page.reload(); await page.waitForSelector(".champ-v3");
  const apres = await page.evaluate(() => ({ nom: document.querySelector(".champ-v3").value, theme: document.documentElement.getAttribute("data-theme"),
    selects: [...document.querySelectorAll(".screen select")].map((x) => x.value), ordre: [...document.querySelectorAll('[aria-label="Ordre des onglets"] b')].map((b) => b.textContent).join() }));
  t("T-PRO-01, PRO-03 : pêcheur, thème, photo de fond et ordre des onglets gardés après rechargement", apres.nom === "Pêcheur d'essai" && apres.theme === "dark" && apres.selects[0] === "sombre" && apres.selects[1] === photo && /Journal,Profil|Profil,Journal/.test(apres.ordre) && apres.ordre.indexOf("Journal") < apres.ordre.indexOf("Grammage"), JSON.stringify(apres));
  await page.evaluate(() => { location.hash = "home"; }); await page.waitForTimeout(300);
  t("PRO-03 : la photo choisie est celle de Home, marquée « Illustration »", await page.$$eval(".heroc6 img", (l, id) => l.some((i) => (i.currentSrc || i.src).includes(id)), photo) && /Illustration/.test(await page.textContent(".heroc6")));
  await page.evaluate(() => { location.hash = "profil"; }); await page.waitForSelector(".champ-v3");
  await page.check(".soleil input"); await page.reload(); await page.waitForSelector(".champ-v3");
  t("T-PRO-01 : mode plein soleil gardé après rechargement (thème clair imposé)", await page.isChecked(".soleil input") && await page.evaluate(() => document.documentElement.hasAttribute("data-soleil") && document.documentElement.getAttribute("data-theme") === "light"));
  t("Profil : aucune erreur", erreurs.length === 0, erreurs.join(" | "));
  await ctx.close();
}

// 4 bis. Sécurité au premier écran de la fiche (SEC-04, AC-P3-01) ; hors ligne signalé sur chaque écran avec l'heure des
// dernières données, et au-delà de 12 h la sécurité « à vérifier » (AC-P13-01, AC-P13-04, T-OFF-01, PT9-14, PT9-01).
{
  const { ctx, page, erreurs } = await ouvrir({ width: 320, height: 568 }, { geo: true, horloge: true });
  await geolocaliser(page);
  await page.waitForSelector("article.rc", { timeout: 20000 });
  const href = await page.$eval("article.rc .rc-name a", (e) => e.getAttribute("href"));
  await page.evaluate((h) => { location.hash = h; }, href.replace(/^.*#/, ""));
  await page.waitForSelector("text=Pourquoi ?");
  const sec = await page.evaluate(() => {
    const st = document.querySelector("#contenu .badge"), fav = [...document.querySelectorAll("#contenu .lbl")].find((e) => /Favorabilité/.test(e.textContent));
    const b = st?.getBoundingClientRect(), raisons = [...document.querySelectorAll("#contenu ul.list li")].filter((li) => !li.closest("details"));
    return { visible: !!b && b.top >= 0 && b.bottom <= innerHeight, avant: !!st && !!fav && (st.compareDocumentPosition(fav) & Node.DOCUMENT_POSITION_FOLLOWING) > 0,
      replie: !!st?.closest("details"), raisons: raisons.length, raisonsVisibles: raisons.every((li) => { const r = li.getBoundingClientRect(); return r.height > 0; }) };
  });
  t("SEC-04, AC-P3-01 : fiche à 320 × 568 : sécurité et ses raisons au premier écran, avant la Favorabilité, jamais repliées", sec.visible && sec.avant && !sec.replie && sec.raisonsVisibles, JSON.stringify(sec));
  await ctx.setOffline(true);
  await page.waitForTimeout(200);
  const ecrans = {};
  for (const h of [href.replace(/^.*#/, ""), "home", "carte", "meteo", "journal", "profil"]) {
    await page.evaluate((x) => { location.hash = x; }, h); await page.waitForTimeout(250);
    ecrans[h.split("=")[0]] = await page.evaluate(() => { const e = document.querySelector(".horsligne6"); const r = e?.getBoundingClientRect(); return !!e && r.top >= 0 && r.bottom <= innerHeight && /Hors ligne : données de \d{2}:\d{2}/.test(e.textContent); });
  }
  t("AC-P13-01, AC-P13-04, T-OFF-01 : hors ligne, « Hors ligne : données de HH:MM » visible sur chaque écran (fiche, Home, Carte, Météo, Journal, Profil)", Object.values(ecrans).every(Boolean), JSON.stringify(ecrans));
  await page.evaluate(() => { location.hash = "home"; });
  await page.clock.fastForward("13:00:00");
  // P12-B11 (contrôle instable du 31 déc. 2026) : la journée d'après les 13 h est attendue sur Home avant d'ouvrir la fiche. Sans cela, « aucun spot
  // vérifié proposé » pouvait être vrai d'une Home encore vide (rien de montré), et la fiche était ouverte pendant le calcul de Home. Home doit
  // montrer ses cartes, toutes « à vérifier » (preuve plus forte qu'avant : des spots proposés, aucun vérifié).
  const homePrete = await page.waitForFunction(() => document.querySelectorAll("article.rc").length > 0 && !document.querySelector("[aria-busy=true]") && !document.querySelector("[data-pret]")?.hasAttribute("data-mise-a-jour"), null, { timeout: 30000 }).then(() => true, () => false);
  const tx = await texte(page);
  t("AC-P13-04, PT9-01 : hors ligne depuis plus de 12 h : sécurité « à vérifier », des spots proposés, aucun vérifié", homePrete && /plus de 12 h : sécurité « à vérifier »/.test(tx) && (await page.$$("article.rc")).length > 0 && (await page.$$("article.rc:not(.nv)")).length === 0, `${homePrete ? "" : `Home sans cartes après 30 s (${JSON.stringify(await sonde(page).catch((e) => ({ erreur: String(e) })))}) ; `}${tx.match(/Hors ligne[^\n]*/)?.[0]}`);
  // Ce que l'écran attend, écrit sur la page pour la sonde (session 6 de la phase 12) : vide quand la journée est là.
  if (homePrete) t("AC-P13-04 : journée affichée, l'écran n'attend plus rien (attente écrite sur la page, lue par la sonde)", (await page.evaluate(() => document.documentElement.getAttribute("data-attente"))) === "");
  await page.evaluate((h) => { location.hash = h; }, href.replace(/^.*#/, ""));
  const pourquoi = await page.waitForFunction(() => !!document.querySelector(".fiche-v3:not([aria-busy])") && /Pourquoi \?/.test(document.querySelector("main")?.innerText ?? ""), null, { timeout: 30000 }).then(() => true, () => false);
  // Sans « Pourquoi ? » : l'état de la page est écrit, et le contrôle échoue au lieu d'arrêter la suite (CI du 30 déc. 2026, arrêt intermittent).
  if (!pourquoi) { const etat = await page.evaluate(() => ({ adresse: location.hash, ecran: document.documentElement.dataset.ecran ?? null, fiche: !!document.querySelector(".fiche-v3"), occupee: document.querySelector(".fiche-v3")?.getAttribute("aria-busy") ?? null, texte: (document.querySelector("main")?.innerText ?? "").replace(/\s+/g, " ").slice(0, 400) })); t("AC-P13-04 : hors ligne depuis plus de 12 h, la fiche ouverte montre « Pourquoi ? »", false, JSON.stringify({ ...etat, sonde: await sonde(page).catch((e) => ({ erreur: String(e) })) })); }
  else await page.click("text=Pourquoi ?");
  if (pourquoi) t("AC-P13-04, T-MOT-17 : après 12 h sans réseau, la fiche dit « prévision trop ancienne » (à vérifier)", /prévision trop ancienne \(1[3-4] h\)/i.test(await texte(page)), (await texte(page)).match(/Sécurité[^\n]*/)?.[0]);
  await ctx.setOffline(false);
  await page.waitForTimeout(200);
  t("de retour en ligne : le bandeau disparaît", !(await page.$(".horsligne6")));
  t("hors ligne : aucune erreur", erreurs.length === 0, erreurs.join(" | "));
  await ctx.close();
}

// 5. Carte (P4) : pastilles, groupes, filtres et compteurs, bulle, fond attribué, hors ligne (MAP-01 à 05, MAP-08, C-20 à C-25,
// AC-UX-10, T-AFF-09, T-MAP-01, T-RTE-04, REC-07).
for (const [nom, vue] of [["390 × 844", { width: 390, height: 844 }], ["320 × 568", { width: 320, height: 568 }], ["bureau", { width: 1280, height: 800 }]]) {
  const { ctx, page, tiers, erreurs, tuiles } = await ouvrir(vue, { geo: true, hash: "#carte" });
  await geolocaliser(page);
  await page.waitForSelector(".carte-v3 .ring", { timeout: 20000 });
  await page.waitForTimeout(600);
  const tx = await texte(page);
  // MAP-01 : position et spots visibles sans geste.
  const vis = await page.evaluate(() => { const r = (e) => { const b = e.getBoundingClientRect(); return b.left >= 0 && b.right <= innerWidth && b.top >= 0 && b.bottom <= innerHeight; };
    const ref = document.querySelector(".ref6"); return { ref: !!ref && r(ref), rings: [...document.querySelectorAll(".mk6 .ring")].filter(r).length }; });
  t(`MAP-01 ${nom} : position active et pastilles visibles sans geste`, vis.ref && vis.rings > 0, JSON.stringify(vis));
  const pied = await page.evaluate(() => { const a = document.querySelector(".carte-v3 .attrib"), b = a?.getBoundingClientRect(), l = document.querySelector(".lg-btn")?.getBoundingClientRect(); return { t: a?.textContent ?? "", vu: !!b && b.top >= 0 && b.bottom <= innerHeight && b.left >= 0 && b.right <= innerWidth, sousLegende: !!l && !!b && !(l.bottom > b.top + 1 && l.top < b.bottom && l.left < b.right && l.right > b.left) }; });
  t(`CT-79 Carte ${nom} : le pied donne la source et l'âge de la météo des notes, lisible, sans toucher la légende`, /^Notes : météo Open-Meteo \(AROME\), il y a \d+ min · Fond : Plan IGN/.test(pied.t) && pied.vu && pied.sousLegende, JSON.stringify(pied));
  // MAP-04, C-24 : chaque compteur égale le nombre de spots qu'il montre (pastilles seules et membres des groupes).
  for (const [i, f] of ["Tous", "Favorables"].entries()) {
    await page.click(`.chip6:nth-child(${i + 1})`, { force: true });
    await page.waitForTimeout(150);
    const r = await page.evaluate(() => {
      const c = Number(document.querySelector('.chip6[aria-pressed="true"] b').textContent);
      const seuls = document.querySelectorAll(".mk6 .ring:not(.cluster)").length, grp = [...document.querySelectorAll(".mk6 .ring.cluster")].reduce((s, e) => s + e.dataset.groupe.split("+").length, 0);
      return { c, n: seuls + grp };
    });
    // Pastilles hors de l'écran : non dessinées ; le cadrage montre tous les spots du filtre, donc l'égalité est exacte.
    t(`MAP-04, AC-P4-01 ${nom} : filtre « ${f} » : compteur ${r.c} = spots montrés ${r.n}`, r.c === r.n, JSON.stringify(r));
  }
  await page.click(".chip6:nth-child(1)", { force: true });
  // D-11 : zones de toucher de 48 px, sans chevauchement.
  const zones = await page.evaluate(() => [...document.querySelectorAll(".mk6 .ring")].map((e) => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; }));
  const chev = zones.some((a, i) => zones.some((b, j) => j > i && a[0] < b[2] - 0.5 && b[0] < a[2] - 0.5 && a[1] < b[3] - 0.5 && b[1] < a[3] - 0.5));
  t(`D-11 ${nom} : pastilles de 48 px au moins, sans chevauchement`, zones.every((z) => z[2] - z[0] >= 47.9 && z[3] - z[1] >= 47.9) && !chev);
  // Noms des spots à côté des pastilles (prototype validé, maquette Carte) : lisibles, sans chevauchement (MAP-03).
  // Mesurés sur la carte posée : pastilles et noms inchangés sur deux lectures à 300 ms d'écart (CT-73 : un échec isolé, non reproduit à la même
  // heure ni sous charge ; un cadrage encore en mouvement après le retour au filtre « Tous » est la cause plausible, INFÉRÉ).
  let posee = 0; // la carte doit se poser : un cadrage qui oscille est un défaut, signalé
  for (let k = 0, avant = ""; k < 20 && posee < 2; k++) { await page.waitForTimeout(300); const ici = await page.evaluate(() => [...document.querySelectorAll(".carte-v3 .mk6 .ring")].map((e) => { const b = e.getBoundingClientRect(); return `${Math.round(b.left)},${Math.round(b.top)},${e.querySelector(".nm")?.textContent ?? ""}`; }).join("|")); posee = ici === avant ? posee + 1 : 0; avant = ici; }
  const noms = await page.evaluate(() => {
    const r = (e) => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; };
    const n = [...document.querySelectorAll(".carte-v3 .ring .nm")].map(r), p = [...document.querySelectorAll(".carte-v3 .mk6 .ring")].map(r);
    const inter = (a, b) => a[0] < b[2] - 0.5 && a[2] > b[0] + 0.5 && a[1] < b[3] - 0.5 && a[3] > b[1] + 0.5;
    const notes = [...document.querySelectorAll(".carte-v3 .mk6 .ring")].map((e) => ({ n: parseInt(e.querySelector(".v")?.textContent ?? "", 10) || 0, nom: !!e.querySelector(".nm") })), haut = Math.max(...notes.map((x) => x.n));
    const ko = notes.some((x) => x.n === haut && x.nom) ? null : [...document.querySelectorAll(".carte-v3 .mk6 .ring")].filter((e) => (parseInt(e.querySelector(".v")?.textContent ?? "", 10) || 0) === haut).map((e) => `${e.getAttribute("aria-label")?.slice(0, 60)} @${JSON.stringify(r(e).map(Math.round))}`);
    return { mieux: notes.some((x) => x.n === haut && x.nom), ...(ko ? { haut, ko, heure: new Date(Date.now()).toISOString() } : {}), n: n.length, chev: n.some((a, i) => n.some((b, j) => i !== j && inter(a, b)) || p.some((b) => inter(a, b))), dehors: n.some((a) => a[0] < 0 || a[2] > innerWidth) };
  });
  t(`Carte ${nom} : noms des spots à côté des pastilles, le mieux noté compris, sans chevauchement ni débordement, sur la carte posée (MAP-03)`, noms.n >= (nom === "bureau" ? 6 : nom === "390 × 844" ? 2 : 1) && noms.mieux && !noms.chev && !noms.dehors && posee >= 2, JSON.stringify({ ...noms, posee }));
  // T-MAP-01 : attribution visible ; seules des tuiles Plan IGN de la vue, aucun préchargement.
  const attrib = await page.$eval(".attrib", (e) => { const b = e.getBoundingClientRect(); return { t: e.textContent, ok: b.width > 0 && b.bottom <= innerHeight && b.right <= innerWidth && parseFloat(getComputedStyle(e).fontSize) >= 12 }; });
  t(`T-MAP-01 ${nom} : attribution « Plan IGN » visible et lisible`, /Plan IGN/.test(attrib.t) && attrib.ok, JSON.stringify(attrib));
  // Au zoom affiché, chaque tuile demandée est dans la vue ; à chaque autre zoom (vue de la position, avant le cadrage sur
  // les spots), pas plus de tuiles qu'un écran n'en contient : aucun préchargement.
  const [zA, x0, x1, y0, y1] = (await page.getAttribute(".map6", "data-tuiles")).split(",").map(Number);
  const tq = tuiles.map((u) => { const q = new URL(u).searchParams; return { z: Number(q.get("TILEMATRIX")), x: Number(q.get("TILECOL")), y: Number(q.get("TILEROW")) }; });
  const maxTuiles = (Math.ceil(vue.width / 256) + 1) * (Math.ceil(vue.height / 256) + 1);
  // Une tuile d'une vue déjà montrée au même zoom (la carte se recadre quand d'autres spots arrivent) n'est pas un préchargement : chaque vue est relevée.
  const vuesVues = (await page.evaluate(() => /** @type {any} */ (window).__vues)).map((v) => v.split(",").map(Number)).concat([[zA, x0, x1, y0, y1]]), dansUneVue = (q) => vuesVues.some((v) => q.z === v[0] && q.x >= v[1] && q.x <= v[2] && q.y >= v[3] && q.y <= v[4]);
  const horsVue = tq.filter((q) => q.z === zA && !dansUneVue(q));
  // Autres zooms : vues passées (position, puis cadrage), deux écrans au plus chacun ; la machine de CI peut en compter deux.
  const parZ = Object.entries(tq.reduce((a, q) => ({ ...a, [q.z]: (a[q.z] ?? 0) + 1 }), {})).filter(([z]) => Number(z) !== zA).map(([, n]) => n);
  t(`T-MAP-01 ${nom} : tuiles Plan IGN de la vue seulement, aucun préchargement`, tq.some((q) => q.z === zA) && horsVue.length === 0 && parZ.every((n) => n <= 2 * maxTuiles), `${tq.length} tuiles, ${horsVue.length} hors de la vue, autres zooms ${parZ}, ${2 * maxTuiles} au plus chacun`);
  t(`AC-UX-05, T-AFF-04 ${nom} : aucun terme interdit sur la Carte`, termesInterdits(tx).length === 0, termesInterdits(tx).join());
  t(`${nom} Carte : aucun défilement horizontal`, await sansDefilementHorizontal(page));
  if (CAP) await page.screenshot({ path: path.join(CAP, `carte-${vue.width}.png`) });
  if (nom === "390 × 844") {
    // T-AFF-09, AC-UX-10 : à chaque zoom de 9 à 13, chaque spot est atteint par sa pastille (sous le doigt) ou en un toucher
    // de plus (groupe déplié) ; le toucher ouvre la bulle de ce spot, d'aucun autre.
    const tous = await page.evaluate(() => [...document.querySelectorAll(".mk6 .ring")].flatMap((e) => e.dataset.spot ? [e.dataset.spot] : e.dataset.groupe.split("+")));
    let zOk = 0, zTot = 0, parGroupe = 0, reessais = 0; const manque = [];
    for (const z of [9, 10, 11, 12, 13]) {
      for (let k = 0; k < 8 && Number(await page.getAttribute(".map6", "data-zoom")) !== z; k++) {
        await page.click(Number(await page.getAttribute(".map6", "data-zoom")) < z ? '[aria-label="Zoomer"]' : '[aria-label="Dézoomer"]', { force: true });
        await page.waitForTimeout(350);
      }
      for (const id of tous) {
        // Spot touché sous le doigt, au centre de sa pastille ou de son groupe.
        const r = await page.evaluate((id) => {
          const pas = (sel) => { const e = document.querySelector(sel); if (!e) return null; const b = e.getBoundingClientRect(); const x = (b.left + b.right) / 2, y = (b.top + b.bottom) / 2;
            if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return { horsVue: true }; // au bord : atteint en déplaçant la carte
            const h = document.elementFromPoint(x, y);
            if (h && e.contains(h)) return { x, y };
            // Sous l'en-tête, les boutons ou la légende : atteint en déplaçant la carte ; sous une autre pastille : défaut.
            return h && h.closest(".top6, .ctl6, .legend6, .hdr6, .navwrap, .attrib, .pop6") ? { horsVue: true } : { x, y, cache: true }; };
          const seul = pas(`.mk6 .ring[data-spot="${CSS.escape(id)}"]`);
          if (seul) return seul.horsVue ? seul : { seul };
          const g = [...document.querySelectorAll(".mk6 .ring.cluster")].find((e) => e.dataset.groupe.split("+").includes(id));
          if (!g) return { horsVue: true };
          const q = pas(`.mk6 .ring.cluster[data-groupe="${CSS.escape(g.dataset.groupe)}"]`);
          return q.horsVue ? q : { groupe: q };
        }, id);
        if (r.horsVue) continue; // hors de l'écran à ce zoom : atteint en déplaçant la carte (non compté)
        zTot++;
        const p = r.seul ?? r.groupe;
        if (!p || p.cache) { manque.push(`${id}@${z} caché`); continue; }
        if (r.groupe) { parGroupe++; continue; } // groupe sous le doigt : son ouverture est éprouvée plus bas, depuis le cadrage de départ
        await page.mouse.click(p.x, p.y);
        let titre = await page.waitForSelector(".pop6:not(.liste-v3) .pop6-t", { timeout: 2000 }).then((e) => e.textContent()).catch(() => null);
        // Machine chargée (registre 10 de la session 8, 2 janv. 2027 : « aberildut@9 → null », vert en CI et au passage seul) : la carte finissait
        // de se poser après le zoom et le toucher tombait pendant son rendu. Aucune bulle : le même spot est touché une seconde fois, au centre
        // relu de sa pastille ; la bulle doit alors être la sienne, d'aucun autre. Une bulle d'un autre spot reste un échec, sans second essai.
        // Session 10 (2 janv. 2027) : un spot déjà choisi par le premier toucher n'est plus touché une seconde fois (ce second toucher le
        // déchoisissait : « aucune bulle, choisi aucun » des registres 9 et 10 ne distinguait pas un toucher perdu d'une bulle lente, INFÉRÉ) ;
        // sa bulle est attendue. Le détail dit l'état relu avant le second essai.
        let avantReessai = "";
        if (titre === null) { await page.waitForTimeout(400);
          const q = await page.evaluate((id) => { const e = document.querySelector(`.mk6 .ring[data-spot="${CSS.escape(id)}"]`); if (!e) return null; const b = e.getBoundingClientRect(); return { x: (b.left + b.right) / 2, y: (b.top + b.bottom) / 2, choisi: e.getAttribute("aria-pressed") === "true", zoom: document.querySelector(".map6")?.getAttribute("data-zoom") }; }, id);
          avantReessai = q ? `relu : ${q.choisi ? "choisi" : "non choisi"}, zoom ${q.zoom}, centre ${Math.round(q.x)},${Math.round(q.y)}` : "relu : pastille non dessinée";
          if (q) { if (!q.choisi) await page.mouse.click(q.x, q.y); titre = await page.waitForSelector(".pop6:not(.liste-v3) .pop6-t", { timeout: 5000 }).then((e) => e.textContent()).catch(() => null); if (titre === NOMS[id]) reessais++; } }
        if (titre === NOMS[id]) zOk++; else manque.push(`${id}@${z} → ${titre} (${await page.evaluate(() => { const b = document.querySelector(".pop6"); return b ? `${b.className} : ${b.textContent?.slice(0, 60)}` : `aucune bulle, choisi ${document.querySelector(".mk6 .ring[aria-pressed='true'], .mk6 .ring.sel")?.getAttribute("data-spot") ?? "aucun"}`; })}${avantReessai ? ` ; ${avantReessai}` : ""})`);
        await page.keyboard.press("Escape");
        await page.waitForTimeout(30);
      }
    }
    t("T-AFF-09, AC-UX-10 : chaque spot visible sous le doigt, seul ou par son groupe, aux zooms 9 à 13 ; le toucher ouvre ce spot", zTot > 0 && zOk + parGroupe === zTot, `${zOk}+${parGroupe}/${zTot} (second toucher : ${reessais}) ${manque.slice(0, 6).join(" ; ")}`);
    // Groupes (C-22 ; Félix, 17 déc. 2026, 10 h 02) : depuis le cadrage de départ, chaque spot groupé est atteint en touchant son groupe : la carte zoome et le détache.
    const vue0 = async () => { await page.keyboard.press("Escape"); await page.click('[aria-label="Vue d\'ensemble"]', { force: true }); await page.waitForTimeout(500); };
    await vue0(); const z0 = Number(await page.getAttribute(".map6", "data-zoom")), G = await page.evaluate(() => [...document.querySelectorAll(".mk6 .ring.cluster")].map((e) => e.dataset.groupe.split("+"))), touchers = [], rates = [];
    for (const id of G.flat()) { const k = await atteindre(page, id); if (k < 1) { rates.push(id); await vue0(); continue; } touchers.push(k); const zz = Number(await page.getAttribute(".map6", "data-zoom")); if (k === 1 && zz <= z0 && !await page.$(".liste-v3")) rates.push(`${id} sans zoom`);
      await page.evaluate((x) => document.querySelector(`:is(.mk6, .liste-v3) .ring[data-spot="${x}"]`).click(), id); const ti = await page.waitForSelector(".pop6:not(.liste-v3) .pop6-t", { timeout: 2000 }).then((e) => e.textContent()).catch(() => null); if (ti !== NOMS[id]) rates.push(`${id} → ${ti}`); await vue0(); }
    touchers.sort((x, y) => x - y); console.log(`[bord-v3] groupes au départ : ${G.length}, ${touchers.length} spots groupés, atteints en ${touchers.join(" ")} touchers`);
    t("C-22, MAP-02, AC-UX-10 : toucher un groupe zoome et détache ses spots ; chacun est atteint, en trois touchers au plus (Félix, 17 déc. 2026, 10 h 02)", G.length > 0 && rates.length === 0 && touchers[touchers.length - 1] <= 3, `${touchers.join()} ${rates.slice(0, 6).join(" ; ")}`);
    t("MAP-02 : aucun trait de rappel, aucune pastille écartée : les têtes sont à leur vraie place", !await page.$(".lead6"));
    await vue0();
    // C-25, T-RTE-04 : bulle d'un spot sans point d'accès : « jusqu'au poste » ; avec accès : sans cette mention.
    // Spots pris seuls ou dans leurs groupes (CT-75 : à la vue d'ensemble, tous les spots peuvent être groupés ; le test cliquait alors « undefined »).
    const ids = (await page.evaluate(() => [...document.querySelectorAll(".mk6 .ring")].flatMap((e) => (e.dataset.spot ? [e.dataset.spot] : e.dataset.groupe.split("+"))))).slice(0, 12);
    const ouvrirSpot = async (id) => { if (await atteindre(page, id) < 0) return false; await page.evaluate((x) => document.querySelector(`:is(.mk6, .liste-v3) .ring[data-spot="${x}"]`).click(), id); return true; };
    let rte = 0, rteKo = [];
    for (const id of ids) {
      if (!await ouvrirSpot(id)) { rteKo.push(`${id} non atteint`); await vue0(); continue; }
      const b = await page.waitForSelector(".pop6:not(.liste-v3)").then((e) => e.textContent());
      if (/jusqu'au poste/.test(b) === SANS_ACCES.has(id) && /km à vol d'oiseau/.test(b)) rte++; else rteKo.push(id);
      await page.keyboard.press("Escape");
      if (await page.$(".pop6:not(.liste-v3)")) rteKo.push(`${id} : Échap ne ferme pas`);
      await vue0();
    }
    {
      t("CT-75 : la vue d'ensemble montre des spots, seuls ou groupés ; le premier s'ouvre", ids.length > 0 && await ouvrirSpot(ids[0]), JSON.stringify(ids));
      const b = await page.waitForSelector(".pop6:not(.liste-v3)").then((e) => e.evaluate((x) => [...x.querySelectorAll("li")].map((l) => l.innerText.replace(/\s+/g, " "))));
      t("T-MAP-03, AC-P4-03 : bulle : distance et temps, sorties et poissons du journal, meilleur moment, note ; rien d'autre", b.length === 4 && /min|inconnu/.test(b[0]) && /sortie.* · \d+ poisson/.test(b[1]) && /Meilleur moment|Fenêtre/.test(b[2]) && b[3].length > 0, JSON.stringify(b));
      const tr = await page.evaluate(() => ({ t: document.querySelector("#h-terrain")?.textContent ?? "", nom: document.querySelector(".pop6-t")?.textContent ?? "", l: [...document.querySelectorAll("[data-terrain]")].map((e) => ({ e: e.querySelector(".eff")?.innerText ?? "", r: /Règle générale/.test(e.textContent), n: /niveau \d/.test(e.textContent) })), tout: document.querySelector(".terrain6")?.innerText ?? "" }));
      t("MAP-09, AC-P4-05 : sous la Carte, le terrain du spot choisi : quatre effets en mots, chacun avec sa règle et son niveau ; fond, structures, profondeur dits ou « non documenté »", tr.t.includes(tr.nom) && tr.l.length === 4 && tr.l.every((x) => /Favorable|Défavorable|Neutre|Inconnu/.test(x.e) && x.r && x.n) && ["Milieu.", "Fond.", "Structures.", "Profondeur."].every((x) => tr.tout.includes(x)) && termesInterdits(tr.tout).length === 0, JSON.stringify(tr).slice(0, 300));
      await page.keyboard.press("Escape");
    }
    t("T-RTE-04, C-25 : bulle : « jusqu'au poste » si et seulement si l'accès manque ; distance à vol d'oiseau dite ; Échap ferme", ids.length > 0 && rte === ids.length && rteKo.length === 0, rteKo.join());
    // Décision de Félix (11 déc. 2026) : aucune mention « à vérifier » sur la carte ; « ! » seulement pour un danger avéré ;
    // la fiche d'un spot non vérifié dit ce qui n'a pas pu l'être (REC-07, modifiée).
    const txc = await texte(page);
    const bangs = await page.$$eval(".mk6 .ring .bang", (l) => l.length), barres = await page.$$eval(".mk6 .ring.nr, .mk6 .ring.danger", (l) => l.length);
    t("Carte : aucune mention « à vérifier », aucun ⚠ ; « ! » seulement sur un danger avéré", !/à vérifier/i.test(txc) && (await page.$$(".mk6 .ring.verify")).length === 0 && bangs === barres, `${bangs}/${barres}`);
    { // spot pris dans la liste de la vue d'ensemble, seul ou groupé (CT-75 : sans pastille seule, ce test était sauté sans le dire)
      const id = ids[0];
      await page.goto(`${BASE}#spot=${id}`);
      await page.waitForTimeout(300);
      if (await page.$(".place6-f")) await geolocaliser(page); // la position reste dans la page : la fiche peut s'ouvrir tout de suite
      await page.waitForSelector("text=Pourquoi ?", { timeout: 20000 });
      t("REC-07 : la fiche dit ce qui n'a pas pu être vérifié (sécurité « À vérifier » et sa raison)", /À vérifier|Aucune alerte connue|Non recommandé/.test(await texte(page)), id);
    }
    // Fiche : photo marquée « Illustration », pression, lune, leurres conseillés sans boîte (SPOT-05, SPOT-08, SPOT-09, T-LEU-03).
    {
      const f = await page.evaluate(() => ({ illus: document.querySelector(".photo-fiche figcaption")?.textContent, img: !!document.querySelector(".photo-fiche img"), ind: document.querySelector(".ind-v3")?.innerText ?? "", leu: document.querySelector(".leurres-v3")?.innerText ?? "", inertes: document.querySelectorAll(".leurres-v3 button, .leurres-v3 input").length, liens: document.querySelectorAll('.leurres-v3 a[href^="https://"]').length }));
      t("SPOT-08, AC-UX-08 : la photo de la fiche est marquée « Illustration »", f.img && f.illus === "Illustration", JSON.stringify(f.illus));
      t("SPOT-09 : pression et lune parmi les indicateurs du jour, avec leur source", /Pression : 1\s?018 hPa, stable — Open-Meteo/.test(f.ind) && /Lune : .*éclairée à \d+ % — calculée sur l'appareil/.test(f.ind), f.ind);
      t("SPOT-05, T-LEU-03 : leurres conseillés, sourcés ; ni place vide, ni bouton inerte, ni appel à saisir sa boîte", /Leurres conseillés/.test(f.leu) && f.liens > 0 && f.inertes === 0 && !/boîte|inventaire|Matériel/i.test(f.leu) && /niveau \d/.test(f.leu), f.leu.slice(0, 200));
    }
    // Dézoomer montre plus de spots (au-delà d'1 h), zoomer en montre moins.
    await page.goto(`${BASE}#carte`);
    await page.waitForTimeout(300);
    if (!(await page.$(".carte-v3 .ring"))) await geolocaliser(page);
    await page.waitForSelector(".carte-v3 .ring", { timeout: 20000 });
    await page.click('[aria-label="Vue d\'ensemble"]', { force: true });
    await page.waitForTimeout(400);
    const compte = () => page.$eval('.chip6[aria-pressed="true"] b', (e) => Number(e.textContent));
    const n0 = await compte();
    for (let k = 0; k < 3; k++) { await page.click('[aria-label="Dézoomer"]', { force: true }); await page.waitForTimeout(350); }
    const n1 = await compte();
    for (let k = 0; k < 5; k++) { await page.click('[aria-label="Zoomer"]', { force: true }); await page.waitForTimeout(350); }
    const n2 = await compte();
    t("Carte : dézoomer montre plus de spots (au-delà d'1 h), zoomer en montre moins ; compteur = spots de la vue", n1 > n0 && n2 < n1, `${n0} → ${n1} → ${n2}`);
    // Hors ligne : « carte indisponible hors ligne », aucune tuile demandée (MAP-05).
    await page.goto(`${BASE}#carte`);
    await geolocaliser(page);
    await page.waitForSelector(".carte-v3 .ring", { timeout: 20000 });
    await ctx.setOffline(true);
    await page.waitForTimeout(300);
    const avant = tuiles.length;
    await page.click('[aria-label="Zoomer"]', { force: true });
    await page.waitForTimeout(400);
    t("MAP-05 hors ligne : « Carte indisponible hors ligne », aucune tuile demandée", /Carte indisponible hors ligne/.test(await texte(page)) && tuiles.length === avant);
    await ctx.setOffline(false);
  }
  t(`${nom} Carte : aucun tiers, aucune erreur`, tiers.length === 0 && erreurs.length === 0, [...tiers, ...erreurs].join(" | "));
  await ctx.close();
}

// 5 bis. Météo, vue conditions (P5 ; MET-01, MET-03 à MET-05 ; AC-P5-01 à 04 ; T-ACC-04) : carte du vent, panneau, formule.
for (const [nom, vue, o] of /** @type {any} */ ([["390 × 844", { width: 390, height: 844 }, {}], ["320 × 568, mouvement réduit", { width: 320, height: 568 }, { reduit: true }], ["bureau, sombre", { width: 1280, height: 800 }, { scheme: "dark" }]])) {
  const { ctx, page, tiers, erreurs } = await ouvrir(vue, { geo: true, hash: "#meteo", ...o });
  const demandes = []; page.on("request", (r) => { if (r.url().startsWith("https://api.open-meteo.com/") && !/cloud_cover/.test(r.url())) demandes.push(r.url()); });
  await geolocaliser(page);
  await page.waitForSelector(".carte-v3 .ring", { timeout: 20000 });
  await page.waitForFunction(() => /Open-Meteo/.test(document.querySelector(".attrib")?.textContent ?? ""), null, { timeout: 15000 });
  await page.waitForTimeout(500);
  const image = () => page.$eval(".wind-parts", (c) => { const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let s = 0, n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) { n++; s = (s * 31 + d[i] + i) % 1e9; } return { n, s }; });
  const nappe = await page.$eval(".wind-field", (c) => { const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 200) n++; return n / (d.length / 4); });
  const i1 = await image(); await page.waitForTimeout(500); const i2 = await image();
  t(`MET-01 Météo ${nom} : nappe de vent sur toute la vue, traits visibles`, nappe > 0.95 && i1.n > 0, `${nappe.toFixed(2)} ${i1.n}`);
  t(`T-ACC-04, AC-P5-04 Météo ${nom} : ${o.reduit ? "mouvement réduit : image fixe sur 500 ms" : "vent animé"}`, o.reduit ? i1.s === i2.s : i1.s !== i2.s);
  if (!o.reduit) {
    await page.evaluate(() => Object.defineProperty(document, "hidden", { configurable: true, get: () => true }));
    await page.waitForTimeout(100);
    const c1 = await image(); await page.waitForTimeout(400); const c2 = await image();
    t(`T-ACC-04 Météo ${nom} : écran caché : animation en pause`, c1.s === c2.s);
    await page.evaluate(() => { delete document.hidden; });
  }
  t(`MET-03, PRV-03 Météo ${nom} : points demandés sur la grille seulement, 100 au plus, jamais la position de la personne`, demandes.length > 0 && demandes.every((u) => { const q = new URL(u).searchParams, la = q.get("latitude").split(",").map(Number); return la.length <= 50 && la.every((x) => Math.abs(x * 5 - Math.round(x * 5)) < 1e-6); }) && !demandes.some((u) => /48\.39/.test(u)), demandes[0]);
  let tx = await texte(page);
  t(`MET-04 Météo ${nom} : source, modèle et âge du vent écrits`, /Vent : Open-Meteo \(AROME\), il y a \d+ min/.test(tx));
  t(`MET-04 Météo ${nom} : résumé du lieu : vent, mer, eau, air, pression, pluie, soleil et vigilance`, /8 nœuds de NO, rafales 12/.test(tx) && /1\s?018 hPa, stable/.test(tx) && /10,4 °C/.test(tx) && /0,4 mm dans l'heure/.test(tx) && /lever \d{2}:\d{2}, coucher \d{2}:\d{2}/.test(tx) && /non lue : consulte vigilance/.test(tx) && !!(await page.$(".fig6 svg")));
  // Heure choisie : écrite, gardée d'un jour et d'un onglet à l'autre (MET-01).
  await page.focus("#h-vent"); await page.keyboard.press("Home"); for (let k = 0; k < 7; k++) await page.keyboard.press("ArrowRight");
  await page.click(".chip6.day:nth-child(2)", { force: true });
  await page.evaluate(() => { location.hash = "#home"; }); await page.waitForTimeout(200); await page.evaluate(() => { location.hash = "#meteo"; });
  await page.waitForSelector(".carte-v3 .ring", { timeout: 20000 });
  t(`MET-01 Météo ${nom} : heure choisie au clavier, gardée en changeant de jour et d'onglet`, await page.inputValue("#h-vent") === "7" && /07:00/.test(await page.textContent(".heure6")) && await page.getAttribute(".chip6.day:nth-child(2)", "aria-pressed") === "true");
  await page.click(".chip6.day:nth-child(3)", { force: true });
  t(`MET-01 Météo ${nom} : « 7 jours » : un bouton par jour`, (await page.$$(".jours7 .chip6")).length === 7);
  await page.click(".chip6.day:nth-child(1)", { force: true }); await page.waitForTimeout(400);
  // Panneau du spot (C-28, AC-P5-01) et note (AC-P5-02).
  const seul = () => page.evaluate(() => [...document.querySelectorAll(".mk6 .ring[data-spot]")].find((e) => { const b = e.getBoundingClientRect(), x = (b.left + b.right) / 2, y = (b.top + b.bottom) / 2; return x > 0 && x < innerWidth && y > 0 && y < innerHeight && e.contains(document.elementFromPoint(x, y)); })?.dataset.spot ?? null);
  let id = await seul(), parGroupe = false; // tous groupés à ce zoom : le spot se choisit dans la liste du groupe (AC-UX-10)
  if (!id) {
    const g = await page.evaluate(() => [...document.querySelectorAll(".mk6 .ring.cluster")].map((e) => { const b = e.getBoundingClientRect(); return { x: (b.left + b.right) / 2, y: (b.top + b.bottom) / 2, e }; }).find((q) => q.e.contains(document.elementFromPoint(q.x, q.y)))?.e.dataset.groupe ?? null);
    if (g) { id = g.split("+")[0]; await atteindre(page, id); parGroupe = !!await page.$(".liste-v3"); }
  }
  t(`Météo ${nom} : un spot à toucher, seul ou dans un groupe`, !!id);
  if (id) {
    await page.click(parGroupe ? `.liste-v3 .ring[data-spot="${id}"]` : `.mk6 .ring[data-spot="${id}"]`);
    await page.waitForSelector(".panel6");
    const pn = await page.$eval(".panel6", (e) => ({ l: [...e.querySelectorAll(".p6-l")].map((x) => x.textContent), w: e.getBoundingClientRect().width, t: e.innerText }));
    t(`AC-P5-01 Météo ${nom} : panneau : la sécurité d'abord, aucune ligne en double, source et heure écrites, 250 px au plus`, /^[^\n]+\n+(?:[^\n]{1,14}\n+)?Sécurité/.test(pn.t) && new Set(pn.l).size === pn.l.length && pn.l.length === 7 && /Pour 07:00\. Open-Meteo \(AROME\), reçue à \d{2}:\d{2}/.test(pn.t) && pn.w <= 250, JSON.stringify(pn).slice(0, 300));
    const visible = await page.waitForFunction((x) => { const r = [...document.querySelectorAll(".mk6 .ring")].find((e) => e.dataset.spot === x || (e.dataset.groupe ?? "").split("+").includes(x)), a = r?.getBoundingClientRect(), b = document.querySelector(".panel6")?.getBoundingClientRect(); return !!a && !!b && a.right <= b.left + 1 && a.left >= 0; }, id, { timeout: 3000 }).then(() => true).catch(() => false);
    t(`C-28 Météo ${nom} : le spot choisi reste visible à côté du panneau`, visible);
    if (CAP) await page.screenshot({ path: path.join(CAP, `meteo-panneau-${vue.width}.png`) });
    await page.keyboard.press("Escape");
    t(`Météo ${nom} : Échap ferme le panneau`, !(await page.$(".panel6")));
  } else t(`Météo ${nom} : un spot seul à toucher`, nom.startsWith("320"));
  tx = await texte(page);
  const fo = await page.$eval(".formula6", (e) => ({ d: e.dataset.formule, t: e.innerText }));
  const m = /arrondi de ([\d,]+) \(présence\) × ([\d,]+) = (\d+)/.exec(fo.t.replace(/\s+/g, " ")), nb = (x) => Number(x.replace(",", "."));
  t(`T-MET-03, AC-P5-02 Météo ${nom} : la formule écrite redonne la note affichée, ou aucune somme n'est écrite`, fo.d === "sans-somme" ? !/Somme des points/.test(fo.t) && /Inconnus/.test(fo.t) : !!m && Math.round(nb(m[1]) * nb(m[2])) === Number(m[3]) && fo.t.includes(`${m[3]}/100`), fo.t.slice(0, 200));
  t(`MET-05 Météo ${nom} : chaque critère : sens en mots, raison du jour, règle, niveau de preuve et source`, await page.$$eval(".w6-row[data-critere]", (l) => l.length === 5 && l.filter((e) => e.dataset.critere !== "presence").every((e) => /Favorable|Défavorable|Neutre|Inconnu/.test(e.querySelector(".eff")?.textContent ?? "")) && l.every((e) => /Ce jour-là/.test(e.textContent) && /Règle générale/.test(e.textContent) && /niveau \d/.test(e.textContent) && /Source|http/.test(e.innerHTML))));
  t(`MET-05 Météo ${nom} : pression, pluie, ciel, courant : affichés « sans effet sur la note »`, ["Rafales", "Houle", "Pression", "Pluie", "Ciel", "Courant"].every((x) => new RegExp(`${x} · `).test(tx)) && /Affichés, sans effet sur la note/.test(tx));
  t(`AC-UX-05, T-AFF-04 Météo ${nom} : aucun terme interdit`, termesInterdits(tx).length === 0, termesInterdits(tx).join());
  t(`Météo ${nom} : aucun défilement horizontal, aucun tiers, aucune erreur`, await sansDefilementHorizontal(page) && tiers.length === 0 && erreurs.length === 0, [...tiers, ...erreurs].join(" | "));
  // Hors ligne : la dernière prévision reste, avec son âge ; rien n'est dit « en direct » (MET-04, OFF-03).
  await ctx.setOffline(true); await page.waitForTimeout(300);
  t(`MET-04 Météo ${nom} : hors ligne, la dernière prévision reste affichée avec son âge`, /Vent : Open-Meteo \(AROME\), il y a/.test(await texte(page)) && /Hors ligne : données de/.test(await texte(page)));
  await ctx.close();
}
// Carte et Météo en thème foncé (Félix, 11 déc. 2026, 20 h 40) : fond de carte assombri, textes posés dessus lisibles (4,5:1).
for (const h of ["#carte", "#meteo"]) for (const scheme of /** @type {const} */ (["dark", "light"])) {
  const { ctx, page } = await ouvrir({ width: 390, height: 844 }, { geo: true, hash: h, scheme });
  await geolocaliser(page);
  await page.waitForSelector(".carte-v3 .ring", { timeout: 20000 }); await page.waitForTimeout(800);
  const boites = await page.evaluate(() => [".word6", ".place6-f span", ".chip6:not([aria-pressed='true'])"].map((q) => { const e = document.querySelector(q), b = e.getBoundingClientRect(); return { q, c: getComputedStyle(e).color, x: b.left, y: b.top, width: Math.min(b.width, 385 - b.left), height: b.height }; }));
  await page.addStyleTag({ content: ".word6, .place6-f span, .chip6 { color: transparent !important; }" }).catch(() => null);
  await page.evaluate(() => { for (const e of document.querySelectorAll(".word6, .place6-f span, .chip6, .chip6 *")) e.style.color = "transparent"; });
  const ko = [];
  for (const b of boites) {
    const png = (await page.screenshot({ clip: { x: b.x, y: b.y, width: b.width, height: b.height } })).toString("base64");
    const r = await page.evaluate(async ([src, c]) => { const i = new Image(); i.src = `data:image/png;base64,${src}`; await i.decode(); const k = document.createElement("canvas"); k.width = i.width; k.height = i.height; const x = k.getContext("2d"); x.drawImage(i, 0, 0); const d = x.getImageData(0, 0, k.width, k.height).data;
      const lum = (R, G, B) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(R) + 0.7152 * f(G) + 0.0722 * f(B); };
      const [R, G, B] = c.match(/[\d.]+/g).map(Number), T = lum(R, G, B), l = []; for (let p = 0; p < d.length; p += 16) { const F = lum(d[p], d[p + 1], d[p + 2]); l.push((Math.max(T, F) + 0.05) / (Math.min(T, F) + 0.05)); }
      l.sort((a, z) => a - z); return l[Math.floor(l.length * 0.05)]; }, [png, b.c]);
    if (r < 4.5) ko.push(`${b.q} ${r.toFixed(2)}`);
  }
  t(`Carte en foncé : ${h} en thème ${scheme === "dark" ? "foncé" : "clair"} : marque, lieu et boutons lisibles sur le fond de carte (4,5:1)`, ko.length === 0, ko.join(" | "));
  await ctx.close();
}

// 6. Barre d'onglets (UX-05, UX-08) : 4 onglets visibles, Journal atteint en faisant défiler et au clavier ; ordre enregistré.
{
  const { ctx, page, erreurs } = await ouvrir({ width: 390, height: 844 });
  await page.waitForSelector(".nav a");
  const l = await page.$$eval(".nav a", (as) => as.map((a) => { const b = a.getBoundingClientRect(); return { t: a.textContent, vis: b.left >= -1 && b.right <= innerWidth + 1 }; }));
  t("UX-05 : ordre par défaut Home, Carte, Météo, Profil, puis Journal et Grammage ; 4 visibles", l.map((x) => x.t).join() === "Home,Carte,Météo,Profil,Journal,Grammage" && l.filter((x) => x.vis).length === 4, JSON.stringify(l));
  // Clavier : Tab jusqu'à Journal, qui défile dans la vue ; Entrée l'ouvre.
  await page.focus('.nav a[href="#journal"]');
  await page.waitForTimeout(400);
  const vu = await page.$eval('.nav a[href="#journal"]', (a) => { const b = a.getBoundingClientRect(); return b.right <= innerWidth + 1 && b.left >= 0; });
  await page.keyboard.press("Enter");
  await page.waitForSelector("h1:has-text('Journal')");
  t("UX-08 : Journal atteint au clavier, la barre défile jusqu'à lui ; l'onglet actif reste visible", vu && await page.$eval('.nav a[aria-current="page"]', (a) => { const b = a.getBoundingClientRect(); return a.textContent === "Journal" && b.right <= innerWidth + 1; }));
  // Toucher : la barre défile au doigt (défilement natif) ; le contenu ne change pas d'onglet par glissement.
  await page.goto(`${BASE}#profil`);
  await page.click('[aria-label="Monter Journal"]');
  await page.reload();
  await page.waitForSelector(".nav a");
  const o = await page.$$eval(".nav a", (as) => as.map((a) => a.textContent).join());
  t("UX-05 : ordre modifié dans Profil, enregistré et rétabli au rechargement", o === "Home,Carte,Météo,Journal,Profil,Grammage", o);
  t("barre : aucune erreur", erreurs.length === 0, erreurs.join(" | "));
  await ctx.close();
}

// 7. Anciennes adresses des guides (OPS-04, T-NAV-03) : 7 adresses, chacune vers l'écran attendu, position du guide à confirmer.
{
  const { ctx, page, erreurs, tiers } = await ouvrir({ width: 390, height: 844 });
  const id = FICHES[0].id;
  const cas = [["pirou", "spots", "Carte"], ["logonna", "synthese", "Home"], ["audierne", `spot=${id}`, "fiche"], ["carantec", "meteo", "Météo"], ["concarneau", "journal", "Journal"], ["crozon", "leurres", "Grammage"], ["plouguerneau", "maree", "Météo"]];
  let ok = 0; const ko = [];
  for (const [g, a, ecran] of cas) {
    await page.goto(`${ORIGINE}/bord-v3/guides/${g}.html#${a}`);
    await page.waitForURL(/bord-v3\/index\.html/, { timeout: 5000 });
    await page.waitForTimeout(400);
    const h = await page.evaluate(() => location.hash);
    const actif = await page.$eval('.nav a[aria-current="page"]', (e) => e.textContent).catch(() => "fiche");
    const tx = await texte(page);
    const bonEcran = ecran === "fiche" ? h === `#spot=${id}` : actif === ecran;
    if (bonEcran && /position proposée, à confirmer/.test(tx)) ok++; else ko.push(`${g}#${a} → ${h} ${actif}`);
  }
  t("T-NAV-03 : les 7 anciennes adresses mènent à l'écran attendu, position du guide « à confirmer »", ok === 7, ko.join(" ; "));
  // Pôles recopiés des guides : identiques aux configurations publiées.
  const { POLES } = await import("../src/app/v3/poles.js");
  {
    const ecarts = [];
    for (const [g, p] of Object.entries(POLES)) {
      const src = fs.readFileSync(path.join(root, `data/sites/${g}.config.js`), "utf8"), m = src.match(/lat:\s*([\d.-]+),\s*lon:\s*([\d.-]+)/);
      if (!m || Number(m[1]) !== p.lat || Number(m[2]) !== p.lon) ecarts.push(g);
    }
    t("OPS-04 : pôles des 7 guides identiques aux configurations des guides", ecarts.length === 0, ecarts.join());
  }
  t("anciennes adresses : aucun tiers, aucune erreur", erreurs.length === 0 && tiers.length === 0, [...erreurs, ...tiers].join(" | "));
  await ctx.close();
}

// 6 ter. Journal (P7, P8, P12 ; JRN-01 à JRN-06, T-JRN-02, T-OFF-02, T-EXP-02) : trois gestes, hors ligne, reprise, effacement.
for (const [nom, vue, scheme] of /** @type {any} */ ([["390 × 844", { width: 390, height: 844 }, "light"], ["320 × 568, foncé", { width: 320, height: 568 }, "dark"]])) {
  const { ctx, page, tiers, erreurs } = await ouvrir(vue, { geo: true, scheme });
  // Journal de l'application actuelle, inventé pour l'essai : repris sans y toucher.
  const V2 = JSON.stringify([{ id: 7, spotId: "porz-meur", date: "2026-07-14", heure: "06:30", duree: 2, fish: 2 }, { id: 8, spotId: "porz-meur", date: "2026-07-15", fish: null }]);
  await page.evaluate((v) => localStorage.setItem("bar:journal:logonna", v), V2);
  await page.reload(); // autorisée : position relue à l'ouverture (AC-P14-01) ; « Me géolocaliser » seulement si elle n'arrive pas
  if (!await page.waitForFunction(() => /Brest|Ma position/.test(document.querySelector(".place6-f, .hbar6-place")?.textContent ?? ""), null, { timeout: 8000 }).then(() => true, () => false)) await geolocaliser(page);
  await page.waitForSelector("article.rc", { timeout: 20000 });
  t(`JRN-02 ${nom} : « Noter une sortie » est sur Home`, await page.isVisible(".noter-v3"));
  await page.click(".noter-v3"); await page.waitForSelector("h1:has-text('Journal')");
  t(`JRN-03 ${nom} : les sorties de l'application actuelle sont reprises, une sortie sans bilan reste « Résultat inconnu »`, /2 sorties de l'application actuelle reprises/.test(await texte(page)) && (await page.$$('.sortie-v3[data-issue="resultat_inconnu"]')).length === 1 && (await page.$$('.sortie-v3[data-issue="capture"]')).length === 1);
  // Hors ligne : trois gestes, Démarrer, Terminer, 0 (T-JRN-02, AC-P7-02, T-OFF-02, AC-P13-03).
  await ctx.setOffline(true);
  await page.click("text=Démarrer"); await page.waitForSelector(".encours-v3 .chrono-v3");
  await page.click("text=Terminer"); await page.waitForSelector(".encours-v3 .bilan-v3");
  t(`AC-P7-01 ${nom} : le bilan est demandé, aucune valeur présélectionnée`, !(await page.$('.bilan-v3 [aria-pressed="true"], .bilan-v3 .primary')) && await page.inputValue(".encours-v3 .bilan-v3 input") === "");
  await page.click('.encours-v3 [aria-label="0, bredouille"]');
  await page.waitForSelector('.sortie-v3[data-issue="sans_capture"]');
  let tx = await texte(page);
  t(`T-JRN-02, AC-P7-02 ${nom} : bredouille notée en 3 gestes`, /Bredouille enregistrée/.test(tx) && (await page.$$('.sortie-v3[data-issue="sans_capture"]')).length === 1);
  t(`T-OFF-02, AC-P13-03, OFF-02 ${nom} : notée hors ligne : enregistrée sur l'appareil, marquée « à sauvegarder »`, /1 sortie à sauvegarder/.test(tx) && /À sauvegarder : gardée sur cet appareil/.test(tx));
  await ctx.setOffline(false);
  t(`AC-P7-05, T-JRN-06 ${nom} : le nom est demandé une fois, sans bloquer`, /demandé une fois/.test(tx));
  await page.click("text=Plus tard"); await page.waitForTimeout(150);
  // Sortie, prise, pause ; note figée au départ.
  await page.click("text=Démarrer"); await page.waitForSelector(".chrono-v3");
  await page.click("text=Ajouter une prise"); await page.getByLabel("Taille (cm), facultatif").fill("44"); await page.click("text=Enregistrer la prise"); await page.waitForTimeout(150);
  await page.click(".encours-v3 >> text=Pause"); await page.waitForSelector("text=En pause ·"); await page.click("text=Reprendre"); await page.waitForTimeout(100);
  await page.reload(); await page.waitForSelector(".chrono-v3");
  t(`JRN-02 ${nom} : la sortie en cours et sa prise survivent au rechargement`, /1 prise/.test(await page.textContent(".encours-v3")) && !/demandé une fois/.test(await texte(page)));
  await page.click("text=Terminer"); await page.click('.encours-v3 [aria-label="2 bars"]'); await page.waitForTimeout(200);
  const etat = () => page.evaluate(() => new Promise((ok) => { const r = indexedDB.open("guide-bar", 1); r.onsuccess = () => { const g = r.result.transaction("kv").objectStore("kv").get("v3:journal"); g.onsuccess = () => { ok(g.result); r.result.close(); }; }; }));
  let e = await etat(); const suivies = e.sorties.filter((s) => s.suivieEnDirect);
  t(`JRN-06 ${nom} : la note affichée au départ, sa version et les valeurs prévues sont figées`, suivies.length === 2 && suivies[0].instantane?.versionModele === "bord-v3" && typeof suivies[0].conditions.prevues?.ventMs === "number" && suivies[1].nombre === 2 && suivies[1].pauses.length === 1, JSON.stringify(suivies[0]?.instantane));
  // Sortie passée : prévision archivée de son jour (T-JRN-05).
  await geolocaliser(page).catch(() => null);
  await page.click("text=Noter une sortie passée");
  await page.click("text=Enregistrer sur cet appareil"); t(`JRN-01 ${nom} : sortie passée incomplète : refusée, ce qui manque est dit`, /Indique la date/.test(await texte(page)));
  await page.locator('.forme-v3 input[type="date"]').fill("2026-09-10"); await page.locator('.forme-v3 input[type="time"]').first().fill("07:00"); await page.locator('.forme-v3 input[type="time"]').nth(1).fill("09:30"); await page.getByLabel("Nombre de bars (0 : bredouille)").fill("1");
  await page.click("text=Enregistrer sur cet appareil"); await page.waitForSelector("text=/avec la prévision archivée/", { timeout: 15000 }).catch(() => null);
  e = await etat(); const p = e.sorties.find((s) => s.debut === "2026-09-10T05:00:00.000Z");
  t(`T-JRN-05, T-JRN-04 ${nom} : sortie passée gardée avec sa durée et la prévision archivée de son jour`, p?.effortMin === 150 && p.nombre === 1 && /archivée/.test(p.conditions.prevues?.modele ?? "") && p.instantane?.origine === "archive", JSON.stringify(p?.conditions));
  tx = await texte(page);
  t(`JRN-06 ${nom} : les notes face aux sorties : aucune conclusion, ce qui manque est dit`, /Pas encore de conclusion : il manque \d+ sorties complètes/.test(tx));
  t(`AC-UX-05, T-AFF-04 Journal ${nom} : aucun terme interdit`, termesInterdits(tx).length === 0, termesInterdits(tx).join());
  t(`Journal ${nom} : aucun défilement horizontal`, await sansDefilementHorizontal(page));
  if (CAP) await page.screenshot({ path: path.join(CAP, `journal-${vue.width}.png`), fullPage: true });
  // Export : la même action dans le Journal et dans Profil (D-15, AC-P12-01).
  const [d1] = await Promise.all([page.waitForEvent("download"), page.click("text=Exporter pour partager")]); const f1 = JSON.parse(fs.readFileSync(await d1.path(), "utf8"));
  await page.evaluate(() => { location.hash = "#profil"; }); await page.waitForSelector(".donnees-v3");
  const [d2] = await Promise.all([page.waitForEvent("download"), page.click(".donnees-v3 >> text=Exporter pour partager")]); const f2 = JSON.parse(fs.readFileSync(await d2.path(), "utf8"));
  t(`AC-P12-01, JRN-04, T-EXP-02 ${nom} : export depuis le Journal et depuis Profil : même contenu, complet`, f1.schema === "spumy-journal" && f1.sorties.length === 5 && JSON.stringify(f1.sorties) === JSON.stringify(f2.sorties) && Array.isArray(f1.versionsAjustement));
  // Effacement (AC-P12-03) : dans la page, focus sur l'action prudente ; le journal actuel n'est pas touché.
  let boite = false; page.on("dialog", (x) => { boite = true; x.dismiss(); });
  await page.click("text=Effacer mon journal"); await page.waitForSelector('[role="alertdialog"]');
  t(`AC-P12-03 ${nom} : confirmation dans la page, focus sur « Garder mon journal »`, await page.evaluate(() => document.activeElement?.textContent) === "Garder mon journal" && !boite);
  await page.keyboard.press("Enter"); await page.waitForTimeout(100); t(`AC-P12-03 ${nom} : l'action prudente ne supprime rien`, (await etat()).sorties.length === 5);
  await page.click("text=Effacer mon journal"); await page.click("text=Tout effacer"); await page.waitForSelector("text=Journal effacé de cet appareil");
  await page.reload(); await page.waitForSelector(".donnees-v3"); e = await etat();
  t(`T-EXP-02, PRV-04 ${nom} : après effacement, plus aucune sortie, même au rechargement ; le journal actuel est intact`, e.sorties.length === 0 && await page.evaluate(() => localStorage.getItem("bar:journal:logonna")) === V2);
  // Relire son export le rétablit.
  await page.setInputFiles('.donnees-v3 input[type="file"]', { name: "j.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(f1)) }); await page.waitForSelector(".qui-v3");
  t(`AC-P8-05 ${nom} : après effacement, l'application demande à qui est le fichier, rien n'est encore ajouté (CT-06)`, await page.evaluate(() => document.activeElement?.id) === "qui-t" && (await etat()).sorties.length === 0);
  await page.click("text=Oui, c'est la mienne"); await page.waitForSelector("text=/5 sorties ajoutées/");
  t(`AC-P8-05, JRN-04 ${nom} : sa propre sauvegarde revient à soi, jamais « au nom de … » (CT-06)`, (await etat()).sorties.every((s) => !s.importeDe) && !/à part, au nom de/.test(await texte(page)));
  t(`JRN-04 ${nom} : l'export relu rétablit le journal`, (await etat()).sorties.length === 5);
  t(`Journal ${nom} : aucun tiers, aucune erreur`, tiers.length === 0 && erreurs.length === 0, [...tiers, ...erreurs].join(" | "));
  await ctx.close();
}
// 6 quater. Note ajustée à l'écran (P8, AC-P8-01 à 03) : journal d'essai chargé par import, un seul chiffre, détail dans la fiche, remise à zéro.
{
  const { ctx, page, erreurs } = await ouvrir({ width: 390, height: 844 }, { geo: true, hash: "#carte" });
  await geolocaliser(page); await page.waitForSelector(".carte-v3 .ring", { timeout: 20000 }); await page.waitForTimeout(400);
  const trouver = () => page.evaluate(() => { const e = [...document.querySelectorAll(".mk6 .ring[data-spot]:not(.empty)")].find((x) => /^\d+$/.test(x.querySelector(".v").textContent)); return e ? { id: e.dataset.spot, note: Number(e.querySelector(".v").textContent) } : null; });
  let cible = await trouver(); for (let k = 0; k < 4 && !cible; k++) { await page.click('[aria-label="Zoomer"]'); await page.waitForTimeout(400); cible = await trouver(); } // une note en nombre hors d'un groupe
  const sortie = (spot, n, i) => ({ id: `s-essai${spot}${i}`, mode: "BORD", pecheur: { id: "p-essai", nom: "Essai" }, spotId: spot, zone: spot, debut: `2026-0${1 + (i % 8)}-1${i % 9}T06:00:00.000Z`, fin: `2026-0${1 + (i % 8)}-1${i % 9}T08:00:00.000Z`, effortMin: 120, pauses: [], issue: n ? "capture" : "sans_capture", bilanConfirme: true, nombre: n, prises: [], conditions: { prevues: { ventMs: 4, coef: 60, maree: "montante", lumiere: "aube" }, observees: null }, leurres: [], notes: "", derangement: false, importeDe: null, suivieEnDirect: false, instantane: { favorabiliteAffichee: 70, favorabiliteModele: 70, publication: "nombre", confiance: 60, versionModele: "bord-v3", versionAjustement: null, creneau: null, origine: "depart" }, aSauvegarder: false, version: 1, misAJour: "2026-09-01T00:00:00.000Z" });
  const fichier = { schema: "spumy-journal", version: 1, pecheur: { id: "p-essai", nom: "Essai" }, versionsAjustement: [], remises: {}, sorties: cible ? [...[0, 0, 1, 0, 0, 1, 0, 0].map((n, i) => sortie(cible.id, n, i)), ...[4, 5, 3, 4, 6, 4].map((n, i) => sortie("autre-poste", n, i))] : [] };
  await page.evaluate(() => { location.hash = "#profil"; }); await page.waitForSelector(".donnees-v3");
  await page.setInputFiles('.donnees-v3 input[type="file"]', { name: "j.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(fichier)) }); await page.click("text=Oui, c'est la mienne"); await page.waitForSelector("text=/14 sorties ajoutées/");
  const mult = Number((/× ([\d,]+)/.exec(await page.textContent(".ajust-v3")) ?? [])[1]?.replace(",", "."));
  await page.evaluate(() => { location.hash = "#carte"; }); await page.waitForSelector(".carte-v3 .ring"); await page.waitForTimeout(500);
  const lire = async () => { // seule, ou dans son groupe déplié
    if (await atteindre(page, cible.id) < 0) return null;
    return lue(); };
  const lue = () => page.evaluate((id) => { const e = document.querySelector(`.ring[data-spot="${CSS.escape(id)}"]`); return e ? { v: Number(e.querySelector(".v").textContent), n: e.getAttribute("aria-label") } : null; }, cible.id);
  const a = await lire();
  t("AC-P8-02, T-AJ-03 : la pastille montre un seul chiffre, la note ajustée, sans libellé", !!cible && !!a && a.v < cible.note && Math.abs(a.v - cible.note * mult) <= 1 && a.n.includes(`${a.v}/100`) && !/ajust|théori|sorties/i.test(a.n), JSON.stringify({ cible, mult, a }));
  await page.evaluate((id) => { location.hash = `#spot=${encodeURIComponent(id)}`; }, cible.id); await page.waitForSelector(".apres-v3");
  const fi = await page.textContent(".apres-v3");
  t("AC-P8-02, P8 : la fiche donne la note théorique, la part des sorties et leurs conditions", fi.includes(`Note théorique : ${cible.note}/100`) && /environ \d+ % du chiffre affiché vient de tes 8 sorties/.test(fi) && /aube \(2\)/.test(fi) && /aube \(6\)/.test(fi), fi.slice(0, 300));
  await page.evaluate(() => { location.hash = "#profil"; }); await page.click("text=Remettre à zéro ce spot"); await page.waitForSelector('[role="alertdialog"]');
  t("AC-P8-03, C-58 : remise à zéro confirmée dans la page, focus sur « Annuler » ; annuler ne change rien (CT-24)", await page.evaluate(() => document.activeElement?.textContent) === "Annuler" && await (async () => { await page.keyboard.press("Enter"); await page.waitForTimeout(150); return /Versions \(1\)/.test(await page.textContent(".ajust-v3")); })());
  await page.click("text=Remettre à zéro ce spot"); await page.click(".danger-v3 >> text=Remettre à zéro"); await page.waitForTimeout(200);
  t("AC-P8-01, AC-P8-03 : remise à zéro dans Profil : versions consultables, ce qui manque est dit", /Encore 5 sorties et 2 sorties avec prise/.test(await page.textContent(".ajust-v3")) && /Versions \(2\)/.test(await page.textContent(".ajust-v3")));
  await page.evaluate(() => { location.hash = "#carte"; }); await page.waitForSelector(".carte-v3 .ring"); await page.waitForTimeout(500);
  t("AC-P8-03 : la note théorique revient exactement", (await lire())?.v === cible.note);
  t("note ajustée : aucune erreur", erreurs.length === 0, erreurs.join(" | "));
  await ctx.close();
}

// 8. Mode plein soleil (AC-UX-11, T-ACC-08) : texte de 16 px au moins, contraste de 7:1 au moins sur Home, Carte, Météo,
// Profil, Journal et la fiche (fonds unis ; un texte posé sur une photo garde son voile, contrôlé par axe).
{
  const { ctx, page, erreurs } = await ouvrir({ width: 390, height: 844 }, { geo: true });
  await geolocaliser(page);
  await page.waitForSelector("article.rc", { timeout: 20000 });
  await page.evaluate(() => { location.hash = "#profil"; });
  await page.check(".soleil input");
  const mesure = () => page.evaluate(() => {
    const rgb = (c) => { const m = c.match(/[\d.]+/g); return m ? m.map(Number) : null; };
    const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
    const fond = (e) => { for (let x = e; x; x = x.parentElement) { const s = getComputedStyle(x); if (s.backgroundImage !== "none" && !/gradient/.test(s.backgroundImage)) return null; if (x.tagName === "IMG") return null; const c = rgb(s.backgroundColor); if (c && (c.length < 4 || c[3] > 0.9)) return c; } return [255, 255, 255]; };
    const ko = [];
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      const e = n.parentElement; if (!e || !n.textContent.trim()) continue;
      const s = getComputedStyle(e), b = e.getBoundingClientRect();
      if (s.visibility === "hidden" || s.display === "none" || b.width === 0 || e.closest(".vh, [aria-hidden='true'], .heroc6, .rc-media, .leaflet-v3")) continue;
      const fs = parseFloat(s.fontSize), f = fond(e), c = rgb(s.color);
      if (fs < 16) ko.push(`${n.textContent.trim().slice(0, 30)} : ${fs} px`);
      if (f && c) { const [a, d] = [lum(c), lum(f)].sort((x, y) => y - x); const r = (a + 0.05) / (d + 0.05); if (r < 7) ko.push(`${n.textContent.trim().slice(0, 30)} : contraste ${r.toFixed(2)}`); }
    }
    return ko;
  });
  const routes = ["#profil", "#home", "#carte", "#meteo", "#journal", "#grammage"];
  const ko = [];
  for (const r of routes) {
    await page.evaluate((h) => { location.hash = h; }, r);
    await page.waitForTimeout(r === "#home" || r === "#carte" ? 2500 : 400);
    ko.push(...(await mesure()).map((x) => `${r} ${x}`));
  }
  t("T-ACC-08, AC-UX-11 : mode plein soleil : 16 px et 7:1 au moins sur les six onglets", ko.length === 0, [...new Set(ko)].slice(0, 12).join(" | "));
  await page.reload();
  await page.waitForSelector(".nav a");
  t("T-ACC-08, AC-UX-11 : le mode plein soleil est gardé au rechargement", await page.evaluate(() => document.documentElement.hasAttribute("data-soleil")));
  t("plein soleil : aucune erreur", erreurs.length === 0, erreurs.join(" | "));
  await ctx.close();
}

// 10. Onglet Grammage (09-AIDE-GRAMMAGE, AG-05, AG-08, AG-10) : saisie au clavier, repère, source, rien d'interdit.
{
  const { ctx, page, erreurs, tiers } = await ouvrir({ width: 390, height: 844 }, { hash: "#grammage" });
  await page.waitForSelector("h1:has-text('Grammage')");
  t("AG-01 : sans saisie, ce qui manque est écrit", /Indique la profondeur \(m\) et la vitesse du courant \(nœuds\)/.test(await texte(page)));
  await page.getByLabel("Profondeur (m)").fill("3");
  await page.getByLabel("Courant (nœuds)").fill("0,5");
  await page.keyboard.press("Tab");
  let tx = await texte(page);
  t("AG-02 : 3 m, 0,5 nœud, linéaire : 5 g pour commencer, de 3 à 10 g", /5 g pour commencer · de 3 à 10 g/.test(tx));
  t("AG-08 : source primaire citée avec son lien", /Thierry Cendrier/.test(tx) && await page.$eval('a[href^="https://www.peche.com/article/34833/"]', (a) => a.rel.includes("noopener")));
  await page.getByLabel("Courant (nœuds)").fill("1,5");
  tx = await texte(page);
  t("AG-04 : 1,5 nœud : deux repères, « entre » le faible et le soutenu", (tx.match(/g pour commencer/g) || []).length === 2 && /entre le courant faible/.test(tx));
  await page.getByLabel("Courant (nœuds)").fill("5");
  t("AG-05 : 5 nœuds : aucun repère, l'écran le dit", /Au-delà de 4 nœuds/.test(await texte(page)) && !/g pour commencer/.test(await texte(page)));
  t("AC-UX-05, T-AFF-04 Grammage : aucun terme interdit", termesInterdits(await texte(page)).length === 0, termesInterdits(await texte(page)).join());
  t("Grammage : aucun défilement horizontal, aucun tiers, aucune erreur", await sansDefilementHorizontal(page) && tiers.length === 0 && erreurs.length === 0, [...tiers, ...erreurs].join(" | "));
  await ctx.close();
}

// 9. Images (T-PERF-07, PT9-16) : AVIF avec repli WebP, tailles 720, 1 200 et 1 600 aux largeurs réelles ; définition servie
// au moins double de la largeur affichée (écran de densité 2) dans la limite du plus grand fichier ; chaque dérivé au-dessus
// du seuil de similarité écrit d'avance (data/photos/derives.json, scripts/photos-derives.py).
{
  const D = JSON.parse(fs.readFileSync(path.join(root, "data/photos/derives.json"), "utf8"));
  const ko = [], fichiers = [];
  for (const [id, p] of Object.entries(D.photos)) for (const [k, v] of Object.entries(p)) {
    const f = `${id}-${k}`;
    if (!fs.existsSync(path.join(root, "assets/photos", f))) { ko.push(`${f} absent`); continue; }
    fichiers.push({ f, w: v.w, h: v.h });
    if (v.ssim != null && v.ssim < D.seuilSsim) ko.push(`${id}-${k} SSIM ${v.ssim}`);
    if (k.endsWith(".avif") && p[k.replace(".avif", ".webp")] && v.ko >= p[k.replace(".avif", ".webp")].ko) ko.push(`${id}-${k} plus lourd que le WebP`);
  }
  // Dimensions lues par le navigateur (décodeurs WebP et AVIF de Chromium).
  {
    const ctx = await browser.newContext(); await figer(ctx); const page = await ctx.newPage();
    await page.goto(`${ORIGINE}/bord-v3/index.html`);
    const dims = await page.evaluate(async (l) => Promise.all(l.map((x) => new Promise((ok) => { const i = new Image(); i.onload = () => ok({ ...x, W: i.naturalWidth, H: i.naturalHeight }); i.onerror = () => ok({ ...x, W: 0, H: 0 }); i.src = `../assets/photos/${x.f}`; }))), fichiers);
    for (const d of dims) if (d.W !== d.w || d.H !== d.h) ko.push(`${d.f} ${d.W}×${d.H} ≠ ${d.w}×${d.h}`);
    await ctx.close();
  }
  t("T-PERF-07 : dérivés présents, aux dimensions écrites, SSIM au-dessus du seuil, AVIF seulement s'il est plus léger", ko.length === 0 && D.seuilSsim >= 0.97, ko.slice(0, 5).join(" ; "));
  const { ctx, page } = await (async () => {
    const ctx = await browser.newContext({ serviceWorkers: "block", viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, permissions: ["geolocation"], geolocation: { latitude: 48.3904, longitude: -4.4861, accuracy: 25 } });
    await ctx.addInitScript(() => { /** @type {any} */ (window).__NO_LAUNCH__ = true; }); // écran de lancement (C-05) sauté, sauf essais qui le regardent
    await ctx.route("**/*", async (route) => { const u = route.request().url(); if (u.startsWith(ORIGINE)) return route.continue();
      if (u.startsWith("https://api.open-meteo.com/")) return route.fulfill({ json: multi(u, prevision) });
      if (u.startsWith("https://marine-api.open-meteo.com/")) return route.fulfill({ json: multi(u, marine) });
      if (u.startsWith("https://data.geopf.fr/navigation/isochrone")) { const [lon, lat] = new URL(u).searchParams.get("point").split(",").map(Number); return route.fulfill({ json: { point: `${lon},${lat}`, geometry: carre(lat, lon, 0.5) } }); }
      if (u.startsWith("https://data.geopf.fr/navigation/itineraire")) return route.fulfill({ json: { duration: 20, distance: 15 } });
      return route.abort(); });
    await figer(ctx, MAINTENANT); // CT-96 : réponses calées sur MAINTENANT, horloge aussi (sinon Home change de contenu dès le 26 déc.)
    const page = await ctx.newPage(); await page.goto(BASE); return { ctx, page };
  })();
  await geolocaliser(page);
  await page.waitForSelector("article.rc", { timeout: 20000 });
  await page.waitForTimeout(800);
  const imgs = await page.$$eval("picture img", (l) => l.filter((i) => i.complete && i.naturalWidth).map((i) => {
    const b = i.getBoundingClientRect(), r = i.naturalWidth / i.naturalHeight, need = Math.max(b.width, b.height * r) * 2;
    const src = i.parentElement.querySelector("source[type='image/avif']")?.getAttribute("srcset") ?? "", web = i.getAttribute("srcset") ?? "";
    const cands = `${src}, ${web}`.split(",").map((x) => x.trim().split(" ")).filter((x) => x[0]).map(([u, w]) => ({ f: u.split("/").pop(), w: Number((w || "0w").slice(0, -1)) }));
    const max = Math.max(...cands.map((c) => c.w)), cur = i.currentSrc.split("/").pop();
    // naturalWidth est corrigé de la densité choisie : la largeur réelle est celle du candidat servi.
    return { cur, nat: cands.find((c) => c.f === cur)?.w ?? i.naturalWidth, need: Math.round(need), max, avif: !!src, tailles: web.split(",").length };
  }));
  const defaut = imgs.filter((i) => i.nat < Math.min(i.need, i.max) * 0.98 || i.tailles < 2);
  t("T-PERF-07 : définition servie ≥ 2 fois la largeur affichée (ou le plus grand fichier) ; plusieurs tailles proposées", imgs.length > 0 && defaut.length === 0, JSON.stringify(defaut.slice(0, 3)));
  await ctx.close();
  // Ordinateur (P12-P02, 1er janv. 2027) : haut de Home et photo de la fiche à 1 248 px de large ; « le plus grand fichier » ne couvre pas
  // une photo en hauteur (893 px de large) agrandie dans ce cadre : le fichier servi doit atteindre la largeur affichée, jusqu'à 1 600 px.
  for (const [nom, adresse] of [["Home", ""], ["fiche", "#spot=goury"]]) {
    const c2 = await browser.newContext({ serviceWorkers: "block", viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, permissions: ["geolocation"], geolocation: { latitude: 48.3904, longitude: -4.4861, accuracy: 25 } });
    await c2.addInitScript(() => { /** @type {any} */ (window).__NO_LAUNCH__ = true; });
    await c2.route("**/*", async (route) => { const u = route.request().url(); if (u.startsWith(ORIGINE)) return route.continue();
      if (u.startsWith("https://api.open-meteo.com/")) return route.fulfill({ json: multi(u, prevision) });
      if (u.startsWith("https://marine-api.open-meteo.com/")) return route.fulfill({ json: multi(u, marine) });
      if (u.startsWith("https://data.geopf.fr/navigation/isochrone")) { const [lon, lat] = new URL(u).searchParams.get("point").split(",").map(Number); return route.fulfill({ json: { point: `${lon},${lat}`, geometry: carre(lat, lon, 0.5) } }); }
      if (u.startsWith("https://data.geopf.fr/navigation/itineraire")) return route.fulfill({ json: { duration: 20, distance: 15 } });
      return route.abort(); });
    await figer(c2, MAINTENANT);
    const p2 = await c2.newPage(); await p2.goto(BASE + adresse); if (!adresse) { await geolocaliser(p2); await p2.waitForSelector("article.rc", { timeout: 20000 }); }
    const sel = adresse ? ".photo-fiche img" : "picture img"; await p2.waitForSelector(sel, { timeout: 20000 }); await p2.$eval(sel, (i) => i.scrollIntoView()); await p2.waitForFunction((s) => [...document.querySelectorAll(s)].every((i) => i.complete && i.naturalWidth), sel, { timeout: 20000 });
    const larges = await p2.$$eval(sel, (l) => l.filter((i) => i.getBoundingClientRect().width > 900).map((i) => {
      const b = i.getBoundingClientRect(), web = i.getAttribute("srcset") ?? "", src = i.parentElement?.querySelector("source[type='image/avif']")?.getAttribute("srcset") ?? "", cur = i.currentSrc.split("/").pop();
      const w = Number(`${src}, ${web}`.split(",").map((x) => x.trim().split(" ")).find(([u]) => u && u.split("/").pop() === cur)?.[1]?.slice(0, -1) ?? i.naturalWidth);
      return { cur, w, affiche: Math.round(b.width) }; }));
    const flous = larges.filter((x) => x.w < Math.min(x.affiche, 1600) * 0.98);
    t(`T-PERF-07, P12-P02 : ${nom} sur ordinateur, photo du cadre large servie à sa largeur affichée (jusqu'à 1 600 px), jamais agrandie`, larges.length > 0 && flous.length === 0, JSON.stringify(flous.length ? flous : larges));
    await c2.close();
  }
}

// 4. Accessibilité (axe-core), deux thèmes, Home avec la journée réelle.
{
  const axe = fs.readFileSync(path.join(root, "node_modules/axe-core/axe.min.js"), "utf8");
  for (const scheme of /** @type {const} */ (["light", "dark"])) {
    const { ctx, page } = await ouvrir({ width: 390, height: 844 }, { geo: true, scheme, csp: false });
    await page.click(".place6-f");
    await page.click("text=Me géolocaliser");
    await page.waitForSelector("article.rc", { timeout: 20000 });
    await page.addScriptTag({ content: axe });
    const v = await page.evaluate(async () => (await window.axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"] })).violations.map((x) => ({ id: x.id, impact: x.impact, n: x.nodes.length,
      ex: x.nodes.slice(0, 5).map((n) => `${n.target.join(" ")} : ${(n.any[0]?.message || "").slice(0, 120)}`) })));
    const grave = v.filter((x) => x.impact === "serious" || x.impact === "critical");
    t(`axe ${scheme} : aucune violation grave (WCAG 2.2 AA)`, grave.length === 0, JSON.stringify(grave));
    await ctx.close();
  }
}

// 9. Corrections du contrôle indépendant du 16 déc. 2026 (docs/rapports/v3/PHASE-10-CONTROLE.md) : chaque essai échoue sans sa correction.
const aller = async (page, h, ms = 600) => { await page.evaluate((x) => { location.hash = x; }, h); await page.waitForTimeout(ms); };
const reglerHeure = (page, h) => page.$eval("#h-vent", (e, v) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(e, v); e.dispatchEvent(new Event("input", { bubbles: true })); }, h);
const PARIS = (ms) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date(ms)), DATE = (j) => new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", weekday: "long", day: "numeric", month: "long" }).format(Date.parse(`${j}T12:00:00Z`)), PLUS = (j, n) => new Date(Date.parse(`${j}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);

// Premier écran de Home (AC-P1-08, T-AFF-11, CT-10) et cartes (01 P1, CT-16), avec et sans spot vérifié.
for (const [nom, vue, verifie] of [["320 × 568", { width: 320, height: 568 }, true], ["390 × 844", { width: 390, height: 844 }, true], ["320 × 568, aucun vérifié", { width: 320, height: 568 }, false], ["390 × 844, aucun vérifié", { width: 390, height: 844 }, false]]) {
  const { ctx, page, erreurs } = await ouvrir(vue, { geo: true, ...(verifie ? { fiches: completer(() => true) } : {}) });
  await page.waitForSelector("h1"); t(`AC-P1-08 ${nom} : Home s'ouvre en haut : marque et slogan visibles`, await page.evaluate(() => scrollY === 0 && document.querySelector(".slogan6").getBoundingClientRect().top >= 0));
  await geolocaliser(page); await page.waitForSelector("article.rc", { timeout: 20000 }); await page.waitForTimeout(400);
  const r = await page.evaluate(() => { const bas = Math.min(innerHeight, document.querySelector(".navwrap").getBoundingClientRect().top), v = (e) => { const b = e?.getBoundingClientRect(); return !!b && b.height > 0 && b.top >= 0 && b.bottom <= bas; };
    return { y: scrollY, h1: v(document.querySelector("h1")), un: v(document.querySelector(".un6")), statut: v(document.querySelector(".un6 .badge")), texte: document.querySelector(".un6")?.textContent ?? "", premier: document.querySelector("article.rc .rc-name")?.textContent, deb: document.documentElement.scrollWidth <= innerWidth + 1 }; });
  t(`T-AFF-11, AC-P1-08 ${nom} : phrase, premier spot et son libellé de sécurité visibles sans défiler`, r.y === 0 && r.h1 && r.un && r.statut && r.deb && r.texte.includes(r.premier) && (verifie ? /^N° 1/.test(r.texte) && /Aucune alerte connue|Prudence/.test(r.texte) : /^Le mieux noté/.test(r.texte) && /À vérifier/.test(r.texte) && !/Non vérifié/.test(r.texte) && !/\d{2}:\d{2}/.test(r.texte)), JSON.stringify(r));
  const cartes = await page.$$eval("article.rc", (l) => l.map((e) => ({ carte: e.querySelector('.rc-act a[href^="#carte="]')?.getAttribute("href"), cmp: e.querySelector('.rc-act a[href^="#comparer="]')?.getAttribute("href"), raison: e.querySelector(".rc-raison")?.textContent ?? "", h: Math.min(...[...e.querySelectorAll(".rc-act a")].map((x) => x.getBoundingClientRect().height)) })));
  t(`AC-P1-01, C-13 ${nom} : chaque carte : « Sur la carte », « Comparer » et ce qui la distingue (CT-16)`, cartes.length > 0 && cartes.every((c) => c.carte && /,/.test(decodeURIComponent(c.cmp ?? "")) && /^(Ce qui le distingue|Son point fort|Le plus proche) : \S/.test(c.raison)), JSON.stringify(cartes[0]));
  if (nom === "390 × 844") {
    await page.click("article.rc .rc-act a"); await page.waitForSelector(".pop6[role=dialog] .pop6-t", { timeout: 8000 }).catch(() => null);
    t("AC-P1-01, C-13 : « Sur la carte » ouvre la Carte cadrée sur ce spot, sa bulle ouverte, même dans un groupe (CT-16, CT-27)", (await page.textContent(".pop6:not(.liste-v3) .pop6-t").catch(() => "")) === r.premier);
    await aller(page, "#carte=inconnu-xyz", 800); t("UX-05 : « #carte=<spot inconnu> » : adresse corrigée, aucun spot choisi (CT-27)", await page.evaluate(() => location.hash) === "#carte" && !(await page.$(".pop6")));
  }
  t(`premier écran ${nom} : aucune erreur`, erreurs.length === 0, erreurs.join(" | "));
  await ctx.close();
}

// Petit téléphone, alerte de vent fort plus haute que prévu (police plus large, vue en CI le 17 déc. 2026) : la carte n'est jamais vide.
for (const px of [40, 80]) {
  const { ctx, page } = await ouvrir({ width: 320, height: 568 }, { geo: true, hash: "#meteo", fiches: completer(() => true), tempete: () => true, csp: false }); await page.addStyleTag({ content: `.alerte6 { padding-bottom: ${px}px !important; }` });
  // Depuis le 24 déc. 2026 (Félix), le bandeau se lit sous la carte sur un petit téléphone : plus haut, il ne prend jamais la place des spots.
  await geolocaliser(page); await page.waitForSelector(".alerte6-bas", { timeout: 20000 }); await page.waitForTimeout(1500);
  t(`MAP-01, C-28 Météo 320 × 568 : alerte plus haute de ${px} px : des pastilles restent visibles`, (await page.$$(".mk6 .ring")).length > 0, await page.evaluate(() => `${document.querySelector(".top6").getBoundingClientRect().bottom} z${document.querySelector(".map6").dataset.zoom}`)); await ctx.close();
}

// Tempête de 13 h à 22 h UTC : sécurité de l'heure affichée (CT-02), panneau (CT-12), groupes en danger (CT-11).
{
  const auj = PARIS(MAINTENANT), d = Date.parse(`${auj}T00:00:00Z`);
  for (const [nom, vue] of [["390 × 844", { width: 390, height: 844 }], ["320 × 568", { width: 320, height: 568 }]]) {
    const { ctx, page, erreurs } = await ouvrir(vue, { geo: true, hash: "#meteo", fiches: completer(() => true), tempete: (ms) => ms >= d + 13 * 36e5 && ms <= d + 22 * 36e5 });
    await geolocaliser(page); await page.waitForSelector(".carte-v3 .ring", { timeout: 20000 }); await page.waitForTimeout(900);
    await reglerHeure(page, 16); await page.waitForTimeout(200);
    const un = await page.$eval(".mk6 .ring", (e) => e.dataset.spot ?? e.dataset.groupe.split("+")[0]);
    // CT-75 : à 320 × 568, l'alerte couvre presque toute la carte ; toucher le groupe ouvre sa liste, qui restait fermée quand le groupe glissait sous
    // l'en-tête (tête changée à l'arrivée de la météo) : le spot devenait inaccessible et le test plantait sans le dire.
    const kUn = await atteindre(page, un); t(`CT-75, C-22 Météo ${nom}, alerte de vent fort : le spot de tête est atteint en touchant son groupe, la liste reste ouverte`, kUn >= 0, `${un} : ${kUn}`);
    if (kUn < 0) { await ctx.close(); continue; }
    await page.evaluate((id) => document.querySelector(`:is(.mk6, .liste-v3) .ring[data-spot="${id}"]`).click(), un); await page.waitForSelector(".panel6, .liste-v3 .ring[data-spot]", { timeout: 8000 });
    if (!(await page.$(".panel6"))) await page.evaluate(() => document.querySelector(".liste-v3 .ring[data-spot]").click()); await page.waitForSelector(".panel6"); await page.waitForTimeout(500);
    const p16 = await page.evaluate(() => { const p = document.querySelector(".panel6").getBoundingClientRect(), h = document.querySelector(".top6").getBoundingClientRect(), vis = [...document.querySelectorAll(".days6, .chip6.day, .heure6, .alerte6")].map((e) => e.getBoundingClientRect()).filter((r) => r.height > 0 && r.top < h.bottom + 1); // bandeau sous la carte sur un petit téléphone (Félix, 24 déc. 2026) : hors de l'en-tête
      return { sec: document.querySelector(".p6-sec").textContent, raf: document.querySelector(".p6-rows").textContent, sous: p.top >= h.bottom - 1 && vis.length > 3 && vis.every((v) => v.bottom <= p.top + 1), haut: p.height, ctl: getComputedStyle(document.querySelector(".ctl6")).visibility, alerte: document.querySelector(".alerte6")?.textContent ?? "" }; });
    t(`AC-P5-01 Météo ${nom} : 47 nœuds de rafales à 16 h : « Sécurité à 16:00 : non recommandé » et sa raison (CT-02)`, /47 nœuds/.test(p16.raf) && /^Sécurité à 16:00 : non recommandé/.test(p16.sec) && /force 9/i.test(p16.sec), JSON.stringify(p16));
    t(`C-28 Météo ${nom} : le panneau ne couvre ni les jours, ni l'heure, ni l'alerte de vent fort (CT-12)`, p16.sous && p16.haut >= 80 && p16.ctl === "hidden" && /Vent fort/.test(p16.alerte), JSON.stringify(p16));
    await reglerHeure(page, 10); await page.waitForTimeout(200);
    t(`AC-P5-01 Météo ${nom} : à 10 h, avant le coup de vent, la même ligne change avec l'heure (CT-02)`, /^Sécurité à 10:00 : (aucune alerte connue|prudence)/.test(await page.textContent(".p6-sec")), await page.textContent(".p6-sec"));
    t(`tempête ${nom} : aucune erreur`, erreurs.length === 0, erreurs.join(" | ")); await ctx.close();
  }
  const { ctx, page } = await ouvrir({ width: 390, height: 844 }, { geo: true, hash: "#carte", tempete: () => true });
  await geolocaliser(page); await page.waitForSelector(".carte-v3 .ring.cluster", { timeout: 20000 }); await page.waitForTimeout(600);
  const g = await page.$$eval(".mk6 .ring.cluster", (l) => l.map((e) => ({ bang: e.querySelector(".bang")?.textContent ?? "", nom: e.getAttribute("aria-label") })));
  t("T-SEC-01, REC-07 : tempête : chaque groupe porte « ! » et son nom le dit, même si un spot sans note en fait partie (CT-11)", g.length > 0 && g.every((x) => x.bang === "!" && /danger avéré sur (?:tous|\d+)/.test(x.nom)) && g.some((x) => /danger avéré sur tous/.test(x.nom)), JSON.stringify(g.map((x) => [x.bang, x.nom.slice(0, 130)])));
  await ctx.close();
}

// Le jour choisi suit jusqu'à la fiche (CT-04) ; « 7 jours » mène au bon jour ; ECMWF prend le relais (CT-20).
{
  // AROME s'arrête 6 h avant minuit (heure de Paris) du surlendemain, quel que soit l'instant du passage : un créneau de ce jour-là peut commencer la
  // veille au soir (pleine mer juste après minuit), et il citait alors AROME à bon droit. Avant, coupé à 60 h, AROME couvrait le créneau du surlendemain
  // le 31 déc. 2026 (pleine mer du 2 janv. à 00:11, créneau dès 23:00 le 1er) : la preuve DAT-02 échouait sans défaut de l'application (CI du 31 déc.).
  const auj = PARIS(MAINTENANT), dem = PLUS(auj, 1), arome = Math.floor((parisVersMs(PLUS(auj, 2), 0) / 1000 - 6 * 3600 - H0) / 3600);
  const { ctx, page, erreurs } = await ouvrir({ width: 390, height: 844 }, { geo: true, arome });
  await geolocaliser(page); await page.waitForSelector("article.rc", { timeout: 20000 });
  const lire = async () => page.evaluate(() => ({ jour: document.querySelector(".jour-fiche")?.textContent ?? "", courbe: document.querySelector(".courbe-maree")?.getAttribute("aria-label") ?? "", ind: document.querySelector("#t-ind")?.textContent ?? "", lu: document.querySelector(".courbe-lu")?.textContent ?? "", src: document.querySelector(".ind-v3")?.textContent ?? "" }));
  const h = (await page.$eval("article.rc .rc-name a", (e) => e.getAttribute("href"))).slice(1);
  await aller(page, h); const f0 = await lire(); await aller(page, "home"); await page.click(".days6 >> text=Demain"); await page.waitForTimeout(500);
  await aller(page, (await page.$eval("article.rc .rc-name a", (e) => e.getAttribute("href"))).slice(1)); const f1 = await lire();
  t("AC-P3-02, C-04 : fiche d'aujourd'hui : la date, « maintenant » sur la courbe", f0.jour === `Pour aujourd'hui, ${DATE(auj)}` && /maintenant/.test(f0.lu), JSON.stringify(f0));
  t("AC-P3-02, C-04 : fiche ouverte depuis Demain : date, marée et indicateurs de demain, jamais « maintenant » (CT-04)", f1.jour === `Pour demain, ${DATE(dem)}` && f1.courbe.startsWith(`Marée du ${DATE(dem)}`) && (f1.ind === "" || f1.ind.includes(DATE(dem))) && !/maintenant/.test(f1.lu), JSON.stringify(f1));
  await aller(page, "carte", 900); t("C-04 : la Carte dit le jour des notes quand ce n'est pas aujourd'hui", (await page.textContent(".jour6")).includes(`demain, ${DATE(dem)}`));
  await aller(page, "home"); await page.click(".days6 >> text=7 jours"); await page.waitForSelector(".semaine-v3 .jour-v3 a"); await page.waitForTimeout(400);
  const j2 = PLUS(auj, 2); await page.click(".semaine-v3 .jour-v3:nth-child(3) a"); await page.waitForSelector(".jour-fiche"); await page.waitForTimeout(400); const f2 = await lire();
  t("AC-P3-02, C-04 : fiche ouverte depuis « 7 jours » : le jour touché, pas aujourd'hui (CT-04)", f2.jour === `Pour ${DATE(j2)}` && f2.courbe.startsWith(`Marée du ${DATE(j2)}`), JSON.stringify(f2));
  t("DAT-02, AP-04 : au-delà d'AROME, les valeurs d'ECMWF, et leur source écrite (CT-20)", /Open-Meteo \(ECMWF\)/.test(f2.src) && !/AROME/.test(f2.src), f2.src.slice(0, 200));
  t("jours : aucune erreur", erreurs.length === 0, erreurs.join(" | ")); await ctx.close();
}

// Météo relue (OFF-03, CT-07), retour du réseau (AC-P13-01, AC-P13-02, CT-08), services en panne (T-SRV-01).
{
  // CT-77 : l'horloge simulée n'avance jamais pendant qu'une demande de météo est en cours (sinon son délai de 8 s expire d'un coup et la relecture
  // est perdue par le test, pas par l'application) ; la première relecture après une heure échoue exprès : la suivante, 5 min plus tard, doit aboutir.
  let couper = false; const { ctx, page, compte } = await ouvrir({ width: 390, height: 844 }, { geo: true, horloge: true, panne: (k) => (couper && k === "meteo" ? "coupe" : null) });
  const enVol = new Set(), vol = (r) => /open-meteo/.test(r.url()), fin = (r) => enVol.delete(r);
  page.on("request", (r) => { if (vol(r)) enVol.add(r); }); page.on("requestfinished", fin); page.on("requestfailed", fin);
  const calme = async () => { await page.waitForTimeout(200); for (let i = 0; i < 100 && enVol.size; i++) await page.waitForTimeout(100); await page.waitForTimeout(150); };
  await geolocaliser(page); await page.waitForSelector("article.rc", { timeout: 20000 });
  for (let k = 0, n = -1, stable = 0; k < 10 && stable < 2; k++) { stable = n === compte.meteo ? stable + 1 : 0; n = compte.meteo; await calme(); await page.clock.runFor(3000); await calme(); } // spots que l'itinéraire IGN fait entrer à 1 h : leur météo est demandée une fois (SEC-01)
  const n0 = compte.meteo; await page.clock.runFor(20 * 6e4); await calme(); const tx20 = await texte(page), n20 = compte.meteo;
  t("OFF-03 : l'âge de la météo avance à l'écran (CT-07)", /Météo : Open-Meteo \(AROME\), il y a (1[5-9]|2\d) min/.test(tx20) && n20 === n0, tx20.match(/Météo :[^\n]*/)?.[0]);
  couper = true; let rate = -1; const ages = [];
  // fastForward, pas runFor : une relecture lancée par un minuteur pendant l'avance ne voit pas son délai de 8 s expirer dans la même avance (CT-77).
  for (let k = 0; k < 12; k++) { await page.clock.fastForward(5 * 6e4); await calme(); ages.push((await texte(page)).match(/Météo :[^\n]*/)?.[0]?.replace(/^.*il y a /, "") ?? "?"); if (couper && compte.meteo > n20) { rate = compte.meteo; couper = false; } }
  const tx70 = await page.waitForFunction(() => /Météo : Open-Meteo \(AROME\), il y a [1-5]?\d min/.test(document.body.innerText), null, { timeout: 15000 }).then(() => texte(page)).catch(() => texte(page));
  t("OFF-03 : au-delà d'une heure, la météo est relue toute seule ; une relecture en échec est refaite 5 min plus tard (CT-07, CT-77)", rate > n20 && compte.meteo > rate && /il y a [1-5]?\d min/.test(tx70.match(/Météo :[^\n]*/)?.[0] ?? ""), `${n0} ${n20} ${rate} ${compte.meteo} ${ages.join(",")} ${tx70.match(/Météo :[^\n]*/)?.[0]}`);
  await ctx.close();
}
{
  let coupe = true; const { ctx, page, compte } = await ouvrir({ width: 390, height: 844 }, { geo: true, panne: (k) => (coupe && k !== "fond" ? "coupe" : null) });
  await geolocaliser(page); await page.waitForFunction(() => /Météo : indisponible/.test(document.body?.innerText ?? ""), null, { timeout: 25000 });
  // La journée est préparée par tranches, hors de l'affichage (T-PERF-04, phase 11) : ses cartes suivent l'état de la météo de quelques millisecondes.
  await page.waitForSelector("article.rc", { timeout: 10000 });
  const avant = await texte(page); coupe = false; await ctx.setOffline(true); await page.waitForTimeout(200); await ctx.setOffline(false);
  const ok = await page.waitForFunction(() => /Météo : Open-Meteo \(AROME\)/.test(document.body?.innerText ?? "") && /(^|[^~\d])20 min jusqu'au poste|(^|[^~\d])20 min(?! jusqu)/m.test(document.querySelector("article.rc")?.innerText ?? ""), null, { timeout: 15000 }).then(() => true).catch(() => false);
  t("AC-P13-01, AC-P13-02 : au retour du réseau, la météo et les temps de route sont relus (CT-08)", /estimation/.test(avant) && ok, `${JSON.stringify(compte)} ${(await texte(page)).match(/Météo :[^\n]*/)?.[0]}`);
  await ctx.close();
}
for (const [nom, p] of [["erreur 500", 500], ["quota 429", 429], ["réponse de forme inattendue", "forme"]]) {
  const { ctx, page, erreurs, compte } = await ouvrir({ width: 390, height: 844 }, { geo: true, panne: () => p });
  await geolocaliser(page); await page.waitForFunction(() => /Météo : indisponible/.test(document.body?.innerText ?? ""), null, { timeout: 25000 }); await page.waitForSelector("article.rc"); const tx = await texte(page);
  t(`T-SRV-01 ${nom} : météo « indisponible : sécurité à vérifier », route « estimation », vigilance « non lue », liste montrée`, /Météo : indisponible : sécurité « à vérifier »/.test(tx) && (await page.$$("article.rc.nv")).length === 5 && (await page.$$("article.rc:not(.nv)")).length === 0 && /~\d+ min[^\n]*estimation/.test(tx) && /Vigilance non lue/.test(tx));
  const n1 = compte.meteo; await page.waitForTimeout(2500); if (p === 429) t("T-SRV-01 quota 429 : aucun nouvel essai (06 § 3)", compte.meteo === n1, `${n1} ${compte.meteo}`);
  await aller(page, "carte", 1200); t(`T-SRV-01 ${nom} : Carte : fond indisponible dit en clair, pastilles là`, /Fond de carte indisponible/.test(await texte(page)) && (await page.$$(".mk6 .ring")).length > 0);
  await aller(page, "meteo"); await page.waitForFunction(() => /Vent : aucune donnée reçue/.test(document.body?.innerText ?? ""), null, { timeout: 12000 }).catch(() => null); t(`T-SRV-01 ${nom} : Météo : aucune donnée reçue, jamais un écran bloqué`, /Vent : aucune donnée reçue/.test(await texte(page)));
  await page.click(".place6-f"); await page.fill('[role="dialog"] input', "Brest"); await page.waitForFunction(() => /Aucun lieu trouvé/.test(document.querySelector('[role="dialog"]')?.textContent ?? ""), null, { timeout: 15000 }).catch(() => null);
  t(`T-SRV-01 ${nom} : recherche de lieu : le service manque, coordonnées et épingle restent`, /Aucun lieu trouvé \(lieu inconnu, ou service injoignable\)/.test(await page.textContent('[role="dialog"]')) && await page.isVisible("text=Poser l'épingle ici"));
  t(`T-SRV-01 ${nom} : aucune erreur de programme`, erreurs.length === 0, erreurs.join(" | ")); await ctx.close();
}

// Home n'affiche que les créneaux en cours ou à venir (Félix, 17 déc. 2026, 13 h 47) ; la Carte et la fiche gardent la journée entière.
{
  const auj = PARIS(MAINTENANT), Z0 = Date.parse(`${auj}T00:00:00Z`), DEC = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", hour: "2-digit", hourCycle: "h23" }).format(Z0 + 12 * 36e5)) - 12, H = (h) => Z0 + (h - DEC) * 36e5;
  const inconnue = { statut: "INCONNU", origine: "v3", raison: "essai" }, sur = (debut, fin) => (l) => l.map((f) => ({ ...f, tide_approaches: { ...f.tide_approaches, basse: { statut: "INFÉRÉ", origine: "v3", texte: "essai", valeur: [{ id: "bm", reference: "BM", debut_h: debut, fin_h: fin, priorite: "prime" }] }, montante: inconnue, haute: inconnue, descendante: inconnue } }));
  const min = (x) => { const m = /(\d\d):(\d\d)–(\d\d):(\d\d)/.exec(x); return m ? [m[1] * 60 + +m[2], m[3] * 60 + +m[4]] : null; };
  // L'écran se refait seul à la fin d'un créneau : horloge d'essai avancée, sans toucher l'écran.
  { const l0 = async (page) => (await page.$$eval("article.rc .rc-time", (e) => e.map((x) => x.textContent))).map(min).filter(Boolean), { ctx, page } = await ouvrir({ width: 390, height: 844 }, { geo: true, horloge: true, debut: H(12) }); await geolocaliser(page); for (let i = 0; i < 40 && !(await page.$("article.rc")); i++) { await page.clock.runFor(500); await page.waitForTimeout(150); }
    const a = await l0(page); await page.clock.runFor(4 * 36e5); await page.waitForTimeout(600); await page.clock.runFor(1000); const b = await l0(page); t("C-04 : page laissée ouverte de 12 h à 16 h : les créneaux finis entre-temps ont disparu", a.length > 0 && b.length > 0 && b.every(([d, f]) => f < d || f > 16 * 60), JSON.stringify([a, b])); await ctx.close(); }
  for (const h of [12, 16]) { const { ctx, page } = await ouvrir({ width: 390, height: 844 }, { geo: true, heure: H(h) }); await geolocaliser(page); await page.waitForSelector("article.rc", { timeout: 20000 }); await page.waitForTimeout(400);
    const l = (await page.$$eval("article.rc .rc-time", (e) => e.map((x) => x.textContent))).map(min).filter(Boolean); t(`C-04, AC-P1-01 : Home à ${h} h : aucune carte avec un créneau terminé`, l.length > 0 && l.every(([d, f]) => f < d || f > h * 60), JSON.stringify(l)); await ctx.close(); }
  // Une seule fenêtre courte par basse mer, décalée pour qu'aucune ne touche la fin de soirée : à 23 h 30, tout est passé.
  const { mareeDuPort } = await import("../src/bord/v3/creneaux.js"), R = JSON.parse(fs.readFileSync(path.join(root, "data/maree/ports.json"), "utf8")), soir = H(23.5), bm = Object.keys(R.ports).flatMap((p) => mareeDuPort(auj, p, R).events.filter((e) => e.type === "BM").map((e) => e.ms));
  const k = [0, -1, -2, -3, -4, -5, 1, 2].find((d) => bm.every((ms) => { const x = ms + d * 36e5; return x + 9e5 < soir || x - 9e5 > soir + 36e5; })) ?? 0;
  const { ctx, page, erreurs } = await ouvrir({ width: 390, height: 844 }, { geo: true, heure: soir, fiches: sur(k, k + 0.1) }); await geolocaliser(page); await page.waitForSelector(".prochain-v3", { timeout: 20000 }).catch(() => null); await page.waitForSelector(".suite-v3 article.rc", { timeout: 10000 }).catch(() => null);
  const s = (await texte(page)).replace(/\s+/g, " "), pe = await page.$eval(".prochain-v3", (e) => e.getBoundingClientRect().bottom < innerHeight - 64).catch(() => false); t("C-04, AC-P1-01 : 23 h 30, plus aucun créneau : Home le dit, donne le prochain (demain) et les cartes de demain", /Plus aucun créneau aujourd'hui/.test(s) && /Prochain créneau : demain, \d\d:\d\d–\d\d:\d\d, .+\(sécurité à vérifier\)/.test(s) && /Où pêcher demain/.test(s) && (await page.$$(".suite-v3 article.rc")).length > 0 && pe && termesInterdits(s).length === 0, `${pe} ${s.slice(0, 900)}`);
  if (CAP) await page.screenshot({ fullPage: true, path: path.join(CAP, "home-fini-390.png") });
  // La Carte et la fiche gardent la journée entière, créneaux passés compris (Félix, 17 déc. 2026, 17 h 05).
  await aller(page, "carte", 1200); const nc = await page.$$eval(".mk6 .ring .v", (l) => l.filter((e) => /\d/.test(e.textContent)).length); t("MAP-04, C-04 : 23 h 30 : la Carte garde les notes du jour, créneaux passés compris", nc > 0, String(nc));
  await aller(page, "spot=bendy", 900); await page.waitForSelector(".fiche-v3:not([aria-busy])"); const ff = await texte(page); t("AC-P3-02, C-04 : 23 h 30 : la fiche garde le créneau du jour, déjà passé", /Pour aujourd'hui/.test(ff) && /\d\d:\d\d–\d\d:\d\d/.test(ff), ff.slice(0, 600));
  await aller(page, "home", 900); await page.waitForSelector(".suite-v3 article.rc");
  await page.click(".suite-v3 article.rc .rc-name a"); await page.waitForSelector(".fiche-v3:not([aria-busy])", { timeout: 10000 }); t("C-04, AC-P3-02 : une carte de demain ouvre la fiche de demain, nommée", (await page.textContent(".jour-fiche").catch(() => "")).includes(DATE(PLUS(auj, 1))), await page.textContent(".jour-fiche").catch(() => "absent"));
  t("Home, fin de journée : aucune erreur", erreurs.length === 0, erreurs.join(" | ")); await ctx.close();
}

// Groupes sur tous les écrans (T-AFF-09, C-22 ; délégué par Félix, 17 déc. 2026, 18 h 58) : zoom si tout le groupe tient ensuite à l'écran, sinon sa liste ;
// aucun spot ne sort de l'écran, trois touchers au plus, petit téléphone et alerte de vent fort compris.
const FORT = { tempete: () => true }, PETIT = { width: 320, height: 568 };
for (const [quoi, hash, vue, max, o] of [["Météo 390 × 844, alerte de vent fort", "#meteo", { width: 390, height: 844 }, 3, FORT], ["Carte 320 × 568", "#carte", PETIT, 3, {}], ["Météo 320 × 568", "#meteo", PETIT, 3, {}], ["Météo 320 × 568, alerte de vent fort", "#meteo", PETIT, 3, FORT]]) {
  const { ctx, page } = await ouvrir(vue, { geo: true, reduit: true, hash, fiches: completer(() => true), ...o }); await geolocaliser(page); await page.waitForSelector(".carte-v3 .ring", { timeout: 20000 }); await page.waitForTimeout(700);
  const vue0 = async () => { await page.keyboard.press("Escape"); await page.click('[aria-label="Vue d\'ensemble"]', { force: true }); await page.waitForTimeout(300); }; await vue0();
  // La météo des spots arrive par vagues et les groupes se refont à chaque arrivée : on attend des groupes inchangés pendant 3 s (20 s au plus)
  // avant de les relever ; sinon un spot relevé dans un groupe pouvait être seul ensuite (CI du 31 déc. 2026).
  const signature = () => page.evaluate(() => [...document.querySelectorAll(".mk6 .ring")].map((e) => e.dataset.groupe ?? e.dataset.spot).sort().join("|"));
  for (let n = 0, avant = await signature(), stable = 0; n < 40 && stable < 6; n++) { await page.waitForTimeout(500); const apres = await signature(); stable = apres === avant ? stable + 1 : 0; avant = apres; }
  const ids = await page.evaluate(() => [...document.querySelectorAll(".mk6 .ring.cluster")].flatMap((e) => e.dataset.groupe.split("+"))), k = []; for (const id of ids) { k.push([id, await atteindre(page, id)]); await vue0(); }
  const ko = k.filter(([, n]) => n < 1 || n > max); t(`T-AFF-09, C-22 ${quoi} : chaque spot groupé est atteint en touchant, en ${max} touchers au plus`, ids.length > 10 && ko.length === 0, ko.join(" ; ")); await ctx.close();
}

// Consignes toujours visibles (CT-09), fiche sans position (CT-15), jauge et niveaux (CT-17).
{
  const { ctx, page, erreurs } = await ouvrir({ width: 390, height: 844 }, { hash: "#spot=callot" });
  await page.waitForSelector(".fiche-v3:not([aria-busy]) .consignes-v3", { timeout: 15000 });
  const c = await page.evaluate(() => { const e = document.querySelector(".consignes-v3"); return { t: e.textContent, replie: !!e.closest("details"), vis: e.getBoundingClientRect().height > 60, h1: document.querySelector("#contenu h1").textContent, tx: document.body.innerText }; });
  t("SEC-04, AC-P3-01 : île Callot, sans créneau : les consignes de l'îlot sont visibles sans rien ouvrir (CT-09)", !c.replie && c.vis && /marée|chaussée|îlot|île/i.test(c.t), c.t.slice(0, 200));
  t("AC-P14-02, UX-05 : fiche ouverte sans position (page rechargée, adresse partagée) : le spot est montré, la position demandée pour la route (CT-15)", /Callot/.test(c.h1) && !/Spot introuvable/.test(c.tx) && /Route : inconnue : choisis une position/.test(c.tx));
  await aller(page, "#spot=goury", 900); await page.waitForSelector("#niv-corps", { timeout: 15000 });
  const niv = () => page.$eval("#niv-corps", (e) => ({ n: e.dataset.niveau, t: e.textContent })), r = await niv(); await page.focus("#niv-rapide"); await page.keyboard.press("ArrowRight"); const d = await niv(); await page.keyboard.press("ArrowRight"); const x = await niv();
  t("C-43, SPOT-03 : approche et stratégie en Vue rapide, Détails, Expert, au clavier ; chaque niveau en dit plus (CT-17)", r.n === "rapide" && d.n === "details" && x.n === "expert" && r.t.length < d.t.length && d.t.length < x.t.length && /Stationnement/.test(d.t) && /déduit|vérifié/.test(x.t) && !/\(déduit|\(vérifié/.test(d.t));
  await aller(page, "#spot=callot", 700); const autre = (await niv()).n; await page.reload(); await aller(page, "#spot=goury", 1200); await page.waitForSelector("#niv-corps", { timeout: 15000 });
  t("C-43 : le niveau est gardé par spot, même au rechargement (CT-17)", autre === "rapide" && (await niv()).n === "expert");
  const avant = await page.textContent(".courbe-lu"); await page.focus(".courbe-lire"); for (let k = 0; k < 12; k++) await page.keyboard.press("ArrowRight"); const clavier = await page.textContent(".courbe-lu");
  const b = await page.locator(".courbe-maree").boundingBox(); await page.mouse.move(b.x + b.width * 0.5, b.y + 60); await page.mouse.down(); await page.mouse.move(b.x + b.width * 0.75, b.y + 60, { steps: 6 }); await page.mouse.up(); const doigt = await page.textContent(".courbe-lu"), hd = Number(/^(\d\d):(\d\d)/.exec(doigt)?.[1]);
  t("C-41 : glisser sur la courbe de marée, au doigt ou au clavier : heure, hauteur, sens, vent et houle du moment (CT-17)", [avant, clavier, doigt].every((y) => /^\d{2}:\d{2} · \d+,\d m, marée (montante|descendante)/.test(y) && /nœuds/.test(y) && /houle 0,5 m/.test(y)) && new Set([avant, clavier, doigt]).size === 3 && hd >= 17 && hd <= 19, `${avant} | ${clavier} | ${doigt}`);
  t("C-10 : jauge fine de la Confiance, remplie à sa valeur, « ne change pas le rang » (CT-17)", await page.$eval(".gauge.thin", (e) => { const m = e.querySelector('[role="meter"]'); return !!m && Number(m.getAttribute("aria-valuenow")) === Number(e.dataset.confiance) && m.querySelector(".fill").style.width === `${e.dataset.confiance}%` && /ne change pas le rang/.test(e.textContent); }));
  t("fiche sans position : aucune erreur", erreurs.length === 0, erreurs.join(" | ")); await ctx.close();
}

// Portbail et Régnéville : créneaux raccourcis à la mi-marée, dits à l'écran (Félix, 17 déc. 2026, 21 h 13 ; CT-39).
for (const scheme of /** @type {const} */ (["light", "dark"])) for (const id of ["portbail", "regneville"]) {
  const { ctx, page } = await ouvrir({ width: 390, height: 844 }, { hash: `#spot=${id}`, heure: "2026-12-24T06:00:00Z", scheme });
  await page.waitForSelector(".raccourci-v3", { timeout: 15000 }).catch(() => null); await page.click("text=/^Créneaux du jour/").catch(() => null);
  const l = await page.$$eval("details[open] .lrow", (e) => e.map((x) => x.textContent)), dit = await page.textContent(".raccourci-v3").catch(() => "");
  t(`CT-39 : ${id}, ${scheme} : créneau raccourci dit, créneau d'avant pleine mer « Non recommandé »`, /raccourcis à la mi-marée/.test(dit) && l.filter((x) => / · raccourci$/.test(x)).length === 2 && l.filter((x) => /^(04:|17:).*Non recommandé/.test(x)).length === 2, l.join(" | "));
  if (CAP) await page.screenshot({ path: path.join(CAP, `fiche-${id}-raccourci-${scheme}.png`), fullPage: true });
  await ctx.close();
}

// Hors ligne : bandeau lisible, rien sous la barre d'onglets (AC-P13-04, CT-13).
for (const [nom, vue, scheme] of [["390 × 844", { width: 390, height: 844 }, "light"], ["320 × 568, foncé", { width: 320, height: 568 }, "dark"]]) {
  const { ctx, page } = await ouvrir(vue, { geo: true, scheme }); await geolocaliser(page); await page.waitForSelector("article.rc", { timeout: 20000 }); await aller(page, "carte", 500); await aller(page, "meteo", 500); await ctx.setOffline(true); await page.waitForTimeout(400);
  for (const e of ["home", "carte", "meteo", "journal"]) {
    await aller(page, e, 700);
    const r = await page.evaluate(() => { const b = document.querySelector(".horsligne6"), R = b.getBoundingClientRect(), nav = document.querySelector(".navwrap").getBoundingClientRect(), pts = [0.1, 0.5, 0.9].every((f) => { const x = document.elementFromPoint(R.left + R.width * f, R.top + R.height / 2); return !!x && b.contains(x); });
      const bas = [...document.querySelectorAll(".legend6, .ctl6, .attrib")].every((x) => x.getBoundingClientRect().bottom <= nav.top + 1), h = document.querySelector(".hdr6")?.getBoundingClientRect(); return { pts, bas, hdr: !h || h.top >= R.bottom - 1, haut: R.top }; });
    t(`AC-P13-04 ${nom}, ${e} : bandeau « hors ligne » entier et lisible, boutons au-dessus de la barre (CT-13)`, r.pts && r.bas && r.hdr && r.haut === 0, JSON.stringify(r));
  }
  await ctx.close();
}

// Couleur d'accent (Félix, 17 déc. 2026, 10 h 02 et 10 h 34 : « Marine ») : chaque endroit de la décision, lu à l'écran dans les deux thèmes.
for (const [scheme, btn, encre, encreBtn] of [["light", "rgb(23, 43, 58)", "rgb(23, 43, 58)", "rgb(243, 241, 235)"], ["dark", "rgb(233, 220, 198)", "rgb(240, 120, 36)", "rgb(19, 32, 45)"]]) {
  const { ctx, page } = await ouvrir({ width: 390, height: 844 }, { geo: true, scheme }), ORANGE = "rgb(240, 120, 36)", faux = [];
  const lire = async (nom, attendu, sel, prop, pseudo) => { const v = await page.evaluate(([q, c, ps]) => { const e = document.querySelector(q); return e ? getComputedStyle(e, ps || undefined)[c] : "absent"; }, [sel, prop, pseudo]); if (v !== attendu) faux.push(`${nom} ${v}`); };
  // Permission accordée : la position est prise à l'ouverture (P11-POS) ; le bouton principal se lit dans la feuille de position.
  await page.waitForFunction(() => !/aucune/.test(document.querySelector(".place6-f")?.getAttribute("aria-label") ?? "aucune"), null, { timeout: 15000 }).catch(() => null);
  await page.click(".place6-f"); await page.waitForSelector('[role="dialog"] .btn.primary');
  await lire("slogan", encre, ".slogan6 .o", "color"); await lire("bouton principal", btn, '[role="dialog"] .btn.primary', "backgroundColor"); await lire("texte du bouton", encreBtn, '[role="dialog"] .btn.primary', "color");
  await page.keyboard.press("Escape"); await page.waitForSelector('[role="dialog"]', { state: "detached" }); await lire("onglet actif", ORANGE, '.nav a[aria-current="page"]', "backgroundColor", "::before"); await lire("mode choisi", ORANGE, 'a.modecard6[aria-current="page"]', "borderTopColor");
  await geolocaliser(page); await page.waitForSelector("article.rc", { timeout: 20000 });
  await aller(page, "meteo", 1200); await lire("bouton de position", encre, ".place6-loc", "color"); await lire("repère de position", ORANGE, ".ref6", "backgroundColor"); await lire("curseur d'heure", ORANGE, ".heure6 input", "accentColor"); await lire("surtitre", encre, ".eyebrow6", "color");
  await aller(page, "journal", 700); await lire("bouton du Journal", btn, ".btn.primary", "backgroundColor");
  t(`V3-028, couleur d'accent (Félix, 17 déc. 2026, « Marine »), thème ${scheme === "light" ? "clair" : "foncé"} : la bonne à chaque endroit, Journal compris`, faux.length === 0, faux.join(" ; ")); await ctx.close();
}

// Poste recouvert à marée haute (Félix, 17 déc. 2026, 10 h 30), consigne la plus prudente de la fiche (Félix, 17 déc. 2026, 11 h 06 : Kernic, coefficient ;
// Leydé, poste engagé) : « Non recommandé » avec sa raison, à Home, sur la Carte, dans la fiche et la comparaison. Leydé garde son engagement réel (3) : houle de
// 0,5 m pour 0,3 m admis ; à l'engagement 2 d'avant, ce ne serait qu'une alerte.
{
  const inconnue = { statut: "INCONNU", origine: "v3", raison: "essai" }, sur = (id, f) => (l) => l.map((x) => (x.id === id ? f(x) : x));
  const CAS = [
    ["bendy", "poste recouvert à la pleine mer du créneau", /pleine mer à \d{2}:\d{2} \(coefficient \d+\) pendant le créneau : poste recouvert à marée haute/i, (f) => ({ ...f, safety: { ...f.safety, acces_maree: { statut: "INFÉRÉ", origine: "v3", valeur: ["submersible_a_pleine_mer"], texte: "essai" } },
      tide_approaches: { ...f.tide_approaches, basse: inconnue, montante: inconnue, descendante: inconnue, haute: { statut: "INFÉRÉ", origine: "v3", texte: "essai", valeur: [{ id: "pm", reference: "PM", debut_h: -1, fin_h: 1, priorite: "prime" }] } } })],
    ["kernic", "coefficient au-dessus du maximum de la fiche", /coefficient \d+ > 15/i, (f) => ({ ...f, safety: { ...f.safety, coef_max: { ...f.safety.coef_max, valeur: 15 } } })],
    ["leyde", "houle au-dessus du maximum sur un poste devenu engagé", /houle 0[.,]5 m > maximum 0[.,]3 m \(poste engagé\)/i, (f) => ({ ...f, safety: { ...f.safety, houle_max_m: { ...f.safety.houle_max_m, valeur: 0.3 } } })],
  ];
  for (const [ID, quoi, RAISON, f] of CAS) {
    const { ctx, page } = await ouvrir({ width: 390, height: 844 }, { geo: true, fiches: sur(ID, f) }); await geolocaliser(page); await page.waitForSelector("article.rc", { timeout: 20000 });
    const home = await page.$$eval("article.rc .rc-name a", (l) => l.map((e) => e.getAttribute("href")));
    t(`SEC-04, REC-05 : Home : ${quoi} : jamais parmi les cartes`, home.length > 0 && !home.some((h) => h.endsWith(ID)), home.join());
    await aller(page, `carte=${ID}`, 1500); const carte = { n: await page.$eval(`:is(.mk6, .liste-v3) .ring[data-spot="${ID}"]`, (e) => `${e.className} ${e.getAttribute("aria-label")}`).catch(() => "absent"), b: await page.textContent(".pop6:not(.liste-v3)").catch(() => "") };
    t(`SEC-04, MAP-04 : Carte : ${quoi} : pastille barrée avec « ! », bulle avec la raison`, /\bnr\b/.test(carte.n) && /danger : non recommandé/.test(carte.n) && RAISON.test(carte.b), JSON.stringify(carte));
    await aller(page, `spot=${ID}`, 900); await page.waitForSelector(".fiche-v3:not([aria-busy])"); const fi = await texte(page); t(`SEC-04, AC-P3-01 : fiche : ${quoi} : « Non recommandé » et sa raison, sans rien ouvrir`, /Non recommandé/.test(fi) && RAISON.test(fi), fi.slice(0, 700));
    await aller(page, `comparer=${ID},${home[0].replace(/^.*=/, "")}`, 900); const co = await page.textContent(".comparer-v3"); t(`SEC-04, T-CMP-01 : comparaison : ${quoi} : « Non recommandé » face à l'autre spot`, /SécuritéNon recommandé/.test(co), co.slice(0, 300));
    await ctx.close();
  }
}

// Adresse partagée d'une fiche (CT-15, CT-23) : elle s'ouvre avec sa seule fiche, sans attendre les 123 autres ni télécharger la photo de Home ; puis tout arrive.
{
  const { ctx, page } = await ouvrir({ width: 390, height: 844 }, { geo: true }); const vus = []; page.on("request", (r) => vus.push(r.url())); let bloque = true, lache = () => {};
  // Liste complète et liste allégée de Home (P11-PERF-POS) retenues toutes deux : la fiche s'ouvre avec son seul fichier.
  await ctx.route(/\/bord-v3\/fiches(?:-moteur)?\.json$/, async (r) => { if (bloque) await new Promise((f) => { const avant = lache; lache = () => { avant(); f(null); }; }); return r.fulfill({ json: /-moteur/.test(r.request().url()) ? FICHES.map(ficheMoteur) : FICHES }); });
  await page.goto("about:blank"); vus.length = 0; await page.goto(`${BASE}#spot=goury`); await page.waitForSelector(".fiche-v3 .courbe-maree", { timeout: 15000 }).catch(() => null);
  const tx = await texte(page), hero = await page.evaluate(() => document.querySelectorAll(".heroc6").length);
  t("T-PERF-01, AC-P3-01 : fiche d'une adresse partagée ouverte avec son seul fichier ; photo de Home jamais demandée", /Goury/.test(tx) && /Consignes de sécurité du poste/.test(tx) && vus.some((u) => u.endsWith("/fiches/goury.json")) && hero === 0 && !vus.some((u) => /granit-crique/.test(u)), `${vus.filter((u) => /fiches|photos/.test(u)).join()} ${tx.slice(0, 150)}`);
  bloque = false; lache(); await aller(page, "home", 400); await geolocaliser(page); t("T-PERF-01 : les autres spots arrivent ensuite : le classement est complet", await page.waitForSelector("article.rc", { timeout: 20000 }).then(() => true).catch(() => false));
  await page.goto("about:blank"); await page.goto(`${BASE}#spot=inexistant`); t("01 § 3 : adresse d'un spot inconnu : dit introuvable", await page.waitForSelector("text=Spot introuvable", { timeout: 15000 }).then(() => true).catch(() => false));
  await ctx.close();
}

// L'application s'ouvre sans réseau (OFF-01, CT-05) : copie hors ligne de la V3, météo de l'appareil avec son âge, marée calculée ; V2 intacte.
{
  let coupe = false; // réponses simulées refusées elles aussi une fois hors ligne : la météo ne peut venir que de l'appareil
  const { ctx, page, erreurs } = await ouvrir({ width: 390, height: 844 }, { geo: true, sw: true, panne: () => (coupe ? "coupe" : null) });
  await page.evaluate(async () => { const c = await caches.open("guide-bar-essai"); await c.put("/autre", new Response("V2")); });
  await geolocaliser(page); await page.waitForSelector("article.rc", { timeout: 20000 });
  const copie = await page.evaluate(async () => { const r = await Promise.race([navigator.serviceWorker.ready, new Promise((f) => setTimeout(() => f(null), 15000))]); if (!r) return { portee: "jamais installé", controle: false, n: 0, fiches: false }; for (let i = 0; i < 100 && !navigator.serviceWorker.controller; i++) await new Promise((f) => setTimeout(f, 100)); const k = (await caches.keys()).find((x) => x.startsWith("spumy-v3-") && x !== "spumy-v3-photos"), l = k ? (await (await caches.open(k)).keys()).map((q) => new URL(q.url).pathname) : []; return { portee: new URL(r.scope).pathname, controle: !!navigator.serviceWorker.controller, k, n: l.length, fiches: l.some((x) => x.endsWith("/fiches.json")) }; });
  t("OFF-01 : service worker propre à la V3, versionné, à sa seule portée ; fiches et marées copiées (CT-05)", copie.portee === "/bord-v3/" && copie.controle && copie.n > 25 && copie.fiches, JSON.stringify(copie));
  await page.waitForTimeout(500); coupe = true; await ctx.setOffline(true); server.closeAllConnections?.();
  // Titre attendu, pas le premier titre venu : la position reprise et la journée, préparée par tranches (phase 11), suivent de quelques instants.
  await page.goto(BASE, { timeout: 15000 }).catch(() => null); await page.waitForFunction(() => /Choisis ta position|autour de ta position|spot/i.test(document.querySelector("h1")?.textContent ?? ""), null, { timeout: 8000 }).catch(() => null);
  const titre = await page.waitForSelector("h1", { timeout: 8000 }).then((e) => e.textContent()).catch(() => "");
  t("OFF-01 : rechargée sans réseau, la V3 s'ouvre (CT-05)", /Choisis ta position|autour de ta position|spot/i.test(titre), titre); // position du téléphone autorisée : relue à l'ouverture (AC-P14-01)
  // Autorisée, la position est relue à l'ouverture (AC-P14-01) : pas de seconde lecture pendant que la première se calcule ; sinon, « Me géolocaliser ».
  if (!await page.waitForFunction(() => /Brest|Ma position/.test(document.querySelector(".place6-f, .hbar6-place")?.textContent ?? ""), null, { timeout: 8000 }).then(() => true, () => false)) await geolocaliser(page).catch(() => null);
  await page.waitForSelector("article.rc", { timeout: 20000 }).catch(() => null); await page.waitForFunction(() => document.querySelectorAll("article.rc").length === 5, null, { timeout: 10000 }).catch(() => null); const tx = await texte(page);
  t("OFF-01, OFF-03, AC-P13-01 : rouverte sans réseau : météo gardée sur l'appareil avec son âge et l'heure des données (CT-05)", /Hors ligne : données de \d{2}:\d{2}/.test(tx) && /Météo : Open-Meteo \(AROME\), il y a \d+ min/.test(tx) && (await page.$$("article.rc")).length === 5, tx.slice(0, 300));
  await aller(page, (await page.$eval("article.rc .rc-name a", (e) => e.getAttribute("href")).catch(() => "#home")).slice(1), 900);
  t("T-OFF-01, AC-P13-02 : rouverte sans réseau : la fiche, sa marée et sa lumière calculées sur l'appareil (CT-05)", /pleine mer \d{2}:\d{2}/.test(await page.getAttribute(".courbe-maree", "aria-label").catch(() => "")) && /lever \d{2}:\d{2}, coucher/.test(await texte(page)));
  t("OFF-01 : les copies des autres applications de l'adresse (V2) ne sont pas touchées", await page.evaluate(async () => (await caches.keys()).includes("guide-bar-essai")));
  t("OFF-01 : aucune erreur", erreurs.length === 0, erreurs.join(" | ")); await ctx.close();
}

// Bascule Shore / Offshore (T-NAV-02) : position, jour et cadrage retrouvés ; aucune donnée d'un mode dans l'autre ; carte de départ (CT-28).
{
  const { ctx, page } = await ouvrir({ width: 390, height: 844 }, { geo: true });
  await page.evaluate(() => { localStorage.setItem("bar:offshore:spots", JSON.stringify([{ id: "b-1", name: "Épave" }])); localStorage.setItem("bar:reglages", "{\"x\":1}"); });
  await geolocaliser(page); await page.waitForSelector("article.rc", { timeout: 20000 }); await page.click(".days6 >> text=Demain"); await aller(page, "carte", 1200);
  await page.click('[aria-label="Zoomer"]'); await page.waitForTimeout(700); const z = await page.getAttribute(".map6", "data-zoom"), tuilesV = await page.getAttribute(".map6", "data-tuiles");
  const cles = () => page.evaluate(() => JSON.stringify(Object.fromEntries(Object.keys(localStorage).filter((k) => k.startsWith("bar:")).sort().map((k) => [k, localStorage.getItem(k)])))), c0 = await cles();
  const vu = await page.evaluate(() => /Épave/.test(document.body.innerText));
  // P12-N01 : Offshore mène au BATEAU V3, dans la même page ; Shore y ramène : position, jour et cadrage gardés, sans recharger.
  await page.click('.hdr6 a[lang="en"]:has-text("Offshore")'); await page.waitForSelector(".home-bateau-v3, :text('Avec quel bateau ?')", { timeout: 10000 }).catch(() => null);
  const bat = await page.evaluate(() => ({ adresse: location.hash, courant: document.querySelector('.modes6 a[aria-current="page"] b')?.textContent ?? null, garde: localStorage.getItem("spumy:v3:mode-app"), v2: document.querySelector('a.lien-v2-b6')?.getAttribute("href") ?? null }));
  t("P12-N01, T-NAV-02 : Offshore ouvre le BATEAU V3 (marqué « page en cours »), mode gardé sur l'appareil", bat.adresse === "#bateau" && bat.courant === "Offshore" && bat.garde === "bateau", JSON.stringify(bat));
  await page.click('.modes6 a.modecard6:has-text("Shore")'); await page.waitForSelector("article.rc", { timeout: 20000 }); await aller(page, "carte", 1200); await page.waitForSelector(".carte-v3 .ring", { timeout: 20000 }); await page.waitForTimeout(900);
  t("T-NAV-02, P12-N01 : aller en Offshore puis revenir : position, jour et cadrage gardés, mode BORD gardé", /Brest/.test(await page.textContent(".place6-f")) && /demain/.test(await page.textContent(".jour6")) && await page.getAttribute(".map6", "data-zoom") === z && await page.getAttribute(".map6", "data-tuiles") === tuilesV && await page.evaluate(() => localStorage.getItem("spumy:v3:mode-app")) === "bord", `${z} ${await page.getAttribute(".map6", "data-zoom")}`);
  t("T-NAV-02 : le mode Shore n'affiche ni ne change aucune donnée du mode Offshore", !vu && (await cles()).includes("Épave") && JSON.parse(await cles())["bar:reglages"] === JSON.parse(c0)["bar:reglages"]);
  await page.reload(); await page.waitForSelector(".place6-f"); t("PRV-01, T-NAV-02 : la position gardée pour l'aller-retour est oubliée ensuite (la position du téléphone est reprise par la règle d'ouverture, P11-POS, jamais lue du stockage)", await page.evaluate(() => JSON.parse(sessionStorage.getItem("spumy:v3:visite") ?? "{}").position ?? null) === null);
  // Bascule persistante (P12-N01) : une ouverture sans adresse revient au dernier mode ouvert ; une adresse donnée l'emporte.
  await page.goto(`${BASE}#bateau`); await page.waitForTimeout(600); await page.goto(BASE); await page.waitForTimeout(900); const p1 = await page.evaluate(() => location.hash || document.documentElement.dataset.ecran || "");
  const p1b = !!(await page.$(".home-bateau-v3")) || /Avec quel bateau \?/.test(await texte(page));
  await page.goto(`${BASE}#carte`); await page.waitForTimeout(600); await page.goto(BASE); await page.waitForSelector(".place6-f", { timeout: 10000 }).catch(() => null); const p2 = !!(await page.$(".modes6"));
  // Revue R3 : mode BATEAU gardé, puis adresse donnée (fiche partagée, spot choisi sur la carte, ancienne adresse de guide) : l'adresse l'emporte.
  const gagnent = [];
  for (const h of ["#spot=armorique", "#carte=armorique", "#guide=brest&ancre=spots"]) { await page.goto(`${BASE}#bateau`); await page.waitForTimeout(500); await page.goto(`${BASE}${h}`); await page.waitForTimeout(700); gagnent.push([h, !(await page.$(".home-bateau-v3")) && !/Avec quel bateau \?/.test(await texte(page))]); }
  t("P12-N01 : ouverture sans adresse : le dernier mode ouvert (BATEAU, puis BORD) ; jamais forcé sur une adresse donnée (fiche, carte, guide)", p1b && p2 && gagnent.every(([, ok]) => ok), JSON.stringify({ p1, p1b, p2, gagnent }));
  await ctx.close();
  const b = await ouvrir({ width: 1280, height: 800 }, { geo: true, hash: "#carte" }); await geolocaliser(b.page); await b.page.waitForSelector(".carte-v3 .ring", { timeout: 20000 }); await b.page.waitForTimeout(900);
  const lu = () => b.page.evaluate(() => ({ n: Number(document.querySelector(".chip6 b").textContent), p: Number(/^(\d+) spots à 1 h/.exec(document.querySelector(".carte-pied").textContent)?.[1]) })), depart = await lu(); await b.page.click('[aria-label="Dézoomer"]'); await b.page.waitForTimeout(700); const apres = await lu();
  t("MAP-01, MAP-04 bureau : au départ, seulement les spots à 1 h de route ou moins ; dézoomer montre les autres (Félix, 11 déc. 2026 ; CT-28)", depart.n > 0 && depart.n <= depart.p && apres.n > depart.n, JSON.stringify({ depart, apres }));
  await b.ctx.close();
}

// 11. Corrections du contrôle n° 2 du 17 déc. 2026 (docs/rapports/v3/PHASE-10-CONTROLE.md) : chaque essai échoue sans sa correction.
// Fichier ou journal abîmé (AC-P8-05, 06 § 7, CT-33) : rien d'illisible n'est écrit, aucun écran blanc, le journal se sauvegarde toujours.
{
  const d0 = "2026-12-01T06:00:00.000Z", s0 = { id: "s-1", mode: "BORD", pecheur: { id: "p-1", nom: "Essai" }, spotId: null, zone: "Essai", debut: d0, fin: "2026-12-01T08:00:00.000Z", effortMin: 120, pauses: [], issue: "capture", bilanConfirme: true, nombre: 1, prises: [], conditions: { prevues: null, observees: null }, leurres: [], notes: "", derangement: false, importeDe: null, suivieEnDirect: false, instantane: null, aSauvegarder: true, version: 1, misAJour: d0 };
  const fichier = { schema: "spumy-journal", version: 1, pecheur: { id: "p-1", nom: "Essai" }, versionsAjustement: [], remises: {}, sorties: [s0, { ...s0, id: "s-2", prises: [null] }], spotsPersonnels: [{ id: "perso-x", nom: "Sans date", lat: 48.3, lon: -4.5 }] };
  const { ctx, page, erreurs } = await ouvrir({ width: 390, height: 844 }, { geo: true, hash: "#profil" }); await page.waitForSelector(".donnees-v3");
  await page.setInputFiles('.donnees-v3 input[type="file"]', { name: "j.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(fichier)) }); await page.click("text=Oui, c'est la mienne"); await page.waitForSelector("text=/1 sortie ajoutée/", { timeout: 5000 }).catch(() => null);
  t("AC-P8-05, JRN-04 : fichier abîmé importé : la sortie saine est ajoutée, ce qui est illisible est compté, l'écran reste là (CT-33)", /1 sortie ajoutée/.test(await texte(page)) && /2 entrées illisibles, non importées/.test(await texte(page)));
  await aller(page, "home"); await geolocaliser(page); await aller(page, "journal", 900);
  t("AC-P8-05 : le Journal et la liste des spots s'ouvrent après cet import (CT-33)", (await page.$$(".sortie-v3")).length === 1 && erreurs.length === 0, erreurs.join(" | "));
  // Journal déjà abîmé par une version d'avant : il s'ouvre, l'entrée est mise à part et dite.
  await page.evaluate((x) => new Promise((ok) => { const r = indexedDB.open("guide-bar", 1); r.onsuccess = () => { const tx = r.result.transaction("kv", "readwrite"), m = tx.objectStore("kv"), g = m.get("v3:journal"); g.onsuccess = () => m.put({ ...g.result, sorties: [...g.result.sorties, x] }, "v3:journal"); tx.oncomplete = () => { r.result.close(); ok(null); }; }; }), { ...s0, id: "s-3", prises: [null] });
  await page.reload(); await page.waitForSelector(".journal-v3", { timeout: 8000 }).catch(() => null);
  t("AC-P8-05, OFF-04 : journal déjà abîmé : il s'ouvre, l'entrée illisible est mise à part, jamais effacée, et c'est dit (CT-33)", (await page.$$(".sortie-v3")).length === 1 && /1 entrée illisible, mise à part : rien n'est effacé/.test(await texte(page)), (await texte(page)).slice(0, 200)); await ctx.close();
  // Écran qui échoue : jamais une page blanche, sauvegarde et retour, dans les deux thèmes.
  for (const scheme of /** @type {const} */ (["light", "dark"])) {
    const b = await ouvrir({ width: 320, height: 568 }, { scheme }); await b.page.waitForSelector("h1"); await b.page.evaluate((x) => new Promise((ok) => { const r = indexedDB.open("guide-bar", 1); r.onsuccess = () => { const tx = r.result.transaction("kv", "readwrite"), m = tx.objectStore("kv"), g = m.get("v3:journal"); g.onsuccess = () => m.put({ ...g.result, sorties: [x] }, "v3:journal"); tx.oncomplete = () => { r.result.close(); ok(null); }; }; }), s0);
    await b.page.route("**/ecrans/journal-*.js", (r) => r.fulfill({ contentType: "text/javascript", body: "const x = () => { throw new Error('essai'); }; export { x as Journal, x as ApresSorties, x as Ajustements, x as MesDonnees, x as Statistiques, x as Exporter };" }));
    await b.page.goto(`${BASE}#journal`); await b.page.reload(); await b.page.waitForSelector(".echec-v3", { timeout: 8000 }).catch(() => null);
    const ecran = !!(await b.page.$('.echec-v3 [role="alert"]')) && !!(await b.page.$("nav.nav, .nav")), l = ecran ? await Promise.all([b.page.waitForEvent("download", { timeout: 5000 }), b.page.click("text=Sauvegarder mon journal")]).then(async ([x]) => JSON.parse(fs.readFileSync(await x.path(), "utf8"))).catch(() => null) : null;
    if (CAP) await b.page.screenshot({ path: path.join(CAP, `echec-${scheme === "light" ? "clair" : "sombre"}-320.png`) });
    if (ecran) await b.page.click("text=Revenir à Home");
    t(`06 § 7, thème ${scheme === "light" ? "clair" : "foncé"} : un écran qui échoue le dit, laisse sauvegarder le journal et revenir à Home, jamais une page blanche (CT-33)`, ecran && l?.sorties?.length === 1 && Array.isArray(l.spotsPersonnels) && await b.page.waitForSelector(".slogan6", { timeout: 5000 }).then(() => true, () => false), JSON.stringify(l)?.slice(0, 100)); await b.ctx.close();
  }
}

// Danger à venir jamais tu (SEC-04, AC-P3-01, CT-35) ; « 7 jours » avec l'état de sécurité (AC-P1-08, CT-36).
{
  const { creneauxDuJour } = await import("../src/bord/v3/creneaux.js"), { lireFiche } = await import("../src/bord/v3/index.js"), reg = JSON.parse(fs.readFileSync(path.join(root, "bord-v3/ports.json"), "utf8")), auj = PARIS(MAINTENANT), minuit = Date.parse(`${auj}T00:00:00Z`);
  // Un poste calme à trois créneaux ou plus, dont le dernier commence bien après les autres : le coup de vent ne touche que lui.
  const toutes = completer(() => true), choix = toutes(FICHES).map((f) => ({ id: f.id, s: lireFiche(f) })).filter(({ s }) => s.engagement === 1 && !s.coefMaxDur && s.fenetres.length).map(({ id, s }) => ({ id, l: creneauxDuJour(s, auj, reg).creneaux })).filter(({ l }) => l.length > 2 && l.every((c) => !c.pleineMer) && l.at(-1).debutMs > minuit + 13 * 36e5 && l.at(-1).debutMs - l.at(-2).finMs > 2 * 36e5 - 1)[0];
  for (const scheme of /** @type {const} */ (["light", "dark"])) {
    const der = choix?.l.at(-1), { ctx, page, erreurs } = await ouvrir({ width: 390, height: 844 }, { scheme, hash: `#spot=${choix?.id}`, fiches: toutes, heure: der.debutMs - 2 * 36e5, tempete: (ms) => ms >= der.debutMs - 1 && ms <= der.finMs + 1 });
    await ctx.route("**/bord-v3/fiches/*.json", (r) => r.fulfill({ json: toutes(FICHES).find((f) => r.request().url().endsWith(`/${f.id}.json`)) })); await page.reload();
    await page.waitForSelector(".fiche-v3:not([aria-busy]) .courbe-maree", { timeout: 15000 }); await page.waitForTimeout(400);
    const HM = (ms) => new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit" }).format(new Date(ms)), x = await page.evaluate(() => { const d = document.querySelector(".danger-venir"), r = d?.getBoundingClientRect(); document.querySelectorAll("details").forEach((e) => { e.open = true; }); return { statut: document.querySelector(".fiche-v3 .badge").textContent, d: d?.textContent ?? "", bas: r?.bottom ?? 9999, retires: [...document.querySelectorAll(".tide .retire")].map((e) => e.textContent), liste: [...document.querySelectorAll(".fiche-v3 details .lrow")].map((e) => e.textContent).join(" | ") }; });
    const h = HM(Math.floor(der.debutMs / 6e4 + 0.5) * 6e4), nomT = scheme === "light" ? "clair" : "foncé";
    t(`SEC-04, AC-P3-01, thème ${nomT} : coup de vent plus tard dans la journée : le créneau « non recommandé », son heure et sa raison au premier écran de la fiche (CT-35)`, !/Non recommandé/.test(x.statut) && x.d.startsWith(h) && /non recommandé/.test(x.d) && /force 9/i.test(x.d) && x.bas <= 844, JSON.stringify({ h, ...x }));
    t(`SEC-04, thème ${nomT} : le créneau retiré est dit sous la courbe ; « Créneaux du jour » donne la raison, sans répéter le mot (CT-35)`, x.retires.length === 1 && x.retires[0].startsWith(h) && !/Non recommandé · Non recommandé/.test(x.liste) && /Non recommandé : .*force 9/i.test(x.liste), JSON.stringify(x));
    if (CAP) await page.screenshot({ path: path.join(CAP, `fiche-danger-a-venir-${nomT}-390.png`) });
    t(`fiche, danger à venir, thème ${nomT} : aucune erreur`, erreurs.length === 0, erreurs.join(" | ")); await ctx.close();
  }
  for (const [nom, vue, verifie, scheme] of /** @type {any} */ ([["390 × 844, spots vérifiés", { width: 390, height: 844 }, true, "light"], ["320 × 568, aucun vérifié, foncé", PETIT, false, "dark"]])) {
    const { ctx, page } = await ouvrir(vue, { geo: true, scheme, ...(verifie ? { fiches: toutes } : {}) }); await geolocaliser(page); await page.waitForSelector("article.rc", { timeout: 20000 });
    // P12-J01 (revue R6) : pastille d'une Favorabilité chiffrée rendue au fond de son palier (--tier-N), nommée ; cas « nombre » vu à l'écran.
    const pas = await page.evaluate(() => { const sonde = (v) => { const e = document.createElement("span"); e.style.background = v; document.body.append(e); const c = getComputedStyle(e).backgroundColor; e.remove(); return c; };
      return { tiers: [0, 1, 2, 3, 4, 5].map((k) => sonde(`var(--tier-${k})`)), l: [...document.querySelectorAll("article.rc .disc")].map((d) => ({ t: d.textContent ?? "", fond: getComputedStyle(d).backgroundColor, aria: d.getAttribute("aria-label") ?? "" })) }; });
    const num = pas.l.filter((x) => /^\d+$/.test(x.t)), { favorabilite } = await import("../src/app/presentation/index.js");
    if (verifie) t(`P12-J01, MAP-02 ${nom} : pastilles chiffrées de Home au fond de leur palier, Favorabilité nommée`, num.length > 0 && num.every((x) => x.fond === pas.tiers[favorabilite({ niveau: "nombre", valeur: Number(x.t) }).palier.id] && /^Favorabilité : /.test(x.aria)), JSON.stringify(pas.l.slice(0, 4)));
    await page.click(".days6 >> text=7 jours"); await page.waitForSelector(".semaine-v3 .jour-v3 a", { timeout: 20000 }); await page.waitForTimeout(300);
    const s = await page.evaluate(() => ({ un: document.querySelector(".un6 .badge")?.textContent ?? "", jours: [...document.querySelectorAll(".jour-v3")].filter((e) => e.querySelector("a")).map((e) => e.querySelector(".badge")?.textContent ?? ""), noms: [...document.querySelectorAll(".jour-t > b")].map((e) => [e.textContent, getComputedStyle(e).textTransform]), large: document.documentElement.scrollWidth <= innerWidth }));
    const bon = verifie ? /^(Prudence|Aucune alerte connue)/ : /^À vérifier/;
    t(`AC-P1-08, C-04 ${nom} : « 7 jours » : l'état de sécurité dans le bandeau et sur la ligne de chaque jour (CT-36)`, bon.test(s.un) && s.jours.length > 1 && s.jours.every((x) => bon.test(x)) && s.large && !/non vérifié/i.test(await page.textContent(".semaine-v3")), JSON.stringify(s)); // « À vérifier » partout (Félix, 25 déc. 2026)
    t(`C-04 ${nom} : les jours écrits en français : « Dimanche 20 décembre » (CT-50)`, s.noms.length === 7 && s.noms.every(([x, y]) => y === "none" && /^(Aujourd'hui|Demain|[A-Z][a-z]+ \d+ [a-zéû]+)$/.test(x)), JSON.stringify(s.noms));
    if (CAP) await page.screenshot({ path: path.join(CAP, `7-jours-${scheme === "light" ? "clair" : "sombre"}-${vue.width}.png`), fullPage: true }); await ctx.close();
  }
}

// Météo hors ligne sur un petit téléphone (MAP-01, AC-UX-10, CT-37) : chaque spot de la Carte est là, dans une pastille ou un « +N ».
for (const scheme of /** @type {const} */ (["light", "dark"])) {
  const { ctx, page } = await ouvrir(PETIT, { geo: true, scheme, hash: "#carte" }), dits = () => page.$$eval(".mk6 .ring", (l) => l.flatMap((e) => (e.dataset.spot ?? e.dataset.groupe).split("+")));
  await geolocaliser(page); await page.waitForSelector(".carte-v3 .ring", { timeout: 20000 }); await page.waitForTimeout(900); const total = Number(/^(\d+) spots/.exec(await page.textContent(".carte-pied"))?.[1]);
  await ctx.setOffline(true); await page.waitForTimeout(300); await aller(page, "meteo", 1500); const ici = await dits(), plus = await page.$$eval(".mk6 .more6", (l) => l.length);
  t(`MAP-01, AC-UX-10 Météo hors ligne 320 × 568, thème ${scheme === "light" ? "clair" : "foncé"} : tous les spots à 1 h, groupes « +N » compris (CT-37)`, total > 10 && new Set(ici).size >= total && plus > 0, `${new Set(ici).size} sur ${total}`);
  if (CAP) await page.screenshot({ path: path.join(CAP, `meteo-hors-ligne-${scheme === "light" ? "clair" : "sombre"}-320.png`) }); await ctx.close();
}
// Bulle de la Carte (C-25, CT-46) : jamais sur la pastille choisie, jamais sous la légende ouverte ; taille de texte changée en cours d'usage (CT-38).
for (const [nom, vue] of /** @type {any} */ ([["390 × 844", { width: 390, height: 844 }], ["320 × 568", PETIT]])) {
  const { ctx, page } = await ouvrir(vue, { geo: true, hash: "#carte" }); await geolocaliser(page); await page.waitForSelector(".carte-v3 .ring", { timeout: 20000 }); await page.waitForTimeout(900);
  const couverts = [], ids = await page.$$eval(".mk6 .ring", (l) => l.flatMap((e) => (e.dataset.spot ?? e.dataset.groupe).split("+"))); // membres des groupes compris : « carte=<id> » les détache
  for (const id of ids.slice(0, 8)) { await aller(page, "home", 150); await aller(page, `carte=${id}`, 500); for (const bord of [0.5, 0.95]) { // au milieu, puis près du bord droit
    if (bord > 0.5) { await page.keyboard.press("Escape"); const b = await page.$eval(`.mk6 .ring[data-spot="${id}"]`, (e) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }).catch(() => null); if (!b) continue; await page.mouse.move(40, b.y + 60); await page.mouse.down(); await page.mouse.move(40 + (vue.width * 0.62 - b.x), b.y + 60, { steps: 5 }); await page.waitForTimeout(150); await page.mouse.up(); await page.waitForTimeout(500); await page.evaluate((x) => document.querySelector(`.mk6 .ring[data-spot="${x}"]`)?.click(), id); await page.waitForTimeout(400); }
    const r = await page.evaluate((x) => { const p = document.querySelector(".pop6:not(.liste-v3)")?.getBoundingClientRect(), q = document.querySelector(`.mk6 .ring[data-spot="${x}"]`)?.getBoundingClientRect(); return p && q ? { c: p.left < q.right - 6 && p.right > q.left + 6 && p.top < q.bottom - 6 && p.bottom > q.top + 6, d: p.left < 0 || p.right > innerWidth } : null; }, id); if (r && (r.c || r.d)) couverts.push(`${id} ${bord}`); } }
  t(`C-25 Carte ${nom} : la bulle ne couvre jamais le spot choisi et reste dans l'écran, même près du bord (CT-46)`, ids.length > 3 && couverts.length === 0, couverts.join());
  // Bulle posée sur la légende : la légende est masquée tant que la bulle reste ouverte (CT-66) ; sinon, l'ouvrir ferme la bulle (CT-46).
  const ouvertes = await page.evaluate(() => !!document.querySelector(".pop6")), masquee = await page.evaluate(() => { const l = document.querySelector(".legend6"); return !!l && l.hasAttribute("data-sous-bulle") && getComputedStyle(l).visibility === "hidden"; });
  if (!masquee) { await page.click(".lg-btn"); await page.waitForTimeout(200); }
  const apres = await page.evaluate(() => ({ bulle: !!document.querySelector(".pop6"), legende: !!document.querySelector(".lg-body") }));
  t(`C-23, C-25 Carte ${nom} : la bulle et la légende ne se couvrent jamais : légende masquée sous la bulle, ou l'ouvrir ferme la bulle (CT-46, CT-66)`, ouvertes && (masquee ? apres.bulle && !apres.legende : !apres.bulle && apres.legende), JSON.stringify({ ouvertes, masquee, ...apres }));
  await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; }); await page.waitForTimeout(300); const g = await page.evaluate(() => document.documentElement.hasAttribute("data-grand-texte") && getComputedStyle(document.querySelector(".hdr6 .word6")).display === "none"); await page.evaluate(() => { document.documentElement.style.fontSize = ""; }); await page.waitForTimeout(300);
  t(`AC-UX-11 ${nom} : taille du texte changée pendant l'usage : la mise en page suit sans recharger, et revient (CT-38)`, g && !(await page.evaluate(() => document.documentElement.hasAttribute("data-grand-texte")))); await ctx.close();
}
// Focus au clavier sur une photo (WCAG 1.4.11, 2.4.7, CT-47) ; consignes du poste avant les facteurs non évalués (SEC-04, CT-49).
for (const scheme of /** @type {const} */ (["light", "dark"])) {
  const { ctx, page } = await ouvrir(PETIT, { geo: true, scheme }); await geolocaliser(page); await page.waitForSelector("article.rc", { timeout: 20000 }); await page.keyboard.press("Tab"); await page.focus("article.rc .rc-name a");
  const f = await page.$eval("article.rc .rc-name a", (e) => { const c = getComputedStyle(e), lum = (x) => { const [r, v, b] = x.match(/[\d.]+/g).map(Number).map((k) => ((k /= 255) <= 0.04045 ? k / 12.92 : ((k + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * v + 0.0722 * b; }, a = lum(c.outlineColor), b = /rgb[^)]*\)/.test(c.boxShadow) ? lum(/rgb[^)]*\)/.exec(c.boxShadow)[0]) : a; return { ratio: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05), l: parseFloat(c.outlineWidth) }; });
  t(`AC-UX-02, WCAG 1.4.11, thème ${scheme === "light" ? "clair" : "foncé"} : focus sur une photo : anneau clair bordé de marine, contraste de 3 au moins sur toute image (CT-47)`, f.ratio >= 3 && f.l >= 3, JSON.stringify(f));
  await aller(page, "spot=callot", 900); await page.waitForSelector(".fiche-v3:not([aria-busy]) .consignes-v3"); const o = await page.evaluate(() => { const c = document.querySelector(".consignes-v3").getBoundingClientRect(), n = [...document.querySelectorAll(".fiche-v3 > .meta")].find((e) => /^Non évalués/.test(e.textContent))?.getBoundingClientRect(); return { c: c.top + scrollY, n: n ? n.top + scrollY : null, h: innerHeight }; });
  t(`SEC-04, 320 px, thème ${scheme === "light" ? "clair" : "foncé"} : les consignes propres au poste commencent au premier écran, avant les facteurs non évalués (CT-49)`, o.c < o.h - 62 && (o.n === null || o.n > o.c), JSON.stringify(o)); await ctx.close();
}

// Météo : danger à l'heure affichée dit sur la pastille (SEC-01, CT-51) ; adresse d'un spot inconnu corrigée sans position (01 § 3, CT-51) ; textes (CT-50).
for (const scheme of /** @type {const} */ (["light", "dark"])) {
  const auj = PARIS(MAINTENANT), d = Date.parse(`${auj}T00:00:00Z`), nomT = scheme === "light" ? "clair" : "foncé";
  const { ctx, page, erreurs } = await ouvrir({ width: 390, height: 844 }, { geo: true, scheme, hash: "#meteo", fiches: completer(() => true), heure: d + 8 * 36e5, tempete: (ms) => ms >= d + 14 * 36e5 && ms <= d + 17 * 36e5 });
  await geolocaliser(page); await page.waitForSelector(".carte-v3 .ring", { timeout: 20000 }); await page.waitForTimeout(900);
  const lire = () => page.$$eval(".mk6 .ring", (l) => l.map((e) => ({ bang: !!e.querySelector(".bang"), n: e.getAttribute("aria-label") }))); await reglerHeure(page, 16); await page.waitForTimeout(300); const fort = await lire(); await reglerHeure(page, 9); await page.waitForTimeout(300); const calme = await lire();
  // À 9 h, un spot sans créneau ce jour-là garde son « ! » : ses règles de sécurité se lisent sur la journée entière (Félix, 24 déc. 2026) ; il n'entre
  // pas dans le compte (la CI à la date du jour, 25 déc., l'a trouvé : un groupe avec l'anse du Loc'h). Un créneau qui couvre 9 h et le coup de vent garde le sien.
  const { creneauxDuJour } = await import("../src/bord/v3/creneaux.js"), { lireFiche } = await import("../src/bord/v3/index.js"), reg = JSON.parse(fs.readFileSync(path.join(root, "bord-v3/ports.json"), "utf8"));
  const sansCreneau = new Set(completer(() => true)(FICHES).filter((f) => creneauxDuJour(lireFiche(f), auj, reg).creneaux.length === 0).map((f) => NOMS[f.id]));
  const resteJour = (/** @type {{ n: string }} */ x) => { const m = /danger avéré sur (\d+) : ([^;]*)/.exec(x.n); if (m) return Number(m[1]) <= m[2].split(", ").filter((nom) => sansCreneau.has(nom.trim())).length; return sansCreneau.has(x.n.split(", ")[0]); };
  t(`SEC-01, AC-P5-01, thème ${nomT} : heure du coup de vent : chaque pastille porte « ! » ; à 9 h, moins de la moitié, les spots sans créneau mis à part (CT-51)`, fort.length > 3 && fort.every((x) => x.bang) && fort.some((x) => /danger à 16:00 : non recommandé|danger avéré sur tous/.test(x.n)) && calme.filter((x) => x.bang && !resteJour(x)).length < fort.length / 2, JSON.stringify({ fort: fort.filter((x) => !x.bang), calme: calme.filter((x) => x.bang && !resteJour(x)) }));
  t(`Météo, danger à l'heure, thème ${nomT} : aucune erreur`, erreurs.length === 0, erreurs.join(" | ")); await ctx.close();
  const b = await ouvrir({ width: 320, height: 568 }, { scheme, hash: "#carte=inconnu-au-registre" }); await b.page.waitForFunction(() => location.hash === "#carte", null, { timeout: 10000 }).catch(() => null);
  t(`AC-P14-02, thème ${nomT} : adresse d'un spot inconnu, sans position : corrigée en « #carte » (CT-51)`, await b.page.evaluate(() => location.hash) === "#carte");
  await aller(b.page, "ajouter", 700); await b.page.click("text=Enregistrer sur cet appareil"); await b.page.waitForTimeout(250);
  const e = await b.page.evaluate(() => { const x = document.querySelector('[role="alert"]'), r = x?.getBoundingClientRect(); return { actif: document.activeElement === x, vu: !!r && r.top >= 0 && r.bottom <= innerHeight, bord: x ? parseFloat(getComputedStyle(x).borderTopWidth) : 0 }; });
  t(`SPOT-06, WCAG 3.3.1, thème ${nomT} : spot refusé : le message est encadré, à l'écran, et reçoit le clavier (CT-50)`, e.actif && e.vu && e.bord > 0, JSON.stringify(e));
  await aller(b.page, "profil", 700); const f = await b.page.evaluate(() => [...document.querySelectorAll('input[type="file"]')].map((x) => ({ natif: x.getBoundingClientRect().width > 2, bouton: x.closest("label")?.querySelector(".btn")?.textContent ?? "" })));
  t(`AC-P12-01, thème ${nomT} : import : bouton en français, entier, jamais celui du navigateur (CT-50)`, f.length === 1 && f.every((x) => !x.natif && x.bouton === "Choisir un fichier"), JSON.stringify(f)); await b.ctx.close();
}

// Relecture séparée du 17 déc. 2026 au soir : petit téléphone hors ligne et vent fort, bulle qui ne saute pas, légende et clavier, texte doublé.
for (const [nom, vue, ordre] of /** @type {any} */ ([["320 × 568, alerte puis coupure", PETIT, "alerte"], ["320 × 568, coupure puis alerte", PETIT, "coupure"], ["360 × 640, alerte puis coupure", { width: 360, height: 640 }, "alerte"]])) for (const scheme of /** @type {const} */ (["light", "dark"])) {
  const auj = PARIS(MAINTENANT), d = Date.parse(`${auj}T00:00:00Z`), { ctx, page } = await ouvrir(vue, { geo: true, scheme, hash: "#meteo", heure: d + 8 * 36e5, tempete: (ms) => ms >= d + 14 * 36e5 && ms <= d + 17 * 36e5 }); await geolocaliser(page); await page.waitForSelector(".carte-v3 .ring", { timeout: 20000 }); await page.waitForTimeout(900);
  const n = () => page.$$eval(".mk6 .ring", (l) => new Set(l.flatMap((e) => (e.dataset.spot ?? e.dataset.groupe).split("+"))).size), avant = await n(), fort = async () => { await reglerHeure(page, 16); await page.waitForSelector(".alerte6 >> visible=true"); await page.waitForTimeout(500); }, coupe = async () => { await ctx.setOffline(true); await page.waitForSelector(".horsligne6"); await page.waitForTimeout(700); };
  if (ordre === "alerte") { await fort(); await coupe(); } else { await coupe(); await fort(); } const apres = await n();
  t(`MAP-01 Météo ${nom}, thème ${scheme === "light" ? "clair" : "foncé"} : alerte de vent fort et hors ligne ensemble : tous les spots restent (CT-37)`, avant > 10 && apres >= avant, `${apres} sur ${avant}`); await ctx.close();
}
for (const [nom, vue] of /** @type {any} */ ([["320 × 568", PETIT], ["390 × 844", { width: 390, height: 844 }]])) {
  const { ctx, page, erreurs } = await ouvrir(vue, { geo: true, hash: "#carte" }); await geolocaliser(page); await page.waitForSelector(".carte-v3 .ring", { timeout: 20000 }); await aller(page, "home", 200); await aller(page, "carte=kernic", 1200);
  // Suivi de la carte pendant le geste : chaque pas déplace un repère fixe de la carte d'autant que le doigt, jamais d'un saut.
  const ou = () => page.$eval(".leaflet-v3 .leaflet-map-pane", (e) => { const m = new DOMMatrix(getComputedStyle(e).transform); return [m.e, m.f]; }), x0 = 30, y0 = vue.height / 2 + 60; await page.mouse.move(x0, y0); await page.mouse.down(); let p = await ou(), saut = 0, a = [x0, y0];
  for (const [x, y] of [[20, 0], [40, 0], [60, 0], [60, -40], [60, -90], [60, -140], [60, -190], [60, -140], [60, -90], [60, -40], [60, 0]]) { const b = [x0 + x, y0 + y]; await page.mouse.move(b[0], b[1]); await page.waitForTimeout(60); const q = await ou(); saut = Math.max(saut, Math.abs(q[0] - p[0] - (b[0] - a[0])), Math.abs(q[1] - p[1] - (b[1] - a[1]))); p = q; a = b; }
  await page.waitForTimeout(200); await page.mouse.up(); await page.waitForTimeout(500);
  const boites = () => page.evaluate(() => { const c = document.querySelector(".pop6:not(.liste-v3)")?.getBoundingClientRect(), r = document.querySelector('.mk6 .ring[data-spot="kernic"]')?.getBoundingClientRect(), q = document.querySelector(".mapwrap6").getBoundingClientRect(); return c && r ? { couvre: c.left < r.right - 8 && c.right > r.left + 8 && c.top < r.bottom - 8 && c.bottom > r.top + 8, dehors: c.bottom > q.bottom + 1 || c.left < 0 || c.right > innerWidth } : null; }), g = await boites();
  t(`C-25 Carte ${nom} : bulle ouverte, la carte suit le doigt sans jamais sauter (CT-46)`, saut <= 12, `${saut} px`);
  t(`C-25 Carte ${nom} : après le geste, la bulle est à côté, dessous ou dessus du spot, jamais sur lui (CT-46)`, !g || (!g.couvre && !g.dehors), JSON.stringify(g));
  if (CAP) await page.screenshot({ path: path.join(CAP, `bulle-glissee-${vue.width}.png`) });
  // Clavier : bulle atteinte, refermée, retour à la pastille ; légende entière, défilante, fermée par Échap.
  await page.keyboard.press("Escape"); await page.waitForTimeout(200); await page.evaluate(() => document.querySelector(".mk6 .ring[data-spot]")?.focus()); const id = await page.evaluate(() => document.activeElement.dataset.spot); await page.keyboard.press("Enter"); await page.waitForTimeout(400);
  const dans = await page.evaluate(() => !!document.activeElement.closest(".pop6")); await page.keyboard.press("Escape"); await page.waitForTimeout(300); const retour = await page.evaluate((x) => { const e = document.activeElement.dataset; return e.spot === x || (e.groupe ?? "").split("+").includes(x); }, id);
  t(`WCAG 2.4.3 Carte ${nom} : au clavier, la bulle reçoit le focus ; Échap le rend à la pastille`, dans && retour, JSON.stringify({ id, dans, retour }));
  await page.focus(".lg-btn"); await page.keyboard.press("Enter"); await page.waitForTimeout(250); const l = await page.evaluate(() => { const b = document.querySelector(".lg-body"), r = b.getBoundingClientRect(), h = document.querySelector(".top6").getBoundingClientRect(); return { haut: r.top >= h.bottom - 1, defile: b.scrollHeight <= b.clientHeight + 1 || getComputedStyle(b).overflowY === "auto", h: r.height }; });
  if (CAP) await page.screenshot({ path: path.join(CAP, `legende-${vue.width}.png`) }); await page.keyboard.press("Escape"); await page.waitForTimeout(150);
  t(`C-23 Carte ${nom} : légende sous l'en-tête, entière ou défilante, fermée par Échap`, l.haut && l.defile && l.h > 100 && !(await page.$(".lg-body")), JSON.stringify(l));
  await aller(page, "home", 500); await page.evaluate(() => scrollTo(0, 900)); await page.waitForSelector(".hbar6.on"); await page.waitForTimeout(350); const h = await page.evaluate(() => ["place", "day"].map((k) => { const e = document.querySelector(`.hbar6-${k}`), s = e.querySelector("span") ?? e; return { l: s.getBoundingClientRect().width, nat: s.scrollWidth, d: e.getBoundingClientRect().right <= innerWidth, coupe: k === "day" && e.scrollWidth > e.clientWidth + 1 }; }));
  if (CAP) await page.screenshot({ path: path.join(CAP, `bande-${vue.width}.png`) });
  t(`UX-09 Home ${nom} : bande resserrée : le lieu et le jour se lisent (le lieu entier, ou 35 px au moins s'il est coupé ; la largeur de « Brest » dépend des polices)`, h.every((x) => x.l >= Math.min(35, x.nat - 1) && x.d && !x.coupe), JSON.stringify(h)); t(`bulle, légende, bande ${nom} : aucune erreur`, erreurs.length === 0, erreurs.join(" | ")); await ctx.close();
}
// Spot que l'itinéraire fait entrer à 1 h de route, au-delà de l'estimation : sa météo est demandée, son danger est dit (SEC-01).
{
  const { ctx, page } = await ouvrir({ width: 390, height: 844 }, { geo: true, tempete: () => true, fiches: completer(() => true) }); await geolocaliser(page); await page.waitForSelector(".home6 .sect", { timeout: 20000 }); await page.waitForTimeout(14000); const tx = await texte(page);
  t("SEC-01 : tempête partout : aucun spot à 1 h de route ne reste sans sa météo, donc sans son danger", !/vent inconnu/i.test(tx) && (await page.$$eval("article.rc", (l) => l.map((e) => e.textContent))).every((x) => /Fenêtre non déterminable/.test(x)), tx.slice(0, 900)); await ctx.close();
}

// Spot sans fenêtre de marée documentée (anse du Loc'h), coup de vent : les règles de sécurité communes, lues sur la journée entière, le disent
// « Non recommandé » sur Home, la Carte et sa fiche, avec la raison ; sa Favorabilité reste « Fenêtre non déterminable » (Félix, 24 déc. 2026, vers 10 h 40).
for (const scheme of /** @type {const} */ (["light", "dark"])) {
  const nom = scheme === "dark" ? "foncé" : "clair", id = "anseduloch";
  let { ctx, page, erreurs } = await ouvrir({ width: 390, height: 844 }, { geo: true, scheme, tempete: () => true }); await geolocaliser(page); await page.waitForSelector(".home6 .sect", { timeout: 20000 });
  await page.waitForFunction(() => /Non recommandés \(\d+\)/.test(document.body.innerText), null, { timeout: 20000 }).catch(() => null);
  const home = await page.evaluate((n) => { const d = [...document.querySelectorAll("details")].find((x) => /Non recommandés/.test(x.textContent)); if (d) d.open = true; const li = d && [...d.querySelectorAll("li, a, button, article")].find((x) => x.textContent.includes(n)); return li ? li.closest("li, article")?.textContent ?? li.textContent : null; }, NOMS[id]);
  t(`SEC-01 Home ${nom} : anse du Loc'h sans fenêtre, en tempête : dans « Non recommandés », avec la raison du vent`, !!home && /force \d|vent/i.test(home), String(home));
  await aller(page, "carte", 600); await page.waitForSelector(".mk6 .ring", { timeout: 20000 });
  const k = await atteindre(page, id); if (k >= 0) { await page.evaluate((x) => document.querySelector(`:is(.mk6, .liste-v3) .ring[data-spot="${x}"]`).click(), id); await page.waitForSelector(".pop6", { timeout: 5000 }).catch(() => null); }
  const bulle = await page.evaluate(() => document.querySelector(".pop6")?.textContent ?? null);
  const bang = await page.evaluate((x) => !!document.querySelector(`.mk6 .ring[data-spot="${x}"]`)?.closest(".mk6")?.querySelector(".bang"), id);
  t(`SEC-01 Carte ${nom} : sa pastille porte « ! » et sa bulle dit « Non recommandé » et la raison`, k >= 0 && bang && /Non recommandé/.test(bulle ?? "") && /vent|force/i.test(bulle ?? ""), JSON.stringify({ k, bang, bulle }));
  await ctx.close();
  ({ ctx, page, erreurs } = await ouvrir({ width: 390, height: 844 }, { geo: true, scheme, hash: `#spot=${id}`, tempete: () => true }));
  await page.waitForFunction(() => /Non recommandé/.test(document.body.innerText), null, { timeout: 20000 }).catch(() => null); const f = await texte(page);
  t(`SEC-01 fiche ${nom} : « Non recommandé », la raison du vent, et « Fenêtre non déterminable » (aucun créneau inventé)`, /Non recommandé/.test(f) && /force \d/i.test(f) && /Fenêtre non déterminable/.test(f) && !/\b\d\d:\d\d–\d\d:\d\d\b/.test(f.split("Fenêtre non déterminable")[0].slice(-200)), f.slice(0, 700));
  t(`SEC-01 Loc'h ${nom} : aucune erreur`, erreurs.length === 0, erreurs.join(" | ")); await ctx.close();
}

// Bulle d'un spot dont la météo n'est pas arrivée : « Météo inconnue : sécurité « à vérifier » », comme sa fiche, jamais un « — » seul (CT-99).
for (const scheme of /** @type {const} */ (["light", "dark"])) {
  const nom = scheme === "dark" ? "foncé" : "clair", { ctx, page } = await ouvrir({ width: 390, height: 844 }, { geo: true, scheme, hash: "#carte", panne: (k) => (k === "meteo" ? 503 : null) }); await geolocaliser(page);
  await page.waitForSelector(".mk6 .ring[data-spot]", { timeout: 20000 }); await page.waitForTimeout(600);
  await page.evaluate(() => document.querySelector(".mk6 .ring[data-spot]").click()); await page.waitForSelector(".pop6", { timeout: 5000 }).catch(() => null);
  const b = await page.evaluate(() => document.querySelector(".pop6")?.textContent ?? null);
  t(`CT-99 Carte ${nom} : météo absente : la bulle dit « Météo inconnue : sécurité « à vérifier » »`, /Météo inconnue : sécurité « à vérifier »/.test(b ?? ""), String(b)); await ctx.close();
}

// Grammage : les champs ont le cadre des autres champs (Profil) ; le libellé et le groupe ne sont pas encadrés (Design System § 7 ; contrôle n° 5, CT-103).
for (const scheme of /** @type {const} */ (["light", "dark"])) {
  const nom = scheme === "dark" ? "foncé" : "clair", { ctx, page } = await ouvrir({ width: 390, height: 844 }, { scheme, hash: "#profil" }); await page.waitForSelector("input.champ-v3");
  const style = (/** @type {string} */ sel) => page.$$eval(sel, (l) => l.map((e) => { const c = getComputedStyle(e); return `${c.borderTopWidth} ${c.borderTopColor} ${c.borderRadius} ${c.backgroundColor}`; }));
  const profil = (await style("input.champ-v3"))[0]; await aller(page, "grammage", 500); await page.waitForSelector(".grammage-v3 input");
  const champs = await style(".grammage-v3 :is(input, select)"), cadres = await page.$$eval(".grammage-v3 :is(label, fieldset).champ-v3", (l) => l.map((e) => getComputedStyle(e).borderTopWidth));
  t(`CT-103 Grammage ${nom} : champs au cadre des autres champs, libellés et groupes sans cadre`, champs.length >= 2 && champs.every((x) => x === profil) && cadres.length >= 4 && cadres.every((x) => x === "0px"), JSON.stringify({ profil, champs, cadres }));
  if (CAP) await page.screenshot({ path: path.join(CAP, `grammage-${scheme === "light" ? "clair" : "sombre"}-390.png`) }); await ctx.close();
}

// Paysage d'un téléphone, texte normal et doublé, deux thèmes : aucun bouton de la carte ne chevauche le champ de position ni les filtres (CT-108).
for (const [grand, scheme] of /** @type {const} */ ([[true, "light"], [true, "dark"], [false, "light"]])) {
  const { ctx, page } = await ouvrir({ width: 844, height: 390 }, { geo: true, scheme, hash: "#carte", grand }); await geolocaliser(page); await page.waitForSelector(".mk6 .ring", { timeout: 20000 }); await page.waitForTimeout(600);
  const r = await page.evaluate(() => { const box = (e) => e.getBoundingClientRect(), haut = [...document.querySelectorAll(".place6, .place6-f, .chips6, .chip")].filter((e) => box(e).width > 0).map(box);
    const btns = [...document.querySelectorAll(".ctl6 button")].filter((e) => getComputedStyle(e).display !== "none" && box(e).width > 0);
    return { n: btns.length, haut: haut.length, chevauche: btns.filter((b) => haut.some((h) => { const x = box(b); return x.left < h.right && x.right > h.left && x.top < h.bottom && x.bottom > h.top; })).map((b) => b.getAttribute("aria-label")) }; });
  t(`CT-108 Carte paysage 844 × 390, texte ${grand ? "doublé" : "normal"}, thème ${scheme === "light" ? "clair" : "foncé"} : aucun bouton sur le champ de position ni sur les filtres`, r.n >= 3 && r.haut > 0 && r.chevauche.length === 0, JSON.stringify(r)); await ctx.close();
}

// 320 px, deux thèmes : bulle ouverte, l'étiquette du spot choisi n'est jamais coupée par la bulle : visible en entier, ou effacée (son nom est le titre de la bulle) (CT-107).
for (const scheme of /** @type {const} */ (["light", "dark"])) {
  const { ctx, page } = await ouvrir({ width: 320, height: 568 }, { geo: true, scheme, hash: "#carte" }); await geolocaliser(page); await page.waitForSelector(".mk6 .ring", { timeout: 20000 }); await page.waitForTimeout(600);
  // Au cadrage automatique d'un 320 px, tous les spots peuvent être groupés (date du jour en CI, 29 déc. 2026 : deux groupes de 21 et 19, aucune
  // pastille seule ; contrôle de la phase 11) : on zoome alors sur un groupe jusqu'à une pastille seule, sans dépendre de la date du passage.
  // Le premier spot d'un groupe peut n'apparaître que dans la liste du zoom maximal (date du jour en CI, 1er janv. 2027 : groupes de 33 et 3, puis
  // encore groupés au zoom 9) : chaque spot de chaque groupe est essayé, jusqu'à une pastille seule sur la carte, liste fermée.
  const membres = [...new Set(await page.$$eval(".mk6 .ring.cluster", (l) => l.flatMap((e) => e.dataset.groupe.split("+"))))];
  for (const g of membres.slice(0, 60)) {
    if (await page.$(".mk6 .ring[data-spot]") && !await page.$(".liste-v3")) break;
    await atteindre(page, g);
    if (await page.$(".liste-v3")) { await page.keyboard.press("Escape"); await page.waitForTimeout(200); }
  }
  await page.waitForSelector(".mk6 .ring[data-spot]", { timeout: 20000 }); await page.waitForTimeout(600);
  const ids = await page.$$eval(".mk6 .ring[data-spot]", (l) => l.map((e) => e.dataset.spot).slice(0, 6)), coupes = [];
  let vus = 0;
  for (const id of ids) {
    await page.evaluate((x) => document.querySelector(`.mk6 .ring[data-spot="${x}"]`)?.click(), id); if (!await page.waitForSelector(".pop6:not(.liste-v3)", { timeout: 3000 }).catch(() => null)) continue; await page.waitForTimeout(250);
    const r = await page.evaluate((x) => { const nm = document.querySelector(`.mk6 .ring[data-spot="${x}"] > .nm`), b = document.querySelector(".pop6:not(.liste-v3)").getBoundingClientRect(); if (!nm) return { sans: true };
      const n = nm.getBoundingClientRect(), vu = getComputedStyle(nm).visibility !== "hidden"; return { vu, coupe: vu && n.left < b.right && n.right > b.left && n.top < b.bottom && n.bottom > b.top }; }, id);
    vus++; if (r.coupe) coupes.push(id);
    await page.keyboard.press("Escape"); await page.waitForTimeout(200);
  }
  t(`CT-107 Carte 320 × 568, thème ${scheme === "light" ? "clair" : "foncé"} : bulle ouverte, l'étiquette du spot choisi n'est jamais coupée par la bulle`, vus >= 1 && coupes.length === 0, JSON.stringify({ vus, coupes })); await ctx.close();
}

// Carte au départ, téléphone (390 et 320 px), deux thèmes : « Tous » compte chaque spot à 1 h de route ou moins, même ceux arrivés après le premier
// cadrage (journée préparée par tranches, temps de route reçus ensuite) ; aucun n'est laissé sous les boutons (CT-120 ; CT-28).
for (const [scheme, vue] of /** @type {[string, { width: number, height: number }][]} */ ([["light", { width: 390, height: 844 }], ["dark", { width: 390, height: 844 }], ["light", { width: 320, height: 568 }], ["dark", { width: 320, height: 568 }]])) {
  const { ctx, page } = await ouvrir(vue, { geo: true, scheme, hash: "#carte" }); await geolocaliser(page); await page.waitForSelector(".mk6 .ring", { timeout: 20000 });
  await page.waitForFunction(() => /^\d+ spots à 1 h/.test(document.querySelector(".carte-pied")?.textContent ?? ""), null, { timeout: 20000 }); await page.waitForTimeout(2500);
  const r = await page.evaluate(() => ({ tous: Number(document.querySelector(".chip6 b")?.textContent), proches: Number(/^(\d+) spots à 1 h/.exec(document.querySelector(".carte-pied")?.textContent ?? "")?.[1]) }));
  t(`CT-120 Carte au départ ${vue.width} × ${vue.height}, thème ${scheme === "light" ? "clair" : "foncé"} : « Tous » compte chaque spot à 1 h de route ou moins`, r.proches > 0 && r.tous === r.proches, JSON.stringify(r));
  // Relecture : un nouveau calcul de la journée (retour en ligne ; CT-111 la retire pendant ce temps) ne recadre jamais la carte sur la seule position.
  const z0 = await page.getAttribute(".map6", "data-zoom"); await page.evaluate(() => window.dispatchEvent(new Event("online"))); await page.waitForTimeout(4000);
  const r2 = await page.evaluate(() => ({ tous: Number(document.querySelector(".chip6 b")?.textContent) })), z1 = await page.getAttribute(".map6", "data-zoom");
  // Plus de 5 min plus tard (rafraîchissement) : la journée est retirée pendant son calcul (décision du 29 déc. 2026) ; la carte ne se recadre pas pour autant.
  await page.clock.fastForward(6 * 6e4); await page.waitForTimeout(5000);
  const r3 = await page.evaluate(() => ({ tous: Number(document.querySelector(".chip6 b")?.textContent) })), z2 = await page.getAttribute(".map6", "data-zoom");
  t(`CT-120 (relecture) Carte ${vue.width} × ${vue.height}, thème ${scheme === "light" ? "clair" : "foncé"} : après un nouveau calcul de la journée (retour en ligne, puis 6 min plus tard), carte non touchée : même cadrage, « Tous » inchangé`, r2.tous === r.tous && z1 === z0 && r3.tous === r.tous && z2 === z0, JSON.stringify({ r, r2, r3, z0, z1, z2 })); await ctx.close();
}

// Décision de Félix (29 déc. 2026, vers 15 h 10, « Ce que tu recommandes ») : au nouveau calcul de la journée où seule l'heure a avancé (retour dans
// l'application), Home et la Carte gardent leur liste, grisée, avec « Mise à jour… » ; puis la journée neuve la remplace. Deux thèmes.
// Fin de phase 11 : en CI, la mention mise au pied de la carte (dans la source) passait sur deux lignes et couvrait le bouton de la légende ;
// 320 px et la Météo (même pied) le rendent visible sur toute machine. La mention va en tête de la carte, sous les filtres, la source reste entière.
// Relecture séparée : sur la carte, la mention laisse passer le toucher vers les pastilles (pointer-events) ; en plein soleil (thème clair imposé), 16 px au moins (AC-UX-11).
for (const [scheme, ecran, largeur, grand, soleil = false] of /** @type {[string, string, number, boolean, boolean?][]} */ ([["light", "home", 390, false], ["dark", "home", 390, false], ["light", "carte", 390, false], ["dark", "carte", 390, false],
  ["light", "carte", 320, true], ["dark", "carte", 320, true], ["light", "meteo", 320, true], ["dark", "meteo", 320, true], ["light", "home", 390, false, true], ["light", "carte", 390, false, true],
  // P12-B11 (risque résiduel de la phase 11, « Mise à jour… » en paysage, texte doublé) : paysage 844 × 390, Carte et Météo, deux thèmes.
  ["light", "carte", 844, true], ["dark", "carte", 844, true], ["light", "meteo", 844, true], ["dark", "meteo", 844, true]])) {
  const { ctx, page } = await ouvrir({ width: largeur, height: largeur === 320 ? 568 : largeur === 844 ? 390 : 844 }, { geo: true, scheme, hash: `#${ecran}`, grand });
  if (soleil) { await page.evaluate(() => localStorage.setItem("spumy:v3:soleil", "1")); await page.reload(); await page.waitForFunction(() => document.documentElement.hasAttribute("data-soleil")); }
  await geolocaliser(page);
  const sel = ecran === "home" ? "article.rc" : ".mk6 .ring"; await page.waitForSelector(sel, { timeout: 20000 }); await page.waitForTimeout(2500);
  const r = await page.evaluate(async (sel) => { let min = Infinity, pilule = false, grise = false, taille = Infinity, toucher = ""; const couvre = new Set(); const vu = () => { min = Math.min(min, document.querySelectorAll(sel).length); const pl = document.querySelector(".maj-pill-v3"); if (pl) { pilule = true; const b = pl.getBoundingClientRect(), cs = getComputedStyle(pl); taille = Math.min(taille, parseFloat(cs.fontSize)); toucher = cs.pointerEvents; for (const e of document.querySelectorAll(".hbrand6, .slogan6, .alerte6, .rule6, .horsligne6, .maj6, .navwrap, .lg-btn, .carte-pied, [aria-label=Zoomer], [aria-label=Dézoomer], .place6-f, .noter-v3, .encours-v3")) { const r = e.getBoundingClientRect(); if (r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== "hidden" && b.left < r.right && b.right > r.left && b.top < r.bottom && b.bottom > r.top) couvre.add(e.className || e.getAttribute("aria-label")); } } if (document.querySelector(".app[data-mise-a-jour]")) grise = true; };
    const o = new MutationObserver(vu); o.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-mise-a-jour"] });
    const t0 = Date.now(); window.__t0 = t0; document.dispatchEvent(new Event("visibilitychange"));
    await new Promise((f) => setTimeout(f, 5000)); o.disconnect(); vu(); return { min, pilule, grise, taille, toucher, couvre: [...couvre], apres: !!document.querySelector(".maj-pill-v3, .app[data-mise-a-jour]"), n: document.querySelectorAll(sel).length }; }, sel);
  t(`Décision du 29 déc. 2026 : ${ecran === "home" ? "Home" : ecran === "carte" ? "Carte" : "Météo"} ${largeur} px${grand ? ", texte doublé" : ""}${soleil ? ", plein soleil" : ""}, thème ${scheme === "light" ? "clair" : "foncé"} : au nouveau calcul (seule l'heure avance), liste gardée, grisée, « Mise à jour… » (sans couvrir marque, slogan, alertes ni boutons${ecran === "home" ? "" : ", toucher laissé aux pastilles"}${soleil ? ", 16 px au moins" : ""}), puis remplacée`, r.min > 0 && r.pilule && r.grise && r.couvre.length === 0 && !r.apres && r.n > 0 && (ecran === "home" || r.toucher === "none") && (!soleil || r.taille >= 16), JSON.stringify(r)); await ctx.close();
}

// Carte, texte doublé, 320 px, deux thèmes : aucun « +N » ni « ! » d'une pastille ne couvre une pastille voisine ; aucune pastille calée sous la barre
// d'onglets (CT-97). Le paysage d'un téléphone garde la bande libre (CT-92, registre du 24 déc.).
for (const scheme of /** @type {const} */ (["light", "dark"])) {
  const { ctx, page } = await ouvrir({ width: 320, height: 568 }, { geo: true, scheme, hash: "#carte", grand: true, ...FORT }); await geolocaliser(page); await page.waitForSelector(".mk6 .ring", { timeout: 20000 }); await page.waitForTimeout(1200);
  const r = await page.evaluate(() => { const box = (e) => e.getBoundingClientRect(), rings = [...document.querySelectorAll(".mk6 .ring")].filter((e) => box(e).width > 0), nav = document.querySelector(".nav")?.getBoundingClientRect().top ?? innerHeight;
    const disque = (e) => { const b = e.querySelector("svg.arc")?.getBoundingClientRect() ?? box(e); return b; }, sur = (a, b) => a.left < b.right - 2 && a.right > b.left + 2 && a.top < b.bottom - 2 && a.bottom > b.top + 2;
    const couvre = []; for (const e of rings) for (const x of e.querySelectorAll(".bang, .more6")) for (const o of rings) if (o !== e && sur(box(x), disque(o))) couvre.push(`${(e.dataset.spot ?? e.dataset.groupe).slice(0, 20)} sur ${(o.dataset.spot ?? o.dataset.groupe).slice(0, 20)}`);
    return { n: rings.length, badges: document.querySelectorAll(".mk6 .more6, .mk6 .bang").length, couvre, sous: rings.filter((e) => disque(e).bottom > nav + 1).map((e) => (e.dataset.spot ?? e.dataset.groupe).slice(0, 20)) }; });
  t(`CT-97 Carte 320 × 568, texte doublé, thème ${scheme === "light" ? "clair" : "foncé"} : aucun « +N » ni « ! » sur une pastille voisine, aucune pastille sous la barre d'onglets`, r.n >= 2 && r.badges > 0 && r.couvre.length === 0 && r.sous.length === 0, JSON.stringify(r));
  if (CAP) await page.screenshot({ path: path.join(CAP, `ct97-carte-texte200-${scheme === "light" ? "clair" : "sombre"}-320.png`) }); await ctx.close();
}

// Ordinateur, Carte et Météo, deux thèmes : un spot posé à droite de l'en-tête garde son nom, comme sur l'autre onglet (CT-101 : Baie du Kernic sans nom sur la Météo).
for (const scheme of /** @type {const} */ (["light", "dark"])) {
  const { ctx, page } = await ouvrir({ width: 1280, height: 800 }, { geo: true, scheme, hash: "#meteo" }); await geolocaliser(page); await page.waitForSelector(".carte-v3 .ring", { timeout: 20000 }); await page.waitForTimeout(1200);
  const lire = () => page.evaluate(() => { const h = document.querySelector(".top6")?.getBoundingClientRect(); return [...document.querySelectorAll(".mk6 .ring")].filter((e) => { const b = e.getBoundingClientRect(); return h && b.left > h.right + 8 && b.top < h.bottom; }).map((e) => ({ id: e.dataset.spot ?? e.dataset.groupe, nom: !!e.querySelector(".nm") })); });
  const meteo = await lire(); await aller(page, "carte", 1200); const carte = await lire();
  t(`CT-101 ordinateur, thème ${scheme === "light" ? "clair" : "foncé"} : chaque pastille à droite de l'en-tête a son nom, sur la Météo comme sur la Carte`, meteo.length > 0 && [...meteo, ...carte].every((x) => x.nom), JSON.stringify({ meteo, carte })); await ctx.close();
}

// Feuille de position comme le prototype validé (misc.jsx, PositionSheet ; Félix, 25 déc. 2026, capture de son téléphone : « l'écran n'est vraiment pas
// bon ») : Automatique ou Manuelle, me géolocaliser, champ seul, petite carte avec « Poser l'épingle ici », « Utiliser cette position ». À 360 px et au
// texte de son téléphone (18 px), deux thèmes : rien hors de l'écran, l'indication du champ entière, aucun bouton « Chercher ».
for (const scheme of /** @type {const} */ (["light", "dark"])) {
  const nomT = scheme === "light" ? "clair" : "foncé", { ctx, page, erreurs } = await ouvrir({ width: 360, height: 800 }, { scheme, geo: true });
  await (await ctx.newCDPSession(page)).send("Page.setFontSizes", { fontSizes: { standard: 18, fixed: 15 } });
  await geolocaliser(page); await page.waitForSelector("article.rc", { timeout: 20000 }); await page.click(".place6-f"); await page.waitForSelector('[role="dialog"] .minimap-v3 .pinbtn'); await page.waitForTimeout(600);
  // L'indication ne se voit que champ vide (sans le bouton « Effacer ») : mesurée ainsi, avec la police de l'application chargée (la CI mesurait avec
  // une police de repli, plus large : rouge sur 3be0488). La feuille est ensuite rouverte, le champ redevient « Brest ».
  await page.click('[aria-label="Effacer le lieu"]'); await page.waitForTimeout(200);
  const r = await page.evaluate(async () => { const d = document.querySelector('[role="dialog"]'), i = d.querySelector(".searchf input"), c = getComputedStyle(i), x = document.createElement("canvas").getContext("2d"); x.font = `${c.fontWeight} ${c.fontSize} ${c.fontFamily}`;
    await document.fonts.load(x.font, i.placeholder); await document.fonts.ready; x.font = `${c.fontWeight} ${c.fontSize} ${c.fontFamily}`;
    const libre = i.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight);
    return { mode: [...d.querySelectorAll(".seg2 button")].map((b) => `${b.textContent}:${b.getAttribute("aria-pressed")}`), geo: /Me géolocaliser/.test(d.textContent) && /Position du téléphone · ±25 m/.test(d.textContent), epingle: !!d.querySelector(".minimap-v3 .pinbtn"),
      utiliser: [...d.querySelectorAll("button.btn.primary")].some((b) => b.textContent === "Utiliser cette position"), chercher: [...d.querySelectorAll("button")].some((b) => /^Chercher$/.test(b.textContent.trim())),
      dehors: [...d.querySelectorAll("button, input, .meta, b")].filter((e) => { const b = e.getBoundingClientRect(); return b.width && (b.left < -0.5 || b.right > innerWidth + 0.5); }).map((e) => e.textContent || e.tagName),
      indication: { texte: Math.ceil(x.measureText(i.placeholder).width), libre: Math.floor(libre), police: document.fonts.check(x.font, i.placeholder) } }; });
  t(`C-21, prototype validé, 360 px, texte du téléphone de Félix, thème ${nomT} : Automatique ou Manuelle, me géolocaliser avec sa précision, petite carte et « Poser l'épingle ici », « Utiliser cette position », aucun « Chercher »`,
    JSON.stringify(r.mode) === JSON.stringify(["Automatique:true", "Manuelle:false"]) && r.geo && r.epingle && r.utiliser && !r.chercher, JSON.stringify(r));
  t(`C-21, 360 px, texte du téléphone de Félix, thème ${nomT} : rien hors de l'écran ; l'indication du champ se lit en entier`, r.dehors.length === 0 && r.indication.police && r.indication.texte <= r.indication.libre, JSON.stringify({ dehors: r.dehors, indication: r.indication }));
  if (CAP) await page.screenshot({ path: path.join(CAP, `feuille-position-${scheme === "light" ? "clair" : "sombre"}-360.png`) });
  await page.keyboard.press("Escape"); await page.waitForSelector('[role="dialog"]', { state: "detached" }); await page.click(".place6-f"); await page.waitForSelector('[role="dialog"] .minimap-v3 .pinbtn'); await page.waitForTimeout(600);
  // L'épingle de la petite carte : le champ prend ses coordonnées, « Utiliser cette position » la retient.
  // Sans déplacer la carte, l'épingle serait la position du téléphone : refusée (PRV-01, jamais gardée sous un autre nom) ; déplacée, elle est prise.
  const pin = '[role="dialog"] .minimap-v3 .pinbtn', desactive = await page.$eval(pin, (b) => b.disabled);
  await page.click('[role="dialog"] .minimap-v3 [aria-label="Zoomer sur l\'épingle"]'); await page.waitForTimeout(400); await page.click(pin); await page.waitForTimeout(200);
  const refus = /déplace la carte pour en choisir une autre/.test(await page.textContent('[role="dialog"]')) && await page.inputValue('[role="dialog"] .searchf input') === "Brest";
  t(`C-21, PRV-01, thème ${nomT} : zoomée sans être déplacée, l'épingle reste sur la position du téléphone : refusée, dit pourquoi`, refus);
  const b = await page.locator('[role="dialog"] .minimap-v3 .epingle-carte').boundingBox(); await page.mouse.move(b.x + 160, b.y + 60); await page.mouse.down(); await page.mouse.move(b.x + 60, b.y + 40, { steps: 8 }); await page.mouse.up(); await page.waitForTimeout(300);
  await page.click(pin); const champ = await page.inputValue('[role="dialog"] .searchf input'); await page.click("text=Utiliser cette position"); await page.waitForSelector('[role="dialog"]', { state: "detached" });
  const gardees = await page.evaluate(() => JSON.parse(localStorage.getItem("spumy:v3:positions") ?? "[]"));
  t(`C-21, PRV-01, thème ${nomT} : épingle inactive tant que la carte n'a pas bougé ; déplacée, ses coordonnées vont au champ et « Utiliser cette position » la retient, jamais la position du téléphone`,
    desactive && /^48,3\d\d ; -4,4\d\d$/.test(champ) && champ !== "48,390 ; -4,486" && /épingle/i.test(await page.textContent(".place6-f")) && gardees.every((x) => Math.abs(x.lat - 48.3904) > 0.0009 || Math.abs(x.lon + 4.4861) > 0.0009), `${desactive} ${champ} → ${await page.textContent(".place6-f")} ${JSON.stringify(gardees)}`);
  t(`C-21, thème ${nomT} : aucune erreur`, erreurs.length === 0, erreurs.join(" | ")); await ctx.close();
}

// Texte doublé, fiche avec un coup de vent à venir : la mention sous la courbe reste lisible dans son cadre (AC-UX-11, CT-38).
for (const [vue, scheme] of /** @type {any} */ ([[{ width: 390, height: 844 }, "light"], [PETIT, "dark"]])) {
  const auj = PARIS(MAINTENANT), d = Date.parse(`${auj}T00:00:00Z`), { ctx, page } = await ouvrir(vue, { scheme, heure: d + 8 * 36e5, tempete: (ms) => ms >= d + 17 * 36e5 });
  await (await ctx.newCDPSession(page)).send("Page.setFontSizes", { fontSizes: { standard: 32, fixed: 26 } }); await page.goto(`${BASE}#spot=kernic`); await page.waitForSelector(".tide .badge", { timeout: 20000 }); await page.waitForTimeout(500);
  const b = await page.$$eval(".tide .badge", (l) => l.map((e) => { const r = e.getBoundingClientRect(), s = e.querySelector("svg")?.getBoundingClientRect(), g = document.createRange(); g.selectNodeContents(e.lastChild); const x = g.getBoundingClientRect(); return { h: r.height, svg: s?.width ?? 0, dans: x.left >= r.left - 1 && x.right <= r.right + 1, t: e.textContent }; }));
  t(`AC-UX-11 fiche ${vue.width} px, thème ${scheme === "light" ? "clair" : "foncé"}, texte doublé : les créneaux sous la courbe se lisent, dans leur cadre (CT-38)`, b.length > 0 && b.every((x) => x.svg <= 20 && x.h < 160 && x.dans), JSON.stringify(b)); await ctx.close();
}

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

// CT-88 : une note en borne (« ≥ ») dit sa raison à l'écran dans la liste d'un groupe. Météo des spots du sud du Finistère reçue vide : leur note
// n'est qu'une borne, quelle que soit l'heure ; les groupes sont ouverts jusqu'à leur liste.
for (const scheme of /** @type {const} */ (["light", "dark"])) {
  const { ctx, page } = await ouvrir(PETIT, { geo: true, scheme, hash: "#carte", meteoNulle: (la) => la < 48.2 }); await geolocaliser(page); await page.waitForSelector(".carte-v3 .ring", { timeout: 20000 }); await page.waitForTimeout(900);
  const vue0b = async () => { await page.keyboard.press("Escape"); await page.click('[aria-label="Vue d\'ensemble"]', { force: true }); await page.waitForTimeout(300); };
  const ids = await page.$$eval(".mk6 .ring.cluster", (l) => l.flatMap((e) => e.dataset.groupe.split("+"))), bornes = [];
  for (const id of ids) { if (await atteindre(page, id) < 0 || !await page.$(".liste-v3")) { await vue0b(); continue; }
    bornes.push(...await page.$$eval(".liste-v3 li", (l) => l.filter((li) => /^≥/.test(li.querySelector(".ring .v")?.textContent ?? "")).map((li) => ({ nom: li.querySelector("b")?.textContent ?? "", r: (li.querySelector(".liste-raison")?.textContent ?? "").trim() }))));
    await vue0b(); if (bornes.length >= 3) break; }
  t(`CT-88, REC-07 Carte 320 × 568, thème ${scheme === "light" ? "clair" : "foncé"} : dans la liste d'un groupe, une note en borne (« ≥ ») dit sa raison à l'écran`, bornes.length > 0 && bornes.every((x) => x.r.length > 4), JSON.stringify(bornes).slice(0, 400));
  await ctx.close();
}

// Signe « ! » de danger lisible dans les deux thèmes, sur la carte et dans la légende (WCAG 1.4.3, AC-UX-04, CT-57).
for (const scheme of /** @type {const} */ (["light", "dark"])) {
  const { ctx, page } = await ouvrir({ width: 390, height: 844 }, { geo: true, scheme, hash: "#carte", tempete: () => true }); await geolocaliser(page); await page.waitForSelector(".mk6 .bang", { timeout: 20000 }); await page.waitForTimeout(400);
  await page.click(".lg-btn"); await page.waitForSelector(".legend6 .bang-lg"); await page.waitForTimeout(200);
  const r = await page.evaluate(() => { const lum = (x) => { const [r, v, b] = x.match(/[\d.]+/g).slice(0, 3).map(Number).map((k) => ((k /= 255) <= 0.04045 ? k / 12.92 : ((k + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * v + 0.0722 * b; }, ratio = (e) => { const c = getComputedStyle(e), a = lum(c.color), b = lum(c.backgroundColor); return Math.round(((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)) * 100) / 100; };
    return { carte: [...document.querySelectorAll(".mk6 .bang")].map(ratio), legende: ratio(document.querySelector(".legend6 .bang-lg")) }; });
  t(`WCAG 1.4.3, AC-UX-04, thème ${scheme === "light" ? "clair" : "foncé"} : le signe « ! » de danger a un contraste de 4,5 au moins, sur la carte et dans la légende (CT-57)`, r.carte.length > 0 && r.carte.every((x) => x >= 4.5) && r.legende >= 4.5, JSON.stringify(r));
  if (CAP) await page.screenshot({ path: path.join(CAP, `signe-danger-${scheme === "light" ? "clair" : "sombre"}-390.png`) }); await ctx.close();
}

// Coup de vent l'après-midi, Home ouvert le matin : le créneau « non recommandé » à venir du spot n° 1, son heure et sa raison, au premier écran
// et sur sa carte, comme dans sa fiche (04 § 4, AC-P1-08, SEC-01, CT-59).
for (const [nom, vue] of /** @type {any} */ ([["390 × 844", { width: 390, height: 844 }], ["320 × 568", PETIT]])) for (const scheme of /** @type {const} */ (["light", "dark"])) {
  const auj = PARIS(MAINTENANT), d = Date.parse(`${auj}T00:00:00Z`), nomT = scheme === "light" ? "clair" : "foncé";
  const { ctx, page, erreurs } = await ouvrir(vue, { geo: true, scheme, heure: d + 3 * 36e5, tempete: (ms) => ms >= d + 12 * 36e5 && ms <= d + 21 * 36e5 });
  await geolocaliser(page); await page.waitForSelector("article.rc", { timeout: 20000 }); await page.waitForTimeout(800);
  const h = await page.evaluate(() => { const un = document.querySelector(".heroc6 .un6"), dv = [...document.querySelectorAll(".heroc6 .danger-venir")], c = document.querySelector("article.rc"), r = dv[0]?.getBoundingClientRect();
    return { id: decodeURIComponent((un?.getAttribute("href") ?? "").replace("#spot=", "")), hero: dv.map((e) => e.textContent), mesure: (() => { const b = (q) => { const e = document.querySelector(q), x = e?.getBoundingClientRect(); return x ? `${Math.round(x.top)}-${Math.round(x.bottom)}` : "-"; }; return { danger: b(".heroc6 .danger-venir"), nav: b(".nav"), fenetre: `${innerWidth}x${innerHeight}`, haut: b(".htop6"), modes: b(".modes6"), jours: b(".days6"), bandeau: b(".heroc6"), titre: b(".heroc6 h1"), un: b(".heroc6 .un6"), police: getComputedStyle(document.querySelector(".heroc6 .danger-venir") ?? document.body).fontFamily.slice(0, 60), polices: [...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family).join(","), bandeaux: [...document.querySelectorAll(".maj6, .horsligne6, .alerte6")].map((e) => e.className).join(",") }; })(), vu: !r || r.bottom <= (document.querySelector(".nav")?.getBoundingClientRect().top ?? innerHeight - 60) - 12 /* au-dessus de la barre d'onglets, 12 px de marge pour le rendu des polices (CT-59, CI du 30 déc. 2026) */, carte: c?.querySelector(".rc-name a")?.getAttribute("href") === un?.getAttribute("href") ? [...c.querySelectorAll(".danger-venir")].map((e) => e.textContent) : null }; });
  await aller(page, `spot=${h.id}`, 900); await page.waitForSelector(".fiche-v3:not([aria-busy])"); const f = await page.$$eval(".fiche-v3 .danger-venir", (l) => l.map((e) => e.textContent));
  const heures = (l) => l.flatMap((x) => x.match(/\d\d:\d\d–\d\d:\d\d/g) ?? []);
  t(`04 § 4, AC-P1-08, SEC-01 Home ${nom}, thème ${nomT} : coup de vent l'après-midi : le créneau « non recommandé » à venir du n° 1, son heure et sa raison, au premier écran et sur sa carte, comme dans la fiche (CT-59)`,
    f.length > 0 && JSON.stringify(heures(h.hero)) === JSON.stringify(heures(f)) && h.hero.every((x) => /non recommandé/i.test(x) && /force \d/i.test(x)) && h.vu && (h.carte === null || JSON.stringify(heures(h.carte)) === JSON.stringify(heures(f))), JSON.stringify({ ...h, f }));
  if (CAP && nom === "390 × 844") { await aller(page, "home", 700); await page.screenshot({ path: path.join(CAP, `home-coup-de-vent-${scheme === "light" ? "clair" : "sombre"}-390.png`) }); }
  t(`Home, coup de vent ${nom}, thème ${nomT} : aucune erreur`, erreurs.length === 0, erreurs.join(" | ")); await ctx.close();
}

// P12-B11, point 3 (risque résiduel de la phase 11, CT-59) : journée très chargée, plus de cinq créneaux « non recommandé » à venir pour le n° 1, qui
// n'est pas « non recommandé » tout entier : à 320 × 568, sa ligne du danger reste entière au premier écran, au-dessus de la barre d'onglets, avec les
// mêmes heures que sa fiche, regroupées au-delà de quatre créneaux (P12-Q9 tranchée le 1er janv. 2027). Journée d'essai fixée (23 déc. 2026, prévision simulée propre à cet essai, jamais le jour du passage) : un poste proche de
// Brest à sept créneaux, dont le premier, venu de la veille, court encore à minuit ; ce poste seul vérifié (donc n° 1) ; heure : 5 min dans ce premier
// créneau, calme ; coup de vent sur les six suivants.
{
  const { creneauxDuJour } = await import("../src/bord/v3/creneaux.js"), { lireFiche } = await import("../src/bord/v3/index.js"), reg = JSON.parse(fs.readFileSync(path.join(root, "bord-v3/ports.json"), "utf8"));
  const J = "2026-12-23", minuit = parisVersMs(J, 0), HJ = Array.from({ length: 96 }, (_, k) => minuit / 1000 - 24 * 3600 + k * 3600);
  const proche = (f) => Math.abs(f.coordinates.lat - 48.3904) < 0.4 && Math.abs(f.coordinates.lon + 4.4861) < 0.4;
  const essai = FICHES.filter(proche).map((f) => ({ id: f.id, l: [...creneauxDuJour(lireFiche(completer(() => true)([f])[0]), J, reg).creneaux].sort((a, b) => a.debutMs - b.debutMs) }))
    .find(({ l }) => l.length >= 7 && l[0].debutMs < minuit && l[0].finMs > minuit + 15 * 6e4);
  { const css = fs.readFileSync(path.join(root, "src/app/v3/app.css"), "utf8"), regles = css.split("\n").filter((l) => /:has\(\.dv-groupe\)\s*\{[^}]*padding-top/.test(l));
    t("P12-Q9, T-ACC-03 : le resserrement de la ligne regroupée ne touche jamais le texte agrandi (marge de 72 px gardée sous l'en-tête agrandi)", regles.length > 0 && regles.every((l) => /:root:not\(\[data-grand-texte\]\)/.test(l)), regles.join(" | ")); }
  t("P12-B11 : journée d'essai trouvée (23 déc. 2026 : poste proche à sept créneaux, le premier courant à minuit)", !!essai, String(essai?.id));
  if (essai) for (const scheme of /** @type {const} */ (["light", "dark"])) {
    const nomT = scheme === "light" ? "clair" : "foncé", premier = essai.l[0], apres = essai.l.slice(1);
    const fort = (ms) => ms > premier.finMs && apres.some((c) => ms >= c.debutMs - 36e5 && ms <= c.finMs + 36e5);
    const { ctx, page, erreurs } = await ouvrir(PETIT, { geo: true, scheme, fiches: completer((f) => f.id === essai.id), heure: minuit + 5 * 6e4 });
    // Prévision de la journée d'essai (les réponses simulées communes suivent l'heure du passage) : mêmes valeurs, heures du 22 au 25 déc. 2026.
    const caler = (r, vent) => { const h = { ...r.hourly, time: HJ }; if (vent) for (const m of ["meteofrance_seamless", "ecmwf_ifs025"]) { h[`wind_speed_10m_${m}`] = HJ.map((x, k) => (fort(x * 1000) ? 16 : r.hourly[`wind_speed_10m_${m}`][k])); h[`wind_gusts_10m_${m}`] = HJ.map((x, k) => (fort(x * 1000) ? 24 : r.hourly[`wind_gusts_10m_${m}`][k])); } return { ...r, hourly: h }; };
    await ctx.route("https://api.open-meteo.com/**", (r) => r.fulfill({ json: multi(r.request().url(), (la, lo) => caler(prevision(la, lo), true)) }));
    await ctx.route("https://marine-api.open-meteo.com/**", (r) => r.fulfill({ json: multi(r.request().url(), (la, lo) => caler(marine(la, lo), false)) }));
    await page.reload();
    await geolocaliser(page); await page.waitForSelector("article.rc", { timeout: 20000 }); await page.waitForTimeout(800);
    const h = await page.evaluate(() => { const un = document.querySelector(".heroc6 .un6"), dv = document.querySelector(".heroc6 .danger-venir"), r = dv?.getBoundingClientRect(), nav = document.querySelector(".nav")?.getBoundingClientRect().top ?? innerHeight - 60;
      return { id: decodeURIComponent((un?.getAttribute("href") ?? "").replace("#spot=", "")), texte: dv?.textContent ?? "", haut: r ? Math.round(r.top) : null, bas: r ? Math.round(r.bottom) : null, nav: Math.round(nav), large: document.documentElement.scrollWidth <= innerWidth + 1,
        entier: !!dv && dv.scrollHeight <= dv.clientHeight + 1 && getComputedStyle(dv).overflow !== "hidden", carte: document.querySelector("article.rc .danger-venir")?.textContent ?? "" };
    });
    if (CAP) await page.screenshot({ path: path.join(CAP, `home-journee-chargee-${scheme === "light" ? "clair" : "sombre"}-320.png`) });
    // Appareil sans Roboto (polices du Design System non chargées tant que P12-Q3 n'est pas tranchée) : police de repli large (DejaVu Sans, celle de la CI,
    // où la ligne passait sur quatre lignes et finissait à 518 px pour une barre à 506, 1er janv. 2027) ; la ligne reste entière, au-dessus de la barre.
    const large = await page.evaluate(async () => { const racine = document.documentElement; racine.style.setProperty("--font-text", '"DejaVu Sans", sans-serif'); await new Promise((r) => setTimeout(r, 400));
      const dv = document.querySelector(".heroc6 .danger-venir"), r = dv?.getBoundingClientRect(), nav = document.querySelector(".nav")?.getBoundingClientRect().top ?? innerHeight - 60, ill = document.querySelector(".heroc6 .illus6, .heroc6 .rc-illus")?.getBoundingClientRect(), h1 = document.querySelector(".heroc6 h1")?.getBoundingClientRect();
      const largeur = (f) => { const c = document.createElement("canvas").getContext("2d"); c.font = `14px ${f}`; return c.measureText("Non recommandé sur 6 créneaux").width; };
      const o = { police: largeur('"DejaVu Sans", monospace') !== largeur("monospace") && largeur('"DejaVu Sans", serif') !== largeur("serif") /* DejaVu Sans réellement installée, sinon l'essai passerait à vide */, haut: r ? Math.round(r.top) : null, bas: r ? Math.round(r.bottom) : null, nav: Math.round(nav), entier: !!dv && dv.scrollHeight <= dv.clientHeight + 1, chevauche: !!ill && !!h1 && ill.bottom > h1.top + 1 };
      racine.style.removeProperty("--font-text"); await new Promise((r2) => setTimeout(r2, 300)); return o; });
    t(`P12-Q9, SEC-01 Home 320 × 568, thème ${nomT}, appareil sans Roboto (police de repli large) : ligne regroupée entière, au premier écran, finie 12 px au-dessus de la barre d'onglets, titre sous l'étiquette « Illustration »`,
      large.police && large.bas != null && large.haut >= 0 && large.bas <= large.nav - 12 && large.entier && !large.chevauche, JSON.stringify(large));
    await aller(page, `spot=${h.id}`, 900); await page.waitForSelector(".fiche-v3:not([aria-busy])"); const f = await page.$$eval(".fiche-v3 .danger-venir", (l) => l.map((e) => e.textContent));
    const heures = (x) => (Array.isArray(x) ? x : [x]).flatMap((y) => y.match(/\d\d:\d\d–\d\d:\d\d/g) ?? []), hf = heures(f);
    // P12-Q9 tranchée (Félix, 1er janv. 2027, 15 h 50, « Regrouper ») : au-delà de quatre créneaux, sur ce très petit écran, « Non recommandé sur N créneaux,
    // de HH:MM à HH:MM : raison ; heures dans la fiche » ; N, la première et la dernière heure sont ceux de la fiche, qui garde chaque créneau ; la ligne finit
    // au-dessus de la barre d'onglets, avec 12 px de marge. Même règle sur la carte du n° 1.
    const g = /Non recommandé sur (\d+) créneaux, de (\d\d:\d\d) à (\d\d:\d\d)/.exec(h.texte), gc = /Non recommandé sur (\d+) créneaux, de (\d\d:\d\d) à (\d\d:\d\d)/.exec(h.carte);
    const attendu = hf.length ? [String(hf.length), hf[0].split("–")[0], hf[hf.length - 1].split("–")[1]] : [];
    t(`P12-B11, P12-Q9, CT-59, SEC-01 Home 320 × 568, thème ${nomT} : plus de quatre créneaux « non recommandé » à venir pour le n° 1 : ligne regroupée (nombre, première et dernière heure de la fiche, raison, renvoi à la fiche), entière, au premier écran, finie 12 px au-dessus de la barre d'onglets`,
      h.id === essai.id && hf.length > 4 && !!g && JSON.stringify(g.slice(1)) === JSON.stringify(attendu) && /force \d/i.test(h.texte) && /heures dans la fiche/.test(h.texte) && h.bas != null && h.haut >= 0 && h.bas <= h.nav - 12 && h.entier && h.large, JSON.stringify({ ...h, fiche: hf }));
    t(`P12-Q9 Home 320 × 568, thème ${nomT} : carte du n° 1, même ligne regroupée ; la fiche garde chaque créneau avec son heure`, !!gc && JSON.stringify(gc.slice(1)) === JSON.stringify(attendu) && hf.length === Number(attendu[0]), JSON.stringify({ carte: h.carte, fiche: hf }));
    if (scheme === "light") { // ailleurs, rien ne change : dès 360 px, chaque créneau garde son heure sur Home
      await page.setViewportSize({ width: 390, height: 844 }); await aller(page, "home", 900); await page.waitForSelector(".heroc6 .danger-venir");
      const large = await page.$eval(".heroc6 .danger-venir", (e) => e.textContent ?? "");
      t("P12-Q9 : à 390 px, la ligne du danger du n° 1 garde chaque créneau avec son heure (regroupement réservé aux très petits écrans)", !/créneaux, de/.test(large) && JSON.stringify(heures(large)) === JSON.stringify(hf), JSON.stringify({ large, fiche: hf }));
    }
    t(`P12-B11, Home journée chargée 320 × 568, thème ${nomT} : aucune erreur`, erreurs.length === 0, erreurs.join(" | ")); await ctx.close();
  }
}

// Météo à 390 px, coup de vent l'après-midi, 15 h : un « ! » que le panneau couvre est dit dans le panneau, avec son nom (CT-78 ; sécurité jamais cachée).
for (const scheme of /** @type {const} */ (["light", "dark"])) {
  const auj = PARIS(MAINTENANT), d = Date.parse(`${auj}T00:00:00Z`), { ctx, page } = await ouvrir({ width: 390, height: 844 }, { geo: true, scheme, hash: "#meteo", tempete: (ms) => ms >= d + 13 * 36e5 && ms <= d + 23 * 36e5 });
  await geolocaliser(page); await page.waitForSelector(".carte-v3 .ring", { timeout: 20000 }); await page.waitForTimeout(900); await reglerHeure(page, 15); await page.waitForTimeout(300);
  const vue0m = async () => { await page.keyboard.press("Escape"); await page.click('[aria-label="Vue d\'ensemble"]', { force: true }); await page.waitForTimeout(400); };
  const ids = ["kerlouan", ...(await page.$$eval(".mk6 .ring", (l) => l.flatMap((e) => (e.dataset.spot ?? e.dataset.groupe).split("+"))))].filter((x, i, a) => a.indexOf(x) === i).slice(0, 10), cas = [], ko = [];
  for (const id of ids) {
    if (await atteindre(page, id) < 0) { await vue0m(); continue; }
    await page.evaluate((x) => document.querySelector(`:is(.mk6, .liste-v3) .ring[data-spot="${x}"]`)?.click(), id); if (!await page.waitForSelector(".panel6", { timeout: 3000 }).catch(() => null)) { await vue0m(); continue; } await page.waitForTimeout(300);
    const r = await page.evaluate((x) => { const p = document.querySelector(".panel6").getBoundingClientRect(), dit = document.querySelector(".p6-caches")?.textContent ?? "";
      const sous = [...document.querySelectorAll(".mk6 .ring")].filter((e) => e.querySelector(".bang") && e.dataset.spot !== x).filter((e) => { const b = e.getBoundingClientRect(); return b.left < p.right && b.right > p.left && b.top < p.bottom && b.bottom > p.top; });
      // CT-104 : un nom manquant n'est admis que dans le compte « et N autres » du panneau, jamais dès que le mot « autre » est écrit.
      const autres = Number(/et (\d+) autres?/.exec(dit)?.[1] ?? 0), manque = sous.filter((e) => !(e.getAttribute("aria-label") ?? "").split(/[:,]/).some((nom) => nom.trim().length > 3 && dit.includes(nom.trim()))).map((e) => (e.getAttribute("aria-label") ?? "").slice(0, 60));
      return { n: sous.length, manque: manque.length > autres ? manque : [] }; }, id);
    if (r.n) { cas.push(id); if (r.manque.length) ko.push(`${id} : ${r.manque.join(" ; ")}`); if (CAP && cas.length === 1) await page.screenshot({ path: path.join(CAP, `ct78-panneau-danger-${scheme === "light" ? "clair" : "sombre"}-390.png`) }); }
    await vue0m();
  }
  t(`CT-78, C-28 Météo 390 × 844, thème ${scheme === "light" ? "clair" : "foncé"} : un « ! » couvert par le panneau est dit dans le panneau, avec son nom`, cas.length > 0 && ko.length === 0, `${cas.length} cas (${cas.join(", ")}) ; ${ko.join(" | ").slice(0, 400)}`); await ctx.close();
}
// Home : les créneaux « Non recommandé » à venir se lisent à l'heure de l'application, celle du calcul de la journée, jamais à l'horloge lue à part
// (CT-84). Vérifié au code : un essai à l'écran ne le distingue pas, l'application se recalcule d'elle-même à la fin de chaque créneau (main.jsx),
// et l'écart était de quelques minutes au plus.
{
  const h = fs.readFileSync(path.join(root, "src/app/v3/home.jsx"), "utf8"), m = fs.readFileSync(path.join(root, "src/app/v3/main.jsx"), "utf8");
  t("CT-84 : Home ne lit jamais l'horloge elle-même : les créneaux à venir prennent l'heure de l'application, transmise par main.jsx", !/Date\.now\(\)|new Date\(\)/.test(h) && /dangersAVenir\(v, useContext\(Maintenant\)\)/.test(h) && /<Maintenant\.Provider value=\{maintenant\}>/.test(h) && /<Home [^\n]*maintenant=\{maintenant\}/.test(m));
}
// Météo en tempête, en ligne, 320 × 568 : quand l'alerte de vent fort arrive, aucune pastille ni aucun groupe n'est jamais dessiné sous l'en-tête, même
// le temps que la carte se recadre (CT-87) ; relevé toutes les 40 ms pendant 3 s, dans les deux thèmes.
for (const scheme of /** @type {const} */ (["light", "dark"])) {
  const { ctx, page } = await ouvrir(PETIT, { geo: true, scheme, hash: "#meteo", tempete: () => true, fiches: completer(() => true) }); await geolocaliser(page);
  await page.waitForSelector(".alerte6-bas", { timeout: 20000 }); const sous = []; // petit téléphone : bandeau sous la carte (Félix, 24 déc. 2026)
  for (let i = 0; i < 75; i++) { const r = await page.evaluate(() => { const h = document.querySelector(".top6")?.getBoundingClientRect(); return h ? [...document.querySelectorAll(".mk6 .ring")].filter((e) => getComputedStyle(e).visibility !== "hidden" && e.getBoundingClientRect().top + 24 < h.bottom).map((e) => (e.getAttribute("aria-label") ?? "").slice(0, 40)) : []; }); if (r.length) sous.push(`${i * 40} ms : ${r.join(", ")}`); await page.waitForTimeout(40); }
  t(`CT-87, C-28 Météo 320 × 568, thème ${scheme === "light" ? "clair" : "foncé"}, tempête en ligne : aucune pastille dessinée sous l'en-tête et son alerte, même pendant le recadrage`, sous.length === 0, sous.slice(0, 3).join(" | "));
  await ctx.close();
}
// Bulle de la Carte : aucun bouton ni la légende à moitié couverts ; ils reviennent à sa fermeture (C-25, CT-66).
for (const [nom, vue] of /** @type {any} */ ([["320 × 568", PETIT], ["390 × 844", { width: 390, height: 844 }]])) for (const scheme of /** @type {const} */ (["light", "dark"])) {
  const { ctx, page } = await ouvrir(vue, { geo: true, scheme, hash: "#carte" }); await geolocaliser(page); await page.waitForSelector(".carte-v3 .ring", { timeout: 20000 }); await page.waitForTimeout(900);
  const ids = await page.$$eval(".mk6 .ring", (l) => l.flatMap((e) => (e.dataset.spot ?? e.dataset.groupe).split("+"))), sous = [];
  for (const id of ids.slice(0, 8)) {
    await aller(page, "home", 150); await aller(page, `carte=${id}`, 700);
    const r = await page.evaluate((x) => { const b = document.querySelector(".pop6:not(.liste-v3)")?.getBoundingClientRect(); if (!b) return null; return [...document.querySelectorAll(`.ctl6 > *, .legend6, .mk6 .ring:not([data-spot="${x}"]), .mk6 .ring:not([data-spot="${x}"]) .nm`)].filter((e) => { const r = e.getBoundingClientRect(); return getComputedStyle(e).visibility !== "hidden" && r.width > 0 && b.left < r.right && b.right > r.left && b.top < r.bottom && b.bottom > r.top; }).map((e) => e.className || e.getAttribute("aria-label")); }, id);
    if (r?.length) sous.push(`${id} : ${r.join(", ")}`);
    const dz = await page.evaluate(() => { const c = document.querySelector(".pop6-caches")?.textContent ?? ""; return [...document.querySelectorAll(".mk6 .ring[data-sous-bulle]")].filter((e) => e.querySelector(".bang") && !(e.getAttribute("aria-label") ?? "").split(/[:,]/).some((n) => n.trim().length > 3 && c.includes(n.trim())) && !/autre/.test(c)).map((e) => (e.getAttribute("aria-label") ?? "").slice(0, 50)); });
    if (dz.length) sous.push(`${id} : danger caché sans être dit ${dz.join()}`);
    if (CAP && r !== null && id === ids[0]) await page.screenshot({ path: path.join(CAP, `bulle-${scheme === "light" ? "clair" : "sombre"}-${vue.width}.png`) });
    await page.keyboard.press("Escape"); await page.waitForTimeout(200);
  }
  const revenus = await page.evaluate(() => [...document.querySelectorAll(".ctl6 > *, .legend6, .mk6 .ring, .mk6 .nm")].every((e) => getComputedStyle(e).visibility !== "hidden"));
  const pied = await page.evaluate(() => { const a = document.querySelector(".carte-v3 .attrib"), b = a?.getBoundingClientRect(), l = document.querySelector(".lg-btn")?.getBoundingClientRect(); return { t: a?.textContent ?? "", vu: !!b && b.bottom <= innerHeight, sousLegende: !!l && !!b && !(l.bottom > b.top + 1 && l.top < b.bottom && l.left < b.right && l.right > b.left) }; });
  t(`CT-79 Carte ${nom}, thème ${scheme === "light" ? "clair" : "foncé"} : source et âge de la météo des notes au pied, sans toucher la légende`, /^Notes : météo Open-Meteo \(AROME\), il y a \d+ min/.test(pied.t) && pied.vu && pied.sousLegende, JSON.stringify(pied));
  t(`C-25 Carte ${nom}, thème ${scheme === "light" ? "clair" : "foncé"} : la bulle ne couvre ni un bouton, ni la légende, ni une pastille ou un nom voisins ; ils reviennent à sa fermeture (CT-66, CT-85)`, ids.length > 2 && sous.length === 0 && revenus, `${ids.length} ${revenus} ${sous.join(" | ")}`); await ctx.close();
}

// Bulle en texte doublé, 320 px : « Fiche » sur un pied opaque, aucun texte ne se lit à travers ni autour (AC-UX-11, CT-67).
for (const scheme of /** @type {const} */ (["light", "dark"])) {
  const { ctx, page } = await ouvrir(PETIT, { geo: true, scheme, hash: "#carte" }); await geolocaliser(page); await page.waitForSelector(".carte-v3 .ring", { timeout: 20000 }); await page.waitForTimeout(700);
  const id = await page.$eval(".mk6 .ring", (e) => (e.dataset.spot ?? e.dataset.groupe).split("+")[0]); await aller(page, "home", 150);
  await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; }); await page.waitForTimeout(300); await aller(page, `carte=${id}`, 900); await page.waitForSelector(".pop6.grande", { timeout: 8000 });
  const r = await page.evaluate(() => { const p = document.querySelector(".pop6.grande"), pied = p.querySelector(".pop6-pied"), li = [...p.querySelectorAll("li")].at(-1); // la ligne des sorties n'est plus dans la bulle en texte doublé (Félix, 24 déc. 2026 : moins d'éléments)
    if (!pied || !li) return { pied: !!pied, li: !!li };
    p.scrollTop = 0; const b0 = pied.getBoundingClientRect(); p.scrollTop += li.getBoundingClientRect().top - b0.top + 6; // la dernière ligne passe sous le pied
    const b = pied.getBoundingClientRect(), pts = [[b.left + 3, b.top + 3], [b.right - 3, b.top + 3], [b.left + 16, b.bottom - 3], [b.right - 16, b.bottom - 3], [b.left + b.width / 2, b.top + 3]];
    const qui = pts.map(([x, y]) => { const e = document.elementFromPoint(x, y); return e ? `${e.tagName}.${e.className}` : "rien"; }), ok = pts.every(([x, y]) => document.elementFromPoint(x, y)?.closest(".pop6-pied") === pied), c = getComputedStyle(pied).backgroundColor, a = /rgba\([^)]*,\s*([\d.]+)\)/.exec(c)?.[1];
    const q = p.getBoundingClientRect(); return { qui: ok ? [] : qui, pied: true, li: true, ok, opaque: a === undefined || Number(a) === 1, bas: Math.abs(b.bottom - q.bottom) <= 2, gauche: b.left <= q.left + 2, droite: b.right >= q.right - 2 }; });
  t(`AC-UX-11 Carte 320 px, texte doublé, thème ${scheme === "light" ? "clair" : "foncé"} : « Fiche » sur un pied opaque, de bord à bord ; aucun texte ne se lit à travers ni autour (CT-67)`, r.pied && r.ok && r.opaque && r.bas && r.gauche && r.droite, JSON.stringify(r));
  if (CAP) await page.screenshot({ path: path.join(CAP, `bulle-texte-200-${scheme === "light" ? "clair" : "sombre"}-320.png`) }); await ctx.close();
}

// Petit téléphone ou texte agrandi (Félix, 24 déc. 2026 : « Si un téléphone ne peut pas tout afficher, réduis le nombre d'éléments, n'affiche pas le bandeau
// si le téléphone est trop petit ») ; contrôle n° 5, CT-91, CT-92, CT-95. Tempête toute la journée, clair et foncé ; chaque preuve compte ses cas (jamais vide).
const vu = (page, sel) => page.evaluate((q) => { const e = document.querySelector(q); if (!e) return false; const b = e.getBoundingClientRect(), x = document.elementFromPoint(b.left + b.width / 2, b.top + Math.min(b.height / 2, 10)); return !!x && (x === e || e.contains(x)); }, sel);
for (const scheme of /** @type {const} */ (["light", "dark"])) {
  const th = scheme === "light" ? "clair" : "foncé";
  // CT-91 : liste d'un groupe, Carte 320 × 568 : chaque « ! » d'un autre spot qu'elle couvre est masqué et nommé dans la liste.
  {
    const { ctx, page, erreurs } = await ouvrir(PETIT, { geo: true, scheme, hash: "#carte", ...FORT }); await geolocaliser(page); await page.waitForSelector(".carte-v3 .ring", { timeout: 20000 }); await page.waitForTimeout(1200);
    const cible = await page.$eval(".mk6 .ring.cluster", (e) => e.dataset.groupe.split("+")[0]).catch(() => null);
    for (let k = 0; cible && k < 10 && !(await page.$(".liste-v3")); k++) { if (!await page.evaluate((x) => { const g = [...document.querySelectorAll(".mk6 .ring.cluster")].find((e) => e.dataset.groupe.split("+").includes(x)); g?.click(); return !!g; }, cible)) break; await page.waitForTimeout(1000); }
    const r = await page.evaluate(() => { const L = document.querySelector(".liste-v3"); if (!L) return null; const b = L.getBoundingClientRect(), dit = L.querySelector(".pop6-caches")?.textContent ?? "", dans = new Set([...L.querySelectorAll(".ring[data-spot]")].map((e) => e.dataset.spot));
      const sous = [...document.querySelectorAll(".mk6 .ring")].filter((e) => { const q = e.getBoundingClientRect(); return q.width > 0 && q.left < b.right && q.right > b.left && q.top < b.bottom && q.bottom > b.top; });
      const autres = sous.filter((e) => e.querySelector(".bang") && (e.dataset.spot ?? e.dataset.groupe).split("+").some((i) => !dans.has(i)));
      // Noms lus dans l'étiquette pour l'aide technique (un spot : avant la première virgule ; un groupe : après « : »), pas dans l'étiquette visible,
      // qui ne porte que la tête du groupe ; « et N autres » compte ceux qui ne sont pas nommés (CT-104).
      const noms = (e) => { const a = e.getAttribute("aria-label") ?? ""; return (e.dataset.groupe ? (a.slice(a.lastIndexOf(" : ") + 3)).split(" ; ")[0].split(", ") : [a.split(", ")[0]]).map((x) => x.trim()).filter((x) => x.length > 3); };
      const nommes = autres.filter((e) => noms(e).some((x) => dit.includes(x))).length, enPlus = Number(/et (\d+) autres?/.exec(dit)?.[1] ?? 0);
      return { n: autres.length, visibles: autres.filter((e) => getComputedStyle(e).visibility !== "hidden").map((e) => e.dataset.spot ?? e.dataset.groupe), dit, nomUn: nommes > 0 && autres.length - nommes <= enPlus }; });
    t(`CT-91 Carte 320 × 568 en tempête, thème ${th} : la liste d'un groupe masque les « ! » d'autres spots qu'elle couvre et les nomme`, !!r && r.n > 0 && r.visibles.length === 0 && /^! Danger avéré aussi sous cette liste : /.test(r.dit) && r.nomUn && !erreurs.length, JSON.stringify(r) + erreurs.join());
    await ctx.close();
  }
  // CT-92 : bulle d'un spot en tempête, là où elle ne tient pas entière (320 × 568, 375 × 667, paysage 844 × 390) : jamais sous l'en-tête ni sous la barre
  // d'onglets, dangers sous le nom lus sans défiler, « Fiche » touchable ; sur le plus petit, moins de lignes (distance et journal dans la fiche).
  for (const [quoi, vue, o] of /** @type {const} */ ([["320 × 568", PETIT, {}], ["375 × 667", { width: 375, height: 667 }, {}], ["paysage 844 × 390", { width: 844, height: 390 }, {}], ["paysage 844 × 390, texte doublé", { width: 844, height: 390 }, { grand: true }]])) {
    const { ctx, page, erreurs } = await ouvrir(vue, { geo: true, scheme, hash: "#carte", ...FORT, ...o }); await geolocaliser(page); await page.waitForSelector(".carte-v3 .ring", { timeout: 20000 }); await page.waitForTimeout(1200);
    const ids = ["kermorvan", ...(await page.$$eval(".mk6 .ring", (l) => l.flatMap((e) => (e.dataset.spot ?? e.dataset.groupe).split("+"))))].filter((x, i, a) => a.indexOf(x) === i).slice(0, 6), ko = [];
    let ouvertes = 0, avecCaches = 0, avecDanger = 0;
    for (const id of ids) {
      await aller(page, "home", 150); await aller(page, `carte=${id}`, 900);
      if (!(await page.$(".pop6:not(.liste-v3)"))) { ko.push(`${id} : bulle absente`); continue; }
      ouvertes++;
      const m = await page.evaluate(() => { const p = document.querySelector(".pop6:not(.liste-v3)"), r = p.getBoundingClientRect(), nav = [...document.querySelectorAll("nav")].pop().getBoundingClientRect().top;
        return { haut: Math.round(r.top), bas: Math.round(r.bottom), entete: Math.round(document.querySelector(".top6").getBoundingClientRect().bottom), limite: Math.round(Math.min(nav, innerHeight)), km: /vol d'oiseau/.test(p.textContent), sortie: /sortie/.test(p.textContent), caches: !!p.querySelector(".pop6-caches"), danger: !!p.querySelector(".pop6-src") }; });
      const fiche = await vu(page, ".pop6:not(.liste-v3) .btn"), caches = m.caches ? await vu(page, ".pop6:not(.liste-v3) .pop6-caches") : true, danger = m.danger ? await vu(page, ".pop6:not(.liste-v3) .pop6-src") : true;
      if (m.caches) avecCaches++; if (m.danger) avecDanger++;
      if (m.bas > m.limite + 0.5 || m.haut < m.entete - 0.5 || (vue === PETIT && (m.km || m.sortie)) || !fiche || !caches || !danger) ko.push(`${id} : ${JSON.stringify({ ...m, fiche, caches, danger })}`);
      await page.keyboard.press("Escape"); await page.waitForTimeout(200);
    }
    t(`CT-92 Carte ${quoi} en tempête, thème ${th} : bulle entre l'en-tête et la barre d'onglets, dangers et « Fiche » à l'écran sans défiler`, ouvertes >= 4 && avecDanger >= 1 && (vue !== PETIT || avecCaches >= 1) && ko.length === 0 && !erreurs.length, `${ouvertes} bulles, ${avecDanger} en danger, ${avecCaches} avec un danger couvert ; ${ko.slice(0, 4).join(" ; ")}${erreurs.join()}`);
    await ctx.close();
  }
  // CT-95 : Météo en tempête, petit téléphone et texte doublé : le bandeau de vent fort passe sous la carte ; pastilles et commandes au premier écran.
  for (const [quoi, o] of /** @type {const} */ ([["320 × 568", {}], ["320 × 568, texte doublé", { grand: true }]])) {
    const { ctx, page, erreurs } = await ouvrir(PETIT, { geo: true, scheme, hash: "#meteo", ...FORT, ...o }); await geolocaliser(page); await page.waitForSelector(".carte-v3 .ring", { timeout: 20000 }); await page.waitForTimeout(1500);
    const m = await page.evaluate(() => { const nav = [...document.querySelectorAll("nav")].pop().getBoundingClientRect().top, top = document.querySelector(".top6").getBoundingClientRect().bottom, haut = document.querySelector(".alerte6-haut"), bas = document.querySelector(".alerte6-bas");
      const pastilles = [...document.querySelectorAll(".mk6 .ring")].filter((e) => { const b = e.getBoundingClientRect(); return getComputedStyle(e).visibility !== "hidden" && b.top >= top && b.bottom <= nav && b.left >= 0 && b.right <= innerWidth; }).length;
      const cmd = [...document.querySelectorAll('[aria-label="Zoomer"], [aria-label="Dézoomer"], [aria-label="Vue d\'ensemble"]')].every((e) => { const b = e.getBoundingClientRect(), x = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return b.bottom <= nav && !!x && (x === e || e.contains(x)); });
      return { haut: !!haut && getComputedStyle(haut).display !== "none", bas: !!bas && getComputedStyle(bas).display !== "none" && /vent|rafale/i.test(bas.textContent), basSousCarte: !!bas && bas.getBoundingClientRect().top >= document.querySelector(".mapwrap6").getBoundingClientRect().bottom - 1, pastilles, cmd, libre: Math.round(nav - top) }; });
    t(`CT-95 Météo ${quoi} en tempête, thème ${th} : bandeau de vent fort sous la carte, pas au-dessus ; des pastilles et les commandes au premier écran`, !m.haut && m.bas && m.basSousCarte && m.pastilles >= 2 && m.cmd && !erreurs.length, JSON.stringify(m) + erreurs.join());
    await ctx.close();
  }
  // CT-106 : panneau d'un spot de la Météo là où la carte dépasse la partie vue (paysage, texte doublé) : au-dessus de la barre d'onglets, sécurité à l'écran.
  for (const [quoi, vue, o] of /** @type {const} */ ([["paysage 844 × 390", { width: 844, height: 390 }, {}], ["320 × 568, texte doublé", PETIT, { grand: true }], ["paysage 844 × 390, texte doublé", { width: 844, height: 390 }, { grand: true }]])) {
    const { ctx, page, erreurs } = await ouvrir(vue, { geo: true, scheme, hash: "#meteo", ...FORT, ...o }); await geolocaliser(page); await page.waitForSelector(".carte-v3 .ring", { timeout: 20000 }); await page.waitForTimeout(1200);
    for (let k = 0; k < 6 && !(await page.$(".panel6")); k++) { await page.evaluate(() => /** @type {HTMLElement} */ (document.querySelector(".liste-v3 .ring[data-spot]") ?? document.querySelector(".mk6 .ring[data-spot]") ?? document.querySelector(".mk6 .ring"))?.click()); await page.waitForTimeout(800); }
    const m = await page.evaluate(() => { const p = document.querySelector(".panel6"); if (!p) return null; const r = p.getBoundingClientRect(), nav = [...document.querySelectorAll("nav")].pop().getBoundingClientRect().top, s = document.querySelector(".p6-sec")?.getBoundingClientRect();
      return { haut: Math.round(r.top), secH: s && [Math.round(s.top), Math.round(s.bottom)], bas: Math.round(r.bottom), limite: Math.round(Math.min(nav, innerHeight)), sec: !!s && s.top >= r.top && s.top + 16 <= Math.min(r.bottom, nav) }; }); // la ligne de sécurité commence à l'écran ; la suite se lit en faisant défiler le panneau
    t(`CT-106 Météo ${quoi} en tempête, thème ${th} : le panneau d'un spot s'arrête au-dessus de la barre d'onglets, sa ligne de sécurité commence à l'écran`, !!m && m.bas <= m.limite + 0.5 && m.sec && !erreurs.length, JSON.stringify(m) + erreurs.join());
    await ctx.close();
  }
  // Écran assez grand (390 × 844) : rien ne change ; bandeau en haut de la Météo, bulle complète (distance et journal).
  {
    const { ctx, page, erreurs } = await ouvrir({ width: 390, height: 844 }, { geo: true, scheme, hash: "#meteo", ...FORT }); await geolocaliser(page); await page.waitForSelector(".carte-v3 .ring", { timeout: 20000 }); await page.waitForTimeout(1200);
    const meteo = await page.evaluate(() => { const h = document.querySelector(".alerte6-haut"), b = document.querySelector(".alerte6-bas"); return { haut: !!h && getComputedStyle(h).display !== "none", bas: !!b && getComputedStyle(b).display !== "none" }; });
    await ctx.close();
    // Bulle par temps calme (en tempête, une bulle qui ne tient pas se raccourcit aussi sur un grand écran : polices de la CI).
    const x = await ouvrir({ width: 390, height: 844 }, { geo: true, scheme, hash: "#carte" }); await geolocaliser(x.page); await x.page.waitForSelector(".carte-v3 .ring", { timeout: 20000 }); await x.page.waitForTimeout(1200);
    await aller(x.page, "carte=kermorvan", 1200); erreurs.push(...x.erreurs);
    const bulle = await x.page.evaluate(() => { const p = document.querySelector(".pop6:not(.liste-v3)"); return p ? { km: /vol d'oiseau/.test(p.textContent), sortie: /sortie/.test(p.textContent), courte: p.classList.contains("courte") } : null; });
    t(`CT-95, CT-92 390 × 844, thème ${th} : bandeau de vent fort en haut de la Météo, bulle complète par temps calme (inchangés sur un écran assez grand)`, meteo.haut && !meteo.bas && !!bulle && bulle.km && bulle.sortie && !bulle.courte && !erreurs.length, JSON.stringify({ meteo, bulle }) + erreurs.join());
    await x.ctx.close();
  }
}

// P11-R1, P11-R2 (risques mineurs du § 10 de la phase 10) : une pastille amenée à la main contre la barre d'onglets (ou contre la source du pied),
// son nom posé dessous, est coupée ; touchée, elle remonte en entier au-dessus de la source et de la barre, nom compris (AC-UX-10, T-VIS-01).
for (const [vue, scheme] of /** @type {const} */ ([[{ width: 390, height: 844 }, "light"], [{ width: 390, height: 844 }, "dark"], [{ width: 1280, height: 800 }, "light"], [{ width: 1280, height: 800 }, "dark"]])) {
  const { ctx, page } = await ouvrir(vue, { geo: true, scheme, hash: "#carte" }); await geolocaliser(page); await page.waitForSelector(".carte-v3 .ring[data-spot]", { timeout: 20000 }); await page.waitForTimeout(1200);
  const mesure = (id) => page.evaluate((x) => { const e = document.querySelector(`.carte-v3 .ring[data-spot="${x}"]`), b = e?.getBoundingClientRect(), n = e?.querySelector(".nm")?.getBoundingClientRect(),
    nav = [...document.querySelectorAll("nav")].map((q) => q.getBoundingClientRect()).filter((q) => q.top > innerHeight / 2).map((q) => q.top), pied = document.querySelector(".carte-v3 .attrib")?.getBoundingClientRect().top ?? innerHeight, carte = document.querySelector(".map6").getBoundingClientRect();
    return b ? { haut: b.top, bas: Math.max(b.bottom, n?.bottom ?? 0), nom: !!n, limite: Math.min(pied, carte.bottom, ...nav), x: b.left + b.width / 2 } : null; }, id);
  // Pastilles essayées de la plus haute à la plus basse, hors des colonnes de la légende (bas gauche, 172 px depuis le bord de la carte) et des commandes
  // (bas droit, 76 px) : amenée en bas dans l'une d'elles, une pastille est masquée (zonesPrises, carte.jsx), pas coupée ; amenée près d'un voisin entré
  // dans la vue, elle rejoint son groupe. Lequel des deux arrive dépend des notes, donc de la date du passage (CI « aujourdhui » du 1er janv. 2027 :
  // kerlouan masquée à 390 px, groupée à 1 280 px) : la vue d'ensemble est alors remise et la pastille suivante essayée (trois au plus).
  const candidates = await page.$$eval(".carte-v3 .ring[data-spot]", (l) => { const c = document.querySelector(".map6").getBoundingClientRect(); return l.map((q) => { const b = q.getBoundingClientRect(); return [q.dataset.spot, b.top + 24, b.left + b.width / 2 - c.left]; }).filter((e) => e[2] > 172 + 14 + 30 && e[2] < c.width - 76 - 14 - 30).sort((a, b) => a[1] - b[1]).slice(0, 3); });
  let id = null, avant = null, libre = null, coupee = null;
  for (const [k, [cand, y0]] of candidates.entries()) {
    if (k) { await page.click('[aria-label="Vue d\'ensemble"]'); await page.waitForTimeout(1200); }
    id = cand; avant = await mesure(id); if (!avant) continue;
    libre = await page.evaluate((y) => { for (let yy = y; yy < y + 160; yy += 8) for (let xx = 30; xx < innerWidth - 30; xx += 8) { const e = document.elementFromPoint(xx, yy); if (e?.closest(".leaflet-container") && !e.closest(".ring, .mk6, .ctl6, .legend6, .top6, button, a, .pop6")) return [xx, yy]; } return null; }, Math.max(150, y0 - 60));
    const dy = libre ? avant.limite - 18 - (avant.haut + 24) : 0; // centre de la pastille amené 18 px au-dessus de la limite : son bas et son nom sont coupés
    if (libre) { await page.mouse.move(libre[0], libre[1]); await page.mouse.down(); await page.mouse.move(libre[0], libre[1] + dy, { steps: 40 }); await page.waitForTimeout(400); await page.mouse.up(); await page.waitForTimeout(900); }
    coupee = await mesure(id); if (coupee) break;
  }
  if (coupee) { await page.mouse.click(coupee.x, coupee.haut + 8); await page.waitForTimeout(900); }
  const vue2 = await mesure(id), bulle = await page.$(".pop6");
  t(`P11-R1, P11-R2, AC-UX-10 ${vue.width} px, thème ${scheme === "dark" ? "foncé" : "clair"} : pastille amenée contre la barre, nom dessous, coupée ; touchée, elle est vue en entier, nom compris, sa bulle ouverte`,
    !!coupee && coupee.bas > coupee.limite && !!vue2 && vue2.bas <= vue2.limite && !!bulle, JSON.stringify({ id, avant, coupee, vue2, libre }));
  if (CAP) await page.screenshot({ path: path.join(CAP, `r1-r2-${vue.width}-${scheme}.png`) });
  await ctx.close();
}

// P11-POS-a : position prise à l'ouverture, aucun geste. Les écrans restent lus d'avance au premier geste ou après 5 s de repos (main.jsx) : les lire plus tôt
// faisait passer le premier écran de Home au-dessus de 500 Ko (527 Ko, T-PERF-05). La copie hors ligne (service worker) les garde déjà tous : une fois
// installée, sans aucun geste, réseau coupé, la Carte et la Météo s'ouvrent (T-OFF-01, AC-P13-02). Téléphone et ordinateur, deux thèmes.
for (const [vue, scheme] of /** @type {const} */ ([[{ width: 390, height: 844 }, "light"], [{ width: 390, height: 844 }, "dark"], [{ width: 1280, height: 800 }, "light"], [{ width: 1280, height: 800 }, "dark"]])) {
  // Permission accordée d'avance (`geoOuverture`) : la position est prise à l'ouverture, sans geste, comme le dit le point (contrôle de la phase 11 :
  // `geo` simulait une demande refusée à l'ouverture, d'où « Refus du système » et aucune position).
  const { ctx, page } = await ouvrir(vue, { geoOuverture: true, scheme, sw: true }); await page.waitForSelector("h1", { timeout: 20000 });
  const auto = await page.waitForFunction(() => /automatique/.test(document.querySelector(".place6-f")?.getAttribute("aria-label") ?? ""), null, { timeout: 10000 }).then(() => true, () => false);
  const copie = await page.evaluate(async () => { const r = await Promise.race([navigator.serviceWorker.ready, new Promise((f) => setTimeout(() => f(null), 15000))]); for (let i = 0; i < 100 && !navigator.serviceWorker.controller; i++) await new Promise((f) => setTimeout(f, 100));
    const c = (await caches.keys()).find((k) => /^spumy-v3-(?!photos)/.test(k)), l = c ? (await (await caches.open(c)).keys()).map((q) => q.url) : []; return { pret: !!r, controle: !!navigator.serviceWorker.controller, carte: l.some((u) => /ecrans\/carte-/.test(u)), meteo: l.some((u) => /ecrans\/meteo-/.test(u)) }; });
  await ctx.setOffline(true); await page.waitForTimeout(200);
  const vu = {};
  for (const h of ["carte", "meteo"]) { await page.evaluate((x) => { location.hash = x; }, h); vu[h] = await page.waitForSelector(".carte-v3 .map6", { timeout: 4000 }).then(() => true, () => false); await page.evaluate(() => { location.hash = "home"; }); await page.waitForTimeout(200); }
  t(`P11-POS-a, T-OFF-01, AC-P13-02 ${vue.width} px, thème ${scheme === "dark" ? "foncé" : "clair"} : ouverture sans aucun geste : la copie hors ligne garde la Carte et la Météo ; réseau coupé, elles s'ouvrent`, auto && copie.controle && copie.carte && copie.meteo && vu.carte && vu.meteo, JSON.stringify({ auto, copie, vu }));
  if (CAP) await page.screenshot({ path: path.join(CAP, `pos-a-${vue.width}-${scheme}.png`) });
  await ctx.close();
}

await browser.close();
server.close();
console.log(`[bord-v3] ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
