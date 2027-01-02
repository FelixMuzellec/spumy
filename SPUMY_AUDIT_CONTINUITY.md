# SPUMY_AUDIT_CONTINUITY.md

État courant du chantier V3, court par principe (Félix, 25 nov. 2026, 20 h 36 : mêmes exigences, moins de jetons). Il ne prouve rien seul : vérifier l'état réel du dépôt (référentiel § 3.4). Historique complet, déplacé tel quel : `docs/continuite/HISTORIQUE-V3.md`. Paquet d'entrée de session : `npm run -s contexte -- <phase>`.

## État des phases V3

| Phase | Statut | Rapport |
| --- | --- | --- |
| 1. Audit initial V2 | TESTED ; réserve P1-14 acceptée (INFÉRÉ) | `docs/rapports/v3/PHASE-1.md` |
| 2. Vision, exigences, architecture cible | VALIDATED (jeton de la phase 3) | `docs/rapports/v3/PHASE-2.md` |
| 3. UX/UI, Design System, prototypes | VALIDATED (jeton de la phase 4) | `docs/rapports/v3/PHASE-3.md` |
| 4. Architecture détaillée, socle, assainissement | VALIDATED (jeton de la phase 5) | `docs/rapports/v3/PHASE-4.md` |
| 5. Audit BORD et référentiel des spots | close, tous ses gates PASS (ouverture de la phase 6 par le jeton conditionnel du 23 nov., 23 h 15) | `docs/rapports/v3/PHASE-5.md` |
| 6. Conception et validation du moteur BORD | VALIDATED (Félix, 2 déc. 2026, 10 h 57, sous condition d'architecture inchangée ; vérification par Claude, INFÉRÉ, soumise à Félix) | `docs/rapports/v3/PHASE-6.md` |
| 7. Deuxième passe de recherche et enrichissement halieutique | VALIDATED (Félix, 2 déc. 2026, 10 h 57, sous condition d'architecture inchangée ; vérification par Claude, INFÉRÉ, soumise à Félix) ; close le 26 nov. 2026 | `docs/rapports/v3/PHASE-7.md` |
| 8. Validation indépendante du référentiel et calibration du moteur | VALIDATED (Félix, 27 nov. 2026, 6 h 15) ; close le 27 nov. 2026 | `docs/rapports/v3/PHASE-8.md` |
| 9. Spécifications fonctionnelles et techniques finales | VALIDATED (Félix, 4 déc. 2026, 12 h 01) ; ouverte le 1er déc. 2026, relance en quatre passes, revue complète et optimisation ; points ouverts du § 12 reportés en phase 10 | `docs/rapports/v3/PHASE-9.md` |
| 10. Implémentation BORD | **VALIDATED** par Félix (26 déc. 2026, 0 h 40) ; proposition n° 35 fusionnée dans `main` le 26 déc. 2026 (publication de la V3 de la phase 10) | `docs/rapports/v3/PHASE-10.md` |
| 11. Stabilisation et validation BORD | **VALIDATED** par Félix (31 déc. 2026, 12 h 11 : « Je valide la version 11 et planifie la version 12. ») ; publication par la proposition n° 39 en attente de sa décision (brouillon, jamais fusionnée sans son accord) | `docs/rapports/v3/PHASE-11.md` |
| 12. Intégration UX/UI et développement complet V3 | IN PROGRESS (jeton du 31 déc. 2026, 12 h 45 ; ouverte le 31 déc. 2026, 14 h 31, session 1 sur 12) | — |
| 13 à 15 | NOT STARTED ; jamais de phase 13 sans son propre jeton | — |

## Checkpoint

- Phase 9 : branche `claude/v3-phase-09-specifications-finales` (depuis la phase 8), proposition n° 30 en brouillon.
- Phase 8 : branche `claude/v3-phase-08-validation-calibration` (depuis la phase 7), proposition n° 29 en brouillon vers la branche de la phase 7.
- Branche de travail : `claude/v3-phase-6` (propositions en chaîne n° 16 à 20 jusqu'à `main`, toutes en brouillon ; rien n'est fusionné dans `main`, qui reste la V2 publiée, `v2-final` sur bb4f940). Les suivis du 24 et du 25 nov. (n° 21 à 26) y sont intégrés.
- Contrôles : `npm run -s verifier` (toutes les suites, une ligne chacune) ; CI de chaque proposition (pare-feux, sabotage, bibliothèques, indicateurs).
- Pare-feux : `docs/regles/PARE-FEUX.md` (50 règles), `docs/regles/EXIGENCES.md` (98 exigences), `docs/regles/KPI.md` (37 indicateurs, 10 sections). Crochets Git : `git config core.hooksPath .githooks` à chaque session.

## Points ouverts

- **Phase 9 validée** (Félix, 4 déc. 2026, 12 h 01) ; points du § 12 reportés en phase 10. Historique : AP-09 décidé (2 déc. 2026, option (a), signe « ! ») ; restent les points non tranchés (houle BATEAU validée le 3 déc., 17 h 43 ; filtres de faisabilité BATEAU à 17 h 46, route à part ; D1 refusé à 17 h 53) : (D1 à D4 tranchés : D1 refusé, D2 sans objet, D3 accepté avec un faible poids, D4 accepté à 17 h 59), prévisions archivées validées (3 déc. 2026, 18 h 25), validation d'ensemble (X-04 et X-05 validés le 2 déc., 9 h 50) (`docs/specifications-v3/README.md`, rapport § 12).
- **À arbitrer en phase 9** : livrables de la phase 8 soumis à revue (rapport § 12). questions Q7-01 à Q7-05 (`docs/halieutique/REGISTRE-INCONNUES-PHASE-7.md`, Q7-03 posée) ; décisions D6-01 à D6-21 après les phases 8 et 9 (notamment D6-15 et D6-21, règle de sécurité stricte).
- **Félix** : renommage des branches (`bash scripts/renommer-branches.sh`, `docs/BRANCHES.md`) ; réglages de sécurité recommandés (`docs/security/THREAT_MODEL.md`) ; archive ZIP de la V2 sur Drive reportée (« on verra cela plus tard »).
- **Échéances écrites** : 9 écarts d'exigences (`docs/regles/EXIGENCES.md`) ; plus aucune exception au délai de 7 jours : celle de `cross-spawn@7.1.2` est échue le 6 déc. et retirée le 10 déc. (`tests/pare-feux/failles-acceptees.json`, contrôle des bibliothèques sans exception : PASS) ; pare-feux, exigences et indicateurs prévus ## Phase 11 (validée le 31 déc. 2026)

Sessions 1 à 7 et clôture bis : détail déplacé tel quel dans `docs/continuite/HISTORIQUE-V3.md` (« Phase 11 — avancement »).

## Phase 12 — avancement

Branche `claude/v3-phase-12-integration-ux` (depuis `394707c`, branche de la phase 11, laissée telle quelle). Périmètre écrit : `docs/phases/PHASE-12-PERIMETRE.md` (45 points P12-…, six lots verticaux, chacun avec ses T- et AC- et son test ; contrôlé par `tests/specifications-v3.mjs`) ; registre : `node scripts/ecarts.mjs --phase 12` (`data/specifications-v3/perimetre-phase-12.json`). **Dix-huit sessions** (Félix, 2 janv. 2027, 11 h 08, « Ajouter 2 sessions » ; seize le 31 déc. 2026, 18 h 32), toutes les cinq heures, du 31 déc. 14 h 31 au 4 janv. 2027 3 h 31 : 2 à 13 construction, 14 contrôle séparé, 15 à 17 correction (re-contrôle en 17), 18 envoi.

- Sessions 1 à 8 : détail déplacé tel quel dans `docs/continuite/HISTORIQUE-V3.md` (« Phase 12 — avancement »).
- **Session 9 (2 janv. 2027, 6 h 31)** : CI de 7cb43cd : seul « statique » rouge (registre 10 à refaire). Écarts d'écran n° 4 (barre d'onglets du BATEAU : Home, Carte, Météo, Profil ; fiche de zone sans barre ; Profil commun garde le mode, sans rien du bord en BATEAU), n° 3 (départ = port du bateau ; Aujourd'hui, Demain, 7 jours) et n° 10 (ordre de Profil) corrigés, tests rouges sans la correction, clair et foncé, téléphone et ordinateur (199eded) ; revue croisée par un relecteur séparé : 0 bloquant, 2 majeurs (7 jours sans Confiance ni source ; Profil en BATEAU montrait le bord), 5 moyens, 2 mineurs : traités, sauf consignés (jour non gardé entre onglets BATEAU ; départ en coordonnées, le profil n'a pas de nom de port). `acces-v3` 191/191, `bateau-ecran-v3` 181/181, `integration-v3` 63/63. T-AFF-09 « aberildut@9 » rouge ici 2 fois sur 3 (vert au passage seul de 8 h 19, 4 groupes au départ au lieu de 6) ; détail enrichi (f1fdd42) : « aucune bulle, choisi aucun » : le toucher ne choisit rien, même au second toucher. P12-Q7 : seconde passe de nouveau refusée, dite à Félix. P12-Q4 question 22 (saint-pierre) posée. Registres (fin de session, machine au repos) : **phase 10 : toutes les suites vertes, 185 critères verts sur 195 (10 reportés par Félix)** (fb216f1) ; **phase 12 : 114 sur 195, 3 écarts d'écran ouverts, `tests/bord-v3.mjs` rouge par T-AFF-09 seul** (c80ca41). Registre 11 périmé par le code de la session (CI « statique » rouge jusqu'à un registre 11 sur l'arbre final). Félix (2 janv. 2027, vers 10 h 24, message en cours de session) : poser les questions une par une, avec des choix à cliquer ; la session planifiée n'a pas d'outil de question à choix : choix nommés dans le message, réponse en un mot.
- **Session 10 (2 janv. 2027, 11 h 31)** : CI de 5905d1c : seul « statique » rouge (registres périmés, attendu). T-AFF-09 non reproduit (3 passages, processeur ralenti 1 à 8 fois, machine chargée : vert ; départ à 4 ou 8 groupes, jamais 6) ; cause plausible trouvée dans le test (INFÉRÉ) : son second toucher déchoisissait un spot déjà choisi ; corrigé (second toucher seulement si non choisi, état relu consigné), critère inchangé (44a8355). **Construit** (f9d49fa, 1849479), tests rouges sans lui, téléphone et ordinateur, clair et foncé : **raz marqué dans la fiche de zone** (`src/bateau/v3/raz.js`, clé `spumy:v3:bateau:raz` à part des fiches V2 ; « raz : false » en dur retiré ; SEC_RAZ « à vérifier, passer à l'étale ») ; **ajout d'une marque et saisie d'une sortie dans la V3** (`src/app/v3/bateau-saisie.jsx`, `src/bateau/v3/ecriture.js`, fiches faites par les fonctions V2, anciennes fiches inchangées, conditions relevées par le mode actuel à sa prochaine ouverture) ; **lieu noir seulement si pris ou ajouté** (« Espèces à ajouter », un choix pour toutes les marques, réversible). `bateau-v3` 221/221, `bateau-ecran-v3` 193/193, `pare-feux` sans échec hors registres, `specifications-v3` 831/831, typecheck et lint verts. Revue croisée par un relecteur séparé : 0 bloquant, 1 majeur, 3 moyens, 6 mineurs, traités ; **majeur consigné** : le mode Offshore V2 (gelé) ouvert dans un autre onglet réécrit sa liste sans ce que la V3 vient d'ajouter (avertissement sous les deux formulaires, testé) ; mineur consigné : RAZ-7 lit le code (l'essai à l'écran couvre le comportement). **Liste sourcée des raz** : règle d'appartenance demandée à Félix (deux messages : recommandation « Zones de l'arrêté », arrêté n° 2011/92 du préfet maritime de l'Atlantique : Sein, Fromveur, Four, Helle bornés par des parallèles ; raz Blanchard entre cap de la Hague et Aurigny, Figaro Nautisme). **P12-Q7** : seconde passe de nouveau impossible (lecture des deux sites soumise à une approbation que la session planifiée ne peut pas donner) : à faire quand Félix est là, ou avec les PDF transmis.

## Prochaine action

**D'abord (session 11)** : lire la CI du dernier commit et la réponse de Félix sur les raz, s'il en a donné une. Registre 11 à refaire sur l'arbre final (session 18, avec 10 et 12). Publication de la phase 11 (proposition n° 39) : en attente de Félix, ne pas fusionner.

Puis construire : **liste sourcée des raz** selon la règle choisie par Félix (recommandé : zones de l'arrêté n° 2011/92 ; positions des phares d'une seconde source ; Four et Helle : borne est-ouest à montrer avant activation ; raz Blanchard « entre les deux bords ») ; test rouge sans elle ; recherche P12-Q7, seconde passe (approbation de lecture nécessaire : avec Félix présent) ; écarts restants à montrer (n° 5, 8, 9 ; logo 16/24/48 ; photos) : `docs/rapports/v3/PHASE-12-A-MONTRER.md`, envoi en session 18.
Questions à Félix : **une ouverte** (2 janv. 2027, session 10) : règle d'appartenance d'une marque à un raz de la liste (« Zones de l'arrêté » recommandé, « Entre les deux bords », « Proposer seulement », « Une distance »). Toujours une question à la fois, avec des choix à cliquer quand l'outil est là (Félix, 2 janv. 2027, 10 h 24).

**Sessions restantes** : 8 planifiées (sessions 11 à 18, jusqu'au 4 janv. 2027, 3 h 31) ; construction : 3 sessions (11 à 13) pour environ 0,6 de travail compté (liste sourcée des raz : 0,3 après la réponse de Félix ; recherche P12-Q7 : 0,2, dépend d'une approbation en direct ; reste à montrer : 0,1) : la construction tient d'ici la session 13 (INFÉRÉ), sauf P12-Q7 si aucune approbation ne peut être donnée ; pas une session de plus sans l'accord de Félix.

- **Environnement** : `npm run -s environnement` en tête de session. Suites lourdes une à la fois (2 cœurs). `tests/contrat-ign.mjs` échoue ici (réseau) ; la CI le mesure.

epos ; `docs/phases/PHASE-10-SESSIONS.md`). `npm run -s verifier` dure plus de 10 min : en arrière-plan, jamais pendant qu'un relecteur utilise un navigateur.

## Phase 9 (close)

Passes 1 à 4, revue et optimisation : faites, `STOP_REASON` aucun ; détail déplacé tel quel le 10 déc. 2026 dans `docs/continuite/HISTORIQUE-V3.md` (dernière section).

## Règle de passation (limite de crédits, référentiel § 3.6)

Dès qu'un avertissement de crédits, de quota ou de contexte apparaît, ou que le reste à faire risque de ne pas tenir : ne rien commencer de nouveau ; lister ce qui reste obligatoire dans la phase ; si la clôture complète tient, finir la phase (tests, red-team, documents, sauvegarde, rapport) puis s'arrêter ; sinon s'arrêter au premier point sûr, sans sauter de contrôle, phase `IN PROGRESS` ou `BLOCKED`. Avant l'arrêt : tout écrire sur disque, commit atomique sur la branche de phase (jamais `main`), et mettre à jour ce fichier avec `STOP_REASON: CREDIT_LIMIT`, la phase et son statut exact, la sous-tâche terminée, la sous-tâche en cours, les tâches restantes dans l'ordre, les fichiers touchés, la branche, le dernier commit, l'état du diff, les tests et leurs codes de sortie, les preuves, les décisions prises et attendues, les risques et la prochaine action exacte. Rapport de passation marqué `ARRÊT AUTOMATIQUE — LIMITE DE CRÉDITS`, avec `PHASE TERMINÉE` ou `PHASE NON TERMINÉE — REPRISE NÉCESSAIRE`. À la reprise (PT9-21, Félix, 4 déc. 2026) : `npm run -s contexte -- <phase>` et l'état Git réel, lecture par sections si besoin, puis reprendre la prochaine tâche non terminée de la même phase, sans redemander le jeton. Une nouvelle phase exige toujours son propre jeton.
