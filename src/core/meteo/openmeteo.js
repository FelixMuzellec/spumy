// V3, phase 10 — adaptateur Open-Meteo (contrat 06 § 3 ; DAT-01, DAT-02, PRV-03, AP-04, PT9-01).
// Prévision (AROME en principal, ECMWF en second : accord des modèles et secours) et Marine (houle, température de l'eau),
// vent en m/s (bornes de Beaufort de 04 § 7), heures en secondes UTC. Les spots sont regroupés par requête (plusieurs
// coordonnées par appel) et dédoublonnés à la maille de 0,01° ; une réponse par point et par heure au plus (cache d'1 h).
// Chaque valeur est validée (bornes, unités, heures) : une valeur invalide vaut « inconnue », jamais une valeur par défaut.
// Envoyé aux serveurs : les coordonnées des spots seulement (PRV-03), jamais la position de la personne.
// Ce module ne connaît aucun moteur : il rend des réponses par point, que l'interface passe à serieOpenMeteo (bord/v3).
import { SpumyError, fail, ok } from "../errors.js";

/** @typedef {(url: string, init?: { signal?: AbortSignal }) => Promise<{ status: number, json: () => Promise<any> }>} Fetch */
/** @typedef {{ time: number[], [cle: string]: (number | null)[] }} Horaire */
/** @typedef {{ latitude: number, longitude: number, hourly: Horaire }} ReponsePoint */
/** @typedef {{ principal: ReponsePoint | null, second: ReponsePoint | null, marine: ReponsePoint | null, secours: boolean, recupereLe: number, marineLe?: number | null, marineVueLe?: number, marineAges?: (number | null)[] }} MeteoPoint */
/** @typedef {{ get: (cle: string) => { v: MeteoPoint, at: number } | undefined, set: (cle: string, e: { v: MeteoPoint, at: number }) => void }} Cache */

export const HOTES = Object.freeze({ prevision: "https://api.open-meteo.com", marine: "https://marine-api.open-meteo.com", archive: "https://historical-forecast-api.open-meteo.com" });
export const MODELES = Object.freeze({ principal: "meteofrance_seamless", second: "ecmwf_ifs025" });
export const SOURCES = Object.freeze({ principal: "Open-Meteo (AROME)", second: "Open-Meteo (ECMWF)", marine: "Open-Meteo Marine", mixte: "Open-Meteo (AROME et ECMWF)" });
export const VARIABLES = Object.freeze({
  prevision: ["wind_speed_10m", "wind_gusts_10m", "wind_direction_10m", "cloud_cover"],
  marine: ["wave_height", "sea_surface_temperature"],
});
/** Affichage seulement (Météo et fiche : MET-04, SPOT-09) : jamais lues par le moteur ; leur présence ne rend pas un point valide. */
export const COMPLEMENT = Object.freeze(["temperature_2m", "pressure_msl", "precipitation"]);
/** Nappe de vent (MET-01) : vent seul, aux nœuds d'une grille fixe. */
export const VARIABLES_VENT = Object.freeze(["wind_speed_10m", "wind_gusts_10m", "wind_direction_10m"]);
export const DELAI_MS = 8000;              // proposé (06 § 3), à éprouver
export const VALIDITE_MS = 3600 * 1000;    // cache d'1 h (06 § 3)
export const AGE_MAX_MS = 12 * 3600 * 1000; // PT9-01 : au-delà, la sécurité passe « à vérifier » (moteur, ageMin > 720)
export const POINTS_PAR_APPEL = 50;        // HYPOTHÈSE : adresse courte, réponse de taille raisonnable
export const JOURS = 7;   // « 7 jours » de Home (C-04) ; AROME couvre les premiers jours, ECMWF la suite (AP-04)

/** Heures demandées, en GMT : la veille (minuit à Paris est la veille à 22 h ou 23 h GMT) et un jour de plus (créneau qui finit après minuit le
 * septième jour) ; sans elles, la sécurité de ces créneaux ne pouvait pas être établie. */
export const PERIODE = `&past_days=1&forecast_days=${JOURS + 1}`;

/** Bornes de validation (unités : m/s, degrés, %, m, °C). Une valeur hors bornes devient null. */
export const BORNES = Object.freeze({
  wind_speed_10m: [0, 75], wind_gusts_10m: [0, 100], wind_direction_10m: [0, 360], cloud_cover: [0, 100],
  wave_height: [0, 25], sea_surface_temperature: [-3, 35],
  temperature_2m: [-40, 50], pressure_msl: [870, 1085], precipitation: [0, 200],
});

