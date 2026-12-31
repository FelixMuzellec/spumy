// MOTEUR BATEAU V3 — reprise des données BATEAU de la V2 (P12-D03, T-MIG-01, BAT-01, BAT-02, JRN-03) : tes spots bateau
// (marques), tes sorties et tes prises, lus tels que la V2 les garde (`bar:offshore:spots`, `bar:offshore:trips`), nettoyés par
// les fonctions de la V2 (src/bateau/offshore.js, passées par l'appelant : ce module reste hors du contrôle de types de la V2). Lecture seule : rien n'est écrit, rien n'est supprimé ; chaque fiche V2 reste
// jointe (`v2`) pour que rien ne se perde. Les zones et les sorties de la V3 en sont déduites. Module pur : le stockage est lu ailleurs.
/** Clés de la V2 (src/bateau/offshore.js, OFF_SPOTS_KEY et OFF_TRIPS_KEY ; égalité contrôlée par tests/bateau-v3.mjs). */
export const OFF_SPOTS_KEY = "bar:offshore:spots", OFF_TRIPS_KEY = "bar:offshore:trips";

/** Type de marque V2 → fond V3 ; « chenal » et « autre » : fond inconnu (jamais deviné). */
export const FOND_DE_TYPE = Object.freeze({ epave: "epave", roche: "roche", banc: "sable", tombant: "tombant", chenal: null, autre: null });

/** @param {string | null | undefined} texte @returns {any[]} */
const liste = (texte) => { if (!texte) return []; try { const x = JSON.parse(texte); return Array.isArray(x) ? x : []; } catch { return []; } };

/**
 * Données BATEAU de la V2 → zones et sorties de la V3. `lire(cle)` rend le texte gardé (localStorage.getItem), ou null.
 * Fiches illisibles : comptées dans `ecartees`, jamais corrigées en silence ; fiches supprimées (`deleted`) : ignorées.
 * @param {(cle: string) => string | null} lire
 * @param {{ sanitizeBoatSpot: (r: any) => any, sanitizeTrip: (r: any) => any }} v2 nettoyeurs de la V2 (src/bateau/offshore.js)
 */
export function reprendreV2(lire, { sanitizeBoatSpot, sanitizeTrip }) {
  const brutsS = liste(lire(OFF_SPOTS_KEY)), brutsT = liste(lire(OFF_TRIPS_KEY));
  const spots = brutsS.map(sanitizeBoatSpot), trips = brutsT.map(sanitizeTrip);
  const vivants = /** @type {any[]} */ (spots.filter((x) => x && !x.deleted)), sorties = /** @type {any[]} */ (trips.filter((x) => x && !x.deleted));
  const zones = vivants.map((s) => ({ id: s.id, nom: s.name, lat: s.lat, lon: s.lon, fond: /** @type {Record<string, string | null>} */ (FOND_DE_TYPE)[s.type] ?? null, profondeurM: s.depth ?? null, v2: s }));
  const ids = new Set(zones.map((z) => z.id));
  const sortiesV3 = sorties.map((t) => ({ id: t.id, zoneId: t.spotId, date: t.date, debut: t.start, fin: t.end,
    // Complète : conditions relevées avec la sortie (la V2 les garde avec elle) ; sans elles, elle ne compte pas pour l'ajustement.
    complete: !!t.cond, prises: Object.fromEntries([...new Set(t.catches.map((/** @type {any} */ c) => c.sp))].map((sp) => [sp, t.catches.filter((/** @type {any} */ c) => c.sp === sp).reduce((/** @type {number} */ a, /** @type {any} */ c) => a + c.n, 0)])),
    zoneConnue: ids.has(t.spotId), v2: t }));
  const especesPrises = [...new Set(sortiesV3.flatMap((t) => Object.keys(t.prises)))].sort();
  return { zones, sorties: sortiesV3, especesPrises, ecartees: { spots: spots.filter((x) => x == null).length, sorties: trips.filter((x) => x == null).length } };
}
