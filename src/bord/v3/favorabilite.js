// MOTEUR BORD V3 — Favorabilité (contrat 02 : AP-01 A1, AP-04, AP-05, AP-06 bis, PT9-05 à PT9-11).
// note = arrondi(P × Σ points) ; P, la présence, est la plus restrictive de la saison et de l'eau (0,3 à 1).
// Une donnée manquante ne prend jamais une valeur neutre : le critère vaut toute sa plage (de 0 à son maximum) et la note
// devient un intervalle (AP-04) ; la note n'existe que si tout est connu. La Confiance n'intervient pas ici (PF-08).
/** @typedef {import("./types.js").Creneau} Creneau */
/** @typedef {import("./types.js").Critere} Critere */
/** @typedef {import("./types.js").Presence} Presence */
/** @typedef {import("./types.js").Intervalle} Intervalle */
/** @typedef {import("./types.js").Favorabilite} Favorabilite */
/** @typedef {import("./types.js").Regime} Regime */
/** @typedef {import("./types.js").Expo} Expo */
/** @typedef {import("./types.js").Publication} Publication */
import { ABRI_HIVER, BEAUFORT_MS, EAU, FENETRE, LARGEUR_MAX_FOURCHETTE, LUMIERE, MAX, MOIS_NUIT_HIVER, PART_MIN_CONNUE, PRESENCE_PLANCHER, SAISON, VENT_MER } from "./parametres.js";

/** @type {(x: unknown) => x is number} */
const fini = (x) => typeof x === "number" && Number.isFinite(x);
/** @type {Regime[]} */
const REGIMES = ["roche", "plage", "abri"];
/** @param {unknown} r @returns {Regime} */
const regimeDe = (r) => (REGIMES.includes(/** @type {Regime} */ (r)) ? /** @type {Regime} */ (r) : "roche");

/** Écart d'angle de 0 à 180°. @param {number} a @param {number} b */
export const ecartAngle = (a, b) => { const d = Math.abs((((a - b) % 360) + 360) % 360); return d > 180 ? 360 - d : d; };

/** Force de Beaufort d'une vitesse en m/s (bornes OMM) ; null si inconnue. @param {unknown} ms @param {readonly number[]} [bornes] @returns {number | null} */
export function forceBeaufort(ms, bornes = BEAUFORT_MS) {
  if (!fini(ms) || ms < 0) return null;
  let f = 0;
  for (let i = 0; i < bornes.length; i++) if (ms >= bornes[i]) f = i + 1;
  return f;
}

// ——— Présence ———

/** Saison (table V2, novembre décidé le 4 déc. 2026) ; mois inconnu : null. @param {unknown} mois @param {unknown} regime @returns {number | null} */
export function presenceSaison(mois, regime) {
  if (typeof mois !== "number" || !Number.isInteger(mois) || mois < 1 || mois > 12) return null;
  return SAISON[regimeDe(regime)][mois - 1];
}

/**
 * Présence par l'eau (°C) ; inconnue : null. `plancherAbri` dit si le plancher d'hiver de l'abri a servi.
 * @param {unknown} tempC @param {unknown} regime @returns {{ facteur: number, plancherAbri: boolean } | null}
 */
export function presenceEau(tempC, regime) {
  if (!fini(tempC)) return null;
  let f = /** @type {readonly number[]} */ (EAU.find(([borne]) => tempC < borne))[1];
  let plancherAbri = false;
  if (regimeDe(regime) === "abri") {
    const p = ABRI_HIVER.find(([borne]) => tempC < borne);
    if (p && p[1] > f) { f = p[1]; plancherAbri = true; }
  }
  return { facteur: f, plancherAbri };
}

/**
 * Présence P : { bas, haut, connue, par, plancherAbri }. Eau inconnue : P entre le plancher et la saison (D6-03 (a)).
 * Saison inconnue et eau inconnue : null.
 * @param {Creneau} c @returns {Presence | null}
 */
export function presence({ mois, regime, eauC }) {
  const s = presenceSaison(mois, regime), e = presenceEau(eauC, regime);
  if (s == null && e == null) return null;
  if (e == null) return { bas: Math.min(PRESENCE_PLANCHER, /** @type {number} */ (s)), haut: /** @type {number} */ (s), connue: false, par: "saison", plancherAbri: false };
  if (s == null) return { bas: e.facteur, haut: e.facteur, connue: false, par: "eau", plancherAbri: e.plancherAbri };
  const f = Math.min(s, e.facteur);
  return { bas: f, haut: f, connue: true, par: s <= e.facteur ? "saison" : "eau", plancherAbri: e.plancherAbri && e.facteur <= s };
}

// ——— Critères ———
// Chacun rend { cle, pts (null si inconnu), max, raison } ; jamais une valeur devinée.

