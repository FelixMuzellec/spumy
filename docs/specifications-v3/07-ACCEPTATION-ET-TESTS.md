# 07 — Critères d'acceptation et tests

Phase 9 V3, 1er déc. 2026. Statut : **PROPOSÉ, soumis à la validation de Félix**. Les critères d'acceptation des parcours (AC-P1-01 à AC-P14-02) et transverses (AC-UX-01 à AC-UX-10) sont au document 01. Ce document donne les **tests** qui les prouveront, à écrire **avant** le code de la phase 10 (référentiel § 9.3 : cas de test avant l'implémentation), et dit ce qui existe déjà.

Niveaux : U = unitaire ; C = contrat (fixtures, entrée → sortie) ; I = invariance (une entrée change, une sortie ne doit pas changer) ; S = sabotage (règle cassée exprès, un test doit échouer, PF-45) ; E = parcours e2e dans les navigateurs Chromium, WebKit et Firefox (PF-44) ; V = visuel (captures 320 à 1 280 px, deux thèmes) ; A = accessibilité (axe et contrôles programmés T-ACC, § 4 bis) ; P = performance (mesure de laboratoire, § 4 ter) ; H = humain (Félix, proches).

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
| T-MOT-03 | C | coefficient hors plage utile : pas de note, groupe `hors_plage`, raison écrite, seulement si la plage utile du poste est sourcée ; plage INFÉRÉE : note gardée, « preuves du poste » à 50 au plus ; plage INCONNUE : critère coefficient inconnu (fourchette), **aucune plage par défaut** (PT9-11, 4 déc. 2026) | AP-05, PT9-11 |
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
| T-MOT-15 | U | lumière : 15 points au plus (aube et crépuscule 15, nuit 9, jour 3) ; fenêtre 30 (« bonne » 18), coefficient 25, vent et mer 30 : total des critères = 100 (PT9-08) ; la nuit de décembre à février prend le bonus D3 (12), jamais au-dessus de 15 ; de jour, valeur unique : ciel couvert et mer formée n'y changent rien (PT9-10) ; la lune, les nuages et la turbidité ne changent que la Confiance | AP-06 bis, D3 (3 déc. 2026), PT9-08, PT9-10 |
| T-MOT-16 | U | vent rapporté à la côte : avec `Spot.azimutCoteDeg`, la composante perpendiculaire change le critère « vent et mer » ; sans azimut, note identique à la règle actuelle ; azimut sans source refusé par le schéma | D4 (3 déc. 2026) |
| T-BAT-01 | U | vent BATEAU : « à vérifier » à force 4, « non recommandé » dès force 5, sur les rafales (sinon vent moyen + 1) ; jamais au-delà de la catégorie | SEC_VENT (2 déc. 2026) |
| T-BAT-02 | U | houle BATEAU : seuils B, C, D, facteur 1,25 sur Hm0 à la côte, cambrure (0,035 et 0,05), « T < 5 s et Hs ≥ 0,8 m », Hs doublée en raz par vent contre le courant ; Hs ou période inconnues : jamais au vert | SEC_HOULE (3 déc. 2026, 17 h 43) |
| T-BAT-03 | C | zone au-delà du temps de route maximal : gardée, rangée dans « Plus loin » avec son temps, jamais classée avec les autres ; aucun troisième score | filtre Route (3 déc. 2026, 17 h 46), V3-006 |
| T-BAT-04 | C | scénarios B1 à B16 de `SPEC-MOTEUR-BATEAU.md` rejoués un à un, chacun avec son verdict attendu (règles SEC_ARMEMENT, SEC_CATEGORIE, BMS, SEC_VISIBILITE, SEC_NUIT, SEC_RAZ, SEC_SEUL comprises) | BAT-04, K-07 (optimisation du 4 déc. 2026 : ces règles n'avaient aucun test) |
| T-BAT-05 | U | SEC_ORAGE : orage prévu sur le créneau → au moins « à vérifier » ; donnée d'orage inconnue → jamais au vert | SEC_ORAGE |
| T-BAT-06 | U | SEC_DONNEES : prévision de plus de 12 h (`ageMin` > 720) ou qui ne couvre pas le créneau → « à vérifier » ; 12 h tout juste : pas d'alerte de cette règle (même borne qu'au BORD, PT9-01, T-MOT-17) | SEC_DONNEES, PT9-01 |
| T-SEC-01 | C | signe « ! » : présent avec son mot quand « Non recommandé » ou « À vérifier » vient du vent, de la houle ou de la marée ; absent quand seule une donnée manque ; jamais seul ni couleur seule | AP-09 (2 déc. 2026) |
| T-SEC-02 | C | vigilance Météo-France, une fois le relais en place et si D6-20 (a) est retenue : orange ou rouge → DANGER, jaune → CAUTION ; avant le relais, rappel toujours affiché, jamais « aucune vigilance » | SEC-03, D6-20 |
| T-SEC-03 | S | sabotage de chaque règle de sécurité (BORD et SEC_* du BATEAU) : la règle retirée fait échouer au moins un test | PF-45, K-06 |

