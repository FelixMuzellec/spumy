// Phase 12, P12-X03 (T-VIS-01, T-VIS-02) : captures réelles de chaque écran de la V3, BORD et BATEAU, au téléphone (390 × 844) et à l'ordinateur
// (1 280 × 800), en clair et en foncé, et celles du prototype validé (mêmes écrans, 390 px, deux thèmes), pour la comparaison écran par écran
// (data/specifications-v3/ecarts-ecrans-phase-12.json ; CLAUDE.md, « Qualité de chaque phase », point 3). Même environnement que les suites
// d'écran (tests/simulation-v3.mjs) : services simulés, heure du passage fixée, position à Brest, marques BATEAU d'essai ; aucun tiers appelé.
// Écrit docs/rapports/v3/captures-phase-12/<v3|proto>-<écran>-<largeur>-<clair|fonce>.jpg (JPEG, qualité 82 : le dépôt reste léger).
// Fond de carte : tuile d'essai unie (tests/ref/tuile-test.png), aucune côte dessinée : c'est l'environnement simulé, pas l'application.
// Heures des champs natifs au format de la langue du navigateur de capture (anglais ici) : écart connu, consigné au périmètre (P12-D05).
// Usage : node scripts/build-bord-v3.mjs && node scripts/build-prototype-v3.mjs && node scripts/captures-phase-12.mjs
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
import { contexte, positionner, root, servir } from "../tests/simulation-v3.mjs";

export const OUT = "docs/rapports/v3/captures-phase-12";
/** Écrans BORD (après la position) et BATEAU (adresse, élément prêt, bateau enregistré) capturés ; la fiche BORD est celle du n° 1. */
export const ECRANS_BORD = ["home", "carte", "meteo", "journal", "profil", "grammage", "ajouter", "fiche"];
export const ECRANS_BATEAU = /** @type {[string, string, string, boolean][]} */ ([["bateau", "#bateau", ".home-bateau-v3", false], ["bateau-avec-bateau", "#bateau", ".home-bateau-v3", true],
  ["bateau-meteo", "#bateau-meteo", ".meteo-bateau-v3", false], ["bateau-carte", "#bateau-carte", ".marque-b6", false], ["bateau-zone", "#zone=b-essai01", '.zone-bateau-v3[data-etat="recue"]', false]]);
export const ECRANS_PROTO = ["home", "carte", "meteo", "journal", "profil"];
export const VUES = /** @type {const} */ ([[390, 844], [1280, 800]]), THEMES = /** @type {const} */ ([["light", "clair"], ["dark", "fonce"]]);
const BAT_PROFIL = { categorie: "C", armement: "cotier", port: { lat: 48.38, lon: -4.49 }, vitesseNoeuds: 15, tempsMaxMin: 30 };

if (process.argv[1] && path.resolve(process.argv[1]) === path.join(root, "scripts/captures-phase-12.mjs")) {
  const dossier = path.join(root, OUT); fs.rmSync(dossier, { recursive: true, force: true }); fs.mkdirSync(dossier, { recursive: true });
  const { s, origine } = servir(), browser = await chromium.launch(), faites = [], ko = [];
  const cap = async (page, nom) => { await page.screenshot({ path: path.join(dossier, nom), type: "jpeg", quality: 82 }); faites.push(nom); };
  for (const [w, h] of VUES) for (const [scheme, nomT] of THEMES) {
    { // BORD : position prise, puis chaque écran ; la fiche du n° 1.
      const x = await contexte(browser, origine, { vue: { width: w, height: h }, scheme });
      await x.page.goto(`${origine}/bord-v3/index.html`); await positionner(x.page); await x.page.waitForSelector("article.rc", { timeout: 20000 }); await x.page.waitForTimeout(600);
      const fiche = await x.page.$eval("article.rc .rc-name a", (a) => a.getAttribute("href")?.replace(/^.*#/, "") ?? "");
      for (const e of ECRANS_BORD) {
        await x.page.evaluate((hh) => { location.hash = hh; }, e === "fiche" ? fiche : e); await x.page.waitForFunction(() => !document.querySelector('main > [aria-busy="true"]'), null, { timeout: 20000 }).catch(() => ko.push(`${e} ${w} ${nomT}`));
        await x.page.waitForTimeout(/carte|meteo/.test(e) ? 1200 : 500); await x.page.evaluate(() => scrollTo(0, 0)); await cap(x.page, `v3-${e}-${w}-${nomT}.jpg`);
      }
      if (x.erreurs.length || x.tiers.length) ko.push(`BORD ${w} ${nomT} : ${[...x.erreurs, ...x.tiers].join(" | ")}`);
      await x.ctx.close();
    }
    for (const [nom, hash, pret, profil] of ECRANS_BATEAU) { // BATEAU : chaque vue ouverte à son adresse, marques d'essai posées.
      const x = await contexte(browser, origine, { vue: { width: w, height: h }, scheme, bateau: true });
      if (profil) await x.ctx.addInitScript((b) => { if (!localStorage.getItem("spumy:v3:bateau:profil")) localStorage.setItem("spumy:v3:bateau:profil", JSON.stringify(b)); }, BAT_PROFIL);
      await x.page.goto(`${origine}/bord-v3/index.html${hash}`);
      if (await x.page.waitForSelector(pret, { timeout: 20000 }).then(() => true, () => false)) { await x.page.waitForTimeout(900); await cap(x.page, `v3-${nom}-${w}-${nomT}.jpg`); } else ko.push(`${nom} ${w} ${nomT} : vue non prête`);
      if (x.erreurs.length || x.tiers.length) ko.push(`${nom} ${w} ${nomT} : ${[...x.erreurs, ...x.tiers].join(" | ")}`);
      await x.ctx.close();
    }
    if (w === 390) { // Prototype validé, mêmes écrans.
      const x = await contexte(browser, origine, { vue: { width: w, height: h }, scheme });
      await x.page.goto(`${origine}/prototype-v3/index.html`); await x.page.waitForTimeout(1500);
      // Le prototype a son propre thème (nuit par défaut, V3-025), sans lien avec celui du système : posé sur la page à chaque écran.
      for (const e of ECRANS_PROTO) { await x.page.evaluate((hh) => { location.hash = hh; }, e); await x.page.waitForTimeout(1000); await x.page.evaluate((th) => document.documentElement.setAttribute("data-theme", th), scheme); await x.page.waitForTimeout(200); await cap(x.page, `proto-${e}-${w}-${nomT}.jpg`); }
      await x.ctx.close();
    }
  }
  await browser.close(); s.close();
  console.log(`[captures-phase-12] ${faites.length} captures dans ${OUT}${ko.length ? ` ; ✗ ${ko.join(" ; ")}` : ""}`);
  process.exit(ko.length ? 1 : 0);
}
