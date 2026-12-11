// Routage automobile BORD (contrat 06 § 5, décisions du 23 nov. 2026 : V3-009 ; RTE-01 à RTE-04, PF-21). Logique pure :
// l'isochrone IGN de 60 min trie les spots ; ceux dont l'accès est à moins de 3 km du bord du polygone sont tranchés par
// l'itinéraire ; sans service, une estimation marquée comme telle (jamais « vérifiée »). Jamais appelé en BATEAU (RTE-03).
import { dansZone } from "../ign/reponses.js";

export const TRAJET_MAX_MIN = 60;          // V3-007
export const MARGE_KM = 3;                 // HYPOTHÈSE fixée par l'étalonnage (06 § 5)
export const DETOUR = 1.4, VITESSE_DEGRADEE_KMH = 60;   // HYPOTHÈSES du mode dégradé (06 § 5)

/** @typedef {{ lon: number, lat: number }} Point */
/** @typedef {{ type: "Polygon" | "MultiPolygon", coordinates: number[][][] | number[][][][] }} Zone */
/**
 * Temps de route d'un spot (contrat Route, 06 § 2).
 * @typedef {object} Trajet
 * @property {string} spotId
 * @property {number | null} minutes
 * @property {"verifie" | "estimation" | "inconnu"} statut « vérifié » seulement sur une réponse valide du service (RTE-02)
 * @property {"IGN" | null} fournisseur
 * @property {string | null} at
 * @property {boolean} jusquAuPoste point d'accès absent : temps jusqu'à la position du poste (RTE-04)
 * @property {boolean} approximatif position de départ imprécise (> 1 km)
 */

/** Distance en km (haversine). @param {Point} a @param {Point} b */
export function km(a, b) {
  const r = Math.PI / 180, s = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lon - a.lon) * r) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(s));
}

/** Distance (km) d'un point au bord de la zone : le plus proche des segments de ses anneaux (approximation plane locale). @param {Point} p @param {Zone} zone */
export function distanceAuBord(p, zone) {
  const polys = zone.type === "Polygon" ? [/** @type {number[][][]} */ (zone.coordinates)] : /** @type {number[][][][]} */ (zone.coordinates);
  const kx = 111.32 * Math.cos((p.lat * Math.PI) / 180), ky = 110.57;
  let best = Infinity;
  for (const poly of polys) for (const anneau of poly) for (let i = 0; i + 1 < anneau.length; i++) {
    const ax = (anneau[i][0] - p.lon) * kx, ay = (anneau[i][1] - p.lat) * ky, bx = (anneau[i + 1][0] - p.lon) * kx, by = (anneau[i + 1][1] - p.lat) * ky;
    const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
    const t = l2 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / l2)) : 0;
    best = Math.min(best, Math.hypot(ax + t * dx, ay + t * dy));
  }
  return best;
}

/** Point visé pour un spot : son accès (stationnement) s'il est connu, sinon la position du poste (RTE-04). @param {{ acces?: Point | null, poste: Point }} s */
export const cible = (s) => (s.acces ? { point: s.acces, jusquAuPoste: false } : { point: s.poste, jusquAuPoste: true });

/**
 * Tri par l'isochrone : « dedans », « dehors », ou « marge » (à trancher par l'itinéraire).
 * @param {Point} point @param {Zone} zone @returns {"dedans" | "dehors" | "marge"}
 */
export function triIsochrone(point, zone) {
  if (distanceAuBord(point, zone) < MARGE_KM) return "marge";
  return dansZone(point, zone) ? "dedans" : "dehors";
}

/** Estimation dégradée (06 § 5) : vol d'oiseau × 1,4 sur 60 km/h, marquée « estimation ». @param {Point} depart @param {Point} arrivee */
export const estimationMin = (depart, arrivee) => Math.round((km(depart, arrivee) * DETOUR * 60) / VITESSE_DEGRADEE_KMH);

/**
 * Trajet d'un spot. `itineraireMin` : réponse validée de l'itinéraire (null si absente ou refusée).
 * @param {{ id: string, acces?: Point | null, poste: Point }} spot @param {Point} depart
 * @param {{ itineraireMin?: number | null, at?: string | null, precisionM?: number | null }} [o] @returns {Trajet}
 */
export function trajet(spot, depart, { itineraireMin = null, at = null, precisionM = null } = {}) {
  const c = cible(spot), approximatif = typeof precisionM === "number" && precisionM > 1000;
  if (typeof itineraireMin === "number" && Number.isFinite(itineraireMin) && itineraireMin >= 0) {
    return { spotId: spot.id, minutes: Math.round(itineraireMin), statut: "verifie", fournisseur: "IGN", at, jusquAuPoste: c.jusquAuPoste, approximatif };
  }
  return { spotId: spot.id, minutes: estimationMin(depart, c.point), statut: "estimation", fournisseur: null, at: null, jusquAuPoste: c.jusquAuPoste, approximatif };
}

/** Texte du temps (04 § 7) : « 24 min », « ~25 min, estimation », mention « jusqu'au poste ». @param {Trajet} t */
export function texteTrajet(t) {
  if (t.minutes == null) return "temps de route inconnu";
  const poste = t.jusquAuPoste ? " jusqu'au poste" : "";
  if (t.statut === "verifie" && !t.approximatif) return `${t.minutes} min${poste}`;
  return `~${t.minutes} min${poste}, ${t.statut === "estimation" ? "estimation" : "approximatif"}`;
}

/**
 * Spots admissibles en BORD : { garder, marge, exclus }. Sans isochrone (service en panne), tous passent par l'estimation.
 * @param {{ id: string, acces?: Point | null, poste: Point }[]} spots @param {Point} depart @param {Zone | null} zone
 */
export function trier(spots, depart, zone) {
  /** @type {{ garder: string[], marge: string[], exclus: string[] }} */
  const r = { garder: [], marge: [], exclus: [] };
  for (const s of spots) {
    const p = cible(s).point;
    if (!zone) { (estimationMin(depart, p) <= TRAJET_MAX_MIN ? r.garder : r.exclus).push(s.id); continue; }
    const t = triIsochrone(p, zone);
    (t === "dedans" ? r.garder : t === "marge" ? r.marge : r.exclus).push(s.id);
  }
  return r;
}
