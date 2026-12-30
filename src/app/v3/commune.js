// V3, phase 11 — nom de la commune d'une position (IGN), à part des services du moteur (services.js, qui le reprend tel quel) : demandé
// dès qu'une position est connue, sans charger le calcul des notes avant la photo d'en-tête de Home (T-PERF-01 ; relecture séparée, 30 déc. 2026).
// Aucun stockage de la position précise (PRV-01) : seule la position arrondie à 100 m part vers l'IGN.
import { cleCache } from "../../core/position/position.js";
import * as IGN from "../../core/routage/ign.js";
import * as valider from "../../core/ign/reponses.js";

/** @typedef {{ lat: number, lon: number, precisionM?: number | null }} Depart */

/** Position arrondie (clé de cache, PRV-01) en point IGN. @param {Depart} d */
export const arrondi = (d) => { const [lat, lon] = cleCache(d).split(",").map(Number); return { lat, lon }; };

/** Nom de la commune d'une position (UX-V3 § 5, point 2), d'après sa position arrondie à 100 m ; null si le service ne répond pas. @param {Depart} p @param {{ fetch: IGN.Fetch, signal?: AbortSignal }} o @returns {Promise<string | null>} */
export async function communeDe(p, o) {
  const r = await IGN.appeler(IGN.url.commune(arrondi(p)), { ...o, delaiMs: IGN.DELAIS_MS.geocodage });
  const v = r.ok ? valider.commune(r.value) : null;
  return v?.ok ? v.value : null;
}
