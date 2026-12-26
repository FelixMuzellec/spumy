// MOTEUR BORD V3 — météo d'un créneau (contrat 06 § 2 et § 3 ; AP-04, AP-10, D6-14, D6-17, PT9-01). Entrée : réponses
// Open-Meteo d'un point, une par modèle (AROME principal, ECMWF second, comme la V2) et la réponse marine, demandées en
// m/s (`wind_speed_unit=ms`). Sortie : la part météo des entrées du moteur. Une heure sans valeur rend la mesure
// inconnue ; une maille de vagues à plus de 15 km du poste ne vaut pas pour lui (règle V2, `marineMaxKm`) : rien n'est
// remplacé par une valeur neutre.
import { formateurDate } from "../../core/formateur.js";
import { AGE_MAX_MIN } from "./parametres.js";

/** @typedef {import("./types.js").Creneau} Creneau */
/** @typedef {{ time?: (string | number)[], [k: string]: any }} Horaire */
/** @typedef {{ hourly?: Horaire, latitude?: number, longitude?: number }} ReponseOM */
/**
 * Série horaire d'un point, normalisée (instants en secondes UTC).
 * @typedef {object} Serie
 * @property {number[]} t
 * @property {{ vent: (number | null)[], rafales: (number | null)[], dir: (number | null)[], nuages: (number | null)[] }} principal
 * @property {{ vent: (number | null)[], rafales: (number | null)[], dir: (number | null)[] } | null} second
 * @property {boolean[]} [secours] heures où ECMWF remplace AROME, qui ne va pas jusque-là (06 § 3, point 1) : un seul modèle
 * @property {boolean[]} [mixte] parmi elles, les heures où un vent ou une rafale d'AROME, plus fort que celui d'ECMWF, est gardé (CT-32)
 * @property {(number | null)[]} vague
 * @property {(number | null)[]} sst
 * @property {number | null} marineKm distance du poste à la maille de vagues
 * @property {number | null} sstKm distance du poste à la maille de température de l'eau
 * @property {number} recupereLe instant de récupération (ms) : l'âge se mesure depuis lui (06 § 2)
 * @property {number | null} [marineLe] instant de récupération de la houle et de l'eau, si ce n'est pas celui de la prévision (CT-34)
 */

export const MAILLE_VAGUES_MAX_KM = 15;
export const MAILLE_EAU_MAX_KM = 30;

