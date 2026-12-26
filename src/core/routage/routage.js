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
 * @property {number | null} [km] kilomètres de route, seulement quand l'IGN les donne
 * @property {string} [traversee] île sans pont entre le départ et le spot : la traversée n'est jamais comptée comme de la route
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

/**
 * Îles sans pont ni chaussée de la côte couverte : boîtes [sud, nord, ouest, est] (INFÉRÉ, lues sur les cartes publiques, sans
 * terre du continent). Aucune route n'y mène : d'un bord à l'autre, le temps de route est inconnu (couverture des spots, point 4).
 * @type {Readonly<Record<string, readonly [number, number, number, number]>>}
 */
export const ILES = Object.freeze({
  Groix: [47.61, 47.66, -3.52, -3.40], "Belle-Île": [47.27, 47.40, -3.27, -3.05], Houat: [47.37, 47.41, -3.01, -2.92], "Hoëdic": [47.32, 47.36, -2.91, -2.83],
  "l'Île-aux-Moines": [47.573, 47.612, -2.857, -2.83], "l'île d'Arz": [47.575, 47.605, -2.82, -2.785], "les Glénan": [47.70, 47.735, -4.04, -3.95],
  Ouessant: [48.42, 48.49, -5.16, -5.02], "Molène": [48.38, 48.41, -4.98, -4.92], Sein: [48.02, 48.06, -4.89, -4.82], "l'île de Batz": [48.736, 48.758, -4.05, -3.98],
  "Bréhat": [48.83, 48.875, -3.02, -2.97], Chausey: [48.86, 48.91, -1.87, -1.76],
});
/** Île sans pont où se trouve un point, sinon null. @param {Point} p @returns {string | null} */
export const ileDe = (p) => Object.entries(ILES).find(([, [s, n, o, e]]) => p.lat >= s && p.lat <= n && p.lon >= o && p.lon <= e)?.[0] ?? null;
/** Île à traverser entre deux points (« Groix »), ou null s'ils sont sur la même terre. @param {Point} a @param {Point} b */
export const traversee = (a, b) => { const x = ileDe(a), y = ileDe(b); return x === y ? null : y ?? x; };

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
 * @param {{ itineraireMin?: number | null, itineraireKm?: number | null, at?: string | null, precisionM?: number | null }} [o] @returns {Trajet}
 */
export function trajet(spot, depart, { itineraireMin = null, itineraireKm = null, at = null, precisionM = null } = {}) {
  const c = cible(spot), approximatif = typeof precisionM === "number" && precisionM > 1000, ile = traversee(depart, spot.poste);
  if (ile) return { spotId: spot.id, minutes: null, statut: "inconnu", fournisseur: null, at: null, jusquAuPoste: c.jusquAuPoste, approximatif, traversee: ile, km: null };
  if (typeof itineraireMin === "number" && Number.isFinite(itineraireMin) && itineraireMin >= 0) {
    return { spotId: spot.id, minutes: Math.round(itineraireMin), statut: "verifie", fournisseur: "IGN", at, jusquAuPoste: c.jusquAuPoste, approximatif, km: typeof itineraireKm === "number" && Number.isFinite(itineraireKm) ? itineraireKm : null };
  }
  return { spotId: spot.id, minutes: estimationMin(depart, c.point), statut: "estimation", fournisseur: null, at: null, jusquAuPoste: c.jusquAuPoste, approximatif, km: null };
}

/** Texte du temps (04 § 7) : « 24 min », « ~25 min, estimation », mention « jusqu'au poste ». @param {Trajet} t */
export function texteTrajet(t) {
  if (t.traversee) return `pas de route : traversée vers ou depuis ${t.traversee}, non comptée`;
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
