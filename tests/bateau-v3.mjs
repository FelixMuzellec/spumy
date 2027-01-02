// Phase 12 V3 — moteur BATEAU, sécurité en mer (src/bateau/v3/securite.js ; docs/SPEC-MOTEUR-BATEAU.md § 3 et § 10 ;
// docs/phases/PHASE-12-PERIMETRE.md, P12-S01 à P12-S06). Sans réseau ni horloge : créneaux écrits en dur.
// Tests : T-BAT-01, T-BAT-02, T-BAT-05, T-BAT-06, T-BAT-09 ; AC-P11-01 (aucun verdict sans bateau) ; AC-P11-02 (verdict
// non publié tant que Félix n'a pas validé les seuils) ; scénarios B1 à B7, B11, B15, B16 (les autres viennent avec les
// espèces) ; sabotage de chaque règle SEC_* (T-SEC-03).
// Usage : node tests/bateau-v3.mjs
import { noter } from "./controles.mjs";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as S from "../src/bateau/v3/securite.js";
import * as P from "../src/bateau/v3/parametres.js";
import { MUTATIONS, cibleDe } from "../scripts/mutation-moteur.mjs";
import * as E from "../src/bateau/v3/especes.js";
import * as Q from "../src/bateau/v3/confiance.js";
import * as R from "../src/bateau/v3/sortie.js";
import * as DM from "../src/bateau/v3/donnees.js";
import * as MER from "../src/bateau/v3/mer.js";
import * as ZN from "../src/bateau/v3/zones.js";
import { evaluerSortie } from "../src/bateau/v3/index.js";
import * as MIG from "../src/bateau/v3/migration.js";
import * as LEU from "../src/bateau/v3/leurres.js";
import * as RAZ from "../src/bateau/v3/raz.js";
import * as ECR from "../src/bateau/v3/ecriture.js";
import * as V2 from "../src/bateau/offshore.js";
import * as CB from "../src/bord/v3/confiance.js";
import { DIMENSIONS as DIM_BORD } from "../src/bord/v3/parametres.js";
import { AJUSTEMENT } from "../src/bord/v3/ajustement.js";
import { BEAUFORT_MS as BEAUFORT_BORD, AGE_MAX_MIN as AGE_BORD } from "../src/bord/v3/parametres.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const lire = (f) => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
const resultats = /** @type {[string, boolean][]} */ ([]);
const t = (nom, ok, detail = "") => { resultats.push([nom, !!ok]); noter(nom, ok); if (ok) pass++; else { fail++; console.log(`✗ ${nom}${detail ? ` — ${detail}` : ""}`); } };

// Vitesse au milieu d'une force Beaufort (m/s).
const ms = (f) => (f === 0 ? 0.1 : (P.BEAUFORT_MS[f - 1] + (P.BEAUFORT_MS[f] ?? P.BEAUFORT_MS[f - 1] + 4)) / 2);
/** Créneau calme et entièrement connu ; chaque test change ce qu'il éprouve. */
const calme = (x = {}) => ({ rafalesMs: [ms(2), ms(2), ms(2)], ventMs: [ms(1), ms(1), ms(1)], hm0M: [0.1, 0.1, 0.1], periodePicS: [8, 8, 8], cotiere: false,
  visibiliteM: [20000, 20000, 20000], orage: [false, false, false], ageMin: 60, couvreCreneau: true, distanceAbriMilles: 1, raz: false,
  bmsEnCours: false, retourApresCoucher: false, seulABord: false, ...x });
const C = { categorie: "C", armement: "cotier" }, D = { categorie: "D", armement: "basique" }, B = { categorie: "B", armement: "semi-hauturier" };
const etat = (c, b = C) => S.securite(c, b).etat;
const regles = (c, b = C) => S.securite(c, b).raisons.map((r) => r.regle);
const AV = new Set(["CAUTION", "INSUFFICIENT_DATA"]);

// ——— Base ———
t("BATEAU : créneau calme et connu, catégorie C → aucune alerte", etat(calme()) === "SAFE", JSON.stringify(S.securite(calme(), C).raisons));
t("BATEAU : table Beaufort identique à celle du BORD", JSON.stringify(P.BEAUFORT_MS) === JSON.stringify(BEAUFORT_BORD));
t("BATEAU : borne d'âge de la prévision identique à celle du BORD (PT9-01)", P.AGE_MAX_MIN === AGE_BORD && P.AGE_MAX_MIN === 720);
t("BATEAU : rappels toujours rendus (aide à la flottabilité, canal 16, informer un proche)", S.securite(calme(), C).rappels.length >= 3 && S.securite(calme(), null).rappels.length >= 3);
t("BATEAU : BMS non lu → rappel affiché, jamais tu", S.securite(calme({ bmsEnCours: null }), C).rappels.some((r) => /BMS non lu/.test(r)));

// ——— AC-P11-01 : aucun verdict sans bateau ———
t("AC-P11-01 : sans bateau, aucun verdict (ni au vert, ni autre)", S.securite(calme(), null).etat === null && S.securite(calme(), null).manque === "bateau");
t("AC-P11-01 : catégorie ou armement inconnus → aucun verdict", S.securite(calme(), { categorie: "Z", armement: "cotier" }).etat === null && S.securite(calme(), { categorie: "C", armement: "?" }).etat === null);

// ——— AC-P11-02 : verdict non publié tant que Félix n'a pas validé les seuils ———
{
  const journal = lire("docs/DECISIONS_LOG.md");
  const valide = journal.split("\n").some((l) => /^\| — \| Félix, .*seuils BATEAU/.test(l) && /\| VALIDÉE \|$/.test(l) && /P12-Q1/.test(l));
  t("AC-P11-02 : verdict BATEAU publié seulement après la validation des seuils par Félix (P12-Q1, journal)", P.VERDICT_PUBLIE === false || valide);
  // P12-N01 : l'onglet Offshore suit la publication du verdict (copie de la valeur dans nav.jsx, pour ne pas charger le moteur avec Home).
  const nav = lire("src/app/v3/nav.jsx"), copie = /export const OFFSHORE_V3 = (true|false);/.exec(nav)?.[1];
  const cle = /export const CLE_MODE_APP = "([^"]+)";/.exec(nav)?.[1];
  t("P12-N01 : la page lit la même clé du dernier mode que l'application (avant.js, avant le premier affichage) ; #bateau a sa coquille (haut de Home en mode Offshore)", !!cle && lire("src/app/v3/avant.js").includes(`localStorage.getItem("${cle}")`) && /ecran === "bateau" \? "coquille-offshore"/.test(lire("src/app/v3/avant-coquille.js")) && lire("scripts/build-bord-v3.mjs").includes('id="coquille-offshore"'), String(cle));
  // Revue R4 : avant.js suit la même règle que lireAdresse : BATEAU rouvert seulement si OFFSHORE_V3 (attribut posé par la construction).
  t("P12-N01 (revue R4) : avant le premier affichage, le BATEAU n'est rouvert que si l'onglet Offshore y mène (data-offshore ⇔ OFFSHORE_V3)", /hasAttribute\("data-offshore"\) \? localStorage\.getItem/.test(lire("src/app/v3/avant.js")) && /\$\{OFFSHORE_V3 \? " data-offshore" : ""\}/.test(lire("scripts/build-bord-v3.mjs")) && /export \{ OFFSHORE_V3 \} from "\.\/nav\.jsx"/.test(lire("src/app/v3/coquille.jsx"))
    && (copie === "true") === / data-offshore>/.test(fs.existsSync(path.join(root, "bord-v3/index.html")) ? lire("bord-v3/index.html") : ""));
  t("P12-N01, AC-P11-02 : l'onglet Offshore mène au BATEAU V3 si et seulement si le verdict est publié (OFFSHORE_V3 = VERDICT_PUBLIE)", copie === String(P.VERDICT_PUBLIE) && /LIEN_OFFSHORE = OFFSHORE_V3 \? "#bateau" : "\.\.\/index\.html"/.test(nav), String(copie));
}

// ——— P12-Q1 (Félix, 31 déc. 2026, 18 h 47) : chaque endroit où la validation s'applique la cite, aucun n'est plus « HYPOTHÈSE » ———
{
  const q1 = (r) => r.length > 0 && r.every((x) => x.source.includes("P12-Q1") && !/HYPOTHÈSE/.test(x.source));
  const lieux = {
    "SEC_CATEGORIE, marge d'un Beaufort": S.regleCategorie(calme({ rafalesMs: ms(6) }), C).filter((r) => r.etat === "CAUTION"),
    "SEC_HOULE, mer courte (C, D)": S.regleHoule(calme({ hm0M: 0.8, periodePicS: 4.5, cotiere: false }), C).filter((r) => /mer courte/.test(r.texte)),
    "SEC_MER, mer courte": S.regleMer(calme({ hm0M: 0.8, periodePicS: 4.5, cotiere: false })).filter((r) => /mer courte/.test(r.texte)),
    "SEC_ORAGE, orage prévu": S.regleOrage(calme({ orage: [true, false, false] })),
    "SEC_ORAGE, orage et rafales de force 5": S.regleOrage(calme({ orage: [true, false, false], rafalesMs: ms(5) })),
    "SEC_RAZ, vent contre le courant": S.regleRaz(calme({ raz: true, ventContreCourant: true })),
    "SEC_RAZ, plein courant": S.regleRaz(calme({ raz: true, ventContreCourant: false, renverseConnue: true, pleinCourant: true })),
    "SEC_RAZ, renverse inconnue": S.regleRaz(calme({ raz: true, ventContreCourant: false, renverseConnue: null })),
    "SEC_BMS, en cours": S.regleBms(calme({ bmsEnCours: true })),
    "SEC_BMS, force 7 prévue": S.regleBms(calme({ rafalesMs: ms(7) })),
  };
  for (const [lieu, r] of Object.entries(lieux)) t(`P12-Q1 : ${lieu} cite la validation de Félix, sans « HYPOTHÈSE »`, q1(r), JSON.stringify(r.map((x) => x.source)));
  const par = lire("src/bateau/v3/parametres.js");
  t("P12-Q1 : paramètres de la marge de catégorie, de la mer courte et du BMS marqués validés", ["MARGE_CATEGORIE_BEAUFORT", "MER_COURTE", "BMS_FORCE"].every((k) => { const l = par.split("\n"), i = l.findIndex((x) => x.startsWith(`export const ${k} `)); return i > 0 && /P12-Q1/.test(l[i - 1]) && !/HYPOTHÈSE/.test(l[i - 1]); }));
}

// ——— T-BAT-01 : vent ———
t("T-BAT-01 : rafales force 3 → rien ; force 4 → à vérifier ; force 5 → non recommandé", etat(calme({ rafalesMs: ms(3) })) === "SAFE" && etat(calme({ rafalesMs: ms(4) }), B) === "CAUTION" && etat(calme({ rafalesMs: ms(5) }), B) === "DANGER");
t("T-BAT-01 : rafales inconnues → vent moyen + 1 (force 3 moyenne → force 4, à vérifier)", S.forceSecurite(calme({ rafalesMs: null, ventMs: ms(3) }))?.force === 4 && S.regleVent(calme({ rafalesMs: null, ventMs: ms(3) }))[0]?.etat === "CAUTION");
t("T-BAT-01 : vent moyen plus fort que la rafale de la même heure → vent moyen + 1", S.forceSecurite(calme({ rafalesMs: [ms(2)], ventMs: [ms(4)] }))?.force === 5);
t("T-BAT-01 : vent et rafales inconnus → jamais au vert", S.regleVent(calme({ rafalesMs: null, ventMs: null }))[0]?.etat === "INSUFFICIENT_DATA");
t("T-BAT-01 : jamais au-delà de la catégorie : force 4 en catégorie D → non recommandé", etat(calme({ rafalesMs: ms(5) }), D) === "DANGER" && S.regleCategorie(calme({ rafalesMs: ms(5) }), D).some((r) => r.etat === "DANGER"));

