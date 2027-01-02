// Phase 9 V3 — spécifications finales (docs/specifications-v3/) : contrôle automatique de la cohérence.
//   1. Matrice de traçabilité (data/specifications-v3/tracabilite.json) : chaque exigence du registre y est, chaque
//      référence pointe vers un document, une section, un critère d'acceptation ou un test qui existe.
//   2. Composants : mêmes identifiants dans la spécification (05) et la matrice ; chaque référence au prototype désigne une
//      fonction qui existe ; chaque test cité existe (prototype ou catalogue du document 07).
//   3. Points d'approbation : AP-01 à AP-13 (02) et AE-01 à AE-06 (03) présents ; aucun n'est marqué approuvé sans Félix.
//   4. Étude de la note ajustée : à jour, même posterior que la phase 6, seuil d'activation et bornes tenus.
// Usage : node tests/specifications-v3.mjs
import { noter } from "./controles.mjs";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { calculer, logVraisemblance, posterieur, actif, appliquer, SEUIL } from "../scripts/specifications-v3/ajustement-note.mjs";
import { thetaPosterieur } from "../scripts/etude-moteur-bord/zinb.mjs";
import { calculer as calculerRafales, force, nouvelle, ancienne } from "../scripts/specifications-v3/effet-rafales.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const lire = (f) => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
const t = (name, ok, detail = "") => { noter(name, ok); if (ok) pass++; else { fail++; console.log(`✗ ${name}${detail ? ` — ${detail}` : ""}`); } };

const M = JSON.parse(lire("data/specifications-v3/tracabilite.json"));
const docs = Object.fromEntries(Object.entries(M.documents).map(([k, f]) => [k, fs.existsSync(path.join(root, f)) ? lire(f) : null]));

// ——— 1. Documents et matrice des exigences ———
for (const [k, f] of Object.entries(M.documents)) t(`document ${k} présent (${f})`, docs[k] != null);
const registre = [...lire("docs/REQUIREMENTS.md").matchAll(/^\| *([A-Z]{2,4}-\d{2}) /gm)].map((m) => m[1]);
t("registre des exigences lu (98)", registre.length === 98, String(registre.length));
const manquantes = registre.filter((id) => !M.exigences[id]);
t("chaque exigence du registre est dans la matrice", manquantes.length === 0, manquantes.join(", "));
const enTrop = Object.keys(M.exigences).filter((id) => !registre.includes(id));
t("la matrice ne cite aucune exigence inconnue", enTrop.length === 0, enTrop.join(", "));

const defini = (re, txt) => new Set([...(txt || "").matchAll(re)].map((m) => m[1]));
const AC = defini(/^\| (AC-[A-Z0-9]+-\d{2}) \|/gm, docs["01"]);
const TESTS = defini(/^\| (T-[A-Z]+-\d{2}) \|/gm, docs["07"]);
t("critères d'acceptation définis (01)", AC.size >= 50, String(AC.size));
t("tests définis (07)", TESTS.size >= 50, String(TESTS.size));

function sectionExiste(doc, ref) {
  const txt = docs[doc];
  if (!txt) return false;
  if (!ref) return true;
  if (/^(AP|AE|C)-\d{2}$/.test(ref)) return new RegExp(`(^#{2,4} (.* )?${ref} )|(^\\| ${ref} \\|)`, "m").test(txt);
  if (/^P\d{1,2}$/.test(ref)) return new RegExp(`^### ${ref} — `, "m").test(txt);
  const m = ref.match(/^§(\d+(?:\.\d+)*)$/);
  if (m) return new RegExp(`^#{2,4} ${m[1].replace(/\./g, "\\.")}[ .]`, "m").test(txt);
  return false;
}
const refsFausses = [], acFaux = [], testsFaux = [];
for (const [id, e] of Object.entries(M.exigences)) {
  t(`${id} : au moins une référence de spécification`, e.spec.length > 0);
  for (const s of e.spec) { const [doc, ref] = s.split(" "); if (!sectionExiste(doc, ref)) refsFausses.push(`${id} → ${s}`); }
  for (const a of e.acceptation) if (!AC.has(a)) acFaux.push(`${id} → ${a}`);
  for (const x of e.tests) if (!TESTS.has(x)) testsFaux.push(`${id} → ${x}`);
  t(`${id} : un critère, un test ou un report écrit (autre que « phase 10 »)`, e.acceptation.length + e.tests.length > 0 || (e.realisation !== "phase 10" && /phase|approbation|fait|clôture|étudier|étude|lot|toutes/i.test(e.realisation)));
}
t("chaque référence de section existe", refsFausses.length === 0, refsFausses.join(" ; "));
t("chaque critère cité existe (01)", acFaux.length === 0, acFaux.join(" ; "));
t("chaque test cité existe (07)", testsFaux.length === 0, testsFaux.join(" ; "));