/** @type {(x: unknown) => x is number} */
const fini = (x) => typeof x === "number" && Number.isFinite(x);
/** Clé de maille : 0,01° (environ 1 km), plus fine que les modèles lus (AROME 1,3 km ; Marine 5 à 8 km). @param {{ lat: number, lon: number }} p */
export const cle = (p) => `${p.lat.toFixed(2)},${p.lon.toFixed(2)}`;

/** Adresses (06 § 3) : coordonnées seulement, vent en m/s, heures en secondes UTC. @param {{ lat: number, lon: number }[]} pts */
export const url = {
  prevision: (/** @type {{ lat: number, lon: number }[]} */ pts) => `${HOTES.prevision}/v1/forecast?latitude=${pts.map((p) => p.lat.toFixed(2)).join(",")}&longitude=${pts.map((p) => p.lon.toFixed(2)).join(",")}`
    + `&hourly=${[...VARIABLES.prevision, ...COMPLEMENT].join(",")}&models=${MODELES.principal},${MODELES.second}&wind_speed_unit=ms&timeformat=unixtime&timezone=GMT${PERIODE}`,
  vent: (/** @type {{ lat: number, lon: number }[]} */ pts) => `${HOTES.prevision}/v1/forecast?latitude=${pts.map((p) => p.lat.toFixed(2)).join(",")}&longitude=${pts.map((p) => p.lon.toFixed(2)).join(",")}`
    + `&hourly=${VARIABLES_VENT.join(",")}&models=${MODELES.principal},${MODELES.second}&wind_speed_unit=ms&timeformat=unixtime&timezone=GMT${PERIODE}`,
  marine: (/** @type {{ lat: number, lon: number }[]} */ pts) => `${HOTES.marine}/v1/marine?latitude=${pts.map((p) => p.lat.toFixed(2)).join(",")}&longitude=${pts.map((p) => p.lon.toFixed(2)).join(",")}`
    + `&hourly=${VARIABLES.marine.join(",")}&timeformat=unixtime&timezone=GMT${PERIODE}`,
};

/**
 * Une colonne validée : nombres dans les bornes, sinon null ; longueur égale à celle des heures.
 * @param {unknown} col @param {number} n @param {readonly number[]} bornes @returns {(number | null)[]}
 */
function colonne(col, n, bornes) {
  const a = Array.isArray(col) ? col : [];
  return Array.from({ length: n }, (_, i) => { const v = a[i]; return fini(v) && v >= bornes[0] && v <= bornes[1] ? v : null; });
}

/**
 * Valide une réponse d'un point ; `suffixe` lit les colonnes d'un modèle (`wind_speed_10m_meteofrance_seamless`).
 * Heures strictement croissantes, en secondes ; sinon la réponse est refusée (null).
 * @param {any} rep @param {readonly string[]} variables @param {string} [suffixe] @param {readonly string[]} [complement] colonnes d'affichage, jamais comptées @returns {ReponsePoint | null}
 */
export function validerPoint(rep, variables, suffixe = "", complement = []) {
  const h = rep?.hourly, t = h?.time;
  if (!rep || !fini(rep.latitude) || !fini(rep.longitude) || !Array.isArray(t) || !t.length) return null;
  if (!t.every((x, i) => fini(x) && x > 1e9 && x < 1e11 && (i === 0 || x > t[i - 1]))) return null;
  /** @type {Horaire} */
  const hourly = { time: t.slice() };
  let connues = 0;
  for (const v of variables) {
    const brute = h[`${v}${suffixe}`] ?? (suffixe ? undefined : h[v]);
    hourly[v] = colonne(brute, t.length, /** @type {readonly number[]} */ (BORNES[/** @type {keyof typeof BORNES} */ (v)]));
    if (hourly[v].some((x) => x !== null)) connues++;
  }
  for (const v of complement) hourly[v] = colonne(h[`${v}${suffixe}`] ?? (suffixe ? undefined : h[v]), t.length, /** @type {readonly number[]} */ (BORNES[/** @type {keyof typeof BORNES} */ (v)]));
  return connues ? { latitude: rep.latitude, longitude: rep.longitude, hourly } : null;
}

