// MOTEUR BATEAU V3 — sécurité en mer (docs/SPEC-MOTEUR-BATEAU.md § 3 ; PT9-01, PT9-02). Indépendante de la
// Favorabilité, prioritaire, jamais compensée (SEC-01) ; une donnée de sécurité inconnue n'est jamais « au vert »
// (SEC-02) : elle donne INSUFFICIENT_DATA (« à vérifier »). Une règle par fonction ; chacune rend ses raisons
// { etat, regle, texte, source, inconnue } ; l'état de la zone est le pire, au pire moment du créneau.
// Sans bateau (profil enregistré ou saisi pour la sortie), aucun verdict (BAT-09, AC-P11-01).
// Module pur : ni réseau, ni stockage, ni horloge. Le mode BORD n'est pas concerné (PF-20).
import {
  AGE_MAX_MIN, ARMEMENT_MILLES, BEAUFORT_MS, BMS_FORCE, CAMBRURE, CATEGORIES, FACTEUR_COTE, FACTEUR_RAZ, HOULE,
  MARGE_CATEGORIE_BEAUFORT, MER_AGITEE_M, MER_COURTE, MILLE_M, VENT, VISIBILITE_MILLES,
} from "./parametres.js";

/**
 * @typedef {"SAFE" | "CAUTION" | "INSUFFICIENT_DATA" | "DANGER"} Etat
 * @typedef {{ etat: Etat, regle: string, texte: string, source: string, inconnue: boolean }} Raison
 * @typedef {number | null | undefined | (number | null | undefined)[]} Serie  valeur unique, ou une valeur par heure du créneau
 * @typedef {{ categorie: "A" | "B" | "C" | "D", armement: "basique" | "cotier" | "semi-hauturier" | "hauturier" }} Bateau
 * @typedef {object} Creneau  conditions d'une zone sur le créneau de la sortie (une valeur par heure, ou une seule)
 * @property {Serie} [rafalesMs]  rafales (m/s)
 * @property {Serie} [ventMs]  vent moyen (m/s)
 * @property {Serie} [hm0M]  hauteur significative du modèle de vagues (m)
 * @property {Serie} [periodePicS]  période de pic (s)
 * @property {Serie} [periodeMoyS]  période moyenne (s), lue si la période de pic manque (plus prudente)
 * @property {number | null} [profondeurM]  profondeur connue de la zone (m) : longueur d'onde en eau peu profonde
 * @property {boolean} [cotiere]  zone côtière ou peu profonde : Hs = 1,25 × Hm0
 * @property {Serie} [visibiliteM]  visibilité (m)
 * @property {(boolean | null | undefined)[] | boolean | null} [orage]  orage prévu (code temps ou énergie convective forte)
 * @property {number | null} [ageMin]  âge de la prévision (min)
 * @property {boolean | null} [couvreCreneau]  la prévision couvre tout le créneau
 * @property {number | null} [distanceAbriMilles]  distance au plus proche des abris choisis (milles, à vol d'oiseau)
 * @property {boolean} [raz]  zone marquée « raz »
 * @property {boolean | null} [ventContreCourant]  vent (ou houle) contre le courant pendant le créneau ; null : inconnu
 * @property {boolean | null} [pleinCourant]  passage en plein courant à la mi-marée ; null : inconnu
 * @property {boolean | null} [renverseConnue]  heures de renverse du raz connues
 * @property {boolean | null} [bmsEnCours]  BMS côte en cours sur la zone ; null : non lu
 * @property {boolean | null} [retourApresCoucher]  retour prévu après le coucher du soleil
 * @property {boolean} [seulABord]
 */

/** Du moins au plus sévère ; CAUTION et INSUFFICIENT_DATA s'affichent « à vérifier », DANGER « non recommandé ». */
/** @type {readonly Etat[]} */
export const ETATS = Object.freeze(["SAFE", "CAUTION", "INSUFFICIENT_DATA", "DANGER"]);
/** Rappels toujours affichés, jamais notés (SEC_RAPPELS). */
export const RAPPELS = Object.freeze([
  "une aide à la flottabilité par personne, adaptée à son poids et à sa taille (obligatoire)",
  "VHF canal 16 pour appeler le CROSS et entendre ses bulletins ; 196 depuis la terre",
  "informer un proche de son itinéraire et de l'heure de retour",
]);