## 2 bis. Tests des points tranchés le 4 et le 5 déc. 2026 (PT9-01 à PT9-21, à écrire avant le code)

Report de la phase 10 (`docs/phases/DECISIONS-2026-12-04-POINTS-PHASE-9.md`). Le contrôle des documents (`tests/specifications-v3.mjs`) vérifie que chaque point est reporté là où il doit l'être, avec ces tests.

| Id | Niveau | Test | Prouve |
| --- | --- | --- | --- |
| T-MOT-17 | U | âge de la prévision au BORD : `ageMin` 720 → pas d'alerte de cette règle ; 721, âge inconnu ou créneau non couvert → INSUFFICIENT_DATA (« à vérifier », raison écrite) ; jamais compensé par la Favorabilité ; sabotage : la règle retirée fait échouer un test | PT9-01, SEC-02 |
| T-MOT-18 | U | présence : novembre 0,85 (roche et plage) ; eau 8,9 °C → 0,3, 9,0 °C → 0,5, 9,5 °C → 0,75 ; 19,1 °C et 23 °C → 1 ; jamais nulle ; les autres mois et paliers égaux aux tables V2 | PT9-05, PT9-06, PT9-07 |
| T-MOT-19 | U | Confiance : chaque déclencheur de la table de 02 (AP-08) plafonne sa dimension à sa valeur ; deux déclencheurs sur une dimension → la plus basse ; la dimension limitante et la deuxième sont rendues ; invariance : aucun déclencheur ne change le rang | PT9-09, PT9-07, PT9-11 |
| T-MOT-20 | C | épreuve V-10 : les trois répartitions (30/25, 35/20, 25/30) rejouées sur les journées archivées, résultat écrit (même premier spot, rang) ; cas d'épreuve : juillet, 13 h, plein soleil, poste roche → lumière 3 sur 15 et note plus basse qu'à l'aube du même jour, toutes choses égales | PT9-08 |
| T-MOT-21 | U | concordance : le niveau de preuve des entrées `maree-flot`, `lumiere-basse`, `courant-coefficient` et `filtre-vent` de `data/knowledge/bar-bord.json` est celui de `FACTEURS-ET-POIDS.md` ; `filtre-vent` porte les seuils V3 (force 5 et 6, rafales) ; `courant-coefficient` cite l'atlas du SHOM | PT9-13 |
| T-BAT-09 | U | BATEAU, même hauteur et même vent partout : SEC_MER et SEC_CATEGORIE lisent la Hs de SEC_HOULE (1,25 × Hm0 à la côte) ; la catégorie se compare aux rafales (sinon vent moyen + 1) ; période de pic, sinon période moyenne ; cambrure calculée à la profondeur connue de la zone | PT9-02 |
| T-BAT-10 | U | BATEAU, donnée inconnue : critère inconnu = plage entière (fourchette), jamais retiré du calcul ; aucune donnée manquante ne fait monter la note ; **avantage du multi-espèces** : la réponse d'une zone suit la meilleure espèce proposée (borne basse quand une donnée manque), et ajouter une espèce ne la fait jamais baisser, avec ou sans donnée manquante (remarque de Félix) | PT9-03 |
| T-BAT-11 | U | BATEAU, critères des espèces : aucun critère « proies » ni « saison » ; la saison n'agit que par la présence ; total de chaque espèce = 100 | PT9-03, PT9-10 |
| T-BAT-12 | U | BATEAU, Confiance : les six dimensions du BORD et leur minimum, dimension limitante nommée ; une prévision inconnue donne 0 à « données » (jamais 60) | PT9-03, AE-06 |
| T-ACC-07 | E | jauge en fourchette (C-10) : `aria-valuetext` annonce la fourchette entière (« de 60 à 75 ») ; `aria-valuenow` = borne basse | PT9-19 |
| T-ACC-08 | E | mode plein soleil (Profil, Affichage) : texte de 16 px au moins, contraste de 7:1 au moins sur toutes les routes ; texte du téléphone agrandi (200 %) sans perte ; chaque action atteinte au clavier ; le bilan de fin de sortie garde sa saisie actuelle | PT9-15 |
| T-AFF-11 | E | Home : sans position ou sans mode, les éléments de base sont demandés (position de l'appareil, dont la position réseau approximative du navigateur signalée, jamais par l'adresse IP ; saisie ; épingle ; BORD ou BATEAU), sans spot n° 1 ; position et mode connus : phrase, spot n° 1 et son libellé de sécurité visibles sans défiler à 320 × 568 et 390 × 844 ; hors ligne : signal visible en permanence avec l'heure des dernières données, et au-delà de 12 h la sécurité « à vérifier » (PT9-01) | PT9-14 |
| T-PERF-07 | V | images : `srcset` 720, 1 200 et 1 600, AVIF avec repli ; définition servie ≥ 2 fois la largeur affichée ; comparaison d'images à la référence 1 600 px sans perte perceptible (écart mesuré sous le seuil écrit dans le test) ; aucun budget tenu au prix de la qualité | PT9-16, PF-43, PT9-20 |
| T-KPI-01 | U | K-01 à K-03 : dès 40 sorties, verdict sur la borne basse de l'intervalle à 90 % ; barre de l'aire ROC à 0,7 seulement à partir de 50 prises et 50 bredouilles ; aire ROC calculée sur Favorabilité × durée | PT9-12 |
| T-SEC-04 | C | hébergement en fin de projet (après les essais de la carte et du hors-ligne) : en-têtes de sécurité servis (CSP avec `frame-ancestors 'none'`, HSTS, Permissions-Policy, Trusted Types) par le fichier d'en-têtes de l'hébergeur gratuit retenu ; service worker en liste blanche d'hôtes | PT9-04 |
| T-PRO-01 | U | les trois copies de la règle de passation (`CLAUDE.md`, `SPUMY_AUDIT_CONTINUITY.md`, référentiel § 3.6) concordent sur leurs éléments obligatoires ; la reprise passe par `npm run -s contexte` et l'état Git | PT9-21 |

