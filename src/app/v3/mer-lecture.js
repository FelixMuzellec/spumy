// V3, phase 12 — lecture de la météo et de la mer du mode BATEAU (Open-Meteo et Open-Meteo Marine, adresses de src/bateau/v3/donnees.js),
// partagée par « Sortir aujourd'hui ? » et la Météo BATEAU : les deux écrans lisent les mêmes réponses de la même façon. Panne : rien
// n'est inventé ; l'erreur est rendue et l'écran le dit (la sécurité passe « à vérifier »). Seules les coordonnées, arrondies à 0,01°,
// partent vers Open-Meteo (SPOT-06).
import { url } from "../../bateau/v3/donnees.js";

/** Délai d'une demande (comme au BORD, src/core/meteo/openmeteo.js). */
export const DELAI_MER_MS = 8000;

/** @param {{ lat: number, lon: number }[]} pts @returns {Promise<{ prevision: any[], marine: any[], recueMs: number | null, erreur: string | null }>} */
export async function lireMeteo(pts) {
  if (!pts.length) return { prevision: [], marine: [], recueMs: null, erreur: null };
  const un = async (/** @type {string} */ u) => { const c = new AbortController(), t = setTimeout(() => c.abort(), DELAI_MER_MS); try { const r = await fetch(u, { signal: c.signal }); if (!r.ok) throw new Error(String(r.status)); const j = await r.json(); return Array.isArray(j) ? j : [j]; } finally { clearTimeout(t); } };
  try { const [p, m] = await Promise.all([un(url.prevision(pts)), un(url.marine(pts))]); return { prevision: p, marine: m, recueMs: Date.now(), erreur: null }; }
  catch (e) { return { prevision: [], marine: [], recueMs: null, erreur: String(/** @type {any} */ (e)?.message ?? e) }; }
}