/** @param {unknown} x @returns {x is number} */
const valide = (x) => typeof x === "number" && Number.isFinite(x) && x >= 0;
/** Valeurs heure par heure, trous compris (un trou de tableau devient « undefined », jamais sauté). @param {unknown} v @returns {unknown[]} */
const heures = (v) => (Array.isArray(v) ? Array.from(v) : [v]);
/**
 * Lecture prudente d'une série : pire valeur parmi les heures connues, et « complet » faux dès qu'une heure manque.
 * Une heure connue dangereuse reste dangereuse même si une autre heure manque (le pire moment compte).
 * @param {unknown} v @param {"max" | "min"} [sens] @param {(x: number) => boolean} [ok] @returns {{ pire: number | null, complet: boolean }}
 */
const lu = (v, sens = "max", ok = () => true) => {
  const a = heures(v), k = /** @type {number[]} */ (a.filter((x) => valide(x) && ok(x)));
  return { pire: k.length ? (sens === "max" ? Math.max(...k) : Math.min(...k)) : null, complet: a.length > 0 && k.length === a.length };
};
/** @param {Etat} etat @param {string} regle @param {string} texte @param {string} source @param {boolean} [inconnue] @returns {Raison} */
const raison = (etat, regle, texte, source, inconnue = false) => ({ etat, regle, texte, source, inconnue });
const SPEC = "SPEC-MOTEUR-BATEAU.md § 3";
/** Seuils de sécurité restants validés par Félix (31 déc. 2026, 18 h 47, P12-Q1) : marge de catégorie, mer courte, orage, raz, BMS. */
export const VALIDE_P12_Q1 = "validé par Félix le 31 déc. 2026, 18 h 47 (P12-Q1)";
/** @param {number} x @param {number} [d] */
const nf = (x, d = 1) => x.toLocaleString("fr-FR", { maximumFractionDigits: d });
/** @param {string} regle @param {string} quoi @param {string} src */
const manque = (regle, quoi, src) => raison("INSUFFICIENT_DATA", regle, `${quoi} inconnu(e) sur une partie du créneau`, src, true);

/** Force Beaufort d'une vitesse en m/s ; null si inconnue. @param {unknown} ms */
export function forceBeaufort(ms) {
  if (!valide(ms)) return null;
  let f = 0;
  for (let i = 0; i < BEAUFORT_MS.length; i++) if (ms >= BEAUFORT_MS[i]) f = i + 1;
  return f;
}

/**
 * Force retenue (Félix, 2 déc. 2026, 10 h 53 ; PT9-02), heure par heure : la rafale en Beaufort ; rafale inconnue : vent moyen + 1 ;
 * vent moyen plus fort que la rafale de la même heure : vent moyen + 1 (la rafale est contredite). Une série d'une seule valeur vaut
 * pour toutes les heures. Résultat : la plus forte heure connue ; « complet » faux si une heure n'a ni rafale ni vent moyen.
 * @param {Creneau} c @returns {{ force: number, lue: string, complet: boolean } | null}
 */
export function forceSecurite(c) {
  const R = heures(c.rafalesMs), M = heures(c.ventMs), n = Math.max(R.length, M.length);
  /** @param {unknown[]} a @param {number} i */
  const a = (a, i) => (a.length === 1 ? a[0] : a[i]);
  let force = -1, lue = "", complet = true;
  for (let i = 0; i < n; i++) {
    const r = a(R, i), m = a(M, i), fr = forceBeaufort(r), fm = forceBeaufort(m);
    /** @type {[number, string] | null} */
    const h = fr != null ? (fm != null && /** @type {number} */ (m) > /** @type {number} */ (r) ? [fm + 1, "vent moyen + 1, rafale contredite"] : [fr, "rafales"]) : fm != null ? [fm + 1, "vent moyen + 1"] : null;
    if (!h) { complet = false; continue; }
    if (h[0] > force) [force, lue] = h;
  }
  return force < 0 ? null : { force, lue, complet };
}

