// Service commun de position (BORD et BATEAU ; contrat 06 § 4, UX-V3 § 5 ; POS-02 à POS-07, PRV-01, V3-010, PF-22).
// Deux sources seulement : DEVICE (géolocalisation du navigateur, avec la précision qu'il annonce, GPS ou réseau de
// l'appareil) et MANUAL (saisie, coordonnées collées, épingle). Aucun service de localisation par l'adresse IP ; aucune
// position ni région inventée ; la position précise reste en mémoire, seule la position arrondie à 100 m sert de clé.

/** @typedef {import("../contracts/index.js").Position} Position */
/** @typedef {"granted" | "denied" | "prompt" | "unavailable"} Permission */

export const VALIDITE_DEVICE_MIN = 15;     // proposée (06 § 4), à régler à l'usage
export const IMPRECISE_M = 1000;           // au-delà : temps de route « approximatifs », puce « ±2 km »

/** @type {(x: unknown) => x is number} */
const fini = (x) => typeof x === "number" && Number.isFinite(x);
/** Coordonnées plausibles en France métropolitaine et au large (WGS 84). @param {unknown} lat @param {unknown} lon */
export const coordonneesValides = (lat, lon) => fini(lat) && fini(lon) && lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180;

/**
 * Position de l'appareil (réponse de `navigator.geolocation`). La précision annoncée est gardée telle quelle : une position
 * imprécise n'est jamais rendue précise (POS-04).
 * @param {{ latitude: number, longitude: number, accuracy?: number }} coords @param {number} maintenantMs @param {string} [label]
 * @returns {Position | null}
 */
export function positionAppareil(coords, maintenantMs, label = "Ma position") {
  if (!coords || !coordonneesValides(coords.latitude, coords.longitude)) return null;
  return { lat: coords.latitude, lon: coords.longitude, precisionM: fini(coords.accuracy) && coords.accuracy >= 0 ? coords.accuracy : null,
    source: "DEVICE", at: new Date(maintenantMs).toISOString(), validUntil: new Date(maintenantMs + VALIDITE_DEVICE_MIN * 6e4).toISOString(),
    permission: "granted", explicit: true, label };
}

/**
 * Position choisie (lieu trouvé, coordonnées collées, épingle) : valable jusqu'à ce que la personne la change.
 * @param {{ lat: number, lon: number, precisionM?: number | null, label: string }} p @param {number} maintenantMs @param {Permission} [permission]
 * @returns {Position | null}
 */
export function positionManuelle(p, maintenantMs, permission = "prompt") {
  if (!p || !coordonneesValides(p.lat, p.lon)) return null;
  return { lat: p.lat, lon: p.lon, precisionM: fini(p.precisionM) ? p.precisionM : null, source: "MANUAL", at: new Date(maintenantMs).toISOString(),
    validUntil: "9999-12-31T23:59:59.000Z", permission, explicit: true, label: String(p.label || "Lieu choisi") };
}

/** Coordonnées collées : « 48.57, -4.60 » ou « 48,57 -4,60 ». @param {string} texte @returns {{ lat: number, lon: number } | null} */
export function lireCoordonnees(texte) {
  const m = /^\s*(-?\d{1,2}(?:[.,]\d+)?)\s*[,; ]\s*(-?\d{1,3}(?:[.,]\d+)?)\s*$/.exec(String(texte || ""));
  if (!m) return null;
  const lat = Number(m[1].replace(",", ".")), lon = Number(m[2].replace(",", "."));
  return coordonneesValides(lat, lon) ? { lat, lon } : null;
}

/**
 * Clé de cache : position arrondie à environ 100 m (pas de 0,001° en latitude, 111 m ; en longitude, pas qui donne
 * 100 m à la latitude du point). La position précise n'est jamais stockée (PRV-01).
 * @param {{ lat: number, lon: number }} p @returns {string}
 */
export function cleCache(p) {
  const pasLat = 100 / 111320, pasLon = 100 / (111320 * Math.max(0.1, Math.cos((p.lat * Math.PI) / 180)));
  const lat = Math.round(p.lat / pasLat) * pasLat, lon = Math.round(p.lon / pasLon) * pasLon;
  return `${lat.toFixed(4)},${lon.toFixed(4)}`;
}