// ——— T-BAT-02 : houle ———
{
  const h = (hm0, b, x = {}) => S.regleHoule(calme({ hm0M: hm0, periodePicS: 12, ...x }), b);
  const pireH = (r) => (r.some((x) => x.etat === "DANGER") ? "DANGER" : r.some((x) => AV.has(x.etat)) ? "CAUTION" : "SAFE");
  t("T-BAT-02 : catégorie D : à vérifier dès 0,25 m, non recommandé au-delà de 0,3 m", pireH(h(0.24, D)) === "SAFE" && pireH(h(0.25, D)) === "CAUTION" && pireH(h(0.31, D)) === "DANGER");
  t("T-BAT-02 : catégorie C : à vérifier dès 1,25 m, non recommandé au-delà de 2 m", pireH(h(1.2, C)) === "SAFE" && pireH(h(1.25, C)) === "CAUTION" && pireH(h(2.05, C)) === "DANGER");
  t("T-BAT-02 : catégorie B : à vérifier dès 2,5 m, non recommandé au-delà de 4 m", pireH(h(2.4, B)) === "SAFE" && pireH(h(2.5, B)) === "CAUTION" && pireH(h(4.1, B)) === "DANGER");
  t("T-BAT-02 : facteur 1,25 sur Hm0 à la côte (1,0 m au large → 1,25 m à la côte, à vérifier en C)", pireH(h(1.0, C)) === "SAFE" && pireH(h(1.0, C, { cotiere: true })) === "CAUTION");
  t("T-BAT-02 : cambrure ≥ 0,05 → non recommandé (Hs 1,0 m, T 3,5 s) ; ≥ 0,035 → à vérifier", pireH(S.regleHoule(calme({ hm0M: 1.0, periodePicS: 3.5 }), B)) === "DANGER" && pireH(S.regleHoule(calme({ hm0M: 1.0, periodePicS: 4.2 }), B)) === "CAUTION");
  t("T-BAT-02 : « T < 5 s et Hs ≥ 0,8 m » → à vérifier en C et D", S.regleHoule(calme({ hm0M: 0.8, periodePicS: 4.9 }), C).some((r) => /mer courte/.test(r.texte)) && !S.regleHoule(calme({ hm0M: 0.8, periodePicS: 4.9 }), B).some((r) => /mer courte/.test(r.texte)));
  t("T-BAT-02 : raz par vent contre le courant : Hs doublée en C et D (0,7 m → 1,4 m, à vérifier en C)", pireH(h(0.7, C)) === "SAFE" && pireH(h(0.7, C, { raz: true, ventContreCourant: true })) === "CAUTION");
  t("T-BAT-02 : Hs ou période inconnues → jamais au vert", S.regleHoule(calme({ hm0M: null }), C)[0]?.etat === "INSUFFICIENT_DATA" && S.regleHoule(calme({ periodePicS: null }), C)[0]?.etat === "INSUFFICIENT_DATA" && etat(calme({ hm0M: [0.1, null, 0.1] })) !== "SAFE");
}

// ——— T-BAT-09 : même hauteur, même vent partout ———
{
  const c = calme({ hm0M: 1.7, cotiere: true, periodePicS: 9 }), hs = S.merRetenue(c).hs;
  t("T-BAT-09 : SEC_MER et SEC_CATEGORIE lisent la Hs de SEC_HOULE (1,25 × Hm0 à la côte)", Math.abs(hs - 2.125) < 1e-9
    && S.regleCategorie(c, C).some((r) => r.etat === "DANGER" && /2,13 m/.test(r.texte)) && S.regleMer(c).some((r) => /2,13 m/.test(r.texte)));
  t("T-BAT-09 : la catégorie se compare aux rafales (force 7 en rafales, vent moyen force 5 → au-delà de C)", S.regleCategorie(calme({ rafalesMs: ms(7), ventMs: ms(5) }), C).some((r) => r.etat === "DANGER"));
  t("T-BAT-09 : période de pic, sinon période moyenne", S.merRetenue(calme({ periodePicS: 9, periodeMoyS: 6 })).periode === 9 && S.merRetenue(calme({ periodePicS: null, periodeMoyS: 6 })).periode === 6);
  t("T-BAT-09 : cambrure à la profondeur connue : longueur d'onde plus courte, cambrure plus forte", S.longueurOnde(8, 10) < S.longueurOnde(8, null)
    && S.regleHoule(calme({ hm0M: 1.1, periodePicS: 5.2, profondeurM: 4 }), B).some((r) => /cambr/.test(r.texte)) && !S.regleHoule(calme({ hm0M: 1.1, periodePicS: 5.2 }), B).some((r) => /cambr/.test(r.texte)));
}

// ——— T-BAT-05 : orage ———
t("T-BAT-05 : orage prévu sur le créneau → au moins à vérifier", AV.has(S.regleOrage(calme({ orage: [false, true, false] }))[0]?.etat) && etat(calme({ orage: [false, true, false] })) !== "SAFE");
t("T-BAT-05 : orage avec rafales de force 5 → non recommandé", S.regleOrage(calme({ orage: [true], rafalesMs: ms(5) }))[0]?.etat === "DANGER");
t("T-BAT-05 : donnée d'orage inconnue → jamais au vert", S.regleOrage(calme({ orage: [false, null, false] }))[0]?.etat === "INSUFFICIENT_DATA" && S.regleOrage(calme({ orage: undefined }))[0]?.etat === "INSUFFICIENT_DATA");

// ——— T-BAT-06 : âge et couverture de la prévision ———
t("T-BAT-06 : prévision de 12 h tout juste → pas d'alerte de cette règle", S.regleDonnees(calme({ ageMin: 720 })).length === 0);
t("T-BAT-06 : prévision de plus de 12 h → à vérifier", AV.has(S.regleDonnees(calme({ ageMin: 721 }))[0]?.etat));
t("T-BAT-06 : prévision qui ne couvre pas le créneau, ou âge inconnu → à vérifier", AV.has(S.regleDonnees(calme({ couvreCreneau: false }))[0]?.etat) && AV.has(S.regleDonnees(calme({ ageMin: null }))[0]?.etat));

// ——— Scénarios de référence (SPEC-MOTEUR-BATEAU.md § 10), partie sécurité ———
t("B1 : force 7 prévue à 10 h sur un créneau de 7 h à 12 h → non recommandé (BMS, pire moment)", etat(calme({ rafalesMs: [ms(3), ms(3), ms(3), ms(7), ms(3)], ventMs: [ms(2), ms(2), ms(2), ms(6), ms(2)] }), B) === "DANGER" && regles(calme({ rafalesMs: [ms(3), ms(7)], ventMs: [ms(2), ms(6)] }), B).includes("SEC_BMS"));
t("B1 bis : BMS en cours sur la zone → non recommandé", etat(calme({ bmsEnCours: true })) === "DANGER");
t("BATEAU : vagues connues au-delà de la catégorie, période inconnue → non recommandé, jamais adouci en « à vérifier »", etat(calme({ hm0M: 0.6, periodePicS: null }), D) === "DANGER");
t("B2 : catégorie D, vagues de 0,6 m → non recommandé (catégorie)", etat(calme({ hm0M: 0.6 }), D) === "DANGER" && S.regleCategorie(calme({ hm0M: 0.6 }), D).some((r) => r.etat === "DANGER"));
t("B3 : zone à 7 milles d'un abri, armement côtier → non recommandé (Division 240)", etat(calme({ distanceAbriMilles: 7 })) === "DANGER" && regles(calme({ distanceAbriMilles: 7 })).includes("SEC_ARMEMENT"));
t("B3 bis : distance d'un abri inconnue → à vérifier", AV.has(etat(calme({ distanceAbriMilles: null }))));
t("B4 : vent inconnu sur le créneau → à vérifier, jamais au vert", AV.has(etat(calme({ rafalesMs: null, ventMs: [ms(1), null, ms(1)] }))));
t("B5 : visibilité 0,3 mille → non recommandé ; visibilité inconnue → à vérifier", etat(calme({ visibiliteM: 0.3 * 1852 })) === "DANGER" && AV.has(etat(calme({ visibiliteM: null }))) && etat(calme({ visibiliteM: 1.5 * 1852 })) === "CAUTION");
t("B6 : raz, vent contre le courant, mi-marée → non recommandé", etat(calme({ raz: true, ventContreCourant: true, pleinCourant: true, renverseConnue: true })) === "DANGER");
t("B6 bis : raz, courant favorable en plein courant → à vérifier ; renverse inconnue → à vérifier", etat(calme({ raz: true, ventContreCourant: false, pleinCourant: true, renverseConnue: true })) === "CAUTION" && AV.has(etat(calme({ raz: true, ventContreCourant: false, pleinCourant: false, renverseConnue: null }))));
t("B7 : retour prévu après le coucher du soleil → à vérifier", etat(calme({ retourApresCoucher: true })) === "CAUTION");
t("B11 : conditions de pêche parfaites et force 7 → non recommandé (la sécurité ne se compense pas)", etat(calme({ rafalesMs: ms(7) }), B) === "DANGER");
t("B15 : vent qui forcit pendant le créneau → le maximum compte, pas la moyenne", S.forceSecurite(calme({ rafalesMs: [ms(1), ms(2), ms(5)] }))?.force === 5);
{
  const seul = S.securite(calme({ seulABord: true, rafalesMs: ms(3) }), C), deux = S.securite(calme({ seulABord: false, rafalesMs: ms(3) }), C);
  t("B16 : seul à bord, rafales de force 3 → rien de plus qu'à deux ; rappel « informer un proche » affiché", seul.etat === deux.etat && seul.etat === "SAFE" && seul.rappels.some((r) => /informer un proche/.test(r)));
}

// ——— T-SEC-03 : chaque règle SEC_* retirée fait échouer au moins un cas ———
{
  const cas = [
    [calme({ bmsEnCours: true }), C, "DANGER"], [calme({ rafalesMs: ms(5) }), B, "DANGER"], [calme({ hm0M: 0.6 }), D, "DANGER"], [calme({ hm0M: 0.6, periodePicS: null }), D, "DANGER"],
    [calme({ rafalesMs: ms(4) }), D, "CAUTION"], [calme({ hm0M: 1.0, periodePicS: 3.5 }), B, "DANGER"], [calme({ hm0M: 1.3 }), B, "CAUTION"],
    [calme({ distanceAbriMilles: 7 }), C, "DANGER"], [calme({ raz: true, ventContreCourant: true, renverseConnue: true }), B, "DANGER"],
    [calme({ visibiliteM: 300 }), C, "DANGER"], [calme({ orage: [true] }), C, "CAUTION"], [calme({ retourApresCoucher: true }), C, "CAUTION"],
    [calme({ ageMin: 900 }), C, "INSUFFICIENT_DATA"], [calme({ rafalesMs: [ms(2), ms(6)], ventMs: [ms(1), ms(6)] }), A(), "DANGER"],
  ];
  function A() { return { categorie: "A", armement: "hauturier" }; }
  t("BATEAU : cas du sabotage tous justes avec toutes les règles", cas.every(([c, b, e]) => S.securite(c, b).etat === e), cas.map(([c, b, e]) => `${e}/${S.securite(c, b).etat}`).join(" "));
  // SEC_CATEGORIE est redondante avec SEC_VENT et SEC_HOULE aux seuils validés (vent : force 5 avant la limite de C ; houle :
  // mêmes limites de catégorie) : elle reste une règle à part (SPEC § 3), éprouvée seule par B2, T-BAT-01 et T-BAT-09.
  t("BATEAU : SEC_CATEGORIE seule signale les vagues et le vent au-delà de la catégorie", S.regleCategorie(calme({ hm0M: 0.6 }), D).some((r) => r.etat === "DANGER") && S.regleCategorie(calme({ rafalesMs: ms(7) }), C).some((r) => r.etat === "DANGER") && S.regleCategorie(calme({ rafalesMs: ms(4) }), D).some((r) => r.etat === "CAUTION") && S.regleCategorie(calme(), C).length === 0);
  for (const nom of Object.keys(S.REGLES).filter((k) => k !== "SEC_CATEGORIE")) {
    const sans = Object.fromEntries(Object.entries(S.REGLES).filter(([k]) => k !== nom));
    t(`T-SEC-03, BATEAU : ${nom} retirée → au moins un cas faux`, cas.some(([c, b, e]) => S.securite(c, b, { regles: sans }).etat !== e));
  }
}