/**
 * Longueur d'onde (m) : 1,56 × T² au large ; à la profondeur connue, relation de dispersion ω² = g k tanh(k d) résolue par
 * dichotomie (eau peu profonde : plus courte, PT9-02). Profondeur nulle, négative ou inconnue : longueur au large.
 * @param {number} T @param {number | null | undefined} d
 */
export function longueurOnde(T, d) {
  const L0 = 1.56 * T * T;
  if (!valide(d) || d <= 0) return L0;
  const w2 = (2 * Math.PI / T) ** 2, g = 9.81;
  let lo = 1e-9, hi = Math.max(w2 / g, 1 / d) * 10;
  for (let i = 0; i < 200; i++) { const k = (lo + hi) / 2; if (g * k * Math.tanh(k * d) < w2) lo = k; else hi = k; }
  return (2 * Math.PI) / ((lo + hi) / 2);
}

/**
 * Hauteur et période retenues pour toutes les règles de mer (PT9-02) : pire Hm0 connue × 1,25 sauf zone dite au large
 * (côtière inconnue : × 1,25, lecture prudente ; profondeur connue inférieure à la moitié de la longueur d'onde : × 1,25) ;
 * plus courte période de pic connue, sinon de la période moyenne (une période nulle ou négative est inconnue).
 * @param {Creneau} c @returns {{ hs: number | null, periode: number | null, lue: string, complet: boolean }}
 */
export function merRetenue(c) {
  const h = lu(c.hm0M), pic = lu(c.periodePicS, "min", (x) => x > 0), moy = lu(c.periodeMoyS, "min", (x) => x > 0);
  const per = pic.complet ? pic : moy.complet ? moy : pic.pire != null ? pic : moy;
  const T = per.pire, peuProfonde = valide(c.profondeurM) && T != null && c.profondeurM < (1.56 * T * T) / 2;
  const facteur = c.cotiere === false && !peuProfonde ? 1 : FACTEUR_COTE;
  return { hs: h.pire == null ? null : h.pire * facteur, periode: T, lue: per === pic && pic.pire != null ? "période de pic" : moy.pire != null ? "période moyenne" : "période inconnue",
    complet: h.complet && per.complet };
}

/** SEC_VENT. @param {Creneau} c @returns {Raison[]} */
export function regleVent(c) {
  const f = forceSecurite(c), src = "Félix, 2 déc. 2026, 10 h 23 et 10 h 53";
  if (!f) return [raison("INSUFFICIENT_DATA", "SEC_VENT", "vent inconnu sur le créneau", SPEC, true)];
  const out = /** @type {Raison[]} */ ([]);
  if (f.force >= VENT.nonRecommande) out.push(raison("DANGER", "SEC_VENT", `force ${f.force} au pire moment (${f.lue}) : au-delà de la force ${VENT.nonRecommande - 1}`, src));
  else if (f.force >= VENT.aVerifier) out.push(raison("CAUTION", "SEC_VENT", `force ${f.force} au pire moment (${f.lue})`, src));
  if (!f.complet) out.push(manque("SEC_VENT", "vent", SPEC));
  return out;
}

/** SEC_CATEGORIE : limites de conception (directive 2013/53/UE) ; vent sur les rafales, hauteur = Hs de SEC_HOULE. @param {Creneau} c @param {Bateau} b @returns {Raison[]} */
export function regleCategorie(c, b) {
  const lim = CATEGORIES[b.categorie], out = /** @type {Raison[]} */ ([]), f = forceSecurite(c), m = merRetenue(c), hs = m.hs;
  const src = "directive 2013/53/UE, annexe I";
  if (!f) out.push(raison("INSUFFICIENT_DATA", "SEC_CATEGORIE", "vent inconnu : catégorie du bateau non comparable", src, true));
  else {
    if (f.force > lim.force) out.push(raison("DANGER", "SEC_CATEGORIE", `force ${f.force} au-delà de la catégorie ${b.categorie} (force ${lim.force})`, src));
    else if (f.force > lim.force - MARGE_CATEGORIE_BEAUFORT) out.push(raison("CAUTION", "SEC_CATEGORIE", `force ${f.force}, moins de ${MARGE_CATEGORIE_BEAUFORT} Beaufort sous la limite de la catégorie ${b.categorie}`, `${src} ; marge ${VALIDE_P12_Q1}`));
    if (!f.complet) out.push(manque("SEC_CATEGORIE", "vent", src));
  }
  if (hs == null) out.push(raison("INSUFFICIENT_DATA", "SEC_CATEGORIE", "hauteur des vagues inconnue : catégorie du bateau non comparable", src, true));
  else {
    if (hs > lim.hsM) out.push(raison("DANGER", "SEC_CATEGORIE", `vagues de ${nf(hs, 2)} m au-delà de la catégorie ${b.categorie} (${nf(lim.hsM)} m)`, src));
    if (!lu(c.hm0M).complet) out.push(manque("SEC_CATEGORIE", "hauteur des vagues", src));
  }
  return out;
}

