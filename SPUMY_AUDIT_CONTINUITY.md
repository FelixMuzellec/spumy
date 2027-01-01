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

Branche `claude/v3-phase-12-integration-ux` (depuis `394707c`, branche de la phase 11, laissée telle quelle). Périmètre écrit : `docs/phases/PHASE-12-PERIMETRE.md` (45 points P12-…, six lots verticaux, chacun avec ses T- et AC- et son test ; contrôlé par `tests/specifications-v3.mjs`) ; registre : `node scripts/ecarts.mjs --phase 12` (`data/specifications-v3/perimetre-phase-12.json`). **Seize sessions** (Félix, 31 déc. 2026, 18 h 32, « OK pour les 16 sessions »), toutes les cinq heures, du 31 déc. 14 h 31 au 3 janv. 2027 17 h 31 : 2 à 11 construction, 12 contrôle séparé, 13 à 15 correction (re-contrôle en 15), 16 envoi.

- Sessions 1 à 6 : détail déplacé tel quel dans `docs/continuite/HISTORIQUE-V3.md` (« Phase 12 — avancement »).
- **Session 7 (1er janv. 2027, 20 h 31)** : « statique » : copie de l'essai de sabotage complétée : 74/74 (6440da5). « parcours » : P12-Q9 rouge en CI reproduit ici (police DejaVu Sans en CI), corrigé sans changer texte ni taille (4e273ce), test « appareil sans Roboto » ; polices embarquées essayées (Home 627 Ko, LCP hors budget) : retiré, c'est P12-Q3. Journal : P12-Q7 inscrite. P12-X01 construit : prototype rejoué dans WebKit et Firefox en CI, PF-44 contrôlé (78b1b97). P12-X02 BATEAU : `tests/acces-v3.mjs` (5 vues, 4 largeurs, 2 thèmes) : lien de retour BATEAU corrigé. Revue croisée du lot (0 bloquant, 2 majeurs, 3 moyens, 3 mineurs : traités). P12-X03 : 62 captures (`docs/rapports/v3/captures-phase-12/`) comparées par un relecteur séparé ; registre `data/specifications-v3/ecarts-ecrans-phase-12.json` : 3 corrigés, **8 ouverts à montrer à Félix** (343689d). Recherche P12-Q7, première passe (`docs/halieutique/RECHERCHE-P12-Q7.md`, d616beb). P12-Q4 (question 20, lieu noir) posée. Registres (fin de session, machine au repos) : phase 10 : 26 suites vertes, 185 critères verts sur 195, clôture possible ; phase 11 : toutes vertes sauf `tests/acces-v3.mjs` (rouge une fois, vers 0 h, détail non gardé par le registre ; vert au repos juste après, 191/191, 0 h 16), 171 sur 195 : **clôture 11 refusée, CI « statique » rouge** jusqu'au prochain registre. `tests/bord-v3.mjs` complet coupé à 40 min ici, sans échec avant : la CI le juge.

## Prochaine action

**D'abord (session 8)** : `tests/acces-v3.mjs` rouge une fois au registre 11 (session 7) : chercher le contrôle instable (relancer plusieurs fois, garder la sortie), le rendre sûr avec un test, sans rien assouplir ; registres en fin de session. Puis lire la CI du dernier commit (statique rouge tant que les registres 10 et 11 ne sont pas à jour : vérifier qu'ils l'ont été en fin de session 7 ; parcours : P12-Q9 ; navigateurs : prototype dans WebKit et Firefox, nouveau ; ecrans-v3 : fiche de zone) et corriger un rouge. Publication de la phase 11 (proposition n° 39) : en attente de Félix, ne pas fusionner.