// ——— Lecture prudente des séries (relecture indépendante du 31 déc. 2026) ———
t("BATEAU : une rafale connue de force 6 compte même si une autre heure manque, et l'heure manquante dit « à vérifier »", etat(calme({ rafalesMs: [12, null, 4], ventMs: [2, 2, 2] })) === "DANGER" && S.regleVent(calme({ rafalesMs: [ms(2), null], ventMs: [null, null] })).some((r) => r.etat === "INSUFFICIENT_DATA"));
t("BATEAU : rafale d'une seule valeur et vent moyen plus fort à une autre heure → vent moyen + 1", etat(calme({ rafalesMs: 4, ventMs: [2, 2, 12] })) === "DANGER" && etat(calme({ rafalesMs: [4], ventMs: [2, 2, 12] })) === "DANGER");
t("BATEAU : un trou dans une série n'est jamais lu comme connu", [{ rafalesMs: [4, , 4], ventMs: null }, { hm0M: [0.1, , 0.1] }, { visibiliteM: [20000, , 20000] }, { orage: [false, , false] }].every((x) => etat(calme(x)) !== "SAFE")); // eslint-disable-line no-sparse-arrays
t("BATEAU : visibilité ou mer connues à une heure, inconnues à une autre → à vérifier ; la brume connue reste non recommandée", AV.has(etat(calme({ visibiliteM: [20000, null] }))) && etat(calme({ visibiliteM: [500, null] })) === "DANGER" && AV.has(etat(calme({ hm0M: [0.1, null] }))));
t("BATEAU : zone côtière non précisée → Hs = 1,25 × Hm0 (lecture prudente) ; profondeur faible → × 1,25 même au large", Math.abs(S.merRetenue(calme({ hm0M: 1, cotiere: undefined })).hs - 1.25) < 1e-9 && Math.abs(S.merRetenue(calme({ hm0M: 1, cotiere: false, profondeurM: 3 })).hs - 1.25) < 1e-9 && S.merRetenue(calme({ hm0M: 1, cotiere: false })).hs === 1);
t("BATEAU : bateau aux noms hérités (toString, constructor) → aucun verdict", S.securite(calme(), { categorie: "toString", armement: "constructor" }).etat === null && S.securite(calme({ distanceAbriMilles: 100 }), { categorie: "C", armement: "toString" }).etat === null);
t("BATEAU : période nulle ou négative → inconnue, jamais au vert", AV.has(etat(calme({ hm0M: 0, periodePicS: 0 }))) && AV.has(etat(calme({ periodePicS: -3 }))));
t("T-BAT-09 : longueur d'onde en eau peu profonde exacte (T 10 s, 1 m : 31,1 m ; T 8 s, 10 m : 70,9 m)", Math.abs(S.longueurOnde(10, 1) - 31.1) < 0.1 && Math.abs(S.longueurOnde(8, 10) - 70.9) < 0.1 && Math.abs(S.longueurOnde(8, null) - 99.84) < 1e-6);
t("T-BAT-02 : cambrure à 1 m de fond (Hs 1,6 m, T 10 s, catégorie B) → non recommandé", S.regleHoule(calme({ hm0M: 1.6 / 1.25, periodePicS: 10, profondeurM: 1 }), B).some((r) => r.etat === "DANGER" && /cambrure/.test(r.texte)));
{
  // Bornes exactes : chaque seuil déplacé fait échouer un cas.
  const L = 1.56 * 16, avecS = (x) => calme({ hm0M: x * L, periodePicS: 4, cotiere: false });
  t("T-BAT-02 : bornes de cambrure exactes (0,0349 / 0,035 ; 0,0499 / 0,05)", !S.regleHoule(avecS(0.0349), B).some((r) => /cambr/.test(r.texte)) && S.regleHoule(avecS(0.035), B).some((r) => r.etat === "CAUTION" && /cambr/.test(r.texte)) && !S.regleHoule(avecS(0.0499), B).some((r) => r.etat === "DANGER" && /cambr|creuses/.test(r.texte)) && S.regleHoule(avecS(0.05), B).some((r) => r.etat === "DANGER"));
  t("T-BAT-02 : raz, Hs exactement doublée (0,62 m → 1,24 m : rien ; 0,625 m → 1,25 m : à vérifier, en C)", !S.regleHoule(calme({ hm0M: 0.62, periodePicS: 12, cotiere: false, raz: true, ventContreCourant: true }), C).some((r) => r.etat === "CAUTION") && S.regleHoule(calme({ hm0M: 0.625, periodePicS: 12, cotiere: false, raz: true, ventContreCourant: true }), C).some((r) => r.etat === "CAUTION"));
  t("BATEAU : SEC_MER, mer agitée dès 1,25 m exactement", S.regleMer(calme({ hm0M: 1.249, cotiere: false, periodePicS: 12 })).length === 0 && S.regleMer(calme({ hm0M: 1.25, cotiere: false, periodePicS: 12 })).some((r) => r.etat === "CAUTION"));
  const v = (m) => S.regleVisibilite(calme({ visibiliteM: m * 1852 }))[0]?.etat ?? "SAFE";
  t("BATEAU : visibilité, bornes exactes (2 milles : rien, 1,99 : à vérifier ; 0,5 : à vérifier, 0,49 : non recommandé)", v(2) === "SAFE" && v(1.99) === "CAUTION" && v(0.5) === "CAUTION" && v(0.49) === "DANGER");
  const ar = (d, armement) => S.regleArmement(calme({ distanceAbriMilles: d }), { categorie: "C", armement })[0]?.etat ?? "SAFE";
  t("BATEAU : Division 240, bornes exactes (basique 2, côtier 6, semi-hauturier 60 milles ; au-delà : non recommandé)", ar(2, "basique") === "SAFE" && ar(2.01, "basique") === "DANGER" && ar(6, "cotier") === "SAFE" && ar(6.01, "cotier") === "DANGER" && ar(60, "semi-hauturier") === "SAFE" && ar(60.1, "semi-hauturier") === "DANGER" && ar(500, "hauturier") === "SAFE");
}

// ——— P12-S05, T-SEC-03 : chaque règle SEC_* a ses essais de mutation (scripts/mutation-moteur.mjs, rejoués par la CI) ———
{
  const bat = MUTATIONS.filter((m) => m.id.startsWith("M-BAT-")), fich = (m) => lire(`src/bateau/v3/${m.fichier}`);
  for (const nom of Object.keys(S.REGLES)) t(`P12-S05, T-SEC-03 : ${nom} a au moins un essai de mutation, marqué sécurité`, bat.some((m) => m.securite && m.regle.startsWith(`${nom} `)));
  t("P12-S05 : essais BATEAU joués sur src/bateau/v3 avec tests/bateau-v3.mjs, chaque motif présent une seule fois", bat.length > 0 && bat.every((m) => cibleDe(m).dossier === "src/bateau/v3" && cibleDe(m).tests.includes("tests/bateau-v3.mjs") && fich(m).split(m.de).length === 2), bat.filter((m) => fich(m).split(m.de).length !== 2).map((m) => m.id).join(", "));
}

