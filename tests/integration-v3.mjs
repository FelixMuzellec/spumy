// Phase 12 V3 — intégration, contrôles transverses des écrans. P12-B04, PF-02 (CLAUDE.md : « À l'écran, chaque chiffre a sa source et son heure ; sans source sûre, rien n'est affiché ») :
// sur chaque écran intégré (BORD : Home, Carte et sa bulle, Météo et son panneau, fiche, comparaison ; BATEAU : Météo BATEAU, Carte BATEAU et
// sa bulle, fiche de zone), chaque sorte de chiffre affichée a, sur le même écran, sa source et son heure : météo (vent, rafales, ciel, air,
// pression) : Open-Meteo et l'heure de réception ; vagues, houle, eau : Open-Meteo Marine et son heure ; temps de route : Géoplateforme IGN et
// l'heure des itinéraires, ou « estimation » calculée sur l'appareil ; marée et coefficients : calculés sur l'appareil ; notes : l'heure du
// calcul ou de la météo qui les donne ; chiffres du journal : « d'après tes sorties ». Téléphone et ordinateur, thèmes clair et foncé.
// Puis P12-B05 (PF-03, ordre de lecture), P12-B09 (MAT-01, Matériel différé, boîte V2 intacte), P12-B11 (échec des fiches dit à l'écran).
// Services simulés (tests/simulation-v3.mjs), heure du passage fixée (tests/heure-v3.mjs).
// Usage : node scripts/build-bord-v3.mjs && node tests/integration-v3.mjs
import { noter } from "./controles.mjs";
import { chromium } from "playwright";
import { contexte, positionner, servir } from "./simulation-v3.mjs";
import { MAINTENANT } from "./heure-v3.mjs";

let pass = 0, fail = 0;
const t = (nom, ok, detail = "") => { noter(nom, ok); if (ok) pass++; else { fail++; console.log(`✗ ${nom}${detail ? ` — ${detail}` : ""}`); } };
const { s, origine } = servir(), browser = await chromium.launch(), BASE = `${origine}/bord-v3/index.html`;

