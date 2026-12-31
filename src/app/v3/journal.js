// V3, phase 10 — journal BORD (P7 à P9 ; JRN-01 à JRN-06 ; docs/specifications-v3/03 et 06 § 7), en fonctions pures : états
// typés, chrono et pauses, bilan jamais supposé, instantané figé, reprise du journal actuel sans perte, export et import.
// Le stockage est dans journal-stock.js ; aucune horloge lue ici (l'heure est passée en argument).
import { forceBeaufort } from "../../bord/v3/favorabilite.js";
import { ajuster } from "../../bord/v3/ajustement.js";
import { identifiant, isoler, remisesLues, sortieLue, spotLu, versionLue } from "./journal-valide.js";
import { depuisV2 } from "./mes-spots.js";

export const SCHEMA = "spumy-journal", VERSION = 1, VERSION_MODELE = "bord-v3";
export const ISSUES = /** @type {const} */ (["capture", "sans_capture", "resultat_inconnu", "incomplete", "annulee", "absence_saisie"]);
export const LIBELLES = Object.freeze({ capture: "Avec prise", sans_capture: "Bredouille", resultat_inconnu: "Résultat inconnu", incomplete: "Incomplète", annulee: "Annulée", absence_saisie: "Rien de saisi" });
export const EFFORT_COURT_MIN = 15;
/** @typedef {typeof ISSUES[number]} Issue */
/** @typedef {{ id: string, at: string, espece: string, tailleCm: number | null, leurre: string, photo: string | null }} Prise */
/** @typedef {{ favorabiliteAffichee: number | null, favorabiliteModele: number | null, publication: string, confiance: number | null, versionModele: string, versionAjustement: number | null, creneau: string | null, origine: "depart" | "archive" }} Instantane */
/**
 * @typedef {object} Entree
 * @property {string} id
 * @property {"BORD" | "BATEAU"} mode
 * @property {{ id: string, nom: string }} pecheur
 * @property {string | null} spotId
 * @property {string} zone nom du lieu au moment de la saisie
 * @property {string} debut
 * @property {string | null} fin
 * @property {number | null} effortMin
 * @property {{ debut: string, fin: string | null }[]} pauses
 * @property {Issue} issue
 * @property {boolean} bilanConfirme
 * @property {number | null} nombre bars pris, déclaré ; null : inconnu
 * @property {Prise[]} prises
 * @property {{ prevues: any, observees: any }} conditions
 * @property {string[]} leurres
 * @property {string} notes
 * @property {boolean} derangement
 * @property {string | null} importeDe
 * @property {boolean} suivieEnDirect
 * @property {Instantane | null} instantane
 * @property {boolean} aSauvegarder
 * @property {number} version
 * @property {string} misAJour
 * @property {any} [origineV2] entrée d'origine du journal actuel, gardée telle quelle
 */
/** @typedef {{ schema: string, version: number, pecheur: { id: string, nom: string }, sorties: Entree[], remises: Record<string, string>, versionsAjustement: any[], spots: any[], spotsRetires: string[], nomDemande: boolean, illisibles?: { rubrique: string, contenu: any }[] }} Etat */

const iso = (/** @type {number} */ ms) => new Date(ms).toISOString();
const id = (/** @type {number} */ ms, /** @type {() => number} */ alea) => `s-${ms.toString(36)}${Math.floor(alea() * 1679616).toString(36).padStart(4, "0")}`;
/** Journal vide. @param {() => number} [alea] @returns {Etat} */
export const etatVide = (alea = Math.random) => ({ schema: SCHEMA, version: VERSION, pecheur: { id: `p-${Math.floor(alea() * 2176782336).toString(36)}`, nom: "" }, sorties: [], remises: {}, versionsAjustement: [], spots: [], spotsRetires: [], nomDemande: false });

/**
 * Journal enregistré par une version antérieure → forme d'aujourd'hui (OFF-04) : chaque rubrique absente prend sa valeur vide,
 * tout le reste est gardé tel quel (champs inconnus compris) ; relue, la migration ne change plus rien. Une version plus
 * récente que l'application, ou un contenu étranger, est refusé : jamais réécrit, jamais pris pour un journal vide. Une entrée illisible
 * est mise à part, jamais effacée : le reste du journal s'ouvre (CT-33).
 * @param {any} x @returns {{ etat: Etat, change: boolean } | { refus: string }}
 */
export function migrer(x) {
  if (!x || typeof x !== "object" || x.schema !== SCHEMA || !Array.isArray(x.sorties)) return { refus: "Journal de l'appareil illisible : il n'est ni modifié ni effacé." };
  const version = Number.isInteger(x.version) ? x.version : 0;
  if (version > VERSION) return { refus: "Journal fait par une version plus récente de SPUMY : recharge l'application. Il n'est ni modifié ni effacé." };
  const v = /** @type {any} */ (etatVide()), complet = version === VERSION && Object.keys(v).every((k) => x[k] !== undefined) && identifiant(x.pecheur?.id) && typeof x.pecheur.nom === "string";
  const lu = complet ? x : { ...v, ...Object.fromEntries(Object.entries(x).filter(([, y]) => y !== undefined)), version: VERSION,
    pecheur: { ...v.pecheur, ...x.pecheur, id: identifiant(x.pecheur?.id) ? x.pecheur.id : v.pecheur.id, nom: typeof x.pecheur?.nom === "string" ? x.pecheur.nom : "" } }, etat = isoler(lu);
  return { etat, change: etat !== x };
}

/** Nouvelle entrée. @param {Etat} etat @param {Partial<Entree> & { debut: string }} x @param {number} ms @param {() => number} alea @returns {Entree} */
const entree = (etat, x, ms, alea) => ({ id: id(ms, alea), mode: "BORD", pecheur: { ...etat.pecheur }, spotId: null, zone: "", fin: null, effortMin: null, pauses: [], issue: "incomplete", bilanConfirme: false, nombre: null, prises: [],
  conditions: { prevues: null, observees: null }, leurres: [], notes: "", derangement: false, importeDe: null, suivieEnDirect: false, instantane: null, aSauvegarder: true, version: 1, misAJour: iso(ms), ...x });
/** @param {Etat} etat @param {string} idS @param {(s: Entree) => Entree} f @returns {Etat} */
const changer = (etat, idS, f) => ({ ...etat, sorties: etat.sorties.map((s) => (s.id === idS ? f(s) : s)) });
/** Correction : la version corrigée remplace l'ancienne (jamais comptée deux fois) ; l'instantané et les prévisions du départ restent figés. @param {Entree} s @param {Partial<Entree>} x @param {number} ms @returns {Entree} */
const corrigee = (s, x, ms) => ({ ...s, ...x, id: s.id, instantane: s.instantane, conditions: { ...s.conditions, prevues: s.conditions.prevues }, version: s.version + 1, misAJour: iso(ms), aSauvegarder: true });

/** Sortie en cours (une seule à la fois), ou null. @param {Etat} etat */
export const enCours = (etat) => etat.sorties.find((s) => s.suivieEnDirect && s.fin === null && s.issue === "incomplete" && !s.importeDe) ?? null;
/** Vrai si la sortie est en pause. @param {Entree} s */
export const enPause = (s) => s.pauses.some((p) => p.fin === null);

/** Durée du chrono en minutes, pauses exclues (AC-P7-03). @param {Entree} s @param {number} ms */
export function dureeMin(s, ms) {
  const fin = s.fin ? Date.parse(s.fin) : ms, d = Date.parse(s.debut);
  const pauses = s.pauses.reduce((a, p) => a + Math.max(0, Math.min(fin, p.fin ? Date.parse(p.fin) : fin) - Math.max(d, Date.parse(p.debut))), 0);
  return Math.max(0, (fin - d - pauses) / 6e4);
}