// ——— P12-E01, T-BAT-11 : espèces, critères et présence ———
const zone = (x = {}) => ({ id: "z", fond: "roche", profondeurM: 20, raz: false, lat: 48.3, ...x });
const cond = (x = {}) => calme({ dateISO: "2026-07-15", lumiere: ["aube", "jour", "jour"], courant: ["etabli", "etabli", "etabli"], coefficient: 80, eauC: 16, ...x });
{
  const B = JSON.parse(lire("data/knowledge/bateau.json"));
  t("T-BAT-11 : les six espèces prioritaires de la connaissance, dans l'ordre de Félix, avec leur jeton", E.ESPECES.map((e) => `${e.id}:${e.jeton}`).join() === B.especes.filter((e) => e.priorite <= 6).map((e) => `${e.id}:${e.jeton}`).join());
  t("P12-Q2 (Félix, 31 déc. 2026, 19 h 44) : la « dorade » est la dorade grise (Spondyliosoma cantharus), dans la connaissance et la spécification", B.especes.some((e) => e.id === "dorade-grise" && e.latin === "Spondyliosoma cantharus") && B.connaissances.some((k) => k.id === "dg-milieu" && /19 h 44, P12-Q2/.test(k.limites) && !/INFÉRÉ, question P12-Q2/.test(k.limites)) && /« dorade » = dorade grise : Félix, 31 déc\. 2026, 19 h 44/.test(lire("docs/SPEC-MOTEUR-BATEAU.md")));
  t("P12-E02 : calamar, dorade grise et dorade royale jamais notées tant que leurs critères ne sont pas décidés par Félix (aucune note inventée)", ["calmar", "dorade-grise", "dorade-royale"].every((id) => B.especes.some((e) => e.id === id) && !E.ESPECE[id] && !E.especesDeLaZone(zone(), cond(), { especes: [id] }).proposees.length));
  t("T-BAT-11 : total des critères de chaque espèce = 100", E.ESPECES.every((e) => e.criteres.reduce((a, k) => a + k.max, 0) === 100), E.ESPECES.map((e) => `${e.id} ${e.criteres.reduce((a, k) => a + k.max, 0)}`).join(", "));
  t("T-BAT-11 : aucun critère « proies » ni « saison » (la saison n'agit que par la présence, PT9-10)", E.ESPECES.every((e) => e.criteres.every((k) => !/proie|saison/i.test(`${k.cle} ${k.nom}`))));
  t("T-BAT-11 : poids de la spécification (§ 4), espèce par espèce", E.ESPECES.map((e) => e.criteres.map((k) => k.max).join("+")).join(" ; ") === "30+20+20+15+15 ; 47+27+26 ; 31+31+23+15 ; 30+25+20+15+10 ; 44+31+13+12 ; 64+36");
  t("T-BAT-11 : chaque critère porte un niveau de preuve de 1 à 5, et chaque espèce celui de sa présence", E.ESPECES.every((e) => [1, 2, 3, 4, 5].includes(e.niveauPresence) && e.criteres.every((k) => [1, 2, 3, 4, 5].includes(k.niveau))));
}
// ——— T-BAT-10 : donnée inconnue = plage entière ; jamais de hausse ; avantage du multi-espèces ———
{
  const lj = E.ESPECE["lieu-jaune"], sp = E.ESPECE["saint-pierre"];
  const plein = E.favorabiliteEspece(lj, zone({ profondeurM: 60 }), cond({ dateISO: "2026-07-15" })), trou = E.favorabiliteEspece(lj, zone({ profondeurM: 60 }), cond({ courant: [null, "etabli", "etabli"] }));
  t("T-BAT-10 : critère inconnu = toute sa plage (fourchette), jamais retiré du calcul", plein.nombre != null && trou.nombre == null && trou.min <= plein.nombre && trou.max >= plein.nombre && trou.max - trou.min === 20, JSON.stringify([plein, trou].map((x) => [x.min, x.max])));
  t("T-BAT-10 : une donnée manquante ne fait jamais monter la note (borne basse ≤ note connue, quelle que soit la valeur cachée)", ["etabli", "etale", "fort"].every((k) => { const v = E.favorabiliteEspece(lj, zone({ profondeurM: 60 }), cond({ courant: [k, k, k] })).nombre; return v != null && trou.min <= v && v <= trou.max; }));
  const moitie = E.favorabiliteEspece(sp, zone({ profondeurM: null }), cond());
  t("T-BAT-10 : moins de la moitié des maximums connus → pas de note, raison dite", moitie.min === null && moitie.nombre === null && /moins de la moitié/.test(moitie.raison ?? ""));
  t("T-BAT-10 : présence inconnue → plage entière 0,3 à 1 (saint-pierre)", (() => { const f = E.favorabiliteEspece(sp, zone({ profondeurM: 100 }), cond()); return f.presence === null && f.nombre === null && f.min === Math.round(f.max * 0.3); })());
  const z = zone({ profondeurM: 25 }), c = cond(), seul = E.especesDeLaZone(z, c, { especes: ["vieille"] }), deux = E.especesDeLaZone(z, c, { especes: ["vieille", "maquereau"] });
  const tous = E.especesDeLaZone(z, c), trouAj = E.especesDeLaZone(z, cond({ eauC: null }), { especes: ["vieille", "maquereau"] });
  t("T-BAT-10 : la réponse de la zone suit la meilleure espèce proposée", tous.reponse?.note === Math.max(...tous.proposees.map((x) => x.min ?? -1)));
  t("T-BAT-10 : ajouter une espèce ne fait jamais baisser la zone, avec ou sans donnée manquante", [["vieille"], ["maquereau"], ["saint-pierre"], ["bar"]].every((l) => E.ESPECES.every((e) => {
    for (const cc of [c, cond({ eauC: null }), cond({ courant: null }), cond({ lumiere: null })]) { const a = E.especesDeLaZone(z, cc, { especes: l }).reponse?.note ?? -1, b = E.especesDeLaZone(z, cc, { especes: [...l, e.id] }).reponse?.note ?? -1; if (b < a) return false; } return true; })), JSON.stringify([seul.reponse, deux.reponse, trouAj.reponse]));
  t("T-BAT-10 : espèce proposée avec une fourchette : la zone prend sa borne basse", (() => { const r = E.especesDeLaZone(zone({ profondeurM: 100 }), cond(), { especes: ["saint-pierre"] }); return r.reponse?.fourchette === true && r.reponse.note === r.proposees[0].min; })());
}
// ——— Scénarios B8 à B10, B12 à B14 (avec les B1 à B7, B11, B15, B16 plus haut : T-BAT-04) ———
{
  const b8 = E.especesDeLaZone(zone({ fond: "epave", profondeurM: 60 }), cond({ dateISO: "2026-03-15" }));
  t("B8 : lieu jaune le 15 mars → espèce non proposée, raison réglementaire, jamais en relâcher", !b8.proposees.some((x) => x.id === "lieu-jaune") && b8.nonProposees.some((x) => x.id === "lieu-jaune" && /fermée du 1er janvier au 30 avril, relâcher compris/.test(x.raison)));
  t("B8 : lieu jaune proposé dès le 1er mai, fermé jusqu'au 30 avril inclus (bornes exactes)", E.especesDeLaZone(zone(), cond({ dateISO: "2026-05-01" })).proposees.some((x) => x.id === "lieu-jaune") && !E.especesDeLaZone(zone(), cond({ dateISO: "2026-04-30" })).proposees.some((x) => x.id === "lieu-jaune") && !E.especesDeLaZone(zone(), cond({ dateISO: "2027-01-01" })).proposees.some((x) => x.id === "lieu-jaune"));
  const maq = E.ESPECE.maquereau;
  t("B9 : maquereau en janvier → présence faible ; en juillet, eau à 16 °C → forte", maq.presence(zone(), cond({ dateISO: "2026-01-15", eauC: 10 })) === 0.3 && maq.presence(zone(), cond({ dateISO: "2026-07-15", eauC: 16 })) === 1);
  const vj = E.favorabiliteEspece(E.ESPECE.vieille, zone(), cond({ lumiere: ["jour", "jour", "jour"] })), vn = E.favorabiliteEspece(E.ESPECE.vieille, zone(), cond({ lumiere: ["nuit", "nuit", "nuit"] }));
  t("B10 : vieille de nuit → Favorabilité basse (lumière : 31 points perdus)", vn.nombre != null && vj.nombre != null && vj.nombre - vn.nombre >= 31 * 0.9, `${vj.nombre} / ${vn.nombre}`);
  const zs = [{ id: "a", etat: "SAFE", note: 60, tempsMin: 20, confiance: 90 }, { id: "b", etat: "SAFE", note: 60, tempsMin: 20, confiance: 20 }];
  const r1 = R.classerZones(zs), r2 = R.classerZones(zs.map((x) => ({ ...x, confiance: 100 - x.confiance })));
  t("B12 : deux zones qui ne diffèrent que par la confiance → même rang", r1.sures.map((x) => x.id).join() === r2.sures.map((x) => x.id).join() && r1.sures.map((x) => x.id).join() === "a,b");
  const sans = E.especesDeLaZone(zone({ profondeurM: 80, lat: 47.9 }), cond()), pris = E.especesDeLaZone(zone({ profondeurM: 80, lat: 47.9 }), cond(), { contexte: { especesPrises: ["lieu-noir"] } }), ajoute = E.especesDeLaZone(zone({ profondeurM: 80 }), cond(), { contexte: { especesAjoutees: ["lieu-noir"] } });
  t("B13 : lieu noir au sud de Brest, sans sortie qui en a pris → non proposé (raison dite) ; proposé si pris ou ajouté (À DÉCIDER, P12-Q4)", !sans.proposees.some((x) => x.id === "lieu-noir") && sans.nonProposees.some((x) => x.id === "lieu-noir" && /tes sorties/.test(x.raison)) && pris.proposees.some((x) => x.id === "lieu-noir") && ajoute.proposees.some((x) => x.id === "lieu-noir"));
  const s = (n, p) => Array.from({ length: n }, (_, i) => ({ zoneId: "z", complete: true, prises: { vieille: i < p ? 1 : 0 } }));
  t("B14 : 4 sorties, ou 5 dont 1 seule avec prise → pas d'ajustement ; 5 dont 2 → ajustement possible", !R.ajustementPossible(s(4, 4), "z", "vieille") && !R.ajustementPossible(s(5, 1), "z", "vieille") && R.ajustementPossible(s(5, 2), "z", "vieille") && !R.ajustementPossible(s(5, 2), "autre", "vieille"));
  t("B14 : seuil de l'ajustement identique à celui du BORD (5 sorties dont 2 avec prise)", R.AJUSTEMENT_SEUIL.sorties === AJUSTEMENT.sorties && R.AJUSTEMENT_SEUIL.avecPrise === AJUSTEMENT.avecPrise);
  t("B11 bis : conditions de pêche parfaites et force 7 → non recommandé, la note ne compense rien", (() => { const c7 = cond({ rafalesMs: ms(7) }); return S.securite(c7, C).etat === "DANGER" && (E.especesDeLaZone(zone(), c7).reponse?.note ?? -1) > 0 && R.classerZones([{ id: "z", etat: S.securite(c7, C).etat, note: 99, tempsMin: 5 }]).sures.length === 0; })());
}
// ——— P12-E04, T-BAT-03, AC-P11-04 : route à part, aucun temps sans profil ni abri ———
{
  const port = { lat: 48.38, lon: -4.49 }, profil = { categorie: "C", armement: "cotier", port, vitesseNoeuds: 15, tempsMaxMin: 30 };
  const pres = { lat: 48.33, lon: -4.55 }, loin = { lat: 48.05, lon: -4.75 };
  t("AC-P11-04 : aucun temps de route sans profil, sans port ou sans vitesse", R.tempsDeRoute(pres, null) === null && R.tempsDeRoute(pres, { ...profil, port: null }) === null && R.tempsDeRoute(pres, { ...profil, vitesseNoeuds: null }) === null && R.tempsDeRoute(pres, { ...profil, vitesseNoeuds: 0 }) === null);
  t("T-BAT-03 : temps de route à la vitesse du profil (minimum à vol d'oiseau)", Math.abs(R.tempsDeRoute(loin, profil) - Math.round((R.distanceMilles(port, loin) / 15) * 60)) === 0 && R.tempsDeRoute(loin, profil) > 30 && R.tempsDeRoute(pres, profil) < 30);
  const zs = [{ id: "pres", etat: "SAFE", note: 40, tempsMin: R.tempsDeRoute(pres, profil) }, { id: "loin", etat: "SAFE", note: 90, tempsMin: R.tempsDeRoute(loin, profil) }, { id: "danger", etat: "DANGER", note: 95, tempsMin: 5 }, { id: "averif", etat: "CAUTION", note: 70, tempsMin: 10 }];
  const r = R.classerZones(zs, { tempsMaxMin: profil.tempsMaxMin });
  t("T-BAT-03 : zone au-delà du temps maximal gardée dans « Plus loin » avec son temps, jamais classée avec les autres", r.plusLoin.map((x) => x.id).join() === "loin" && r.plusLoin[0].tempsMin > 30 && !r.sures.some((x) => x.id === "loin") && !r.aVerifier.some((x) => x.id === "loin"));
  t("T-BAT-03 : une zone non recommandée n'est jamais classée ; « à vérifier » à part des zones sans alerte", r.nonRecommandees.map((x) => x.id).join() === "danger" && r.sures.map((x) => x.id).join() === "pres" && r.aVerifier.map((x) => x.id).join() === "averif");
  t("AC-P11-01 : sans bateau (aucun verdict), aucune zone classée", R.classerZones(zs.map((x) => ({ ...x, etat: null }))).sansVerdict.length === zs.length && R.classerZones(zs.map((x) => ({ ...x, etat: null }))).sures.length === 0);
  t("SEC_ARMEMENT : distance au plus proche abri choisi ; sans port ni abri, inconnue", Math.abs(R.distanceAbri(loin, { ...profil, abris: [{ lat: 48.06, lon: -4.75 }] }) - R.distanceMilles({ lat: 48.06, lon: -4.75 }, loin)) < 1e-9 && R.distanceAbri(loin, { categorie: "C", armement: "cotier" }) === null);
}
// ——— P12-D01, T-BAT-08 (moteur) : bateau de la sortie ———
{
  const profil = { categorie: "C", armement: "cotier" };
  t("T-BAT-08 : profil enregistré → bateau de la sortie", R.bateauDeSortie({ profil })?.origine === "profil" && R.bateauDeSortie({ profil })?.bateau.categorie === "C");
  t("T-BAT-08 : saisie pour cette sortie → l'emporte sur le profil ; enregistrement seulement si demandé", R.bateauDeSortie({ profil, saisie: { categorie: "D", armement: "basique" } })?.bateau.categorie === "D" && R.bateauDeSortie({ profil, saisie: { categorie: "D", armement: "basique" } })?.aEnregistrer === null && R.bateauDeSortie({ saisie: { categorie: "D", armement: "basique", enregistrer: true } })?.aEnregistrer?.categorie === "D");
  t("T-BAT-08, AC-P11-01 : ni profil ni saisie (ou saisie invalide) → aucun bateau, aucun verdict", R.bateauDeSortie({}) === null && R.bateauDeSortie({ saisie: { categorie: "Z", armement: "cotier" } }) === null && S.securite(calme(), R.bateauDeSortie({})?.bateau).etat === null);
  t("T-BAT-08 : les deux chemins mènent au même verdict pour le même bateau", S.securite(calme(), R.bateauDeSortie({ profil })?.bateau).etat === S.securite(calme(), R.bateauDeSortie({ saisie: profil })?.bateau).etat && S.securite(calme(), R.bateauDeSortie({ profil })?.bateau).etat === "SAFE");
}
// ——— P12-E03, T-BAT-12 : Confiance, six dimensions du BORD et leur minimum ———
{
  t("T-BAT-12 : les six dimensions du BORD, dans le même ordre", JSON.stringify(Q.DIMENSIONS) === JSON.stringify(DIM_BORD));
  const cas = [{ ageMin: 60, joursAvant: 0 }, { ageMin: 400, joursAvant: 1 }, { ageMin: 800, joursAvant: 2 }, { ageMin: null, joursAvant: 0 }, { ageMin: 60, joursAvant: 5 }];
  t("T-BAT-12 : « données » calculée comme au BORD", cas.every((x) => Q.dimDonnees(x) === CB.dimDonnees(x)));
  t("T-BAT-12 : une prévision inconnue donne 0 à « données » (jamais 60)", Q.dimDonnees({ ageMin: null, joursAvant: 0 }) === 0 && Q.confianceEspece({ connue: 1, criteres: [{ max: 100, niveau: 1 }], id: "vieille" }, { niveauPresence: 1 }, { fond: "roche", profondeurM: 10 }, { ageMin: null, joursAvant: 0 }).score === 0);
  const acc = [{}, { ecartBeaufort: 0, ecartSecteurs: 0, force: 3 }, { ecartBeaufort: 1, ecartSecteurs: 2, force: 4 }, { ecartBeaufort: 2, ecartSecteurs: null, force: 4 }, { ecartBeaufort: 0, force: 1 }];
  t("T-BAT-12 : accord du vent et couverture calculés comme au BORD", acc.every((x) => Q.dimAccordVent(x) === CB.dimAccord(x)) && [0, 0.33, 0.5, 1, null].every((p) => Q.dimCouverture(p) === CB.dimCouverture(p)));
  const crit = [{ cle: "a", max: 30, niveau: 2 }, { cle: "b", max: 70, niveau: 5 }];
  t("T-BAT-12 : preuves des règles calculées comme au BORD (niveaux pondérés par les maximums, présence)", Q.dimPreuvesRegles(crit, 3) === CB.dimPreuvesRegles(crit.map((c) => ({ ...c, cle: c.cle })), { a: 2, b: 5, presence: 3 }));
  const dims = { donnees: 100, couverture: 80, accord: 50, preuvesRegles: 40, preuvesPoste: 30, domaine: 100 }, q = Q.confiance(dims), qb = CB.confiance(dims);
  t("T-BAT-12 : Confiance = minimum des six, dimension limitante et deuxième nommées, comme au BORD", q.score === 30 && q.limitante.dimension === "preuvesPoste" && q.deuxieme.dimension === "preuvesRegles" && q.score === qb.score && q.limitante.nom === qb.limitante.nom && q.deuxieme.nom === qb.deuxieme.nom && q.niveau === qb.niveau);
  t("T-BAT-12 : accord = le plus bas du vent et des vagues", Q.confianceEspece({ connue: 1, criteres: [{ max: 100, niveau: 1 }], id: "vieille" }, { niveauPresence: 1 }, { fond: "roche", profondeurM: 10 }, { ageMin: 60, joursAvant: 0, ventAccord: { ecartBeaufort: 0, ecartSecteurs: 0, force: 3 }, ecartVaguesM: 0.6 }).dims.accord === 0);
  t("T-BAT-12 : saint-pierre et lieu noir partent bas aux preuves du poste", Q.dimPreuvesPoste({ fond: "roche", profondeurM: 80 }, "saint-pierre") <= 30 && Q.dimPreuvesPoste({ fond: "roche", profondeurM: 80 }, "lieu-noir") <= 30 && Q.dimPreuvesPoste({ fond: "roche", profondeurM: 80 }, "vieille") > 30);
}
// ——— P12-D02, T-MET-01, MET-02 : données marines et météo d'une zone ———
{
  const t0 = Date.UTC(2026, 6, 15, 5), h = (n) => Array.from({ length: n }, (_, i) => t0 / 1000 + i * 3600);
  const col = (v) => Array(8).fill(v);
  const prev = (x = {}) => ({ hourly: { time: h(8), wind_speed_10m_meteofrance_seamless: col(3), wind_speed_10m_ecmwf_ifs025: col(4), wind_gusts_10m_meteofrance_seamless: col(5), wind_gusts_10m_ecmwf_ifs025: col(6),
    visibility_meteofrance_seamless: col(null), visibility_ecmwf_ifs025: col(20000), weather_code_meteofrance_seamless: col(3), weather_code_ecmwf_ifs025: col(2), ...x } });
  const mar = (x = {}) => ({ hourly: { time: h(8), wave_height_meteofrance_wave: col(0.4), wave_height_ecmwf_wam025: col(0.6), wave_peak_period_meteofrance_wave: col(9), wave_peak_period_ecmwf_wam025: col(8),
    wave_period_meteofrance_wave: col(6), wave_period_ecmwf_wam025: col(5), sea_surface_temperature_meteofrance_wave: col(16), sea_surface_temperature_ecmwf_wam025: col(null), ...x } });
  const o = (x = {}) => ({ prevision: prev(), marine: mar(), debutMs: t0 + 3.6e6, finMs: t0 + 4 * 3.6e6, recueMs: t0, maintenantMs: t0 + 30 * 6e4, ...x });
  const c = DM.creneauDe(o());
  t("MET-02 : adresses BATEAU : hauteur, période et période de pic des vagues, aux mêmes points que le vent ; visibilité et code temps", /wave_height,wave_period,wave_peak_period/.test(DM.url.marine([{ lat: 48.3, lon: -4.5 }])) && /models=meteofrance_wave,ecmwf_wam025/.test(DM.url.marine([{ lat: 48.3, lon: -4.5 }])) && /wave_direction/.test(DM.url.marine([{ lat: 48.3, lon: -4.5 }])) && /visibility,weather_code,cape/.test(DM.url.prevision([{ lat: 48.3, lon: -4.5 }])) && DM.url.marine([{ lat: 48.3, lon: -4.5 }]).includes("latitude=48.30&longitude=-4.50") && DM.url.prevision([{ lat: 48.3, lon: -4.5 }]).includes("latitude=48.30&longitude=-4.50"));
  t("P12-D02 : trois heures du créneau, rafales et vent au plus fort des deux modèles, vagues au plus haut, visibilité au plus bas", c.rafalesMs.length === 3 && c.rafalesMs.every((x) => x === 6) && c.ventMs.every((x) => x === 4) && c.hm0M.every((x) => x === 0.6) && c.periodePicS.every((x) => x === 8) && c.visibiliteM.every((x) => x === 20000) && c.couvreCreneau && c.ageMin === 30 && c.eauC === 16, JSON.stringify(c));
  t("P12-D02 : écarts entre modèles rendus pour la Confiance (rafales 1 m/s soit 1 Beaufort, direction inconnue, vagues 0,2 m)", c.accord.ecartRafalesMs === 1 && c.accord.ecartBeaufort === 1 && c.accord.ecartSecteurs === null && Math.abs(c.accord.ecartVaguesM - 0.2) < 1e-9);
  t("P12-D02, SEC-02 : valeur hors bornes ou absente → inconnue, jamais neutre ; la sécurité dit « à vérifier »", (() => { const x = DM.creneauDe(o({ prevision: prev({ wind_gusts_10m_meteofrance_seamless: col(500), wind_gusts_10m_ecmwf_ifs025: col(null), wind_speed_10m_meteofrance_seamless: col(null), wind_speed_10m_ecmwf_ifs025: col(-1) }) })); return x.rafalesMs.every((v) => v === null) && x.ventMs.every((v) => v === null) && AV.has(S.securite(x, C).etat); })());
  t("P12-D02 : code d'orage (95, 96, 99) à une heure → orage ; aucun code → orage inconnu (jamais au vert)", DM.creneauDe(o({ prevision: prev({ weather_code_ecmwf_ifs025: [2, 2, 95, 2, 2, 2, 2, 2] }) })).orage.some((x) => x === true) && DM.creneauDe(o({ prevision: prev({ weather_code_meteofrance_seamless: col(null), weather_code_ecmwf_ifs025: col(null) }) })).orage.every((x) => x === null) && S.regleOrage(DM.creneauDe(o({ prevision: prev({ weather_code_meteofrance_seamless: col(null), weather_code_ecmwf_ifs025: col(null) }) }))).some((r) => r.etat === "INSUFFICIENT_DATA"));
  t("SEC_DONNEES : créneau hors de la prévision → ne couvre pas ; réception inconnue → âge inconnu", DM.creneauDe(o({ finMs: t0 + 20 * 3.6e6 })).couvreCreneau === false && DM.creneauDe(o({ recueMs: null })).ageMin === null && AV.has(S.securite(DM.creneauDe(o({ recueMs: null })), C).etat));
  t("P12-D02 : heures non croissantes → réponse refusée, rien de lu", DM.creneauDe(o({ marine: mar({ time: [...h(8)].reverse() }) })).hm0M.length === 0 && DM.creneauDe(o({ marine: mar({ time: [...h(8)].reverse() }) })).couvreCreneau === false);
  t("P12-D02 : créneau calme bien lu → sécurité sans alerte de données (vent, mer, visibilité, orage connus)", (() => { const x = { ...DM.creneauDe(o()), distanceAbriMilles: 1, raz: false, bmsEnCours: false, retourApresCoucher: false, cotiere: false }; return S.securite(x, C).raisons.filter((r) => r.inconnue).length === 0; })(), JSON.stringify(S.securite({ ...DM.creneauDe(o()), distanceAbriMilles: 1, raz: false, bmsEnCours: false, retourApresCoucher: false, cotiere: false }, C).raisons));
}

