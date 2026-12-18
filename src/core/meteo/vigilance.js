// V3, phase 10 — vigilance Météo-France (PF-23, V3-011, D6-20 (a), SEC-03 ; contrat 06 § 3 ; 04 § 4).
// La clé de Météo-France ne vit jamais dans le dépôt ni dans le téléphone : un petit relais gratuit la garde
// (scripts/relais-vigilance/, déployé par Félix) et rend une réponse courte, normalisée ici par `normaliserMeteoFrance`.
// L'application lit le relais (délai 5 s, cache d'1 h) et en tire, pour chaque spot, la couleur la plus forte des
// phénomènes « vent violent » et « vagues-submersion » de son département : unité de Météo-France, jamais affichée comme un
// découpage, jamais un filtre. Tout échec, toute réponse illisible, tout spot sans département connu donnent
// « vigilance non lue » (le rappel reste affiché) : jamais « aucune vigilance » (T-SRV-02).
// Envoyé au relais : rien (aucune position, aucun paramètre, PRV-03).
import { formateurDate } from "../formateur.js";
import { SpumyError, fail, ok } from "../errors.js";

/** @typedef {"verte" | "jaune" | "orange" | "rouge"} Couleur */
/** @typedef {{ lue: boolean, couleur: Couleur | null, at: string | null, partielle?: boolean }} Vigilance */
/** `jour` : jour de Paris que la carte couvre. @typedef {{ source: "Météo-France", produiteLe: string, jour: string, departements: Record<string, { vent: number, vagues: number }> }} Carte */
/** @typedef {(url: string, init?: { signal?: AbortSignal }) => Promise<{ status: number, json: () => Promise<any> }>} Fetch */

/**
 * Adresse du relais déployé par Félix (scripts/relais-vigilance/LISEZMOI.md). Tant qu'elle est nulle, rien n'est lu et le
 * rappel « Vigilance non lue » reste affiché (04 § 4). Son hôte s'ajoute alors à connect-src (scripts/build-bord-v3.mjs).
 * @type {string | null}
 */
export const RELAIS = null;
export const DELAI_MS = 5000;              // 06 § 3 (proposé, à éprouver)
export const VALIDITE_MS = 3600 * 1000;    // 06 § 3 : cache d'1 h
/** Âge au-delà duquel une carte n'est plus crue (HYPOTHÈSE : Météo-France la renouvelle au moins deux fois par jour). */
export const AGE_MAX_MS = 24 * 3600 * 1000;
export const COULEURS = /** @type {const} */ (["verte", "jaune", "orange", "rouge"]);
/** Phénomènes lus (identifiants de Météo-France, INFÉRÉ d'après la documentation publique de l'API) : 1 vent violent, 9 vagues-submersion. */
export const PHENOMENES = Object.freeze({ vent: "1", vagues: "9" });
/** Départements côtiers couverts par les fiches (Manche, Côtes-d'Armor, Finistère, Morbihan, Ille-et-Vilaine). */
export const DEPARTEMENTS = Object.freeze(["22", "29", "35", "50", "56"]);

/**
 * Départements dont la vigilance vaut pour un spot (INFÉRÉ : limites côtières lues sur les cartes publiques, au dixième de
 * degré). À moins de 0,06° (environ 5 km) d'une limite, les deux départements comptent et la couleur la plus forte
 * l'emporte : une erreur de limite ne fait jamais lire une vigilance plus faible. Hors de la côte couverte : [] (non lue).
 * @param {{ lat: number, lon: number }} p @returns {string[]}
 */
export function departementsDe(p) {
  const { lat, lon } = p ?? {};
  if (typeof lat !== "number" || typeof lon !== "number" || !Number.isFinite(lat) || !Number.isFinite(lon)) return [];
  if (lat < 47.2 || lat > 49.9 || lon < -5.3 || lon > -1.0) return [];
  const M = 0.06, out = new Set();
  if (lat >= 48.45) {
    if (lat >= 48.75 && lon > -2.0) out.add("50"); // Cotentin et Granville (Manche)
    else {
      // Côte nord : Finistère jusqu'au Douron (≈ -3,63°), Côtes-d'Armor jusqu'au Frémur (≈ -2,16°), Ille-et-Vilaine jusqu'au
      // Couesnon (≈ -1,51°), puis la Manche ; près de 48,75° à l'est de -2°, la Manche compte aussi.
      if (lon < -3.63 + M) out.add("29");
      if (lon > -3.63 - M && lon < -2.16 + M) out.add("22");
      if (lon > -2.16 - M && lon < -1.51 + M) out.add("35");
      if (lon > -1.51 - M || (lon > -2.0 && lat >= 48.72)) out.add("50");
    }
  } else if (lat >= 47.95) {
    if (lon < -3.9) out.add("29"); // rade de Brest, Crozon, Douarnenez, Sein : Finistère
  } else {
    // Côte sud : Finistère jusqu'à la Laïta (≈ -3,53°), puis Morbihan.
    if (lon < -3.53 + M) out.add("29");
    if (lon > -3.53 - M) out.add("56");
  }
  return [...out].sort();
}