/** Un vent ou une rafale connus, à une heure au moins ? @param {ReponsePoint | null | undefined} p */
const aDuVent = (p) => !!p && ["wind_speed_10m", "wind_gusts_10m"].some((k) => p.hourly[k]?.some((x) => x !== null));
/**
 * Houle reçue complétée, heure par heure, par celle déjà connue : une réponse partielle (température de l'eau seule, par exemple) n'efface pas un
 * danger connu (CT-34). Chaque heure garde son âge (`ages`) : une heure reçue a celui de la réponse, une heure comblée celui de sa lecture ; une série
 * à trous rajeunit donc à chaque réponse, et seule l'heure trop vieille redevient inconnue (CT-58). `vide` : aucune houle dans la réponse, alors qu'il y en avait.
 * @param {ReponsePoint | null} lue @param {ReponsePoint | null | undefined} avant @param {(number | null)[] | undefined} agesAvant @param {number | null} leAvant @param {number} maintenant
 * @returns {{ point: ReponsePoint | null, ages: (number | null)[] | null, vide: boolean }}
 */
function completerHoule(lue, avant, agesAvant, leAvant, maintenant) {
  const H = avant?.hourly, connue = !!H?.wave_height?.some((x) => x !== null), sans = !lue || lue.hourly.wave_height.every((x) => x === null);
  if (!lue) return { point: null, ages: null, vide: connue && sans };
  if (!H || !connue) return { point: lue, ages: lue.hourly.wave_height.map((x) => (x === null ? null : maintenant)), vide: false };
  const t = new Map(H.time.map((x, i) => [x, { h: H.wave_height[i], le: H.wave_height[i] === null ? null : agesAvant?.[i] ?? leAvant ?? maintenant }]));
  /** @type {(number | null)[]} */ const ages = [];
  const wave_height = lue.hourly.wave_height.map((x, i) => { if (x !== null) { ages.push(maintenant); return x; } const a = t.get(lue.hourly.time[i]); ages.push(a?.h != null ? a.le : null); return a?.h ?? null; });
  return { point: { ...lue, hourly: { ...lue.hourly, wave_height } }, ages, vide: sans };
}
/**
 * Houle servie : chaque heure de plus de 12 h redevient inconnue ; l'âge dit est celui de la plus vieille heure encore utile (à venir), sinon
 * celui de la réponse (CT-58). Sans âges par heure (cache d'une version d'avant), la série garde son âge unique.
 * @param {MeteoPoint} v @param {number} maintenant @returns {{ marine: ReponsePoint | null, marineLe: number | null }}
 */
function merServie(v, maintenant) {
  const le = v.marine ? v.marineLe ?? v.recupereLe : null, ages = v.marineAges;
  if (!v.marine || le == null) return { marine: null, marineLe: null };
  if (!ages || ages.length !== v.marine.hourly.time.length) return maintenant - le <= AGE_MAX_MS ? { marine: v.marine, marineLe: le } : { marine: null, marineLe: null };
  const frais = ages.map((a) => a != null && maintenant - a <= AGE_MAX_MS), wave_height = v.marine.hourly.wave_height.map((x, i) => (frais[i] ? x : null));
  const utiles = ages.filter((a, i) => frais[i] && v.marine?.hourly.time[i] != null && v.marine.hourly.time[i] * 1000 >= maintenant - 36e5);
  const recue = maintenant - le <= AGE_MAX_MS;
  if (!recue && !wave_height.some((x) => x !== null)) return { marine: null, marineLe: null };
  const plusVieux = /** @type {number[]} */ (utiles).reduce((m, a) => Math.min(m, a), Infinity);
  return { marine: { ...v.marine, hourly: { ...v.marine.hourly, wave_height } }, marineLe: Number.isFinite(plusVieux) ? plusVieux : le };
}

/** Réponse multi-points d'Open-Meteo : un objet pour un point, un tableau pour plusieurs. @param {unknown} json @param {number} n */
const liste = (json, n) => (Array.isArray(json) ? json : n === 1 ? [json] : []);

/**
 * Un appel : délai de 8 s ; un nouvel essai sur erreur réseau ou 5xx ; 429 : aucun nouvel essai (SERVICE_QUOTA).
 * @param {string} adresse @param {{ fetch: Fetch, signal?: AbortSignal, attendre?: (ms: number) => Promise<void> }} o
 */