/** Âge d'une position en minutes. @param {Position} p @param {number} maintenantMs */
export const ageMin = (p, maintenantMs) => Math.max(0, Math.round((maintenantMs - Date.parse(p.at)) / 6e4));

/**
 * Les 9 états de UX-V3 § 5 (POS-07) : { cle, puce, quoi, pourquoi, queFaire }. L'ordre de priorité va du plus bloquant au
 * moins bloquant ; « aucun spot à 60 min » est donné par le classement (après la position).
 * @param {{ position: Position | null, permission: Permission, premierLancement?: boolean, enLigne?: boolean,
 *   rechercheEchec?: boolean, aucunSpot?: boolean, maintenantMs: number }} e
 */
export function etatPosition(e) {
  return e.position ? etatAvecPosition(e.position, e) : etatSansPosition(e);
}
/** @param {{ permission: Permission, premierLancement?: boolean }} e */
function etatSansPosition(e) {
  if (e.premierLancement) return etat("premier", "Position…", "demande d'autorisation du système", "mode automatique par défaut", "accepter, ou toucher la puce pour saisir un lieu");
  if (e.permission === "denied") return etat("refusee", "Position refusée · manuel", "aucune position", "refus du système", "saisir un lieu ou poser l'épingle ; la marche à suivre pour autoriser est rappelée");
  if (e.permission === "unavailable") return etat("indisponible", "Position indisponible", "aucune position", "pas de signal", "réessayer, ou passer en manuel");
  return etat("aucune", "Choisir une position", "Choisis ta position, en haut de l'écran, pour voir où pêcher", "rien n'est connu", "toucher la puce");
}
/** @param {Position} p @param {{ enLigne?: boolean, rechercheEchec?: boolean, aucunSpot?: boolean, maintenantMs: number }} e */
function etatAvecPosition(p, e) {
  const puce = libelle(p, e.maintenantMs);
  if (e.rechercheEchec) return etat("recherche", puce, "recherche sans résultat ou en échec", "lieu inconnu, ou service injoignable", "reformuler ; coller des coordonnées");
  if (e.enLigne === false) return etat("horsReseau", puce, "recherche et nom du lieu indisponibles", "pas de réseau", "épingle sur la carte en cache, si elle existe");
  if (p.source === "DEVICE" && e.maintenantMs > Date.parse(p.validUntil)) return etat("ancienne", puce, "dernière position connue", "position ancienne", "actualiser");
  if (fini(p.precisionM) && p.precisionM > IMPRECISE_M) return etat("imprecise", puce, "temps de route approximatifs", "précision faible", "préciser avec l'épingle");
  if (e.aucunSpot) return etat("aucunSpot", puce, "Aucun spot BORD à moins d'1 h de route d'ici", "position éloignée de la côte couverte", "voir les plus proches au-delà d'1 h (liste à part) ; changer de position");
  return etat("ok", puce, "position active", p.source === "DEVICE" ? "position du téléphone" : "lieu choisi", "modifier en touchant la puce");
}
/** @param {string} cle @param {string} puce @param {string} quoi @param {string} pourquoi @param {string} queFaire */
const etat = (cle, puce, quoi, pourquoi, queFaire) => ({ cle, puce, quoi, pourquoi, queFaire });

/** Puce : « Pirou · auto · ±30 m », « Crozon · manuel », « ±2 km » si imprécise, « il y a 3 h » si ancienne. @param {Position} p @param {number} maintenantMs */
export function libelle(p, maintenantMs) {
  if (p.source === "MANUAL") return `${p.label} · manuel`;
  if (maintenantMs > Date.parse(p.validUntil)) { const m = ageMin(p, maintenantMs); return `${p.label} · il y a ${m >= 60 ? `${Math.round(m / 60)} h` : `${m} min`}`; }
  if (fini(p.precisionM) && p.precisionM > IMPRECISE_M) return `${p.label} · auto · ±2 km`;
  return `${p.label} · auto${fini(p.precisionM) ? ` · ±${Math.round(p.precisionM)} m` : ""}`;
}