/** Start : l'instantané de la note et les valeurs prévues sont écrits ici, une fois (JRN-06, T-AJ-13). Une sortie déjà en cours n'est jamais remplacée.
 * @param {Etat} etat @param {{ spotId: string | null, zone: string, instantane: Instantane | null, prevues: any }} o @param {number} ms @param {() => number} [alea] @returns {Etat} */
export function demarrer(etat, o, ms, alea = Math.random) {
  if (enCours(etat)) return etat;
  return { ...etat, sorties: [...etat.sorties, entree(etat, { spotId: o.spotId, zone: o.zone, debut: iso(ms), suivieEnDirect: true, instantane: o.instantane, conditions: { prevues: o.prevues, observees: null } }, ms, alea)] };
}
/** Pause ou reprise. @param {Etat} etat @param {string} idS @param {number} ms @returns {Etat} */
export const basculerPause = (etat, idS, ms) => changer(etat, idS, (s) => (s.fin ? s : { ...s, pauses: enPause(s) ? s.pauses.map((p) => (p.fin === null ? { ...p, fin: iso(ms) } : p)) : [...s.pauses, { debut: iso(ms), fin: null }], misAJour: iso(ms) }));
/** Stop : sans bilan, le résultat est inconnu, jamais une bredouille (JRN-01). @param {Etat} etat @param {string} idS @param {number} ms @returns {Etat} */
export const arreter = (etat, idS, ms) => changer(etat, idS, (s) => {
  if (s.fin) return s;
  const x = { ...s, fin: iso(ms), pauses: s.pauses.map((p) => (p.fin === null ? { ...p, fin: iso(ms) } : p)) };
  return { ...x, effortMin: Math.round(dureeMin(x, ms) * 10) / 10, issue: /** @type {Issue} */ ("resultat_inconnu"), misAJour: iso(ms) };
});
/** Bilan déclaré : nombre de bars, ou null (« je ne sais pas »). Les prises déjà notées comptent au moins. @param {Etat} etat @param {string} idS @param {number | null} n @param {number} ms @returns {Etat} */
export const bilan = (etat, idS, n, ms) => changer(etat, idS, (s) => {
  const bars = s.prises.filter((p) => p.espece === "bar").length;
  if (n === null) return corrigee(s, { nombre: null, issue: bars ? "capture" : "resultat_inconnu", bilanConfirme: false }, ms);
  if (!Number.isInteger(n) || n < 0 || n > 200) return s;
  const total = Math.max(n, bars);
  return corrigee(s, { nombre: total, issue: total > 0 ? "capture" : "sans_capture", bilanConfirme: true }, ms);
});
/** Prise ajoutée à une sortie, ou isolée (une entrée sans effort, descriptive seulement). @param {Etat} etat @param {string | null} idS
 * @param {{ espece?: string, tailleCm?: number | null, leurre?: string, photo?: string | null, spotId?: string | null, zone?: string }} p @param {number} ms @param {() => number} [alea] @returns {Etat} */
export function ajouterPrise(etat, idS, p, ms, alea = Math.random) {
  const prise = { id: id(ms, alea), at: iso(ms), espece: p.espece || "bar", tailleCm: p.tailleCm ?? null, leurre: p.leurre ?? "", photo: p.photo ?? null };
  if (!idS) return { ...etat, sorties: [...etat.sorties, entree(etat, { debut: iso(ms), spotId: p.spotId ?? null, zone: p.zone ?? "", issue: "capture", prises: [prise] }, ms, alea)] };
  return changer(etat, idS, (s) => { const prises = [...s.prises, prise], bars = prises.filter((x) => x.espece === "bar").length;
    return corrigee(s, { prises, ...(s.nombre != null ? { nombre: Math.max(s.nombre, bars), issue: Math.max(s.nombre, bars) ? "capture" : s.issue } : s.fin ? { issue: "capture" } : {}) }, ms); });
}
/** Prise notée par erreur, retirée (CT-26) : le nombre de bars baisse avec elle ; s'il n'en reste aucun, le bilan est à redire, jamais supposé. @param {Etat} etat @param {string} idS @param {string} idP @param {number} ms @returns {Etat} */
export const retirerPrise = (etat, idS, idP, ms) => changer(etat, idS, (s) => {
  const p = s.prises.find((x) => x.id === idP); if (!p) return s;
  const prises = s.prises.filter((x) => x.id !== idP); if (p.espece !== "bar") return corrigee(s, { prises }, ms);
  const bars = prises.filter((x) => x.espece === "bar").length, n = s.nombre == null ? null : Math.max(bars, s.nombre - 1);
  if (n ? n > 0 : bars > 0) return corrigee(s, { prises, nombre: n, issue: "capture" }, ms);
  return corrigee(s, { prises, nombre: null, bilanConfirme: false, issue: s.fin ? "resultat_inconnu" : "incomplete" }, ms);
});
/** Retire un spot ajouté ; un spot repris de l'application actuelle ne revient pas à l'ouverture suivante. @param {Etat} etat @param {string} id @returns {Etat} */
export const retirerSpot = (etat, id) => ({ ...etat, spots: etat.spots.filter((s) => s.id !== id), spotsRetires: [...new Set([...(etat.spotsRetires ?? []), id])] });
/** Sortie passée, durée déclarée (D1 refusé : elle compte comme les autres, T-JRN-04). @param {Etat} etat @param {{ spotId: string | null, zone: string, debut: string, fin: string, nombre: number | null, instantane: Instantane | null, prevues: any, notes?: string }} o @param {number} ms @param {() => number} [alea] @returns {Etat} */
export function saisirPassee(etat, o, ms, alea = Math.random) {
  const effort = (Date.parse(o.fin) - Date.parse(o.debut)) / 6e4;
  if (!(effort > 0) || effort > 24 * 60 || Date.parse(o.fin) > ms) return etat;
  const n = o.nombre, ok = Number.isInteger(n) && /** @type {number} */ (n) >= 0;
  return { ...etat, sorties: [...etat.sorties, entree(etat, { spotId: o.spotId, zone: o.zone, debut: o.debut, fin: o.fin, effortMin: effort, nombre: ok ? n : null, bilanConfirme: ok,
    issue: ok ? (/** @type {number} */ (n) > 0 ? "capture" : "sans_capture") : "resultat_inconnu", instantane: o.instantane, conditions: { prevues: o.prevues, observees: null }, notes: o.notes ?? "" }, ms, alea)] };
}
/** Correction libre d'une sortie (lieu, note écrite, dérangement, annulation). @param {Etat} etat @param {string} idS @param {Partial<Pick<Entree, "notes" | "derangement" | "issue" | "spotId" | "zone">>} x @param {number} ms @returns {Etat} */
export const corriger = (etat, idS, x, ms) => changer(etat, idS, (s) => {
  if (x.spotId !== undefined && x.spotId !== s.spotId) return { ...corrigee(s, x, ms), instantane: null, conditions: { ...s.conditions, prevues: null } }; // autre spot : la note figée n'était pas la sienne
  return corrigee(s, x, ms);
});

// ——— Apprentissage (03 § 3.1) : ce qu'une sortie apporte ———