/** Jour « AAAA-MM-JJ » à Paris. @param {number} ms */
const JOUR_PARIS = formateurDate("en-CA", { timeZone: "Europe/Paris" }), jourParis = (ms) => JOUR_PARIS.format(new Date(ms));

/** @param {unknown} x @returns {number | null} */
const niveau = (x) => { const n = typeof x === "string" ? Number(x) : x; return typeof n === "number" && Number.isInteger(n) && n >= 1 && n <= 4 ? n : null; };

/**
 * Réponse brute de Météo-France (carte de vigilance en cours, API DPVigilance) → carte courte du relais. Lit la première
 * période (aujourd'hui), le département et sa bande côtière (« 2910 » pour le Finistère) ; garde le maximum de chaque
 * phénomène. Un des deux phénomènes absent : le département n'est pas rendu, donc « non lue » (CT-21). Réponse de forme inattendue : null (le relais répond alors en erreur, jamais « vert »).
 * @param {any} brut @param {number} maintenantMs @returns {Carte | null}
 */
export function normaliserMeteoFrance(brut, maintenantMs) {
  const periodes = brut?.product?.periods;
  if (!Array.isArray(periodes) || periodes.length === 0) return null;
  const p = periodes.find((x) => x?.echeance === "J") ?? periodes[0];
  const domaines = p?.timelaps?.domain_ids;
  if (!Array.isArray(domaines)) return null;
  /** @type {Carte["departements"]} */
  const departements = {};
  for (const d of DEPARTEMENTS) {
    const lus = domaines.filter((x) => x && (x.domain_id === d || x.domain_id === `${d}10`));
    if (!lus.length) continue;
    let vent = 0, vagues = 0, illisible = false;
    for (const dom of lus) {
      if (!Array.isArray(dom.phenomenon_items)) { illisible = true; continue; }
      for (const ph of dom.phenomenon_items) {
        const n = niveau(ph?.phenomenon_max_color_id);
        if (ph?.phenomenon_id === PHENOMENES.vent) { if (n == null) illisible = true; else vent = Math.max(vent, n); }
        if (ph?.phenomenon_id === PHENOMENES.vagues) { if (n == null) illisible = true; else vagues = Math.max(vagues, n); }
      }
    }
    if (!illisible && vent > 0 && vagues > 0) departements[d] = { vent, vagues };
  }
  const produite = Date.parse(brut?.product?.update_time ?? p?.begin_validity_time ?? "");
  if (!Number.isFinite(produite) || produite > maintenantMs + 3600e3) return null;
  const debut = Date.parse(p?.begin_validity_time ?? "");
  return { source: "Météo-France", produiteLe: new Date(produite).toISOString(), jour: jourParis(Number.isFinite(debut) ? debut : produite), departements };
}

/**
 * Valide la réponse du relais (forme courte ci-dessus). Toute autre forme : null.
 * @param {any} r @returns {Carte | null}
 */
export function validerCarte(r) {
  if (!r || r.source !== "Météo-France" || typeof r.produiteLe !== "string" || !Number.isFinite(Date.parse(r.produiteLe))) return null;
  if (typeof r.jour !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(r.jour)) return null;
  if (!r.departements || typeof r.departements !== "object" || Array.isArray(r.departements)) return null;
  /** @type {Carte["departements"]} */
  const departements = {};
  for (const [d, v] of Object.entries(r.departements)) {
    if (!/^\d{2}$/.test(d)) return null;
    const vent = niveau(v?.vent), vagues = niveau(v?.vagues);
    if (vent == null || vagues == null) return null;
    departements[d] = { vent, vagues };
  }
  return { source: "Météo-France", produiteLe: r.produiteLe, jour: r.jour, departements };
}

/** Non lue : le rappel reste affiché. @type {Vigilance} */
export const NON_LUE = Object.freeze({ lue: false, couleur: null, at: null });

