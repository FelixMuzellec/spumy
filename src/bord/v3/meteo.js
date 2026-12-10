// MOTEUR BORD V3 — météo d'un créneau (contrat 06 § 2 et § 3 ; AP-04, AP-10, D6-14, D6-17, PT9-01). Entrée : réponses
// Open-Meteo d'un point, une par modèle (AROME principal, ECMWF second, comme la V2) et la réponse marine, demandées en
// m/s (`wind_speed_unit=ms`). Sortie : la part météo des entrées du moteur. Une heure sans valeur rend la mesure
// inconnue ; une maille de vagues à plus de 15 km du poste ne vaut pas pour lui (règle V2, `marineMaxKm`) : rien n'est
// remplacé par une valeur neutre.

/** @typedef {import("./types.js").Creneau} Creneau */
/** @typedef {{ time?: (string | number)[], [k: string]: any }} Horaire */
/** @typedef {{ hourly?: Horaire, latitude?: number, longitude?: number }} ReponseOM */
/**
 * Série horaire d'un point, normalisée (instants en secondes UTC).
 * @typedef {object} Serie
 * @property {number[]} t
 * @property {{ vent: (number | null)[], rafales: (number | null)[], dir: (number | null)[], nuages: (number | null)[] }} principal
 * @property {{ vent: (number | null)[], rafales: (number | null)[], dir: (number | null)[] } | null} second
 * @property {(number | null)[]} vague
 * @property {(number | null)[]} sst
 * @property {number | null} marineKm distance du poste à la maille de vagues
 * @property {number | null} sstKm distance du poste à la maille de température de l'eau
 * @property {number} recupereLe instant de récupération (ms) : l'âge se mesure depuis lui (06 § 2)
 */

export const MAILLE_VAGUES_MAX_KM = 15;
export const MAILLE_EAU_MAX_KM = 30;

/** @type {(x: unknown) => x is number} */
const fini = (x) => typeof x === "number" && Number.isFinite(x);
/** @param {unknown} v @returns {number | null} */
const nombre = (v) => (fini(v) ? v : null);
/** Instants Open-Meteo (`timeformat=unixtime` : secondes ; sinon texte ISO en UTC). @param {string | number} x */
const instant = (x) => (typeof x === "number" ? x : Math.round(Date.parse(/Z$|[+-]\d\d:?\d\d$/.test(x) ? x : `${x}Z`) / 1000));

/** Valeurs d'une variable alignées sur `t` (null quand l'heure manque). @param {Horaire | undefined} h @param {string} cle @param {number[]} t */
function aligner(h, cle, t) {
  const idx = new Map((h?.time || []).map((x, j) => [instant(x), j]));
  return t.map((s) => { const j = idx.get(s); return j == null ? null : nombre(h?.[cle]?.[j]); });
}

/** Distance en km (haversine). @param {number} lat1 @param {number} lon1 @param {number} lat2 @param {number} lon2 */
export function km(lat1, lon1, lat2, lon2) {
  const r = Math.PI / 180, a = Math.sin(((lat2 - lat1) * r) / 2) ** 2 + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(((lon2 - lon1) * r) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(a));
}

/**
 * Série d'un poste depuis les réponses Open-Meteo : `principal` (AROME), `second` (ECMWF, facultatif), `marine`.
 * @param {{ principal: ReponseOM, second?: ReponseOM | null, marine?: ReponseOM | null, poste: { lat: number, lon: number }, recupereLe: number }} r
 * @returns {Serie}
 */
export function serieOpenMeteo({ principal, second = null, marine = null, poste, recupereLe }) {
  const t = (principal?.hourly?.time || []).map(instant);
  const m = (/** @type {ReponseOM | null} */ rep) => (rep && fini(rep.latitude) && fini(rep.longitude) ? km(poste.lat, poste.lon, rep.latitude, rep.longitude) : null);
  const H = principal?.hourly, S = second?.hourly, M = marine?.hourly;
  return {
    t,
    principal: { vent: aligner(H, "wind_speed_10m", t), rafales: aligner(H, "wind_gusts_10m", t), dir: aligner(H, "wind_direction_10m", t), nuages: aligner(H, "cloud_cover", t) },
    second: S ? { vent: aligner(S, "wind_speed_10m", t), rafales: aligner(S, "wind_gusts_10m", t), dir: aligner(S, "wind_direction_10m", t) } : null,
    vague: aligner(M, "wave_height", t), sst: aligner(M, "sea_surface_temperature", t),
    marineKm: m(marine), sstKm: m(marine), recupereLe,
  };
}