/** Pourquoi une sortie ne compte pas pour la note de son spot ; null : elle compte. @param {Entree} s @param {string} pecheurId @returns {string | null} */
export function horsApprentissage(s, pecheurId) {
  if (s.mode !== "BORD") return "autre mode";
  if (s.importeDe || s.pecheur.id !== pecheurId) return "autre pêcheur";
  if (!s.spotId) return "lieu non choisi";
  if (s.issue !== "capture" && s.issue !== "sans_capture") return LIBELLES[s.issue].toLowerCase();
  if (s.bilanConfirme !== true || s.nombre == null) return "bilan non confirmé";
  if (!(typeof s.effortMin === "number" && s.effortMin > 0)) return "durée inconnue";
  if (s.derangement) return "sortie dérangée";
  if (!s.conditions.prevues) return "prévision du créneau absente";
  const i = s.instantane;
  if (!i || i.publication !== "nombre" || !(typeof i.favorabiliteModele === "number" && i.favorabiliteModele > 0)) return "note du modèle absente ce jour-là";
  return null;
}
/** Sorties exploitables pour la note ajustée. @param {Etat} etat @returns {import("../../bord/v3/ajustement.js").Sortie[]} */
export const exploitables = (etat) => etat.sorties.filter((s) => horsApprentissage(s, etat.pecheur.id) === null)
  .map((s) => ({ spotId: /** @type {string} */ (s.spotId), y: /** @type {number} */ (s.nombre), effortH: /** @type {number} */ (s.effortMin) / 60, note: /** @type {number} */ (s.instantane?.favorabiliteModele), bilanConfirme: s.bilanConfirme, debut: s.debut }));
/** Ajustement de chaque spot pêché. Une erreur de calcul laisse la note théorique. @param {Etat} etat @returns {Record<string, ReturnType<typeof ajuster>>} */
export function ajustements(etat) {
  const l = exploitables(etat);
  /** @type {Record<string, ReturnType<typeof ajuster>>} */
  const r = {};
  for (const spot of new Set(l.map((s) => s.spotId))) { try { r[spot] = ajuster(spot, l, { depuis: etat.remises[spot] ?? null }); } catch { /* note théorique */ } }
  return r;
}
/** Versions d'ajustement : une de plus quand le multiplicateur d'un spot change ; jamais réécrites (03 § 4.6). @param {Etat} etat @param {number} ms @returns {Etat} */
export function versionner(etat, ms) {
  const nouvelles = [];
  for (const [spotId, a] of Object.entries(ajustements(etat))) {
    if (a.etat === "theorique") continue;
    const d = [...etat.versionsAjustement].reverse().find((v) => v.spotId === spotId && v.pecheur === etat.pecheur.id);
    if (d && !d.remiseAZero && d.sorties === a.sorties && Math.abs(d.theta - a.theta) < 1e-9) continue;
    nouvelles.push({ spotId, pecheur: etat.pecheur.id, version: (d?.version ?? 0) + 1, at: iso(ms), sorties: a.sorties, theta: a.theta, q05: a.q05, q95: a.q95, b0: 10, bornes: [0.8, 1.25], versionModele: VERSION_MODELE, remiseAZero: false });
  }
  return nouvelles.length ? { ...etat, versionsAjustement: [...etat.versionsAjustement, ...nouvelles] } : etat;
}
/** « Remettre à zéro ce spot » : note théorique exacte ; sorties et versions gardées (AC-P8-03). @param {Etat} etat @param {string} spotId @param {number} ms @returns {Etat} */
export function remettreAZero(etat, spotId, ms) {
  const d = [...etat.versionsAjustement].reverse().find((v) => v.spotId === spotId);
  return { ...etat, remises: { ...etat.remises, [spotId]: iso(ms) }, versionsAjustement: [...etat.versionsAjustement, { spotId, pecheur: etat.pecheur.id, version: (d?.version ?? 0) + 1, at: iso(ms), sorties: 0, theta: 1, q05: null, q95: null, b0: 10, bornes: [0.8, 1.25], versionModele: VERSION_MODELE, remiseAZero: true }] };
}

// ——— Les notes face aux sorties (AE-05) ———

export const CLASSES = /** @type {const} */ ([[0, 39], [40, 59], [60, 74], [75, 100]]);
export const SEUIL_BILAN = Object.freeze({ sorties: 40, avecPrise: 10, bredouilles: 10 });
/** Aire ROC : probabilité qu'une sortie avec prise ait eu un score plus haut qu'une bredouille (égalités : un demi). @param {number[]} avec @param {number[]} sans */
const aire = (avec, sans) => avec.reduce((t, a) => t + sans.reduce((u, b) => u + (a > b ? 1 : a === b ? 0.5 : 0), 0), 0) / (avec.length * sans.length);
/**
 * K-03 (AE-05, PT9-12) : aire ROC de la note × durée, avec son intervalle à 90 % (1 000 rééchantillonnages, graine fixe) ; le
 * verdict porte sur la borne basse : mieux que le hasard si elle dépasse 0,5 ; la barre de 0,7 seulement dès 50 prises et 50
 * bredouilles. @param {import("../../bord/v3/ajustement.js").Sortie[]} l
 */
export function discrimination(l) {
  const A = l.filter((s) => s.y > 0).map((s) => s.note * s.effortH), B = l.filter((s) => s.y === 0).map((s) => s.note * s.effortH);
  if (!A.length || !B.length) return null;
  let g = 20261216; const u = () => { g = (g * 16807) % 2147483647; return g / 2147483647; }, tirer = (/** @type {number[]} */ x) => x.map(() => x[Math.floor(u() * x.length)]);
  const t = Array.from({ length: 1000 }, () => aire(tirer(A), tirer(B))).sort((a, b) => a - b), bas = t[50], haut = t[949];
  return { aire: aire(A, B), bas, haut, verdict: A.length >= 50 && B.length >= 50 && bas >= 0.7 ? "les notes séparent bien les bonnes journées des mauvaises" : bas > 0.5 ? "les notes font mieux que le hasard" : "pas encore de différence établie avec le hasard" };
}
/** Agrégats, sur l'appareil seulement. @param {Etat} etat */
export function facesorties(etat) {
  const moi = etat.sorties.filter((s) => s.mode === "BORD" && !s.importeDe && s.issue !== "annulee" && s.fin), ok = exploitables(etat);
  const avecPrise = ok.filter((s) => s.y > 0).length, bredouilles = ok.length - avecPrise;
  const classes = CLASSES.map(([a, b]) => { const l = ok.filter((s) => s.note >= a && s.note <= b), h = l.reduce((t, s) => t + s.effortH, 0); return { de: a, a: b, sorties: l.length, heures: h, parHeure: h > 0 ? l.reduce((t, s) => t + s.y, 0) / h : null }; });
  const manque = { sorties: Math.max(0, SEUIL_BILAN.sorties - ok.length), avecPrise: Math.max(0, SEUIL_BILAN.avecPrise - avecPrise), bredouilles: Math.max(0, SEUIL_BILAN.bredouilles - bredouilles) };
  return { completes: ok.length, avecPrise, bredouilles, sansBilan: moi.filter((s) => s.issue === "resultat_inconnu").length, horsCompte: moi.length - ok.length, total: moi.length, classes, manque, concluant: !manque.sorties && !manque.avecPrise && !manque.bredouilles, roc: !manque.sorties && !manque.avecPrise && !manque.bredouilles ? discrimination(ok) : null };
}
/** Sorties et poissons d'un spot, du pêcheur de l'appareil (bulle de la carte, AC-P4-03). @param {Etat | null} etat @param {string} spotId */
export function auSpot(etat, spotId) {
  const l = (etat?.sorties ?? []).filter((s) => s.spotId === spotId && s.mode === "BORD" && !s.importeDe && s.issue !== "annulee" && s.issue !== "absence_saisie");
  return { sorties: l.length, poissons: l.reduce((a, s) => a + Math.max(s.nombre ?? 0, s.prises.length), 0) };
}

/**
 * Rubrique « D'après tes sorties » (03 § 6, AC-P8-01) : sous le seuil, seulement ce qui manque ; ensuite des comptes de
 * conditions prévues, sorties avec prise et bredouilles côte à côte. Descriptif : aucun effet.
 * @param {Etat | null} etat @param {string} spotId
 */