export async function appeler(adresse, { fetch, signal, attendre = (ms) => new Promise((r) => setTimeout(r, ms)) }) {
  /** @type {SpumyError} */
  let erreur = new SpumyError("SERVICE_ERREUR");
  for (let essai = 0; essai < 2; essai++) {
    const ctrl = new AbortController(), fin = setTimeout(() => ctrl.abort(), DELAI_MS), relais = () => ctrl.abort();
    signal?.addEventListener("abort", relais);
    let reessayer = false;
    try {
      const res = await fetch(adresse, { signal: ctrl.signal });
      if (res.status === 429) return fail(new SpumyError("SERVICE_QUOTA"));
      if (res.status >= 200 && res.status < 300) return ok(await res.json());
      erreur = new SpumyError("SERVICE_ERREUR", { details: { statut: res.status } });
      reessayer = res.status >= 500;
    } catch (e) {
      erreur = new SpumyError(ctrl.signal.aborted && !signal?.aborted ? "RESEAU_DELAI" : "RESEAU_HORS_LIGNE", { cause: e });
      reessayer = !signal?.aborted;
    } finally { clearTimeout(fin); signal?.removeEventListener("abort", relais); }
    if (!reessayer || essai === 1) break;
    await attendre(1000);
  }
  return fail(erreur);
}

/** Cache en mémoire (l'interface peut en passer un autre, sur l'appareil). @returns {Cache} */
export function cacheMemoire() {
  /** @type {Map<string, { v: MeteoPoint, at: number }>} */
  const m = new Map();
  return { get: (k) => m.get(k), set: (k, e) => { m.set(k, e); } };
}

/**
 * Météo des points demandés : { parId, erreurs, appels }. Un point en cache depuis moins d'1 h n'est pas redemandé ;
 * en échec, la dernière valeur connue sert avec son âge (`recupereLe`), jusqu'à 12 h ; au-delà, le point reste sans météo.
 * La mer a son propre âge (`marineLe`) : un service en panne n'efface pas la houle connue, et il est redemandé seul à la lecture suivante,
 * sans attendre l'heure (`marineVueLe` : dernière réponse du service, même sans valeur au point ; 06 § 3, CT-34).
 * @param {{ id: string, lat: number, lon: number }[]} points
 * @param {{ fetch: Fetch, maintenantMs: number, cache?: Cache, signal?: AbortSignal, attendre?: (ms: number) => Promise<void>, margeMs?: number }} o
 */