// ——— Entrée du moteur : une sortie, tes zones ———
{
  const profil = { categorie: "C", armement: "cotier", port: { lat: 48.38, lon: -4.49 }, vitesseNoeuds: 15, tempsMaxMin: 30 };
  const zs = [{ id: "roche", nom: "Roche", lat: 48.35, lon: -4.52, fond: "roche", profondeurM: 20 }, { id: "large", nom: "Large", lat: 48.0, lon: -4.9, fond: "epave", profondeurM: 60 }];
  const cr = (x = {}) => () => cond({ distanceAbriMilles: undefined, ...x });
  const sans = evaluerSortie({ zones: zs, creneauDe: cr() });
  t("AC-P11-01 : sortie sans bateau → aucun verdict, aucune zone classée", sans.verdict === null && sans.bateau === null && sans.sures.length === 0 && sans.sansVerdict.length === 2);
  const ok = evaluerSortie({ profil, zones: zs, creneauDe: cr() });
  t("BATEAU : zone proche sans alerte → sortie possible ; zone au-delà de 30 min → « Plus loin » (et au-delà de l'armement : non recommandée)", ok.verdict === "possible" && ok.sures.some((z) => z.id === "roche") && !ok.sures.some((z) => z.id === "large"), JSON.stringify({ v: ok.verdict, s: ok.sures.map((z) => z.id), l: ok.plusLoin.map((z) => z.id), n: ok.nonRecommandees.map((z) => z.id) }));
  t("BATEAU : la distance d'un abri vient du profil (port) : zone à plus de 6 milles en armement côtier → non recommandée", ok.nonRecommandees.some((z) => z.id === "large" && z.securite.raisons.some((r) => r.regle === "SEC_ARMEMENT" && r.etat === "DANGER")));
  const f7 = evaluerSortie({ profil, zones: zs, creneauDe: cr({ rafalesMs: ms(7) }) });
  t("B11 ter : force 7 partout → sortie non recommandée, aucune zone classée, quelle que soit la note", f7.verdict === "non-recommandee" && f7.sures.length + f7.aVerifier.length + f7.plusLoin.length === 0);
  t("BATEAU : chaque espèce proposée porte sa Confiance (six dimensions, limitante nommée), jamais lue par le classement", ok.sures.every((z) => z.especes.every((e) => typeof e.confiance.score === "number" && e.confiance.limitante.nom)) && ok.rappels.length >= 3);
}

