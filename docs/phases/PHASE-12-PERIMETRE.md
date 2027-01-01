# Phase 12 — périmètre écrit (intégration UX/UI et développement complet V3)

Ouvert le 31 déc. 2026 à 14 h 31 (session planifiée n° 1 sur 12). Jeton : « Approved to proceed to phase 12 » (Félix, 31 déc. 2026, 12 h 45, `docs/DECISIONS_LOG.md`). Phase 11 validée par Félix le 31 déc. 2026 à 12 h 11 ; sa publication (proposition n° 39) attend toujours sa décision et n'est pas fusionnée. Branche `claude/v3-phase-12-integration-ux`, partie de `claude/v3-phase-11-stabilisation-bord` (`394707c`), qui reste telle quelle. Douze sessions planifiées, toutes les cinq heures, du 31 déc. 2026 à 14 h 31 au 2 janv. 2027 à 21 h 31 (Félix, 31 déc. 2026, 12 h 45 : « Parfait ») ; pas une de plus sans lui écrire.

Sources de ce périmètre :
- le référentiel, [§ PHASE 12](../SPUMY_MASTER_PROMPT.md#phase-12-----intégration-uxui-et-développement-complet-v3) (19 puces, livrables) ;
- les lignes du journal au statut « REPORTÉE EN PHASE 12 » ([journal](../DECISIONS_LOG.md)) : position automatique au mode BATEAU (29 déc. 2026, 3 h 18) ; espèces calamar, dorade et dorade royale (26 déc. 2026, 1 h 26) ; avec elles, le report du mode BATEAU en phase 12 (11 déc. 2026, 20 h 34 : T-BAT-01 à T-BAT-12, AC-P11-01 à AC-P11-04, T-MET-01, BAT-06 à BAT-09, MET-02 ; [registre de la phase 10](../rapports/v3/PHASE-10-ECARTS.md)) ;
- la liste des écarts BATEAU de la phase 11 ([`PHASE-11-ECARTS-BATEAU.md`](../rapports/v3/PHASE-11-ECARTS-BATEAU.md), 19 points) ;
- les reports de la phase 11 ([rapport, § 8, § 10 et § 12](../rapports/v3/PHASE-11.md#10-red-team-et-risques)) : Safari et Firefox ; quatre risques résiduels rattachés à la phase 12 ; polices du Design System ; questions P11-Q1 à P11-Q3 ;
- les pare-feux, exigences et indicateurs dus à la phase 12 (paquet `npm run -s contexte -- 12`) : PF-02, PF-03, PF-09, PF-11 (à compléter) ; PF-24, PF-31, PF-39, PF-40, PF-44 (à poser) ; PF-43, PF-48 ; MAT-01, BAT-08, MET-02, QA-01 ; K-08 à K-12, K-21 à K-23, K-29 (5 fonctions du prototype), K-33.

Registre des écarts : `node scripts/ecarts.mjs --phase 12` (`data/specifications-v3/perimetre-phase-12.json`). Méthode de clôture : celle des phases 10 et 11 ; rien n'est annoncé « clos » avant la validation de Félix.

## Règles de la phase

- **Sécurité d'abord** ; jamais compensée ; une donnée de sécurité inconnue n'est jamais « au vert » ; le moteur de sécurité BATEAU se construit avant tout écran BATEAU.
- **Mode BATEAU** construit selon les spécifications validées (`docs/SPEC-MOTEUR-BATEAU.md`, `docs/specifications-v3/`), jamais cassé, masqué ni dégradé : le mode BATEAU en ligne (V2, `src/bateau/`) reste en service tant que le mode BATEAU V3 n'est pas prouvé ; **son verdict n'est pas mis en ligne tant que Félix n'a pas validé les seuils BATEAU** (AC-P11-02, BAT-04, question P12-Q1).
- Aucun spot V2 supprimé (66) ; le BORD reste le bar seul (PF-35) ; les espèces nouvelles ne concernent que le BATEAU.
- Logo BRAND : poisson et orange #C76A31 inchangés ; logos Inshore et Offshore facultatifs (V3-002).
- Privé, jamais dans le dépôt : le spot bateau personnel transmis par Félix le 10 déc. 2026 (il l'ajoutera lui-même dans ses spots personnels du mode BATEAU) ; son journal et ses sorties (indicateurs agrégés seulement) ; ses observations de prises.
- Chaque point a son test, qui échoue sans lui ; chaque écran est capturé au téléphone et à l'ordinateur, en clair et en foncé, et comparé au prototype validé et au Design System.
- Tests jamais dépendants de l'heure ou de la date du passage (`tests/heure-v3.mjs`).
- Registres exécutés une seule fois par session, en fin de session, machine au repos.
- Qualité (CLAUDE.md) : construction, contrôle par une session séparée qui n'a rien produit (`docs/rapports/v3/PHASE-12-CONTROLE.md`), correction ; après chaque lot vertical, une **revue de cohérence croisée** (Produit, UX, UI, Données, Métier, Technique, Sécurité), écrite dans `docs/rapports/v3/PHASE-12-REVUES.md`, par un relecteur qui n'a pas produit le lot.

## Lots verticaux

Ordre de construction : la sécurité d'abord (lot 2, P12-S), puis le reste du lot 2, puis les lots 1, 3, 4, 5 et 6, puis le transverse. Chaque lot se termine par sa revue croisée (R1 à R6).

Colonnes : identifiant du point ; ce qui est dû ; identifiants T- et AC- (et exigences) ; test qui le prouve ; état au 31 déc. 2026 (session 1).

### Lot 1 — ce qui reste du BORD

| Point | Dû | T- et AC- | Test | État |
| --- | --- | --- | --- | --- |
| P12-B01 | Résidus des anciens secteurs supprimés des écrans V3, des filtres et de la découverte, sans supprimer de données métier utiles (puce 5) ; PF-09 étendu à l'interface intégrée de `src/app/v3/` | T-MET-02, AC-P5-03 | `tests/pare-feux.mjs` (INTERFACE_V3 étendue), `tests/presentation-v3.mjs` | **fait** (session 2) : INTERFACE_V3 étendue à `src/app/v3` (PF-09 et PF-11 complétés) ; trois mentions relevées, aucune n'est un découpage : deux négations (« aucune région privilégiée », « ni région par défaut ») et la vigilance de Météo-France lue par département (donnée), exceptions écrites et justifiées dans `tests/pare-feux.mjs` ; slogan contrôlé dans chaque interface |
| P12-B02 | Cohérence stricte des chiffres, statuts, liste, marqueurs, comparaisons et fiches (puce 9) | T-AFF-01, T-AFF-06, AC-P1-01, AC-P4-01, AC-P4-02 | `tests/bord-v3.mjs` (rejoué, étendu au BATEAU au lot 2) | existant, à rejouer |
| P12-B03 | Comparateur de détour : « +X min de route pour +Y points », § 6.7.5.3 (puce 13) | T-CMP-01, AC-P6-01, AC-P6-02, AC-P6-03 | `tests/presentation-v3.mjs`, `tests/bord-v3.mjs` | **vérifié contre § 6.7.5.3** (session 3) : référence et alternative, temps, Favorabilité, Confiance, « Avantage non établi » et ses raisons, aucun verdict ni seuil de détour (présents) ; **ajouté** : supplément en kilomètres écrit à part quand les deux itinéraires sont connus (`tests/presentation-v3.mjs`) ; fraîcheur tenue par la sécurité (prévision de plus de 12 h : « à vérifier », donc avantage non établi) |
| P12-B04 | Chaque chiffre de l'application intégrée porte sa source et son heure (PF-02 à compléter) | T-AFF-02, T-AFF-03, AC-UX-09 | `tests/bord-v3.mjs` (contrôle à ajouter : tout chiffre affiché a sa source et son heure) | à faire |
| P12-B05 | Ordre carte → spot → justification → détail sourcé dans chaque onglet intégré (PF-03 à compléter), BATEAU compris | T-MAP-02, T-MAP-03 | `tests/bord-v3.mjs` (contrôle d'ordre à ajouter) | à faire |
| P12-B06 | Zones tactiles de 48 px au moins (PF-39 à poser) | AC-UX-03 | `tests/acces-v3.mjs` | à poser |
| P12-B07 | Critères CR-01 à CR-16 du prototype pris comme critères de l'intégration (PF-40 à poser) | AC-UX-09 | `tests/recette-v3.mjs` | à poser |
| P12-B08 | « Leurres conseillés » contextualisés par espèce, mode et conditions ; aucun inventaire exigé, aucune sélection personnelle sans Matériel (puces 8 et 10) | T-LEU-01, T-LEU-02, T-LEU-03, T-LEU-04, SPOT-05, REC-10 | `tests/journee-v3.mjs`, `tests/bord-v3.mjs` ; BATEAU : `tests/bateau-v3.mjs` (à écrire) | BORD existant ; BATEAU à faire |
| P12-B09 | Onglet Matériel jamais vide (différé) ; boîte V2 retrouvée (MAT-01) | T-LEU-03, MAT-01 | `tests/bord-v3.mjs` | à vérifier |
| P12-B10 | Polices du Design System : chargées, ou jeton corrigé (question ouverte de la clôture de la phase 11 ; PF-43 : jamais aux dépens de la qualité) | T-PERF-05, CR-14 | `tests/perf-v3.mjs`, `tests/design-v3.mjs` | question P12-Q3 |
| P12-B11 | Risques résiduels de la phase 11 rattachés ici : « Mise à jour… » en paysage ; ligne du danger à 320 × 568 avec plus de cinq créneaux ; message d'échec du calcul des notes trop vague ; **contrôle instable vu le 31 déc. 2026** (session 1, registre de la phase 10, deuxième passage) : « AC-P13-04 : hors ligne depuis plus de 12 h, la fiche ouverte montre « Pourquoi ? » » a échoué une fois sur trois passages du même arbre, la fiche étant encore « Chargement de la fiche… » (attente trop courte, INFÉRÉ) ; de même, au troisième passage, « CT-109 (clair, 1280 px) » de `tests/perf-v3.mjs` (photo du haut de Home : une nouvelle sélection d'image vue alors que le fichier reçu suffisait), vert aux deux passages précédents ; à rendre stables sans affaiblir les contrôles, **en tête de la session 2** | T-VIS-01, AC-UX-10, T-AFF-09 | `tests/bord-v3.mjs` (trois contrôles à ajouter) | contrôles instables traités en session 2 (31 déc. 2026) : AC-P13-04 attend la journée d'après les 13 h sur Home (cartes montrées, toutes « à vérifier », preuve renforcée) puis une fiche sans `aria-busy` ; CT-109 : la photo reprise ne décide rien avant d'avoir reçu son fichier (`src/app/v3/base.jsx`) ; cause exacte non reproduite ici (INFÉRÉ) ; **verts aux registres des phases 10 et 11 du 31 déc. 2026 (session 2)** ; trois autres risques résiduels : à faire |
| P12-B12 | Fond de carte réel dans le code : Plan IGN, OpenStreetMap en secours, aucun préchargement hors ligne (PF-24 à poser) | T-MAP-01 | `tests/bord-v3.mjs`, `tests/services-v3.mjs`, `tests/bateau-ecran-v3.mjs` | **construit** (session 3) : `src/app/v3/fond.js`, commun aux quatre cartes (Carte et Météo BORD, épingle, Carte et Météo BATEAU) : Plan IGN d'abord, OpenStreetMap en secours quand aucune tuile IGN de la vue n'arrive (deux échecs), attribution du fond affiché, CSP élargie à `tile.openstreetmap.org` (images seulement), aucun préchargement ; éprouvé en panne IGN (`tests/bateau-ecran-v3.mjs`) ; PF-24 à passer « contrôlé » au registre des pare-feux avec la clôture |
| P12-B13 | Points d'intégration du Journal, du Profil et des favoris préservés et cohérents avec les services communs (puce 14) ; lot Journal, Profil, hors ligne en phase 13 | T-PRO-01, AC-P12-01, AC-P12-03 | `tests/journal-v3.mjs`, `tests/bord-v3.mjs` | existant, à rejouer |
| P12-B14 | Cinq fonctions du prototype à réécrire en composants à l'intégration (K-29 : `effets.js#terrain`, `app.jsx#App`, `geomap.jsx#GeoMap`, `geomap.jsx#Ring`, `modele.js#favorability`) : vérifier que l'application intégrée ne les reprend pas | T-MAP-02 | `tests/pare-feux/complexite.mjs` (lancé par `tests/pare-feux.mjs`) | **vérifié** (session 2) : aucun fichier de `src/app/v3` ni de `src/bateau/v3` n'importe le prototype ; contrôle ajouté à `tests/pare-feux.mjs` (K-29, P12-B14) |
| P12-B15 | Budgets de vitesse et qualité graphique sur les mêmes écrans, BATEAU compris (QA-01, PF-43, K-21) | T-PERF-01 à T-PERF-07 | `tests/perf-v3.mjs`, `tests/bateau-ecran-v3.mjs` | BORD existant ; **BATEAU construit** (session 4) : « Sortir aujourd'hui ? », Météo BATEAU, Carte BATEAU et fiche de zone mesurés comme le BORD (plus grand affichage ≤ 2,5 s, premier affichage ≤ 1,5 s, décalage ≤ 0,1, blocage ≤ 200 ms, ≤ 500 Ko, écran prêt avec ses données) ; premier passage : l'adresse `#bateau-meteo` était lue « bateau », inconnue, donc Home (photo de Home de 167 Ko et coquille du BORD, cartes BATEAU à 3,4 s) ; corrigé : coquille BATEAU (Offshore, sans barre du BORD), morceaux BATEAU lus d'avance sans le calcul des notes du BORD (cartes BATEAU à 2,1 s en local) |
| P12-B16 | Questions non bloquantes de la phase 11 : P11-Q1 (Carte avant un coup de vent), P11-Q2 (bulle d'un spot groupé), P11-Q3 (relais de la vigilance) | T-AFF-09, AC-UX-10, T-SEC-02 | selon la réponse | posées une à une après les questions bloquantes |

Revue croisée R1 après le lot 1.

### Lot 2 — mode BATEAU (sécurité d'abord)

Sécurité en mer (non compensable ; `docs/SPEC-MOTEUR-BATEAU.md` § 3) :

| Point | Dû | T- et AC- | Test | État |
| --- | --- | --- | --- | --- |
| P12-S01 | SEC_VENT : « à vérifier » à force 4, « non recommandé » dès force 5, lus sur les rafales (sinon vent moyen + 1) ; jamais au-delà de la catégorie (Félix, 2 déc. 2026, 10 h 23 et 10 h 53) | T-BAT-01, SEC-01, SEC-02 | `tests/bateau-v3.mjs` | **construit** (session 1) |
| P12-S02 | SEC_HOULE, SEC_MER, SEC_CATEGORIE : seuils B, C, D, facteur 1,25 sur Hm0 à la côte, cambrure, mer courte, raz doublé ; même hauteur et même vent pour toutes les règles (SEC_HOULE validée le 3 déc. 2026, 17 h 43 ; PT9-02) | T-BAT-02, T-BAT-09 | `tests/bateau-v3.mjs` | **construit** (session 1) |
| P12-S03 | SEC_ORAGE, SEC_DONNEES (12 h, créneau couvert ; PT9-01) | T-BAT-05, T-BAT-06 | `tests/bateau-v3.mjs` | **construit** (session 1) |
| P12-S04 | SEC_ARMEMENT, SEC_RAZ, SEC_BMS, SEC_VISIBILITE, SEC_NUIT, SEC_SEUL, SEC_RAPPELS ; scénarios B1 à B16 rejoués un à un | T-BAT-04 | `tests/bateau-v3.mjs` | règles construites (session 1) ; scénarios de sécurité B1 à B7, B11, B15, B16 verts ; B8 à B10, B12 à B14 verts avec les espèces (session 2) ; **T-BAT-04 nommé** : les seize rejoués et verts (`tests/bateau-v3.mjs`) |
| P12-S05 | Sabotage et mutation de chaque règle SEC_* : la règle retirée fait échouer un test | T-SEC-03 | `scripts/mutation-moteur.mjs` (étendu), `tests/bateau-v3.mjs` | sabotage construit (session 1 : chaque règle retirée fait échouer un cas ; SEC_CATEGORIE, redondante aux seuils validés, éprouvée seule) ; **mutation étendue** (session 2) : 27 essais M-BAT-01 à 27 sur `src/bateau/v3` (chaque règle SEC_* et ses bornes, sans bateau aucun verdict), tous repérés, score d'ensemble 100 % (67/67) ; `tests/bateau-v3.mjs` exige un essai par règle |
| P12-S06 | Seuils BATEAU validés par Félix avant toute mise en ligne du verdict ; d'ici là, l'onglet garde le fonctionnement actuel | AC-P11-02, BAT-04, SEC-05 | `tests/bateau-v3.mjs` (verdict non publié tant que la validation n'est pas au journal) | garde construite (`VERDICT_PUBLIE = false`) ; seuils validés par Félix (31 déc. 2026, 18 h 47) : `VERDICT_PUBLIE` passe à `true` quand l'écran du verdict est construit et contrôlé ; validation portée à chaque endroit (session 2) : sources des raisons de SEC_CATEGORIE (marge), SEC_HOULE et SEC_MER (mer courte), SEC_ORAGE, SEC_RAZ, SEC_BMS et leurs paramètres, dix lieux tenus un à un par `tests/bateau-v3.mjs` |

Moteur, données et écrans :

| Point | Dû | T- et AC- | Test | État |
| --- | --- | --- | --- | --- |
| P12-E01 | Favorabilité par espèce : lieu jaune, lieu noir, maquereau, bar, vieille, saint-pierre ; donnée inconnue = plage entière ; avantage du multi-espèces ; ni « proies » ni « saison » comme critères ; réglementation sourcée et datée | T-BAT-10, T-BAT-11, BAT-05 | `tests/bateau-v3.mjs`, `tests/knowledge.mjs` | moteur construit (session 2, `src/bateau/v3/especes.js`) : six espèces, poids de la spécification, niveaux de preuve, présence, réglementation (lieu jaune fermé du 1er janvier au 30 avril, relâcher compris ; bar par `src/core/rules.js`, celle du BORD), fourchette par donnée inconnue, multi-espèces ; **lectures des critères (bornes des fractions) : HYPOTHÈSES de la phase 12** (`LECTURES`), à soumettre à Félix ; présence du bar en bateau inconnue (plage entière) en attendant sa biologie du BORD ; écran : avec P12-D05 |
| P12-E02 | **Espèces nouvelles** (Félix, 26 déc. 2026, 1 h 26 ; écart BATEAU n° 2) : calamar, dorade grise (*Spondyliosoma cantharus* ; Félix, 31 déc. 2026, 19 h 44) et dorade royale (*Sparus aurata*), chacune avec ses connaissances sourcées (`data/knowledge/bateau.json`), sa présence, sa réglementation (taille minimale, période) | T-BAT-11, BAT-05 | `tests/bateau-v3.mjs`, `tests/knowledge.mjs` | connaissances sourcées (session 2) : milieu (FishBase, SeaLifeBase, MarLIN, niveau 1) et réglementation (23 cm et marquage pour les deux dorades, arrêté du 26 octobre 2012 modifié ; calamar : aucune règle trouvée, INCONNU) dans `data/knowledge/bateau.json`, jetons ESP_CALAMAR, ESP_DORADE_GRISE, ESP_DORADE_ROYALE dans la spécification ; **non notées** tant que leurs critères ne sont pas décidés (P12-Q7) ; « dorade » = dorade grise (P12-Q2 tranchée, Félix, 31 déc. 2026, 19 h 44) |
| P12-E03 | Confiance BATEAU : six dimensions du BORD et leur minimum, dimension limitante nommée (PT9-03) | T-BAT-12 | `tests/bateau-v3.mjs` | moteur construit (session 2, `src/bateau/v3/confiance.js`) : six dimensions, minimum, limitante et deuxième nommées ; mêmes chiffres qu'au BORD (vérifiés par le test) ; lectures propres (vagues, zone, espèces basses) HYPOTHÈSES ; écran : avec P12-D05 |
| P12-E04 | Faisabilité en filtres : zones au-delà du temps de route rangées dans « Plus loin » (Félix, 3 déc. 2026, 17 h 46) ; aucun temps de navigation sans profil et abri | T-BAT-03, AC-P11-04, BAT-07 | `tests/bateau-v3.mjs` | moteur construit (session 2, `src/bateau/v3/sortie.js`) : « Plus loin » avec son temps, aucun temps sans profil, port et vitesse ; zone non recommandée jamais classée ; filtre « technique » (poids de tête d'après la profondeur et la dérive, § 5) : à faire, sa règle est une HYPOTHÈSE à sourcer |
| P12-E05 | Aucune Pertinence, aucune note sur 10 ; modèle présenté « d'après tes sorties » | AC-P11-03, BAT-06, REC-12, AC-UX-05 | `tests/bateau-v3.mjs`, `tests/bord-v3.mjs` (termes interdits) | moteur : aucun terme « Pertinence » ni note sur 10 (`tests/bateau-v3.mjs`) ; écrans et « d'après tes sorties » : avec P12-D03 et P12-D05 |
| P12-D01 | Bateau de la sortie : profil enregistré dans Profil, ou saisie pour cette sortie (avec enregistrement possible) ; aucun verdict sans l'un ou l'autre | T-BAT-08, AC-P11-01, BAT-09 | `tests/bateau-v3.mjs` | moteur construit (session 2, `bateauDeSortie`) : profil, ou saisie de la sortie (qui l'emporte, enregistrée seulement si demandé) ; sans l'un ni l'autre, aucun verdict ; écran du choix et de la saisie construit (session 2), parcours T-BAT-08 vert (`tests/bateau-ecran-v3.mjs`) ; rubrique « Mes bateaux » du Profil **construite** (session 3) : `src/app/v3/mes-bateaux.jsx`, `src/app/v3/bateau-profil.js` (profil partagé avec « Sortir aujourd'hui ? ») ; résumé en mots, modifier, retirer avec confirmation ; `tests/bateau-ecran-v3.mjs` (section 8) |
| P12-D02 | Données marines (hauteur, période, direction des vagues ; orage ; visibilité) et couche Mer en BATEAU seulement, aux mêmes points que le vent | T-MET-01, MET-02 | `tests/bateau-v3.mjs`, `tests/presentation-v3.mjs` | lecture construite (session 2, `src/bateau/v3/donnees.js`) : adresses Open-Meteo et Marine (MFWAM, ECMWF WAM ; hauteur, période, période de pic, eau ; visibilité, code temps), créneau heure par heure, valeur hors bornes inconnue, écarts entre modèles pour la Confiance ; appel réseau, cache et couche Mer à l'écran : avec P12-D05 |
| P12-D03 | Parcours BATEAU de la V2 repris sans perte : spots bateau personnels (coordonnées ou carte), conditions heure par heure sur 7 jours, sorties et prises, modèle appris ; données V2 migrées | T-BAT-07, T-MIG-01, BAT-01, BAT-02, JRN-03 | `tests/bateau-v3.mjs`, `tests/upgrade.mjs`, `tests/e2e.mjs` | reprise construite (session 2, `src/bateau/v3/migration.js`) : spots bateau, sorties et prises de la V2 lus en lecture seule, fiche V2 jointe, illisibles comptées (T-MIG-01 du moteur) ; identifiant « calmar » de la V2 gardé pour le calamar ; parcours de bout en bout sur l'application V3 (T-BAT-07) : avec P12-D05 |
| P12-D04 | Position automatique à l'ouverture au mode BATEAU (P11-BAT-POS ; Félix, 26 déc. 2026, 12 h 00 et 29 déc. 2026, 3 h 18 et 11 h 03) : la même règle qu'au BORD ; BATEAU garde ses propres règles d'accès, sans filtre routier de 60 min | T-BAT-07, T-POS-01, AC-P14-01, AC-P14-02 | `tests/position-v3.mjs` | **fait** (session 3) : la règle d'ouverture du BORD vaut à l'ouverture au mode BATEAU (accordée : une demande, sans question ; Manuelle : aucune demande), aucun appel IGN ni seuil de 60 min ; quatre cas (deux thèmes, téléphone et ordinateur), `tests/position-v3.mjs` 88/88 |
| P12-D05 | Écrans BATEAU intégrés selon le prototype validé et le Design System : Home Offshore, Carte, Météo, fiche de zone, « Sortir aujourd'hui ? » ; états d'erreur, obsolescence, indisponibilité et repli honnête | T-VIS-01, T-VIS-02, AC-UX-02, BAT-03 | `tests/bateau-v3.mjs`, `tests/acces-v3.mjs` | **premier écran construit** (session 2) : « Sortir aujourd'hui ? » (`src/app/v3/bateau.jsx`, adresse `#bateau`, reliée à aucun bouton tant que `VERDICT_PUBLIE` est faux) : choix du bateau (profil ou saisie, enregistrement), verdict et sa raison, « Où aller », « Plus loin », non recommandées sans note, « Avant de larguer », source et heure de la météo, panne honnête ; `tests/bateau-ecran-v3.mjs` (25 contrôles, deux thèmes, téléphone et ordinateur, axe). **Écarts au prototype consignés, à reprendre** : photo d'en-tête absente (choix et verdict), cartes d'espèce reprises en pastille et score compacts (session 2), vignettes des espèces absentes (lot 5, photos), formulaire pleine largeur sur ordinateur, heures au format de la langue du navigateur ; **Météo BATEAU construite** (session 3) : `src/app/v3/meteo-bateau.jsx`, adresse `#bateau-meteo`, ouverte par « Voir la mer heure par heure » (prototype HomeBateau) ; bascule « Vent \| Mer » (BATEAU seulement), curseur de 48 h, grille autour des marques (`src/bateau/v3/mer.js`, mêmes points pour le vent et la mer, lus comme la sécurité), marques en carrés, étiquettes jamais chevauchées (toutes en texte dessous), courbes hauteur, période, vent et rafales, source et heure ; panne, hors ligne (dernière prévision gardée avec son heure, ou rien), prévision ancienne au-delà de 12 h, sans marque ; `tests/bateau-v3.mjs` (13 contrôles T-MET-01) et `tests/bateau-ecran-v3.mjs` (67 contrôles, deux thèmes, téléphone et ordinateur, axe). **Écarts à la maquette 15 consignés** : barre d'onglets absente (écrans BATEAU non reliés tant que `VERDICT_PUBLIE` est faux) ; créneau de la sortie remplacé par l'heure choisie (aucun créneau connu hors de « Sortir aujourd'hui ? ») ; **Carte BATEAU et fiche de zone construites** (session 3) : `src/app/v3/carte-bateau.jsx`, adresses `#bateau-carte` et `#zone=<id>` ; marques de la V2 sur le Plan IGN et en liste, bulle (fond, profondeur, « d'après tes sorties »), fiche (bilan agrégé `src/bateau/v3/zones.js`, mer et vent sur 7 jours lus comme la sécurité, panne, zone inconnue) ; aucune note ni verdict hors de « Sortir aujourd'hui ? » ; `tests/bateau-ecran-v3.mjs` 100/100. **Écart consigné** : ajout d'une marque (B4) laissé au mode Offshore actuel tant que ses données sont lues sans écriture (choix à soumettre à Félix avec la publication du mode) |
| P12-D06 | Aucun appel IGN ni seuil routier en BATEAU | T-RTE-03, RTE-03 | `tests/services-v3.mjs` | étendu aux écrans BATEAU (session 2) : un appel à l'IGN (géocodage, isochrone, itinéraires) partait de l'écran BATEAU quand la position était accordée, trouvé par le test et corrigé (`src/app/v3/main.jsx`) ; `tests/bateau-ecran-v3.mjs` compte les appels (zéro) |
| P12-D07 | Aucune coordonnée de spot personnel ni sortie de Félix dans le dépôt | PF-16, PF-17 | `tests/secrets.mjs` | rejoué (session 3) : 1 773 fichiers, aucun secret ; marques et sorties des essais BATEAU fictives (« Marque d'essai ») |
| P12-D08 | Carte marine (épaves, hauts-fonds) : bonus à étudier, hors périmètre sans décision de Félix (V3-024, BAT-10) | BAT-10 | — | à décider par Félix (non bloquant) |

Revue croisée R2 après le lot 2. **Revue partielle du moteur BATEAU par espèce (session 2, 31 déc. 2026)**, par un relecteur qui n'avait pas écrit le code, grille Produit, UX/UI, Données, Métier, Technique, Sécurité : 23 constats (2 bloquants de sécurité : raz et profondeur de la zone non lus par la sécurité ; une saisie incomplète remplacée par le profil ; 6 majeurs : direction des vagues et énergie convective non lues, accord du vent différent du BORD, date du créneau absente, réglementation 2026 appliquée aux autres années, échéance inconnue prise pour « aujourd'hui »), **tous corrigés avec leur contrôle (R2-1 à R2-20, `tests/bateau-v3.mjs`), sauf le constat 16** (lieu noir : règle À DÉCIDER, consignée en P12-Q4) ; mutation étendue aux espèces et au classement (M-BAT-28 à 34), 34/34 repérées. Revue partielle après P12-S faite le 31 déc. 2026 (session 1) par un relecteur qui n'avait pas écrit le code : 3 bloquants, 3 majeurs, 2 mineurs (une rafale connue perdue quand une heure manque ; vent moyen ignoré sur une série courte ; trous de tableau lus comme connus ; longueur d'onde en eau peu profonde fausse ; zone côtière inconnue lue au large ; bateau aux noms hérités accepté ; période nulle ; bornes non éprouvées), **tous corrigés**, chacun avec son test (`tests/bateau-v3.mjs`, « Lecture prudente des séries » et bornes exactes). **Revue des écrans BATEAU (session 3, 1er janv. 2027)**, par un relecteur qui n'avait pas écrit le code, même grille : aucun bloquant ; 5 majeurs (grille coupée sans le dire au pas le plus large, point de référence loin de la marque sans distance, rafale plus faible que le vent écrite, B4 et B5 sans décision datée, saisie illisible du Profil perdue en silence) et 11 mineurs (prévision d'une zone gardée en changeant de zone, horloge figée de la fiche, retour sur l'onglet non relu, heure de réception sans date, libellé des modèles, « de » devant la direction, source du fond et de la profondeur, aucun retour vers « Sortir aujourd'hui ? », latitude au-delà de 90°, sens des flèches non contrôlé à l'écran, demandes non interrompues) ; **tous corrigés avec leurs tests** (`tests/bateau-v3.mjs` 196/196, `tests/bateau-ecran-v3.mjs` 110/110, sens des flèches Vent et Mer contrôlés à l'écran), sauf B4 et B5, portés en question P12-Q8 et l'interruption des demandes (sans effet grâce au drapeau `vivant`). Écrans capturés (téléphone, ordinateur, clair, foncé), comparés à la maquette 15 et au prototype HomeBateau : écarts consignés à la ligne P12-D05.

### Lot 3 — bascule BORD / BATEAU

| Point | Dû | T- et AC- | Test | État |
| --- | --- | --- | --- | --- |
| P12-N01 | Bascule claire, réversible, persistante, sans mélange de données ni perte du contexte (position, date, cadrage) ; « Shore » / « Offshore » | T-NAV-02, BAT-08, UX-05 | `tests/bord-v3.mjs`, `tests/layers.mjs`, `tests/bateau-v3.mjs` | BORD existant ; vers BATEAU V3 à faire |

Revue croisée R3.

### Lot 4 — logos BRAND, Inshore et Offshore

| Point | Dû | T- et AC- | Test | État |
| --- | --- | --- | --- | --- |
| P12-L01 | BRAND dans les espaces transversaux, Inshore en BORD, Offshore en BATEAU (§§ 6.1 et 9.2.1) ; trois fichiers maîtres conservés ; tailles 16, 24, 32, 48, 128, 512 px ; fonds clair et sombre ; site, application, icône ; poisson et #C76A31 intacts | UX-01, UX-02, AC-UX-06 | `tests/brand.py`, `tests/design-v3.mjs` | à faire |

Revue croisée R4.

### Lot 5 — photos

| Point | Dû | T- et AC- | Test | État |
| --- | --- | --- | --- | --- |
| P12-P01 | Photos des spots : lieu et provenance connus, sinon « Illustration » ; photos supplémentaires demandées à Félix avant toute substitution (PF-31 à poser) | T-AFF-10, AC-UX-08, SPOT-08 | `tests/bord-v3.mjs`, `tests/data.mjs` | à faire |
| P12-P02 | Diversité et qualité de chaque photo d'interface ; image répétitive, faible ou générique : ancienne photo et son chemin, défaut, script complet de remplacement, avant validation ; netteté (au moins deux fois la largeur affichée) | T-PERF-06, T-PERF-07 | `tests/visual.mjs`, `tests/perf-v3.mjs` | à faire |

Revue croisée R5.

### Lot 6 — jauges et pastilles

| Point | Dû | T- et AC- | Test | État |
| --- | --- | --- | --- | --- |
| P12-J01 | Sur toutes les vues, BATEAU compris : jauge progressive, unicolore, tranches de § 6.7.5.1, valeur, remplissage et couleur cohérents ; pastilles aux paliers de la Favorabilité seulement, avec légende ; non-confusion avec la Confiance | MAP-02, T-ACC-05, T-ACC-07, AC-P5-03 | `tests/design-v3.mjs`, `tests/bord-v3.mjs` | BORD existant ; BATEAU à faire |

Revue croisée R6.

### Transverse et livrables

| Point | Dû | T- et AC- | Test | État |
| --- | --- | --- | --- | --- |
| P12-X01 | Navigateurs : Chromium, WebKit (Safari, iPhone) et Firefox ; parcours de bout en bout et prototype rejoués (PF-44 à poser, K-33). WebKit et Firefox ne sont pas installés dans la machine des sessions (réseau fermé) : jugés en CI | T-NAV-01, T-NAV-02, T-NAV-03 | `tests/bord-v3.mjs` (projets WebKit et Firefox en CI) | à faire |
| P12-X02 | Tests unitaires, intégration, de bout en bout, visuels, responsive et accessibilité, aux formats officiels | AC-UX-02, T-ACC-01 à T-ACC-08 | `npm run -s verifier`, `tests/acces-v3.mjs` | existant BORD ; BATEAU à faire |
| P12-X03 | Captures réelles et comparatif contre la planche de référence et les prototypes validés ; divergence documentée et soumise | T-VIS-01, T-VIS-02 | `tests/bord-v3.mjs` (captures à heure fixée) | à faire |
| P12-X04 | Matrice de conformité, liste des écarts restants, preuves de non-régression (livrables) | — | `scripts/ecarts.mjs --phase 12 --cloture` | à faire |
| P12-X05 | Contrôle par une session séparée qui n'a rien produit ; rapport de phase en 14 parties | — | `docs/rapports/v3/PHASE-12-CONTROLE.md`, `tests/pare-feux.mjs` (PF-48) | à faire |

Hors périmètre, par décision datée de Félix (16 déc. 2026, 12 h 07) : synchronisation (phase 13), essai d'utilisation et réglages de l'hébergeur (fin de projet).

## Questions à Félix (une à la fois, la bloquante d'abord)

| N° | Question | Bloque | État |
| --- | --- | --- | --- |
| P12-Q0 | Nombre de sessions : « Ajouter quatre sessions » (recommandé, jusqu'au 3 janv. 2027, 17 h 31) ou « Garder douze sessions » | le calendrier ; pas la construction | **tranchée** : « OK pour les 16 sessions » (Félix, 31 déc. 2026, 18 h 32) |
| P12-Q1 | Seuils BATEAU restants (questions 16 à 25 de la V2) : valider l'ensemble tel que spécifié (marge de catégorie, mer courte, orage, raz, BMS, nuit, seul à bord) | mise en ligne du verdict BATEAU (P12-S06, AC-P11-02) ; pas la construction | **tranchée** : « Je valide les cinq » (Félix, 31 déc. 2026, 18 h 47) |
| P12-Q2 | « Dorade » : dorade grise (*Spondyliosoma cantharus*) ? | P12-E02 (fiche de l'espèce) | **tranchée** : « Oui dorade grise » (Félix, 31 déc. 2026, 19 h 44) |
| P12-Q3 | Polices du Design System : les charger (environ 130 Ko de plus) ou garder celles de l'appareil | P12-B10 | **posée** le 31 déc. 2026 (session 2) |
| P12-Q4 | Lieu noir proposé seulement si déjà pris, ou toujours (question 20) ; vieille : conseil de remise à l'eau des gros sujets (question 21) ; saint-pierre : saison (question 22) | P12-E01 (deux espèces) | à poser |
| P12-Q6 | Lectures des critères BATEAU (bornes des fractions : courant, dérive, mer praticable, mer formée, vives-eaux ; `LECTURES` de `src/bateau/v3/especes.js`) et lectures propres de la Confiance BATEAU (`LECTURES_CONFIANCE`) : valider telles quelles ou les revoir | publication des notes BATEAU ; pas la construction | à poser (HYPOTHÈSES de la session 2) |
| P12-Q7 | Calamar, dorade grise, dorade royale : critères et poids de leur Favorabilité (aucun dans une source) ; d'ici là, connaissances et réglementation montrées, aucune note | P12-E02 (notes des trois espèces) | à poser |
| P12-Q8 | Mode BATEAU V3 : ajouter une marque (B4) et noter une sortie (B5) dans la V3, ce qui écrirait dans les données BATEAU aujourd'hui lues sans écriture ; ou les laisser au mode Offshore actuel jusqu'à la publication du mode | P12-D03, P12-D05 | à poser, non bloquante (après P12-Q6 et P12-Q7) |
| P12-Q5 | Zones de raz : marquées par l'utilisateur seulement, ou liste sourcée par défaut (question 23) ; BMS : rester à l'écran (question 24) | P12-S04 (si P12-Q1 ne les tranche pas) | à poser si nécessaire |

Les questions 17 (bateau), 18 (seul à bord) et 19 (nuit) sont déjà tranchées (profil enregistré ou saisi, BAT-09 ; règles générales, 2 déc. 2026, 10 h 53 et 4 déc. 2026, 11 h 53). La question 25 (fusion de la phase 9 de la V2) est sans objet.

## Nombre de sessions, compté point par point

Unité : une session de cinq heures. Estimation (INFÉRÉ) fondée sur les phases 10 et 11 : la phase 11, stabilisation du BORD seul, a pris quatre sessions prévues et quatre de plus.

| Travail | Sessions |
| --- | --- |
| Ouverture, périmètre, questions (session 1) | 0,5 |
| Lot 2, sécurité BATEAU (P12-S01 à P12-S06 : onze règles, seize scénarios, mutation) | 1,5 |
| Lot 2, espèces (P12-E01, P12-E02 : six espèces codées, trois espèces nouvelles à documenter par des sources), Confiance et filtres (P12-E03 à P12-E05) | 2 |
| Lot 2, profil, données marines, couche Mer, migration V2, position (P12-D01 à P12-D04, P12-D06, P12-D07) | 1,5 |
| Lot 2, écrans BATEAU intégrés (P12-D05), deux thèmes, téléphone et ordinateur | 2 |
| Lot 1, reste du BORD (P12-B01 à P12-B16) | 2 |
| Lots 3 à 6 : bascule, logos, photos, jauges (P12-N01, P12-L01, P12-P01, P12-P02, P12-J01) | 1,5 |
| Transverse : WebKit et Firefox, captures et comparatif (P12-X01 à P12-X03) | 1 |
| Six revues croisées (R1 à R6) | 1 |
| Contrôle séparé (P12-X05) | 1 |
| Corrections après le contrôle, registres, rapport, envoi (P12-X04) | 2 |
| **Total** | **16** |

Le total dépasse les douze sessions prévues : écrit à Félix le 31 déc. 2026 (session 1), avec la raison. **Félix (31 déc. 2026, 18 h 32) : « OK pour les 16 sessions »** : sessions 2 à 11 construction, 12 contrôle séparé, 13 à 15 correction (re-contrôle en 15), 16 envoi ; les quatre dernières le 3 janv. 2027 à 2 h 31, 7 h 31, 12 h 31 et 17 h 31. En attendant sa réponse, l'ordre de construction garde la sécurité d'abord, puis le mode BATEAU, pour que les sessions planifiées produisent d'abord ce qui compte le plus.
