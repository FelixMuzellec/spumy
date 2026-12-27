// V3, phase 10 — dernières positions choisies à la main (UX-V3 § 5, point 4 ; C-21 ; 06 § 4) : sur l'appareil seulement,
// trois au plus, arrondies à 100 m, effaçables d'un geste. Une position du téléphone n'y entre jamais (PRV-01, POS-04).
import { cleCache, coordonneesValides } from "../../core/position/position.js";

export const CLE_POSITIONS = "spumy:v3:positions", RECENTES_MAX = 3;
/** @typedef {{ label: string, lat: number, lon: number }} Recente */
/** @typedef {Pick<Storage, "getItem" | "setItem" | "removeItem">} Stock */
/** Stockage du navigateur, ou null s'il est refusé (navigation privée). @returns {Stock | null} */
const stockage = () => { try { return localStorage; } catch { return null; } };

/** Positions lues ; une entrée illisible est ignorée. @param {Stock | null} [s] @returns {Recente[]} */
export function lirePositions(s = stockage()) {
  try {
    const l = JSON.parse(s?.getItem(CLE_POSITIONS) ?? "[]");
    return (Array.isArray(l) ? l : []).filter((x) => x && typeof x.label === "string" && x.label && coordonneesValides(x.lat, x.lon)).slice(0, RECENTES_MAX).map(({ label, lat, lon }) => ({ label, lat, lon }));
  } catch { return []; }
}
/**
 * Garde une position manuelle en tête ; la même (au même nom, ou aux mêmes 100 m) n'apparaît qu'une fois.
 * @param {{ label: string, lat: number, lon: number, source: string }} p @param {Stock | null} [s] @returns {Recente[]}
 */
export function garderPosition(p, s = stockage()) {
  const avant = lirePositions(s);
  if (p.source !== "MANUAL" || !coordonneesValides(p.lat, p.lon)) return avant;
  const [lat, lon] = cleCache(p).split(",").map(Number);
  const l = [{ label: p.label, lat, lon }, ...avant.filter((x) => x.label !== p.label && (x.lat !== lat || x.lon !== lon))].slice(0, RECENTES_MAX);
  try { s?.setItem(CLE_POSITIONS, JSON.stringify(l)); } catch { /* stockage refusé : rien n'est gardé */ }
  return l;
}
/** @param {Stock | null} [s] */
export function effacerPositions(s = stockage()) { try { s?.removeItem(CLE_POSITIONS); } catch { /* rien à effacer */ } }

/** Nom à l'écran une fois la commune retrouvée : « Brest », « Brest (approximative) » ou « Crozon, épingle ». @param {{ source: string, label: string }} p @param {string} commune */
export const nommer = (p, commune) => (p.source === "MANUAL" ? `${commune}, épingle` : /approximative/.test(p.label) ? `${commune} (approximative)` : commune);
/** Une position du téléphone ou une épingle seule n'a pas de nom de lieu ; un lieu cherché ou des coordonnées collées, si. @param {{ source: string, label: string }} p */
export const sansNom = (p) => p.source === "DEVICE" || p.label === "Épingle";

/** Position du téléphone en deux temps : d'abord rapide (réseau, réponse récente admise), qui marche à l'intérieur ; à défaut (délai, pas
 * de signal), par le GPS. Imprécise (plus de 200 m), elle est ensuite affinée par le GPS, sans attendre.
 * @param {Geolocation} g @param {PositionCallback} ok @param {PositionCallback} mieux @param {PositionErrorCallback} ko */
export function lirePositionAppareil(g, ok, mieux, ko) {
  const gps = { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 };
  g.getCurrentPosition((p) => { ok(p); if (p.coords.accuracy > 200) g.getCurrentPosition((q) => { if (q.coords.accuracy < p.coords.accuracy / 2) mieux(q); }, () => { /* la première reste */ }, gps); },
    (e) => { if (e.code === 1) ko(e); else g.getCurrentPosition(ok, ko, gps); }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 });
}