// Passe 4 (4 déc. 2026) : chaque critère a son test ; aucun critère (01) ni test (07) hors de la matrice.
const horsRegistre = Object.entries(M.criteresHorsRegistre || {}).filter(([k]) => k !== "//");
for (const [ac, c] of horsRegistre) {
  t(`${ac} (hors registre) : critère défini (01)`, AC.has(ac));
  t(`${ac} (hors registre) : origine écrite`, !!c.origine);
  t(`${ac} (hors registre) : au moins un test défini (07)`, c.tests.length > 0 && c.tests.every((x) => TESTS.has(x)), c.tests.join(", "));
}
const critereSansTest = Object.entries(M.exigences).filter(([, e]) => e.acceptation.length > 0 && e.tests.length === 0).map(([id]) => id);
t("chaque exigence avec un critère a au moins un test", critereSansTest.length === 0, critereSansTest.join(", "));
const sansTest = Object.entries(M.exigences).filter(([, e]) => e.tests.length === 0 && /^phase 10$/.test(e.realisation)).map(([id]) => id);
t("une exigence sans test a un report écrit (autre que « phase 10 »)", sansTest.length === 0, sansTest.join(", "));
const acCites = new Set([...Object.values(M.exigences).flatMap((e) => e.acceptation), ...horsRegistre.map(([ac]) => ac)]);
const acHors = [...AC].filter((a) => !acCites.has(a));
t("chaque critère du document 01 est dans la matrice", acHors.length === 0, acHors.join(", "));
const testsCites = new Set([...Object.values(M.exigences).flatMap((e) => e.tests), ...M.composants.flatMap((c) => c.tests), ...horsRegistre.flatMap(([, c]) => c.tests)]);
const testsHors = [...TESTS].filter((x) => !testsCites.has(x));
t("chaque test du document 07 est dans la matrice", testsHors.length === 0, testsHors.join(", "));
// Liens corrigés par la passe 4 : un test qui ne prouve pas l'exigence ne revient pas.
for (const [id, x] of [["SPOT-06", "T-EXP-01"], ["BAT-01", "T-MIG-01"], ["DAT-02", "T-SRV-01"]])
  t(`${id} ne cite plus ${x}, qui ne la prouve pas`, !M.exigences[id].tests.includes(x));

// Exigences propres à la phase 9 (registre) : spécifiées.
for (const id of ["REC-12", "SEC-03", "SEC-05", "SPOT-04", "BAT-03", "BAT-04", "BAT-05", "BAT-06", "BAT-07", "BAT-09", "MET-02"])
  t(`${id} (phase 9) spécifiée`, (M.exigences[id]?.spec || []).length > 0);

// ——— 2. Composants ———
const composantsDoc = defini(/^\| (C-\d{2}) \|/gm, docs["05"]);
const composantsMatrice = new Set(M.composants.map((c) => c.id));
t("mêmes composants dans 05 et dans la matrice", composantsDoc.size === composantsMatrice.size && [...composantsDoc].every((c) => composantsMatrice.has(c)),
  [...composantsDoc].filter((c) => !composantsMatrice.has(c)).concat([...composantsMatrice].filter((c) => !composantsDoc.has(c))).join(", "));
const protoTests = lire("tests/prototype-v3.mjs");
for (const c of M.composants) {
  if (c.prototype) {
    const [f, fn] = c.prototype.split("#");
    const src = fs.existsSync(path.join(root, f)) ? lire(f) : "";
    t(`${c.id} : ${c.prototype} existe`, new RegExp(`function ${fn}\\b`).test(src));
  }
  for (const x of c.tests) {
    if (x.startsWith("proto:")) t(`${c.id} : test du prototype « ${x.slice(6, 50)} » existe`, protoTests.includes(x.slice(6)));
    else t(`${c.id} : test ${x} défini (07)`, TESTS.has(x));
  }
}