/** @type {(x: unknown) => x is number} */
const fini = (x) => typeof x === "number" && Number.isFinite(x);
/** @param {unknown} v @returns {number | null} */
const nombre = (v) => (fini(v) ? v : null);
const HEURE = formateurDate("fr-FR", { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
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
 * @param {{ principal: ReponseOM, second?: ReponseOM | null, marine?: ReponseOM | null, poste: { lat: number, lon: number }, recupereLe: number, marineLe?: number | null }} r
 * @returns {Serie}
 */
export function serieOpenMeteo({ principal, second = null, marine = null, poste, recupereLe, marineLe = null }) {
  const t = (principal?.hourly?.time || []).map(instant);
  const m = (/** @type {ReponseOM | null} */ rep) => (rep && fini(rep.latitude) && fini(rep.longitude) ? km(poste.lat, poste.lon, rep.latitude, rep.longitude) : null);
  const H = principal?.hourly, S = second?.hourly, M = marine?.hourly;
  const lu = (/** @type {Horaire | undefined} */ h) => ({ vent: aligner(h, "wind_speed_10m", t), rafales: aligner(h, "wind_gusts_10m", t), dir: aligner(h, "wind_direction_10m", t), nuages: aligner(h, "cloud_cover", t) });
  const p = lu(H), q = S ? lu(S) : null;
  // Relais heure par heure : sans vent ou sans direction d'AROME, ECMWF prend l'heure entière (vent, rafales, direction, nuages). Un vent ou
  // une rafale qu'AROME donne quand même, plus fort, reste : un danger connu ne s'efface pas derrière une valeur plus calme (SEC-01, CT-32).
  const secours = t.map((_, i) => !!q && (p.vent[i] == null || p.dir[i] == null) && q.vent[i] != null && q.dir[i] != null);
  const mixte = t.map(() => false);
  if (q) secours.forEach((x, i) => {
    if (!x) return;
    for (const k of /** @type {const} */ (["vent", "rafales"])) { const a = p[k][i], b = q[k][i]; if (a != null && (b == null || a > b)) mixte[i] = true; else p[k][i] = b; }
    p.dir[i] = q.dir[i]; p.nuages[i] = q.nuages[i];
  });
  return {
    t, principal: p, second: q ? { vent: q.vent, rafales: q.rafales, dir: q.dir } : null, secours, mixte,
    vague: aligner(M, "wave_height", t), sst: aligner(M, "sea_surface_temperature", t),
    marineKm: m(marine), sstKm: m(marine), recupereLe, marineLe,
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

/**
 * Heures lues par la sécurité : toutes celles qui encadrent le créneau, début et fin arrondis vers l'extérieur (AP-10, CT-03). La rafale
 * d'Open-Meteo est le maximum de l'heure qui précède (« maximum of the preceding hour », documentation de l'API) : la fin d'un
 * créneau terminé à 9 h 50 se lit donc à 10 h. @param {Serie} s @param {number} debutMs @param {number} finMs
 */
export function heuresSecurite(s, debutMs, finMs) {
  const a = Math.floor(debutMs / 36e5 + 1e-9) * 3600, b = Math.ceil(finMs / 36e5 - 1e-9) * 3600, out = [];
  for (let x = a; x <= b; x += 3600) out.push(s.t.indexOf(x));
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

/** Mer (heures de la sécurité) et eau (heures du créneau) : seulement si la maille est assez proche du poste. @param {Serie} s @param {number[]} idx @param {number[]} larges @param {number} maintenantMs */
function merEtEau(s, idx, larges, maintenantMs) {
  // La houle et l'eau ont leur propre âge : au-delà de 12 h, elles redeviennent inconnues, comme la prévision (PT9-01, CT-34).
  if (s.marineLe != null && maintenantMs - s.marineLe > AGE_MAX_MIN * 6e4) return { houleM: null, houleConnue: false, eauC: null, eauMailleKm: null };
  const vagues = s.marineKm != null && s.marineKm <= MAILLE_VAGUES_MAX_KM ? valeurs(s.vague, larges) : null;
  const eau = s.sstKm != null && s.sstKm <= MAILLE_EAU_MAX_KM ? moyenneConnue(valeurs(s.sst, idx)) : null;
  return { houleM: vagues, houleConnue: vagues != null && vagues.every(fini), ageMerMin: s.marineLe != null ? Math.max(0, Math.round((maintenantMs - s.marineLe) / 6e4)) : null, eauC: eau, eauMailleKm: eau != null ? s.sstKm : null };
}

/** Second modèle (D6-14, D6-17) : vent et rafales aux heures de la sécurité, et accord avec le principal. @param {Serie} s @param {number[]} idx @param {number[]} larges @param {number | null} f1 @param {number | null} dir1 @param {(ms: unknown) => number | null} forceDe */
function secondModele(s, idx, larges, f1, dir1, forceDe) {
  const Q = s.second;
  if (!Q) return { ventMsAutre: undefined, rafalesMsAutre: undefined, accord: { ecartBeaufort: null, ecartSecteurs: null, force: f1 } };
  const vent = valeurs(Q.vent, idx), f2 = forceDe(moyenneConnue(vent)), d2 = directionMoyenne(vent, valeurs(Q.dir, idx));
  // Une heure relayée par ECMWF n'a qu'un modèle : aucun accord à mesurer (Confiance « un seul modèle »).
  const seul = idx.some((i) => i >= 0 && s.secours?.[i] === true);
  return { ventMsAutre: valeurs(Q.vent, larges), rafalesMsAutre: valeurs(Q.rafales, larges),
    accord: seul ? { ecartBeaufort: null, ecartSecteurs: null, force: f1 } : { ecartBeaufort: f1 != null && f2 != null ? Math.abs(f1 - f2) : null, ecartSecteurs: dir1 != null && d2 != null ? secteurs(dir1, d2) : null, force: f1 } };
}

/**
 * Part météo des entrées d'un créneau. `forceDe` convertit des m/s en Beaufort (moteur, bornes OMM).
 * @param {Serie} s @param {number} debutMs @param {number} finMs @param {number} maintenantMs @param {(ms: unknown) => number | null} forceDe
 * @returns {Creneau}
 */
export function meteoCreneau(s, debutMs, finMs, maintenantMs, forceDe) {
  const idx = heuresDu(s, debutMs, finMs), larges = heuresSecurite(s, debutMs, finMs), P = s.principal;
  const vent = valeurs(P.vent, idx), ventMoyen = moyenneConnue(vent), direction = directionMoyenne(vent, valeurs(P.dir, idx));
  return {
    ventMs: ventMoyen, directionDeg: direction, directionConnue: direction != null, heures: larges.map((i) => (i >= 0 ? HEURE.format(s.t[i] * 1000) : null)), ventHeuresMs: valeurs(P.vent, larges), rafalesMs: valeurs(P.rafales, larges),
    ...secondModele(s, idx, larges, forceDe(ventMoyen), direction, forceDe), ...merEtEau(s, idx, larges, maintenantMs),
    nebulositePct: moyenneConnue(valeurs(P.nuages, idx)),
    prevision: { ageMin: Math.max(0, Math.round((maintenantMs - s.recupereLe) / 6e4)), couvreCreneau: larges.every((i) => i >= 0 && fini(P.vent[i])) && vent.every(fini) },
  };
}
