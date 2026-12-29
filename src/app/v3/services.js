// V3, phase 10 — branchement des services pour l'écran BORD (contrat 06 § 1) : temps de route (estimation tout de suite,
// puis IGN : isochrone, puis itinéraire des spots retenus), météo Open-Meteo → séries du moteur, géocodage IGN.
// Aucun stockage de la position précise (PRV-01) : seule la position arrondie à 100 m part vers l'IGN.
import { serieOpenMeteo } from "../../bord/v3/index.js";
import { lireMeteo } from "../../core/meteo/openmeteo.js";
import { cleCache } from "../../core/position/position.js";
import * as IGN from "../../core/routage/ign.js";
import * as valider from "../../core/ign/reponses.js";
import { TRAJET_MAX_MIN, cible, estimationMin, trajet, traversee, triIsochrone } from "../../core/routage/routage.js";

/** @typedef {import("../../bord/v3/fiche.js").SpotV3} SpotV3 */
/** @typedef {import("./journee.js").Trajet} Trajet */
/** @typedef {{ lat: number, lon: number, precisionM?: number | null }} Depart */

/** Point d'accès (stationnement) d'une fiche, s'il est connu, sinon null (RTE-04). @param {any} fiche */
export function accesDe(fiche) {
  const a = fiche?.access?.stationnement;
  const lat = a?.statut !== "INCONNU" ? a?.valeur?.lat : undefined, lon = a?.statut !== "INCONNU" ? a?.valeur?.lon : undefined;
  return typeof lat === "number" && typeof lon === "number" ? { lat, lon } : null;
}

/** Position arrondie (clé de cache, PRV-01) en point IGN. @param {Depart} d */
const arrondi = (d) => { const [lat, lon] = cleCache(d).split(",").map(Number); return { lat, lon }; };

/**
 * Trajets estimés tout de suite (« ~N min, estimation »), pour un premier affichage sans attendre le réseau.
 * @param {{ spot: SpotV3, acces: { lat: number, lon: number } | null }[]} spots @param {Depart} d @returns {Record<string, Trajet>}
 */
export function trajetsEstimes(spots, d) {
  return Object.fromEntries(spots.map(({ spot, acces }) => [spot.id, trajet({ id: spot.id, acces, poste: { lat: spot.lat, lon: spot.lon } }, d, { precisionM: d.precisionM ?? null })]));
}

/**
 * Trajets IGN : isochrone de 60 min, puis itinéraire de chaque spot dedans ou dans la marge (4 appels par seconde).
 * En échec, le trajet estimé reste, marqué « estimation » (RTE-02). `surTrajet` reçoit chaque réponse au fil de l'eau ; `manquants` : itinéraires sans réponse.
 * @param {{ spot: SpotV3, acces: { lat: number, lon: number } | null }[]} spots @param {Depart} d
 * @param {{ fetch: IGN.Fetch, signal?: AbortSignal, surTrajet?: (id: string, t: Trajet) => void, maintenantMs: number }} o
 */
export async function trajetsIgn(spots, d, o) {
  const depart = arrondi(d);
  const iso = await IGN.isochrone(depart, o);
  if (!iso.ok) return { ok: false, erreur: iso.error };
  const zone = /** @type {any} */ (iso.value);
  const proches = spots.filter(({ spot, acces }) => !traversee(d, spot) && (triIsochrone(cible({ acces, poste: { lat: spot.lat, lon: spot.lon } }).point, zone) !== "dehors"
    || estimationMin(d, acces ?? spot) <= TRAJET_MAX_MIN));
  const enFile = IGN.file(), manquants = /** @type {string[]} */ ([]);
  await Promise.all(proches.map(({ spot, acces }) => enFile(async () => {
    if (o.signal?.aborted) return;
    const r = await IGN.itineraire(depart, cible({ acces, poste: { lat: spot.lat, lon: spot.lon } }).point, o);
    if (!r.ok || o.signal?.aborted) { manquants.push(spot.id); return; }
    const v = /** @type {{ minutes: number, km: number }} */ (r.value);
    o.surTrajet?.(spot.id, trajet({ id: spot.id, acces, poste: { lat: spot.lat, lon: spot.lon } }, d,
      { itineraireMin: v.minutes, itineraireKm: v.km, at: new Date(o.maintenantMs).toISOString(), precisionM: d.precisionM ?? null }));
  })));
  return { ok: true, nombre: proches.length, manquants };
}