/** SEC_HOULE (validée le 3 déc. 2026, 17 h 43) : seuils par catégorie, cambrure, mer courte (C, D), raz doublé (C, D). @param {Creneau} c @param {Bateau} b @returns {Raison[]} */
export function regleHoule(c, b) {
  const { hs: h, periode, lue, complet } = merRetenue(c), src = "SEC_HOULE, validée par Félix le 3 déc. 2026";
  const out = /** @type {Raison[]} */ ([]);
  if (!complet || h == null || periode == null) out.push(raison("INSUFFICIENT_DATA", "SEC_HOULE", "hauteur ou période des vagues inconnue sur tout ou partie du créneau", src, true));
  if (h == null) return out;
  const petit = b.categorie === "C" || b.categorie === "D";
  const raz = petit && c.raz === true && c.ventContreCourant === true;
  const hs = raz ? h * FACTEUR_RAZ : h, s = /** @type {Record<string, { aVerifier: number, nonRecommande: number }>} */ (HOULE)[b.categorie];
  const dit = raz ? ` (Hs doublée dans le raz, vent contre le courant)` : "";
  if (s && hs > s.nonRecommande) out.push(raison("DANGER", "SEC_HOULE", `Hs ${nf(hs, 2)} m au-delà de ${nf(s.nonRecommande, 2)} m (catégorie ${b.categorie})${dit}`, src));
  else if (s && hs >= s.aVerifier) out.push(raison("CAUTION", "SEC_HOULE", `Hs ${nf(hs, 2)} m, dès ${nf(s.aVerifier, 2)} m (catégorie ${b.categorie})${dit}`, src));
  if (periode == null) return out;
  const S = hs / longueurOnde(periode, c.profondeurM);
  if (S >= CAMBRURE.nonRecommande) out.push(raison("DANGER", "SEC_HOULE", `vagues courtes et creuses : cambrure ${nf(S, 3)} (${lue})`, src));
  else if (S >= CAMBRURE.aVerifier) out.push(raison("CAUTION", "SEC_HOULE", `vagues cambrées : cambrure ${nf(S, 3)} (${lue})`, `${src} ; seuil : HYPOTHÈSE`));
  if (petit && periode < MER_COURTE.periodeS && hs >= MER_COURTE.hsM) out.push(raison("CAUTION", "SEC_HOULE", `mer courte : ${nf(periode)} s avec ${nf(hs, 2)} m`, `${src} ; mer courte ${VALIDE_P12_Q1}`));
  return out;
}

/** SEC_MER : « à vérifier » dès « agitée », et par mer courte ; aucune limite personnelle ajoutée (Félix, 2 déc. 2026, 10 h 53). @param {Creneau} c @returns {Raison[]} */
export function regleMer(c) {
  const { hs, periode } = merRetenue(c), src = "échelle de Météo-France (Guide marine, oct. 2022)";
  if (hs == null) return [raison("INSUFFICIENT_DATA", "SEC_MER", "état de la mer inconnu sur le créneau", src, true)];
  const out = /** @type {Raison[]} */ ([]);
  if (hs >= MER_AGITEE_M) out.push(raison("CAUTION", "SEC_MER", `mer agitée : ${nf(hs, 2)} m`, src));
  if (periode != null && periode < MER_COURTE.periodeS && hs >= MER_COURTE.hsM) out.push(raison("CAUTION", "SEC_MER", `mer courte : ${nf(periode)} s avec ${nf(hs, 2)} m`, `${SPEC} ; mer courte ${VALIDE_P12_Q1}`));
  if (!lu(c.hm0M).complet) out.push(manque("SEC_MER", "état de la mer", src));
  return out;
}

