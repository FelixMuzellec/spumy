// MOTEUR BATEAU V3 — Confiance (docs/SPEC-MOTEUR-BATEAU.md § 6 ; PT9-03 et AE-06 : « exactement comme en BORD » ; P12-E03,
// T-BAT-12). Les six dimensions du BORD (données, couverture, accord des modèles, preuves des règles, preuves du poste, domaine
// de validité) et leur minimum ; la dimension limitante et la deuxième sont nommées. Mêmes calculs qu'au BORD
// (src/bord/v3/confiance.js), recopiés ici parce que les deux modes ne s'importent pas (PF-20) ; tests/bateau-v3.mjs vérifie
// qu'ils rendent les mêmes chiffres. Lectures propres au BATEAU : accord sur le vent (AROME, ECMWF) et sur les vagues (MFWAM,
// ECMWF WAM), le plus bas des deux ; preuves du poste : ta zone et l'espèce. La Confiance ne change jamais le rang (PF-08).
// Module pur : ni réseau, ni stockage, ni horloge.

/** Dimensions, dans l'ordre du BORD (src/bord/v3/parametres.js, DIMENSIONS). */
export const DIMENSIONS = Object.freeze(["donnees", "couverture", "accord", "preuvesRegles", "preuvesPoste", "domaine"]);
export const NOM_DIMENSION = Object.freeze({ donnees: "données", couverture: "couverture", accord: "accord des modèles",
  preuvesRegles: "preuves des règles", preuvesPoste: "preuves du poste", domaine: "domaine de validité" });
/** Niveaux de preuve ramenés à 100 (échelle V2, la même qu'au BORD). */
export const NIVEAU_FACTEUR = Object.freeze({ 1: 100, 2: 80, 3: 60, 4: 40, 5: 20 });
/**
 * Lectures propres au BATEAU (HYPOTHÈSES de la phase 12, à valider par Félix) : écart de Hs entre MFWAM et ECMWF WAM
 * (≤ 0,25 m : 100 ; ≤ 0,5 m : 50 ; au-delà 0 ; un seul modèle : 40, comme le vent) ; zone (fond et profondeur saisis : 50 ;
 * l'un des deux inconnu : 30) ; espèce dont la saison ou la présence n'est pas sourcée (saint-pierre, lieu noir) : 30 au plus
 * aux preuves du poste (« partent bas », spécification § 6).
 */
/**
 * Domaine de validité : eau au-dessus de 19 °C → 60 (déclencheur « eauChaude » du BORD, écrit pour le bar adulte, étendu ici à toutes
 * les espèces : HYPOTHÈSE) ; eau inconnue → 60 (comme au BORD, eau lue trop loin ou à distance inconnue).
 */
export const DOMAINE = Object.freeze({ eauChaudeC: 19, plafond: 60 });
export const LECTURES_CONFIANCE = Object.freeze({ vaguesEcart: Object.freeze({ plein: 0.25, moitie: 0.5 }), unSeulModele: 40, zoneComplete: 50, zonePartielle: 30, especeBasse: 30, especesBasses: Object.freeze(["saint-pierre", "lieu-noir"]) });

/** @param {unknown} x @returns {x is number} */
const fini = (x) => typeof x === "number" && Number.isFinite(x) && x >= 0;

/** Données (comme au BORD) : âge de la prévision (< 6 h : 100 ; jusqu'à 12 h : 50 ; au-delà ou inconnu : 0) et échéance ; la plus basse. */
export function dimDonnees({ ageMin = /** @type {unknown} */ (null), joursAvant = /** @type {unknown} */ (null) } = {}) {
  const age = !fini(ageMin) ? 0 : ageMin < 360 ? 100 : ageMin <= 720 ? 50 : 0;
  const ech = !fini(joursAvant) ? 0 : joursAvant === 0 ? 100 : joursAvant >= 3 ? 50 : Math.round(100 * (1 - joursAvant / 6));
  return Math.min(age, ech);
}
/** Couverture (comme au BORD) : part des maximums de critères connus. @param {unknown} p */
export const dimCouverture = (p) => Math.round(100 * Math.max(0, Math.min(1, fini(p) ? p : 0)));
/** Accord du vent (règle du BORD) : AROME contre ECMWF ; un seul modèle : 40. */
export function dimAccordVent({ ecartBeaufort = /** @type {unknown} */ (null), ecartSecteurs = /** @type {unknown} */ (null), force = /** @type {unknown} */ (null) } = {}) {
  if (!fini(ecartBeaufort)) return LECTURES_CONFIANCE.unSeulModele;
  const fF = ecartBeaufort === 0 ? 1 : ecartBeaufort === 1 ? 0.5 : 0;
  const fD = fini(force) && force <= 1 ? 1 : !fini(ecartSecteurs) ? 0 : ecartSecteurs <= 1 ? 1 : ecartSecteurs === 2 ? 0.5 : 0;
  return Math.round((100 * (fF + fD)) / 2);
}
/** Accord des vagues : écart de Hs (m) entre MFWAM et ECMWF WAM ; un seul modèle : 40. @param {unknown} ecartM */
export function dimAccordVagues(ecartM) {
  const L = LECTURES_CONFIANCE.vaguesEcart;
  return !fini(ecartM) ? LECTURES_CONFIANCE.unSeulModele : ecartM <= L.plein ? 100 : ecartM <= L.moitie ? 50 : 0;
}
/** Preuves des règles (comme au BORD) : niveaux des critères pondérés par leur maximum, et niveau de la présence ; la plus basse. @param {{ max: number, niveau: number }[]} criteres @param {number} niveauPresence */
export function dimPreuvesRegles(criteres, niveauPresence) {
  const f = (/** @type {number | undefined} */ n) => (n != null ? /** @type {Record<number, number>} */ (NIVEAU_FACTEUR)[n] : undefined) ?? 20;
  const tot = criteres.reduce((a, c) => a + c.max, 0), moy = tot ? criteres.reduce((a, c) => a + c.max * f(c.niveau), 0) / tot : 20;
  return Math.round(Math.min(moy, f(niveauPresence)));
}
/** Preuves du poste : ta zone (fond et profondeur saisis) et l'espèce. @param {{ fond?: unknown, profondeurM?: unknown }} zone @param {string} espece */
export function dimPreuvesPoste(zone, espece) {
  const L = LECTURES_CONFIANCE, z = zone.fond != null && fini(zone.profondeurM) ? L.zoneComplete : L.zonePartielle;
  return L.especesBasses.includes(espece) ? Math.min(z, L.especeBasse) : z;
}

