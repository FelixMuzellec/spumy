// Registre des pare-feux : chaque consigne de Félix (CLAUDE.md, docs/DECISIONS_LOG.md) et le contrôle automatique qui
// la fait respecter, version par version. Demande de Félix (25 nov. 2026, 6 h 32) : « mettre en place les pare-feux
// nécessaires pour que mes indications soient respectées ; à chaque version de l'application les règles sont
// différentes et donc les pare-feux devront s'adapter ».
//
// Contrôlé par tests/pare-feux.mjs, qui échoue :
//   - si une décision validée, une ligne datée de Félix, une règle de CLAUDE.md ou une décision V2 en vigueur n'a ni règle
//     ici, ni raison écrite dans SANS_REGLE ;
//   - si une règle de produit ne dit pas ce qu'elle devient dans chaque version de VERSIONS (ajouter une version oblige à
//     revoir toutes les règles) ;
//   - si un contrôle cité n'existe plus, ne contient plus sa marque, ou n'est plus lancé par la CI ou par Git ;
//   - si une phase se clôt (rapport docs/rapports/v3/PHASE-N.md) alors qu'un pare-feu prévu pour elle n'est pas posé.
//
// États d'une règle dans une version :
//   controle   : contrôles automatiques [fichier, marque] ; `aCompleter: { phase, quoi }` si le contrôle est partiel ;
//   prevu      : pas encore de code à contrôler ; le pare-feu doit être posé avant la clôture de la phase indiquée ;
//   sansObjet  : la règle ne s'applique pas à cette version (raison) ;
//   manuel     : non contrôlable par un programme (raison) ; reste une consigne de CLAUDE.md.
// Une règle de dépôt (portee « depot ») vaut pour toutes les versions : clé `toutes`.

export const VERSIONS = {
  v3: {
    titre: "V3 (en vigueur)",
    nom: "V3, en vigueur depuis le 20 nov. 2026 (V3-001, référentiel V4.1.13) : toutes les règles de ce registre sont les siennes",
    chemins: ["src/prototype-v3", "src/design/v3", "data/spots/fiches", "data/moteur-bord", "scripts/etude-moteur-bord"],
  },
  v2: {
    titre: "Ancien code V2 encore publié",
    nom: "ancien code V2 que le site sert encore (main, point de retour v2-final), gelé jusqu'à son remplacement par la V3 aux phases 10 à 12. Il n'a pas de règles propres : on y contrôle ce que les règles de la V3 permettent déjà d'y contrôler ; le reste disparaît avec lui",
    chemins: ["pages *.html à la racine", "src/app", "src/bord", "src/bateau", "src/core", "src/prototype", "data/sites"],
  },
};

// Chemins de l'interface V3 visés par les contrôles de texte à l'écran (à étendre quand l'interface V3 entre dans src/,
// phase 12 : PF-11 et PF-09 le rappellent par leur `aCompleter`).
export const INTERFACE_V3 = ["src/prototype-v3", "src/app/v3"];

const PF = "tests/pare-feux.mjs";
const fige = "s'appliquera quand la V3 remplacera ce code (phases 10 à 12) ; d'ici là, ce code est gelé";

