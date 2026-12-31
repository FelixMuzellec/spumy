// MOTEUR BATEAU V3 — couche Mer et couche Vent de la Météo BATEAU (UX-V3 § 8 point 6 ; maquette 15-meteo-bateau ; P12-D02, P12-D05,
// T-MET-01, MET-02). Une grille de points régulièrement espacés autour de tes marques (jamais une zone nommée, ni secteur, ni
// département : PF-09), et les mêmes points pour le vent et pour la mer. Chaque valeur d'une heure est lue par `creneauDe`
// (donnees.js), la même lecture que celle de la sécurité : premier modèle, puis le second, au plus fort des deux pour les vagues et les
// rafales. Une valeur absente reste inconnue (null) et rien n'est écrit pour elle. Module pur : ni réseau, ni stockage, ni horloge.
import { creneauDe } from "./donnees.js";

/** Pas de la grille, en degrés, du plus fin au plus large ; nombre de points au plus (une demande Open-Meteo de 50 points au plus). */
export const PAS_MER = Object.freeze([0.05, 0.1, 0.2, 0.4, 0.8]);
export const POINTS_MER_MAX = 30;
/** Marge autour des marques, en degrés (environ 5 km) : la mer qui les entoure, pas seulement leur point. */
export const MARGE_MER = 0.05;
/** Heures montrées par le curseur : maintenant, puis heure par heure jusqu'à 48 h (UX-V3 § 8 point 2). */
export const HEURES_MER = 48;
/** Au-delà de cet âge, la prévision est dite ancienne et la sécurité « à vérifier » (PT9-01, comme au BORD : 12 h). */
export const AGE_MAX_MER_MS = 12 * 3600 * 1000;

/** @param {unknown} x @returns {x is number} */
const fini = (x) => typeof x === "number" && Number.isFinite(x);
const arrondi = (/** @type {number} */ x) => Math.round(x * 100) / 100;

/**
 * Grille de points autour des marques : le pas le plus fin qui tient en POINTS_MER_MAX points. Sans marque valide : aucune grille
 * (aucune position inventée, AC-P14-02).
 * @param {{ lat: number, lon: number }[]} marques
 * @returns {{ pas: number, points: { id: string, lat: number, lon: number }[], cadre: { sud: number, nord: number, ouest: number, est: number } } | null}
 */
export function grilleMer(marques) {
  const ok = (marques ?? []).filter((m) => fini(m?.lat) && fini(m?.lon) && Math.abs(m.lat) <= 90 && Math.abs(m.lon) <= 180);
  if (!ok.length) return null;
  const sud = Math.min(...ok.map((m) => m.lat)) - MARGE_MER, nord = Math.max(...ok.map((m) => m.lat)) + MARGE_MER;
  const ouest = Math.min(...ok.map((m) => m.lon)) - MARGE_MER, est = Math.max(...ok.map((m) => m.lon)) + MARGE_MER;
  for (const pas of PAS_MER) {
    const lat0 = Math.floor(sud / pas) * pas, lon0 = Math.floor(ouest / pas) * pas;
    const nLat = Math.floor((nord - lat0) / pas + 1e-9) + 1, nLon = Math.floor((est - lon0) / pas + 1e-9) + 1;
    if (nLat * nLon > POINTS_MER_MAX && pas !== PAS_MER[PAS_MER.length - 1]) continue;
    const points = [];
    for (let i = 0; i < nLat; i++) for (let j = 0; j < nLon; j++) {
      const lat = arrondi(lat0 + i * pas), lon = arrondi(lon0 + j * pas);
      points.push({ id: `${lat.toFixed(2)},${lon.toFixed(2)}`, lat, lon });
    }
    return { pas, points: points.slice(0, POINTS_MER_MAX), cadre: { sud, nord, ouest, est } };
  }
  return null; // inatteignable : le dernier pas est toujours rendu
}

