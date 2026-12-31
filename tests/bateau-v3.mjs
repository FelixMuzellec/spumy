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
import { BEAUFORT_MS as BEAUFORT_BORD, AGE_MAX_MIN as AGE_BORD } from "../src/bord/v3/parametres.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const lire = (f) => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
const t = (nom, ok, detail = "") => { noter(nom, ok); if (ok) pass++; else { fail++; console.log(`✗ ${nom}${detail ? ` — ${detail}` : ""}`); } };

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
  const bat = MUTATIONS.filter((m) => m.id.startsWith("M-BAT-")), src = lire("src/bateau/v3/securite.js");
  for (const nom of Object.keys(S.REGLES)) t(`P12-S05, T-SEC-03 : ${nom} a au moins un essai de mutation, marqué sécurité`, bat.some((m) => m.securite && m.regle.startsWith(`${nom} `)));
  t("P12-S05 : essais BATEAU joués sur src/bateau/v3 avec tests/bateau-v3.mjs, chaque motif présent une seule fois", bat.length > 0 && bat.every((m) => cibleDe(m).dossier === "src/bateau/v3" && cibleDe(m).tests.includes("tests/bateau-v3.mjs") && src.split(m.de).length === 2), bat.filter((m) => src.split(m.de).length !== 2).map((m) => m.id).join(", "));
}

// ——— Séparation des modes (PF-20) : le moteur BATEAU n'importe rien du BORD ———
{
  const fichiers = fs.readdirSync(path.join(root, "src/bateau/v3")).filter((f) => f.endsWith(".js"));
  t("BATEAU : src/bateau/v3 n'importe rien de src/bord ni de src/app", fichiers.length > 0 && fichiers.every((f) => !/from\s+["'][^"']*\/(bord|app)\//.test(lire(`src/bateau/v3/${f}`))));
}

console.log(`[bateau-v3] ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