// ——— Revue croisée R2 (31 déc. 2026, relecteur qui n'a pas écrit le moteur) : chaque constat a son contrôle ———
{
  const profil = { categorie: "C", armement: "cotier", port: { lat: 48.38, lon: -4.49 }, vitesseNoeuds: 15, tempsMaxMin: 30 };
  const z0 = { id: "r", nom: "R", lat: 48.36, lon: -4.5, fond: "roche", profondeurM: 20 };
  const ev = (zs, x = {}, o = {}) => evaluerSortie({ profil, zones: zs, creneauDe: () => cond({ distanceAbriMilles: undefined, ...x }), ...o });
  t("R2-1 : zone de raz → SEC_RAZ jugée par l'entrée du moteur (jamais au vert sans courant connu)", ev([{ ...z0, raz: true }]).sures.length === 0 && ev([{ ...z0, raz: true }]).verdict !== "possible");
  t("R2-1 : profondeur de la zone lue par la sécurité (5 m, Hm0 1 m, 9 s, au large : × 1,25 → mer agitée, à vérifier)", (() => { const r = ev([{ ...z0, profondeurM: 5 }], { hm0M: [1, 1, 1], periodePicS: [9, 9, 9], cotiere: false }); return r.sures.length === 0 && r.aVerifier.some((z) => z.securite.raisons.some((x) => x.regle === "SEC_MER")); })());
  t("R2-2 : saisie incomplète (catégorie sans armement) → aucun bateau, jamais le profil à sa place", R.bateauDeSortie({ profil: { categorie: "C", armement: "hauturier" }, saisie: { categorie: "D" } }) === null && evaluerSortie({ profil: { ...profil, armement: "hauturier" }, saisie: { categorie: "D" }, zones: [z0], creneauDe: () => cond({ hm0M: [0.6, 0.6, 0.6] }) }).verdict === null);
  t("R2-3 : rappels de la sortie toujours rendus, même sans zone ; BMS non lu sur une zone (pas la première) → rappel BMS", evaluerSortie({ profil, zones: [], creneauDe: () => cond() }).rappels.length >= 3
    && evaluerSortie({ profil, zones: [z0, { ...z0, id: "b" }], creneauDe: (z) => cond({ bmsEnCours: z.id === "b" ? null : false }) }).rappels.some((r) => /BMS non lu/.test(r)));
  t("R2-6 : directions du vent et des vagues rendues heure par heure ; énergie convective lue pour information", (() => { const t0 = Date.UTC(2026, 6, 15, 5), h = Array.from({ length: 4 }, (_, i) => t0 / 1000 + i * 3600), x = DM.creneauDe({ prevision: { hourly: { time: h, wind_direction_10m_meteofrance_seamless: [270, 270, 280, 280], cape_meteofrance_seamless: [10, 20, 30, 40] } }, marine: { hourly: { time: h, wave_direction_meteofrance_wave: [250, 250, 260, 260] } }, debutMs: t0, finMs: t0 + 2 * 3.6e6, recueMs: t0, maintenantMs: t0 }); return x.ventDirDeg.join() === "270,270" && x.vaguesDirDeg.join() === "250,250" && x.capeJkg.join() === "10,20"; })());
  t("R2-7 : accord du vent comme au BORD : secteurs de 22,5° (60° → 3), force du vent moyen de chaque modèle, force du principal", DM.secteurs(0, 60) === 3 && DM.secteurs(350, 10) === 1 && (() => { const t0 = Date.UTC(2026, 6, 15, 5), h = Array.from({ length: 3 }, (_, i) => t0 / 1000 + i * 3600), x = DM.creneauDe({ prevision: { hourly: { time: h, wind_speed_10m_meteofrance_seamless: [3, 3, 3], wind_speed_10m_ecmwf_ifs025: [6, 6, 6], wind_gusts_10m_meteofrance_seamless: [20, 20, 20], wind_gusts_10m_ecmwf_ifs025: [20, 20, 20], wind_direction_10m_meteofrance_seamless: [0, 0, 0], wind_direction_10m_ecmwf_ifs025: [60, 60, 60] } }, marine: null, debutMs: t0, finMs: t0 + 3 * 3.6e6, recueMs: t0, maintenantMs: t0 }); return x.accord.ecartBeaufort === 2 && x.accord.ecartSecteurs === 3 && x.accord.force === 2; })());
  t("R2-8 : date du créneau inconnue ou illisible → aucune espèce proposée (réglementation invérifiable), présence inconnue", [undefined, null, "", "2026-13-01", "2026-02-30"].every((d) => { const r = E.especesDeLaZone(zone(), cond({ dateISO: d })); return r.proposees.length === 0 && r.nonProposees.every((x) => /date inconnue/.test(x.raison)) && r.reponse === null; }) && E.favorabiliteEspece(E.ESPECE.maquereau, zone(), cond({ dateISO: null })).presence === null);
  t("R2-8 : la date vient du créneau (donnees.js) : date locale du début", DM.creneauDe({ prevision: null, marine: null, debutMs: Date.UTC(2026, 6, 15, 5), finMs: Date.UTC(2026, 6, 15, 8), recueMs: null, maintenantMs: 0 }).dateISO === "2026-07-15");
  t("R2-11 : date locale (Europe/Paris) : 31 déc. 23 h 30 UTC est le 1er janvier → lieu jaune fermé", DM.dateLocale(Date.UTC(2026, 11, 31, 23, 30)) === "2027-01-01" && !E.especesDeLaZone(zone(), cond({ dateISO: DM.dateLocale(Date.UTC(2026, 11, 31, 23, 30)) })).proposees.some((x) => x.id === "lieu-jaune"));
  t("R2-9 : réglementation lue pour 2026 ; en 2027, rappels « non vérifiée », la fermeture du lieu jaune reste appliquée", (() => { const j = E.especesDeLaZone(zone(), cond({ dateISO: "2027-06-01" })); return E.ANNEE_REGLEMENTATION === 2026 && j.proposees.every((x) => x.rappels.some((r) => /2027 non vérifiée/.test(r))) && !E.especesDeLaZone(zone(), cond({ dateISO: "2027-03-01" })).proposees.some((x) => x.id === "lieu-jaune") && E.especesDeLaZone(zone(), cond({ dateISO: "2026-06-01" })).proposees.every((x) => !x.rappels.some((r) => /non vérifiée/.test(r))); })());
  t("R2-10 : bar, latitude inconnue → régime non deviné (3 au nord, 2 au sud) ; en février, relâcher seul par prudence", E.especesDeLaZone(zone({ lat: null }), cond()).proposees.find((x) => x.id === "bar")?.rappels.some((r) => /position de la zone inconnue/.test(r)) && E.especesDeLaZone(zone({ lat: null }), cond({ dateISO: "2026-02-15" })).proposees.find((x) => x.id === "bar")?.rappels.some((r) => /relâcher seul/.test(r)));
  t("R2-12 : échéance inconnue → « données » à 0, jamais « aujourd'hui » par défaut", ev([z0]).sures.concat(ev([z0]).aVerifier).every((z) => z.especes.every((e) => e.confiance.dims.donnees === 0)) && ev([z0], {}, { joursAvant: 0 }).sures.some((z) => z.especes.some((e) => e.confiance.dims.donnees === 100)));
  t("R2-13 : domaine : eau inconnue → 60, eau au-dessus de 19 °C → 60 ; la dimension limitante dit sa raison", (() => { const f = { connue: 1, criteres: [{ max: 100, niveau: 1 }], id: "vieille" }, b = { niveauPresence: 1 }, zz = { fond: "roche", profondeurM: 10 }, p = { ageMin: 60, joursAvant: 0, ventAccord: { ecartBeaufort: 0, ecartSecteurs: 0, force: 3 }, ecartVaguesM: 0.1 };
    const a = Q.confianceEspece(f, b, zz, { ...p, eauC: null }), c = Q.confianceEspece(f, b, zz, { ...p, eauC: 21 }), d = Q.confianceEspece(f, b, zz, { ...p, eauC: 15 });
    return a.dims.domaine === 60 && c.dims.domaine === 60 && d.dims.domaine === 100 && a.limitante.raisons.length > 0 && Q.confianceEspece(f, b, zz, { ageMin: null, joursAvant: 0, eauC: 15 }).limitante.raisons.length > 0; })());
  t("R2-14 : lectures écrites dans LECTURES (maquereau hors couche, vieille hors plage, présences)", E.LECTURES.maquereauHorsCouche === 0.5 && E.LECTURES.vieilleHorsPlage === 0.5 && E.LECTURES.presence.maquereauEauFroide === 0.6 && E.ESPECE.maquereau.presence(zone(), cond({ eauC: 10 })) === E.LECTURES.presence.maquereauEauFroide && E.ESPECE["lieu-noir"].presence(zone(), cond({ dateISO: "2026-01-10" })) === E.LECTURES.presence.lieuNoirHiver);
  t("R2-15 : sortie dont la complétude est inconnue → jamais comptée pour l'ajustement", !R.ajustementPossible(Array.from({ length: 6 }, () => ({ zoneId: "z", prises: { vieille: 1 } })), "z", "vieille"));
  t("R2-17 : zone sans alerte seulement « Plus loin » → « possible plus loin », jamais « possible »", (() => { const r = evaluerSortie({ profil: { ...profil, armement: "semi-hauturier" }, zones: [{ ...z0, id: "loin", lat: 48.05, lon: -4.75 }], creneauDe: () => cond({ distanceAbriMilles: undefined }) }); return r.verdict === "possible-plus-loin" && r.plusLoin.length === 1; })());
  t("R2-18 : la zone rend sa fourchette (borne basse et borne haute)", (() => { const r = ev([{ ...z0, profondeurM: null }]); const z = [...r.sures, ...r.aVerifier][0]; return !!z && z.note != null && z.noteMax != null && z.noteMax >= z.note; })());
  t("R2-19 : zone non recommandée → aucune note rendue", ev([z0], { rafalesMs: ms(7) }).nonRecommandees.every((z) => z.note === null && z.noteMax === null) && ev([z0], { rafalesMs: ms(7) }).nonRecommandees.length === 1);
  t("R2-20 : temps maximal choisi mais temps de la zone inconnu → à part, jamais classée avec les zones à portée ; zone sans note au-delà → « Plus loin »", (() => { const r = R.classerZones([{ id: "x", etat: "SAFE", note: 50, tempsMin: null }, { id: "y", etat: "SAFE", note: null, tempsMin: 90 }], { tempsMaxMin: 30 }); return r.tempsInconnu.map((z) => z.id).join() === "x" && r.sures.length === 0 && r.plusLoin.map((z) => z.id).join() === "y" && r.sansNote.length === 0; })());
}

// ——— P12-D03, T-MIG-01, BAT-01, BAT-02 : données BATEAU de la V2 reprises sans perte, en lecture seule ———
{
  const spotsV2 = [{ id: "b-abc123", name: "Épave du Moulin", lat: 48.31, lon: -4.6, type: "epave", depth: 32, notes: "n", createdAt: 1, updatedAt: 2 },
    { id: "b-def456", name: "Chenal", lat: 48.3, lon: -4.55, type: "chenal", depth: null, updatedAt: 3 }, { id: "b-ghi789", deleted: true, updatedAt: 4 }, { id: "mauvais", name: "x" }];
  const tripsV2 = [{ id: "t-aaa111", spotId: "b-abc123", date: "2026-07-01", start: "07:00", end: "11:00", catches: [{ sp: "lieu-jaune", n: 2, size: 45, kept: true }, { sp: "lieu-jaune", n: 1 }, { sp: "calmar", n: 3 }], tech: ["jig"], cond: { wind: 4, at: 5 }, updatedAt: 6 },
    { id: "t-bbb222", spotId: "b-def456", date: "2026-07-02", start: "08:00", end: "09:00", catches: [], updatedAt: 7 }];
  const garde = { [MIG.OFF_SPOTS_KEY]: JSON.stringify(spotsV2), [MIG.OFF_TRIPS_KEY]: JSON.stringify(tripsV2) }, avant = JSON.stringify(garde);
  const r = MIG.reprendreV2((k) => garde[k] ?? null, V2);
  t("T-MIG-01 : clés de la V2 identiques", MIG.OFF_SPOTS_KEY === V2.OFF_SPOTS_KEY && MIG.OFF_TRIPS_KEY === V2.OFF_TRIPS_KEY);
  t("T-MIG-01, BAT-01 : chaque spot bateau vivant repris (nom, position, profondeur, fond), la fiche V2 jointe telle quelle", r.zones.length === 2 && r.zones[0].nom === "Épave du Moulin" && r.zones[0].fond === "epave" && r.zones[0].profondeurM === 32 && r.zones[0].v2.notes === "n" && r.zones[1].fond === null);
  t("T-MIG-01, BAT-02 : sorties et prises reprises (par espèce, quantités additionnées), complètes seulement avec leurs conditions", r.sorties.length === 2 && r.sorties[0].prises["lieu-jaune"] === 3 && r.sorties[0].prises.calmar === 3 && r.sorties[0].complete === true && r.sorties[1].complete === false && r.sorties[0].v2.tech.join() === "jig");
  t("T-MIG-01 : espèces déjà prises connues (lieu noir proposé seulement s'il l'a été, P12-Q4) ; fiches illisibles comptées, jamais corrigées en silence", r.especesPrises.join() === "calmar,lieu-jaune" && r.ecartees.spots === 1 && r.ecartees.sorties === 0);
  t("T-MIG-01 : lecture seule : rien n'est écrit ni supprimé", JSON.stringify(garde) === avant);
  t("T-MIG-01 : stockage vide ou illisible → rien, sans erreur", MIG.reprendreV2(() => null, V2).zones.length === 0 && MIG.reprendreV2(() => "{pas du json", V2).sorties.length === 0);
}

