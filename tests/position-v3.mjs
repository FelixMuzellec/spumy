// Phase 11 V3 — position à l'ouverture (P11-POS ; Félix, 26 déc. 2026, 12 h 00 et 27 déc. 2026, 1 h 09 ; 29 déc. 2026 : version publiée gardée ; journal).
// Version publiée (#38) fusionnée dans la phase 11, avec les ajouts compatibles de la phase 11. Chaque cas, en thème clair et en thème foncé, au
// téléphone (390 × 844) et à l'ordinateur (1 280 × 800) : accordée pour toujours → position prise sans rien demander ; jamais demandée → demande du
// système à l'ouverture, une seule fois sur l'appareil ; mode Automatique choisi → demandée à chaque ouverture ; refusée → rien n'est ouvert ni
// redemandé (AC-P14-01), la feuille ouverte à la main donne la marche à suivre dans les réglages ; indisponible → rien d'ouvert, la feuille le dit ;
// mode Manuelle → la dernière position choisie à la main est reprise, rien n'est demandé. Jamais de position du téléphone stockée (POS-04, T-POS-03),
// aucune localisation par l'adresse IP (T-POS-02, AC-P2-03). Heure du passage fixée (heure-v3.mjs).
// Usage : node scripts/build-bord-v3.mjs && node tests/position-v3.mjs [--captures <dossier>]
import { noter } from "./controles.mjs";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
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

// 2. Application construite (bord-v3/), dans Chromium.
const browser = await chromium.launch();
const LAT = 48.3904, LON = -4.4861;
/**
 * @param {{ width: number, height: number }} vue
 * @param {{ scheme: "light" | "dark", reelle?: boolean, accordee?: boolean, simule?: { etat: string, erreur?: number, delai?: number } | null, stock?: Record<string, string> }} o
 */