/**
 * Vigilance d'un spot : couleur la plus forte (vent, vagues-submersion) de ses départements. Un seul département absent de
 * la carte, ou une carte trop vieille, suffit à rendre « non lue » : jamais une couleur devinée. Une carte ne vaut que pour son jour :
 * celle d'aujourd'hui ne dit rien de demain ni des 7 jours (CT-21).
 * @param {Carte | null} carte @param {{ lat: number, lon: number }} spot @param {number} maintenantMs @param {string} [dateISO] jour demandé (Paris) ; par défaut, aujourd'hui @returns {Vigilance}
 */
export function vigilanceDe(carte, spot, maintenantMs, dateISO = jourParis(maintenantMs)) {
  if (!carte || carte.jour !== dateISO) return NON_LUE;
  if (maintenantMs - Date.parse(carte.produiteLe) > AGE_MAX_MS) return NON_LUE;
  const deps = departementsDe(spot);
  if (!deps.length || deps.some((d) => !carte.departements[d])) return NON_LUE;
  const n = Math.max(...deps.map((d) => Math.max(carte.departements[d].vent, carte.departements[d].vagues)));
  return { lue: true, couleur: COULEURS[n - 1], at: carte.produiteLe };
}

/**
 * Vigilance d'un créneau : lue pour chaque jour de Paris qu'il touche (un créneau de demain peut commencer ce soir, CT-42). Une alerte connue
 * l'un de ces jours compte ; sans alerte, un seul jour non lu suffit à rendre « non lue » : jamais une vigilance verte devinée.
 * @param {Carte | null} carte @param {{ lat: number, lon: number }} spot @param {number} maintenantMs @param {{ debutMs: number, finMs: number }} c @returns {Vigilance}
 */
export function vigilanceCreneau(carte, spot, maintenantMs, c) {
  const l = [...new Set([jourParis(c.debutMs), jourParis(Math.max(c.debutMs, c.finMs - 1))])].map((j) => vigilanceDe(carte, spot, maintenantMs, j));
  const lues = l.filter((v) => v.lue).sort((a, b) => COULEURS.indexOf(/** @type {any} */ (b.couleur)) - COULEURS.indexOf(/** @type {any} */ (a.couleur)));
  if (lues.length && lues.length === l.length) return lues[0];
  return lues.length && lues[0].couleur !== COULEURS[0] ? { ...lues[0], partielle: true } : NON_LUE; // `partielle` : un jour reste à consulter, le rappel demeure
}

/** @typedef {{ get: (cle: string) => { v: Carte, at: number } | undefined, set: (cle: string, e: { v: Carte, at: number }) => void }} Cache */

/**
 * Lit le relais : un appel sans paramètre, délai de 5 s, aucun nouvel essai (la vigilance est relue au plus tard dans
 * l'heure), cache d'1 h. Résultat : ok(carte) ou fail(SpumyError) ; l'appelant affiche alors « non lue ».
 * @param {{ fetch: Fetch, relais?: string | null, maintenantMs: number, cache?: Cache, signal?: AbortSignal, delaiMs?: number }} o
 */
export async function lireVigilance(o) {
  const relais = o.relais === undefined ? RELAIS : o.relais;
  if (!relais) return fail(new SpumyError("DONNEE_INCONNUE", { message: "Vigilance non lue : relais pas encore déployé." }));
  if (!/^https:\/\/[^/?#]+\/?[^?#]*$/.test(relais)) return fail(new SpumyError("DONNEE_INCONNUE", { message: "Vigilance non lue : adresse du relais invalide." }));
  const c = o.cache?.get("vigilance");
  if (c && o.maintenantMs - c.at < VALIDITE_MS) return ok(c.v);
  const ctrl = new AbortController();
  const arreter = () => ctrl.abort();
  o.signal?.addEventListener?.("abort", arreter);
  const minuterie = setTimeout(arreter, o.delaiMs ?? DELAI_MS);
  try {
    const r = await o.fetch(relais, { signal: ctrl.signal });
    if (r.status === 429) return fail(new SpumyError("SERVICE_QUOTA"));
    if (r.status !== 200) return fail(new SpumyError("SERVICE_ERREUR", { details: { statut: r.status } }));
    const carte = validerCarte(await r.json());
    if (!carte) return fail(new SpumyError("SERVICE_REPONSE_INVALIDE"));
    o.cache?.set("vigilance", { v: carte, at: o.maintenantMs });
    return ok(carte);
  } catch {
    return fail(new SpumyError(ctrl.signal.aborted ? "RESEAU_DELAI" : "SERVICE_ERREUR"));
  } finally {
    clearTimeout(minuterie);
    o.signal?.removeEventListener?.("abort", arreter);
  }
}
