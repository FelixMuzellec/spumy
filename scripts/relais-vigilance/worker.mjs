// V3, phase 10 — relais de la vigilance Météo-France (PF-23, V3-011, D6-20 (a)). Petit relais gratuit (Cloudflare
// Workers, offre gratuite) qui garde la clé de Météo-France hors du dépôt et du téléphone : la clé est un secret du relais
// (`MF_API_KEY`), jamais écrite ici. Il lit la carte de vigilance en cours, la réduit à la forme courte de
// src/core/meteo/vigilance.js (vent violent et vagues-submersion, par département côtier) et la sert à l'application seule
// (origine permise), mise en cache 15 min. Aucune donnée de la personne n'arrive au relais : l'appel est sans paramètre.
// Déploiement : scripts/relais-vigilance/LISEZMOI.md (action de Félix).
import { normaliserMeteoFrance } from "../../src/core/meteo/vigilance.js";

export const SOURCE = "https://public-api.meteofrance.fr/public/DPVigilance/v1/cartevigilance/encours";
export const ORIGINE = "https://felixmuzellec.github.io";
export const CACHE_S = 900;

/** @param {any} corps @param {number} statut @param {string} origine */
const reponse = (corps, statut, origine) => new Response(corps == null ? null : JSON.stringify(corps), { status: statut, headers: {
  "Access-Control-Allow-Origin": origine, "Access-Control-Allow-Methods": "GET", Vary: "Origin",
  "Content-Type": "application/json; charset=utf-8", "Cache-Control": statut === 200 ? `public, max-age=${CACHE_S}` : "no-store",
  "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer" } });

/**
 * Traite une requête. `env.MF_API_KEY` : secret ; `env.ORIGINE` : origine permise (par défaut celle de SPUMY).
 * `deps` sert aux essais (fetch et cache simulés), jamais en service.
 * @param {Request} req @param {{ MF_API_KEY?: string, ORIGINE?: string }} env
 * @param {{ fetch?: typeof fetch, cache?: { match: (r: Request) => Promise<Response | undefined>, put: (r: Request, x: Response) => Promise<void> } | null, maintenantMs?: number }} [deps]
 */
export async function traiter(req, env, deps = {}) {
  const origine = env.ORIGINE || ORIGINE;
  if (req.method === "OPTIONS") return reponse(null, 204, origine);
  if (req.method !== "GET") return reponse({ erreur: "méthode" }, 405, origine);
  const u = new URL(req.url);
  if (u.search || (u.pathname !== "/" && u.pathname !== "/vigilance")) return reponse({ erreur: "adresse" }, 404, origine);
  if (!env.MF_API_KEY) return reponse({ erreur: "relais non configuré" }, 503, origine);
  const cache = deps.cache === undefined ? /** @type {any} */ (globalThis).caches?.default ?? null : deps.cache;
  const cle = new Request(`${u.origin}/vigilance`);
  const enCache = cache ? await cache.match(cle) : undefined;
  if (enCache) return reponse(await enCache.json(), 200, origine);
  let brut;
  try {
    const r = await (deps.fetch ?? fetch)(SOURCE, { headers: { apikey: env.MF_API_KEY, accept: "application/json" } });
    if (r.status === 429) return reponse({ erreur: "quota Météo-France" }, 429, origine);
    if (!r.ok) return reponse({ erreur: `Météo-France ${r.status}` }, 502, origine);
    brut = await r.json();
  } catch {
    return reponse({ erreur: "Météo-France injoignable" }, 502, origine);
  }
  const carte = normaliserMeteoFrance(brut, deps.maintenantMs ?? Date.now());
  if (!carte) return reponse({ erreur: "réponse de Météo-France illisible" }, 502, origine);
  if (cache) await cache.put(cle, new Response(JSON.stringify(carte), { headers: { "Cache-Control": `max-age=${CACHE_S}` } }));
  return reponse(carte, 200, origine);
}

export default { fetch: (/** @type {Request} */ req, /** @type {any} */ env) => traiter(req, env) };