Points sans test automatique : PT9-17 (nombre de personnes du test d'utilisation, AC-UX-01 ; aucun canal de remarques dans l'application, vérifié par T-H-01) ; PT9-18 (K-22 et K-23 mesurés en laboratoire sur un téléphone simulé, signalés comme approximation : T-PERF-03, T-PERF-04).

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
| T-AFF-09 | E | carte, tous les spots, à plusieurs dates (au moins trois, dont un jour de recouvrement connu) et à chaque niveau de zoom de 9 à 15 : pour chaque spot, un point où `document.elementFromPoint` renvoie sa zone de toucher ou sa pastille de groupe ; au plus trois touchers par son groupe, qui zoome (Félix, 17 déc. 2026, 10 h 02) ; zones de 48 px sans chevauchement ; le toucher ouvre la carte de ce spot et d'aucun autre | AC-UX-10, D-11 |

## 4 bis. Accessibilité au-delà d'axe

Ajouté par l'optimisation du 4 déc. 2026 : axe ne voit qu'une partie des critères WCAG 2.2 (clavier, ordre, focus, zoom, mouvement). Mêmes écrans que AC-UX-02 (320, 375, 390 px et bureau, deux thèmes, BORD et BATEAU).

| Id | Niveau | Test | Prouve |
| --- | --- | --- | --- |
| T-ACC-01 | A | axe sur toutes les routes, Journal compris, aux 4 largeurs et dans les 2 thèmes (le test du prototype ne tourne aujourd'hui qu'à 390 px, sans le Journal) | AC-UX-02, WCAG 2.2 AA |
| T-ACC-02 | E | tour de tabulation de chaque écran : ordre égal à l'ordre visuel, aucun piège, focus visible, aucun élément focalisé caché par la bande ou la barre fixes (`elementFromPoint` au centre) | WCAG 2.1.1, 2.1.2, 2.4.3, 2.4.7, 2.4.11 |
| T-ACC-03 | E | espacement du texte (feuille 1.4.12) et texte à 200 % : aucune perte de contenu ni de fonction | WCAG 1.4.4, 1.4.12 |
| T-ACC-04 | E | « réduire les animations » : image du vent fixe sur 500 ms ; page cachée (`document.hidden`) : animation en pause | AC-P5-04, WCAG 2.2.2, 2.3.3 |
| T-ACC-05 | E | nom accessible des pastilles et des jauges selon le cas : nombre, « non recommandé » (sans note ni palier), « à vérifier » (raison et borne basse), « sans note » (raison) ; aucun palier lu quand la note n'est pas affichée | WCAG 1.3.1, 4.1.2, 04 § 2.1 |
| T-ACC-06 | E | annonces `role=status` après un changement de position, de date ou de filtre ; texte anglais connu (slogan, noms de mode) balisé `lang="en"` | WCAG 4.1.3, 3.1.2 |

