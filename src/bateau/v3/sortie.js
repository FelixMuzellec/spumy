// MOTEUR BATEAU V3 — bateau de la sortie, temps de route et classement des zones (docs/SPEC-MOTEUR-BATEAU.md § 2 et § 5 ;
// P12-D01, P12-E04, P12-E05 ; T-BAT-03, T-BAT-08, AC-P11-01, AC-P11-03, AC-P11-04, BAT-06, BAT-07, BAT-09).
// - Bateau de la sortie : le profil enregistré dans Profil, ou une saisie pour cette sortie (qui peut être enregistrée) ;
//   sans l'un ni l'autre, aucun verdict (securite.js rend etat null).
// - Temps de route : seulement avec un profil qui donne un port ou un abri choisi et une vitesse ; sinon aucun temps.
// - Route (filtre, pas un score ; Félix, 3 déc. 2026, 17 h 46) : une zone au-delà du temps maximal choisi est gardée, rangée
//   à part dans « Plus loin » avec son temps de route, jamais classée avec les autres.
// - Classement : la sécurité d'abord (une zone « non recommandée » n'est jamais classée), puis la Favorabilité (sa note, ou sa
//   borne basse) ; la Confiance ne change jamais le rang (PF-08) ; ni Pertinence, ni note sur 10 (V3-006, AC-P11-03).
// Module pur : ni réseau, ni stockage, ni horloge.
import { ARMEMENT_MILLES, CATEGORIES } from "./parametres.js";

/**
 * @typedef {{ categorie: "A" | "B" | "C" | "D", armement: "basique" | "cotier" | "semi-hauturier" | "hauturier" }} Bateau
 * @typedef {{ lat: number, lon: number, nom?: string }} Point
 * @typedef {Bateau & { port?: Point | null, abris?: Point[], vitesseNoeuds?: number | null, tempsMaxMin?: number | null, seulABord?: boolean }} Profil
 */

/** @param {unknown} x @returns {x is number} */
const fini = (x) => typeof x === "number" && Number.isFinite(x);
/** @param {any} b @returns {b is Bateau} */
export const bateauValide = (b) => !!b && typeof b === "object" && Object.hasOwn(CATEGORIES, b.categorie) && Object.hasOwn(ARMEMENT_MILLES, b.armement);

/**
 * Bateau de la sortie (T-BAT-08) : la saisie pour cette sortie l'emporte sur le profil enregistré ; une saisie à enregistrer
 * est rendue dans `aEnregistrer` (le Profil l'écrit, jamais ce module). Sans bateau valide, ou saisie incomplète : null, aucun verdict.
 * @param {{ profil?: Profil | null, saisie?: (Bateau & { enregistrer?: boolean }) | null }} o
 * @returns {{ bateau: Bateau, origine: "saisie" | "profil", aEnregistrer: Bateau | null } | null}
 */
export function bateauDeSortie({ profil = null, saisie = null } = {}) {
  // Une saisie incomplète ou fausse n'est jamais remplacée en silence par le profil (revue R2) : aucun bateau, la saisie est à compléter.
  if (saisie != null) { if (!bateauValide(saisie)) return null; const b = { categorie: saisie.categorie, armement: saisie.armement }; return { bateau: b, origine: "saisie", aEnregistrer: saisie.enregistrer === true ? b : null }; }
  if (bateauValide(profil)) return { bateau: { categorie: profil.categorie, armement: profil.armement }, origine: "profil", aEnregistrer: null };
  return null;
}

/** Distance en milles marins entre deux points (grand cercle, rayon moyen de la Terre). @param {Point} a @param {Point} b */
export function distanceMilles(a, b) {
  const R = 6371008.8 / 1852, r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLon = (b.lon - a.lon) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}
/** @param {any} p @returns {p is Point} */
const point = (p) => !!p && fini(p.lat) && fini(p.lon) && Math.abs(p.lat) <= 90 && Math.abs(p.lon) <= 180;

/**
 * Temps de route (min), à vol d'oiseau depuis le port d'attache, à la vitesse du profil (AC-P11-04) : sans profil, sans port
 * ni vitesse, aucun temps (null), jamais une valeur supposée. La route réelle (chenaux, détours) est plus longue : c'est un
 * minimum, dit comme tel à l'écran.
 * @param {Point} zone @param {Profil | null | undefined} profil @returns {number | null}
 */
