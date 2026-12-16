// Client de la Géoplateforme IGN (règles du 23 nov. 2026, 19 h 07, reprises telles quelles, contrat 06 § 3) : délais de
// 5, 8 et 10 s ; un seul nouvel essai après 1 s plus 0 à 0,5 s, sur erreur réseau ou 502, 503, 504 ; `Retry-After` suivi
// s'il est de 10 s au plus ; 4 appels par seconde au plus, en file unique ; annulation au changement de position ;
// réponses validées par `../ign/reponses.js`. Seule la position arrondie (clé de cache, PRV-01) part vers l'IGN.
import { SpumyError, fail, ok } from "../errors.js";
import * as valider from "../ign/reponses.js";

export const BASE = "https://data.geopf.fr";
export const DELAIS_MS = Object.freeze({ geocodage: 5000, itineraire: 8000, isochrone: 10000 });
export const APPELS_PAR_SECONDE = 4;

/** @typedef {{ lon: number, lat: number }} Point */
/** @typedef {(url: string, init?: { signal?: AbortSignal }) => Promise<{ status: number, headers: { get(n: string): string | null }, json(): Promise<unknown> }>} Fetch */

/** Adresses (mêmes paramètres que le contrat de la CI, tests/contrat-ign.mjs). */
export const url = {
  /** @param {Point} p */
  isochrone: (p) => `${BASE}/navigation/isochrone?resource=bdtopo-valhalla&point=${p.lon},${p.lat}&costType=time&costValue=3600&timeUnit=second&profile=car&direction=departure`,
  /** @param {Point} a @param {Point} b */
  itineraire: (a, b) => `${BASE}/navigation/itineraire?resource=bdtopo-osrm&start=${a.lon},${a.lat}&end=${b.lon},${b.lat}&profile=car&optimization=fastest`,
  /** @param {string} texte */
  geocodage: (texte) => `${BASE}/geocodage/search?q=${encodeURIComponent(texte)}&limit=5`,
  /** Commune d'un point : service « reverse » de la Géoplateforme. @param {Point} p */
  commune: (p) => `${BASE}/geocodage/reverse?lon=${p.lon}&lat=${p.lat}&index=address&limit=1`,
};

/** File unique : au plus `n` départs par seconde. @param {number} n @param {() => number} maintenant @param {(ms: number) => Promise<void>} attendre */
export function file(n = APPELS_PAR_SECONDE, maintenant = () => Date.now(), attendre = (ms) => new Promise((r) => setTimeout(r, ms))) {
  /** @type {number[]} */
  const departs = [];
  let chaine = Promise.resolve();
  /** @template T @param {() => Promise<T>} f @returns {Promise<T>} */
  return (f) => {
    const tour = chaine.then(async () => {
      while (departs.length >= n && maintenant() - /** @type {number} */ (departs[departs.length - n]) < 1000) await attendre(1000 - (maintenant() - /** @type {number} */ (departs[departs.length - n])));
      departs.push(maintenant());
    });
    chaine = tour.catch(() => {});
    return tour.then(f);
  };
}

const REESSAYABLES = new Set([502, 503, 504]);

/**
 * Un appel avec ses règles de délai et de nouvel essai. Renvoie un Result (jamais d'exception vers l'écran).
 * @param {string} adresse @param {{ delaiMs: number, fetch: Fetch, attendre?: (ms: number) => Promise<void>, alea?: () => number, signal?: AbortSignal }} o
 * @returns {Promise<import("../errors.js").Result<unknown>>}
 */
export async function appeler(adresse, { delaiMs, fetch, attendre = (ms) => new Promise((r) => setTimeout(r, ms)), alea = Math.random, signal }) {
  for (let essai = 0; essai < 2; essai++) {
    const r = await unEssai(adresse, delaiMs, fetch, signal);
    if (r.ok) return ok(r.json);
    if (signal?.aborted || essai === 1 || !r.reessayer) return fail(r.erreur);
    await attendre(r.retryAfterMs ?? 1000 + alea() * 500);
  }
  return fail(new SpumyError("SERVICE_ERREUR"));
}

/** Réponse HTTP → essai réussi, ou erreur avec la décision de nouvel essai. @param {Awaited<ReturnType<Fetch>>} res @returns {Promise<Essai>} */
async function analyser(res) {
  if (res.status === 429) return { ok: false, reessayer: false, erreur: new SpumyError("SERVICE_QUOTA") };
  if (res.status >= 200 && res.status < 300) return { ok: true, json: await res.json() };
  const entete = res.headers.get("Retry-After"), ra = entete == null || entete.trim() === "" ? null : Number(entete);
  const retryAfterMs = ra != null && Number.isFinite(ra) && ra >= 0 && ra <= 10 ? ra * 1000 : null;
  // Un Retry-After de plus de 10 s (ou illisible) n'est pas attendu : pas de nouvel essai.
  return { ok: false, reessayer: REESSAYABLES.has(res.status) && (ra == null || retryAfterMs != null), retryAfterMs, erreur: new SpumyError("SERVICE_ERREUR", { details: { statut: res.status } }) };
}

/**
 * @typedef {{ ok: true, json: unknown } | { ok: false, reessayer: boolean, retryAfterMs?: number | null, erreur: SpumyError }} Essai
 */
/** @param {string} adresse @param {number} delaiMs @param {Fetch} fetch @param {AbortSignal | undefined} signal @returns {Promise<Essai>} */
async function unEssai(adresse, delaiMs, fetch, signal) {
  const ctrl = new AbortController();
  const fin = setTimeout(() => ctrl.abort(), delaiMs);
  const relais = () => ctrl.abort();
  signal?.addEventListener("abort", relais);
  try {
    return await analyser(await fetch(adresse, { signal: ctrl.signal }));
  } catch (e) {
    const delai = ctrl.signal.aborted && !signal?.aborted;
    return { ok: false, reessayer: !signal?.aborted, erreur: new SpumyError(delai ? "RESEAU_DELAI" : "RESEAU_HORS_LIGNE", { cause: e }) };
  } finally {
    clearTimeout(fin);
    signal?.removeEventListener("abort", relais);
  }
}

/** Isochrone de 60 min validée. @param {Point} depart position arrondie @param {{ fetch: Fetch, signal?: AbortSignal, attendre?: (ms: number) => Promise<void> }} o */
export async function isochrone(depart, o) {
  const r = await appeler(url.isochrone(depart), { ...o, delaiMs: DELAIS_MS.isochrone });
  return r.ok ? valider.isochrone(r.value, depart) : r;
}

/** Itinéraire validé (minutes, km). @param {Point} a @param {Point} b @param {{ fetch: Fetch, signal?: AbortSignal, attendre?: (ms: number) => Promise<void> }} o */
export async function itineraire(a, b, o) {
  const r = await appeler(url.itineraire(a, b), { ...o, delaiMs: DELAIS_MS.itineraire });
  return r.ok ? valider.itineraire(r.value) : r;
}