## 4 ter. Performance (phases 10 à 12)

Ajouté par l'optimisation du 4 déc. 2026 : les budgets de `ARCHITECTURE-V3.md` § 11.5 n'avaient aucun test (QA-01). Conditions de mesure de `scripts/mesure-perf.mjs` (processeur ralenti 4 fois, 1,6 Mbit/s, 150 ms, cache vide, médiane de 3), sur Home, Carte, Météo, Fiche et Journal, en BORD et en BATEAU. La qualité graphique reste protégée par PF-43 : un budget se tient par le format et la taille servie, jamais en dégradant l'image. Seuils : LCP, premier affichage et 500 Ko viennent du § 11.5 ; CLS ≤ 0,1 vient de K-23 (norme Core Web Vitals) ; le temps de blocage ≤ 200 ms et le budget de tuiles (≤ 16 tuiles, ≤ 400 Ko) sont **décidés** (PT9-20 : délégation de Félix, 4 déc. 2026, 19 h 00 : « je te suggère d'adopter une solution top tier ») ; aucun budget n'est tenu au prix d'une qualité visible moindre (PT9-16). K-22 et K-23 sont mesurés en laboratoire sur un téléphone simulé, et signalés comme une approximation ; aucun outil de suivi des visiteurs (PT9-18).