export function apresSorties(etat, spotId) {
  const l = etat ? etat.sorties.filter((s) => s.spotId === spotId && ((x) => x === null || x === "note du modèle absente ce jour-là")(horsApprentissage(s, etat.pecheur.id))) : [];
  const avec = l.filter((s) => (s.nombre ?? 0) > 0), sans = l.filter((s) => s.nombre === 0), manquantes = { sorties: Math.max(0, 5 - l.length), avecPrise: Math.max(0, 2 - avec.length) };
  if (manquantes.sorties || manquantes.avecPrise) return { sorties: l.length, avecPrise: avec.length, manquantes, lignes: [] };
  const classes = /** @type {[string, (p: any) => string | null][]} */ ([["Marée", (p) => p.maree], ["Coefficient", (p) => (typeof p.coef === "number" ? `${Math.floor(p.coef / 20) * 20} à ${Math.floor(p.coef / 20) * 20 + 19}` : null)], ["Lumière", (p) => p.lumiere], ["Vent", (p) => (typeof p.ventMs === "number" ? `force ${forceBeaufort(p.ventMs)}` : null)]]);
  const compte = (/** @type {Entree[]} */ q, /** @type {(p: any) => string | null} */ f) => {
    /** @type {Record<string, number>} */
    const r = {};
    for (const s of q) { const k = f(s.conditions.prevues ?? {}); if (k) r[k] = (r[k] ?? 0) + 1; } return r; };
  return { sorties: l.length, avecPrise: avec.length, manquantes, lignes: classes.map(([nom, f]) => ({ nom, avec: compte(avec, f), sans: compte(sans, f) })) };
}

// ——— Reprise du journal actuel (JRN-03) : rien n'est effacé ni déplacé, l'entrée d'origine est gardée telle quelle ———

const nombreOuNul = (/** @type {unknown} */ v) => { const x = typeof v === "number" ? v : typeof v === "string" && v.trim() ? Number(v.replace(",", ".")) : NaN; return Number.isFinite(x) ? x : null; };
/** Décalage de Paris à une date, en millisecondes. @param {number} ms */
const parisVers = (ms) => { const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date(ms)).map((x) => [x.type, x.value])); return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute) - ms; };
/** Instant d'une date et d'une heure de Paris ; null si illisible. @param {string} jour @param {string} heure */
export function instantParis(jour, heure) {
  const m = /^(\d{1,2})[:h](\d{2})$/.exec(heure ?? ""); if (!/^\d{4}-\d{2}-\d{2}$/.test(jour ?? "") || !m || +m[1] > 23 || +m[2] > 59) return null;
  const t = Date.parse(`${jour}T${m[1].padStart(2, "0")}:${m[2]}:00Z`); return Number.isFinite(t) ? t - parisVers(t - parisVers(t)) : null;
}
/** Entrée BORD du journal actuel → V3 ; sans nombre de prises : résultat inconnu, jamais une bredouille. @param {string} guide @param {any} e @param {Etat} etat @returns {Entree | null} */
function depuisV2Bord(guide, e, etat) {
  if (!e || typeof e !== "object" || !e.date || e.deleted) return null;
  const n = nombreOuNul(e.fish), d = nombreOuNul(e.duree), h = d != null && d > 0 && d <= 24 ? d : null, t = instantParis(e.date, e.heure) ?? instantParis(e.date, "12:00"); // durée absurde (« 1e10 ») : inconnue, jamais une date impossible (CT-65)
  if (t == null) return null;
  const entier = n != null && Number.isInteger(n) && n >= 0;
  return { ...entree(etat, { debut: iso(t) }, t, () => 0), id: `v2-${guide}-${e.id}`, spotId: e.spotId != null ? String(e.spotId) : null, zone: String(e.spotName ?? e.spotId ?? ""), fin: iso(t + (h ? h * 36e5 : 0)), effortMin: h ? h * 60 : null,
    nombre: entier ? n : null, bilanConfirme: entier, issue: entier ? (n > 0 ? "capture" : "sans_capture") : "resultat_inconnu", leurres: e.lure ? [String(e.lure)] : [], notes: String(e.note ?? ""), conditions: { prevues: null, observees: e.cond ?? null }, aSauvegarder: false, origineV2: e };
}
/** Sortie en bateau du journal actuel → V3, gardée à part (mode BATEAU). @param {any} e @param {Etat} etat @returns {Entree | null} */
function depuisV2Bateau(e, etat) {
  if (!e || typeof e !== "object" || e.deleted || !e.id) return null;
  const a = instantParis(e.date, e.start), b = instantParis(e.date, e.end); if (a == null || b == null) return null;
  const prises = Array.isArray(e.catches) ? e.catches : null, n = prises ? prises.reduce((/** @type {number} */ t, /** @type {any} */ c) => t + Math.max(0, nombreOuNul(c?.n) ?? 0), 0) : null, fin = b > a ? b : b + 864e5;
  return { ...entree(etat, { debut: iso(a) }, a, () => 0), id: `v2-bateau-${e.id}`, mode: "BATEAU", spotId: e.spotId ?? null, zone: "Offshore", fin: iso(fin), effortMin: (fin - a) / 6e4, nombre: n, bilanConfirme: e.bredouille === true || (n ?? 0) > 0,
    issue: n ? "capture" : e.bredouille === true ? "sans_capture" : "resultat_inconnu", notes: String(e.notes ?? e.note ?? ""), aSauvegarder: false, origineV2: e };
}
/**
 * Ajoute au journal V3 les sorties du journal actuel qui n'y sont pas encore. `lire` rend les textes du stockage actuel,
 * jamais modifiés ; ses spots ajoutés (`bar:myspots:…`) viennent avec elles. Une sortie corrigée depuis en V3 garde sa correction. Une sortie
 * en bateau ne se corrige que là-bas : corrigée ou supprimée depuis, elle l'est aussi ici (CT-43). @param {Etat} etat @param {Record<string, string | null>} textes
 */
export function reprendreV2(etat, textes) {
  const connus = new Set(etat.sorties.map((s) => s.id)), ajout = [], illisibles = []; let ecartees = 0; // sorties refusées une à une, comptées (CT-64)
  const bateau = new Map(etat.sorties.filter((s) => s.mode === "BATEAU" && !s.importeDe).map((s) => [s.id, s])), refaites = /** @type {Map<string, Entree | null>} */ (new Map());
  const spotsConnus = new Set([...etat.spots.map((s) => s.id), ...(etat.spotsRetires ?? [])]), spots = [];
  for (const [cle, texte] of Object.entries(textes)) {
    if (!texte) continue;
    let l; try { l = JSON.parse(texte); } catch { l = null; }
    if (!Array.isArray(l)) { illisibles.push(cle); continue; }
    if (cle.startsWith("bar:myspots:")) { for (const r of l) { const s = depuisV2(r); if (s && !spotsConnus.has(s.id)) { spotsConnus.add(s.id); spots.push(s); } } continue; }
    const guide = cle.replace(/^bar:journal:/, "");
    if (cle === "bar:offshore:trips") for (const e of l) {
      const a = bateau.get(`v2-bateau-${e?.id}`); if (!a) continue;
      if (e.deleted === true) refaites.set(a.id, null);
      else if (JSON.stringify(e) !== JSON.stringify(a.origineV2)) { const s = depuisV2Bateau(e, etat); if (s) refaites.set(a.id, { ...s, pecheur: a.pecheur, version: a.version + 1 }); }
    }
    for (const e of l) {
      let s = null; try { s = cle === "bar:offshore:trips" ? depuisV2Bateau(e, etat) : depuisV2Bord(guide, e, etat); } catch { s = null; }
      if (s && connus.has(s.id)) continue;
      if (s && sortieLue(s)) { connus.add(s.id); ajout.push(s); } else if (e && typeof e === "object" && !e.deleted) ecartees++; // ni reprise ni perdue en silence
    }
  }
  const gardees = refaites.size ? etat.sorties.flatMap((s) => { const r = refaites.get(s.id); return r === undefined ? [s] : r ? [r] : []; }) : etat.sorties;
  return { etat: ajout.length || spots.length || refaites.size ? { ...etat, sorties: [...gardees, ...ajout], spots: [...etat.spots, ...spots] } : etat, ajoutees: ajout.length, spots: spots.length, illisibles, ecartees };
}