// Heure des itinéraires simulés : celle du passage (revue R1 : l'heure citée doit être celle de la donnée, pas n'importe laquelle).
const HEURE_IGN = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit" }).format(MAINTENANT);
const H = String.raw`\d\d:\d\d`, RECU = String.raw`(?:reçues? à ${H}|il y a \d+ min)`;
/** Sortes de chiffres : [nom, chiffre à l'écran, source et heure exigées sur le même écran]. */
const SORTES = /** @type {[string, RegExp, RegExp][]} */ ([
  ["météo (vent, rafales, ciel, air, pression)", /\d+ (?:nœuds|nds)\b|rafales \d+|raf\. \d+|\d+ % du ciel|\d+(?:,\d+)? °C|\d hPa/, new RegExp(String.raw`Open-Meteo \((?:AROME|[^)]*ECMWF)[^\n]*${RECU}|Open-Meteo \(AROME\), ${RECU}`)],
  ["vagues, houle, eau", /houle \d|vagues?[^\n]{0,20}\d+(?:,\d+)? m\b|\d+(?:,\d+)? m · \d+ s|période \d+ s|Eau : \d/i, new RegExp(String.raw`Open-Meteo Marine[^\n]*${RECU}`)],
  ["temps de route vérifié", /(?<!~|il y a )\b\d+ min(?: jusqu'au poste)?(?!,? estimation| à pied)\b/, new RegExp(`Géoplateforme IGN, reçus à ${HEURE_IGN}`)],
  ["temps de route approximatif", /~\d+ min[^\n]{0,20}approximatif/, /« approximatif » : itinéraire/],
  ["distance à vol d'oiseau", /\d+(?:,\d+)? km à vol d'oiseau/, /vol d'oiseau : calculées sur l'appareil/],
  ["kilomètres d'itinéraire", /\b\d+(?:,\d+)? km\b(?! à vol)/, new RegExp(`Géoplateforme IGN, reçus à ${HEURE_IGN}|calculée?s? sur l'appareil`)],
  ["temps de route estimé", /~\d+ min[^\n]{0,20}estimation/, /« estimation » : calculée sur l'appareil/],
  ["marée et coefficients", /coefficient \d+|coef\. \d+|pleine mer à \d|basse mer à \d/i, /[Mm]arée[^\n]{0,40}calculée?s? sur l'appareil|calculée?s? sur l'appareil[^\n]{0,60}marée|Port de référence : [^\n]*calculé sur l'appareil/],
  ["notes sur 100", /\b\d{1,3}\/100\b/, new RegExp(String.raw`mise à jour à ${H}|Notes : météo Open-Meteo[^\n]*${RECU}|Open-Meteo \(AROME\), ${RECU}`)],
  ["chiffres du journal", /\b\d+ sorties?\b[^\n]{0,20}\d+ poissons?|\bsorties? · \d+ poissons?/, /D'après tes sorties|ton journal/i],
  ["profondeur d'une marque", /(?:roche|plateau|épave|sable|vase|gravier)[^\n]{0,24}· \d+ m\b/i, /saisis (?:dans Offshore|par toi)/],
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
    const plat = texte.replace(/\s*\n\s*/g, " · "), vues = [], manques = []; // chiffre coupé de son mot par un saut de ligne (pastille à part) : lu quand même (revue R1)
    for (const [sorte, chiffre, source] of SORTES) {
      const n = [...plat.matchAll(new RegExp(chiffre.source, `${chiffre.flags}g`))], m = n[0]; if (!m) continue; vues.push(`${sorte} (${n.length})`);
      if (!source.test(texte)) manques.push(`${sorte} (« ${m[0]} ») sans sa source et son heure`);
    }
    // Chaque écran montre au moins une sorte de chiffre : un contrôle qui ne trouve rien ne prouve rien.
    t(`P12-B04, PF-02 ${nom}, ${vue.width} px, thème ${th} : chaque sorte de chiffre a sa source et son heure sur l'écran`, ok0 && vues.length > 0 && manques.length === 0 && x.tiers.length === 0 && !x.erreurs.length,
      `${ok0 ? "" : "écran ou geste non prêt ; "}vus : ${vues.join(", ") || "aucun"} ; ${manques.join(" ; ")}${x.tiers.length ? ` ; tiers : ${x.tiers.join(", ")}` : ""}${x.erreurs.join(" ")}`);
    await x.ctx.close();
  }
}

// P12-B05, PF-03 (V3-029 : « du général au spécifique ») : dans chaque onglet à carte, BORD et BATEAU, la carte occupe le premier écran ; le spot ou
// la marque touché s'ouvre sur la carte (bulle ou panneau) ; la justification vient sous la carte et nomme ce spot ; le détail sourcé vient après
// elle. Home : la phrase du jour, puis les cartes des spots, puis la ligne des sources. Téléphone et ordinateur, thèmes clair et foncé.
const ORDRE = /** @type {[string, string, any, string, ((p: any) => Promise<void>) | null, string | null, string, string][]} */ ([
  // [onglet, adresse, options, prêt, geste, ouvert sur la carte, justification (titre), détail sourcé après elle]
  ["Carte", "#carte", {}, ".mk6 .ring[data-spot]", clic(".mk6 .ring[data-spot]"), ".pop6", "#h-terrain", ".terrain6 .lvl, .terrain6 .srcs6, .terrain6 .src6"],
  ["Météo", "#meteo", {}, ".mk6 .ring[data-spot]", clic(".mk6 .ring[data-spot]"), ".panel6", "#h-meteo", "section[aria-labelledby='h-meteo'] .src6, section[aria-labelledby='h-meteo'] ~ * .src6"],
  ["Météo BATEAU", "#bateau-meteo", { bateau: true }, ".meteo-bateau-v3", null, null, "#h-mer-ici", ".meteo-bateau-v3 .src6"],
  ["Carte BATEAU", "#bateau-carte", { bateau: true }, ".marque-b6", clic('.marque-b6[data-zone="b-essai01"]'), null, "#h-marques", ".carte-bateau-v3 .liste-b6 .src6"],
]);
for (const [vue, scheme] of /** @type {const} */ ([[{ width: 390, height: 844 }, "light"], [{ width: 390, height: 844 }, "dark"], [{ width: 1280, height: 800 }, "light"], [{ width: 1280, height: 800 }, "dark"]])) {
  const th = scheme === "dark" ? "foncé" : "clair";
  for (const [nom, hash, o, pret, geste, ouvert, just, detail] of ORDRE) {
    const x = await contexte(browser, origine, { vue, scheme, ...o }); await x.page.goto(`${BASE}${hash}`);
    if (!o.bateau) await positionner(x.page).catch(() => null);
    const lu = await x.page.waitForSelector(pret, { timeout: 30000 }).then(() => true, () => false); await x.page.waitForTimeout(1200);
    if (lu && geste) await geste(x.page);
    const m = await x.page.evaluate(([ouv, j, d]) => {
      const carte = document.querySelector(".map6")?.getBoundingClientRect(), nav = [...document.querySelectorAll("nav")].map((q) => q.getBoundingClientRect()).filter((q) => q.top > innerHeight / 2).map((q) => q.top);
      const bas = Math.min(innerHeight, ...nav), o2 = ouv ? document.querySelector(ouv)?.getBoundingClientRect() : null, h = document.querySelector(j), hb = h?.getBoundingClientRect();
      const det = [...document.querySelectorAll(d)].map((e) => e.getBoundingClientRect()).filter((b) => b.height > 0), sy = scrollY;
      const nomOuvert = ouv ? (document.querySelector(`${ouv} .pop6-t, ${ouv} .panel6-h b`)?.textContent ?? "").trim() : "";
      return { carte: carte && { haut: Math.round(carte.top + sy), bas: Math.round(carte.bottom + sy) }, premier: Math.round(bas + sy), ouvert: !ouv || (!!o2 && !!carte && o2.top >= carte.top - 1 && o2.bottom <= carte.bottom + 1),
        just: hb ? Math.round(hb.top + sy) : null, nomDansJust: !nomOuvert || (h?.closest("section")?.textContent ?? "").includes(nomOuvert), detail: det.length ? Math.round(Math.max(...det.map((b) => b.top)) + sy) : null, nomOuvert };
    }, [ouvert, just, detail]);
    const ok = lu && !!m.carte && m.carte.haut <= 160 && m.carte.bas >= m.premier * 0.6 && m.ouvert && m.just !== null && m.just >= m.carte.bas - 2 && m.nomDansJust && m.detail !== null && m.detail > m.just;
    t(`P12-B05, PF-03 ${nom}, ${vue.width} px, thème ${th} : carte au premier écran, spot ouvert sur la carte, justification sous la carte, détail sourcé après`, ok && !x.erreurs.length, JSON.stringify(m) + x.erreurs.join(" "));
    await x.ctx.close();
  }
  // Home : général (phrase du jour), puis les spots, puis leurs sources.
  const x = await contexte(browser, origine, { vue, scheme }); await x.page.goto(BASE); await positionner(x.page); await x.page.waitForSelector("article.rc", { timeout: 30000 }); await x.page.waitForTimeout(800);
  const hm = await x.page.evaluate(() => { const y = (q) => { const e = document.querySelector(q); return e ? e.getBoundingClientRect().top + scrollY : null; }; return { phrase: y("h1"), carte: y("article.rc"), sources: y(".src-trajets-v3") }; });
  t(`P12-B05, PF-03 Home, ${vue.width} px, thème ${th} : la phrase du jour, puis les spots, puis leurs sources`, hm.phrase !== null && hm.carte !== null && hm.sources !== null && hm.phrase < hm.carte && hm.carte < hm.sources, JSON.stringify(hm));
  await x.ctx.close();
}

// P12-B09, MAT-01 : l'onglet Matériel reste différé (phase 12) : aucun onglet, aucun lien, aucune rubrique vide qui y mène ; la boîte de leurres de la V2
// (`bar:boite`, même appareil, même site) est retrouvée intacte après le passage sur chaque écran V3, BORD et BATEAU, pour l'onglet Matériel à venir.
for (const [vue, scheme] of /** @type {const} */ ([[{ width: 390, height: 844 }, "light"], [{ width: 1280, height: 800 }, "dark"]])) {
  const BOITE = JSON.stringify({ "leurre-essai-1": { n: 2, couleur: "naturel" }, "leurre-essai-2": { n: 1 } });
  const x = await contexte(browser, origine, { vue, scheme, bateau: true });
  await x.ctx.addInitScript((b) => { if (!localStorage.getItem("bar:boite")) { localStorage.setItem("bar:boite", b); localStorage.setItem("bar:boite-complete", "1"); } }, BOITE);
  await x.page.goto(BASE); await positionner(x.page); await x.page.waitForSelector("article.rc", { timeout: 30000 });
  const vus = [], materiel = [];
  for (const h of ["#home", "#carte", "#meteo", "#profil", "#journal", "#grammage", "#spot=goury", "#bateau", "#bateau-meteo", "#bateau-carte", "#zone=b-essai01"]) {
    await x.page.evaluate((q) => { location.hash = q; }, h); await x.page.waitForTimeout(1500);
    const m = await x.page.evaluate(() => [...document.querySelectorAll("nav a, nav button, a[href], h2, h3, [role=tab]")].filter((e) => /mat[ée]riel/i.test(e.textContent ?? "") && e.getBoundingClientRect().height > 0).map((e) => `${e.tagName} « ${(e.textContent ?? "").trim().slice(0, 40)} »`));
    if (m.length) materiel.push(`${h} : ${m.join(", ")}`); vus.push(h);
  }
  const apres = await x.page.evaluate(() => [localStorage.getItem("bar:boite"), localStorage.getItem("bar:boite-complete")]);
  t(`P12-B09, MAT-01 ${vue.width} px, thème ${scheme === "dark" ? "foncé" : "clair"} : aucun onglet ni lien Matériel vide sur les ${vus.length} écrans ; la boîte V2 retrouvée intacte après eux`, materiel.length === 0 && apres[0] === BOITE && apres[1] === "1" && !x.erreurs.length,
    `${materiel.join(" ; ")} ; boîte ${apres[0] === BOITE ? "intacte" : `changée : ${apres[0]}`}${x.erreurs.join(" ")}`);
  await x.ctx.close();
}

// P12-B11 (risque résiduel de la phase 11) : fiches des spots ou calcul des notes non reçus (réseau coupé au mauvais moment) : l'échec est dit
// à l'écran, pas seulement aux aides techniques (il ne l'était qu'à elles, derrière « Calcul des spots… » laissé sans fin), avec sa cause et
// « Recharger ». Home et Carte, téléphone et ordinateur, clair et foncé.
for (const [vue, scheme] of /** @type {const} */ ([[{ width: 390, height: 844 }, "light"], [{ width: 390, height: 844 }, "dark"], [{ width: 1280, height: 800 }, "light"], [{ width: 1280, height: 800 }, "dark"]])) {
  for (const hash of ["", "#carte"]) {
    const x = await contexte(browser, origine, { vue, scheme }); await x.ctx.route("**/bord-v3/fiches-moteur.json", (r) => r.abort("failed"));
    await x.page.goto(`${BASE}${hash}`); await positionner(x.page).catch(() => null);
    const a = await x.page.waitForSelector(".echec-fiches-v3", { timeout: 20000 }).then(() => x.page.evaluate(() => { const e = document.querySelector(".echec-fiches-v3"), b = e.getBoundingClientRect(), c = getComputedStyle(e);
      const bt = e.querySelector("button"), bb = bt?.getBoundingClientRect(), dessus = bb ? document.elementFromPoint(bb.left + bb.width / 2, bb.top + bb.height / 2) : null;
      return { role: e.getAttribute("role"), vu: b.height > 0 && b.top < innerHeight && c.visibility !== "hidden" && !e.closest(".vh"), texte: e.textContent, bouton: !!bt && (dessus === bt || bt.contains(dessus)), notes: document.querySelectorAll("article.rc, .mk6 .ring[data-spot]").length, titre: document.querySelector(".heroc6 h1")?.textContent ?? null }; }), () => null);
    t(`P12-B11 ${hash || "Home"}, ${vue.width} px, thème ${scheme === "dark" ? "foncé" : "clair"} : fiches non reçues : l'échec est dit à l'écran avec ses causes possibles, « Recharger » touchable, aucune note inventée`,
      !!a && a.role === "alert" && a.vu && /non lus/.test(a.texte) && /réseau/.test(a.texte) && /recharge la page/.test(a.texte) && a.bouton && a.notes === 0 && (hash !== "" || a.titre === "Spots non calculés : recharge la page"), JSON.stringify(a)); // Home ne dit plus « Calcul des spots… » sans fin
    await x.ctx.close();
  }
}

// Sabotage : les mêmes règles, appliquées à un texte sans sources, échouent pour chaque sorte (jamais un contrôle qui passe tout).
{
  const faux = "8 nœuds de NO, rafales 12\nhoule 0,5 m\n20 min jusqu'au poste\n~30 min, estimation\ncoefficient 88\n67/100 — Bon\n1 sortie, 2 poissons\nRoche, plateau · 18 m\n~22 min, approximatif\n34,2 km à vol d'oiseau\nSoit 15,0 km\nGéoplateforme IGN, reçus à 03:07";
  const rates = SORTES.filter(([, chiffre, source]) => chiffre.test(faux) && !source.test(faux)).length;
  t("P12-B04 : sabotage : sans source (ou avec une heure d'itinéraire qui n'est pas celle de la donnée), chacune des sortes de chiffre est refusée", rates === SORTES.length, `${rates}/${SORTES.length}`);
}

await browser.close(); s.close();
console.log(`[integration-v3] ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