| Id | Niveau | Test | Prouve |
| --- | --- | --- | --- |
| T-PERF-01 | P | plus grand affichage (LCP) ≤ 2,5 s | QA-01, K-21 |
| T-PERF-02 | P | premier affichage ≤ 1,5 s | QA-01 |
| T-PERF-03 | P | décalage de mise en page (CLS de laboratoire) ≤ 0,1 ; images et carte avec dimensions réservées | QA-01, K-23 |
| T-PERF-04 | P | temps de blocage (TBT, indicateur de laboratoire de l'INP) ≤ 200 ms (seuil « bon » de Lighthouse ; PT9-20) | QA-01, K-22, PT9-18 |
| T-PERF-05 | P | transfert du premier écran ≤ 500 Ko compressés, polices comprises (CR-14) ; tuiles du fond de carte comptées à part, ≤ 16 tuiles et ≤ 800 Ko (PT9-20 ; relevé de 400 à 800 par Félix, 17 déc. 2026, 17 h 29) au premier affichage de l'onglet Carte, chargées après les pastilles | QA-01 |
| T-PERF-06 | P | photo d'en-tête : taille servie choisie par `srcset` selon l'écran (au moins 2 fois la largeur affichée), dimensions écrites, priorité haute pour l'image principale seule | QA-01, PF-43 |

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
| T-FIC-02 | C | fenêtres de marée lues dans `tide_approaches.<phase>.valeur[]` (06 § 2) : les 66 fiches qui en ont donnent au moins une fenêtre avec son statut ; les autres donnent « Fenêtre non déterminable » et sa raison, jamais une fenêtre devinée | SPOT-02, AP-04 |
| T-DON-01 | U | âge d'une prévision = maintenant − heure de récupération (`ageMin`, 06 § 2) ; âge inconnu → Confiance 0 ; journée et mois lus en heure de Paris (bascule à minuit à Paris, pas en UTC) ; vent comparé en m/s aux bornes de Beaufort, nœuds à l'affichage seulement | 06 § 2, 04 § 7 |
| T-PRO-01 | E | Profil : pêcheur, ordre des onglets, photo de fond, thème, mode terrain gardés après rechargement | PRO-01, PRO-03 |

## 6 bis. Tests ajoutés à la passe 4 (à écrire)

Ajoutés le 4 déc. 2026 (passe 4, restes de la relecture n° 2) : des exigences et des critères n'avaient aucun test, ou un test qui ne les prouvait pas (SPOT-06, BAT-01, DAT-02). Comme les autres, ces tests sont **à écrire** avant le code de la phase 10 ; aucun n'existe encore.

| Id | Niveau | Test | Prouve |
| --- | --- | --- | --- |
| T-SPOT-01 | E | ajout manuel d'un spot : privé par défaut, rattaché à aucun guide, classé depuis la position active comme les autres (temps de route, filtre de 60 min, rang) | SPOT-06 |
| T-BAT-07 | E | parcours BATEAU de la V2 repris sur l'application V3 : spot bateau personnel (coordonnées ou carte), conditions heure par heure sur 7 jours, sortie et prises enregistrées, note du modèle appris une fois ajusté. Base : la partie « 0 ter » de `tests/e2e.mjs`, qui l'éprouve aujourd'hui sur la V2 en ligne | BAT-01 |
| T-BAT-08 | E | bateau de la sortie : profil enregistré, ou saisie pour cette sortie (avec enregistrement possible) ; les deux chemins mènent au verdict ; sans l'un ni l'autre, aucun verdict | BAT-09, AC-P11-01 |
| T-DON-02 | U | adaptateurs : un simulateur au même contrat remplace un fournisseur sans changer une ligne des moteurs, et les mêmes valeurs donnent les mêmes notes ; chaque adaptateur donne le nom de son fournisseur pour l'attribution | DAT-02 |
| T-MAP-01 | E | fond de carte : attribution du fournisseur affiché, visible et lisible (Plan IGN, ou OpenStreetMap en secours) ; hors ligne, « carte indisponible hors ligne » ; aucune requête de tuile hors de la vue (liste des requêtes) | MAP-05, AC-P4-06 |
| T-MAP-02 | C | chaque effet du terrain renvoie à une règle sourcée, avec son niveau de preuve ; sans source, aucun effet ; aucune courbe de profondeur sans donnée réelle sourcée | MAP-09, AC-P4-04, AC-P4-05 |
| T-MAP-03 | C | bulle de spot : seulement la distance « km · min », les sorties et poissons du journal de l'appareil, le meilleur moment et la note | AC-P4-03 |
| T-RTE-04 | C | fiche sans point d'accès : temps calculé jusqu'à la position du poste, écrit « jusqu'au poste » sur la carte de Home, la bulle et la fiche ; fiche avec point d'accès : temps jusqu'à l'accès, sans cette mention | RTE-04, AC-P3-06 |
| T-FIC-03 | C | réglementation : chaque règle porte zone, espèce, taille, période, quota, source et date de vérification ; sans règle lue, « réglementation locale non lue » et l'état de sécurité qui en découle | SPOT-04, AC-P3-03 |
| T-FIC-04 | C | « Pourquoi ? » suit l'ordre des étapes du contrat (02 § 6) ; aucune part de la note attribuée à un critère que le moteur n'a pas calculée | AC-P3-05 |
| T-AFF-10 | E | toute photo affichée (Home, fiche) porte « Illustration », sauf si le lieu et la provenance sont vérifiés | SPOT-08, UX-09, AC-UX-08 |
| T-MET-02 | U | couche de vent : aucune zone nommée ; aucune couleur des paliers de Favorabilité ; avertissement écrit à partir de force 6 | MET-03, AC-P5-03 |
| T-MET-03 | C | « Comment la météo a pesé » : points de chaque critère sur leur maximum, leur somme, le facteur P et la formule ; `arrondi(P × somme)` égale la note théorique ; en fourchette, critères connus et inconnus listés, sans somme | MET-05, AC-P5-02 |
| T-VIS-01 | V | captures de la Carte à 320, 375, 390 et 1 280 px, dans les deux thèmes : carte, pastilles et boutons visibles, aucun défilement horizontal | MAP-07 |
| T-VIS-02 | V | capture au chargement de chaque écran : squelettes sans chiffre ni statut ; aucun « à vérifier » provisoire | UX-07, AC-UX-07 |
| T-EXP-02 | E | Mes données : export complet du journal (format 06 § 7) ; effacement avec confirmation dans la page, focus sur l'action prudente, aucune boîte du navigateur ; après effacement, plus rien de ce qui a été effacé sur l'appareil | PRV-04, AC-P12-03 |
| T-NAV-03 | E | anciennes adresses `<guide>.html#…` : chacune mène à l'écran V3 attendu, sans erreur ni perte de contexte (7 adresses, OPS-04) | OPS-04 |
| T-CMP-01 | C | comparaison : « +X min de route pour +Y points » seulement avec la même fenêtre, deux notes complètes et des données comparables ; sinon « avantage non établi » et la raison ; aucun verdict, aucun seuil de détour, aucun score composite | REC-01, REC-09, AC-P6-01, AC-P6-02 |
| T-JRN-06 | U | sortie sans nom de pêcheur : enregistrée, nom demandé une fois, sans bloquer | AC-P7-05 |
| T-OFF-02 | E | sortie notée hors ligne : enregistrée sur l'appareil, marquée « à sauvegarder », sauvegardée au retour du réseau | OFF-02, AC-P13-03 |

## 7. Humain et recette

| Id | Niveau | Critère | Quand |
| --- | --- | --- | --- |
| T-H-01 | H | test d'utilisabilité T1 à T8 (AC-UX-01) | avant le jalon 4 |
| T-H-02 | H | essai au bord de l'eau, plein soleil, main mouillée (CR-05) | recette |
| T-H-03 | H | iPhone et Android réels (CR-06) | recette |
| T-H-04 | H | une dizaine de trajets réels notés par Félix (étalonnage du routage) | avant la mise en ligne BORD |

## 8. Ce qui ne peut pas être testé avant le journal

K-01 à K-03 (calibration), V-07 et V-08 : sur le journal confirmé, à partir de 40 sorties (document 03 § 5). Pour K-02, la pente est publiée avec son intervalle dès 40 sorties, sans verdict ; la barre n'est jugée qu'à partir de 400 sorties (AP-13). Pour K-01 à K-03 (PT9-12) : verdict sur la borne basse de l'intervalle à 90 % dès 40 sorties ; barre de l'aire ROC à 0,7 à partir de 50 prises et 50 bredouilles ; aire ROC sur Favorabilité × durée (T-KPI-01 éprouve la règle de calcul sur des jeux synthétiques, jamais comme une preuve). Aucun test ne les simule comme une preuve.