Puis construire, dans l'ordre : X04 (matrice de conformité : registre de la phase 12 exécuté, `node scripts/ecarts.mjs --phase 12 --executer`, en fin de session, machine au repos ; liste des écarts restants) ; les 3 écarts d'écran faciles à corriger sans Félix (indice de défilement du tableau 7 jours, libellé des marques sur Météo BATEAU) avec leur test ; recherche P12-Q7, seconde passe (relire mot pour mot les fiches calmar et griset d'Ifremer 2006 et la thèse Avignon ; seconde source pour la dorade grise), puis question à Félix avec les pistes ; puis préparer pour Félix, avec les captures de `docs/rapports/v3/captures-phase-12/`, les 8 écarts d'écran ouverts du registre et les autres écarts à montrer (Home Offshore sans lieu ni jour ; tailles 16, 24, 48 ; photos reconnaissables sous un nom de spot ; 5 photos du bord faibles en cadre large et 7 photos pour 123 fiches sur ordinateur, photos supplémentaires à demander ; photo de fiche sans le type de lieu ; photos de fiche changées sur ordinateur).
Questions à Félix, une par message, sans attendre la réponse aux précédentes (Félix, 1er janv. 2027, 16 h 08) : P12-Q0, Q1, Q2, Q9, Q7 tranchées ; **P12-Q3, Q6, Q8 et Q4 (question 20, lieu noir) posées** ; prochaines : P12-Q4 question 21 (vieille), puis 22 (saint-pierre), puis P12-Q5 ; puis P11-Q1 à P11-Q3, non bloquantes.

**Sessions restantes** : 9 planifiées (sessions 8 à 16, jusqu'au 3 janv. 2027, 17 h 31) ; construction : 4 sessions (8 à 11) pour environ 1 de travail compté (X04 : 0,3 ; écarts d'écran corrigeables : 0,2 ; recherche des trois espèces : 0,2 ; envoi des écarts et captures à Félix : 0,3) : la construction tient d'ici la session 11 (INFÉRÉ) ; pas une session de plus sans l'accord de Félix.

- **Environnement** : `npm run -s environnement` en tête de session. Suites lourdes une à la fois (2 cœurs). `tests/contrat-ign.mjs` échoue ici (réseau) ; la CI le mesure.

epos ; `docs/phases/PHASE-10-SESSIONS.md`). `npm run -s verifier` dure plus de 10 min : en arrière-plan, jamais pendant qu'un relecteur utilise un navigateur.

## Phase 9 (close)

Passes 1 à 4, revue et optimisation : faites, `STOP_REASON` aucun ; détail déplacé tel quel le 10 déc. 2026 dans `docs/continuite/HISTORIQUE-V3.md` (dernière section).

## Règle de passation (limite de crédits, référentiel § 3.6)

Dès qu'un avertissement de crédits, de quota ou de contexte apparaît, ou que le reste à faire risque de ne pas tenir : ne rien commencer de nouveau ; lister ce qui reste obligatoire dans la phase ; si la clôture complète tient, finir la phase (tests, red-team, documents, sauvegarde, rapport) puis s'arrêter ; sinon s'arrêter au premier point sûr, sans sauter de contrôle, phase `IN PROGRESS` ou `BLOCKED`. Avant l'arrêt : tout écrire sur disque, commit atomique sur la branche de phase (jamais `main`), et mettre à jour ce fichier avec `STOP_REASON: CREDIT_LIMIT`, la phase et son statut exact, la sous-tâche terminée, la sous-tâche en cours, les tâches restantes dans l'ordre, les fichiers touchés, la branche, le dernier commit, l'état du diff, les tests et leurs codes de sortie, les preuves, les décisions prises et attendues, les risques et la prochaine action exacte. Rapport de passation marqué `ARRÊT AUTOMATIQUE — LIMITE DE CRÉDITS`, avec `PHASE TERMINÉE` ou `PHASE NON TERMINÉE — REPRISE NÉCESSAIRE`. À la reprise (PT9-21, Félix, 4 déc. 2026) : `npm run -s contexte -- <phase>` et l'état Git réel, lecture par sections si besoin, puis reprendre la prochaine tâche non terminée de la même phase, sans redemander le jeton. Une nouvelle phase exige toujours son propre jeton.
