// Phase 11 V3 — position à l'ouverture (P11-POS ; Félix, 26 déc. 2026, 12 h 00, journal ; docs/phases/PHASE-11-PERIMETRE.md).
// Chaque cas, en thème clair et en thème foncé, au téléphone (390 × 844) et à l'ordinateur (1 280 × 800) :
//   accordée pour toujours → position prise sans rien demander ; accordée une fois ou jamais demandée (« prompt ») → question
//   de l'application d'abord, demande du système seulement sur son toucher ; refusée → feuille ouverte avec la marche à suivre ;
//   indisponible → feuille ouverte ; mode Manuelle → position reprise, aucune question. Jamais de position du téléphone stockée
//   (POS-04, T-POS-03), aucun service de localisation par l'adresse IP (T-POS-02, AC-P2-03). Heure du passage fixée (heure-v3.mjs).
// Usage : node scripts/build-bord-v3.mjs && node tests/position-v3.mjs [--captures <dossier>]
import { noter } from "./controles.mjs";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { ouverture } from "../src/app/v3/mode-position.js";
import { figer } from "./heure-v3.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2", ".webp": "image/webp", ".png": "image/png", ".json": "application/json", ".webmanifest": "application/manifest+json" };
const server = http.createServer((req, res) => {
  const p = path.join(root, decodeURIComponent(new URL(req.url, "http://x").pathname));
  if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": TYPES[path.extname(p)] || "application/octet-stream" }); fs.createReadStream(p).pipe(res);
}).listen(0);
const ORIGINE = `http://127.0.0.1:${server.address().port}`, BASE = `${ORIGINE}/bord-v3/index.html`;
const CAP = process.argv.includes("--captures") ? path.resolve(process.argv[process.argv.indexOf("--captures") + 1]) : null;
if (CAP) fs.mkdirSync(CAP, { recursive: true });

let pass = 0, fail = 0;
const t = (nom, ok, detail = "") => { noter(nom, ok); if (ok) pass++; else { fail++; console.log(`✗ ${nom}${detail ? ` — ${detail}` : ""}`); } };

// 1. Règle seule (sans navigateur) : chaque mode et chaque permission.
t("T-POS-01, AC-P14-01 : mode Automatique, permission accordée pour toujours → position prise sans question", ouverture({ mode: "automatique", permission: "granted", geolocalisation: true, manuelle: false }) === "prendre");
t("T-POS-01, AC-P14-01 : mode Automatique, permission « prompt » (une fois, ou jamais demandée) → question de l'application d'abord", ouverture({ mode: "automatique", permission: "prompt", geolocalisation: true, manuelle: false }) === "question");
t("T-POS-01 : état de permission illisible (navigateur ancien) → question, jamais une demande d'office", ouverture({ mode: "automatique", permission: "inconnue", geolocalisation: true, manuelle: false }) === "question");
t("T-POS-01, AC-P2-04 : permission refusée → feuille de position", ouverture({ mode: "automatique", permission: "denied", geolocalisation: true, manuelle: false }) === "feuille");
t("T-POS-01 : géolocalisation absente → feuille de position", ouverture({ mode: "automatique", permission: "granted", geolocalisation: false, manuelle: false }) === "feuille");
t("T-POS-01 : mode Manuelle → position reprise, aucune question, quelle que soit la permission", ["granted", "prompt", "denied", "inconnue"].every((p) => ouverture({ mode: "manuelle", permission: /** @type {any} */ (p), geolocalisation: true, manuelle: true }) === "reprendre"));
t("T-POS-01 : mode Manuelle sans position gardée → Home la demande, sans la question du mode Automatique", ouverture({ mode: "manuelle", permission: "prompt", geolocalisation: true, manuelle: false }) === "aucune");

// 2. Application construite (bord-v3/), dans Chromium.
const browser = await chromium.launch();
const LAT = 48.3904, LON = -4.4861;
/**
 * @param {{ width: number, height: number }} vue
 * @param {{ scheme: "light" | "dark", reelle?: boolean, accordee?: boolean, simule?: { etat: string, erreur?: number } | null, stock?: Record<string, string> }} o
 */