/** SEC_ARMEMENT (Division 240) : distance d'un abri choisi, comparée à l'armement. @param {Creneau} c @param {Bateau} b @returns {Raison[]} */
export function regleArmement(c, b) {
  const max = Object.hasOwn(ARMEMENT_MILLES, b.armement) ? ARMEMENT_MILLES[b.armement] : null, d = c.distanceAbriMilles, src = "Division 240 (mer.gouv.fr)";
  if (max == null) return [raison("INSUFFICIENT_DATA", "SEC_ARMEMENT", "armement du bateau inconnu", src, true)];
  if (!valide(d)) return [raison("INSUFFICIENT_DATA", "SEC_ARMEMENT", "distance d'un abri inconnue, ou aucun abri choisi", src, true)];
  if (d > max) return [raison("DANGER", "SEC_ARMEMENT", `zone à ${nf(d)} milles d'un abri : au-delà des ${max} milles de l'armement ${b.armement}`, src)];
  return [];
}

/** SEC_BMS : BMS en cours → « non recommandé » ; une prévision de force 7 vaut BMS ; non lu : rappel à l'écran (jamais au vert pour autant). @param {Creneau} c @returns {Raison[]} */
export function regleBms(c) {
  const src = `Météo-France, BMS côte (force 7, 20 milles) ; ${VALIDE_P12_Q1}`, f = forceSecurite(c);
  if (c.bmsEnCours === true) return [raison("DANGER", "SEC_BMS", "bulletin météorologique spécial en cours sur la zone", src)];
  if (f && f.force >= BMS_FORCE) return [raison("DANGER", "SEC_BMS", `force ${f.force} prévue sur le créneau : vaut un BMS`, src)];
  return [];
}

/** SEC_VISIBILITE. @param {Creneau} c @returns {Raison[]} */
export function regleVisibilite(c) {
  const v = lu(c.visibiliteM, "min"), src = "termes de Météo-France", out = /** @type {Raison[]} */ ([]);
  if (v.pire == null) return [raison("INSUFFICIENT_DATA", "SEC_VISIBILITE", "visibilité inconnue", src, true)];
  const milles = v.pire / MILLE_M;
  if (milles < VISIBILITE_MILLES.brume) out.push(raison("DANGER", "SEC_VISIBILITE", `brume : ${nf(milles, 2)} mille`, src));
  else if (milles < VISIBILITE_MILLES.mauvaise) out.push(raison("CAUTION", "SEC_VISIBILITE", `visibilité mauvaise : ${nf(milles)} milles`, src));
  if (!v.complet) out.push(manque("SEC_VISIBILITE", "visibilité", src));
  return out;
}

/** SEC_ORAGE : orage prévu → au moins « à vérifier » ; avec des rafales au-delà des limites → « non recommandé » ; inconnu → jamais au vert. @param {Creneau} c @returns {Raison[]} */
export function regleOrage(c) {
  const a = heures(c.orage), src = `${SPEC} (SEC_ORAGE) ; ${VALIDE_P12_Q1}`;
  if (a.some((x) => x === true)) {
    const f = forceSecurite(c);
    if (f && f.force >= VENT.nonRecommande) return [raison("DANGER", "SEC_ORAGE", `orage prévu avec des rafales de force ${f.force}`, src)];
    return [raison("CAUTION", "SEC_ORAGE", "orage prévu sur le créneau", src)];
  }
  if (!a.length || a.some((x) => x !== false)) return [raison("INSUFFICIENT_DATA", "SEC_ORAGE", "risque d'orage inconnu", src, true)];
  return [];
}

/** SEC_NUIT : retour après le coucher du soleil → « à vérifier » (règle générale, Félix, 2 déc. 2026, 10 h 53 ; 4 déc. 2026, 11 h 53). @param {Creneau} c @returns {Raison[]} */
export function regleNuit(c) {
  if (c.retourApresCoucher === true) return [raison("CAUTION", "SEC_NUIT", "retour prévu après le coucher du soleil", `${SPEC} (SEC_NUIT)`)];
  if (c.retourApresCoucher !== false) return [raison("INSUFFICIENT_DATA", "SEC_NUIT", "heure de retour inconnue", `${SPEC} (SEC_NUIT)`, true)];
  return [];
}

