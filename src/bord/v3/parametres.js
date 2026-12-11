// MOTEUR BORD V3 — paramètres, une seule fois (phase 10 ; contrat : docs/specifications-v3/02-CONTRAT-MOTEUR-BORD.md).
// Chaque valeur porte sa décision. Sauf mention, ce sont des valeurs de départ (HYPOTHÈSE, niveau de preuve 4), à éprouver
// sur les journées archivées (V-10, V-11) puis jugées par les sorties (V3-030). Aucune valeur n'est inventée ici : celles
// qui ne sont pas décidées par Félix sont les tables V2 gardées (AP-02, AP-03 « ne rien changer », 2 déc. 2026).

/** Points maximum des quatre critères (total 100, T-MOT-15) : AP-06 bis (lumière 15, 3 déc. 2026) et PT9-08 (4 déc. 2026). */
export const MAX = Object.freeze({ fenetre: 30, coef: 25, lumiere: 15, vent: 30 });

/** Fenêtre de marée de la fiche : « prime » 30, « bonne » 18 (PT9-08, expérimental). */
export const FENETRE = Object.freeze({ prime: 30, bon: 18 });

/**
 * Lumière sur 15 (classes V2 ramenées à 15, « même ordre » : FACTEURS-ET-POIDS § 1) : aube et crépuscule 15, nuit 9,
 * jour 3 à valeur unique (PT9-10 : ni ciel couvert ni mer formée) ; nuit de décembre à février +3 (D3, 3 déc. 2026, 17 h 58).
 */
export const LUMIERE = Object.freeze({ aube: 15, crepuscule: 15, nuit: 9, jour: 3, bonusNuitHiver: 3 });
export const MOIS_NUIT_HIVER = Object.freeze([12, 1, 2]);

/**
 * Saison du bar (table V2 gardée partout, AP-03), sauf novembre : 0,85 pour la roche et la plage (PT9-05, 4 déc. 2026).
 * Abri : la table V2 réduit de moitié l'écart à la côte ouverte ; novembre suit la même construction, 0,925 (INFÉRÉ).
 */
export const SAISON = Object.freeze({
  roche: Object.freeze([0.6, 0.5, 0.55, 0.75, 0.95, 1, 1, 1, 1, 1, 0.85, 0.75]),
  plage: Object.freeze([0.6, 0.5, 0.55, 0.75, 0.95, 1, 1, 1, 1, 1, 0.85, 0.75]),
  abri: Object.freeze([0.675, 0.575, 0.625, 0.8, 0.975, 1, 1, 1, 1, 1, 0.925, 0.825]),
});

/**
 * Présence par la température de l'eau (°C) : bornes hautes exclues, de bas en haut. Palier bas (0,3) sous 9 °C (PT9-06) ;
 * eau chaude sans pénalité au-dessus de 19 °C (PT9-07) ; jamais nulle.
 */
export const EAU = Object.freeze([[9, 0.3], [9.5, 0.5], [11.5, 0.75], [13.5, 0.92], [Infinity, 1]]);
/** Abri l'hiver (règle V2 gardée) : des bars restent en rade, ria ou havre ; plancher 0,5 sous 7,5 °C, 0,6 sous 9,5 °C. */
export const ABRI_HIVER = Object.freeze([[7.5, 0.5], [9.5, 0.6]]);
/** Plancher de la présence quand l'eau est inconnue (D6-03 (a)) : P entre 0,3 et la saison. */
export const PRESENCE_PLANCHER = 0.3;
/** Eau au-dessus de laquelle la Confiance baisse (PT9-07). */
export const EAU_CHAUDE_C = 19;

/**
 * Vent et mer sur 30 (table V2 gardée, AP-02), par régime, exposition et force de 0 à 7 ; au-delà, la sécurité décide.
 */
export const VENT_MER = Object.freeze({
  roche: { face: [15, 18, 24, 30, 26, 18, 10, 5], travers: [15, 17, 20, 22, 20, 15, 9, 5], dos: [15, 14, 12, 10, 9, 8, 6, 4] },
  plage: { face: [15, 16, 22, 28, 22, 14, 8, 4], travers: [15, 16, 19, 21, 18, 13, 8, 4], dos: [15, 14, 12, 10, 9, 8, 6, 4] },
  abri: { face: [15, 16, 18, 16, 12, 8, 5, 3], travers: [15, 16, 17, 16, 13, 9, 6, 3], dos: [15, 15, 14, 13, 12, 10, 7, 4] },
});

