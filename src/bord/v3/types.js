// MOTEUR BORD V3 — types JSDoc (PF-32, V3-020 : contrats typés vérifiés par `npm run typecheck`, sans TypeScript).
// Ce module ne contient que des types : il n'exécute rien. Unités : m/s pour le vent (04 § 7), mètres, °C, minutes.

/** @typedef {"roche" | "plage" | "abri"} Regime */
/** @typedef {"aube" | "crepuscule" | "jour" | "nuit"} Bande */
/** @typedef {"VÉRIFIÉ" | "INFÉRÉ" | "INCONNU"} StatutPlage */
/** @typedef {"face" | "travers" | "dos"} Expo */
/** @typedef {"SAFE" | "CAUTION" | "INSUFFICIENT_DATA" | "DANGER" | "BLOCKED"} Etat */
/** @typedef {"nombre" | "fourchette" | "qualitatif" | "aucune"} Publication */
/** @typedef {"donnees" | "couverture" | "accord" | "preuvesRegles" | "preuvesPoste" | "domaine"} Dimension */

/** @typedef {number | null | undefined} NombreOuInconnu */
/** Valeur par heure du créneau, ou valeur unique ; une heure sans valeur rend la mesure inconnue. @typedef {number | (number | null)[] | null | undefined} Serie */

/**
 * Entrées d'un créneau (adaptateurs → moteur). `null` ou absent = inconnu, jamais une valeur neutre (REC-08).
 * @typedef {object} Creneau
 * @property {number} [mois] 1 à 12, heure de Paris
 * @property {Regime} [regime]
 * @property {boolean} [regimeDeduit]
 * @property {NombreOuInconnu} [eauC]
 * @property {NombreOuInconnu} [ageMerMin] âge de la houle et de l'eau, si elles n'ont pas celui de la prévision (CT-34)
 * @property {NombreOuInconnu} [eauMailleKm]
 * @property {"prime" | "bon" | null} [fenetre]
 * @property {NombreOuInconnu} [coef]
 * @property {{ statut?: StatutPlage, valeur?: number[] }} [plageCoef]
 * @property {Bande | null} [lumiere]
 * @property {NombreOuInconnu} [ventMs] vent moyen, modèle principal
 * @property {Serie} [ventHeuresMs] vent moyen heure par heure, heures qui encadrent le créneau : lu par la sécurité (CT-03)
 * @property {(string | null)[]} [heures] heure de Paris de chaque valeur lue par la sécurité
 * @property {NombreOuInconnu} [directionDeg] d'où vient le vent
 * @property {boolean | null} [houleConnue]
 * @property {boolean | null} [rade]
 * @property {boolean} [abriHoule] abrité de la houle du large : critère vent et mer seulement, jamais la sécurité
 * @property {NombreOuInconnu} [azimutCoteDeg] direction du large vue du poste (D4), sourcée
 * @property {number[]} [exposes]
 * @property {number[]} [abrites]
 * @property {boolean | null} [fermetureOfficielle]
 * @property {Serie} [rafalesMs]
 * @property {Serie} [rafalesMsAutre]
 * @property {Serie} [ventMsAutre]
 * @property {boolean | null} [directionConnue]
 * @property {Serie} [houleM]
 * @property {NombreOuInconnu} [houleMaxM]
 * @property {number | null} [engagement] 1 à 3
 * @property {NombreOuInconnu} [coefMaxDur]
 * @property {boolean | null} [isolement]
 * @property {{ ms: number, coef: number | null, texte: string, proche?: boolean } | null} [pleineMer] pleine mer du créneau sur un poste qu'elle recouvre (Félix, 17 déc. 2026, 10 h 30)
 * @property {boolean} [contrainteMaree] la fiche connaît une contrainte de marée, sans que rien ne la situe (04 § 5)
 * @property {boolean | null} [nuit]
 * @property {string[] | string} [consignesActives]
 * @property {{ ageMin?: NombreOuInconnu, couvreCreneau?: boolean }} [prevision]
 * @property {{ lue?: boolean, couleur?: "verte" | "jaune" | "orange" | "rouge" | null, partielle?: boolean }} [vigilance]
 * @property {NombreOuInconnu} [joursAvant]
 * @property {Accord} [accord]
 * @property {{ statut?: string, positionControlee?: boolean }} [fiche]
 * @property {boolean} [luneVisible]
 * @property {NombreOuInconnu} [nebulositePct]
 * @property {boolean} [cotentin]
 */