async function ouvrir(vue, o) {
  const ctx = await browser.newContext({ serviceWorkers: "block", viewport: vue, colorScheme: o.scheme, ...(o.accordee ? { permissions: ["geolocation"] } : {}), geolocation: { latitude: LAT, longitude: LON, accuracy: 25 } });
  const tiers = [], erreurs = [], ign = [];
  await ctx.route("**/*", (route) => {
    const u = route.request().url();
    if (u.startsWith(ORIGINE)) return route.continue();
    if (/data\.geopf\.fr/.test(u) && !/\/wmts/.test(u)) ign.push(u);
    // Seuls la météo et l'IGN sont appelés, et les tuiles d'OpenStreetMap, fond de secours quand aucune tuile du Plan IGN n'arrive (PF-24, P12-B12 :
    // ici, rien ne répond, le secours est donc attendu) ; tout autre service est un tiers.
    if (!/open-meteo\.com|data\.geopf\.fr/.test(u) && !/^https:\/\/tile\.openstreetmap\.org\/\d+\/\d+\/\d+\.png$/.test(u)) tiers.push(u);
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
      setTimeout(() => (simule.erreur ? ko?.({ code: simule.erreur, message: "simulé" }) : ok({ coords: { latitude: LAT, longitude: LON, accuracy: 25 }, timestamp: Date.now() })), simule.delai ?? 50);
    };
    if (simule) navigator.permissions.query = async () => /** @type {any} */ ({ state: simule.etat, onchange: null, addEventListener() {}, removeEventListener() {} });
  }, { simule: o.simule ?? null, stock: o.stock ?? null, LAT, LON });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => erreurs.push(String(e)));
  await page.goto(`${BASE}${o.ancre ?? ""}`);
  await page.waitForSelector("h1");
  return { ctx, page, tiers, erreurs, ign };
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
    t(`T-POS-03 : position du téléphone jamais stockée, seul le mode l'est (${cas})`, sansPositionTelephone(await stockes(page)) && [null, "auto"].includes(await page.evaluate(() => localStorage.getItem("spumy:v3:mode-position"))), await stockes(page));
    t(`T-POS-02, AC-P2-03 : aucune requête hors météo et IGN, aucune erreur (${cas})`, tiers.length === 0 && erreurs.length === 0, [...tiers, ...erreurs].join(" | "));
    t(`thème suivi (${cas})`, await theme(page) === (scheme === "light" ? "light" : "dark"));
    await capture(page, `position-accordee-${suffixe}`);
    await ctx.close();
  }

  // a bis. Mode BATEAU (P12-D04 ; Félix, 26 déc. 2026, 12 h 00, 29 déc. 2026, 3 h 18 et 11 h 03) : la même règle à l'ouverture qu'au BORD ;
  // le BATEAU garde ses règles d'accès, sans filtre routier de 60 min ni appel IGN (P12-D06).
  {
    const { ctx, page, erreurs, ign } = await ouvrir(vue, { scheme, accordee: true, ancre: "#bateau" });
    await page.waitForSelector(".home-bateau-v3"); await page.waitForTimeout(800);
    t(`P12-D04, T-POS-01 : ouverture au mode BATEAU, accordée : une seule demande, sans question (${cas})`, await demandes(page) === 1 && !(await page.$(".question-pos-v3")), String(await demandes(page)));
    t(`P12-D04, T-RTE-03 : mode BATEAU, position connue : aucun appel IGN, aucun seuil de 60 min, aucune erreur (${cas})`, ign.length === 0 && !/60 min/.test(await page.evaluate(() => document.querySelector("main")?.innerText ?? "")) && erreurs.length === 0, [...ign, ...erreurs].join(" | "));
    await ctx.close();
    const m = await ouvrir(vue, { scheme, accordee: true, ancre: "#bateau", stock: { "spumy:v3:mode-position": "manuel", "spumy:v3:positions": JSON.stringify([{ label: "Crozon", lat: 48.2459, lon: -4.4896 }]) } });
    await m.page.waitForSelector(".home-bateau-v3"); await m.page.waitForTimeout(500);
    t(`P12-D04, T-POS-01 : mode BATEAU, mode Manuelle respecté : rien n'est demandé au téléphone (${cas})`, await demandes(m.page) === 0, String(await demandes(m.page)));
    await m.ctx.close();
  }

  // b. Jamais demandée : demande du système à l'ouverture, sans toucher ni question de l'application ; une seule fois sur l'appareil.
  {
    const { ctx, page, tiers, erreurs } = await ouvrir(vue, { scheme, simule: { etat: "prompt" } });
    await page.waitForFunction(() => /automatique/.test(document.querySelector(".place6-f")?.getAttribute("aria-label") ?? ""), null, { timeout: 8000 }).catch(() => null);
    t(`T-POS-01, AC-P14-01 : jamais demandée, le système est interrogé à l'ouverture, sans toucher, et la position est prise (${cas})`, await demandes(page) === 1 && /automatique/.test(await etiquette(page)) && !(await page.$(".question-pos-v3")), `${await demandes(page)} · ${await etiquette(page)}`);
    await capture(page, `position-premiere-${suffixe}`);
    await page.reload(); await page.waitForSelector("h1"); await page.waitForTimeout(500);
    // Accordée « une seule fois » (l'état reste « prompt ») : mode Automatique, redemandée à chaque ouverture (Félix, 29 déc. 2026, 11 h 03, CT-114).
    await page.waitForFunction(() => /automatique/.test(document.querySelector(".place6-f")?.getAttribute("aria-label") ?? ""), null, { timeout: 8000 }).catch(() => null);
    t(`T-POS-01, CT-114 : accordée une seule fois : à l'ouverture suivante, mode Automatique, la position est redemandée et prise, sans toucher (${cas})`, await demandes(page) === 1 && /automatique/.test(await etiquette(page)) && await page.evaluate(() => localStorage.getItem("spumy:v3:mode-position")) === "auto" && !(await page.$('[role="dialog"]')), `${await demandes(page)} · ${await etiquette(page)}`);
    t(`T-POS-03 : aucune position du téléphone stockée (${cas})`, sansPositionTelephone(await stockes(page)), await stockes(page));
    // « Me géolocaliser » touché : mode Automatique, relu à chaque ouverture.
    await page.click(".place6-f"); await page.click("text=Me géolocaliser", { timeout: 4000 }).catch(() => null);
    await page.waitForFunction(() => /automatique/.test(document.querySelector(".place6-f")?.getAttribute("aria-label") ?? ""), null, { timeout: 8000 }).catch(() => null);
    await page.reload(); await page.waitForSelector("h1");
    await page.waitForFunction(() => /automatique/.test(document.querySelector(".place6-f")?.getAttribute("aria-label") ?? ""), null, { timeout: 8000 }).catch(() => null);
    t(`T-POS-01 : mode Automatique choisi, la position est redemandée à chaque ouverture (${cas})`, await demandes(page) === 1 && await page.evaluate(() => localStorage.getItem("spumy:v3:mode-position")) === "auto" && /automatique/.test(await etiquette(page)), `${await demandes(page)} · ${await etiquette(page)}`);
    // Un lieu choisi à la main passe en mode Manuelle, respecté à l'ouverture suivante.
    await page.click(".place6-f"); await page.waitForSelector('[role="dialog"]');
    await page.fill('[role="dialog"] input', "48.30, -4.50", { timeout: 4000 }).catch(() => null); await page.click('[role="dialog"] button:has-text("Utiliser cette position")', { timeout: 4000 }).catch(() => null);
    await page.waitForFunction(() => /manuelle/.test(document.querySelector(".place6-f")?.getAttribute("aria-label") ?? ""), null, { timeout: 4000 }).catch(() => null);
    await page.reload(); await page.waitForSelector("h1"); await page.waitForTimeout(400);
    t(`T-POS-01 : mode Manuelle respecté à l'ouverture suivante, position reprise sans demande (${cas})`, /48,300 ; -4,500, manuelle|manuelle/.test(await etiquette(page)) && await demandes(page) === 0 && await page.evaluate(() => localStorage.getItem("spumy:v3:mode-position")) === "manuel", await etiquette(page));
    t(`T-POS-02 : aucune requête hors météo et IGN, aucune erreur (${cas})`, tiers.length === 0 && erreurs.length === 0, [...tiers, ...erreurs].join(" | "));
    await ctx.close();
  }
  // b bis. Relecture de CT-114 : un lieu choisi à la main pendant que la fenêtre du système est ouverte reste en mode Manuelle quand la permission
  // est accordée ensuite (décision du 27 déc. 2026 : « Manuelle » ne lit jamais le téléphone d'office).
  {
    const { ctx, page, erreurs } = await ouvrir(vue, { scheme, simule: { etat: "prompt", delai: 4000 } });
    await page.click(".place6-f"); await page.waitForSelector('[role="dialog"]');
    await page.fill('[role="dialog"] input', "48.30, -4.50", { timeout: 4000 }).catch(() => null); await page.click('[role="dialog"] button:has-text("Utiliser cette position")', { timeout: 4000 }).catch(() => null);
    await page.waitForFunction(() => /** @type {any} */ (window).__demandes >= 1, null, { timeout: 4000 }).catch(() => null); await page.waitForTimeout(4500);
    const avant = await page.evaluate(() => localStorage.getItem("spumy:v3:mode-position")), lu = await etiquette(page);
    await page.reload(); await page.waitForSelector("h1"); await page.waitForTimeout(600);
    t(`T-POS-01, CT-114 (relecture) : lieu choisi à la main pendant la demande du système, puis accordée : mode Manuelle gardé, rien redemandé à l'ouverture suivante (${cas})`, avant === "manuel" && /manuelle/.test(lu) && /manuelle/.test(await etiquette(page)) && await demandes(page) === 0 && erreurs.length === 0, `${avant} · ${lu} · ${await etiquette(page)} · ${await demandes(page)} · ${erreurs.join(" | ")}`);
    await ctx.close();
  }

  // c. Refusée : rien n'est ouvert ni redemandé (aucune insistance) ; la feuille, ouverte à la main, donne la marche à suivre dans les réglages.
  {
    const { ctx, page, erreurs } = await ouvrir(vue, { scheme, simule: { etat: "denied", erreur: 1 } });
    await page.waitForTimeout(800);
    t(`AC-P14-01 : refusée, rien n'est ouvert ni demandé à l'ouverture (${cas})`, await demandes(page) === 0 && !(await page.$('[role="dialog"]')) && erreurs.length === 0, String(await demandes(page)));
    t(`POS-02 : refusée, aucune position ni région inventée (${cas})`, /aucune/.test(await etiquette(page)));
    await page.click(".place6-f"); const d = await page.waitForSelector('[role="dialog"]', { timeout: 4000 }).catch(() => null); await page.click('[role="dialog"] summary:has-text("Comment la rétablir")', { timeout: 4000 }).catch(() => null); const tx = d ? await d.innerText() : "";
    t(`T-POS-01, AC-P2-04 : refusée, la feuille ouverte à la main a la saisie manuelle et la marche à suivre dans les réglages du téléphone, repliée sous « Comment la rétablir » (${cas})`, !!d && !!(await page.$('[role="dialog"] input')) && /Position refusée/.test(tx) && /Réglages › Confidentialité et sécurité › Service de localisation/.test(tx) && /Paramètres › Applications › Chrome › Autorisations › Position/.test(tx), tx.slice(0, 300));
    await capture(page, `position-refusee-${suffixe}`);
    await ctx.close();
  }

  // b bis. Jamais demandée, refusée à la demande de l'ouverture (l'état peut rester « prompt ») : rien n'est redemandé d'office ensuite (AC-P14-01, CT-114).
  {
    const { ctx, page, erreurs } = await ouvrir(vue, { scheme, simule: { etat: "prompt", erreur: 1 } });
    await page.waitForTimeout(800); const n1 = await demandes(page);
    await page.reload(); await page.waitForSelector("h1"); await page.waitForTimeout(800);
    t(`AC-P14-01, CT-114 : refusée à la demande de l'ouverture : à l'ouverture suivante, rien n'est redemandé, mode jamais Automatique (${cas})`, n1 === 1 && await demandes(page) === 0 && await page.evaluate(() => localStorage.getItem("spumy:v3:mode-position")) === null && /aucune/.test(await etiquette(page)) && erreurs.length === 0, `${n1} · ${await demandes(page)} · ${await etiquette(page)}`);
    await ctx.close();
  }

  // d. Indisponible (permission accordée, pas de signal) : rien d'ouvert d'office ; la feuille le dit.
  {
    const { ctx, page, erreurs } = await ouvrir(vue, { scheme, simule: { etat: "granted", erreur: 2 } });
    await page.waitForTimeout(800);
    t(`T-POS-01 : position indisponible, aucune position inventée, rien d'ouvert d'office (${cas})`, /aucune/.test(await etiquette(page)) && !(await page.$('[role="dialog"]')) && await demandes(page) >= 1 && erreurs.length === 0, `${await demandes(page)} · ${await etiquette(page)}`);
    await page.click(".place6-f"); const d = await page.waitForSelector('[role="dialog"]', { timeout: 4000 }).catch(() => null); const tx = d ? await d.innerText() : "";
    t(`T-POS-01 : position indisponible, la feuille le dit avec la saisie manuelle (${cas})`, !!d && /Position indisponible/.test(tx), tx.slice(0, 200));
    await capture(page, `position-indisponible-${suffixe}`);
    await ctx.close();
  }

  // e. Mode Manuelle gardé : position reprise, aucune demande, même avec la permission accordée.
  {
    const { ctx, page, erreurs } = await ouvrir(vue, { scheme, accordee: true, stock: { "spumy:v3:mode-position": "manuel", "spumy:v3:positions": JSON.stringify([{ label: "Crozon", lat: 48.2459, lon: -4.4896 }]) } });
    await page.waitForTimeout(500);
    t(`T-POS-01 : mode Manuelle, la position choisie est reprise sans demande (${cas})`, /Crozon, manuelle/.test(await etiquette(page)) && !(await page.$('[role="dialog"]')) && await demandes(page) === 0 && erreurs.length === 0, await etiquette(page));
    await capture(page, `position-manuelle-${suffixe}`);
    await ctx.close();
  }
}

await browser.close(); server.close();
console.log(`[position-v3] ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