/** Heures du curseur (ms, début de chaque heure), de l'heure en cours à HEURES_MER heures plus tard. @param {number} maintenantMs */
export const heuresMer = (maintenantMs) => { const h0 = Math.floor(maintenantMs / 3.6e6) * 3.6e6; return Array.from({ length: HEURES_MER + 1 }, (_, i) => h0 + i * 3.6e6); };

/**
 * Valeurs d'un point à une heure, lues comme la sécurité les lit (creneauDe sur une heure). Direction : celle d'où viennent le vent et
 * les vagues (convention d'Open-Meteo et des bulletins) ; la flèche dessinée va dans le sens où ils vont.
 * @param {{ prevision: any, marine: any, heureMs: number, recueMs: number | null, maintenantMs: number }} o
 */
export function valeursA(o) {
  const c = creneauDe({ prevision: o.prevision, marine: o.marine, debutMs: o.heureMs, finMs: o.heureMs + 3.6e6, recueMs: o.recueMs, maintenantMs: o.maintenantMs });
  const un = (/** @type {(number | null)[]} */ l) => (l.length === 1 && fini(l[0]) ? l[0] : null);
  return { ventMs: un(c.ventMs), rafalesMs: un(c.rafalesMs), ventDe: un(c.ventDirDeg), vaguesM: un(c.hm0M), periodeS: un(c.periodeMoyS), vaguesDe: un(c.vaguesDirDeg) };
}

/** Sens de la flèche (degrés, 0 = vers le nord) : à l'opposé d'où vient le vent ou la vague ; inconnu : null. @param {number | null} de */
export const versOu = (de) => (fini(de) ? (de + 180) % 360 : null);

/**
 * Étiquette d'un point pour une couche : « 1,4 m · 10 s » (Mer) ou « 12 nds, raf. 18 » (Vent). Une valeur inconnue : rien n'est écrit
 * pour elle ; les deux inconnues : null (aucune étiquette, aucune flèche).
 * @param {ReturnType<typeof valeursA>} v @param {"mer" | "vent"} couche
 */
export function etiquette(v, couche) {
  const fr = (/** @type {number} */ x, /** @type {number} */ d) => x.toFixed(d).replace(".", ",");
  if (couche === "mer") {
    if (v.vaguesM == null && v.periodeS == null) return null;
    return { texte: [v.vaguesM != null ? `${fr(v.vaguesM, 1)} m` : null, v.periodeS != null ? `${Math.round(v.periodeS)} s` : null].filter(Boolean).join(" · "), sens: versOu(v.vaguesDe) };
  }
  if (v.ventMs == null && v.rafalesMs == null) return null;
  const nds = (/** @type {number} */ ms) => Math.round(ms * 1.943844);
  return { texte: [v.ventMs != null ? `${nds(v.ventMs)} nds` : null, v.rafalesMs != null ? `raf. ${nds(v.rafalesMs)}` : null].filter(Boolean).join(", "), sens: versOu(v.ventDe) };
}

/**
 * État de la prévision affichée : « fraiche », « ancienne » (plus de 12 h : la sécurité dit « à vérifier »), « absente » (jamais reçue).
 * Une réception datée après maintenant est tenue pour inconnue (horloge de l'appareil en défaut) : « absente », jamais « fraiche ».
 * @param {number | null} recueMs @param {number} maintenantMs
 */
export function etatPrevision(recueMs, maintenantMs) {
  if (!fini(recueMs) || !fini(maintenantMs) || recueMs > maintenantMs) return { etat: "absente", ageMin: null };
  const age = maintenantMs - recueMs;
  return { etat: age > AGE_MAX_MER_MS ? "ancienne" : "fraiche", ageMin: Math.round(age / 6e4) };
}

/**
 * Courbes du jour d'un point (UX-V3 § 8 point 5 : en BATEAU, hauteur et période des vagues ; vent et rafales), heure par heure.
 * @param {{ prevision: any, marine: any, heures: number[], recueMs: number | null, maintenantMs: number }} o
 */
export const courbes = (o) => o.heures.map((h) => ({ h, ...valeursA({ prevision: o.prevision, marine: o.marine, heureMs: h, recueMs: o.recueMs, maintenantMs: o.maintenantMs }) }));
