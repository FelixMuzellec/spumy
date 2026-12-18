// MOTEUR BORD V3 — sécurité (contrat 02 § 5, 01-CONTRAT § 6 ; AP-09 (a), AP-10, D6-09, D6-14, D6-16, D6-19, D6-20 ;
// PT9-01). Indépendante de la Favorabilité, prioritaire, jamais compensée (SEC-01). Une donnée de sécurité inconnue n'est
// jamais « au vert » (SEC-02) : elle donne INSUFFICIENT_DATA. Une règle par fonction ; chacune rend ses raisons
// { etat, regle, texte, source, inconnue } ; l'état final est le pire (« le pire l'emporte », K-29).
/** @typedef {import("./types.js").Creneau} Creneau */
/** @typedef {import("./types.js").Raison} Raison */
/** @typedef {import("./types.js").Etat} Etat */
/** @typedef {import("./types.js").Prudence} Prudence */
/** @typedef {import("./types.js").Regle} Regle */
/** @typedef {import("./types.js").Securite} Securite */
/** @typedef {import("./types.js").Serie} Serie */
import { AGE_MAX_MIN, HOULE_MARGE_M, VENT_SECURITE } from "./parametres.js";
import { formateurDate } from "../../core/formateur.js";
import { forceBeaufort } from "./favorabilite.js";
const HEURE = formateurDate("fr-FR", { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

/** Du moins au plus sévère (D6-09 (a) : INSUFFICIENT_DATA plus sévère que CAUTION ; les deux sont « à vérifier »). */
/** @type {readonly Etat[]} */
export const ETATS = Object.freeze(["SAFE", "CAUTION", "INSUFFICIENT_DATA", "DANGER", "BLOCKED"]);
/** Facteurs du § 9.5 non évalués, toujours listés à côté de l'état (D6-16 (a)). */
export const NON_EVALUES = Object.freeze(["période et direction de la houle", "exposition et orientation du poste", "ressac et rochers glissants",
  "mouvements de terrain (chutes de blocs, éboulements)", "échappatoire et repli", "visibilité (brouillard)",
  "limite de courant du poste quand la fiche n'en documente pas"]);
/** Conditions dont le danger porte le signe « ! » (AP-09, Félix, 2 déc. 2026 : vent, houle, marée). */
const CONDITIONS_SIGNE = new Set(["vent", "houle", "courant", "isolement"]);

/** @type {(x: unknown) => x is number} */
const valide = (x) => typeof x === "number" && Number.isFinite(x) && x >= 0;
/** Pire valeur des heures du créneau ; une heure sans valeur rend la mesure inconnue. */
/** @param {unknown} v @returns {number | null} */
const pire = (v) => { const a = Array.isArray(v) ? v : [v]; return a.length && a.every(valide) ? Math.max(.../** @type {number[]} */ (a)) : null; };
/** @param {unknown} v @returns {number | null} */
const unique = (v) => (valide(v) ? v : null);
/** @param {unknown} v @returns {boolean | null} */
const tri = (v) => (v === true ? true : v === false ? false : null);
/** Modèle principal et second modèle (D6-14) : le plus fort ; second absent accepté, déclaré mais illisible → inconnu. */
/** @param {Serie} principal @param {Serie} [autre] @returns {number | null} */
export function deuxModeles(principal, autre) {
  const a = pire(principal);
  if (a == null) return null;
  if (autre === undefined) return a;
  const b = pire(autre);
  return b == null ? null : Math.max(a, b);
}
/**
 * Plus fort vent moyen qui dépasse la rafale donnée à la même heure : il contredit cette rafale, qui vient d'un autre modèle ou est fausse. Il se lit
 * alors comme sans rafale, en « vent moyen + 1 » : une rafale calme ne cache jamais un vent dangereux (SEC-01, CT-32). null : aucun.
 * @param {Creneau} s @returns {number | null}
 */
function ventContredit(s) {
  const liste = (/** @type {Serie | undefined} */ x) => (Array.isArray(x) ? x : [x]), m = /** @type {number[]} */ ([]);
  for (const [raf, moy] of [[s.rafalesMs, s.ventHeuresMs], [s.rafalesMsAutre, s.ventMsAutre]]) { const R = liste(raf); liste(moy).forEach((x, i) => { if (valide(x) && valide(R[i]) && x > /** @type {number} */ (R[i])) m.push(x); }); }
  return m.length ? Math.max(...m) : null;
}
/** @param {Etat} etat @param {string} regle @param {string} texte @param {string} source @param {boolean} [inconnue] @returns {Raison} */
const raison = (etat, regle, texte, source, inconnue = false) => ({ etat, regle, texte, source, inconnue });
const V3 = "contrat V3 (§ 9.5)";

/** Réglementation : fermeture applicable → BLOCKED ; non lue ou application au poste à vérifier → INSUFFICIENT_DATA. */
/** @type {Regle} */
export function regleFermeture(s) {
  const f = tri(s.fermetureOfficielle);
  if (f === true) return [raison("BLOCKED", "fermeture", "fermeture ou interdiction officielle applicable au poste à cette date", "arrêté lu dans la fiche")];
  if (f === null) return [raison("INSUFFICIENT_DATA", "fermeture", "réglementation locale non lue, ou application au poste à vérifier", V3, true)];
  return [];
}

/**
 * Force retenue pour la sécurité (AP-10) : plus forte rafale du créneau (deux modèles) en Beaufort ; rafales inconnues :
 * force du vent moyen + 1 ; rafale plus faible que le vent de la même heure : vent moyen + 1, et c'est dit (CT-60). { force, lue } ou null.
 * @param {Creneau} s @returns {{ force: number, lue: "rafales" | "vent moyen + 1" | "vent moyen + 1, rafale contredite" } | null}
 */
export function forceSecurite(s) {
  const raf = deuxModeles(s.rafalesMs, s.rafalesMsAutre);
  if (raf != null) {
    const f = /** @type {number} */ (forceBeaufort(raf)), contre = ventContredit(s), g = contre == null ? 0 : /** @type {number} */ (forceBeaufort(contre)) + 1;
    return g > f ? { force: g, lue: "vent moyen + 1, rafale contredite" } : { force: f, lue: "rafales" };
  }
  const moy = deuxModeles(s.ventHeuresMs ?? s.ventMs, s.ventMsAutre);
  if (moy == null) return null;
  // Rafales connues pour une partie des heures seulement : la plus forte compte aussi (jamais moins prudent).
  const partielles = [s.rafalesMs, s.rafalesMsAutre].flat().filter(valide);
  const f = Math.max(/** @type {number} */ (forceBeaufort(moy)) + 1, partielles.length ? /** @type {number} */ (forceBeaufort(Math.max(...partielles))) : 0);
  return { force: f, lue: "vent moyen + 1" };
}

/** Valeur qui a compté et son heure, que la présentation met en clair (04 § 5) ; vide si elles manquent. @param {Creneau} s @param {string} lue */
function pireMoment(s, lue) {
  const series = lue === "rafales" ? [s.rafalesMs, s.rafalesMsAutre] : [s.ventHeuresMs ?? s.ventMs, s.ventMsAutre, s.rafalesMs, s.rafalesMsAutre];
  let max = -1, i = -1;
  for (const l of series) (Array.isArray(l) ? l : [l]).forEach((x, k) => { if (valide(x) && x > max) { max = x; i = k; } });
  return max < 0 ? "" : ` [${max.toFixed(1)} m/s${s.heures?.[i] ? `, ${s.heures[i]}` : ""}]`;
}

/** Force au moins atteinte sur les heures connues, quand une autre heure manque : un danger établi ne s'efface jamais derrière une heure
 * inconnue. Vent moyen + 1 aux heures sans rafale. 0 : rien de connu. @param {Creneau} s @returns {number} */
export function forceConnue(s) {
  const liste = (/** @type {Serie | undefined} */ x) => (Array.isArray(x) ? x : [x]);
  const de = (/** @type {Serie | undefined} */ raf, /** @type {Serie | undefined} */ moy) => { const R = liste(raf), M = liste(moy);
    return [...R.map((x) => (valide(x) ? /** @type {number} */ (forceBeaufort(x)) : 0)), ...M.map((x, i) => (valide(x) && !(valide(R[i]) && /** @type {number} */ (R[i]) >= x) ? /** @type {number} */ (forceBeaufort(x)) + 1 : 0))]; };
  return Math.max(0, ...de(s.rafalesMs, s.ventHeuresMs ?? s.ventMs), ...de(s.rafalesMsAutre, s.ventMsAutre));
}

/** Vent BORD V3 : « à vérifier » à force 5, « non recommandé » dès force 6 ; direction inconnue par vent établi : à vérifier. */
/** @type {Regle} */
export function regleVent(s) {
  const F = forceSecurite(s), src = "Félix, 2 déc. 2026 (rafales en Beaufort)";
  if (F == null) {
    const f = forceConnue(s), manque = raison("INSUFFICIENT_DATA", "vent", f ? "vent inconnu sur une partie du créneau" : "vent inconnu", src, true);
    if (f < VENT_SECURITE.aVerifier) return [manque];
    return [raison(f >= VENT_SECURITE.nonRecommande ? "DANGER" : "CAUTION", "vent", `force ${f} (heures connues)${pireMoment(s, "heures connues")}`, src), manque];
  }
  const r = [];
  const txt = `force ${F.force} (${F.lue})${pireMoment(s, F.lue)}`;
  if (F.force >= VENT_SECURITE.nonRecommande) r.push(raison("DANGER", "vent", txt, src));
  else if (F.force >= VENT_SECURITE.aVerifier) r.push(raison("CAUTION", "vent", txt, src));
  if (tri(s.directionConnue) !== true && F.force >= 2) r.push(raison("INSUFFICIENT_DATA", "direction", "direction du vent inconnue", "règle V2", true));
  return r;
}

/** Âge et couverture de la prévision (PT9-01) : plus de 12 h, âge inconnu ou créneau non couvert → à vérifier. */
/** @type {Regle} */
export function reglePrevision(s) {
  const p = s.prevision || {}, src = "Félix, 4 déc. 2026 (PT9-01)";
  if (!valide(p.ageMin)) return [raison("INSUFFICIENT_DATA", "prevision", "âge de la prévision inconnu", src, true)];
  if (p.ageMin > AGE_MAX_MIN) return [raison("INSUFFICIENT_DATA", "prevision", `prévision trop ancienne (${Math.round(p.ageMin / 60)} h)`, src, true)];
  if (p.couvreCreneau !== true) return [raison("INSUFFICIENT_DATA", "prevision", "créneau non couvert par la prévision", src, true)];
  return [];
}

/** Engagement du poste (1 à 3) ; inconnu → à vérifier (jamais lu comme « non engagé », audit A12). */
/** @param {Creneau} s @returns {1 | 2 | 3 | null} */
export const engagementDe = (s) => (s.engagement === 1 || s.engagement === 2 || s.engagement === 3 ? s.engagement : null);
/** @type {Regle} */
export function regleEngagement(s) {
  return engagementDe(s) == null ? [raison("INSUFFICIENT_DATA", "engagement", "niveau d'engagement du poste inconnu", V3, true)] : [];
}

/** Houle au-dessus du maximum du poste. @param {number} h @param {number} hmax @param {boolean | null} engage @param {string} src @returns {Raison[]} */
function depassement(h, hmax, engage, src) {
  if (engage === true || h > hmax + HOULE_MARGE_M) return [raison("DANGER", "houle", `houle ${h} m > maximum ${hmax} m${engage === true ? " (poste engagé)" : ` + ${HOULE_MARGE_M} m`}`, src)];
  return [raison(engage === null ? "INSUFFICIENT_DATA" : "CAUTION", "houle", `houle ${h} m au-dessus du maximum ${hmax} m`, src, engage === null)];
}

/** Houle (règle V2) : côte ouverte sauf rade connue ; maximum du poste + 0,5 m, ou poste engagé au-delà du maximum. */
/** @type {Regle} */
export function regleHoule(s) {
  const n = engagementDe(s), engage = n == null ? null : n >= 3;
  if (tri(s.rade) === true) return [];
  const h = pire(s.houleM), hmax = unique(s.houleMaxM), src = "fiche du poste, règle V2";
  const vues = (Array.isArray(s.houleM) ? s.houleM : []).filter(valide), connue = vues.length ? Math.max(...vues) : null;
  if (tri(s.houleConnue) !== true || h == null) {
    // Une heure de houle manque : un dépassement établi aux autres heures compte quand même.
    if (connue != null && hmax != null && connue > hmax) return [...depassement(connue, hmax, engage, src), raison("INSUFFICIENT_DATA", "houle", "houle inconnue sur une partie du créneau", "règle V2", true)];
    return [engage === true ? raison("DANGER", "houle", "houle inconnue sur un poste engagé", "règle V2", true) : raison("INSUFFICIENT_DATA", "houle", "houle inconnue en côte ouverte", "règle V2", true)];
  }
  if (hmax == null) return [raison("INSUFFICIENT_DATA", "houle", "houle maximale du poste inconnue", V3, true)];
  if (h <= hmax) return [];
  return depassement(h, hmax, engage, src);
}

/** Courant : coefficient au-delà de la limite documentée du poste. */
/** @type {Regle} */
export function regleCourant(s) {
  const declaree = s.coefMaxDur !== undefined && s.coefMaxDur !== null, lim = unique(s.coefMaxDur), coef = pire(s.coef);
  if (declaree && lim == null) return [raison("INSUFFICIENT_DATA", "courant", "limite de courant du poste illisible", "fiche du poste", true)];
  if (lim != null && coef == null) return [raison("INSUFFICIENT_DATA", "courant", "coefficient inconnu sur un poste à limite de courant", "fiche du poste", true)];
  if (lim != null && coef != null && coef > lim) return [raison("DANGER", "courant", `coefficient ${coef} > ${lim}`, "fiche du poste")];
  return [];
}

/** Isolement par la marée (D6-21) : le flot coupe le retour → non recommandé ; accès ou fenêtre inconnus → à vérifier. */
/** @type {Regle} */
export function regleIsolement(s) {
  const i = tri(s.isolement), pm = s.pleineMer;
  if (pm) return [raison("DANGER", "isolement", `pleine mer à ${HEURE.format(pm.ms)}${pm.coef != null ? ` (coefficient ${pm.coef})` : ""}${pm.proche ? ", plus proche que la basse mer" : " pendant le créneau"} : ${pm.texte}`, "fiche du poste (accès selon la marée) ; pleine mer calculée au port du poste ; Félix, 17 déc. 2026")];
  if (i === true) return [raison("DANGER", "isolement", "le flot coupe le retour pendant le créneau", "fiche du poste (accès selon la marée)")];
  if (i === null) return [raison("INSUFFICIENT_DATA", "isolement", s.contrainteMaree === true ? "contrainte de marée que rien ne situe par rapport au créneau" : "accès selon la marée inconnu", V3, true)];
  return [];
}

/** Nuit (règle V2) : poste engagé → non recommandé ; engagement inconnu → à vérifier. */
/** @type {Regle} */
export function regleNuit(s) {
  const n = engagementDe(s), engage = n == null ? null : n >= 3, nuit = tri(s.nuit);
  if (nuit === true && engage === true) return [raison("DANGER", "nuit", "nuit sur un poste engagé", "règle V2 (validée)")];
  if (nuit === true && engage === null) return [raison("INSUFFICIENT_DATA", "nuit", "nuit sur un poste dont l'engagement est inconnu", V3, true)];
  if (nuit === null && engage !== false) return [raison("INSUFFICIENT_DATA", "nuit", "heure de lever ou de coucher inconnue sur un poste engagé ou d'engagement inconnu", V3, true)];
  return [];
}

/** Vigilance Météo-France (D6-20 (a)), seulement une fois lue par le relais : orange, rouge → DANGER ; jaune → CAUTION. */
/** @type {Regle} */
export function regleVigilance(s) {
  const v = s.vigilance;
  if (!v || v.lue !== true) return [];
  if (v.couleur === "orange" || v.couleur === "rouge") return [raison("DANGER", "vigilance", `vigilance ${v.couleur} (vent, vagues-submersion)`, "Météo-France")];
  if (v.couleur === "jaune") return [raison("CAUTION", "vigilance", "vigilance jaune", "Météo-France")];
  if (v.couleur === "verte") return [];
  return [raison("INSUFFICIENT_DATA", "vigilance", "vigilance lue mais illisible", "Météo-France", true)];
}

/** Prudences V2 (D6-19 (a)) : libellé « Prudence », sans changer l'état ni le rang. */
/** @param {Creneau} s @returns {Prudence[]} */
export function prudences(s) {
  /** @type {Prudence[]} */
  const out = [];
  const n = engagementDe(s);
  const consignes = Array.isArray(s.consignesActives) ? s.consignesActives : typeof s.consignesActives === "string" ? [s.consignesActives] : [];
  for (const t of consignes) out.push({ texte: `aujourd'hui : ${t}`, source: "fiche du poste" });
  if (n === 3) out.push({ texte: "poste engagé : jamais seul, gilet, heure de retour laissée à un proche", source: "prudence du guide (V2)" });
  if (tri(s.nuit) === true && n === 2) out.push({ texte: "de nuit : n'y aller qu'après un repérage de jour", source: "prudence du guide (V2)" });
  return out;
}

/** Règles appliquées, dans l'ordre d'explication. Exportées pour les essais de sabotage (PF-45). */
/** @type {Regle[]} */
export const REGLES = [regleFermeture, regleVent, reglePrevision, regleEngagement, regleHoule, regleCourant, regleIsolement, regleNuit, regleVigilance];

/** @param {Raison[]} raisons @returns {Etat} */
const pireEtat = (raisons) => raisons.reduce((/** @type {Etat} */ e, x) => (ETATS.indexOf(x.etat) > ETATS.indexOf(e) ? x.etat : e), /** @type {Etat} */ ("SAFE"));
/** @param {Etat} etat @param {number} nbPrudences @returns {Securite["libelle"]} */
const libelle = (etat, nbPrudences) => (etat === "DANGER" || etat === "BLOCKED" ? "Non recommandé" : etat !== "SAFE" ? "À vérifier" : nbPrudences ? "Prudence" : "Aucune alerte connue");

/**
 * État de sécurité d'un créneau. Renvoie { etat, libelle, signe, raisons, prudences, nonEvalues, rappelVigilance }.
 * `signe` (« ! ») : vrai seulement quand « Non recommandé » ou « À vérifier » vient d'une condition dangereuse (vent,
 * houle, marée), jamais pour une donnée inconnue seule (AP-09). Jamais de vert, jamais le mot « sûr ».
 * @param {Creneau | null | undefined} entree @param {Regle[]} [regles] @returns {Securite}
 */
export function securite(entree, regles = REGLES) {
  /** @type {Creneau} */
  const s = entree && typeof entree === "object" ? entree : {};
  const raisons = regles.flatMap((r) => r(s));
  const pr = prudences(s), etat = pireEtat(raisons);
  const signe = raisons.some((r) => (r.etat === "DANGER" || r.etat === "CAUTION") && !r.inconnue && CONDITIONS_SIGNE.has(r.regle));
  const lue = s.vigilance?.lue === true && s.vigilance.partielle !== true;
  return { etat, libelle: libelle(etat, pr.length), signe, raisons, prudences: pr, nonEvalues: NON_EVALUES,
    rappelVigilance: lue ? null : "Vigilance Météo-France non lue par SPUMY : consulte-la avant de partir." };
}