/**
 * Météo des spots (Open-Meteo) → séries du moteur, indexées par spot. Âge et source gardés pour l'affichage.
 * @param {SpotV3[]} spots @param {{ fetch: any, maintenantMs: number, cache?: import("../../core/meteo/openmeteo.js").Cache, signal?: AbortSignal, margeMs?: number }} o
 */
export async function meteoDesSpots(spots, o) {
  const r = await lireMeteo(spots.map((s) => ({ id: s.id, lat: s.lat, lon: s.lon })), o);
  /** @type {Record<string, import("../../bord/v3/meteo.js").Serie | null>} */
  const series = {};
  /** @type {Record<string, { ageMs: number, source: string, recupereLe: number, marineLe: number | null, merVueLe: number | null } | null>} */
  const infos = {};
  /** Affichage seulement (air, pression, pluie), hors du moteur. @type {Record<string, { t: number[], air: (number | null)[], pression: (number | null)[], pluie: (number | null)[] } | null>} */
  const details = {};
  let fin = Date.now() + 12;
  for (const s of spots) {
    // Par tranches de 12 ms : l'écran répond pendant la mise en forme des séries (T-PERF-04). Même résultat.
    if (Date.now() > fin) { await new Promise((ok) => setTimeout(ok, 0)); fin = Date.now() + 12; }
    const m = r.parId[s.id];
    series[s.id] = m ? serieOpenMeteo({ principal: m.principal ?? {}, second: m.second, marine: m.marine, poste: { lat: s.lat, lon: s.lon }, recupereLe: m.recupereLe, marineLe: m.marineLe }) : null;
    const h = m?.principal?.hourly, q = m?.second?.hourly; // ECMWF prend le relais, heure par heure, là où AROME s'arrête
    const suite = (/** @type {string} */ k) => /** @type {any} */ (h)[k]?.map((/** @type {number | null} */ x, /** @type {number} */ i) => x ?? q?.[k]?.[i] ?? null);
    details[s.id] = h ? { t: h.time, air: suite("temperature_2m"), pression: suite("pressure_msl"), pluie: suite("precipitation") } : null;
    infos[s.id] = m ? { ageMs: m.ageMs, source: m.source, recupereLe: m.recupereLe, marineLe: m.marineLe ?? null, merVueLe: m.marineVueLe ?? null } : null;
  }
  return { series, infos, details, erreurs: r.erreurs };
}

/** Géocodage IGN : lieux proposés { label, detail, lat, lon, precis } ; en échec, la liste est vide et l'erreur est rendue. @param {string} texte @param {{ fetch: IGN.Fetch, signal?: AbortSignal }} o */
export async function chercherLieu(texte, o) {
  const r = await IGN.appeler(IGN.url.geocodage(texte), { ...o, delaiMs: IGN.DELAIS_MS.geocodage });
  if (!r.ok) return { ok: false, lieux: [], erreur: r.error };
  const v = valider.geocodages(r.value);
  return v.ok ? { ok: true, lieux: v.value } : { ok: false, lieux: [], erreur: v.error };
}

/** Nom de la commune d'une position (UX-V3 § 5, point 2), d'après sa position arrondie à 100 m ; null si le service ne répond pas. @param {Depart} p @param {{ fetch: IGN.Fetch, signal?: AbortSignal }} o @returns {Promise<string | null>} */
export async function communeDe(p, o) {
  const r = await IGN.appeler(IGN.url.commune(arrondi(p)), { ...o, delaiMs: IGN.DELAIS_MS.geocodage });
  const v = r.ok ? valider.commune(r.value) : null;
  return v?.ok ? v.value : null;
}
