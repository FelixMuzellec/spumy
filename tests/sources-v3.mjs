// Phase 12 V3 — P12-B04, PF-02 (CLAUDE.md : « À l'écran, chaque chiffre a sa source et son heure ; sans source sûre, rien n'est affiché ») :
// sur chaque écran intégré (BORD : Home, Carte et sa bulle, Météo et son panneau, fiche, comparaison ; BATEAU : Météo BATEAU, Carte BATEAU et
// sa bulle, fiche de zone), chaque sorte de chiffre affichée a, sur le même écran, sa source et son heure : météo (vent, rafales, ciel, air,
// pression) : Open-Meteo et l'heure de réception ; vagues, houle, eau : Open-Meteo Marine et son heure ; temps de route : Géoplateforme IGN et
// l'heure des itinéraires, ou « estimation » calculée sur l'appareil ; marée et coefficients : calculés sur l'appareil ; notes : l'heure du
// calcul ou de la météo qui les donne ; chiffres du journal : « d'après tes sorties ». Téléphone et ordinateur, thèmes clair et foncé.
// Services simulés (tests/simulation-v3.mjs), heure du passage fixée (tests/heure-v3.mjs).
// Usage : node scripts/build-bord-v3.mjs && node tests/sources-v3.mjs
import { noter } from "./controles.mjs";
import { chromium } from "playwright";
import { contexte, positionner, servir } from "./simulation-v3.mjs";

let pass = 0, fail = 0;
const t = (nom, ok, detail = "") => { noter(nom, ok); if (ok) pass++; else { fail++; console.log(`✗ ${nom}${detail ? ` — ${detail}` : ""}`); } };
const { s, origine } = servir(), browser = await chromium.launch(), BASE = `${origine}/bord-v3/index.html`;

