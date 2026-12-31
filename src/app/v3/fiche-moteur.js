// V3, phase 11 — liste des spots allégée pour Home (Félix, 28 déc. 2026, 21 h 28 : « Fais ce qui est recommandé », P11-PERF-POS).
// La position arrive désormais dès l'ouverture : Home lit tout de suite les fiches. Elle n'en lit que les parties que le moteur et le
// point d'accès lisent (lireFiche, accesDe) ; la fiche complète (réglementation, qualité, sources, conseils…) est lue à part, pour l'écran
// qui la montre, ou une fois la page au repos. Mêmes notes, même sécurité : tests/moteur-bord-v3.mjs compare lireFiche sur les deux.

/** Parties de la fiche lues par le moteur (src/bord/v3/fiche.js, lireFiche) et par le point d'accès (services.js, accesDe). */
export const CLES_MOTEUR = /** @type {const} */ (["id", "name", "origin", "coordinates", "safety", "tide_approaches", "environment", "access", "conditions", "windows", "legacy"]);
/** Champs que le moteur ne lit jamais, retirés à toute profondeur (explications, contrôles, données V2 d'origine) : la fiche complète les garde. */
export const ECARTES = new Set(["raison", "risques_commune", "mouvements_terrain", "champs_non_repris", "controle", "v2", "info", "risques"]);
/** @param {any} x @returns {any} */
const sans = (x) => (Array.isArray(x) ? x.map(sans) : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).filter(([k]) => !ECARTES.has(k)).map(([k, v]) => [k, sans(v)])) : x);
/** @param {Record<string, any>} f @returns {Record<string, any>} */
export const ficheMoteur = (f) => sans({ ...Object.fromEntries(CLES_MOTEUR.filter((k) => k in f).map((k) => [k, f[k]])),
  // De la qualité, le moteur ne lit que le statut de la fiche et le verdict de chaque critère (QUAL-3 : position contrôlée ; QUAL-6 : règle locale lue).
  ...(f.quality ? { quality: { statut: f.quality.statut, criteres: Object.fromEntries(Object.entries(f.quality.criteres ?? {}).map(([k, c]) => [k, { ok: c?.ok }])) } } : {}) });
