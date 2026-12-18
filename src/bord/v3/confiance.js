// MOTEUR BORD V3 — Confiance (contrat 02 AP-08 ; 01-CONTRAT § 4 et § 5 ; D6-07, D6-17 ; PT9-09).
// Six dimensions notées de 0 à 100 ; la Confiance est la plus basse (un maillon faible ne se compense pas). Les
// déclencheurs de la table PT9-09 plafonnent leur dimension. La Confiance ne lit jamais la Favorabilité et n'est jamais lue
// par le classement (PF-08) : elle peut seulement retirer le nombre affiché.
/** @typedef {import("./types.js").Critere} Critere */
/** @typedef {import("./types.js").Dims} Dims */
/** @typedef {import("./types.js").Dimension} Dimension */
/** @typedef {import("./types.js").Confiance} Confiance */
/** @typedef {import("./types.js").Declencheurs} Declencheurs */
/** @typedef {import("./types.js").Accord} Accord */
/** @typedef {import("./types.js").NombreOuInconnu} NombreOuInconnu */
import { DECLENCHEURS, DIMENSIONS, NIVEAU_FACTEUR, NIVEAU_REGLE, NOM_DIMENSION, STATUT_POSTE } from "./parametres.js";

/** @type {(x: unknown) => x is number} */
const fini = (x) => typeof x === "number" && Number.isFinite(x) && x >= 0;

/** Données : âge de la prévision (< 6 h : 100 ; jusqu'à 12 h : 50 ; au-delà ou inconnu : 0) et échéance ; la plus basse. */
/** @param {{ ageMin?: NombreOuInconnu, joursAvant?: NombreOuInconnu }} [o] */
export function dimDonnees({ ageMin = null, joursAvant = null } = {}) {
  const age = !fini(ageMin) ? 0 : ageMin < 360 ? 100 : ageMin <= 720 ? 50 : 0;
  const ech = !fini(joursAvant) ? 0 : joursAvant === 0 ? 100 : joursAvant >= 3 ? 50 : Math.round(100 * (1 - joursAvant / 6));
  return Math.min(age, ech);
}
/** Couverture : part des maximums de critères connus. */
/** @param {unknown} part */
export const dimCouverture = (part) => Math.round(100 * Math.max(0, Math.min(1, fini(part) ? part : 0)));
/** Accord AROME contre ECMWF (règle V2) ; un seul modèle : 40 (D6-17). */
/** @param {Accord} [o] */
export function dimAccord({ ecartBeaufort = null, ecartSecteurs = null, force = null } = {}) {
  if (!fini(ecartBeaufort)) return 40;
  const fF = ecartBeaufort === 0 ? 1 : ecartBeaufort === 1 ? 0.5 : 0;
  const fD = fini(force) && force <= 1 ? 1 : !fini(ecartSecteurs) ? 0 : ecartSecteurs <= 1 ? 1 : ecartSecteurs === 2 ? 0.5 : 0;
  return Math.round((100 * (fF + fD)) / 2);
}
/** Preuves des règles : niveaux des critères pondérés par leur maximum, et niveau de la présence ; la plus basse. */
/** @param {Critere[]} criteres @param {Readonly<Record<string, number>>} [niveaux] */
export function dimPreuvesRegles(criteres, niveaux = NIVEAU_REGLE) {
  const tot = criteres.reduce((a, c) => a + c.max, 0);
  /** @param {number | undefined} n */
  const f = (n) => (n != null ? /** @type {Record<number, number>} */ (NIVEAU_FACTEUR)[n] : undefined) ?? 20;
  const moy = tot ? criteres.reduce((a, c) => a + c.max * f(niveaux[c.cle]), 0) / tot : 20;
  return Math.round(Math.min(moy, f(niveaux.presence)));
}
/** Preuves du poste : qualification de la fiche ; position non contrôlée : 40 au plus. */
/** @param {{ statut?: string, positionControlee?: boolean }} [o] */
export function dimPreuvesPoste({ statut, positionControlee } = {}) {
  const v = (statut != null ? /** @type {Record<string, number>} */ (STATUT_POSTE)[statut] : undefined) ?? 30;
  return positionControlee === true ? v : Math.min(v, 40);
}

/** Applique les déclencheurs actifs ({ cle: true }) : chaque dimension prend le plus bas de sa valeur et de ses plafonds. */
/** @param {Dims} dims @param {Declencheurs} [actifs] */
export function appliquerDeclencheurs(dims, actifs = {}) {
  const out = { ...dims };
  /** @type {typeof DECLENCHEURS[number][]} */
  const appliques = [];
  for (const d of DECLENCHEURS) {
    if (actifs[d.cle] !== true) continue;
    appliques.push(d);
    const k = /** @type {Dimension} */ (d.dimension);
    out[k] = Math.min(out[k], d.valeur);
  }
  return { dims: out, appliques };
}

/**
 * Confiance : { score, niveau, limitante, deuxieme, dims, raisons }. `limitante` et `deuxieme` : les deux dimensions les
 * plus basses (PT9-09 : la deuxième est affichée), avec le texte des déclencheurs qui les ont plafonnées.
 * @param {Dims} dimsBrutes @param {Declencheurs} [actifs] @returns {Confiance}
 */
export function confiance(dimsBrutes, actifs = {}) {
  if (!DIMENSIONS.every((k) => fini(dimsBrutes?.[k]) && dimsBrutes[k] <= 100)) throw new Error(`les six dimensions ${DIMENSIONS.join(", ")} sont exigées, chacune de 0 à 100`);
  const { dims, appliques } = appliquerDeclencheurs(dimsBrutes, actifs);
  /** @type {[Dimension, number][]} */
  const tri = DIMENSIONS.map((k) => /** @type {[Dimension, number]} */ ([k, dims[/** @type {Dimension} */ (k)]])).sort((a, b) => a[1] - b[1] || DIMENSIONS.indexOf(a[0]) - DIMENSIONS.indexOf(b[0]));
  /** @param {[Dimension, number]} e */
  const decrire = ([k, v]) => ({ dimension: k, nom: NOM_DIMENSION[k], valeur: v, raisons: appliques.filter((d) => d.dimension === k && d.valeur === v).map((d) => d.texte) });
  const score = tri[0][1];
  return { score, niveau: score >= 70 ? "haute" : score >= 40 ? "moyenne" : "faible", limitante: decrire(tri[0]), deuxieme: decrire(tri[1]), dims };
}

/** La Confiance ne peut que baisser le niveau publié : ni haute ni moyenne → plus de nombre, la classe à la place. */
/** @param {string} niveauPublie @param {string} niveauConfiance @returns {string} */
export const publier = (niveauPublie, niveauConfiance) => (niveauPublie === "nombre" && !["haute", "moyenne"].includes(niveauConfiance) ? "classe" : niveauPublie);