export const REGLES = [
  { id: "PF-01", titre: "Aucune fabrication ; statut VÉRIFIÉ, INFÉRÉ, HYPOTHÈSE, INCONNU ou À DÉCIDER ; une déclaration n'est pas une preuve",
    sources: ["CLAUDE.md « Aucune fabrication. »"], portee: "produit",
    versions: {
      v2: { etat: "controle", gardes: [["tests/knowledge.mjs", "cite au moins une source"]] },
      v3: { etat: "controle", gardes: [["tests/spots-v3.mjs", "schéma du § 7.4"], ["tests/knowledge.mjs", "cite au moins une source"]] },
    } },
  { id: "PF-02", titre: "À l'écran, chaque chiffre a sa source et son heure ; sans source sûre, rien n'est affiché ; pas de courbes de profondeur sans données réelles",
    sources: ["CLAUDE.md « À l'écran, chaque chiffre »", "V3-028"], portee: "produit",
    versions: {
      v2: { etat: "sansObjet", raison: fige },
      v3: { etat: "controle", gardes: [["tests/prototype-v3.mjs", "Météo : vent en nœuds, source et heure écrites"], [PF, "courbe de profondeur dans l'interface V3"],
        ["tests/integration-v3.mjs", "P12-B04, PF-02"], ["tests/integration-v3.mjs", "P12-B04 : sabotage"]] },
    } },
  { id: "PF-03", titre: "Du général au spécifique : la carte au premier écran, puis le spot et sa note, puis la justification, puis le détail sourcé",
    sources: ["CLAUDE.md « L'information va toujours du général au spécifique »", "V3-029", "24 déc. 2026, 14 h 45"], portee: "produit",
    versions: {
      v2: { etat: "sansObjet", raison: fige },
      v3: { etat: "controle", gardes: [["tests/prototype-v3.mjs", "Carte : vue d'ensemble en colonne le long de la côte"], ["tests/integration-v3.mjs", "P12-B05, PF-03"]] },
    } },
  { id: "PF-04", titre: "Ne jamais revenir sur ce qui a été validé : une décision validée n'est ni retirée ni rétrogradée",
    sources: ["CLAUDE.md « Ne pas revenir sur ce qui a été validé »"], portee: "depot",
    versions: { toutes: { etat: "controle", gardes: [[PF, "décision validée retirée ou rétrogradée"]] } } },
  { id: "PF-05", titre: "Ne jamais supprimer un spot V2",
    sources: ["CLAUDE.md « Ne jamais supprimer un spot V2. »", "V3-018"], portee: "produit",
    versions: {
      v2: { etat: "controle", gardes: [["scripts/inventaire-spots-v2.mjs", "--verifier"]] },
      v3: { etat: "controle", gardes: [["tests/spots-v3.mjs", "aucune perte V2"]] },
    } },
  { id: "PF-06", titre: "Aucun fichier inutile : supprimé après audit des dépendances, ou gardé avec sa raison au registre de nettoyage ; jamais de nettoyage destructif",
    sources: ["CLAUDE.md « Ne jamais supprimer un spot V2. »", "24 nov. 2026, 22 h 26"], portee: "depot",
    versions: { toutes: { etat: "controle", gardes: [[PF, "fichier sans usage"], ["scripts/pare-feux/inutiles.mjs", "sans raison inscrite"]] } } },
  { id: "PF-07", titre: "La sécurité ne se compense jamais ; une donnée de sécurité inconnue n'est jamais « au vert »",
    sources: ["CLAUDE.md « La sécurité ne se compense jamais. »", "V2 « La sécurité passe en premier »"], portee: "produit",
    versions: {
      v2: { etat: "controle", gardes: [["tests/v2.mjs", "à vérifier (vent), jamais au vert"]] },
      v3: { etat: "controle", gardes: [["tests/etude-moteur-bord.mjs", "INSUFFICIENT_DATA ne vaut jamais SAFE"], ["tests/spots-v3.mjs", "jamais « sans risque »"]] },
    } },
  { id: "PF-08", titre: "Deux scores seulement, Favorabilité et Confiance ; la Pertinence est supprimée ; la Confiance ne change jamais le rang",
    sources: ["CLAUDE.md « Deux scores seulement »", "V3-006", "V2 « La Confiance ne change jamais le rang »", "V2 « Pertinence (trois scores) »"], portee: "produit",
    versions: {
      v2: { etat: "controle", gardes: [["tests/v2.mjs", "le rang ne change pas avec la confiance"]],
        note: "ce code affiche encore la Pertinence ; elle disparaît avec lui (V3-006)" },
      v3: { etat: "controle", gardes: [["tests/etude-moteur-bord.mjs", "ne lit jamais la Confiance, la Pertinence ni la boîte"], ["tests/prototype-v3.mjs", "ni Pertinence, ni note sur 10"], ["tests/prototype-v3.mjs", "Fiche : Confiance ne change pas le rang"]] },
    } },
  { id: "PF-09", titre: "Aucun découpage géographique (secteurs, régions, départements) ; position de référence dynamique ; 60 min de route au plus en BORD",
    sources: ["CLAUDE.md « Aucun découpage géographique »", "V3-007", "V2 « Temps de trajet maximal 45 min »"], portee: "produit",
    versions: {
      v2: { etat: "sansObjet", raison: "ce code est encore découpé en sept guides par ville ; ils disparaissent avec lui (V3-007)" },
      v3: { etat: "controle", gardes: [[PF, "découpage géographique dans l'interface V3"], ["tests/etude-moteur-bord.mjs", "min ou accès fermé : exclus, avec la raison"]],
      },
    } },
  { id: "PF-10", titre: "Logo BRAND : le dessin du poisson et l'orange #C76A31 ne changent jamais (ni recoloration, ni filtre, ni transparence)",
    sources: ["CLAUDE.md « Logo BRAND »", "V3-002", "11 déc. 2026, 10 h 21"], portee: "produit",
    versions: {
      v2: { etat: "controle", gardes: [["tests/brand.py", "orange de l'aplat"], [PF, "icône de guide différente de l'icône SPUMY"]] },
      v3: { etat: "controle", gardes: [["tests/brand.py", "orange de l'aplat"], ["tests/design-v3.mjs", "brand-logo-orange = #C76A31"], ["tests/prototype-v3.mjs", "logo complet sur le fond crème d'origine"]] },
    } },
  { id: "PF-11", titre: "Un seul slogan, « Read the sea. Fish the moment. », en tête de Home ; « V2 » n'apparaît pas à l'écran",
    sources: ["CLAUDE.md « Un seul slogan »", "V3-028"], portee: "produit",
    versions: {
      v2: { etat: "sansObjet", raison: fige },
      v3: { etat: "controle", gardes: [["tests/prototype-v3.mjs", "slogan de V3-028, et aucun autre"], [PF, "slogan écrit ailleurs qu'en tête de Home"], ["tests/prototype-v3.mjs", "ni « V2 » ni « phase » à l'écran"]],
      },
    } },
  { id: "PF-12", titre: "Poser tout de suite une question qui bloque, une à la fois",
    sources: ["CLAUDE.md « Poser tout de suite une question »", "2 déc. 2026, 9 h 24", "2 déc. 2026, 9 h 50", "2 déc. 2026, 9 h 52", "2 déc. 2026, 9 h 57", "2 déc. 2026, 10 h 01", "2 déc. 2026, 10 h 23", "2 déc. 2026, 10 h 53", "2 déc. 2026, 11 h 38", "3 déc. 2026, 14 h 22", "3 déc. 2026, 17 h 43", "3 déc. 2026, 17 h 46", "3 déc. 2026, 17 h 53", "3 déc. 2026, 17 h 58", "3 déc. 2026, 17 h 59", "3 déc. 2026, 18 h 25"], portee: "depot",
    versions: { toutes: { etat: "manuel", raison: "conduite de la conversation avec Félix : aucun programme ne peut la contrôler" } } },
  { id: "PF-13", titre: "Jamais de commit ni de push sur main ; une branche par phase au modèle claude/v3-phase-NN-sujet, « v » minuscule ; fusion seulement avec l'accord de Félix ; branches gardées",
    sources: ["CLAUDE.md « Jamais de commit ni de push sur `main`. »", "24 nov. 2026, 21 h 45", "24 nov. 2026, 22 h 52", "V3-019", "23 nov. 2026, 14 h 54"], portee: "depot",
    versions: { toutes: { etat: "controle", gardes: [[PF, "nom de branche hors modèle"], [".githooks/pre-push", "refusé : push sur main"], [".github/workflows/tests.yml", "scripts/pare-feux/branche.mjs"]],
      note: "la protection de main sur GitHub est posée par Félix (23 nov. 2026, 19 h 47) ; garder les branches et n'en fusionner aucune sans son accord restent des consignes" } } },
  { id: "PF-14", titre: "Aucune phase sans son jeton ; jetons conditionnels des phases 6 et 7 ; jamais de phase 8 sans son propre jeton",
    sources: ["23 nov. 2026, 23 h 15", "23 nov. 2026, 13 h 50", "23 nov. 2026, 20 h 02", "23 nov. 2026, 22 h 33", "25 nov. 2026, 21 h 23", "26 nov. 2026, 23 h 48", "27 nov. 2026, 6 h 15", "28 nov. 2026, 12 h 33", "1er déc. 2026, 17 h 44", "2 déc. 2026, 10 h 57", "2 déc. 2026, 11 h 38", "2 déc. 2026, 11 h 45", "2 déc. 2026, 11 h 57", "2 déc. 2026, 18 h 41", "3 déc. 2026, 8 h 13", "3 déc. 2026, 8 h 20", "3 déc. 2026, 8 h 44", "3 déc. 2026, 19 h 29", "4 déc. 2026, 10 h 35", "4 déc. 2026, 11 h 01", "4 déc. 2026, 11 h 53", "4 déc. 2026, 12 h 01", "4 déc. 2026, 12 h 03", "4 déc. 2026, 19 h 00", "5 déc. 2026, 10 h 29", "5 déc. 2026, 14 h 47", "7 déc. 2026, 14 h 51", "10 déc. 2026, 13 h 50", "10 déc. 2026, 13 h 57", "10 déc. 2026, 14 h 00", "11 déc. 2026, 9 h 52", "11 déc. 2026, 9 h 57", "11 déc. 2026, 10 h 01", "3 déc. 2026, 8 h 50", "3 déc. 2026, 13 h 31", "V3-001"], portee: "depot",
    versions: { toutes: { etat: "controle", gardes: [[PF, "phase non autorisée"], [".github/workflows/tests.yml", "scripts/pare-feux/branche.mjs"]],
      note: "les gates de chaque phase (tests sur clone neuf, passes de challenge) sont vérifiés par le rapport de phase en 14 parties" } } },
  { id: "PF-15", titre: "Commits atomiques ; chaque message de Claude se termine par les deux lignes d'attribution de la session",
    sources: ["CLAUDE.md « Commits atomiques. »"], portee: "depot",
    versions: { toutes: { etat: "controle", gardes: [[PF, "lignes d'attribution"], [".githooks/commit-msg", "lignes d'attribution"], [".github/workflows/tests.yml", "scripts/pare-feux/commits.mjs"]],
      note: "l'atomicité de chaque commit reste une consigne (revue)" } } },
  { id: "PF-16", titre: "Aucun secret dans le dépôt, ni coordonnée de spot personnel ; jeton donné en clair jamais utilisé ni stocké ; pas de lien Drive dans le référentiel public",
    sources: ["CLAUDE.md « Aucun secret dans le dépôt »", "V3-004"], portee: "depot",
    versions: { toutes: { etat: "controle", gardes: [["tests/secrets.mjs", "fichier d'environnement suivi par Git"], ["tests/spots-v3.mjs", "refuse un spot personnel (origine user_manual) dans le dépôt"], [PF, "lien Drive dans le référentiel public"]] } } },
  { id: "PF-17", titre: "Le journal et les sessions de Félix restent hors des fiches publiques et du dépôt",
    sources: ["23 nov. 2026, 22 h 25"], portee: "produit",
    versions: {
      v2: { etat: "sansObjet", raison: "texte de ces guides gelé, gardé intégralement dans la sauvegarde V2 ; il disparaît avec eux (décision du 23 nov. 2026, 22 h 25)" },
      v3: { etat: "controle", gardes: [["tests/spots-v3.mjs", "Texte privé (décision de Félix"]] },
    } },
  { id: "PF-18", titre: "Sources : pages publiques seulement (ni page de membre, ni connexion), deux éditeurs indépendants ; coordonnées de carnet-de-peche.com jamais reprises ; données OpenStreetMap jamais stockées",
    sources: ["23 nov. 2026, 23 h 10", "11 déc. 2026, vers 10 h 51"], portee: "produit",
    versions: {
      v2: { etat: "sansObjet", raison: fige },
      v3: { etat: "controle", gardes: [["tests/spots-v3.mjs", "une source privée bloque"], [PF, "coordonnées tirées de carnet-de-peche.com ou d'OpenStreetMap"]] },
    } },
  { id: "PF-19", titre: "Aucun changement du moteur dans src/ avant l'approbation qui suit la phase 9",
    sources: ["24 nov. 2026, 5 h 15", "V3-031"], portee: "depot",
    versions: { toutes: { etat: "controle", gardes: [[PF, "moteur modifié avant l'approbation"]],
      note: "le pare-feu se lève de lui-même quand le journal des décisions porte le jeton de la phase 10" } } },
  { id: "PF-20", titre: "Une seule application à deux modes ; le bord et le bateau ne s'importent jamais",
    sources: ["V3-008"], portee: "produit",
    versions: {
      v2: { etat: "controle", gardes: [["tests/layers.mjs", "Le bord et le bateau ne s'importent jamais"]] },
      v3: { etat: "controle", gardes: [["tests/layers.mjs", "prototype-v3 → prototype-v3, design, data"]] },
    } },
  { id: "PF-21", titre: "Temps de route BORD par la Géoplateforme IGN, avec politique de résilience et contrat validé",
    sources: ["V3-009", "23 nov. 2026, 19 h 07"], portee: "produit",
    versions: {
      v2: { etat: "sansObjet", raison: "ce code n'a pas de temps de route" },
      v3: { etat: "controle", gardes: [["tests/services-v3.mjs", "IGN : jamais plus d'un nouvel essai"], ["tests/services-v3.mjs", "T-RTE-02 : service en panne"], ["tests/services-v3.mjs", "T-RTE-03 : aucun appel IGN"]],
        note: "client et logique de routage dans src/core/routage (phase 10) ; tests/contrat-ign.mjs (réseau) tourne chaque jour et sur chaque proposition ; l'étalonnage (06 § 5) reste à faire avant la mise en ligne" },
    } },
  { id: "PF-22", titre: "Position : « Me géolocaliser » ou « Saisir une position » ; jamais de localisation par l'adresse IP",
    sources: ["V3-010"], portee: "depot",
    versions: { toutes: { etat: "controle", gardes: [[PF, "localisation par l'adresse IP"]] } } },
  { id: "PF-23", titre: "Vigilance Météo-France lue par un petit relais gratuit qui garde la clé",
    sources: ["V3-011"], portee: "produit",
    versions: {
      v2: { etat: "sansObjet", raison: "ce code ne lit pas la vigilance" },
      v3: { etat: "controle", gardes: [["tests/services-v3.mjs", "PF-23 : le relais envoie la clé à Météo-France seulement"], ["tests/services-v3.mjs", "T-SRV-02 : un département absent de la carte"], ["tests/services-v3.mjs", "T-SEC-02 : orange, rouge → DANGER"]],
        note: "relais scripts/relais-vigilance/ (clé : secret du relais) et lecture src/core/meteo/vigilance.js (phase 10) ; déploiement du relais : action de Félix (LISEZMOI.md) ; d'ici là, « Vigilance non lue » reste affiché" },
    } },
  { id: "PF-24", titre: "Fond de carte : Plan IGN, OpenStreetMap en secours ; aucun préchargement hors ligne",
    sources: ["V3-012"], portee: "produit",
    versions: {
      v2: { etat: "sansObjet", raison: "ce code a son propre fond de carte (OpenStreetMap), remplacé avec lui" },
      v3: { etat: "prevu", phase: 12, raison: "le fond de carte réel entre dans le code à l'intégration (phase 12)" },
    } },
  { id: "PF-25", titre: "Données de l'utilisateur sur l'appareil, sans compte ; sauvegarde GitHub et export gardés, export aux deux endroits",
    sources: ["V3-013", "23 nov. 2026, 19 h 07"], portee: "produit",
    versions: {
      v2: { etat: "controle", gardes: [["tests/e2e.mjs", "état de la sauvegarde (local)"]] },
      v3: { etat: "prevu", phase: 13, raison: "Journal, Profil et synchronisation V3 : phase 13" },
    } },
  { id: "PF-26", titre: "BATEAU repris en V3 : Pertinence retirée, ancienne note sur 10 retirée, modèle présenté « d'après tes sorties »",
    sources: ["V3-014", "V3-015"], portee: "produit",
    versions: {
      v2: { etat: "sansObjet", raison: fige },
      v3: { etat: "controle", gardes: [["tests/prototype-v3.mjs", "ni Pertinence, ni note sur 10"]] },
    } },
  { id: "PF-27", titre: "Une place du Top 3 réservée à un spot admissible à 15 min ou moins, jamais un spot « à vérifier »",
    sources: ["V3-016", "11 déc. 2026, 1 h 08", "11 déc. 2026, 1 h 40"], portee: "produit",
    versions: {
      v2: { etat: "sansObjet", raison: fige },
      v3: { etat: "controle", gardes: [["tests/etude-moteur-bord.mjs", "place réservée à un spot à"], ["tests/prototype-v3.mjs", "place réservée « Le plus proche » (V3-016)"], ["tests/journee-v3.mjs", "Home : aucune carte très proche → la 5ᵉ va au mieux noté"], ["tests/bord-v3.mjs", "Carte : dézoomer montre plus de spots"]],
        note: "Félix (11 déc. 2026, 1 h 08 et 1 h 40) : Home a 5 cartes, dont une très proche (15 min ou moins) s'il en existe ; il complète ses cartes par les mieux notés non vérifiés, à part et nommés ; le Top du moteur n'en reçoit jamais ; carte : « ! » pour un danger avéré seulement, spots au-delà d'1 h en dézoomant" },
    } },
  { id: "PF-28", titre: "Navigation du jalon 1 : Home, Météo, barre de 4 onglets modifiable, glissement, position automatique ou manuelle",
    sources: ["V3-017", "V3-023"], portee: "produit",
    versions: {
      v2: { etat: "sansObjet", raison: fige },
      v3: { etat: "controle", gardes: [["tests/prototype-v3.mjs", "barre : 4 onglets visibles, Journal hors champ"]] },
    } },
  { id: "PF-29", titre: "Seuil du filtre « Favorables » : 75 ; paliers V2 75 / 65 / 55 / 45 gardés jusqu'à la phase 8 V3",
    sources: ["V3-021", "V2 « Paliers de Favorabilité »"], portee: "produit",
    versions: {
      v2: { etat: "controle", gardes: [["tests/v2.mjs", "paliers (recalés en phase 8) : 75 / 65 / 55 / 45"]] },
      v3: { etat: "controle", gardes: [["tests/prototype-v3.mjs", "Favorables : 75 ou plus"], ["tests/design-v3.mjs", "Paliers des jauges"]] },
    } },
  { id: "PF-30", titre: "Design System et direction visuelle V3 validés : jetons, refonte, prototype version 6, Shore et Offshore",
    sources: ["V3-022", "V3-025", "V3-027", "V3-028"], portee: "produit",
    versions: {
      v2: { etat: "sansObjet", raison: fige },
      v3: { etat: "controle", gardes: [["tests/design-v3.mjs", "Palette approuvée"], ["tests/prototype-v3.mjs", "cartes Shore et Offshore avec les logos d'origine"]] },
    } },
  { id: "PF-31", titre: "Pas de vraies photos de spots : photos d'illustration seulement, marquées « Illustration » ; photos transmises par Félix utilisables",
    sources: ["V3-026", "V3-002"], portee: "produit",
    versions: {
      v2: { etat: "sansObjet", raison: fige },
      v3: { etat: "prevu", phase: 12, raison: "le prototype affiche « Illustration » sur ses photos d'en-tête et de fiche, sans test dédié ; contrôle à l'écran de chaque photo de l'application intégrée" },
    } },
  { id: "PF-32", titre: "Contrats typés par JSDoc et contrôle tsc --checkJs, sans migration TypeScript",
    sources: ["V3-020"], portee: "depot",
    versions: { toutes: { etat: "controle", gardes: [["tsconfig.typecheck.json", "\"checkJs\": true"]] } } },
  { id: "PF-33", titre: "Moteur : anticiper le comportement alimentaire du bar (moment, saison, marée, météo), documentation scientifique de premier rang et expérience de pêche, Bretagne et Cotentin jusqu'à Cherbourg, migration partielle",
    sources: ["24 nov. 2026, 10 h 53"], portee: "produit",
    versions: {
      v2: { etat: "sansObjet", raison: fige },
      v3: { etat: "controle", gardes: [["tests/knowledge.mjs", "PF-33 : chaque règle du moteur sur le comportement du bar porte la zone de ses sources"], ["tests/pare-feux-sabotage.mjs", "règle du moteur sans zone de validité"], ["tests/pare-feux-sabotage.mjs", "règle du moteur sortie du contrôle par son domaine"], ["tests/pare-feux-sabotage.mjs", "règle de la Favorabilité déclarée de sécurité"]],
        note: "posé en phase 7 (25 nov. 2026), durci le 26 nov. après la revue indépendante : chaque connaissance de biologie, de comportement, d'alimentation ou de milieu porte la zone de ses sources (RÉGIONALE : Bretagne nord, Iroise, Bretagne sud, rades et rias, Cotentin ; VOISINE : Manche, golfe de Gascogne ; AUCUNE), recalculée à partir des étiquettes de zone des sources, avec un texte ; un domaine inconnu est refusé, et une règle de model.js ne peut pas être déclarée de réglementation, de sécurité ou de leurres. Le contrôle porte sur l'étiquetage, pas sur la lecture des sources ; les règles AUCUNE (13) sont des lacunes déclarées, pas des règles citées par des sources régionales ; revue régionale : docs/halieutique/REVUE-REGIONALE-BAR.md" },
    } },
  { id: "PF-34", titre: "Les notes de SPUMY jugées sur le journal de sorties ; le modèle s'affine par la boucle contrôlée",
    sources: ["V3-030", "27 nov. 2026, 5 h 46", "27 nov. 2026, 5 h 52", "27 nov. 2026, 5 h 55", "27 nov. 2026, 6 h 05", "27 nov. 2026, 6 h 14"], portee: "produit",
    versions: {
      v2: { etat: "sansObjet", raison: fige },
      v3: { etat: "controle", gardes: [["tests/calibration.mjs", "aucune conclusion sous le seuil de sorties"], ["tests/calibration.mjs", "résultat inconnu ou absent écarté, jamais compté comme un zéro"], ["tests/calibration.mjs", "aucune bredouille déclarée : biais de sélection"], ["tests/pare-feux-sabotage.mjs", "résultat inconnu compté comme une bredouille"]],
        aCompleter: { phase: 13, quoi: "vue « notes face aux sorties » et boucle contrôlée sur le journal confirmé (V-07, V-08)" },
        note: "posé en phase 8 : outil de vérification des notes (Brier, fiabilité, discrimination), garde-fous et jeux synthétiques ; aucune mesure réelle : 3 sorties notées connues" },
    } },
  { id: "PF-35", titre: "Espèce BORD : le bar seul",
    sources: ["V2 « Espèce BORD »"], portee: "produit",
    versions: {
      v2: { etat: "manuel", raison: "aucun test dédié ; ce code est gelé jusqu'à son remplacement" },
      v3: { etat: "controle", gardes: [["tests/moteur-bord-v3.mjs", "PF-35 : le moteur BORD V3 ne connaît que le bar"]] },
    } },
  { id: "PF-36", titre: "Vent BORD : V2 « à vérifier » dès force 6 ou rafales de 60 km/h, « non recommandé » dès force 8 ou 90 km/h ; V3 « à vérifier » à force 5, « non recommandé » dès force 6, lus sur les rafales en Beaufort (sinon vent moyen + 1)",
    sources: ["V2 « Vent BORD »", "2 déc. 2026, 9 h 33", "2 déc. 2026, 10 h 23", "2 déc. 2026, 10 h 53"], portee: "produit",
    versions: {
      v2: { etat: "controle", gardes: [["tests/v2.mjs", "NE force 9, rafales 90 km/h → non recommandé"]] },
      v3: { etat: "controle", gardes: [["tests/specifications-v3.mjs", "BORD : rafales force 5 → à vérifier, force 6 → non recommandé"], ["tests/specifications-v3.mjs", "rafale inconnue : vent moyen + 1 force"], ["tests/etude-moteur-bord.mjs", "force 8 ou rafales 90 km/h : DANGER ; force 6 ou rafales 60 km/h : CAUTION"]],
        note: "règle V3 décidée par Félix (2 déc. 2026, 9 h 33, 10 h 23 et 10 h 53) et contrôlée sur l'étude des rafales (scripts/specifications-v3/effet-rafales.mjs) ; les scripts d'étude de la phase 6 gardent les anciens seuils jusqu'à la phase 10 (journal, 2 déc. 2026, 10 h 57) ; appliqué au moteur V3 en phase 10 (PF-19)" },
    } },
  { id: "PF-37", titre: "Seuils BATEAU : V2 à valider ; V3 vent « à vérifier » à force 4, « non recommandé » dès force 5 (rafales, sinon vent moyen + 1), houle SEC_HOULE validée, mer, nuit et seul à bord selon les règles générales",
    sources: ["V2 « Seuils BATEAU »", "2 déc. 2026, 10 h 23", "2 déc. 2026, 10 h 53", "3 déc. 2026, 17 h 43"], portee: "produit",
    versions: {
      v2: { etat: "manuel", raison: "valeurs proposées « à valider » : aucune règle tant que Félix n'a pas tranché" },
      v3: { etat: "controle", gardes: [["tests/specifications-v3.mjs", "BATEAU : rafales force 4 → à vérifier, force 5 → non recommandé"], ["tests/knowledge.mjs", "règle de la spécification portée par aucune connaissance"]],
        note: "seuils décidés (vent : 2 déc. 2026 ; houle : 3 déc. 2026, 17 h 43) ; codés en phase 13 ; la validation d'ensemble du BATEAU reste à Félix (V3-014)" },
    } },
  { id: "PF-38", titre: "Outillage : ESLint 10, actions GitHub épinglées, Dependabot pour les actions seulement (mensuel, groupé, 7 jours)",
    sources: ["23 nov. 2026, 14 h 54", "23 nov. 2026, 19 h 07"], portee: "depot",
    versions: { toutes: { etat: "controle", gardes: [["tests/lint-regles.mjs", "Contrôle de la configuration ESLint 10"], ["tests/actions-epinglees.mjs", "épinglée par l'empreinte complète de son commit"], [PF, "Dependabot hors des actions GitHub"]],
      note: "les failles des bibliothèques npm sont surveillées par un contrôle, sans mise à jour automatique (PF-47, Félix, 25 nov. 2026, 8 h 13)" } } },
  { id: "PF-39", titre: "Zones tactiles invisibles de 48 px au moins (D-11) à l'intégration",
    sources: ["23 nov. 2026, 19 h 07", "24 déc. 2026, 14 h 02"], portee: "produit",
    versions: {
      v2: { etat: "sansObjet", raison: fige },
      v3: { etat: "controle", gardes: [["tests/acces-v3.mjs", "zones de toucher de 48 px trouvées au doigt, en hauteur et en largeur, sur les 8 écrans"], ["tests/acces-v3.mjs", "sur les 5 vues du mode BATEAU"], ["tests/acces-v3.mjs", "CT-76, AC-UX-03 : témoin"]],
        note: "appliqué à l'application intégrée, BORD et BATEAU (P12-B06) ; le prototype 6.2 reste à 44 px" },
    } },
  { id: "PF-40", titre: "Critères de recette CR-01 à CR-16 du prototype pris comme critères de l'intégration",
    sources: ["23 nov. 2026, 13 h 50"], portee: "produit",
    versions: {
      v2: { etat: "sansObjet", raison: fige },
      v3: { etat: "controle", gardes: [["tests/recette-v3.mjs", "CR-01"], ["tests/recette-v3.mjs", "CR-16"]],
        note: "les seize critères de recette sont les critères de l'intégration (tests/recette-v3.mjs) ; CR-05, CR-06 et CR-08, humains ou reportés par Félix le 16 déc. 2026, y sont vérifiés comme reportés, jamais comme faits (P12-B07)" },
    } },
  { id: "PF-41", titre: "Usage : Félix et quelques proches, gratuit, non commercial (ni publicité, ni mesure d'audience, ni paiement)",
    sources: ["V3-005"], portee: "depot",
    versions: { toutes: { etat: "controle", gardes: [[PF, "publicité, mesure d'audience ou paiement"]] } } },
  { id: "PF-43", titre: "La vitesse d'affichage ne se gagne jamais aux dépens de la qualité du graphisme et de l'affichage : les deux cohabitent",
    sources: ["25 nov. 2026, 7 h 25", "4 déc. 2026, 19 h 00"], portee: "produit",
    versions: {
      v2: { etat: "controle", gardes: [[PF, "qualité graphique abaissée"]] },
      v3: { etat: "controle", gardes: [[PF, "qualité graphique abaissée"], ["tests/brand.py", "orange de l'aplat"]],
        aCompleter: { phase: 12, quoi: "budgets de performance (QA-01) et qualité graphique mesurés ensemble sur les mêmes écrans : poids et vitesse d'un côté ; netteté des photos (plancher reformulé par Félix le 4 déc. 2026, PT9-16 : définition servie au moins deux fois la largeur affichée ; srcset 720, 1 200 et 1 600, AVIF à qualité perçue égale ; comparaison d'images sans perte perceptible en test, T-PERF-07), logo intact, polices chargées, aucune régression visuelle de l'autre ; un budget n'est jamais tenu en dégradant l'image" } },
    } },
  { id: "PF-44", titre: "L'application est éprouvée dans les navigateurs de ses utilisateurs : Chromium, WebKit (Safari, iPhone) et Firefox",
    sources: ["25 nov. 2026, 7 h 25"], portee: "produit",
    versions: {
      v2: { etat: "manuel", raison: "ce code, gelé, n'est éprouvé que dans Chromium ; Safari et Firefox arrivent avec la V3" },
      v3: { etat: "controle", gardes: [["tests/navigateurs-v3.mjs", "T-NAV-03"], ["tests/prototype-v3.mjs", "playwright[NAV].launch()"], [".github/workflows/tests.yml", "NAVIGATEUR=${{ matrix.navigateur }} npm run -s test:navigateurs-v3"], [".github/workflows/tests.yml", "NAVIGATEUR=${{ matrix.navigateur }} npm run -s test:prototype-v3"]] },
    } },
  { id: "PF-45", titre: "Moteur éprouvé en profondeur : part du code exercée par les tests mesurée, essais de sabotage (chaque règle cassée volontairement fait échouer un test)",
    sources: ["25 nov. 2026, 7 h 25"], portee: "produit",
    versions: {
      v2: { etat: "sansObjet", raison: fige },
      v3: { etat: "controle", gardes: [["scripts/mutation-moteur.mjs", "règles de sécurité qui survivent"], ["tests/moteur-bord-v3.mjs", "Trous trouvés par les essais de mutation"], ["scripts/kpi/mesurer.mjs", "couverture.moteur.branches"]],
        note: "phase 11 : essais de mutation du moteur V3 (src/bord/v3, 40 règles cassées une à une, score ≥ 80 % et aucune règle de sécurité qui survit, en CI) ; couverture des branches mesurée (K-04, seuil de la norme ≥ 90 %, KPI.md)" },
    } },
  { id: "PF-46", titre: "Chaque exigence du cahier des charges (docs/REQUIREMENTS.md) a sa preuve, ou son écart écrit, avant la clôture de sa phase",
    sources: ["25 nov. 2026, 7 h 25"], portee: "depot",
    versions: { toutes: { etat: "controle", gardes: [[PF, "a sa preuve, ou son écart écrit"]] } } },
  { id: "PF-47", titre: "Se prémunir contre les attaques les plus modernes : chaîne d'approvisionnement npm (vers de 2026), GitHub Actions (étiquettes détournées, workflows plantés, injection de script), pages publiées (XSS) ; veille des menaces à chaque phase",
    sources: ["25 nov. 2026, 8 h 13", "4 déc. 2026, 8 h 27", "4 déc. 2026, 10 h 46", "4 déc. 2026, 12 h 01"], portee: "depot",
    versions: { toutes: { etat: "controle", gardes: [[PF, "chaîne d'approvisionnement"], [PF, "page publiée sans politique de sécurité stricte"], [".github/workflows/tests.yml", "scripts/pare-feux/bibliotheques.mjs"], ["docs/security/THREAT_MODEL.md", "## Menaces actuelles"]],
      note: "failles connues et délai de 7 jours des bibliothèques en CI ; verrou npm intègre ; installation sans scripts ; actions épinglées ; workflows inscrits, en lecture seule, sans injection ; politique de sécurité des pages" } } },
  { id: "PF-48", titre: "Proposer les meilleures solutions (architecture, UX, fonctionnalités, sécurité), comparées, et les détailler pour qu'une personne qui n'y connaît rien puisse les mettre en œuvre",
    sources: ["25 nov. 2026, 8 h 13"], portee: "depot",
    versions: { toutes: { etat: "controle", gardes: [[PF, "rapport de phase sans solutions comparées"]],
      note: "chaque rapport de phase à partir de la phase 7 : partie 4, « Solutions comparées » (recommandée et pourquoi) et « Mise en œuvre pas à pas » ; partie 10, « Menaces actuelles et parades » ; la qualité des propositions reste jugée par Félix" } } },
  { id: "PF-49", titre: "Chaque section de l'application se confronte aux indicateurs (KPI) des standards internationaux, mesurés par un programme et jamais estimés ; une valeur ne recule jamais sans raison écrite",
    sources: ["25 nov. 2026, 9 h 37", "25 nov. 2026, 10 h 31"], portee: "depot",
    versions: { toutes: { etat: "controle", gardes: [[PF, "indicateur"], [".github/workflows/tests.yml", "scripts/kpi/mesurer.mjs --verifier"]],
      note: "registre tests/pare-feux/kpis.mjs ; mesures data/kpi/ ; tableau docs/regles/KPI.md ; seuils hors norme fixés par Claude avec leur justification (délégation de Félix, 25 nov. 2026, 10 h 31) ; indicateurs des spots : objectifs qui n'écartent, ne cachent ni ne bloquent aucun spot ; complexité jugée fonction par fonction (tests/pare-feux/complexite.mjs)" } } },
  { id: "PF-50", titre: "Mêmes exigences, mêmes contrôles, moins de jetons : la session part d'un paquet de contexte complet (npm run -s contexte -- <phase>), d'un état courant court et d'une vérification en une commande (npm run -s verifier)",
    sources: ["25 nov. 2026, 20 h 36"], portee: "depot",
    versions: { toutes: { etat: "controle", gardes: [[PF, "paquet de contexte incomplet"]],
      note: "le paquet contient, pour chaque phase de 7 à 15, chaque exigence, pare-feu, indicateur et décision qui la concernent ; l'historique de la continuité est gardé tel quel dans docs/continuite/HISTORIQUE-V3.md" } } },
  { id: "PF-51", titre: "Couverture du catalogue BORD : chaque île, ria, golfe, rade ou estuaire du littoral couvert a ses spots, ou une trace datée de la recherche faite ; un poste nommé par deux éditeurs ne reste jamais en note",
    sources: ["11 déc. 2026, 10 h 28"], portee: "produit",
    versions: { v2: { etat: "sansObjet", raison: fige },
      v3: { etat: "controle", gardes: [["tests/couverture-v3.mjs", "zone obligatoire retirée"], ["tests/couverture-v3.mjs", "poste à deux éditeurs laissé en note"], ["tests/couverture-v3.mjs", "à la clôture"]],
        note: "registre data/spots/couverture-v3.json ; « a_rechercher » refusé par node tests/couverture-v3.mjs --cloture ; règle des deux éditeurs inchangée (PF-18)" } } },
  { id: "PF-52", titre: "Qualité de chaque phase : construction, contrôle par une session séparée, correction ; critères de fin tirés du cahier des charges, chacun avec un test qui existe et passe ; écart seulement sur décision datée de Félix ; écrans comparés au prototype ; aucun reste à faire ouvert ; chaque décision de Félix testée partout où elle s'applique",
    sources: ["CLAUDE.md « Qualité de chaque phase »", "11 déc. 2026, 11 h 21", "11 déc. 2026, 20 h 34", "11 déc. 2026, 20 h 40", "11 déc. 2026, 20 h 58", "16 déc. 2026, 12 h 02", "16 déc. 2026, 12 h 07", "16 déc. 2026, 23 h 46", "17 déc. 2026, 10 h 02", "17 déc. 2026, 10 h 10", "17 déc. 2026, 10 h 14", "17 déc. 2026, 10 h 30", "17 déc. 2026, 10 h 34", "17 déc. 2026, 11 h 06", "17 déc. 2026, 13 h 47", "17 déc. 2026, 13 h 50", "17 déc. 2026, 17 h 05", "17 déc. 2026, 17 h 29", "17 déc. 2026, 18 h 58", "17 déc. 2026, 21 h 05", "17 déc. 2026, 21 h 13", "17 déc. 2026, 21 h 14", "18 déc. 2026, 9 h 38", "18 déc. 2026, 23 h 01", "18 déc. 2026, 23 h 14", "21 déc. 2026, 17 h 55"], portee: "depot",
    versions: { toutes: { etat: "controle", gardes: [["tests/couverture-v3.mjs", "à la clôture"], ["tests/pare-feux.mjs", "clôture de la phase ${n} possible"], ["tests/pare-feux-sabotage.mjs", "écart reporté sans décision de Félix au journal"]],
      note: "complément de la phase 11 fait et validé avec elle (Félix, 31 déc. 2026, 12 h 11) : contrôle de clôture tiré du cahier des charges (scripts/ecarts.mjs --cloture : identifiants T- et AC- nommés par un contrôle réussi, tests cités existants et verts, écart refusé sans décision datée de Félix, rapport PHASE-NN-CONTROLE.md et captures exigés, décisions de Félix testées partout), lancé par tests/pare-feux.mjs pour chaque phase qui se dit terminée ou validée, et éprouvé par le sabotage ; s'applique aux phases 10 à 15" } } },
  { id: "PF-42", titre: "Chaque consigne a son pare-feu, et les pare-feux s'adaptent à chaque version de l'application (ce registre)",
    sources: ["25 nov. 2026, 6 h 32"], portee: "depot",
    versions: { toutes: { etat: "controle", gardes: [[PF, "situé pour"], [PF, "une règle la fait respecter, ou SANS_REGLE dit pourquoi"], ["tests/pare-feux-sabotage.mjs", "violations arrêtées"]] } } },
];

