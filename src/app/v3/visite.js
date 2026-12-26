// V3, phase 10 — état de la visite (01 § 3 ; T-NAV-02) : le jour et le cadrage reviennent au rechargement ; la position, seulement au
// retour du mode Offshore, puis elle est oubliée. Gardé par l'onglet du navigateur seulement (sessionStorage : effacé à sa fermeture). Une position du téléphone
// n'est jamais écrite (POS-04, PRV-01) : seul le fait qu'elle a été demandée l'est, et elle est relue ; une position choisie à la main est
// arrondie à 100 m.
import { cleCache, coordonneesValides } from "../../core/position/position.js";

const CLE = "spumy:v3:visite";
/** @typedef {{ position?: "appareil" | { lat: number, lon: number, label: string } | null, jour?: "aujourdhui" | "demain" | "semaine", rang?: number, heure?: number | null, vues?: Record<string, { cle: string, lat: number, lon: number, zoom: number }> }} Visite */

/** @returns {Visite} état lu ; une valeur illisible est ignorée */
export function lireVisite() {
  try {
    const x = JSON.parse(sessionStorage.getItem(CLE) ?? "{}"), p = x.position;
    return { position: p === "appareil" || (p && coordonneesValides(p.lat, p.lon) && typeof p.label === "string") ? p : null, jour: ["aujourdhui", "demain", "semaine"].includes(x.jour) ? x.jour : "aujourdhui",
      rang: Number.isInteger(x.rang) && x.rang >= 0 && x.rang < 7 ? x.rang : 0, heure: Number.isInteger(x.heure) && x.heure >= 0 && x.heure < 24 ? x.heure : null, vues: x.vues && typeof x.vues === "object" ? x.vues : {} };
  } catch { return { position: null, jour: "aujourdhui", rang: 0, heure: null, vues: {} }; }
}
/** @param {Partial<Visite>} x */
export function garderVisite(x) { try { sessionStorage.setItem(CLE, JSON.stringify({ ...lireVisite(), ...x })); } catch { /* la visite ne se garde pas */ } }
/** Ce qui se garde d'une position. @param {{ source: string, lat: number, lon: number, label: string } | null} p @returns {Visite["position"]} */
export function positionGardee(p) {
  if (!p) return null;
  if (p.source !== "MANUAL") return "appareil";
  const [lat, lon] = cleCache(p).split(",").map(Number);
  return { lat, lon, label: p.label };
}
/** Cadrage d'une carte, gardé pour la même position et le même filtre. @param {string} nom @param {string} cle */
export const vueGardee = (nom, cle) => { const v = lireVisite().vues?.[nom]; return v && v.cle === cle && coordonneesValides(v.lat, v.lon) && Number.isFinite(v.zoom) ? v : null; };
/** Clé de cadrage : jamais la position du téléphone, même arrondie (PRV-01) ; une position choisie à la main, arrondie à 100 m. @param {{ source: string, lat: number, lon: number }} p */
export const cleDeVue = (p) => (p.source === "MANUAL" ? cleCache(p) : "appareil");
/** Centre gardé à 100 m près ; à 1 km près quand la position est celle du téléphone, pour ne pas la laisser deviner.
 * @param {string} nom @param {{ cle: string, lat: number, lon: number, zoom: number }} v @param {boolean} [appareil] */
export const garderVue = (nom, v, appareil = false) => { const d = appareil ? 1e2 : 1e3; garderVisite({ vues: { ...lireVisite().vues, [nom]: { ...v, lat: Math.round(v.lat * d) / d, lon: Math.round(v.lon * d) / d } } }); };
