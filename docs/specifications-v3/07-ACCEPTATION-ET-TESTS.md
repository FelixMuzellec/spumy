# 07 — Critères d'acceptation et tests

Phase 9 V3, 1er déc. 2026. Statut : **PROPOSÉ, soumis à la validation de Félix**. Les critères d'acceptation des parcours (AC-P1-01 à AC-P14-02) et transverses (AC-UX-01 à AC-UX-09) sont au document 01. Ce document donne les **tests** qui les prouveront, à écrire **avant** le code de la phase 10 (référentiel § 9.3 : cas de test avant l'implémentation), et dit ce qui existe déjà.

Niveaux : U = unitaire ; C = contrat (fixtures, entrée → sortie) ; I = invariance (une entrée change, une sortie ne doit pas changer) ; S = sabotage (règle cassée exprès, un test doit échouer, PF-45) ; E = parcours e2e dans les navigateurs Chromium, WebKit et Firefox (PF-44) ; V = visuel (captures 320 à 1 280 px, deux thèmes) ; A = accessibilité (axe) ; H = humain (Félix, proches).

## 1. Tests qui existent déjà et restent

| Suite | Ce qu'elle prouve aujourd'hui | Lien |
| --- | --- | --- |
| `tests/etude-moteur-bord.mjs` | contrat provisoire : 17 tests de sécurité, 13 de classement, 4 de Confiance, 20 du modèle probabiliste, 24 scénarios | 02 |
| `tests/calibration.mjs` | épreuve de la phase 8, outil de calibration et jeux synthétiques (44 tests, 2 sabotages) | 02, 03 |
| `tests/design-v3.mjs` | bornes des paliers, arrondi, mots, contrastes, « Favorables » | 04 |
| `tests/prototype-v3.mjs --axe` | prototype 6.2 : Home, Carte, Météo, fiche, journal, règles gardées, axe dans les deux thèmes | 01, 05 |
| `tests/specifications-v3.mjs` (**nouveau, cette phase**) | complétude de la matrice de traçabilité (08), existence des références (prototype, tests), étude de la note ajustée à jour et ses propriétés | 08, 03 |
| `tests/upgrade.mjs` | migration sans perte des états V2 | 06 |
| `tests/contrat-ign.mjs`, contrat Open-Meteo quotidien | services réels | 06 |

## 2. Tests à écrire à la phase 10 (moteur BORD V3)

| Id | Niveau | Test | Prouve |
| --- | --- | --- | --- |
| T-MOT-01 | I | changer toutes les Confiances ne change ni l'éligibilité ni l'ordre | REC-03, V-05 |
| T-MOT-02 | U | aucune note publiée en nombre avec un critère ou l'eau inconnus | AP-04, REC-08 |
| T-MOT-03 | C | coefficient hors plage utile : pas de note, groupe `hors_plage`, raison écrite, seulement si la plage utile du poste est sourcée ; plage incertaine ou plage par défaut (fiche sans plage) : note gardée, Confiance baissée (AP-05, 2 déc. 2026) | AP-05 |
| T-MOT-04 | C | fenêtre servant au rang = meilleure fenêtre SAFE à note complète | AP-11 |
| T-MOT-05 | C | 3, 4, 5 cartes et « + N autres » selon l'égalité stricte ; départage par temps puis identifiant au-delà de 5 | REC-05 |
| T-MOT-06 | C | place réservée : jamais un spot « à vérifier », bloqué ou hors plage ; spots déplacés nommés | REC-06, D6-08 |
| T-MOT-07 | C | Top vide quand toutes les fiches ont une donnée de sécurité inconnue (AP-09 (a)) | AP-09 |
| T-MOT-08 | S | supprimer la règle « inconnu ≠ SAFE » fait échouer un test | SEC-02, PF-45 |
| T-MOT-09 | C | 24 scénarios de la phase 6 rejoués sur le moteur intégré | QA-02 |
| T-MOT-10 | I | la boîte à leurres et les champs V2 de Pertinence ne changent rien | REC-02, REC-10 |
| T-MOT-11 | C | saison : la table V2 s'applique partout ; la table nord n'est jamais appliquée (AP-03 : « ne rien changer », 2 déc. 2026 ; le test de zone de validité est sans objet) | AP-03, PF-09 |
| T-MOT-12 | U | Confiance = minimum des six dimensions, dimension limitante nommée | AP-08 |
| T-MOT-13 | C | désaccord des modèles : la sécurité lit le plus fort, à la pire heure | AP-10 |
| T-MOT-14 | U | vent BORD : rafales connues converties en Beaufort ; « à vérifier » à force 5, « non recommandé » dès force 6 ; rafales inconnues : force du vent moyen + 1 ; bornes de chaque force testées de part et d'autre, d'après l'échelle de Beaufort en nœuds du document 04 | AP-10 (2 déc. 2026, 9 h 33, 10 h 23, 10 h 53) |
| T-MOT-15 | U | lumière : 15 points au plus ; total des critères = 100 ; la nuit de décembre à février prend le bonus D3, borné et jamais au-dessus de 15 ; la lune, les nuages et la turbidité ne changent que la Confiance | AP-06 bis, D3 (3 déc. 2026) |
| T-MOT-16 | U | vent rapporté à la côte : avec `Spot.azimutCoteDeg`, la composante perpendiculaire change le critère « vent et mer » ; sans azimut, note identique à la règle actuelle ; azimut sans source refusé par le schéma | D4 (3 déc. 2026) |
| T-BAT-01 | U | vent BATEAU : « à vérifier » à force 4, « non recommandé » dès force 5, sur les rafales (sinon vent moyen + 1) ; jamais au-delà de la catégorie | SEC_VENT (2 déc. 2026) |
| T-BAT-02 | U | houle BATEAU : seuils B, C, D, facteur 1,25 sur Hm0 à la côte, cambrure (0,035 et 0,05), « T < 5 s et Hs ≥ 0,8 m », Hs doublée en raz par vent contre le courant ; Hs ou période inconnues : jamais au vert | SEC_HOULE (3 déc. 2026, 17 h 43) |
| T-BAT-03 | C | zone au-delà du temps de route maximal : gardée, rangée dans « Plus loin » avec son temps, jamais classée avec les autres ; aucun troisième score | filtre Route (3 déc. 2026, 17 h 46), V3-006 |