// ——— Export, import, effacement (P9, P12) ———

/** Contenu exporté (06 § 7). `sansCoordonnees` (coché par défaut) : aucune coordonnée d'un spot personnel ne sort, où qu'elle soit dans une sortie (CT-45), ni dans le nom d'un spot personnel ou du pêcheur (contrôle de la phase 11). @param {Etat} etat @param {{ sansCoordonnees?: boolean }} o @param {number} ms */
export const exporter = (etat, { sansCoordonnees = true }, ms) => ({ schema: SCHEMA, version: VERSION, exporteLe: iso(ms), pecheur: sansCoordonnees ? sansPositions(etat.pecheur) : etat.pecheur, sorties: etat.sorties.map((s) => (sansCoordonnees ? sortiePartagee(s) : s)),
  versionsAjustement: etat.versionsAjustement, remises: etat.remises, spotsPersonnels: etat.spots.map((s) => (sansCoordonnees ? { id: s.id, nom: sansPositions(s.nom) } : s)), ...(etat.illisibles?.length ? { illisibles: sansCoordonnees ? sansLibre(sansPositions(etat.illisibles)) : etat.illisibles } : {}) });
/** Moyennes météo d'une sortie V2 BATEAU (`cond`), calculées par la V2 (même liste que `COND_KEYS` de src/bateau/offshore.js, recopiée : le bord n'importe
 * jamais le bateau, PF-20). */
const COND_V2 = new Set(["wind", "gust", "dir", "wave", "waveDir", "period", "swell", "swellPeriod", "sst", "pressure", "dp24", "cloud", "coef", "tideH", "hour", "doy"]);
/** Deux moyennes V2 qui ressemblent à une position de la côte (latitude 41 à 52, longitude -6 à 10, quatre décimales ou plus) partent quand même : une
 * vraie moyenne y perd au pire deux valeurs dans l'export partagé, jamais une position. @param {string} k @param {Record<string, any>} c */
const tropPres = (k, c) => { const j = jeton(c[k]); if (!j || j.dec < 4) return false;
  return Object.entries(c).some(([q, v]) => { const i = q !== k && COND_V2.has(q) ? jeton(v) : null; if (!i || i.dec < 4) return false; const [a, b] = [j.v, i.v]; return (a >= 41 && a <= 52 && b >= -6 && b <= 10) || (b >= 41 && b <= 52 && a >= -6 && a <= 10); }); };
const CONDITIONS = "\u0000conditions"; // clé de travail, jamais celle d'un champ
/** Sortie partagée (CT-117) : `sansPositions`, puis la règle des parties libres (`sansLibre`) partout, sauf dans les nombres que l'application calcule
 * elle-même (`instantane`, `conditions.prevues`, et les moyennes de l'entrée V2 reprise, `origineV2` ; relecture) ; l'ordre des champs est gardé. @param {any} s */
const sortiePartagee = (s) => {
  const p = sansPositions(s); if (!p || typeof p !== "object" || Array.isArray(p)) return p;
  // Les conditions (hors prévision) sont jugées avec le reste de la sortie : une position dont une moitié est dans les observations et l'autre ailleurs part.
  const { instantane, origineV2, conditions, ...reste } = p, avecC = conditions && typeof conditions === "object" && !Array.isArray(conditions), { prevues, ...obs } = avecC ? conditions : {};
  const { [CONDITIONS]: cl, ...libre } = sansLibre({ ...reste, [CONDITIONS]: avecC ? obs : conditions });
  const c = avecC ? { ...("prevues" in conditions ? { prevues } : {}), ...(cl ?? {}) } : cl;
  // Entrée V2 reprise : seules les moyennes météo que la V2 calcule elle-même (`cond`, clés connues) restent telles quelles ; le reste passe par la règle des
  // parties libres (relecture de CT-117 : une position rangée sous `tideH` ou `heureA` ne sort pas).
  const o2 = origineV2 && typeof origineV2 === "object" && !Array.isArray(origineV2) ? (() => { const { cond, ...r } = origineV2, connues = cond && typeof cond === "object" && !Array.isArray(cond) ? Object.fromEntries(Object.entries(cond).filter(([k, v]) => COND_V2.has(k) && typeof v === "number" && !tropPres(k, cond))) : null;
    const autres = cond && typeof cond === "object" && !Array.isArray(cond) ? Object.fromEntries(Object.entries(cond).filter(([k]) => !(connues && k in connues))) : cond, l = sansLibre({ ...r, ...(cond !== undefined ? { [CONDITIONS]: autres } : {}) }), { [CONDITIONS]: ca, ...rr } = l;
    return { ...rr, ...(cond !== undefined ? { cond: connues ? { ...connues, ...(ca && typeof ca === "object" ? ca : {}) } : ca } : {}) }; })() : sansLibre(origineV2);
  const tout = { ...libre, ...("instantane" in p ? { instantane } : {}), ...("origineV2" in p ? { origineV2: o2 } : {}), ...("conditions" in p ? { conditions: c } : {}) };
  return Object.fromEntries(Object.keys(p).filter((k) => k in tout).map((k) => [k, tout[k]]));
};
/** Nombres de tout un sous-arbre ; sous un nom de mesure, seulement à la précision d'une position (trois décimales ou plus). @param {any} x @param {boolean} mesure @param {Jeton[]} [l] @returns {Jeton[]} */
const feuilles = (x, mesure, l = []) => {
  if (Array.isArray(x)) for (const v of x) feuilles(v, mesure, l);
  else if (x && typeof x === "object") for (const [k, v] of Object.entries(x)) feuilles(v, mesure || MESURE.test(k), l);
  else { const j = jeton(x); if (j && (!mesure || j.dec >= 3)) l.push(j); }
  return l;
};
/** Parties libres (observations, champs inconnus, entrées illisibles ; CT-117) : deux nombres qui font une position partent, même rangés dans deux objets ou
 * deux tableaux imbriqués différents (`[[48.12345], [-4.65432]]`), ou sous des noms de mesure à la précision d'une position (`poidsA`, `poidsB`).
 * L'enfant qui les porte part (un tableau, entier). Les séries de mesures à deux décimales (« [52.25, 61.75] ») restent. @param {any} x @param {boolean} [mesure] @returns {any} */
const sansLibre = (x, mesure = false) => {
  if (!x || typeof x !== "object") return x;
  const enfants = /** @type {[string | number, any][]} */ (Array.isArray(x) ? x.map((v, i) => [i, v]) : Object.entries(x)), sous = (/** @type {string | number} */ k) => mesure || (typeof k === "string" && MESURE.test(k));
  const l = enfants.flatMap(([k, v]) => feuilles(v, sous(k)).map((j) => ({ k, j }))), pris = new Set([...paires(l.map((e) => e.j), Infinity)].map((i) => l[i].k));
  if (Array.isArray(x)) return pris.size ? RETIREE : x.map((v) => sansLibre(v, mesure));
  return Object.fromEntries(enfants.filter(([k]) => !pris.has(k)).map(([k, v]) => [k, sansLibre(v, sous(k))]));
};
/** Copie sans aucune position (lat, lon, gps, coordonnées), à toute profondeur : par le nom du champ, et par une seule règle de valeurs pour le texte,
 * les tableaux et les objets (`paire`) : deux nombres qui tiennent dans une latitude et une longitude, à la précision d'une position ; plus les
 * degrés-minutes(-secondes) et « N48.123 W004.65 ». Jamais un poids ou une mesure (CT-45, CT-61, CT-62, CT-81, CT-93). @param {any} x @returns {any} */
