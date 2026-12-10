// MOTEUR BORD V3 — Confiance (contrat 02 AP-08 ; 01-CONTRAT § 4 et § 5 ; D6-07, D6-17 ; PT9-09).
// Six dimensions notées de 0 à 100 ; la Confiance est la plus basse (un maillon faible ne se compense pas). Les
// déclencheurs de la table PT9-09 plafonnent leur dimension. La Confiance ne lit jamais la Favorabilité et n'est jamais lue
// par le classement (PF-08) : elle peut seulement retirer le nombre affiché.
import { DECLENCHEURS, DIMENSIONS, NIVEAU_FACTEUR, NIVEAU_REGLE, NOM_DIMENSION, STATUT_POSTE } from "./parametres.js";

const fini = (x) => typeof x === "number" && Number.isFinite(x) && x >= 0;

/** Données : âge de la prévision (< 6 h : 100 ; jusqu'à 12 h : 50 ; au-delà ou inconnu : 0) et échéance ; la plus basse. */
export function dimDonnees({ ageMin = null, joursAvant = null } = {}) {
  const age = !fini(ageMin) ? 0 : ageMin < 360 ? 100 : ageMin <= 720 ? 50 : 0;
  const ech = !fini(joursAvant) ? 0 : joursAvant === 0 ? 100 : joursAvant >= 3 ? 50 : Math.round(100 * (1 - joursAvant / 6));
  return Math.min(age, ech);
}
/** Couverture : part des maximums de critères connus. */
export const dimCouverture = (part) => Math.round(100 * Math.max(0, Math.min(1, fini(part) ? part : 0)));
/** Accord AROME contre ECMWF (règle V2) ; un seul modèle : 40 (D6-17). */
export function dimAccord({ ecartBeaufort = null, ecartSecteurs = null, force = null } = {}) {
  if (!fini(ecartBeaufort)) return 40;
  const fF = ecartBeaufort === 0 ? 1 : ecartBeaufort === 1 ? 0.5 : 0;
  const fD = fini(force) && force <= 1 ? 1 : !fini(ecartSecteurs) ? 0 : ecartSecteurs <= 1 ? 1 : ecartSecteurs === 2 ? 0.5 : 0;
  return Math.round((100 * (fF + fD)) / 2);
}
/** Preuves des règles : niveaux des critères pondérés par leur maximum, et niveau de la présence ; la plus basse. */
export function dimPreuvesRegles(criteres, niveaux = NIVEAU_REGLE) {
  const tot = criteres.reduce((a, c) => a + c.max, 0);
  const moy = tot ? criteres.reduce((a, c) => a + c.max * (NIVEAU_FACTEUR[niveaux[c.cle]] ?? 20), 0) / tot : 20;
  return Math.round(Math.min(moy, NIVEAU_FACTEUR[niveaux.presence] ?? 20));
}
/** Preuves du poste : qualification de la fiche ; position non contrôlée : 40 au plus. */
export function dimPreuvesPoste({ statut, positionControlee } = {}) {
  const v = STATUT_POSTE[statut] ?? 30;
  return positionControlee === true ? v : Math.min(v, 40);
}

/** Applique les déclencheurs actifs ({ cle: true }) : chaque dimension prend le plus bas de sa valeur et de ses plafonds. */
export function appliquerDeclencheurs(dims, actifs = {}) {
  const out = { ...dims }, appliques = [];
  for (const d of DECLENCHEURS) {
    if (actifs[d.cle] !== true) continue;
    appliques.push(d);
    out[d.dimension] = Math.min(out[d.dimension], d.valeur);
  }
  return { dims: out, appliques };
}

/**
 * Confiance : { score, niveau, limitante, deuxieme, dims, raisons }. `limitante` et `deuxieme` : les deux dimensions les
 * plus basses (PT9-09 : la deuxième est affichée), avec le texte des déclencheurs qui les ont plafonnées.
 */
export function confiance(dimsBrutes, actifs = {}) {
  if (!DIMENSIONS.every((k) => fini(dimsBrutes?.[k]) && dimsBrutes[k] <= 100)) throw new Error(`les six dimensions ${DIMENSIONS.join(", ")} sont exigées, chacune de 0 à 100`);
  const { dims, appliques } = appliquerDeclencheurs(dimsBrutes, actifs);
  const tri = DIMENSIONS.map((k) => [k, dims[k]]).sort((a, b) => a[1] - b[1] || DIMENSIONS.indexOf(a[0]) - DIMENSIONS.indexOf(b[0]));
  const decrire = ([k, v]) => ({ dimension: k, nom: NOM_DIMENSION[k], valeur: v, raisons: appliques.filter((d) => d.dimension === k && d.valeur === v).map((d) => d.texte) });
  const score = tri[0][1];
  return { score, niveau: score >= 70 ? "haute" : score >= 40 ? "moyenne" : "faible", limitante: decrire(tri[0]), deuxieme: decrire(tri[1]), dims };
}

/** La Confiance ne peut que baisser le niveau publié : ni haute ni moyenne → plus de nombre, la classe à la place. */
export const publier = (niveauPublie, niveauConfiance) => (niveauPublie === "nombre" && !["haute", "moyenne"].includes(niveauConfiance) ? "classe" : niveauPublie);