// ——— 3. Points d'approbation ———
for (let i = 1; i <= 13; i++) t(`AP-${String(i).padStart(2, "0")} présent (02)`, sectionExiste("02", `AP-${String(i).padStart(2, "0")}`));
for (let i = 1; i <= 6; i++) t(`AE-${String(i).padStart(2, "0")} présent (03)`, sectionExiste("03", `AE-${String(i).padStart(2, "0")}`));
t("02 et 03 : décisions de Félix datées et reportées (tableaux)", /## 0 bis\. Décisions de Félix \(2 déc\. 2026/.test(docs["02"]) && /\| AE-06 \| approuvée/.test(docs["03"]));
t("aucun point marqué approuvé dans 02 ou 03", !/(approuvée?s?|validée?s?) par félix/i.test(docs["02"] + docs["03"]));
t("AP-09 et AP-10 : aucun défaut permissif en cas de refus", /Exception de sécurité/.test(docs["02"]) && /n'est jamais le comportement par défaut/.test(docs["02"]));

// ——— 4. Étude de la note ajustée ———
const fichier = lire("data/moteur-bord/ajustement-phase-9.json");
t("étude de la note ajustée à jour (recalcul identique)", JSON.stringify(calculer(), null, 1) + "\n" === fichier);
{
  const sessions = [2, 0, 1, 0, 3, 0, 1, 0].map((y, i) => ({ y, E: 2, Lbase: 0.6 + 0.125 * i }));
  const a = posterieur(logVraisemblance(sessions, { psi: 0.6, k: 2 }), 2);
  const b = thetaPosterieur(2, sessions, { psi: 0.6, k: 2 });
  t("posterior de l'étude = thetaPosterieur de la phase 6 (moyenne à 0,01 près)", Math.abs(a.moyenne - b.moyenne) < 0.01, `${a.moyenne} contre ${b.moyenne}`);
  t("contrôle de troncature négligeable", a.densiteAuBord < 1e-5);
}
const s = (y) => ({ y, E: 2, Lbase: 0.9 });
t("seuil : 4 sorties → aucun ajustement", !actif([s(1), s(1), s(0), s(0)]));
t("seuil : 5 sorties dont 1 avec prise → aucun ajustement", !actif([s(1), s(0), s(0), s(0), s(0)]));
t("seuil : 5 sorties dont 2 avec prise → ajustement", actif([s(1), s(2), s(0), s(0), s(0)]));
t("seuil : un résultat inconnu ne compte pas", !actif([s(1), s(2), s(0), s(0), { y: null, E: 2, Lbase: 0.9 }]));
t("seuil repris de la décision du 27 nov. (5 dont 2)", SEUIL.sorties === 5 && SEUIL.avecPrise === 2);
t("bornes : 0,8 à 1,25", appliquer(70, 3, [0.8, 1.25]).multiplicateur === 1.25 && appliquer(70, 0.1, [0.8, 1.25]).multiplicateur === 0.8);
t("note ajustée dans [0 ; 100]", appliquer(95, 2, null).note === 100 && appliquer(10, 0, null).note === 0);
{
  const R = JSON.parse(fichier).resultats;
  const cas = (th, n, b0, bornes) => R.find((r) => r.thetaVrai === th && r.sorties === n && r.b0 === b0 && JSON.stringify(r.bornes) === JSON.stringify(bornes));
  const A = cas(1, 10, 2, null), B = cas(1, 10, 10, [0.8, 1.25]);
  t("lecture du document 03 : sur un spot sans effet, (B) bouge moins que (A)", B.ecartMedianPoints < A.ecartMedianPoints && B.partEcartAuMoins10 < A.partEcartAuMoins10);
  t("lecture du document 03 : biais d'activation (θ 0,6, 5 sorties, activé moins d'une fois sur deux)", cas(0.6, 5, 2, null).partActive < 0.5);
  t("lecture du document 03 : chiffres cités (A) 14 points, (B) 6 points à 10 sorties", A.ecartMedianPoints === 14 && B.ecartMedianPoints === 6);
}

// Chiffres de 03 § 4.3 comparés au fichier de l'étude, cellule par cellule.
{
  const R = JSON.parse(fichier).resultats;
  const cas = (th, n, b0, bornes) => R.find((r) => r.thetaVrai === th && r.sorties === n && r.b0 === b0 && JSON.stringify(r.bornes) === JSON.stringify(bornes));
  const REG = [[2, null], [10, [0.8, 1.25]], [5, [0.67, 1.5]]];
  const txt = docs["03"];
  const bloc1 = txt.slice(txt.indexOf("**Spot sans vrai effet"), txt.indexOf("**Spot vraiment meilleur"));
  const bloc2 = txt.slice(txt.indexOf("**Spot vraiment meilleur"), txt.indexOf("**Lecture.**", txt.indexOf("**Spot vraiment meilleur")));
  const virg = (x) => Number(x.replace(",", "."));
  for (const n of [5, 10, 40, 80]) {
    const l1 = bloc1.split("\n").find((l) => l.startsWith(`| ${n} |`)) || "";
    const v1 = [...l1.slice(l1.indexOf("|", 2)).matchAll(/(\d+) (?:points )?; (\d+) %/g)].map((m) => [Number(m[1]), Number(m[2])]);
    const att1 = REG.map(([b0, bo]) => { const r = cas(1, n, b0, bo); return [r.ecartMedianPoints, Math.round(r.partEcartAuMoins10 * 100)]; });
    t(`03 § 4.3, θ = 1, ${n} sorties : chiffres conformes à l'étude`, JSON.stringify(v1) === JSON.stringify(att1), `${JSON.stringify(v1)} contre ${JSON.stringify(att1)}`);
    const l2 = bloc2.split("\n").find((l) => l.startsWith(`| ${n} |`)) || "";
    const v2 = [...l2.slice(l2.indexOf("|", 2)).matchAll(/\d,\d+/g)].map((m) => virg(m[0]));
    const att2 = [1.5, 0.6].flatMap((th) => REG.map(([b0, bo]) => Math.round(cas(th, n, b0, bo).multiplicateurMedian * 100) / 100));
    t(`03 § 4.3, θ 1,5 et 0,6, ${n} sorties : multiplicateurs conformes`, JSON.stringify(v2) === JSON.stringify(att2), `${JSON.stringify(v2)} contre ${JSON.stringify(att2)}`);
  }
}
// Tableau de couverture de 08 recalculé depuis la matrice.
{
  const ex = Object.values(M.exigences);
  const avec = ex.filter((e) => e.acceptation.length + e.tests.length > 0).length;
  const avecTest = ex.filter((e) => e.tests.length > 0).length;
  t("08 § 2 : totaux recalculés depuis la matrice", docs["08"].includes(`| **Total** | **${ex.length}** | **${avec}** | **${avecTest}** | **${ex.length - avec} reports écrits** |`), `${ex.length}/${avec}/${avecTest}`);
}

// Règle de vent du 2 déc. 2026 (rafales) : échelle de Beaufort, seuils, rafale inconnue, étude à jour.
t("Beaufort (bornes OMM en m/s) : 28,7 km/h force 4, 28,8 force 5, 38,8 force 5, 38,9 force 6, 62 force 8", force(28.7) === 4 && force(28.8) === 5 && force(38.8) === 5 && force(38.9) === 6 && force(62) === 8);
t("BORD : rafales force 5 → à vérifier, force 6 → non recommandé, force 4 → aucune alerte", nouvelle(10, 30, 5) === 1 && nouvelle(10, 40, 5) === 2 && nouvelle(10, 25, 5) === 0);
t("BATEAU : rafales force 4 → à vérifier, force 5 → non recommandé", nouvelle(10, 21, 4) === 1 && nouvelle(10, 30, 4) === 2);
t("rafale inconnue : vent moyen + 1 force (force 4 → à vérifier au bord)", nouvelle(25, NaN, 5) === 1 && nouvelle(NaN, NaN, 5) === null);
t("règle du 13 nov. : force 6 ou 60 km/h → à vérifier ; 90 km/h → non recommandé", ancienne(40, 30) === 1 && ancienne(10, 60) === 1 && ancienne(10, 90) === 2 && ancienne(10, 30) === 0);
t("étude des rafales à jour (recalcul identique)", JSON.stringify(calculerRafales(), null, 1) + "\n" === lire("data/moteur-bord/rafales-phase-9.json"));

// Chiffre unique sans libellé à l'écran (Félix, 2 déc. 2026, 10 h 53) : aucun document ne le contredit.
for (const k of ["01", "03", "04", "05", "07"]) t(`${k} : aucun libellé théorique, mixte ou pratique sur la carte`, !/avec son libellé|libellé théorique, mixte ou pratique|son libellé en petit/.test(docs[k]));

// ——— 5. Points tranchés par Félix le 4 et le 5 déc. 2026 (PT9-01 à PT9-21), reportés en phase 10 ———
{
  const P = JSON.parse(lire("data/specifications-v3/points-phase-9.json"));
  const decisions = lire(P.source);
  const ids = Object.keys(P.points);
  t("PT9 : les 21 points sont inscrits", ids.length === 21 && ids.every((id, i) => id === `PT9-${String(i + 1).padStart(2, "0")}`), ids.join(","));
  t("PT9 : le document des décisions compte 21 lignes", [...decisions.matchAll(/^\| \d{1,2} \| /gm)].length === 21);
  const cache = {};
  const doc = (f) => (cache[f] ??= fs.existsSync(path.join(root, f)) ? lire(f) : null);
  for (const [id, x] of Object.entries(P.points)) {
    for (const f of x.documents) t(`${id} reporté dans ${f}`, (doc(f) || "").includes(id));
    for (const tst of x.tests) t(`${id} : test ${tst} au catalogue (07)`, TESTS.has(tst));
    t(`${id} : nommé au catalogue des tests (07)`, docs["07"].includes(id));
  }
  for (const { document: f, texte } of P.presents) t(`valeur décidée présente dans ${f} : « ${texte.slice(0, 50)} »`, (doc(f) || "").includes(texte));
  for (const { document: f, texte } of P.absents) t(`ancienne valeur retirée de ${f} : « ${texte.slice(0, 50)} »`, !(doc(f) || "").includes(texte));

  // T-MOT-21 (PT9-13) : niveaux de la base de connaissances = ceux de FACTEURS-ET-POIDS.md.
  const K = JSON.parse(lire("data/knowledge/bar-bord.json")).connaissances;
  const niv = (id) => K.find((k) => k.id === id)?.niveau;
  const F = lire("docs/moteur-bord/FACTEURS-ET-POIDS.md");
  const ligne = (debut) => (F.split("\n").find((l) => l.startsWith(`| ${debut}`)) || "").split("|").map((c) => c.trim());
  const nPremier = (cellule) => Number((/N(\d)/.exec(cellule || "") || [])[1]);
  t("T-MOT-21 : maree-flot au niveau de la fenêtre de marée", niv("maree-flot") === nPremier(ligne("Fenêtre de marée")[4]), `${niv("maree-flot")}`);
  t("T-MOT-21 : lumiere-basse au niveau de la règle V3 de lumière", niv("lumiere-basse") === Number((/règle V3 au niveau N(\d)/.exec(ligne("Lumière")[4]) || [])[1]), `${niv("lumiere-basse")}`);
  t("T-MOT-21 : courant-coefficient au niveau du coefficient, source du SHOM citée", niv("courant-coefficient") === nPremier(ligne("Coefficient")[4]) && /SHOM/.test(K.find((k) => k.id === "courant-coefficient").sources[0].ref));
  const fv = K.find((k) => k.id === "filtre-vent")?.enonce || "";
  t("T-MOT-21 : filtre-vent porte les seuils V3 (force 5, force 6, rafales)", /force 5/.test(fv) && /force 6/.test(fv) && /rafales/.test(fv));

  // T-PRO-01 (PT9-21) : les trois copies de la règle de passation concordent sur leurs éléments obligatoires.
  const sec = (txt, re) => { const i = txt.search(re); return i < 0 ? "" : txt.slice(i, i + 6000).split(/\n#{1,2} (?!#)/).slice(0, 2).join("\n"); };
  const copies = {
    "CLAUDE.md": sec(lire("CLAUDE.md"), /^## Limite de crédits/m),
    "SPUMY_AUDIT_CONTINUITY.md": sec(lire("SPUMY_AUDIT_CONTINUITY.md"), /^## Règle de passation/m),
    "référentiel § 3.6": sec(lire("docs/SPUMY_MASTER_PROMPT.md"), /^## 3\.6 /m),
  };
  const obligatoires = ["STOP_REASON: CREDIT_LIMIT", "ARRÊT AUTOMATIQUE — LIMITE DE CRÉDITS", "PHASE TERMINÉE", "PHASE NON TERMINÉE — REPRISE NÉCESSAIRE", "IN PROGRESS", "BLOCKED", "main", "commit atomique", "SPUMY_AUDIT_CONTINUITY.md"];
  for (const [nom, txt] of Object.entries(copies)) {
    t(`T-PRO-01 : règle de passation trouvée (${nom})`, txt.length > 200);
    for (const o of obligatoires) t(`T-PRO-01 : ${nom} contient « ${o} »`, txt.includes(o) || (o === "SPUMY_AUDIT_CONTINUITY.md" && nom === "SPUMY_AUDIT_CONTINUITY.md" && /ce fichier/.test(txt)));
  }
  for (const nom of ["CLAUDE.md", "SPUMY_AUDIT_CONTINUITY.md"]) t(`T-PRO-01 : ${nom} fait reprendre par le paquet de contexte et l'état Git (PT9-21)`, /npm run -s contexte/.test(copies[nom]) && /état Git/.test(copies[nom]) && /PT9-21/.test(copies[nom]));
}

// CT-96 (contrôle n° 5) : aucune preuve d'écran ne dépend de la date du passage : chaque contexte de navigateur des suites d'écran pose son
// horloge (figer, ou clock.setFixedTime) avant d'ouvrir sa page. perf-v3 garde l'heure réelle, voulue (mesure du premier affichage) ; prototype-v3
// éprouve la maquette validée, aux données écrites en dur (Date.now n'y sert qu'à nommer un élément).
{
  const sans = /** @type {string[]} */ ([]);
  for (const f of fs.readdirSync(path.join(root, "tests")).filter((x) => x.endsWith(".mjs") && /-v3\.mjs$/.test(x) && !["perf-v3.mjs", "prototype-v3.mjs"].includes(x))) {
    const code = lire(`tests/${f}`);
    for (const m of code.matchAll(/\.newContext\(/g)) {
      const suite = code.slice(m.index), fin = suite.search(/\.newPage\(/), bloc = fin < 0 ? suite : suite.slice(0, fin);
      if (!/\bfiger\(|clock\.(install|setFixedTime)\(/.test(bloc)) sans.push(`${f}:${code.slice(0, m.index).split("\n").length}`);
    }
  }
  t("CT-96 : chaque contexte de navigateur des suites d'écran V3 (hors perf-v3) a son horloge posée avant sa page", sans.length === 0, sans.join(", "));
}

// Périmètre écrit de la phase 12 (31 déc. 2026, session 1) : chaque point du document a ses identifiants et ses tests,
// les mêmes que dans data/specifications-v3/perimetre-phase-12.json ; chaque identifiant existe au cahier des charges ;
// chaque test cité existe, ou il est annoncé « (à écrire) » dans le document.
{
  const doc = lire("docs/phases/PHASE-12-PERIMETRE.md"), P = JSON.parse(lire("data/specifications-v3/perimetre-phase-12.json")).points;
  const lignes = Object.fromEntries([...doc.matchAll(/^\| (P12-[A-Z]\d\d) \| (.+?) \| (.+?) \| (.+?) \| (.+?) \|$/gm)].map((m) => [m[1], m]));
  t("P12 : périmètre écrit et registre portent les mêmes points", JSON.stringify(Object.keys(lignes).sort()) === JSON.stringify(Object.keys(P).sort()), `${Object.keys(lignes).length} / ${Object.keys(P).length}`);
  const exigences = new Set(registre), aEcrire = new Set([...doc.matchAll(/`(tests\/[\w./-]+)` \(à écrire\)/g)].map((m) => m[1]));
  const processus = new Set(["P12-D07", "P12-D08", "P12-X04", "P12-X05"]);
  for (const [id, x] of Object.entries(P)) {
    const l = lignes[id]; if (!l) continue;
    t(`P12 : ${id}, identifiants du document repris au registre`, x.ids.every((i) => l[3].includes(i.replace(/\d+$/, "")) ) && x.ids.length > 0 || processus.has(id));
    t(`P12 : ${id}, au moins un identifiant T- ou AC-, ou point de processus`, x.ids.some((i) => /^(T|AC)-/.test(i)) || processus.has(id));
    for (const i of x.ids) t(`P12 : ${id}, ${i} existe au cahier des charges`, TESTS.has(i) || AC.has(i) || exigences.has(i) || /^(PF|CR)-/.test(i));
    for (const f of x.tests) t(`P12 : ${id}, test ${f} présent ou annoncé à écrire`, fs.existsSync(path.join(root, f)) || aEcrire.has(f));
  }
}

console.log(`[specifications-v3] ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