## 3. Tests de l'ajustement par les sorties (phase 13 ; écrits à la phase 10)

| Id | Niveau | Test | Prouve |
| --- | --- | --- | --- |
| T-AJ-01 | U | 4 sorties, ou 5 dont 1 avec prise : aucun ajustement | seuil validé |
| T-AJ-02 | U | multiplicateur borné de 0,8 à 1,25 (AE-03 (B), validé le 2 déc. 2026) ; note dans [0 ; 100] | AE-03 |
| T-AJ-03 | I | l'ajustement ne change ni l'état de sécurité, ni le groupe « à vérifier », ni la Confiance, ni le niveau de publication | 03 § 4.5 |
| T-AJ-04 | I | importer les sorties d'un autre pêcheur ne change aucune note ajustée | décision du 27 nov., 6 h 05 |
| T-AJ-05 | U | remise à zéro : note ajustée = note du modèle ; versions conservées | décision du 27 nov., 5 h 55 |
| T-AJ-06 | U | résultat inconnu, prise isolée, dérangement, note figée absente : sans effet sur θ_x | 03 § 3.1 |
| T-AJ-07 | U | une bredouille sans bilan confirmé arrête le calcul (jamais comptée active par défaut) | phase 6, garde |
| T-AJ-08 | U | correction d'une saisie : jamais comptée deux fois | 03 § 3.1 |
| T-AJ-09 | U | un seul spot pêché : pas d'ajustement (θ = 1) | 03 § 4.2 |
| T-AJ-10 | U | le posterior de l'application égale `thetaPosterieur` de la phase 6 sur les mêmes sorties | 03 § 4.2 |
| T-AJ-11 | S | inverser ψ et π_zero fait échouer un test | phase 6 |
| T-AJ-12 | U | changement daté du poste : ajustement remis à zéro, historique gardé | 03 § 4.2 |
| T-AJ-13 | U | l'instantané de la note d'une sortie n'est jamais recalculé | JRN-06 |

## 4. Affichage et libellés

| Id | Niveau | Test | Prouve |
| --- | --- | --- | --- |
| T-AFF-01 | C | pour une même entrée, carte, pastille, liste, comparaison, fiche, bande de 24 h et courbe de marée donnent le même texte et la même couleur | 04 § 1 |
| T-AFF-02 | U | les 7 niveaux de publication × chaque composant : rendu du tableau 04 § 2.1 | 04 § 2.1 |
| T-AFF-03 | U | bornes 0, 19, 20, 39, 40, 59, 60, 74, 75, 89, 90, 100 ; 19,5 → 20 | § 6.7.5 |
| T-AFF-04 | E | termes interdits absents de tous les écrans (AC-UX-05) | UX-03, REC-12 |
| T-AFF-05 | U | formats et unités du document 04 § 7 (nœuds, `HH:MM–HH:MM`, virgule décimale, « estimation ») | 04 § 7 |
| T-AFF-06 | C | un seul chiffre par spot, sans libellé sur la carte, la pastille et la liste ; la part de tes sorties et le chiffre théorique dans le détail de la fiche seulement | AE-04 |
| T-AFF-07 | E | Top vide : phrase, zone « À vérifier » ouverte, bande de 24 h neutre | AC-P1-06 |
| T-AFF-08 | U | raisons « à vérifier » : libellés uniques du document 04 § 5 | REC-07 |
| T-AFF-09 | E | carte, tous les spots, à plusieurs dates (au moins trois, dont un jour de recouvrement connu) et à chaque niveau de zoom de 9 à 15 : pour chaque spot, un point où `document.elementFromPoint` renvoie sa zone de toucher ou sa pastille de groupe ; au plus un toucher de plus (dépliage) pour l'atteindre ; zones de 48 px sans chevauchement ; le toucher ouvre la carte de ce spot et d'aucun autre | AC-UX-10, D-11 |