/** Fenêtre de marée de la fiche : « prime » 30, « bonne » 18 ; hors fenêtre, pas de créneau. @param {unknown} priorite @returns {Critere} */
export function critereFenetre(priorite) {
  const pts = priorite === "prime" ? FENETRE.prime : priorite === "bon" ? FENETRE.bon : null;
  return { cle: "fenetre", pts, max: MAX.fenetre, raison: pts == null ? "fenêtre de marée non déterminée" : priorite === "prime" ? "fenêtre « prime » de la fiche" : "« bonne » fenêtre de la fiche" };
}

/**
 * Coefficient dans la plage utile du poste (trapèze [lo, o1, o2, hi]) ; statut de la plage (PT9-11) :
 * INCONNU (ou absente) → critère inconnu, aucune plage par défaut ; INFÉRÉ → note gardée (la Confiance baisse) ;
 * VÉRIFIÉ → hors de [lo, hi] : veto (`horsPlage`, AP-05), le poste n'est pas noté ce jour-là.
 */
/** @type {(v: unknown) => v is number[]} */
const plageLisible = (v) => Array.isArray(v) && v.length === 4 && v.every(fini) && v[0] <= v[1] && v[1] <= v[2] && v[2] <= v[3];
/** Points du trapèze [lo, o1, o2, hi] : 0 hors de [lo, hi], le maximum sur [o1, o2], linéaire entre les deux. @param {number} coef @param {number[]} plage @param {number} [M] */
export function pointsTrapeze(coef, [lo, o1, o2, hi], M = MAX.coef) {
  if (coef <= lo || coef >= hi) return 0;
  if (coef < o1) return (M * (coef - lo)) / Math.max(o1 - lo, 1);
  if (coef <= o2) return M;
  return (M * (hi - coef)) / Math.max(hi - o2, 1);
}
/** @param {unknown} coef @param {Creneau["plageCoef"]} plage @returns {Critere} */
export function critereCoef(coef, plage) {
  /** @type {{ cle: "coef", max: number }} */
  const base = { cle: "coef", max: MAX.coef };
  const v = plage?.valeur, statut = plage?.statut;
  if (!plageLisible(v) || (statut !== "VÉRIFIÉ" && statut !== "INFÉRÉ")) return { ...base, pts: null, raison: "plage utile du poste inconnue" };
  if (!fini(coef)) return { ...base, pts: null, raison: "coefficient inconnu" };
  const [lo, o1, o2, hi] = v;
  const horsPlage = statut === "VÉRIFIÉ" && (coef < lo || coef > hi);
  const ou = coef < o1 ? "sous" : coef <= o2 ? "dans" : "au-dessus de";
  const pts = Math.round(pointsTrapeze(coef, v) * 10) / 10, pres = ou !== "dans" && pts >= (2 * MAX.coef) / 3 ? "un peu " : ""; // encore bien noté : le mot le dit, sans contredire « favorable » (CT-50)
  return { ...base, pts, horsPlage, plageInferee: statut === "INFÉRÉ", raison: `coefficient ${coef}, ${pres}${ou} la plage utile (${o1} à ${o2})` };
}

/** Lumière (classes V2 sur 15, PT9-10) ; nuit de décembre à février +3 (D3) ; bande inconnue : critère inconnu. @param {unknown} bande @param {unknown} mois @returns {Critere} */
export function critereLumiere(bande, mois) {
  /** @type {{ cle: "lumiere", max: number }} */
  const base = { cle: "lumiere", max: MAX.lumiere };
  if (bande !== "aube" && bande !== "crepuscule" && bande !== "jour" && bande !== "nuit") return { ...base, pts: null, raison: "heure de lever ou de coucher inconnue" };
  const hiver = bande === "nuit" && MOIS_NUIT_HIVER.includes(/** @type {number} */ (mois));
  const pts = Math.min(MAX.lumiere, LUMIERE[bande] + (hiver ? LUMIERE.bonusNuitHiver : 0));
  const nom = { aube: "aube", crepuscule: "crépuscule", jour: "plein jour", nuit: "nuit" }[bande];
  return { ...base, pts, bonusNuitHiver: hiver, raison: hiver ? "nuit d'hiver" : nom };
}

/**
 * Exposition du poste à un vent venu de `dir` (degrés) : avec l'azimut sourcé de la côte (direction du large vu du poste,
 * D4), vent de mer à moins de 45° du large, vent de terre à plus de 135°, sinon travers ; sans azimut, les angles
 * exposés et abrités de la fiche (règle V2). null si rien ne permet de le dire.
 * @param {unknown} dir @param {{ azimutCoteDeg?: unknown, exposes?: number[], abrites?: number[] }} [o] @returns {Expo | null}
 */