// ——— P12-E05, AC-P11-03 : ni Pertinence, ni note sur 10 ———
{
  const code = fs.readdirSync(path.join(root, "src/bateau/v3")).map((f) => lire(`src/bateau/v3/${f}`)).join("\n");
  t("AC-P11-03 : ni « Pertinence » ni note sur 10 dans le moteur BATEAU V3", !/pertinence|\/\s*10\b|sur 10\b/i.test(code.replace(/\/\/.*|\/\*[\s\S]*?\*\//g, "")));
  t("AC-P11-03 : deux scores seulement : Favorabilité (de 0 à 100, fourchette si besoin) et Confiance", (() => { const f = E.especesDeLaZone(zone(), cond()).proposees; return f.length > 0 && f.every((x) => x.min == null || (x.min >= 0 && x.max <= 100 && x.min <= x.max)) && !f.some((x) => "pertinence" in x); })());
}

// ——— Séparation des modes (PF-20) : le moteur BATEAU n'importe rien du BORD ———
{
  const fichiers = fs.readdirSync(path.join(root, "src/bateau/v3")).filter((f) => f.endsWith(".js"));
  t("BATEAU : src/bateau/v3 n'importe rien de src/bord ni de src/app", fichiers.length > 0 && fichiers.every((f) => !/from\s+["'][^"']*\/(bord|app)\//.test(lire(`src/bateau/v3/${f}`))));
}

// ——— P12-D05, T-MET-01, MET-02 : couche Mer et couche Vent de la Météo BATEAU (src/bateau/v3/mer.js) ———
{
  t("T-MET-01 : sans marque, aucune grille (aucune position inventée)", MER.grilleMer([]) === null && MER.grilleMer([{ lat: NaN, lon: 2 }]) === null);
  const g = MER.grilleMer([{ lat: 48.34, lon: -4.52 }, { lat: 48.1, lon: -4.95 }]);
  t("T-MET-01 : grille régulière autour des marques, 30 points au plus, marques couvertes avec leur marge", !!g && g.points.length > 1 && g.points.length <= MER.POINTS_MER_MAX
    && g.cadre.sud <= 48.1 - MER.MARGE_MER + 1e-9 && g.cadre.nord >= 48.34 + MER.MARGE_MER - 1e-9
    && g.points.every((p, i, l) => i === 0 || Math.abs(Math.abs(p.lat - l[0].lat) / g.pas - Math.round(Math.abs(p.lat - l[0].lat) / g.pas)) < 1e-6), JSON.stringify(g?.pas));
  const proche = MER.grilleMer([{ lat: 48.34, lon: -4.52 }]);
  t("T-MET-01 : une seule marque, pas le plus fin", proche?.pas === MER.PAS_MER[0]);
  const loin = MER.grilleMer([{ lat: 43, lon: -2 }, { lat: 51, lon: 2.5 }]);
  t("T-MET-01 : marques très écartées, grille bornée à 30 points (pas le plus large)", !!loin && loin.points.length <= MER.POINTS_MER_MAX && loin.pas === MER.PAS_MER[MER.PAS_MER.length - 1]);
  t("T-MET-01 (revue R2) : marques très écartées, chacune garde un point de mer à moins d'un pas", !!loin && [{ lat: 43, lon: -2 }, { lat: 51, lon: 2.5 }].every((m) => loin.points.some((p) => Math.abs(p.lat - m.lat) <= loin.pas && Math.abs(p.lon - m.lon) <= loin.pas)));
  const pole = MER.grilleMer([{ lat: 89.99, lon: 0 }]);
  t("T-MET-01 (revue R2) : latitudes de la grille bornées (jamais au-delà de ±90°)", !!pole && pole.points.every((p) => Math.abs(p.lat) <= 90));
  t("CT-60 (BATEAU) : une rafale plus faible que le vent moyen est écartée, jamais écrite", MER.valeursA({ prevision: { hourly: { time: [0], wind_speed_10m_meteofrance_seamless: [10], wind_speed_10m_ecmwf_ifs025: [14], wind_gusts_10m_meteofrance_seamless: [12] } }, marine: null, heureMs: 0, recueMs: 0, maintenantMs: 0 }).rafalesMs === null);
  t("kmEntre : 1° de latitude ≈ 111 km", Math.abs(MER.kmEntre({ lat: 48, lon: -4 }, { lat: 49, lon: -4 }) - 111.2) < 0.5);
  const H = MER.heuresMer(Date.UTC(2026, 6, 1, 9, 40));
  t("T-MET-01 : curseur de l'heure en cours à 48 h, heure par heure", H.length === MER.HEURES_MER + 1 && H[0] === Date.UTC(2026, 6, 1, 9) && H[48] - H[0] === 48 * 3.6e6);
  const T0 = Date.UTC(2026, 6, 1, 9) / 1000, time = [T0, T0 + 3600];
  const prev = { hourly: { time, wind_speed_10m_meteofrance_seamless: [5, null], wind_speed_10m_ecmwf_ifs025: [6, null], wind_gusts_10m_meteofrance_seamless: [8, null], wind_gusts_10m_ecmwf_ifs025: [9, null], wind_direction_10m_meteofrance_seamless: [270, null] } };
  const mar = { hourly: { time, wave_height_meteofrance_wave: [1.2, null], wave_height_ecmwf_wam025: [1.4, 99], wave_period_meteofrance_wave: [9.6, null], wave_direction_meteofrance_wave: [290, null] } };
  const v = MER.valeursA({ prevision: prev, marine: mar, heureMs: T0 * 1000, recueMs: T0 * 1000, maintenantMs: T0 * 1000 });
  t("T-MET-01 : la valeur d'un point est lue comme la sécurité la lit (au plus fort des deux modèles)", v.ventMs === 6 && v.rafalesMs === 9 && v.vaguesM === 1.4 && v.periodeS === 9.6 && v.ventDe === 270 && v.vaguesDe === 290, JSON.stringify(v));
  t("T-MET-01 : étiquette Mer « 1,4 m · 10 s », flèche dans le sens où vont les vagues", JSON.stringify(MER.etiquette(v, "mer")) === JSON.stringify({ texte: "1,4 m · 10 s", sens: 110 }));
  t("T-MET-01 : étiquette Vent en nœuds, rafales écrites", JSON.stringify(MER.etiquette(v, "vent")) === JSON.stringify({ texte: "12 nds, raf. 17", sens: 90 }));
  const w = MER.valeursA({ prevision: prev, marine: mar, heureMs: (T0 + 3600) * 1000, recueMs: T0 * 1000, maintenantMs: T0 * 1000 });
  t("T-MET-01 : valeur hors bornes (99 m) ou absente : inconnue, aucune étiquette ni flèche", w.vaguesM === null && MER.etiquette(w, "mer") === null && MER.etiquette(w, "vent") === null, JSON.stringify(w));
  t("T-MET-01 : direction inconnue : étiquette sans flèche", MER.etiquette({ ...v, vaguesDe: null }, "mer")?.sens === null);
  t("T-MET-01 : prévision fraîche, ancienne au-delà de 12 h, absente sans réception ou reçue « dans le futur »",
    MER.etatPrevision(0, 3.6e6).etat === "fraiche" && MER.etatPrevision(0, 13 * 3.6e6).etat === "ancienne" && MER.etatPrevision(null, 1).etat === "absente" && MER.etatPrevision(5, 1).etat === "absente");
  const c = MER.courbes({ prevision: prev, marine: mar, heures: [T0 * 1000, (T0 + 3600) * 1000], recueMs: T0 * 1000, maintenantMs: T0 * 1000 });
  t("T-MET-01 : courbes heure par heure (vagues, période, vent, rafales), trou là où la donnée manque", c.length === 2 && c[0].vaguesM === 1.4 && c[1].vaguesM === null && c[1].ventMs === null);
}

// ——— P12-D05, BAT-06 : bilan d'une zone d'après tes sorties (src/bateau/v3/zones.js) ———
{
  const S = [{ zoneId: "b-a", date: "2026-07-01", prises: { vieille: 2, lieu: 1 } }, { zoneId: "b-a", date: "2026-08-03", prises: {} }, { zoneId: "b-b", date: "2026-09-01", prises: { bar: 5 } }, { zoneId: "b-a", date: "2026-06-20", prises: { vieille: 1, lieu: 0 } }];
  const b = ZN.bilanZone({ id: "b-a" }, S);
  t("BAT-06 : bilan d'une zone : ses sorties seulement, prises sommées par espèce, sans prise comptées, dernière date", b.sorties === 3 && b.capots === 1 && JSON.stringify(b.prises) === JSON.stringify({ vieille: 3, lieu: 1 }) && b.derniere === "2026-08-03", JSON.stringify(b));
  t("BAT-06 : zone sans sortie : zéro, aucune date inventée", JSON.stringify(ZN.bilanZone({ id: "b-z" }, S)) === JSON.stringify({ sorties: 0, capots: 0, prises: {}, derniere: null }));
  t("PF-26 : le bilan ne rend ni note, ni Pertinence", !Object.keys(b).some((k) => /note|pertinence|score/i.test(k)));
}

// ——— P12-B08 : « Leurres conseillés » du BATEAU (src/bateau/v3/leurres.js ; 04 § 9 ; T-LEU-01 à T-LEU-04) : rien ne s'invente ———
{
  const K = JSON.parse(lire("data/knowledge/bateau.json")), tech = K.connaissances.filter((c) => c.domaine === "technique");
  const regles = Object.entries(LEU.REGLES), src = lire("src/bateau/v3/leurres.js");
  t("P12-B08, T-LEU-02 : chaque règle de leurre du BATEAU est une connaissance « technique » du fichier, même espèce, même niveau, même adresse de source",
    regles.length > 0 && regles.every(([esp, r]) => { const c = tech.find((x) => x.id === r.connaissance); return !!c && c.espece === esp && c.niveau === r.niveau && c.sources.some((x) => x.url === r.url) && c.statut === "VÉRIFIÉ"; }),
    JSON.stringify(regles.map(([e, r]) => [e, r.connaissance])));
  t("P12-B08, T-LEU-04 : chaque connaissance « technique » de niveau 1 à 4 est reprise ; aucune règle fondée sur le niveau 5 seul",
    tech.filter((c) => c.niveau <= 4).every((c) => LEU.REGLES[c.espece]?.connaissance === c.id) && regles.every(([, r]) => r.niveau >= 1 && r.niveau <= 4));
  // Chaque mot du conseil vient de l'énoncé sourcé (lieu jaune : « leurre souple ou un lançon », « touchant le fond », « lentement », « mi-hauteur » ; revue R1 : ni « près », ni parenthèses).
  const lj = tech.find((c) => c.id === "lj-technique"), motsDe = (x) => x.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").match(/[a-z]{4,}/g) ?? [];
  const racines = new Set(motsDe(lj.enonce).map((m) => m.slice(0, 5))), champs = Object.values(LEU.REGLES["lieu-jaune"].champs).join(" ");
  t("P12-B08 : lieu jaune : chaque mot du conseil vient de l'énoncé sourcé (aucun ajout)", motsDe(champs).every((m) => racines.has(m.slice(0, 5)) || ["puis", "jusqu"].includes(m.slice(0, 5))), motsDe(champs).filter((m) => !racines.has(m.slice(0, 5))).join(", "));
  const c = LEU.conseilLeurresBateau("lieu-jaune");
  t("P12-B08, T-LEU-02 : lieu jaune : leurre, couche et animation sourcés ; taille, couleurs et grammage absents, dits « non documentés », jamais une valeur par défaut",
    c.documente && c.niveau === 2 && c.champs.map((x) => x.champ).join() === "familles,couche,animation" && c.absents.join() === "taille,couleurs,grammage" && LEU.absentsTexte(c.absents) === "taille, couleur et grammage non documentés", JSON.stringify(c));
  const sans = E.ESPECES.filter((e) => !LEU.REGLES[e.id]).map((e) => [e.id, LEU.conseilLeurresBateau(e.id)]);
  t("P12-B08 : espèce sans règle sourcée (lieu noir, maquereau, bar, vieille, saint-pierre, calmar, dorades) : rien de conseillé, tous les champs absents",
    sans.length === E.ESPECES.length - 1 && sans.every(([, x]) => !x.documente && x.champs.length === 0 && x.absents.length === LEU.CHAMPS.length && x.source === null));
  t("T-LEU-01, T-LEU-03 : conseil générique : il ne lit que l'espèce (aucune boîte, aucun stockage, aucun inventaire)",
    LEU.conseilLeurresBateau.length === 1 && !/localStorage|inventaire|boite|\bbox\b|import /i.test(src.replace(/^\/\/.*$/gm, "").replace(/\/\*\*[\s\S]*?\*\//g, "")));
  t("§ 9.1 : aucune règle du BORD transposée (familles du lancer absentes du conseil BATEAU)", !/poisson nageur|surface|métal|texan|jerk|shad/i.test(JSON.stringify(LEU.REGLES)));
}

// ——— T-BAT-04 : les seize scénarios de la spécification (§ 10), chacun rejoué et vert ———
{
  const de = (n) => resultats.filter(([nom]) => new RegExp(`^B${n}( bis)? : `).test(nom));
  const manquent = Array.from({ length: 16 }, (_, i) => i + 1).filter((n) => !de(n).length || de(n).some(([, ok]) => !ok));
  t("T-BAT-04 : scénarios B1 à B16 rejoués un à un, chacun avec son verdict attendu", manquent.length === 0, `manquent ou échouent : ${manquent.map((n) => `B${n}`).join(", ")}`);
}

// Zones de raz (Félix, 2 janv. 2027, 10 h 50, P12-Q5 n° 23 : liste sourcée et tes marques) : ton marquage rend la zone « raz » ; la liste
// n'agit qu'avec deux sources ; un texte gardé illisible ne marque rien ; le marquage est gardé à part des fiches V2 (jamais réécrites).
{
  const z = { id: "b-essai-1", lat: 48.3, lon: -4.6 }, m = RAZ.lireMarquesRaz(RAZ.ecrireMarquesRaz(new Set(), z.id, true));
  t("RAZ-1 : marque marquée « raz » → zone dans un raz, par ton marquage", RAZ.razDeZone(z, m).raz === true && RAZ.razDeZone(z, m).par === "marque");
  t("RAZ-2 : démarquée → plus dans un raz", RAZ.razDeZone(z, RAZ.lireMarquesRaz(RAZ.ecrireMarquesRaz(m, z.id, false))).raz === false);
  t("RAZ-3 : texte gardé illisible ou étranger → aucun marquage (jamais deviné)", RAZ.lireMarquesRaz("{oups").size === 0 && RAZ.lireMarquesRaz('["<script>", 3]').size === 0 && RAZ.lireMarquesRaz(null).size === 0);
  const une = [{ id: "r", nom: "Raz d'essai", sources: ["s1"], contient: () => true }], deux = [{ ...une[0], sources: ["s1", "s2"] }];
  t("RAZ-4 : liste sourcée : un raz d'une seule source n'agit pas ; de deux sources, oui", RAZ.razDeZone(z, new Set(), une).raz === false && RAZ.razDeZone(z, new Set(), deux).par === "liste");
  t("RAZ-5 : clé du marquage distincte des clés V2 (fiches jamais réécrites)", RAZ.CLE_RAZ !== MIG.OFF_SPOTS_KEY && RAZ.CLE_RAZ !== MIG.OFF_TRIPS_KEY && /^spumy:v3:/.test(RAZ.CLE_RAZ));
  // Bout à bout : la zone marquée passe par le moteur ; jamais « possible » sans courant connu (SEC_RAZ).
  const [zr] = RAZ.avecRaz([{ ...z, nom: "Marque d'essai", fond: "roche", profondeurM: 12 }], m);
  t("RAZ-6 : zone marquée « raz », entrée du moteur : jamais au vert (SEC_RAZ, courant inconnu)", zr.raz === true && !S.regleRaz({ raz: zr.raz, ventContreCourant: null, renverseConnue: null }).every((r) => r.etat === "SAFE") && S.regleRaz({ raz: zr.raz }).length > 0);
  // L'écran lit le marquage : sans lui, « raz : false » codé en dur ferait échouer ce contrôle (sabotage lu dans le code).
  const ecran = lire("src/app/v3/bateau.jsx");
  t("RAZ-7 : « Sortir aujourd'hui ? » lit le raz de la zone (jamais « raz : false » en dur)", /avecRaz\(v2\.zones, lireMarquesRaz\(lire\(CLE_RAZ\)\)\)/.test(ecran) && !/raz: false/.test(ecran));
}

// Ajout d'une marque (B4) et saisie d'une sortie (B5) dans la V3 (Félix, 2 janv. 2027, 11 h 00, P12-Q8) : fiches au format V2, relues par la
// V2 et par la reprise V3 ; fiches déjà gardées inchangées ; liste gardée illisible → rien d'écrit ; saisies invalides refusées avec leur raison.
{
  const v2 = { sanitizeBoatSpot: V2.sanitizeBoatSpot, sanitizeTrip: V2.sanitizeTrip, newId: (p, n) => V2.newId(p, n, () => 0.5) }, N = 1767000000000;
  const avant = [{ id: "b-essai00", name: "Marque d'essai", lat: 48.2, lon: -4.6, type: "roche", depth: 12, notes: "", createdAt: 1, updatedAt: 1, champInconnu: "gardé" }];
  const a = ECR.ajouterMarque(JSON.stringify(avant), { nom: "Marque d'essai ajoutée", ...ECR.lireCoordonnees("48,31 ; -4,72"), type: "epave", profondeur: "35" }, v2, N);
  const l = "texte" in a ? JSON.parse(a.texte) : [];
  t("ECR-1 : marque ajoutée au format V2 : nettoyée par la V2 sans perte, reprise par la V3 (nom, position, fond, profondeur)", l.length === 2 && JSON.stringify(V2.sanitizeBoatSpot(l[1])) === JSON.stringify(l[1])
    && MIG.reprendreV2((k) => (k === MIG.OFF_SPOTS_KEY ? a.texte : null), v2).zones.some((z) => z.nom === "Marque d'essai ajoutée" && z.lat === 48.31 && z.lon === -4.72 && z.fond === "epave" && z.profondeurM === 35), JSON.stringify(l[1]));
  t("ECR-2 : fiches déjà gardées inchangées, champ inconnu compris (rien perdu)", JSON.stringify(l[0]) === JSON.stringify(avant[0]));
  t("ECR-3 : liste gardée illisible → rien d'écrit", "erreur" in ECR.ajouterMarque("{oups", { nom: "xx", lat: 48, lon: -4, type: "roche", profondeur: null }, v2, N) && "erreur" in ECR.ajouterSortie('{"pas":"une liste"}', { zoneId: "b-essai00", date: "2026-12-01", debut: "07:00", fin: "09:00", prises: [] }, v2, N, "2027-01-02"));
  t("ECR-4 : saisies invalides refusées (nom court, sans position, profondeur hors bornes, coordonnées illisibles)", "erreur" in ECR.ajouterMarque(null, { nom: "x", lat: 48, lon: -4, type: "roche", profondeur: null }, v2, N) && "erreur" in ECR.ajouterMarque(null, { nom: "Marque", lat: null, lon: null, type: "roche", profondeur: null }, v2, N)
    && "erreur" in ECR.ajouterMarque(null, { nom: "Marque", lat: 48, lon: -4, type: "roche", profondeur: 900 }, v2, N) && ECR.lireCoordonnees("48.3") === null && ECR.lireCoordonnees("148, 3") === null);
  const s = ECR.ajouterSortie(null, { zoneId: "b-essai00", date: "2026-12-01", debut: "07:00", fin: "10:30", prises: [{ sp: "bar", n: "2" }, { sp: "lieu-jaune", n: 1 }] }, v2, N, "2027-01-02");
  const rep = "texte" in s ? MIG.reprendreV2((k) => (k === MIG.OFF_SPOTS_KEY ? JSON.stringify(avant) : k === MIG.OFF_TRIPS_KEY ? s.texte : null), v2) : null;
  t("ECR-5 : sortie notée au format V2 : reprise par la V3 sur sa marque, prises par espèce, conditions laissées à relever (cond nulle, comme la V2)", !!rep && rep.sorties.length === 1 && rep.sorties[0].zoneConnue && rep.sorties[0].prises.bar === 2 && rep.sorties[0].prises["lieu-jaune"] === 1 && rep.sorties[0].v2.cond === null
    && ZN.bilanZone({ id: "b-essai00" }, rep.sorties).sorties === 1);
  t("ECR-6 : sortie refusée : date à venir, heures manquantes ou égales, prise sans nombre", ["2027-01-03"].every((d) => "erreur" in ECR.ajouterSortie(null, { zoneId: "b-essai00", date: d, debut: "07:00", fin: "08:00", prises: [] }, v2, N, "2027-01-02"))
    && "erreur" in ECR.ajouterSortie(null, { zoneId: "b-essai00", date: "2026-12-01", debut: "07:00", fin: "07:00", prises: [] }, v2, N, "2027-01-02") && "erreur" in ECR.ajouterSortie(null, { zoneId: "b-essai00", date: "2026-12-01", debut: "07:00", fin: "08:00", prises: [{ sp: "bar", n: "" }] }, v2, N, "2027-01-02"));
  // Sauvegarde GitHub de la V2 : la fusion par identifiant garde la fiche écrite par la V3.
  t("ECR-8 (revue de la session 10) : profondeur ou nombre de prises non entiers refusés (jamais arrondis en silence)", "erreur" in ECR.ajouterMarque(null, { nom: "Marque", lat: 48, lon: -4, type: "roche", profondeur: "0.4" }, v2, N) && "erreur" in ECR.ajouterSortie(null, { zoneId: "b-essai00", date: "2026-12-01", debut: "07:00", fin: "08:00", prises: [{ sp: "bar", n: "2.6" }] }, v2, N, "2027-01-02"));
  t("ECR-7 : fusion GitHub de la V2 : marque et sortie écrites par la V3 gardées", V2.mergeById([], l, V2.sanitizeBoatSpot).some((x) => x.name === "Marque d'essai ajoutée") && V2.mergeById([], JSON.parse("texte" in s ? s.texte : "[]"), V2.sanitizeTrip).length === 1);
}

console.log(`[bateau-v3] ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