/** SEC_RAZ : vent ou houle contre le courant → « non recommandé » ; plein courant → « à vérifier » ; courant ou renverse inconnus → « à vérifier », passer à l'étale. @param {Creneau} c @returns {Raison[]} */
export function regleRaz(c) {
  if (c.raz !== true) return [];
  const src = `bateaux.com (niveau 2) ; SPEC-MOTEUR-BATEAU.md § 3 (SEC_RAZ) ; ${VALIDE_P12_Q1}`;
  if (c.ventContreCourant === true) return [raison("DANGER", "SEC_RAZ", "raz : vent ou houle contre le courant", src)];
  if (c.ventContreCourant !== false || c.renverseConnue !== true) return [raison("INSUFFICIENT_DATA", "SEC_RAZ", "raz : courant ou heures de renverse inconnus ; passer à l'étale", src, true)];
  if (c.pleinCourant !== false) return [raison("CAUTION", "SEC_RAZ", c.pleinCourant === true ? "raz : plein courant à la mi-marée" : "raz : passage en plein courant inconnu ; passer à l'étale", src, c.pleinCourant !== true)];
  return [];
}

/** SEC_DONNEES (PT9-01) : prévision de plus de 12 h, ou qui ne couvre pas le créneau → « à vérifier ». @param {Creneau} c @returns {Raison[]} */
export function regleDonnees(c) {
  const src = "PT9-01, Félix, 4 déc. 2026";
  if (!valide(c.ageMin)) return [raison("INSUFFICIENT_DATA", "SEC_DONNEES", "âge de la prévision inconnu", src, true)];
  if (c.ageMin > AGE_MAX_MIN) return [raison("INSUFFICIENT_DATA", "SEC_DONNEES", `prévision trop ancienne (${Math.round(c.ageMin / 60)} h)`, src, true)];
  if (c.couvreCreneau !== true) return [raison("INSUFFICIENT_DATA", "SEC_DONNEES", "la prévision ne couvre pas tout le créneau", src, true)];
  return [];
}

/** Règles de la sortie, dans l'ordre d'affichage. SEC_SEUL n'ajoute aucune marge (Félix, 2 déc. 2026, 10 h 53) : seul le rappel reste. */
export const REGLES = Object.freeze({
  SEC_BMS: regleBms, SEC_VENT: regleVent, SEC_CATEGORIE: regleCategorie, SEC_HOULE: regleHoule, SEC_MER: regleMer,
  SEC_ARMEMENT: regleArmement, SEC_RAZ: regleRaz, SEC_VISIBILITE: regleVisibilite, SEC_ORAGE: regleOrage, SEC_NUIT: regleNuit,
  SEC_DONNEES: regleDonnees,
});

/** @param {Raison[]} r @returns {Etat} */
const pireEtat = (r) => r.reduce((/** @type {Etat} */ e, x) => (ETATS.indexOf(x.etat) > ETATS.indexOf(e) ? x.etat : e), "SAFE");

/**
 * Sécurité d'une zone pour la sortie. Sans bateau : aucun verdict (etat null, manque « bateau »).
 * @param {Creneau} c @param {Bateau | null | undefined} bateau @param {{ regles?: Record<string, (c: Creneau, b: Bateau) => Raison[]> }} [o]
 * @returns {{ etat: Etat | null, manque: string | null, raisons: Raison[], rappels: readonly string[] }}
 */
export function securite(c, bateau, o = {}) {
  if (!bateau || !Object.hasOwn(CATEGORIES, bateau.categorie) || !Object.hasOwn(ARMEMENT_MILLES, bateau.armement)) return { etat: null, manque: "bateau", raisons: [], rappels: RAPPELS };
  const regles = o.regles ?? REGLES, raisons = Object.values(regles).flatMap((f) => f(c, bateau));
  const rappels = c.bmsEnCours == null ? [...RAPPELS, "BMS non lu par l'application : vérifie les bulletins de Météo-France (VHF canal 16)"] : RAPPELS;
  return { etat: pireEtat(raisons), manque: null, raisons, rappels };
}

