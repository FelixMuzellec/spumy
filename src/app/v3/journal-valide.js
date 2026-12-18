// V3, phase 10 — contenu d'un journal contrôlé avant toute écriture, et à l'ouverture (AC-P8-05, 06 § 7 ; CT-33, CT-41). Une rubrique
// absente prend sa valeur vide ; une valeur du mauvais type rend l'entrée illisible : elle est écartée de l'import, ou gardée à part dans
// le journal de l'appareil, jamais effacée et jamais montrée comme une vraie sortie. Pur.
import { MOMENTS, TYPES } from "./mes-spots.js";

const ISSUES = ["capture", "sans_capture", "resultat_inconnu", "incomplete", "annulee", "absence_saisie"];
const nul = (/** @type {any} */ x) => x === null, texte = (/** @type {any} */ x) => typeof x === "string", plein = (/** @type {any} */ x) => texte(x) && x !== "", bool = (/** @type {any} */ x) => typeof x === "boolean";
const nb = (/** @type {any} */ x) => typeof x === "number" && Number.isFinite(x), pos = (/** @type {any} */ x) => nb(x) && x >= 0, entier = (/** @type {any} */ x) => Number.isInteger(x) && x >= 0;
const objet = (/** @type {any} */ x) => !!x && typeof x === "object" && !Array.isArray(x), date = (/** @type {any} */ x) => texte(x) && Number.isFinite(Date.parse(x));
/** Identifiant utilisable comme clé : jamais vide, jamais un nom réservé du langage. @param {any} x */
export const identifiant = (x) => plein(x) && !(x in {});
/** @typedef {(x: any) => boolean} Test */
const ou = (/** @type {Test[]} */ ...f) => (/** @type {any} */ x) => f.some((g) => g(x)), liste = (/** @type {Test} */ f) => (/** @type {any} */ x) => Array.isArray(x) && x.every(f);
const forme = (/** @type {Record<string, Test>} */ f) => (/** @type {any} */ x) => objet(x) && Object.entries(f).every(([k, g]) => g(x[k]));
/** Valeurs vides des rubriques absentes, sans toucher aux autres ; le même objet si rien ne manque. @param {any} x @param {Record<string, any>} defauts */
const completer = (x, defauts) => { const m = Object.entries(defauts).filter(([k]) => x[k] === undefined); return m.length ? { ...x, ...Object.fromEntries(m) } : x; };

const PRISE = forme({ id: plein, at: date, espece: texte, tailleCm: ou(nul, pos), leurre: texte, photo: ou(nul, texte) });
const INSTANTANE = forme({ favorabiliteAffichee: ou(nul, nb), favorabiliteModele: ou(nul, nb), publication: texte, confiance: ou(nul, nb), creneau: ou(nul, texte) });
const PREVUES = (/** @type {any} */ x) => objet(x) && ["maree", "lumiere"].every((k) => x[k] == null || texte(x[k])) && ["coef", "ventMs"].every((k) => x[k] == null || nb(x[k]));
const SORTIE = forme({ id: plein, mode: (x) => x === "BORD" || x === "BATEAU", pecheur: forme({ id: plein, nom: texte }), spotId: ou(nul, nb, (x) => texte(x) && !(x in {})), zone: texte, debut: date, fin: ou(nul, date), effortMin: ou(nul, pos), pauses: liste(forme({ debut: date, fin: ou(nul, date) })),
  issue: (x) => ISSUES.includes(x), bilanConfirme: bool, nombre: ou(nul, pos), prises: liste(PRISE), conditions: forme({ prevues: ou(nul, PREVUES) }), leurres: liste(texte), notes: texte, derangement: bool, importeDe: ou(nul, texte), suivieEnDirect: bool, instantane: ou(nul, INSTANTANE),
  aSauvegarder: bool, version: entier, misAJour: date });
const SPOT = forme({ id: identifiant, nom: plein, lat: (x) => nb(x) && Math.abs(x) <= 90, lon: (x) => nb(x) && Math.abs(x) <= 180, type: (x) => texte(x) && Object.hasOwn(TYPES, x), moments: liste((x) => texte(x) && Object.hasOwn(MOMENTS, x)), ajouteLe: date });
const VERSION = forme({ spotId: identifiant, pecheur: plein, version: entier, at: date, sorties: entier, theta: (x) => nb(x) && x > 0, q05: ou(nul, nb), q95: ou(nul, nb), remiseAZero: bool });