/**
 * Confiance BATEAU : { score, niveau, limitante, deuxieme, dims }, même forme qu'au BORD. Une prévision inconnue donne 0 à
 * « données » (jamais 60, l'ancienne Confiance additive).
 * @param {{ donnees: number, couverture: number, accord: number, preuvesRegles: number, preuvesPoste: number, domaine: number }} dims
 * @param {Record<string, string[]>} [raisons] raison de chaque dimension plafonnée
 */
export function confiance(dims, raisons = /** @type {Record<string, string[]>} */ ({})) {
  if (!DIMENSIONS.every((k) => fini(/** @type {any} */ (dims)?.[k]) && /** @type {any} */ (dims)[k] <= 100)) throw new Error(`les six dimensions ${DIMENSIONS.join(", ")} sont exigées, chacune de 0 à 100`);
  const tri = DIMENSIONS.map((k) => /** @type {[string, number]} */ ([k, /** @type {any} */ (dims)[k]])).sort((a, b) => a[1] - b[1] || DIMENSIONS.indexOf(a[0]) - DIMENSIONS.indexOf(b[0]));
  const decrire = (/** @type {[string, number]} */ [k, v]) => ({ dimension: k, nom: /** @type {Record<string, string>} */ (NOM_DIMENSION)[k], valeur: v, raisons: raisons[k] ?? [] });
  const score = tri[0][1];
  return { score, niveau: score >= 70 ? "haute" : score >= 40 ? "moyenne" : "faible", limitante: decrire(tri[0]), deuxieme: decrire(tri[1]), dims: { ...dims } };
}

/**
 * Confiance d'une espèce sur une zone, à partir de sa favorabilité (especes.js) et des prévisions.
 * @param {{ connue: number, criteres: { max: number, niveau: number }[], id: string }} fav @param {{ niveauPresence: number }} espece
 * @param {{ fond?: unknown, profondeurM?: unknown }} zone
 * @param {{ ageMin?: unknown, joursAvant?: unknown, ventAccord?: { ecartBeaufort?: unknown, ecartSecteurs?: unknown, force?: unknown }, ecartVaguesM?: unknown, eauC?: unknown }} prev
 */
export function confianceEspece(fav, espece, zone, prev) {
  const vent = dimAccordVent(prev.ventAccord ?? {}), vagues = dimAccordVagues(prev.ecartVaguesM), accord = Math.min(vent, vagues);
  const donnees = dimDonnees({ ageMin: prev.ageMin, joursAvant: prev.joursAvant }), poste = dimPreuvesPoste(zone, fav.id);
  const domaine = !fini(prev.eauC) || prev.eauC > DOMAINE.eauChaudeC ? DOMAINE.plafond : 100;
  /** @type {Record<string, string[]>} */
  const r = {
    donnees: donnees === 100 ? [] : [!fini(prev.ageMin) || !fini(prev.joursAvant) ? "âge de la prévision ou échéance inconnus" : "prévision ancienne ou lointaine"],
    accord: accord === 100 ? [] : [vent <= vagues ? (fini(/** @type {any} */ (prev.ventAccord)?.ecartBeaufort) ? "modèles de vent en désaccord" : "un seul modèle de vent") : fini(prev.ecartVaguesM) ? "modèles de vagues en désaccord" : "un seul modèle de vagues"],
    preuvesPoste: [LECTURES_CONFIANCE.especesBasses.includes(fav.id) ? "espèce peu documentée ici" : poste >= LECTURES_CONFIANCE.zoneComplete ? "zone décrite par toi (fond et profondeur), sans contrôle" : "fond ou profondeur de la zone inconnus"],
    domaine: domaine === 100 ? [] : [fini(prev.eauC) ? "eau au-dessus de 19 °C" : "température de l'eau inconnue"],
  };
  return confiance({ donnees, couverture: dimCouverture(fav.connue), accord, preuvesRegles: dimPreuvesRegles(fav.criteres, espece.niveauPresence), preuvesPoste: poste, domaine }, r);
}
