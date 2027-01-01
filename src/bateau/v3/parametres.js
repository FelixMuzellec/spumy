// MOTEUR BATEAU V3 — paramètres de sécurité (docs/SPEC-MOTEUR-BATEAU.md § 3). Chaque valeur porte sa source ou son
// statut (VÉRIFIÉ, INFÉRÉ, HYPOTHÈSE) et la décision de Félix qui la fixe. Le mode BORD n'est pas concerné (PF-20) :
// rien ici n'est importé par src/bord, et rien de src/bord n'est importé ici (tests/layers.mjs).

/**
 * Verdict BATEAU publié à l'écran (AC-P11-02, BAT-04, SEC-05) : faux tant que Félix n'a pas validé l'ensemble des seuils
 * BATEAU restants (question P12-Q1, docs/phases/PHASE-12-PERIMETRE.md). Tant qu'il est faux, l'onglet garde le
 * fonctionnement en ligne. tests/bateau-v3.mjs refuse « true » sans la ligne de validation datée de Félix au journal.
 * Vrai depuis la phase 12, session 5 (1er janv. 2027) : seuils validés par Félix (31 déc. 2026, 18 h 47, « Je valide les cinq ») et écran
 * du verdict construit et contrôlé (P12-S06, P12-D05, revue R2) ; l'onglet Offshore mène au mode BATEAU V3 (P12-N01). Rien n'est publié
 * avant la fusion dans `main`, qui attend l'accord explicite de Félix.
 */
export const VERDICT_PUBLIE = true;

/** Bornes basses des forces Beaufort 1 à 12, en m/s : même table que le BORD (src/bord/v3/parametres.js, contrôlé par tests/bateau-v3.mjs). */
export const BEAUFORT_MS = Object.freeze([0.3, 1.6, 3.4, 5.5, 8.0, 10.8, 13.9, 17.2, 20.8, 24.5, 28.5, 32.7]);

/** SEC_VENT (Félix, 2 déc. 2026, 10 h 23 et 10 h 53) : « à vérifier » à force 4, « non recommandé » dès force 5, lus sur les rafales (sinon vent moyen + 1). */
export const VENT = Object.freeze({ aVerifier: 4, nonRecommande: 5 });

/** SEC_CATEGORIE (directive 2013/53/UE, annexe I, VÉRIFIÉ) : force maximale et hauteur significative maximale par catégorie ; A : au-delà de la force 8 et de 4 m. */
export const CATEGORIES = Object.freeze({
  A: Object.freeze({ force: Infinity, hsM: Infinity }),
  B: Object.freeze({ force: 8, hsM: 4.0 }),
  C: Object.freeze({ force: 6, hsM: 2.0 }),
  D: Object.freeze({ force: 4, hsM: 0.3 }),
});
/** Marge de prudence de la catégorie sur le vent : moins de 1 Beaufort sous la limite → « à vérifier » (validée par Félix, 31 déc. 2026, 18 h 47, P12-Q1). */
export const MARGE_CATEGORIE_BEAUFORT = 1;

/** SEC_HOULE (validée par Félix le 3 déc. 2026, 17 h 43) : seuils sur Hs (m) par catégorie ; « à vérifier » dès aVerifier, « non recommandé » au-delà de nonRecommande. */
export const HOULE = Object.freeze({
  B: Object.freeze({ aVerifier: 2.5, nonRecommande: 4.0 }),
  C: Object.freeze({ aVerifier: 1.25, nonRecommande: 2.0 }),
  D: Object.freeze({ aVerifier: 0.25, nonRecommande: 0.3 }),
});
/** Hs = 1,25 × Hm0 près de la côte (H1/3 jusqu'à 25 % au-dessus de Hm0 en eau peu profonde ; Cerema-Shom, INFÉRÉ). */
export const FACTEUR_COTE = 1.25;
/** Cambrure S = Hs / L : « non recommandé » dès 0,05 (INFÉRÉ, OMM n° 702), « à vérifier » dès 0,035 (HYPOTHÈSE). */
export const CAMBRURE = Object.freeze({ aVerifier: 0.035, nonRecommande: 0.05 });
/** Mer courte (catégories C et D, et SEC_MER) : période < 5 s avec Hs ≥ 0,8 m → « à vérifier » (validée par Félix, 31 déc. 2026, 18 h 47, P12-Q1). */
export const MER_COURTE = Object.freeze({ periodeS: 5, hsM: 0.8 });
/** SEC_MER : « à vérifier » dès « agitée », 1,25 m (échelle de Météo-France, Guide marine, oct. 2022, VÉRIFIÉ). */
export const MER_AGITEE_M = 1.25;
/** Raz (SEC_RAZ, SEC_HOULE C et D) : Hs doublée par vent contre le courant (INFÉRÉ, Iroise, Ardhuin et al. 2012). */
export const FACTEUR_RAZ = 2;

/** SEC_ARMEMENT (Division 240, mer.gouv.fr, VÉRIFIÉ) : distance maximale d'un abri, en milles, par armement. */
export const ARMEMENT_MILLES = Object.freeze({ basique: 2, cotier: 6, "semi-hauturier": 60, hauturier: Infinity });

/** SEC_VISIBILITE (termes de Météo-France, VÉRIFIÉ) : mauvaise sous 2 milles (« à vérifier »), brume sous 0,5 mille (« non recommandé »). */
export const VISIBILITE_MILLES = Object.freeze({ mauvaise: 2, brume: 0.5 });
/** Un mille marin, en mètres. */
export const MILLE_M = 1852;

/** SEC_BMS : Météo-France émet un BMS côte dès la force 7, observée ou prévue (VÉRIFIÉ) ; une prévision de force 7 vaut BMS (validé par Félix, 31 déc. 2026, 18 h 47, P12-Q1). */
export const BMS_FORCE = 7;

/** SEC_DONNEES (PT9-01, Félix, 4 déc. 2026, 19 h 00 ; même borne qu'au BORD) : prévision de plus de 12 h → « à vérifier » ; 12 h tout juste : rien. */
export const AGE_MAX_MIN = 720;