export function tempsDeRoute(zone, profil) {
  if (!profil || !point(profil.port) || !point(zone) || !fini(profil.vitesseNoeuds) || profil.vitesseNoeuds <= 0) return null;
  return Math.round((distanceMilles(profil.port, zone) / profil.vitesseNoeuds) * 60);
}
/** Distance au plus proche abri choisi (milles), pour SEC_ARMEMENT ; aucun abri ni port : null (la règle dit « à vérifier »). @param {Point} zone @param {Profil | null | undefined} profil */
export function distanceAbri(zone, profil) {
  const l = [profil?.port, ...(profil?.abris ?? [])].filter(point);
  return !point(zone) || !l.length ? null : Math.min(...l.map((p) => distanceMilles(p, zone)));
}

/**
 * Classement des zones (T-BAT-03) : chaque entrée porte sa sécurité (`etat`, null sans bateau), sa réponse (`note`, la meilleure
 * espèce ou sa borne basse) et son temps de route. Rendu : `sures` (aucune alerte) puis `aVerifier`, chacune dans l'ordre de la
 * note ; `plusLoin` (au-delà du temps maximal, avec leur temps, jamais classées avec les autres) ; `tempsInconnu` (un maximum est choisi
 * mais le temps de la zone est inconnu) ; `nonRecommandees` ;
 * `sansVerdict` (aucun bateau : rien n'est classé) ; `sansNote` (raison dite). La Confiance n'est jamais lue.
 * @template {{ id: string, etat: string | null, note: number | null, tempsMin: number | null }} Z
 * @param {Z[]} zones @param {{ tempsMaxMin?: number | null }} [o]
 */
export function classerZones(zones, o = {}) {
  const max = fini(o.tempsMaxMin) && o.tempsMaxMin > 0 ? o.tempsMaxMin : null;
  const ordre = (/** @type {Z} */ a, /** @type {Z} */ b) => (b.note ?? -1) - (a.note ?? -1) || a.id.localeCompare(b.id);
  const sansVerdict = zones.filter((z) => z.etat == null), jugees = zones.filter((z) => z.etat != null);
  const nonRecommandees = jugees.filter((z) => z.etat === "DANGER"), reste = jugees.filter((z) => z.etat !== "DANGER");
  // Route : au-delà du temps maximal, « Plus loin » (avec ou sans note) ; temps inconnu alors qu'un maximum est choisi : à part, jamais
  // classée avec les zones à portée (revue R2).
  const loin = (/** @type {Z} */ z) => max != null && fini(z.tempsMin) && z.tempsMin > max, inconnu = (/** @type {Z} */ z) => max != null && !fini(z.tempsMin);
  const ici = reste.filter((z) => !loin(z) && !inconnu(z)), notees = ici.filter((z) => z.note != null);
  return { sures: notees.filter((z) => z.etat === "SAFE").sort(ordre), aVerifier: notees.filter((z) => z.etat !== "SAFE").sort(ordre), plusLoin: reste.filter(loin).sort(ordre),
    tempsInconnu: reste.filter(inconnu).sort(ordre), nonRecommandees, sansVerdict, sansNote: ici.filter((z) => z.note == null) };
}

/** Seuil de l'ajustement par tes sorties, le même qu'au BORD (03 § 4.4 ; src/bord/v3/ajustement.js, contrôlé par tests/bateau-v3.mjs). */
export const AJUSTEMENT_SEUIL = Object.freeze({ sorties: 5, avecPrise: 2 });
/**
 * Tes sorties sur cette zone et cette espèce suffisent-elles à ajuster sa Favorabilité (scénario B14) ? 5 sorties complètes au
 * moins, dont 2 avec une prise de l'espèce ; l'ajustement ne touche jamais à la sécurité.
 * @param {{ zoneId: string, complete?: boolean, prises?: Record<string, number> }[]} sorties @param {string} zoneId @param {string} espece
 */
export function ajustementPossible(sorties, zoneId, espece) {
  const ici = sorties.filter((s) => s.zoneId === zoneId && s.complete === true);
  return ici.length >= AJUSTEMENT_SEUIL.sorties && ici.filter((s) => (s.prises?.[espece] ?? 0) > 0).length >= AJUSTEMENT_SEUIL.avecPrise;
}
