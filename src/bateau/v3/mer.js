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
  // Latitudes bornées (une latitude hors de ±90° ferait refuser toute la demande).
  const sudB = Math.max(-89.9, sud), nordB = Math.min(89.9, nord);
  for (const pas of PAS_MER) {
    const lat0 = Math.floor(sudB / pas) * pas, lon0 = Math.floor(ouest / pas) * pas;
    const nLat = Math.floor((nordB - lat0) / pas + 1e-9) + 1, nLon = Math.floor((est - lon0) / pas + 1e-9) + 1;
    const dernier = pas === PAS_MER[PAS_MER.length - 1];
    if (nLat * nLon > POINTS_MER_MAX && !dernier) continue;
    /** @type {{ id: string, lat: number, lon: number }[]} */
    let points = [];
    for (let i = 0; i < nLat; i++) for (let j = 0; j < nLon; j++) {
      const lat = arrondi(lat0 + i * pas), lon = arrondi(lon0 + j * pas);
      points.push({ id: `${lat.toFixed(2)},${lon.toFixed(2)}`, lat, lon });
    }
    // Trop de points même au pas le plus large (marques très écartées) : on garde ceux qui sont au plus près d'une marque, chaque marque
    // d'abord servie par son point le plus proche ; jamais une coupe aveugle qui laisserait des marques sans mer (revue R2).
    if (points.length > POINTS_MER_MAX) {
      const d = (/** @type {{ lat: number, lon: number }} */ p) => Math.min(...ok.map((m) => (p.lat - m.lat) ** 2 + ((p.lon - m.lon) * Math.cos((m.lat * Math.PI) / 180)) ** 2));
      const proches = ok.map((m) => points.reduce((b, p) => ((p.lat - m.lat) ** 2 + (p.lon - m.lon) ** 2 < (b.lat - m.lat) ** 2 + (b.lon - m.lon) ** 2 ? p : b)));
      const garde = new Map(proches.map((p) => [p.id, p]));
      for (const p of [...points].sort((a, b) => d(a) - d(b))) { if (garde.size >= POINTS_MER_MAX) break; garde.set(p.id, p); }
      points = [...garde.values()].slice(0, Math.max(POINTS_MER_MAX, proches.length));
    }
    return { pas, points, cadre: { sud: sudB, nord: nordB, ouest, est } };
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
  // Rafale plus faible que le vent moyen (les deux lus au plus fort de modèles différents) : écartée, comme au BORD (CT-60).
  const vent = un(c.ventMs), raf = un(c.rafalesMs);
  return { ventMs: vent, rafalesMs: raf != null && vent != null && raf < vent ? null : raf, ventDe: un(c.ventDirDeg), vaguesM: un(c.hm0M), periodeS: un(c.periodeMoyS), vaguesDe: un(c.vaguesDirDeg) };
}

/** Distance en km entre deux points (haversine). @param {{ lat: number, lon: number }} a @param {{ lat: number, lon: number }} b */
export const kmEntre = (a, b) => { const r = Math.PI / 180, x = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lon - a.lon) * r) / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)); };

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