async function ouvrir(vue, o) {
  const ctx = await browser.newContext({ serviceWorkers: "block", viewport: vue, colorScheme: o.scheme, ...(o.accordee ? { permissions: ["geolocation"] } : {}), geolocation: { latitude: LAT, longitude: LON, accuracy: 25 } });
  const tiers = [], erreurs = [];
  await ctx.route("**/*", (route) => {
    const u = route.request().url();
    if (u.startsWith(ORIGINE)) return route.continue();
    if (!/open-meteo\.com|data\.geopf\.fr/.test(u)) tiers.push(u); // seuls la météo et l'IGN sont appelés ; ici, rien ne répond
    return route.abort();
  });
  await figer(ctx);
  // Compte des demandes de position faites par l'application ; permission et réponse du téléphone simulées si `simule`.
  await ctx.addInitScript(({ simule, stock, LAT, LON }) => {
    const w = /** @type {any} */ (window); w.__demandes = 0;
    if (stock) for (const [k, v] of Object.entries(stock)) localStorage.setItem(k, v);
    const g = navigator.geolocation, vrai = g.getCurrentPosition.bind(g);
    g.getCurrentPosition = (ok, ko, opt) => {
      w.__demandes++;
      if (!simule) return vrai(ok, ko, opt);
      setTimeout(() => (simule.erreur ? ko?.({ code: simule.erreur, message: "simulé" }) : ok({ coords: { latitude: LAT, longitude: LON, accuracy: 25 }, timestamp: Date.now() })), 50);
    };
    if (simule) navigator.permissions.query = async () => /** @type {any} */ ({ state: simule.etat, onchange: null, addEventListener() {}, removeEventListener() {} });
  }, { simule: o.simule ?? null, stock: o.stock ?? null, LAT, LON });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => erreurs.push(String(e)));
  await page.goto(BASE);
  await page.waitForSelector("h1");
  return { ctx, page, tiers, erreurs };
}
/** Tout ce que l'application a stocké (localStorage, sessionStorage), pour y chercher la position du téléphone. */
const stockes = (page) => page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }]));
const sansPositionTelephone = (s) => !/48[.,]39|4[.,]48/.test(s);
const demandes = (page) => page.evaluate(() => /** @type {any} */ (window).__demandes);
const capture = async (page, nom) => { if (CAP) await page.screenshot({ path: path.join(CAP, `${nom}.png`) }); };
const theme = (page) => page.evaluate(() => document.documentElement.getAttribute("data-theme"));
const etiquette = (page) => page.$eval(".place6-f", (e) => e.getAttribute("aria-label"));