// Planchers de qualité graphique (PF-43) : une optimisation de vitesse ne les franchit jamais. Chaque motif capture les
// valeurs du fichier ; chacune doit rester au moins égale au minimum (valeurs du 25 nov. 2026).
export const PLANCHERS_GRAPHIQUES = [
  { fichier: "scripts/photos.py", motif: /for size, q in \(\(1600, (\d+)\), \(720, (\d+)\)\)/g, minimum: [74, 70], quoi: "qualité WebP des photos (1 600 px et 720 px)" },
  { fichier: "scripts/photos.py", motif: /for size, q in \(\((\d+), \d+\), \((\d+), \d+\)\)/g, minimum: [1600, 720], quoi: "tailles des photos (grand côté)" },
  { fichier: "scripts/logos.py", motif: /"WEBP", quality=(\d+)/g, minimum: [88], quoi: "qualité WebP des logos V2" },
  { fichier: "scripts/logos-v3.py", motif: /quality=(\d+)/g, minimum: [92], quoi: "qualité WebP des logos V3" },
  { fichier: "src/prototype-v3/ui.jsx", motif: /photoSrc = \(id, size = (\d+)\)/g, minimum: [1600], quoi: "photo d'en-tête servie en 1 600 px (la plus grande taille ; PT9-16, 4 déc. 2026 : un srcset 720, 1 200, 1 600 est admis tant que la définition servie reste au moins deux fois la largeur affichée)" },
];
// Rééchantillonnage : jamais de filtre grossier dans les générateurs d'images.
export const FILTRES_INTERDITS = { fichiers: ["scripts/photos.py", "scripts/logos.py", "scripts/logos-v3.py", "scripts/logos-symbole-v6.py"], motif: /Image\.(NEAREST|BOX|BILINEAR|HAMMING)\b/ };