## 5. Leurres conseillés

| Id | Niveau | Test | Prouve |
| --- | --- | --- | --- |
| T-LEU-01 | I | changer la boîte (vide, celle de Félix, une autre) ne change pas le conseil générique | § 7.4.1, REC-10 |
| T-LEU-02 | U | chaque champ du conseil a une raison, une source et un niveau ; un champ indéterminable est absent avec sa raison | 04 § 9 |
| T-LEU-03 | E | sans Matériel : aucune place vide, aucun appel à saisir sa boîte | § 7.4.1 |
| T-LEU-04 | U | aucune règle générique fondée seulement sur une source de niveau 5 | 04 § 9 |

## 6. Services, position, routage, journal, hors ligne

| Id | Niveau | Test | Prouve |
| --- | --- | --- | --- |
| T-POS-01 | E | les 9 états de position, avec quoi, pourquoi, que faire | POS-07 |
| T-POS-02 | U | aucune requête vers un service de localisation par IP (liste des hôtes appelés) | V3-010, PRV-03 |
| T-POS-03 | U | clé de cache = position arrondie à 100 m ; position précise jamais stockée | PRV-01 |
| T-RTE-01 | C | marge de 3 km tranchée par l'itinéraire ; 60 gardé, 61 exclu | RTE-01 |
| T-RTE-02 | C | service en panne : « ~N min, estimation », jamais « vérifié » | RTE-02 |
| T-RTE-03 | U | aucun appel IGN en BATEAU | RTE-03 |
| T-SRV-01 | C | chaque erreur de service donne l'état d'écran du tableau 06 § 3, jamais un écran bloqué | 06 § 3 |
| T-SRV-02 | U | vigilance inconnue : jamais « aucune vigilance » | SEC-03 |
| T-JRN-01 | U | Stop sans bilan : `resultat_inconnu` | JRN-01 |
| T-JRN-02 | E | bredouille notée en 3 gestes | AC-P7-02 |
| T-JRN-03 | U | effort = chrono moins les pauses ; sortie saisie après coup : durée déclarée (D1 refusé, 3 déc. 2026) | AC-P7-03 |
| T-JRN-04 | U | toute sortie complète compte pour l'apprentissage, suivie en direct ou non ; `suivieEnDirect` ne filtre jamais, il ne sert qu'à l'indicateur de biais | D1 refusé (3 déc. 2026, 17 h 53) |
| T-JRN-05 | U | l'apprentissage lit `conditions.prevues`, jamais réécrites ; une sortie saisie après coup lit la prévision archivée de son créneau ; sans prévision, elle compte à part | prévisions archivées (3 déc. 2026, 18 h 25) |
| T-OFF-01 | E | hors ligne : bandeau, âges, marée et lumière calculées | OFF-02, OFF-03 |
| T-SYNC-01 | U | conflit : les deux versions gardées, aucune perte | OFF-05 |
| T-SYNC-02 | U | deux noms de pêcheur dans un dépôt : avertissement avant écriture | AC-P9-03 |
| T-EXP-01 | U | export partagé sans coordonnées des spots personnels (option cochée) | PF-16 |
| T-MIG-01 | U | migration V2 → V3 sans perte, clés V2 intactes | OFF-04, JRN-03, BAT-02 |
| T-NAV-01 | E | barre : 4 onglets visibles, glisser fait apparaître les autres, onglet actif toujours visible, ordre réglé dans Profil gardé | UX-05, UX-08 |
| T-NAV-02 | E | bascule BORD / BATEAU : position, date et cadrage gardés ; aucune donnée ni règle d'un mode dans l'autre | BAT-08 |
| T-MET-01 | E | couche Mer (hauteur, période, direction) en BATEAU seulement, aux mêmes points que le vent | MET-02 |
| T-FIC-01 | C | fiche : approche de chaque phase de marée et fenêtres de la fiche affichées, ou « non documentée » | SPOT-02, SPOT-03 |
| T-PRO-01 | E | Profil : pêcheur, ordre des onglets, photo de fond, thème, mode terrain gardés après rechargement | PRO-01, PRO-03 |

## 7. Humain et recette

| Id | Niveau | Critère | Quand |
| --- | --- | --- | --- |
| T-H-01 | H | test d'utilisabilité T1 à T8 (AC-UX-01) | avant le jalon 4 |
| T-H-02 | H | essai au bord de l'eau, plein soleil, main mouillée (CR-05) | recette |
| T-H-03 | H | iPhone et Android réels (CR-06) | recette |
| T-H-04 | H | une dizaine de trajets réels notés par Félix (étalonnage du routage) | avant la mise en ligne BORD |

## 8. Ce qui ne peut pas être testé avant le journal

K-01 à K-03 (calibration), V-07 et V-08 : sur le journal confirmé, à partir de 40 sorties (document 03 § 5). Aucun test ne les simule comme une preuve.