/** Bornes basses des forces 1 à 12 de Beaufort, en m/s (OMM) : seules utilisées par les règles (04 § 7). */
export const BEAUFORT_MS = Object.freeze([0.3, 1.6, 3.4, 5.5, 8.0, 10.8, 13.9, 17.2, 20.8, 24.5, 28.5, 32.7]);

/** Vent BORD V3 (Félix, 2 déc. 2026, 9 h 33, 10 h 23, 10 h 53) : lu sur les rafales, sinon vent moyen + 1 force. */
export const VENT_SECURITE = Object.freeze({ aVerifier: 5, nonRecommande: 6 });

/** Âge maximal d'une prévision : 12 h (PT9-01, 4 déc. 2026), en minutes. */
export const AGE_MAX_MIN = 720;

/** Marge de houle de la V2 (règle validée) : au-delà du maximum du poste + 0,5 m, non recommandé. */
export const HOULE_MARGE_M = 0.5;

/** Publication (01-CONTRAT § 5) : fourchette de 1 à 20 points ; « — » sous la moitié des maximums connue. */
export const LARGEUR_MAX_FOURCHETTE = 20;
export const PART_MIN_CONNUE = 0.5;

/** Niveaux de preuve ramenés à 100 (échelle V2). */
export const NIVEAU_FACTEUR = Object.freeze({ 1: 100, 2: 80, 3: 60, 4: 40, 5: 20 });
/** Niveaux de preuve des règles des critères et de la présence (FACTEURS-ET-POIDS § 1 ; PT9-13). */
export const NIVEAU_REGLE = Object.freeze({ fenetre: 4, coef: 4, lumiere: 4, vent: 4, presence: 4 });
/** Qualification de la fiche (phase 5) → « preuves du poste ». */
export const STATUT_POSTE = Object.freeze({ TOP_TIER: 100, corroboree: 80, a_verifier: 50, candidate: 30 });

/**
 * Déclencheurs de la Confiance (PT9-09, 4 déc. 2026 ; valeurs HYPOTHÈSE, validation V-11) : chacun plafonne une dimension.
 * Table du contrat 02, AP-08 ; l'ordre ici est celui de la table.
 */
/** @type {readonly { cle: string, dimension: import("./types.js").Dimension, valeur: number, texte: string }[]} */
export const DECLENCHEURS = Object.freeze([
  { cle: "prevision6a12h", dimension: "donnees", valeur: 50, texte: "prévision récupérée depuis 6 à 12 h" },
  { cle: "unSeulModele", dimension: "accord", valeur: 40, texte: "un seul modèle de vent" },
  { cle: "plageCoefInferee", dimension: "preuvesPoste", valeur: 50, texte: "plage de coefficient du poste déduite, non sourcée" },
  { cle: "eauChaude", dimension: "domaine", valeur: 60, texte: "eau au-dessus de 19 °C : effet incertain sur des adultes sauvages" },
  { cle: "bonusNuitHiver", dimension: "preuvesRegles", valeur: 40, texte: "bonus de nuit d'hiver (règle N4)" },
  { cle: "luneVisible", dimension: "domaine", valeur: 70, texte: "nuit de lune visible" },
  { cle: "cielCouvert", dimension: "domaine", valeur: 70, texte: "jour sous un ciel couvert" },
  { cle: "cotentinPrintemps", dimension: "preuvesRegles", valeur: 30, texte: "Cotentin au printemps : aucun marquage" },
  { cle: "plancherAbri", dimension: "domaine", valeur: 60, texte: "plancher d'hiver de l'abri utilisé" },
  { cle: "eauLointaine", dimension: "domaine", valeur: 60, texte: "eau lue à plus de 15 km du poste, ou à distance inconnue" },
  { cle: "regimeDeduit", dimension: "domaine", valeur: 80, texte: "régime du poste déduit de son type (01-CONTRAT § 4)" },
]);
/** @type {readonly import("./types.js").Dimension[]} */
export const DIMENSIONS = Object.freeze(["donnees", "couverture", "accord", "preuvesRegles", "preuvesPoste", "domaine"]);
export const NOM_DIMENSION = Object.freeze({ donnees: "données", couverture: "couverture", accord: "accord des modèles",
  preuvesRegles: "preuves des règles", preuvesPoste: "preuves du poste", domaine: "domaine de validité" });

/** Classement : 60 min de route au plus (V3-007), place réservée à 15 min (V3-016), 3 cartes, 5 au plus (REC-05). */
export const TRAJET_MAX_MIN = 60;
export const PROCHE_MIN = 15;
export const AFFICHES = 3;
export const AFFICHES_MAX = 5;