const H = String.raw`\d\d:\d\d`, RECU = String.raw`(?:reçues? à ${H}|il y a \d+ min)`;
/** Sortes de chiffres : [nom, chiffre à l'écran, source et heure exigées sur le même écran]. */
const SORTES = /** @type {[string, RegExp, RegExp][]} */ ([
  ["météo (vent, rafales, ciel, air, pression)", /\d+ (?:nœuds|nds)\b|rafales \d+|raf\. \d+|\d+ % du ciel|\d+(?:,\d+)? °C|\d hPa/, new RegExp(String.raw`Open-Meteo \((?:AROME|[^)]*ECMWF)[^\n]*${RECU}|Open-Meteo \(AROME\), ${RECU}`)],
  ["vagues, houle, eau", /houle \d|vagues?[^\n]{0,20}\d+(?:,\d+)? m\b|\d+(?:,\d+)? m · \d+ s|période \d+ s|Eau : \d/i, new RegExp(String.raw`Open-Meteo Marine[^\n]*${RECU}`)],
  ["temps de route vérifié", /(?<!~|il y a )\b\d+ min(?: jusqu'au poste)?(?!,? estimation| à pied)\b/, new RegExp(String.raw`Géoplateforme IGN, reçus à ${H}`)],
  ["temps de route estimé", /~\d+ min[^\n]{0,20}estimation/, /« estimation » : calculée sur l'appareil/],
  ["marée et coefficients", /coefficient \d+|coef\. \d+|pleine mer à \d|basse mer à \d/i, /[Mm]arée[^\n]{0,40}calculée?s? sur l'appareil|calculée?s? sur l'appareil[^\n]{0,60}marée|Port de référence : [^\n]*calculé sur l'appareil/],
  ["notes sur 100", /\b\d{1,3}\/100\b/, new RegExp(String.raw`mise à jour à ${H}|Notes : météo Open-Meteo[^\n]*${RECU}|Open-Meteo \(AROME\), ${RECU}`)],
  ["chiffres du journal", /\b\d+ sorties?\b[^\n]{0,20}\d+ poissons?/, /D'après tes sorties|ton journal/i],
]);

const clic = (sel) => async (/** @type {import("playwright").Page} */ p) => { await p.evaluate((q) => /** @type {HTMLElement | null} */ (document.querySelector(q))?.click(), sel); await p.waitForTimeout(900); };
/** Écrans : [nom, adresse, options, prêt quand, geste, élément ouvert par le geste]. */
const ECRANS = /** @type {[string, string, any, string, ((p: any) => Promise<void>) | null, string | null][]} */ ([
  ["Home", "", {}, "article.rc", null, null],
  ["Carte, bulle d'un spot", "#carte", {}, ".mk6 .ring[data-spot]", clic(".mk6 .ring[data-spot]"), ".pop6"],
  ["Météo, panneau d'un spot", "#meteo", {}, ".mk6 .ring[data-spot]", clic(".mk6 .ring[data-spot]"), ".panel6"],
  ["Fiche", "#spot=goury", {}, ".card.tide", null, null],
  ["Comparaison", "#comparer=goury,armorique", {}, ".comparer-v3 table, .comparer-v3", null, null],
  ["Météo BATEAU", "#bateau-meteo", { bateau: true }, ".meteo-bateau-v3", null, null],
  ["Carte BATEAU, bulle d'une marque", "#bateau-carte", { bateau: true }, ".marque-b6", clic('.marque-b6[data-zone="b-essai01"]'), null],
  ["BATEAU, fiche de zone", "#zone=b-essai01", { bateau: true }, '.zone-bateau-v3[data-etat="recue"]', null, null],
]);

for (const [vue, scheme] of /** @type {const} */ ([[{ width: 390, height: 844 }, "light"], [{ width: 390, height: 844 }, "dark"], [{ width: 1280, height: 800 }, "light"], [{ width: 1280, height: 800 }, "dark"]])) {
  const th = scheme === "dark" ? "foncé" : "clair";
  for (const [nom, hash, o, pret, geste, ouvert] of ECRANS) {
    const x = await contexte(browser, origine, { vue, scheme, ...o }); await x.page.goto(`${BASE}${hash}`);
    if (!o.bateau) await positionner(x.page).catch(() => null); // la fiche et la comparaison n'ont pas la puce : la position y est lue à l'ouverture
    const lu = await x.page.waitForSelector(pret, { timeout: 30000 }).then(() => true, () => false); await x.page.waitForTimeout(1200);
    if (lu && geste) await geste(x.page);
    const ok0 = lu && (!ouvert || !!(await x.page.$(ouvert)));
    const texte = await x.page.evaluate(() => /** @type {HTMLElement} */ (document.querySelector("#contenu") ?? document.body).innerText + "\n" + [...document.querySelectorAll(".attrib")].map((e) => e.textContent).join("\n"));
    const vues = [], manques = [];
    for (const [sorte, chiffre, source] of SORTES) {
      const m = chiffre.exec(texte); if (!m) continue; vues.push(sorte);
      if (!source.test(texte)) manques.push(`${sorte} (« ${m[0]} ») sans sa source et son heure`);
    }
    // Chaque écran montre au moins une sorte de chiffre : un contrôle qui ne trouve rien ne prouve rien.
    t(`P12-B04, PF-02 ${nom}, ${vue.width} px, thème ${th} : chaque sorte de chiffre a sa source et son heure sur l'écran`, ok0 && vues.length > 0 && manques.length === 0 && x.tiers.length === 0 && !x.erreurs.length,
      `${ok0 ? "" : "écran ou geste non prêt ; "}vus : ${vues.join(", ") || "aucun"} ; ${manques.join(" ; ")}${x.tiers.length ? ` ; tiers : ${x.tiers.join(", ")}` : ""}${x.erreurs.join(" ")}`);
    await x.ctx.close();
  }
}

// Sabotage : les mêmes règles, appliquées à un texte sans sources, échouent pour chaque sorte (jamais un contrôle qui passe tout).
{
  const faux = "8 nœuds de NO, rafales 12\nhoule 0,5 m\n20 min jusqu'au poste\n~30 min, estimation\ncoefficient 88\n67/100 — Bon\n1 sortie, 2 poissons";
  const rates = SORTES.filter(([, chiffre, source]) => chiffre.test(faux) && !source.test(faux)).length;
  t("P12-B04 : sabotage : sans source, chacune des sept sortes de chiffre est refusée", rates === SORTES.length, `${rates}/${SORTES.length}`);
}

await browser.close(); s.close();
console.log(`[sources-v3] ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