/** Indices des heures pleines du créneau [debut, fin] (bornes comprises, à la demi-heure près). @param {Serie} s @param {number} debutMs @param {number} finMs */
export function heuresDu(s, debutMs, finMs) {
  const a = Math.ceil(debutMs / 36e5 - 1e-9) * 3600, b = Math.floor(finMs / 36e5 + 1e-9) * 3600;
  /** @type {number[]} */
  const out = [];
  for (let x = a; x <= b; x += 3600) { const i = s.t.indexOf(x); out.push(i); }
  if (!out.length) out.push(s.t.indexOf(Math.round((debutMs + finMs) / 2 / 36e5) * 3600));
  return out;
}

/** Valeurs des heures (null si l'heure manque). @param {(number | null)[]} col @param {number[]} idx */
const valeurs = (col, idx) => idx.map((i) => (i >= 0 ? col[i] : null));
/** Moyenne si toutes connues, sinon null. @param {(number | null)[]} xs */
const moyenneConnue = (xs) => (xs.length && xs.every(fini) ? /** @type {number[]} */ (xs).reduce((a, b) => a + b, 0) / xs.length : null);
/** Direction : moyenne vectorielle pondérée par la vitesse ; null si une heure manque. @param {(number | null)[]} v @param {(number | null)[]} d */
function directionMoyenne(v, d) {
  if (!v.length || !v.every(fini) || !d.every(fini)) return null;
  let x = 0, y = 0;
  v.forEach((s, i) => { const a = (/** @type {number} */ (d[i]) * Math.PI) / 180; x += /** @type {number} */ (s) * Math.sin(a); y += /** @type {number} */ (s) * Math.cos(a); });
  return x || y ? ((Math.atan2(x, y) * 180) / Math.PI + 360) % 360 : null;
}

/** Écart de deux directions en secteurs de 22,5°. @param {number} a @param {number} b */
const secteurs = (a, b) => { const d = Math.abs((((a - b) % 360) + 360) % 360); return Math.round((d > 180 ? 360 - d : d) / 22.5); };

/** Mer et eau du créneau : seulement si la maille est assez proche du poste. @param {Serie} s @param {number[]} idx */
function merEtEau(s, idx) {
  const vagues = s.marineKm != null && s.marineKm <= MAILLE_VAGUES_MAX_KM ? valeurs(s.vague, idx) : null;
  const eau = s.sstKm != null && s.sstKm <= MAILLE_EAU_MAX_KM ? moyenneConnue(valeurs(s.sst, idx)) : null;
  return { houleM: vagues, houleConnue: vagues != null && vagues.every(fini), eauC: eau, eauMailleKm: eau != null ? s.sstKm : null };
}

/** Second modèle (D6-14, D6-17) : vent, rafales, et accord avec le principal. @param {Serie} s @param {number[]} idx @param {number | null} f1 @param {number | null} dir1 @param {(ms: unknown) => number | null} forceDe */
function secondModele(s, idx, f1, dir1, forceDe) {
  const Q = s.second;
  if (!Q) return { ventMsAutre: undefined, rafalesMsAutre: undefined, accord: { ecartBeaufort: null, ecartSecteurs: null, force: f1 } };
  const vent = valeurs(Q.vent, idx), f2 = forceDe(moyenneConnue(vent)), d2 = directionMoyenne(vent, valeurs(Q.dir, idx));
  return { ventMsAutre: vent, rafalesMsAutre: valeurs(Q.rafales, idx),
    accord: { ecartBeaufort: f1 != null && f2 != null ? Math.abs(f1 - f2) : null, ecartSecteurs: dir1 != null && d2 != null ? secteurs(dir1, d2) : null, force: f1 } };
}

/**
 * Part météo des entrées d'un créneau. `forceDe` convertit des m/s en Beaufort (moteur, bornes OMM).
 * @param {Serie} s @param {number} debutMs @param {number} finMs @param {number} maintenantMs @param {(ms: unknown) => number | null} forceDe
 * @returns {Creneau}
 */
export function meteoCreneau(s, debutMs, finMs, maintenantMs, forceDe) {
  const idx = heuresDu(s, debutMs, finMs), P = s.principal;
  const vent = valeurs(P.vent, idx), ventMoyen = moyenneConnue(vent), direction = directionMoyenne(vent, valeurs(P.dir, idx));
  return {
    ventMs: ventMoyen, directionDeg: direction, directionConnue: direction != null, rafalesMs: valeurs(P.rafales, idx),
    ...secondModele(s, idx, forceDe(ventMoyen), direction, forceDe), ...merEtEau(s, idx),
    nebulositePct: moyenneConnue(valeurs(P.nuages, idx)),
    prevision: { ageMin: Math.max(0, Math.round((maintenantMs - s.recupereLe) / 6e4)), couvreCreneau: idx.every((i) => i >= 0) && vent.every(fini) },
  };
}