const VUES = /** @type {const} */ ([["telephone", { width: 390, height: 844 }], ["ordinateur", { width: 1280, height: 800 }]]);
for (const [nomVue, vue] of VUES) for (const scheme of /** @type {const} */ (["light", "dark"])) {
  const cas = `${nomVue}, thème ${scheme === "light" ? "clair" : "foncé"}`, suffixe = `${nomVue}-${scheme === "light" ? "clair" : "fonce"}`;

  // a. Accordée pour toujours : prise sans question.
  {
    const { ctx, page, tiers, erreurs } = await ouvrir(vue, { scheme, accordee: true });
    await page.waitForFunction(() => /Position de référence : (?!aucune)/.test(document.querySelector(".place6-f")?.getAttribute("aria-label") ?? ""), null, { timeout: 8000 }).catch(() => null);
    const tx = await page.evaluate(() => document.body.innerText);
    t(`T-POS-01, AC-P14-01 : accordée pour toujours, position prise sans question (${cas})`, /automatique/.test(await etiquette(page)) && !/Partir de ta position/.test(tx) && !(await page.$('[role="dialog"]')), await etiquette(page));
    t(`T-POS-01 : accordée, une seule demande au téléphone, sans toucher (${cas})`, await demandes(page) === 1, String(await demandes(page)));
    t(`T-POS-03 : position du téléphone jamais stockée, seul le mode l'est (${cas})`, sansPositionTelephone(await stockes(page)) && await page.evaluate(() => localStorage.getItem("spumy:v3:mode-position")) === "automatique", await stockes(page));
    t(`T-POS-02, AC-P2-03 : aucune requête hors météo et IGN, aucune erreur (${cas})`, tiers.length === 0 && erreurs.length === 0, [...tiers, ...erreurs].join(" | "));
    t(`thème suivi (${cas})`, await theme(page) === (scheme === "light" ? "light" : "dark"));
    await capture(page, `position-accordee-${suffixe}`);
    await ctx.close();
  }

  // b. Jamais demandée, puis accordée une seule fois : question d'abord, demande du système sur son toucher ; à l'ouverture suivante, de nouveau la question.
  {
    const { ctx, page, tiers, erreurs } = await ouvrir(vue, { scheme });
    await page.waitForSelector(".question-pos-v3", { timeout: 8000 }).catch(() => null);
    const q = await page.$(".question-pos-v3");
    t(`T-POS-01, AC-P14-01, AC-P1-08 : jamais demandée, l'application pose sa question avant le système (${cas})`, !!q && /Partir de ta position/.test(await q.innerText()) && !!(await page.$('.question-pos-v3 button:has-text("Utiliser ta position")')) && !!(await page.$('.question-pos-v3 button:has-text("Choisir une position")')));
    t(`AC-P14-01, POS-02 : aucune demande au système avant le toucher (${cas})`, await demandes(page) === 0, String(await demandes(page)));
    t(`AC-P14-02 : pendant la question, aucun spot ni recommandation (${cas})`, !(await page.$("article.rc")));
    await capture(page, `position-question-${suffixe}`);
    await ctx.grantPermissions(["geolocation"], { origin: ORIGINE }); // la personne accepte dans la demande du système
    await page.click('.question-pos-v3 button:has-text("Utiliser ta position")', { timeout: 4000 }).catch(() => null);
    await page.waitForFunction(() => /automatique/.test(document.querySelector(".place6-f")?.getAttribute("aria-label") ?? ""), null, { timeout: 8000 }).catch(() => null);
    t(`T-POS-01 : « Utiliser ta position » fait la demande, une seule, et prend la position (${cas})`, await demandes(page) === 1 && /automatique/.test(await etiquette(page)) && !(await page.$(".question-pos-v3")), `${await demandes(page)} · ${await etiquette(page)}`);
    await ctx.clearPermissions(); // accordée une seule fois : à l'ouverture suivante, le navigateur redit « prompt »
    await page.reload(); await page.waitForSelector("h1");
    await page.waitForSelector(".question-pos-v3", { timeout: 8000 }).catch(() => null);
    t(`T-POS-01, AC-P14-01 : accordée une seule fois, la question revient à l'ouverture suivante, sans demande d'office (${cas})`, !!(await page.$(".question-pos-v3")) && await demandes(page) === 0);
    t(`T-POS-03 : après la prise, aucune position du téléphone stockée (${cas})`, sansPositionTelephone(await stockes(page)), await stockes(page));
    // « Choisir une position » ouvre la feuille ; un lieu choisi passe en mode Manuelle, respecté à l'ouverture suivante.
    await page.click('.question-pos-v3 button:has-text("Choisir une position")', { timeout: 4000 }).catch(() => null);
    t(`T-POS-01 : « Choisir une position » ouvre la feuille de position (${cas})`, !!(await page.waitForSelector('[role="dialog"]', { timeout: 4000 }).catch(() => null)));
    await page.fill('[role="dialog"] input', "48.30, -4.50", { timeout: 4000 }).catch(() => null); await page.click('[role="dialog"] button:has-text("Utiliser cette position")', { timeout: 4000 }).catch(() => null);
    await page.waitForFunction(() => /manuelle/.test(document.querySelector(".place6-f")?.getAttribute("aria-label") ?? ""), null, { timeout: 4000 }).catch(() => null);
    await page.reload(); await page.waitForSelector("h1"); await page.waitForTimeout(400);
    t(`T-POS-01 : mode Manuelle respecté à l'ouverture suivante, sans question ni demande (${cas})`, /manuelle/.test(await etiquette(page)) && !(await page.$(".question-pos-v3")) && await demandes(page) === 0 && await page.evaluate(() => localStorage.getItem("spumy:v3:mode-position")) === "manuelle", await etiquette(page));
    t(`T-POS-02 : aucune requête hors météo et IGN, aucune erreur (question, ${cas})`, tiers.length === 0 && erreurs.length === 0, [...tiers, ...erreurs].join(" | "));
    await ctx.close();
  }

  // c. Refusée : feuille ouverte, marche à suivre dans les réglages du téléphone, aucune demande d'office (refus sans insistance).
  {
    const { ctx, page, erreurs } = await ouvrir(vue, { scheme, simule: { etat: "denied", erreur: 1 } });
    const d = await page.waitForSelector('[role="dialog"]', { timeout: 8000 }).catch(() => null);
    const tx = d ? await d.innerText() : "";
    t(`T-POS-01, AC-P2-04 : refusée, la feuille s'ouvre avec la saisie manuelle (${cas})`, !!d && !!(await page.$('[role="dialog"] input')) && /Position refusée/.test(tx), tx.slice(0, 200));
    t(`T-POS-01 : refusée, la marche à suivre dans les réglages du téléphone est donnée (${cas})`, /Réglages › Confidentialité et sécurité › Service de localisation/.test(tx) && /Paramètres › Applications › Chrome › Autorisations › Position/.test(tx));
    t(`AC-P14-01 : refusée, refus sans insistance : aucune demande au système à l'ouverture (${cas})`, await demandes(page) === 0 && erreurs.length === 0, String(await demandes(page)));
    t(`POS-02 : refusée, aucune position ni région inventée (${cas})`, /aucune/.test(await etiquette(page)));
    await capture(page, `position-refusee-${suffixe}`);
    await ctx.close();
  }

  // d. Indisponible (permission accordée, pas de signal) : feuille ouverte.
  {
    const { ctx, page, erreurs } = await ouvrir(vue, { scheme, simule: { etat: "granted", erreur: 2 } });
    const d = await page.waitForSelector('[role="dialog"]', { timeout: 8000 }).catch(() => null);
    const tx = d ? await d.innerText() : "";
    t(`T-POS-01 : position indisponible, la feuille s'ouvre avec la saisie manuelle (${cas})`, !!d && /Position indisponible/.test(tx) && await demandes(page) === 1 && erreurs.length === 0, tx.slice(0, 200));
    t(`POS-02 : indisponible, aucune position inventée (${cas})`, /aucune/.test(await etiquette(page)));
    await capture(page, `position-indisponible-${suffixe}`);
    await ctx.close();
  }

  // e. Mode Manuelle gardé : position reprise, aucune question, aucune demande, même avec la permission accordée.
  {
    const { ctx, page, erreurs } = await ouvrir(vue, { scheme, accordee: true, stock: { "spumy:v3:mode-position": "manuelle", "spumy:v3:positions": JSON.stringify([{ label: "Crozon", lat: 48.2459, lon: -4.4896 }]) } });
    await page.waitForTimeout(500);
    t(`T-POS-01 : mode Manuelle, la position choisie est reprise sans question ni demande (${cas})`, /Crozon, manuelle/.test(await etiquette(page)) && !(await page.$(".question-pos-v3")) && !(await page.$('[role="dialog"]')) && await demandes(page) === 0 && erreurs.length === 0, await etiquette(page));
    await capture(page, `position-manuelle-${suffixe}`);
    await ctx.close();
  }
}

await browser.close(); server.close();
console.log(`[position-v3] ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