export function exposition(dir, { azimutCoteDeg = null, exposes = [], abrites = [] } = {}) {
  if (!fini(dir)) return null;
  return fini(azimutCoteDeg) ? expoAzimut(dir, azimutCoteDeg) : expoAngles(dir, exposes, abrites);
}
/** @param {number} dir @param {number} az @returns {Expo} */
const expoAzimut = (dir, az) => { const e = ecartAngle(dir, az); return e < 45 ? "face" : e > 135 ? "dos" : "travers"; };
/** @param {number} dir @param {number[]} angles */
const plusProche = (dir, angles) => (angles.length ? Math.min(...angles.map((a) => ecartAngle(dir, a))) : 180);
/** @param {number} dir @param {number[]} exposes @param {number[]} abrites @returns {Expo | null} */
function expoAngles(dir, exposes, abrites) {
  if (!exposes.length && !abrites.length) return null;
  const de = plusProche(dir, exposes), ds = plusProche(dir, abrites);
  if (de < 45 && de <= ds) return "face";
  return ds < 45 ? "dos" : "travers";
}

/** Vent et mer sur 30 : force du vent moyen (m/s → Beaufort) et exposition ; houle inconnue en côte ouverte : inconnu. @param {Creneau} c @returns {Critere} */
export function critereVent({ ventMs, directionDeg, houleConnue, rade, abriHoule, regime, azimutCoteDeg, exposes, abrites }) {
  /** @type {{ cle: "vent", max: number }} */
  const base = { cle: "vent", max: MAX.vent };
  const f = forceBeaufort(ventMs);
  if (f == null) return { ...base, pts: null, raison: "vent inconnu" };
  if (houleConnue !== true && rade !== true && abriHoule !== true) return { ...base, pts: null, raison: "houle inconnue" };
  const expo = exposition(directionDeg, { azimutCoteDeg, exposes, abrites }) || (f <= 1 ? "travers" : null);
  if (!expo) return { ...base, pts: null, raison: "direction du vent inconnue" };
  const tab = VENT_MER[regimeDe(regime)][expo];
  const nom = { face: "vent de mer", travers: "vent de travers", dos: "vent de terre" }[expo];
  return { ...base, pts: /** @type {readonly number[]} */ (tab)[Math.min(f, tab.length - 1)], raison: f === 0 ? "calme plat" : `${nom} force ${f}`, expo, viaAzimut: fini(azimutCoteDeg) };
}

// ——— Note : intervalle, puis niveau de publication (deux décisions séparées, K-29) ———

/** Intervalle de la note ; null si la présence est inconnue. @param {Critere[]} criteres @param {Presence | null} P @returns {Intervalle | null} */
export function intervalle(criteres, P) {
  if (!P) return null;
  let connu = 0, manque = 0;
  for (const c of criteres) { if (fini(c.pts)) connu += c.pts; else manque += c.max; }
  const bas = Math.round(connu * P.bas), haut = Math.round((connu + manque) * P.haut);
  return { bas, haut, largeur: haut - bas, complet: manque === 0 && P.connue === true, partConnue: (100 - manque) / 100 };
}

/** Niveau publié : « nombre » si tout est connu, sinon fourchette (1 à 20 points), qualitatif, ou « aucune ». @param {Intervalle | null} iv @param {boolean} [fenetreDeterminee] @returns {Publication} */
export function niveauPublication(iv, fenetreDeterminee = true) {
  if (!iv || !fenetreDeterminee || iv.partConnue < PART_MIN_CONNUE) return "aucune";
  if (iv.complet) return "nombre";
  return iv.largeur >= 1 && iv.largeur <= LARGEUR_MAX_FOURCHETTE ? "fourchette" : "qualitatif";
}

/**
 * Favorabilité d'un créneau. c : { mois, regime, eauC, fenetre ("prime" | "bon"), coef, plageCoef { statut, valeur },
 * lumiere (bande), ventMs, directionDeg, houleConnue, rade, azimutCoteDeg, exposes, abrites }.
 * Renvoie { valeur (note complète ou null), bas, haut, publication, horsPlage, criteres, presence }.
 * @param {Creneau} c @returns {Favorabilite}
 */
export function favorabilite(c) {
  const criteres = [critereFenetre(c.fenetre), critereCoef(c.coef, c.plageCoef), critereLumiere(c.lumiere, c.mois), critereVent(c)];
  const P = presence(c), iv = intervalle(criteres, P);
  const horsPlage = criteres[1].horsPlage === true;
  const publication = horsPlage ? "aucune" : niveauPublication(iv, criteres[0].pts != null);
  return { valeur: publication === "nombre" && iv ? iv.bas : null, bas: iv?.bas ?? null, haut: iv?.haut ?? null, publication, horsPlage, criteres, presence: P };
}