export async function lireMeteo(points, o) {
  const cache = o.cache ?? cacheMemoire();
  /** @type {Map<string, { lat: number, lon: number }>} */
  const mailles = new Map();
  for (const p of points) if (fini(p.lat) && fini(p.lon)) mailles.set(cle(p), { lat: Number(p.lat.toFixed(2)), lon: Number(p.lon.toFixed(2)) });
  // `margeMs` : relire aussi ce qui le sera bientôt, pour que tous les spots d'un écran gardent le même âge (CT-07).
  const perimee = (/** @type {number | undefined} */ at) => at == null || o.maintenantMs - at >= VALIDITE_MS - (o.margeMs ?? 0);
  const vueLe = (/** @type {MeteoPoint | undefined} */ v) => v?.marineVueLe ?? (v?.marine ? v.marineLe ?? v.recupereLe : undefined), merVue = (/** @type {string} */ k) => vueLe(cache.get(k)?.v);
  const aLire = [...mailles.entries()].filter(([k]) => perimee(cache.get(k)?.at)), mers = [...mailles.entries()].filter(([k]) => perimee(merVue(k)));
  /** @type {SpumyError[]} */
  const erreurs = [];
  let appels = 0;
  /** Un lot d'un service : une réponse par point, ou null pour tous si le service n'a pas répondu comme prévu. @param {[string, { lat: number, lon: number }][]} lot @param {(pts: { lat: number, lon: number }[]) => string} adresse */
  const lireLot = async (lot, adresse) => {
    if (!lot.length) return null;
    const r = await appeler(adresse(lot.map(([, p]) => p)), o), l = r.ok ? liste(r.value, lot.length) : [];
    appels += lot.length; // Open-Meteo compte un appel par point demandé (budget, 06 § 3)
    if (!r.ok) erreurs.push(r.error);
    else if (l.length !== lot.length) erreurs.push(new SpumyError("SERVICE_REPONSE_INVALIDE", { details: { attendu: lot.length, recu: l.length } }));
    return l.length === lot.length ? l : null;
  };
  for (let i = 0; i < Math.max(aLire.length, mers.length); i += POINTS_PAR_APPEL) {
    const lot = aLire.slice(i, i + POINTS_PAR_APPEL), lotMer = mers.slice(i, i + POINTS_PAR_APPEL);
    const [lp, lm] = await Promise.all([lireLot(lot, url.prevision), lireLot(lotMer, url.marine)]);
    if (lp) lot.forEach(([k], j) => {
      const principal = validerPoint(lp[j], VARIABLES.prevision, `_${MODELES.principal}`, COMPLEMENT), second = validerPoint(lp[j], VARIABLES.prevision, `_${MODELES.second}`, COMPLEMENT);
      // Secours (AP-04, 06 § 3 point 1) : sans AROME, ECMWF devient le principal, sans second (Confiance « un seul modèle »).
      const v = principal ? { principal, second, secours: false } : { principal: second, second: null, secours: true }, a = cache.get(k)?.v;
      // Réponse sans aucun vent (nuages ou air seulement) : un vent connu n'est pas remplacé par rien ; il garde son âge, et le point est redemandé.
      if (a && ![v.principal, v.second].some(aDuVent) && [a.principal, a.second].some(aDuVent)) return;
      if (v.principal) cache.set(k, { v: { ...v, marine: a?.marine ?? null, marineLe: a?.marine ? a.marineLe ?? a.recupereLe : null, marineVueLe: vueLe(a), marineAges: a?.marine ? a.marineAges : undefined, recupereLe: o.maintenantMs }, at: o.maintenantMs });
    });
    if (lm) lotMer.forEach(([k], j) => {
      const e = cache.get(k), lue = validerPoint(lm[j], VARIABLES.marine); if (!e) return;
      const avant = e.v.marine ? e.v.marineLe ?? e.v.recupereLe : null, { point, ages, vide } = completerHoule(lue, e.v.marine, e.v.marineAges, avant, o.maintenantMs);
      // Houle absente de la réponse alors qu'elle était connue : elle reste, heure par heure avec son âge, et le service est redemandé à la lecture suivante.
      // `marineLe` : instant de la réponse ; l'âge dit à l'écran est calculé à la sortie, d'après celui de chaque heure (merServie).
      cache.set(k, { v: { ...e.v, ...(vide ? {} : { marineVueLe: o.maintenantMs }), ...(point ? { marine: point, marineAges: ages ?? undefined, marineLe: vide ? avant : o.maintenantMs } : {}) }, at: e.at });
    });
  }
  /** @type {Record<string, MeteoPoint & { ageMs: number, source: string } | null>} */
  const parId = {};
  for (const p of points) {
    const e = fini(p.lat) && fini(p.lon) ? cache.get(cle(p)) : undefined;
    const age = e ? o.maintenantMs - e.at : Infinity;
    if (!e || age > AGE_MAX_MS) { parId[p.id] = null; continue; }
    parId[p.id] = { ...e.v, ...merServie(e.v, o.maintenantMs), ageMs: age, source: e.v.secours ? SOURCES.second : SOURCES.principal };
  }
  return { parId, erreurs, appels };
}

/**
 * Vent aux nœuds de la grille (MET-01, MET-03) : heure par heure, AROME puis, quand AROME ne va pas jusque-là, ECMWF ; le
 * modèle de chaque heure est gardé. Un nœud en cache depuis moins d'1 h n'est pas redemandé ; un nœud sans réponse vaut null.
 * @param {{ id: string, lat: number, lon: number }[]} points
 * @param {{ fetch: Fetch, maintenantMs: number, cache?: Map<string, { v: any, at: number }>, signal?: AbortSignal, attendre?: (ms: number) => Promise<void> }} o
 */