// Workflows GitHub inscrits (PF-47) : un workflow ajouté sans être inscrit ici fait échouer les tests (campagne
// GhostAction d'octobre et novembre 2026 : workflows « security-audit.yml » plantés avec des jetons volés).
export const WORKFLOWS_INSCRITS = {
  "tests.yml": "tests de chaque proposition et de main",
  "contrat-ign.yml": "contrat de la Géoplateforme IGN (réseau réel, chaque jour)",
  "contrat-open-meteo.yml": "contrat d'Open-Meteo (réseau réel, chaque jour)",
  "epreuve.yml": "épreuve du moteur V2 (lancée à la main)",
  "collecte-spots.yml": "collecte des données libres des spots (IGN, Géorisques), phase 5",
};
// Rapports de phase : sous-parties obligatoires à partir de cette phase (PF-48).
export const RAPPORTS_DEPUIS = 7;

// Sources sans règle propre, avec la raison.
export const SANS_REGLE = {
  "2 janv. 2027, 11 h 08": "phase 12 en dix-huit sessions (calendrier) : organisation, rien à faire respecter dans l'application",
  "2 janv. 2027, 11 h 00": "marques et sorties BATEAU dans la V3 (P12-Q8) : construites en session 10 (src/app/v3/bateau-saisie.jsx, src/bateau/v3/ecriture.js), tenues par tests/bateau-v3.mjs (ECR-1 à ECR-8) et tests/bateau-ecran-v3.mjs (« B4, B5 »)",
  "2 janv. 2027, 11 h 01": "lieu noir seulement si déjà pris ou ajouté (P12-Q4 n° 20) : construit en session 10 (src/bateau/v3/especes.js, « Espèces à ajouter » de src/app/v3/bateau.jsx), tenu par tests/bateau-ecran-v3.mjs (« P12-Q4 n° 20 »)",
  "2 janv. 2027, 11 h 02": "vieille sans conseil de remise à l'eau (P12-Q4 n° 21) : état actuel, tenu par tests/bateau-v3.mjs (réglementation de la vieille)",
  "2 janv. 2027, 11 h 03": "polices de l'appareil gardées (P12-Q3) : état actuel, tenu par tests/bord-v3.mjs (appareil sans Roboto) et tests/perf-v3.mjs",
  "2 janv. 2027, 11 h 04": "bornes de notation BATEAU gardées pour l'essai (P12-Q6) : état actuel, tenu par tests/bateau-v3.mjs",
  "2 janv. 2027, 11 h 05": "rappel du BMS gardé (P12-Q5 n° 24) : état actuel, tenu par tests/bateau-v3.mjs (SEC_BMS, force 7 vaut BMS)",
  "2 janv. 2027, 11 h 06": "Carte BORD laissée telle quelle avant un coup de vent (P11-Q1) : état actuel, tenu par tests/bord-v3.mjs",
  "2 janv. 2027, 11 h 07": "relais de la vigilance reporté après la phase 12 (P11-Q3) : vigilance non lue jamais au vert, tenu par tests/services-v3.mjs",
  "2 janv. 2027, 10 h 24": "questions à Félix une à la fois, avec des choix à cliquer (outil de questions), sinon choix nommés en mots : organisation des échanges, rien à faire respecter dans l'application",
  "2 janv. 2027, 15 h 17": "poids des critères des trois espèces, parts égales (P12-Q7) : à construire en phase 12 avec la décision de 15 h 14 ; les poids seront contrôlés par tests/bateau-v3.mjs",
  "2 janv. 2027, 15 h 14": "calamar, dorade grise et dorade royale notés par les critères sourcés (P12-Q7) : à construire en phase 12 (docs/phases/PHASE-12-PERIMETRE.md, P12-Q7), avec ses tests dans tests/bateau-v3.mjs et tests/bateau-ecran-v3.mjs",
  "2 janv. 2027, 15 h 06": "liste sourcée des raz par les zones de l'arrêté n° 2011/92 du préfet maritime (session 10) : à construire en phase 12 (docs/phases/PHASE-12-PERIMETRE.md, P12-Q5), avec ses tests dans tests/bateau-v3.mjs et tests/bateau-ecran-v3.mjs ; le marquage des marques est déjà tenu (RAZ-1 à RAZ-7, « Raz »)",
  "2 janv. 2027, 10 h 50": "zones de raz par une liste sourcée et les marques de l'utilisateur (P12-Q5, question 23) : à construire en phase 12 (docs/phases/PHASE-12-PERIMETRE.md, P12-Q5) ; la règle SEC_RAZ elle-même est tenue par tests/bateau-v3.mjs (B1 à B16, raz doublé)",
  "2 janv. 2027, 10 h 51": "saison du saint-pierre gardée inconnue (P12-Q4, question 22) : état actuel, tenu par tests/bateau-v3.mjs (présence inconnue : fourchette entière, Confiance de 30 au plus) et tests/knowledge.mjs (sp-saison-cote, INCONNU)",
  "2 janv. 2027, 10 h 52": "lecture d'archimer.ifremer.fr et de borea.mnhn.fr autorisée (P12-Q7) : recherche à refaire (docs/halieutique/RECHERCHE-P12-Q7.md) ; aucune note tant que Félix n'a pas décidé, tenu par tests/bateau-v3.mjs (P12-E02)",
  "V3-003": "acceptation ponctuelle de la réserve P1-14 de la phase 1 : rien à faire respecter ensuite",
  "26 déc. 2026, 1 h 25": "jeton de la phase 11 : tenu par la règle de démarrage des phases (CLAUDE.md, entrée de session) ; la session planifiée le cite",
  "1er janv. 2027, 16 h 08": "questions de la file posées sans attendre la réponse aux précédentes (une par message) : organisation des échanges, rien à faire respecter dans l'application ; appliquée par la continuité (« Questions à Félix »)",
  "1er janv. 2027, 17 h 29": "calamar, dorade grise et dorade royale sans note (P12-Q7) : tenu par tests/bateau-v3.mjs (P12-E02 : jamais notées tant que leurs critères ne sont pas décidés) ; la recherche Ifremer et sources crédibles est un point du périmètre (docs/phases/PHASE-12-PERIMETRE.md), critères proposés à Félix avant toute note",
  "1er janv. 2027, 15 h 50": "danger du n° 1 regroupé sur les très petits écrans au-delà de quatre créneaux « non recommandé » (P12-Q9) : construit en session 6 de la phase 12 (src/app/v3/home.jsx, DangerVenir) ; tenu par tests/bord-v3.mjs (P12-B11, P12-Q9 : ligne regroupée, entière, finie 12 px au-dessus de la barre d'onglets ; carte du n° 1 ; 390 px inchangé) ; appareil sans Roboto : police de repli large, dans les deux thèmes)",
  "31 déc. 2026, 19 h 44": "précision d'une espèce demandée (dorade grise) : tenue par tests/knowledge.mjs (connaissance « dorade-grise », Spondyliosoma cantharus) et tests/bateau-v3.mjs (P12-Q2 : la dorade de Félix est la dorade grise, dans la connaissance et la spécification)",
  "31 déc. 2026, 18 h 47": "seuils BATEAU restants validés (P12-Q1) : tenus par tests/bateau-v3.mjs (T-BAT-01, T-BAT-02, T-BAT-05, B1 à B16 de sécurité, bornes exactes, sabotage de chaque règle ; AC-P11-02 : verdict publié seulement après cette ligne)",
  "31 déc. 2026, 18 h 32": "phase 12 en seize sessions (P12-Q0) : organisation, rien à faire respecter dans l'application",
  "31 déc. 2026, 12 h 45": "jeton de la phase 12 et calendrier de douze sessions : tenus par la règle de démarrage des phases (CLAUDE.md, entrée de session) ; organisation, rien à faire respecter dans l'application",
  "31 déc. 2026, 12 h 11": "validation de la phase 11 par Félix : état de la phase, contrôlé par le contrôle de clôture (scripts/ecarts.mjs --cloture, tests/pare-feux.mjs) ; la publication (proposition n° 39) reste une décision à part",
  "28 déc. 2026, 21 h 47": "objectif de 4 s pour la Carte et la Météo ouvertes avec la position prise : tenu par tests/perf-v3.mjs (LCP_MAX), 2,5 s sans position",
  "28 déc. 2026, 21 h 28": "objectifs de vitesse gardés avec la position prise à l'ouverture : tenus par tests/perf-v3.mjs (T-PERF-01 à T-PERF-05, seuils inchangés)",
  "28 déc. 2026, 18 h 34": "calendrier de la phase 11 (quatre sessions dans la nuit du 28 au 29 déc.) : organisation, rien à faire respecter dans l'application",
  "26 déc. 2026, 12 h 19": "nombre de sessions de la phase 11 : organisation, rien à faire respecter dans l'application",
  "30 déc. 2026, 9 h 25": "calcul des notes chargé à part, après la photo d'en-tête sur Home, lu d'avance avec chaque autre écran (« Maintenant, puis clôture ») : tenu par tests/perf-v3.mjs (premier écran sans le calcul ; calcul demandé après la photo, position prise à l'ouverture ; vitesse de chaque écran)",
  "29 déc. 2026, 15 h 10": "journée gardée, grisée, « Mise à jour… », quand seule l'heure a avancé de 5 min au plus : tenue par tests/journee-v3.mjs (gardée, puis retirée dès qu'une prévision, une série ou une vigilance change) et tests/bord-v3.mjs (Home et Carte, deux thèmes)",
  "29 déc. 2026, 11 h 03": "position redemandée à chaque ouverture après une permission donnée une fois (CT-114) : tenue par tests/position-v3.mjs (cas « une fois » et « refusée à l'ouverture », deux thèmes, téléphone et ordinateur)",
  "29 déc. 2026, 3 h 18": "demande reportée en phase 12 avec le mode BATEAU (position automatique au mode BATEAU) : rien à faire respecter avant sa construction, où elle aura ses tests",
  "29 déc. 2026, 2 h 00": "version publiée de la position à l'ouverture gardée dans la phase 11 : tenue par tests/position-v3.mjs (cinq cas, deux thèmes, téléphone et ordinateur) et data/specifications-v3/decisions-testees.json",
  "26 déc. 2026, 12 h 00": "position automatique à l'ouverture (P11-POS), version publiée gardée le 29 déc. 2026 : tenue par tests/position-v3.mjs (cinq cas, deux thèmes, téléphone et ordinateur)",
  "26 déc. 2026, 1 h 26": "demande reportée en phase 12 avec le mode BATEAU (espèces du mode BATEAU ; Félix, 11 déc. 2026, 20 h 34) : rien à faire respecter avant sa construction, où elle aura ses tests",
  "26 déc. 2026, 11 h 26": "accord de publication (fusion de la proposition n° 36) : un acte, rien à faire respecter",
  "26 déc. 2026, 12 h 08": "écarts vus sur le téléphone de Félix corrigés : tenus par les tests (tests/bord-v3.mjs, mise à jour appliquée après un toucher, écran de lancement pendant un téléchargement lent, avertissement de vent ; tests/services-v3.mjs ; tests/presentation-v3.mjs) et par data/specifications-v3/decisions-testees.json",
  "27 déc. 2026, 2 h 32": "fluidité de la couche de vent : tenue par le test d'écran (tests/bord-v3.mjs, « Fluidité Météo », deux thèmes) et par data/specifications-v3/decisions-testees.json",
  "27 déc. 2026, 1 h 09": "mode de la position et lecture en deux temps : tenus par les tests d'écran (tests/bord-v3.mjs, « Mode de la position », deux thèmes) et unitaires (tests/services-v3.mjs, POS-01), et par data/specifications-v3/decisions-testees.json",
  "26 déc. 2026, 20 h 38": "accord de publication (fusion de la proposition n° 37) : un acte, rien à faire respecter",
  "26 déc. 2026, 2 h 38": "accord de publication (fusion de la proposition n° 35) : un acte, rien à faire respecter",
  "26 déc. 2026, 3 h 23": "écarts de la version publiée corrigés : tenus par les tests d'écran (tests/bord-v3.mjs, « 1 ter », C-05, AC-P14-01, AC-P14-02, deux thèmes ; tests/recette-v3.mjs) et par data/specifications-v3/decisions-testees.json",
  "26 déc. 2026, 0 h 40": "validation de la phase 10 par Félix : état de la phase, contrôlé par le contrôle de clôture (scripts/ecarts.mjs --cloture, tests/pare-feux.mjs) ; l'audit final est une attente pour la suite, sans règle à faire respecter ici",
  "25 déc. 2026, 19 h 05": "remarque de Félix sur la V3 en ligne : défauts corrigés, tenus par les tests d'écran (tests/bord-v3.mjs, « C-21, prototype validé, 360 px, texte du téléphone de Félix » ; OFF-01, manifeste propre à la V3) et par data/specifications-v3/decisions-testees.json",
  "25 déc. 2026, 11 h 10": "deux réponses de Félix : reprendre la session tout de suite (organisation, rien à faire respecter ensuite) ; « À vérifier » partout, tenu par les tests d'écran (tests/bord-v3.mjs, T-AFF-07 et T-AFF-11 : aucun « Non vérifié » à l'écran) et par data/specifications-v3/decisions-testees.json",
};