/** @typedef {{ ecartBeaufort?: NombreOuInconnu, ecartSecteurs?: NombreOuInconnu, force?: NombreOuInconnu }} Accord */

/**
 * @typedef {object} Critere
 * @property {"fenetre" | "coef" | "lumiere" | "vent"} cle
 * @property {number | null} pts null = inconnu : le critère vaut toute sa plage
 * @property {number} max
 * @property {string} raison
 * @property {boolean} [horsPlage]
 * @property {boolean} [plageInferee]
 * @property {boolean} [bonusNuitHiver]
 * @property {Expo} [expo]
 * @property {boolean} [viaAzimut]
 */

/** @typedef {{ bas: number, haut: number, connue: boolean, par: "saison" | "eau", plancherAbri: boolean }} Presence */
/** @typedef {{ bas: number, haut: number, largeur: number, complet: boolean, partConnue: number }} Intervalle */

/**
 * @typedef {object} Favorabilite
 * @property {number | null} valeur note complète, seule à servir au rang
 * @property {number | null} bas
 * @property {number | null} haut
 * @property {Publication} publication
 * @property {boolean} horsPlage
 * @property {Critere[]} criteres
 * @property {Presence | null} presence
 */

/** @typedef {{ etat: Etat, regle: string, texte: string, source: string, inconnue: boolean }} Raison */
/** @typedef {{ texte: string, source: string }} Prudence */
/** @typedef {(s: Creneau) => Raison[]} Regle */

/**
 * @typedef {object} Securite
 * @property {Etat} etat
 * @property {"Non recommandé" | "À vérifier" | "Prudence" | "Aucune alerte connue"} libelle
 * @property {boolean} signe « ! » (AP-09)
 * @property {Raison[]} raisons
 * @property {Prudence[]} prudences
 * @property {readonly string[]} nonEvalues
 * @property {string | null} rappelVigilance
 */

/** @typedef {Record<Dimension, number>} Dims */
/** @typedef {{ dimension: Dimension, nom: string, valeur: number, raisons: string[] }} DimensionDecrite */
/** @typedef {{ score: number, niveau: "haute" | "moyenne" | "faible", limitante: DimensionDecrite, deuxieme: DimensionDecrite, dims: Dims }} Confiance */
/** @typedef {Partial<Record<string, boolean>>} Declencheurs */

/** @typedef {{ securite: Securite, favorabilite: Favorabilite, confiance: Confiance, affichage: string }} Evaluation */
/** `debutDec`, `finDec` : heures de Paris du jour noté, négatives ou au-delà de 24 quand le créneau passe minuit. @typedef {{ creneau: string, ev: Evaluation, raccourci?: boolean, debutMs?: number, finMs?: number, debutDec?: number, finDec?: number }} CreneauEvalue */

/**
 * Spot prêt pour le classement (résumé d'un spot).
 * @typedef {object} SpotClasse
 * @property {string} id
 * @property {Etat} securite
 * @property {boolean} [aVerifier]
 * @property {boolean} [accesFerme]
 * @property {boolean} [horsPlage]
 * @property {number | null} [trajetMin]
 * @property {boolean} [trajetVerifie]
 * @property {number | null} [fav] note complète, ou borne basse dans « à vérifier »
 * @property {number | null} [favLargeur] 0 seulement pour une note complète
 * @property {number | null} [confiance] jamais lue par le classement
 * @property {boolean} [placeReservee]
 */

/**
 * @typedef {object} Classement
 * @property {SpotClasse[]} documentes
 * @property {SpotClasse[]} aVerifier
 * @property {{ id: string, raison: string }[]} nonRecommandes
 * @property {{ id: string, raison: string }[]} exclus
 * @property {SpotClasse[]} top
 * @property {string[]} autresAEgalite
 * @property {string[]} deplacesParLaPlaceReservee
 */

export {};