export async function lireVent(points, o) {
  const cache = o.cache ?? new Map();
  const aLire = points.filter((p) => { const e = cache.get(cle(p)); return !e || o.maintenantMs - e.at >= VALIDITE_MS; });
  /** @type {SpumyError[]} */
  const erreurs = [];
  for (let i = 0; i < aLire.length; i += POINTS_PAR_APPEL) {
    const lot = aLire.slice(i, i + POINTS_PAR_APPEL), rep = await appeler(url.vent(lot), o);
    if (!rep.ok) { erreurs.push(rep.error); continue; }
    const l = liste(rep.value, lot.length);
    if (l.length !== lot.length) { erreurs.push(new SpumyError("SERVICE_REPONSE_INVALIDE", { details: { attendu: lot.length, recu: l.length } })); continue; }
    lot.forEach((p, k) => {
      const a = validerPoint(l[k], VARIABLES_VENT, `_${MODELES.principal}`), b = validerPoint(l[k], VARIABLES_VENT, `_${MODELES.second}`), t = (a ?? b)?.hourly.time;
      if (!t) return;
      const complet = (/** @type {ReponsePoint | null} */ m, /** @type {number} */ x) => !!m && fini(m.hourly.wind_speed_10m[x]) && fini(m.hourly.wind_direction_10m[x]);
      const de = t.map((_, x) => (complet(a, x) ? a : complet(b, x) ? b : null));
      // Heure reprise d'ECMWF : un vent ou une rafale d'AROME, plus fort, reste lu (avertissement de vent fort, CT-32).
      const fort = (/** @type {string} */ v, /** @type {number} */ x) => { const r = a?.hourly[v][x], m = de[x]; return !!m && m !== a && fini(r) && !(/** @type {number} */ (m.hourly[v][x]) >= r); };
      // Heure sans modèle complet : aucune flèche, mais un vent ou une rafale reçus restent lus pour l'avertissement.
      const seul = (/** @type {string} */ v, /** @type {number} */ x) => { const l = /** @type {number[]} */ ([a?.hourly[v][x], b?.hourly[v][x]].filter(fini)); return v !== "wind_direction_10m" && l.length ? Math.max(...l) : null; };
      const col = (/** @type {string} */ v) => de.map((m, x) => (m ? (v !== "wind_direction_10m" && fort(v, x) ? a?.hourly[v][x] ?? null : m.hourly[v][x]) : seul(v, x)));
      cache.set(cle(p), { at: o.maintenantMs, v: { t, vent: col("wind_speed_10m"), rafales: col("wind_gusts_10m"), dir: col("wind_direction_10m"), modele: de.map((m, x) => (m ? (m === a ? SOURCES.principal : fort("wind_speed_10m", x) || fort("wind_gusts_10m", x) ? SOURCES.mixte : SOURCES.second) : null)), recupereLe: o.maintenantMs } });
    });
  }
  return { parId: Object.fromEntries(points.map((p) => { const e = cache.get(cle(p)); return [p.id, e && o.maintenantMs - e.at <= AGE_MAX_MS ? e.v : null]; })), erreurs };
}

/**
 * Prévision archivée d'un jour passé (Félix, 3 déc. 2026, 18 h 25 : « La prévision »), pour une sortie saisie après coup :
 * mêmes variables et modèles que la prévision ; null si le service ou le jour manque (la sortie compte alors à part).
 * @param {{ lat: number, lon: number }} p @param {string} jour AAAA-MM-JJ @param {{ fetch: Fetch, attendre?: (ms: number) => Promise<void> }} o
 */
export async function lireArchive(p, jour, o) {
  const suite = `&timeformat=unixtime&timezone=GMT&start_date=${jour}&end_date=${new Date(Date.parse(jour) + 864e5).toISOString().slice(0, 10)}`, lieu = `latitude=${p.lat.toFixed(2)}&longitude=${p.lon.toFixed(2)}`;
  const [a, m] = await Promise.all([appeler(`${HOTES.archive}/v1/forecast?${lieu}&hourly=${VARIABLES.prevision.join(",")}&models=${MODELES.principal},${MODELES.second}&wind_speed_unit=ms${suite}`, o), appeler(`${HOTES.marine}/v1/marine?${lieu}&hourly=${VARIABLES.marine.join(",")}${suite}`, o)]);
  if (!a.ok) return null;
  const principal = validerPoint(a.value, VARIABLES.prevision, `_${MODELES.principal}`), second = validerPoint(a.value, VARIABLES.prevision, `_${MODELES.second}`);
  return principal || second ? { principal: principal ?? second, second: principal ? second : null, marine: m.ok ? validerPoint(m.value, VARIABLES.marine) : null, source: `${principal ? SOURCES.principal : SOURCES.second}, prévision archivée` } : null;
}