/** Sortie lisible, rubriques absentes complétées ; sinon null. @param {any} s @returns {any} */
export function sortieLue(s) {
  if (!objet(s)) return null;
  const x = completer(s, { mode: "BORD", spotId: null, zone: "", fin: null, effortMin: null, pauses: [], bilanConfirme: false, nombre: null, prises: [], conditions: { prevues: null, observees: null }, leurres: [], notes: "", derangement: false, importeDe: null, suivieEnDirect: false, instantane: null, aSauvegarder: true, version: 1, misAJour: s.debut });
  const prises = Array.isArray(x.prises) ? x.prises.map((/** @type {any} */ p) => (objet(p) ? completer(p, { at: x.debut, espece: "bar", tailleCm: null, leurre: "", photo: null }) : p)) : x.prises;
  const pecheur = objet(x.pecheur) ? completer(x.pecheur, { nom: "" }) : x.pecheur, conditions = objet(x.conditions) ? completer(x.conditions, { prevues: null, observees: null }) : x.conditions;
  const change = pecheur !== x.pecheur || conditions !== x.conditions || (Array.isArray(prises) && prises.some((p, i) => p !== x.prises[i])), y = change ? { ...x, pecheur, conditions, prises } : x;
  return SORTIE(y) ? y : null;
}
/** Spot ajouté lisible ; sans date d'ajout, `jour` (celle du fichier) si elle est connue ; sinon null. @param {any} s @param {string} [jour] @returns {any} */
export function spotLu(s, jour) {
  if (!objet(s)) return null;
  const x = completer(s, { type: "roche", moments: [], ...(date(jour) ? { ajouteLe: jour } : {}) });
  return SPOT(x) ? x : null;
}
/** Version d'ajustement lisible, ou null. @param {any} v @returns {any} */
export const versionLue = (v) => { const x = objet(v) ? completer(v, { q05: null, q95: null, remiseAZero: false }) : v; return VERSION(x) ? x : null; };
/** Remises à zéro lisibles : une date par spot. @param {any} r @returns {Record<string, string>} */
export const remisesLues = (r) => (objet(r) ? Object.fromEntries(Object.entries(r).filter(([k, d]) => identifiant(k) && date(d))) : {});

/**
 * Journal de l'appareil : les entrées illisibles (écrites par une version d'avant ce contrôle) sont mises à part dans `illisibles`, telles
 * quelles ; le reste s'ouvre normalement. Le même objet si tout est lisible. @param {any} etat @returns {any}
 */
export function isoler(etat) {
  /** @type {any[]} */
  const aPart = [];
  const trier = (/** @type {any} */ l, /** @type {(x: any) => any} */ f, /** @type {string} */ rubrique) => { const ok = [], b = Array.isArray(l) ? l : []; if (b !== l && l != null) aPart.push({ rubrique, contenu: l }); let change = b !== l; for (const x of b) { const y = f(x); if (y) { ok.push(y); if (y !== x) change = true; } else { aPart.push({ rubrique, contenu: x }); change = true; } } return change ? ok : l; };
  const sorties = trier(etat.sorties, sortieLue, "sorties"), spots = trier(etat.spots, (s) => spotLu(s), "spots"), versionsAjustement = trier(etat.versionsAjustement, versionLue, "versionsAjustement");
  const r = remisesLues(etat.remises), remises = objet(etat.remises) && Object.keys(r).length === Object.keys(etat.remises).length ? etat.remises : r;
  if (remises !== etat.remises && etat.remises !== undefined) aPart.push({ rubrique: "remises", contenu: etat.remises });
  if (sorties === etat.sorties && spots === etat.spots && versionsAjustement === etat.versionsAjustement && remises === etat.remises) return etat;
  return { ...etat, sorties, spots, versionsAjustement, remises, ...(aPart.length ? { illisibles: [...(Array.isArray(etat.illisibles) ? etat.illisibles : []), ...aPart] } : {}) };
}