export const sansPositions = (x) => {
  if (Array.isArray(x)) { const n = x.map(jeton); return paires(n, Infinity).size ? RETIREE : x.map((v) => sansPositions(v)); } // un tableau qui contient une position (altitude comprise) part entier, ses deux nombres voisins ou non (P11-R3)
  if (typeof x === "string") { const t = decode(x); return sansPrecises(sansCouples(sansCodes(t).replace(NMEA, RETIREE).replace(NMEA_COLLE, RETIREE).replace(DMS, RETIREE).replace(DM_PREFIXE, RETIREE).replace(DM_SANS_SIGNE, RETIREE))).replace(MOITIE, RETIREE); }
  if (!x || typeof x !== "object") return x;
  const xy = "x" in x && "y" in x; // `x` et `y` ensemble : un point ; seuls, un autre sens (CT-61)
  // Nombres d'un objet sous des noms neutres (`{ p, q }`, `{ a, b, c }`), en nombre ou en texte : deux d'entre eux qui font une position partent (CT-81, CT-93).
  const neutres = Object.entries(x).filter(([k]) => !MESURE.test(k)), pris = new Set([...paires(neutres.map(([, v]) => jeton(v)), Infinity)].map((i) => neutres[i][0]));
  return Object.fromEntries(Object.entries(x).filter(([k]) => !dePosition(k) && !(xy && (k === "x" || k === "y")) && !pris.has(k)).map(([k, v]) => [k, MESURE.test(k) && Array.isArray(v) ? mesures(v) : sansPositions(v)]));
};
/** Série d'une mesure (`tailles`, `vent`) : seule la précision d'une position (trois décimales ou plus) la fait retirer ; « [52.25, 61.75] » reste (relecture séparée). @param {any[]} l */
const mesures = (l) => (paires(l.map((v) => { const j = jeton(v); return j && j.dec >= 3 ? j : null; })).size ? RETIREE : l.map((v) => sansPositions(v)));
/** Adresse copiée (`%C2%B0`, `%22`, `+`), une adresse seulement (« 50%20 ok » reste tel quel), lue en clair avant la recherche : une position encodée ne passe pas (relecture séparée). @param {string} t */
const decode = (t) => { if (!/:\/\/|%C2%B0|%22|%2C/i.test(t)) return t; try { return decodeURIComponent(t.replace(/\+/g, " ")); } catch { return t; } };
const RETIREE = "(position retirée)";
const MOTS_POSITION = new Set(["lat", "lon", "lng", "latitude", "longitude", "latlng", "latlon", "gps", "geo", "geojson", "geohash", "geometry", "coord", "coords", "coordinates", "coordonnees", "coordonnées", "position", "pos", "location", "loc", "bbox", "centre", "center", "point"]);
/** Nom d'une mesure : jamais une position. */
const MESURE = /poids|weight|taille|size|longueur|length|kg|cm|mm|effort|vent|wind|rafale|gust|houle|wave|coef|temp|eau|air|pression|pressure|nombre|count|duree|durée|minute|note|multipl|prix|price|direction|nuage|cloud|pct|period|période|periode|sst|tide|marée|maree|swell|hour|heure|doy/i; // conditions V2 BATEAU (`cond`) comprises (relecture de CT-117)
/** Nom de champ qui porte une position, seul ou composé (`start_lat`, `latDeg`). @param {string} k */
const dePosition = (k) => k.replace(/([a-z])([A-Z])/g, "$1_$2").toLowerCase().split(/[^a-zàâéèêîôûç]+/).some((m) => MOTS_POSITION.has(m));
const dansLeMonde = (/** @type {number} */ a, /** @type {number} */ b) => (Math.abs(a) <= 90 && Math.abs(b) <= 180) || (Math.abs(b) <= 90 && Math.abs(a) <= 180);
/** @typedef {{ v: number, dec: number, signe: boolean }} Jeton */
/** Nombre écrit (« -4,65432 ») : valeur, décimales, signe. @param {string} t @returns {Jeton} */
const lu = (t) => { const d = t.replace("-", "").split(/[.,]/)[1] ?? ""; return { v: Number(t.replace(",", ".")), dec: d.length, signe: t.startsWith("-") }; };
/** Valeur d'un tableau ou d'un objet : un nombre, ou un texte qui n'est qu'un nombre ; null sinon. @param {unknown} v @returns {Jeton | null} */
const jeton = (v) => { if (typeof v === "number") return Number.isFinite(v) && !/e/i.test(String(v)) ? lu(String(v)) : null;
  const m = typeof v === "string" ? /^\s*[NSEOW]?\s*([-+]?\d+(?:[.,]\d+)?)\s*°?\s*[NSEOW]?\s*$/.exec(v) : null; return m ? lu(m[1].replace("+", "")) : null; }; // « 48.12345 N » aussi
/** « 14.30 », « 15.45 » : deux heures, jamais une position (CT-98). @param {Jeton} a @param {Jeton} b */
const heures = (a, b) => [a, b].every((x) => x.dec === 2 && !x.signe && x.v < 24 && Math.round((x.v % 1) * 100) < 60);
/**
 * La règle unique (texte, tableau, objet) : deux nombres qui tiennent dans une latitude et une longitude, avec trois décimales ou plus (environ 100 m),
 * ou deux (environ 1 km) dès que l'un dépasse 10 ; jamais deux heures. @param {Jeton} a @param {Jeton} b
 */
const paire = (a, b) => a.dec >= 2 && b.dec >= 2 && (Math.min(a.dec, b.dec) >= 3 || Math.max(Math.abs(a.v), Math.abs(b.v)) >= 10) && dansLeMonde(a.v, b.v) && !heures(a, b);
/** Indices des valeurs qui font une position, deux à deux, dans une liste (tableau ou objet). `portee` : écart maximal entre les deux ; un tableau ou un
 * objet n'en a pas, une position y est retirée même si d'autres valeurs séparent ses deux nombres (P11-R3). @param {(Jeton | null)[]} l @param {number} [portee] @returns {Set<number>} */
const paires = (l, portee = 3) => { const pris = /** @type {Set<number>} */ (new Set());
  for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length && j <= i + portee; j++) { const a = l[i], b = l[j]; if (a && b && !pris.has(i) && !pris.has(j) && paire(a, b)) { pris.add(i); pris.add(j); } }
  return pris; };
/** Phrase NMEA d'un GPS (« $GPGGA,…,4807.038,N,00439.259,W,… », « $GPRMC », « GPGLL ») : latitude en ddmm.mmm et longitude en dddmm.mmm, chacune suivie de son
 * hémisphère (P11-R3). */
const NMEA = /(?<![\d.])\d{4}(?:[.,]\d+)?\s*,\s*[NS]\s*,\s*\d{3,5}(?:[.,]\d+)?\s*,\s*[EW](?![A-Za-zÀ-ÿ])/g;
/** Même forme, collée (CT-113) : « 4812.345N 00439.259W », « 4812.345 N / 00439.259 W » : latitude ddmm.mmm, longitude dddmm.mmm, chacune avec son hémisphère. */
const NMEA_COLLE = /(?<![\d.])\d{4}[.,]\d+\s?[NS](?![A-Za-zÀ-ÿ])[\s,;/|-]*\d{5}[.,]\d+\s?[EOW](?![A-Za-zÀ-ÿ])/g;
/** Hémisphère collé devant des degrés-minutes (CT-113) : « N48 07.407 », « W004 39.259 » : chacun part, la latitude comme la longitude. */
const DM_PREFIXE = /(?<![A-Za-zÀ-ÿ\d])[NSEOW]\d{1,3}(?:\s*°\s*|\s+)\d{1,2}[.,]\d+/g;
/** Seconde moitié d'une position dont la première vient de partir (CT-113, relecture) : « N (position retirée) 004 39.259 », « W 004°39 » collés à
 * « (position retirée) » ; la longitude ne reste jamais seule. */
const MOITIE = /\(position retirée\)\s?[,;/]?\s?[NSEOW]?\s?\d{1,3}(?:\s*°\s*|\s+)\d{1,2}(?:[.,]\d+)?(?:\s*['′])?(?:\s?[NSEOW](?![A-Za-zÀ-ÿ]))?/g;
/** Degrés, minutes et secondes : « 48°07'24"N », « 4° 39′ W » ; sans l'apostrophe, seulement avec un hémisphère en capitale, « 48°07.4 N » (CT-93) :
 * « 315° 12 nœuds » reste une direction et une vitesse. */
const DMS = /\d{1,3}\s*°\s*\d{1,2}(?:[.,]\d+)?\s*['′](?:\s*\d{1,2}(?:[.,]\d+)?\s*["″])?\s*[NSEOW]?|\d{1,3}\s*°\s*\d{1,2}(?:[.,]\d+)?\s*[NSEOW](?![A-Za-zÀ-ÿ])/g;
/** Degrés-minutes sans « ° », suivis d'un hémisphère en capitale : « 48 07 24 N », « 48 07.40N », « 48'07.4 N » (CT-93 ; jamais un « s » de mot, CT-82). */
const DM_SANS_SIGNE = /(?<![\d.,])\d{1,3}[\s'′]+\d{1,2}(?:[.,]\d+)?(?:[\s'′"″]+\d{1,2}(?:[.,]\d+)?)?\s*["″]?\s*[NSEOW](?![A-Za-zÀ-ÿ])/g;
const NOMBRE = /[-+]?\d+(?:[.,]\d+)?/g, LETTRE = "A-Za-zÀ-ÿ";
/** Entre deux nombres d'une position : signes et ponctuation (`|`, `&`, `+`, `~`, tirets, guillemets, accolades), « et », « puis », « vers », « lat », « lon », une lettre
 * d'hémisphère en capitale (jamais un « s » ou un « e » d'un mot, CT-82 ; CT-93). */
const ENTRE = new RegExp(`^(?:[\\s;,/°:=|&"'{}()\\[\\]~+*×.—–−-]|(?<![${LETTRE}])(?:et|and|puis|vers|to|sur|by|x|lat|latitude|lon|lng|long|longitude|nord|sud|est|ouest|north|south|east|west)(?![${LETTRE}])|(?<![${LETTRE}])[NSEOW](?![${LETTRE}]))*$`, "i");
const UNITE = /^\s*°?\s*(?:kg|g|cm|mm|km|m|nœuds?|kn|°C|%|l|h|min|€)(?![A-Za-zÀ-ÿ])/i;
/**
 * Positions écrites en clair dans un texte (CT-45, CT-61, CT-62, CT-81, CT-82, CT-93) : deux nombres à la suite, séparés seulement par des signes ou
 * des mots de liaison (ENTRE), qui font une `paire`. Une suite de nombres suivie d'une unité (« 1.250, 2.500 et 3.000 kg ») est une mesure, sauf à
 * quatre décimales ou plus, la précision d'une position (« 48.12345, -4.65432 m du phare »). @param {string} texte
 */
const sansCouples = (texte) => {
  const n = [...texte.matchAll(NOMBRE)].map((m) => ({ s: /** @type {number} */ (m.index), e: /** @type {number} */ (m.index) + m[0].length, ...lu(m[0]) }));
  const lie = (/** @type {number} */ i) => i + 1 < n.length && ENTRE.test(texte.slice(n[i].e, n[i + 1].s)) && !UNITE.test(texte.slice(n[i].e, n[i + 1].s)) && texte.slice(n[i].e, n[i + 1].s).length <= 20;
  /** @type {[number, number][]} */ const retirer = [];
  for (let i = 0; i < n.length; ) {
    let j = i; while (lie(j)) j++; // suite de nombres liés, de i à j
    const suite = n.slice(i, j + 1), mesure = suite.length > 1 && UNITE.test(texte.slice(n[j].e)) && Math.max(...suite.map((x) => x.dec)) <= 3;
    if (!mesure) for (let k = 0; k + 1 < suite.length; ) { const a = suite[k], b = suite[k + 1];
      if (paire(a, b)) { let s = a.s, e = b.e; const avant = /(?:^|[^A-Za-zÀ-ÿ])([NS]\s?)$/.exec(texte.slice(0, s)); if (avant) s -= avant[1].length; const apres = /^\s?°?\s?(?:[EOW](?![A-Za-zÀ-ÿ]))?/.exec(texte.slice(e)); if (apres) e += apres[0].trimEnd().length; retirer.push([s, e]); k += 2; } else k++; }
    i = j + 1;
  }
  return retirer.reverse().reduce((t, [s, e]) => t.slice(0, s) + RETIREE + t.slice(e), texte);
};

/**
 * Précision d'une position (CT-113) : deux nombres d'au moins quatre décimales chacun (environ 10 m), sans unité après eux, qui tiennent dans une
 * latitude et une longitude, à 30 signes l'un de l'autre au plus, partent, quels que soient les mots entre eux (« 48.12345 (spot) -4.65432 »,
 * « position GPS 48.123456 sur -4.654321 », « 48.1234 − 4.5678 »). Un poids (« 2.3456 kg »), une épaisseur (« 0.2800 mm ») ou une heure restent.
 * À trois décimales, quand l'un dépasse 10 (« 48.123 sur le spot à -4.654 », CT-117) : une liste de poids sans unité reste sous 10 kg (« 1.250 puis 2.500 »). @param {string} texte
 */
const sansPrecises = (texte) => {
  const n = [...texte.matchAll(NOMBRE)].map((m) => ({ s: /** @type {number} */ (m.index), e: /** @type {number} */ (m.index) + m[0].length, ...lu(m[0]) })).filter((x) => x.dec >= 3 && !UNITE.test(texte.slice(x.e)));
  /** @type {[number, number][]} */ const retirer = [];
  for (let k = 0; k + 1 < n.length; ) { const a = n[k], b = n[k + 1];
    if (b.s - a.e <= 30 && !/\n/.test(texte.slice(a.e, b.s)) && (Math.min(a.dec, b.dec) >= 4 || Math.max(Math.abs(a.v), Math.abs(b.v)) >= 10) && paire(a, b)) { retirer.push([a.s, b.e]); k += 2; } else k++; }
  return retirer.reverse().reduce((t, [s, e]) => t.slice(0, s) + RETIREE + t.slice(e), texte);
};

/** Code Plus de Google Maps (« 8CVV7GXH+2V », « 7GXH+2V Brest ») : quatre à huit signes de son alphabet, « + », puis deux ou trois ; au moins un chiffre (CT-117). */
const PLUS_CODE = /(?<![A-Za-z0-9+])(?=[A-Z0-9+]*\d)[2-9CFGHJMPQRVWX]{4,8}\+[2-9CFGHJMPQRVWX]{2,3}(?![A-Za-z0-9])/gi;
/** Geohash de la France métropolitaine et de ses côtes (préfixes gb, gc, u0, u1, ez, sp), précis à 1 km ou mieux (six signes et plus), avec au moins un
 * chiffre : jamais un mot (« spectre ») ni un identifiant de l'application, qui commence par « s- » et un « m » (CT-117). */
const GEOHASH = /(?<![A-Za-z0-9])(?:gb|gc|u0|u1|ez|sp)(?=[0-9b-hjkmnp-z]*\d)[0-9b-hjkmnp-z]{4,10}(?![A-Za-z0-9])/g;
/** UTM (« 30U 412345 5364321 ») et Lambert (93 : « X 145678 Y 6845321 » ; II étendu) : un nombre de six chiffres (100 000 à 1 300 000) et un de sept
 * (1 600 000 à 7 200 000), à 20 signes l'un de l'autre au plus, séparés par des signes, des espaces ou les lettres X, Y, E, N (CT-117). */
const METRES = /(?<![\d.,])(\d{6,7})(?:[.,]\d+)?(\s*m)?((?:[\s,;/:=|()]|(?<![A-Za-zÀ-ÿ])[XYENO](?![A-Za-zÀ-ÿ])){1,20})(\d{6,7})(?:[.,]\d+)?(?![\d.,])/g;
/** Poids ou distance suivi d'un nombre sans unité, à trois décimales, dont l'un dépasse 10 : « 48.123 kg, -4.654 » (CT-117). « 1.250 kg, 0.800 kg » et
 * les tailles en cm (« 45.125 cm, 38.500 », relecture) restent. */
const APRES_UNITE = /(?<![\d.,])([-+]?\d{1,3}[.,]\d{3,})\s*(?:kg|g|km|m)(?![A-Za-zÀ-ÿ])\s*[,;/]?\s*([-+−]?\s?\d{1,3}[.,]\d{3,})(?![\d.,])(?!\s*(?:kg|g|cm|mm|km|m|°C|%)(?![A-Za-zÀ-ÿ]))/g;
/** @param {string} t */
const sansCodes = (t) => t.replace(PLUS_CODE, RETIREE).replace(GEOHASH, RETIREE)
  .replace(METRES, (m, a, _u, _s, b) => { const [x, y] = [Number(a), Number(b)].sort((p, q) => p - q); return x >= 1e5 && x <= 1.3e6 && y >= 1.6e6 && y <= 7.2e6 && String(Math.trunc(x)).length === 6 && String(Math.trunc(y)).length === 7 ? RETIREE : m; })
  .replace(APRES_UNITE, (m, a, b) => { const p = lu(a), q = lu(b.replace(/\s/g, "").replace("−", "-")); return Math.max(Math.abs(p.v), Math.abs(q.v)) >= 10 && paire(p, q) ? RETIREE : m; });

/** Lecture d'un fichier d'export ; erreur en clair. @param {string} texte */
export function lireExport(texte) {
  let d; try { d = JSON.parse(texte); } catch { throw new Error("Fichier illisible : ce n'est pas un export du journal SPUMY."); }
  if (d?.schema !== SCHEMA || !Array.isArray(d.sorties) || !d.pecheur?.id) throw new Error("Ce fichier n'est pas un export du journal SPUMY.");
  if (!Number.isInteger(d.version) || d.version > VERSION) throw new Error("Fichier fait par une version plus récente de SPUMY : mets d'abord l'application à jour.");
  // Tout est contrôlé avant la moindre écriture (journal-valide.js) : une entrée illisible est écartée et comptée, jamais enregistrée (CT-33, CT-41).
  const lire = (/** @type {any} */ l, /** @type {(x: any) => any} */ f) => (Array.isArray(l) ? l.map(f) : []), lus = (/** @type {any[]} */ l) => l.filter(Boolean);
  const persos = Array.isArray(d.spotsPersonnels) ? d.spotsPersonnels : [], place = (/** @type {any} */ s) => Number.isFinite(s?.lat) && Number.isFinite(s?.lon);
  const sorties = lire(d.sorties, sortieLue), versions = lire(d.versionsAjustement, versionLue), spots = lire(persos.filter(place), (s) => spotLu(s, d.exporteLe)), remises = remisesLues(d.remises);
  const perdues = [sorties, versions, spots].reduce((n, l) => n + l.filter((x) => !x).length, 0) + Object.keys(d.remises && typeof d.remises === "object" ? d.remises : {}).length - Object.keys(remises).length + (Array.isArray(d.illisibles) ? d.illisibles.length : 0);
  return { pecheur: { id: String(d.pecheur.id), nom: String(d.pecheur.nom ?? "") }, sorties: /** @type {Entree[]} */ (lus(sorties)), ecartees: perdues, versionsAjustement: lus(versions), remises, spots: lus(spots), sansPosition: persos.filter((/** @type {any} */ s) => !place(s)).map((/** @type {any} */ s) => ({ id: String(s?.id ?? ""), nom: String(s?.nom ?? "") })) };
}
/** À qui est ce fichier ? Après un effacement ou sur un autre téléphone, l'identifiant de l'appareil n'est plus celui du fichier : seule la personne le sait (CT-06). @param {Etat} etat @param {{ pecheur: { id: string } }} d */
export const aDemander = (etat, d) => d.pecheur.id !== etat.pecheur.id;
/**
 * Import sans perte. `qui` : « moi » (ma propre sauvegarde : elle complète le journal, et je peux la corriger) ou « autre » (gardée à part,
 * `importeDe`, sans effet sur mes notes). Le même appareil n'a rien à dire. Entre deux versions d'une sortie, la plus récente est gardée. `sansPosition` :
 * spots ajoutés que le fichier nomme sans leur position, et que l'appareil n'a pas. @param {Etat} etat @param {ReturnType<typeof lireExport>} fichier @param {"moi" | "autre"} [qui] @returns {{ etat: Etat, ajoutees: number, autre: boolean, sansPosition: string[] }}
 */
export function importer(etat, fichier, qui) {
  const autre = aDemander(etat, fichier) && qui !== "moi";
  // Ma sauvegarde sur un appareil qui n'a encore aucune sortie à moi : il reprend mon identifiant ; sinon mes sorties prennent celui de l'appareil.
  const neuf = !autre && !etat.sorties.some((s) => !s.importeDe), moi = autre ? etat.pecheur : { id: neuf ? fichier.pecheur.id : etat.pecheur.id, nom: etat.pecheur.nom || fichier.pecheur.nom };
  const mien = (/** @type {Entree} */ s) => (!s.importeDe && s.pecheur.id === fichier.pecheur.id ? { ...s, pecheur: { id: moi.id, nom: moi.nom || s.pecheur.nom } } : s);
  const d = autre ? fichier : { ...fichier, sorties: fichier.sorties.map(mien), versionsAjustement: fichier.versionsAjustement.map((/** @type {any} */ v) => (v.pecheur === fichier.pecheur.id ? { ...v, pecheur: moi.id } : v)) };
  const par = new Map(etat.sorties.map((s) => [s.id, s]));
  let ajoutees = 0;
  for (const s of d.sorties) {
    if (autre && s.importeDe) continue; // jamais les sorties d'un tiers
    const k = autre ? `${d.pecheur.id}:${s.id}` : s.id, x = autre ? { ...s, id: k, importeDe: d.pecheur.nom || "un autre pêcheur", aSauvegarder: false } : s, a = par.get(k);
    if (!a) ajoutees++;
    if (!a || a.version < x.version || (a.version === x.version && a.misAJour < x.misAJour)) par.set(k, x);
  }
  const sorties = [...par.values()];
  if (autre) return { etat: { ...etat, sorties }, ajoutees, autre, sansPosition: [] };
  const cleV = (/** @type {any} */ v) => `${v.spotId}:${v.version}:${v.at}`, vs = new Map([...etat.versionsAjustement, ...d.versionsAjustement].map((v) => [cleV(v), v]));
  /** @type {Record<string, string>} */
  const remises = { ...d.remises, ...etat.remises }; for (const [k, v] of Object.entries(/** @type {Record<string, string>} */ (d.remises))) if (!remises[k] || v > remises[k]) remises[k] = v;
  const spots = new Map([...d.spots, ...etat.spots].map((s) => [s.id, s]));
  const places = new Set(spots.keys());
  return { sansPosition: d.sansPosition.filter((/** @type {{ id: string }} */ s) => !places.has(s.id)).map((/** @type {{ nom: string }} */ s) => s.nom || "sans nom"), etat: { ...etat, pecheur: moi, spotsRetires: (etat.spotsRetires ?? []).filter((x) => !places.has(x)), sorties, versionsAjustement: [...vs.values()], remises, spots: [...spots.values()] }, ajoutees, autre };
}
