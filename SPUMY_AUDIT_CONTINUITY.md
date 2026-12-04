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
| 9. Spécifications fonctionnelles et techniques finales | IN PROGRESS, relance en passes ; toutes les questions AP, AE et D1 à D4 tranchées par Félix (2 et 3 déc.) ; reste sa validation d'ensemble ; `cross-spawn` mis à jour le 3 déc. ; e2e de Trévignon corrigé ; ouverte le 1er déc. 2026, 17 h 44 | `docs/rapports/v3/PHASE-9.md` |
| 10 à 15 | NOT STARTED ; jamais de phase 10 sans son propre jeton | — |

## Checkpoint

- Phase 9 : branche `claude/v3-phase-09-specifications-finales` (depuis la phase 8), proposition en brouillon vers la branche de la phase 8. Sous-tâches : voir « Prochaine action ».
- Avancement phase 9 : décisions de Félix du 2 déc. 2026 consignées et reportées (02 § 0 bis, 03, 04, 06, SPEC BATEAU, FACTEURS-ET-POIDS.md) ; contrôle de cohérence indépendant fait ; rafales (2 déc.), AE-06 (2 déc.), lumière (3 déc., 15 points), houle et filtres BATEAU, D1 à D4 et prévisions archivées (3 déc.) décidés ; reste la validation d'ensemble ; `cross-spawn` 7.1.0 (3 déc., décision de 8 h 50).
- Phase 8 : branche `claude/v3-phase-08-validation-calibration` (depuis la phase 7), proposition n° 29 en brouillon vers la branche de la phase 7.
- Phase 7 : branche `claude/v3-phase-07-enrichissement-halieutique` (depuis `claude/v3-phase-6`), proposition n° 28 en brouillon vers `claude/v3-phase-6`.
- Branche de travail : `claude/v3-phase-6` (propositions en chaîne n° 16 à 20 jusqu'à `main`, toutes en brouillon ; rien n'est fusionné dans `main`, qui reste la V2 publiée, `v2-final` sur bb4f940). Les suivis du 24 et du 25 nov. (n° 21 à 26) y sont intégrés.
- Contrôles : `npm run -s verifier` (toutes les suites, une ligne chacune) ; CI de chaque proposition (pare-feux, sabotage, bibliothèques, indicateurs).
- Pare-feux : `docs/regles/PARE-FEUX.md` (50 règles), `docs/regles/EXIGENCES.md` (98 exigences), `docs/regles/KPI.md` (37 indicateurs, 10 sections). Crochets Git : `git config core.hooksPath .githooks` à chaque session.

## Points ouverts

- **Phase 9, à Félix** : AP-09 décidé (2 déc. 2026, option (a), signe « ! ») ; restent les points non tranchés (houle BATEAU validée le 3 déc., 17 h 43 ; filtres de faisabilité BATEAU à 17 h 46, route à part ; D1 refusé à 17 h 53) : (D1 à D4 tranchés : D1 refusé, D2 sans objet, D3 accepté avec un faible poids, D4 accepté à 17 h 59), prévisions archivées validées (3 déc. 2026, 18 h 25), validation d'ensemble (X-04 et X-05 validés le 2 déc., 9 h 50) (`docs/specifications-v3/README.md`, rapport § 12).
- **À arbitrer en phase 9** : livrables de la phase 8 soumis à revue (rapport § 12). questions Q7-01 à Q7-05 (`docs/halieutique/REGISTRE-INCONNUES-PHASE-7.md`, Q7-03 posée) ; décisions D6-01 à D6-21 après les phases 8 et 9 (notamment D6-15 et D6-21, règle de sécurité stricte).
- **Félix** : renommage des branches (`bash scripts/renommer-branches.sh`, `docs/BRANCHES.md`) ; réglages de sécurité recommandés (`docs/security/THREAT_MODEL.md`) ; archive ZIP de la V2 sur Drive reportée (« on verra cela plus tard »).
- **Échéances écrites** : 9 écarts d'exigences (`docs/regles/EXIGENCES.md`) ; une exception au délai de 7 jours, `cross-spawn@7.1.2` jusqu'au 6 déc. (dérogation de Félix du 4 déc., 10 h 46 ; celle de 7.1.0 retirée) (`tests/pare-feux/failles-acceptees.json` ; les 9 examens échus le 30 nov. ont été retirés le 3 déc.) ; pare-feux, exigences et indicateurs prévus par phase (paquet de contexte).
- **Indicateurs des spots** : objectifs suivis, jamais au détriment des spots ; à défaut de sources, voie empirique (journal).

## Prochaine action

**Phase 9 rédigée, puis relance complète demandée par Félix** (2 déc. 2026, 11 h 38, journal) : en quatre passes (Félix, 3 déc. 2026, 8 h 20 et 8 h 44 ; `docs/phases/PHASE-9-PASSES.md`) : passe 1 le 3 déc. à 8 h 24, passe 2 le 3 déc. à 13 h 31, passe 3 le 3 déc. à 19 h 01, passe 4 (finale) le samedi 6 déc. à 19 h 01 (secours le 6 déc. à 23 h 01 et le 7 déc. à 5 h 01), en sessions neuves, sur cette branche, cadrage `docs/phases/PHASE-9-RELANCE.md`. Refaire et revérifier chaque livrable comme si un autre l'avait produit, sans ignorer aucune décision consignée (1er et 2 déc. compris) ; `cross-spawn` mis à jour le 3 déc. (décision de Félix, 8 h 50) ; vérifier la réponse de Félix sur la lumière (`docs/moteur-bord/08-LUMIERE-REPONSE-FELIX.md`) et revoir AP-06 bis ; houle critique en BATEAU (hauteur, période) à établir par sources ; proposition de modèle de Gemini à remettre en question et à intégrer (`docs/moteur-bord/10-EXAMEN-PROPOSITION-GEMINI.md`) ; règle des rafales gardée ; en fin de phase : contrôle de cohérence complet et guide d'architecture (agile, Lean Six Sigma, schémas). AP-09 décidé (2 déc. 2026) ; encore en attente de Félix : les points non tranchés (rapport `docs/rapports/v3/PHASE-9.md`), validation d'ensemble (test de Trévignon : accord du 2 déc., 11 h 57, corrigé à la relance). Aucune phase 10 sans « APPROVED — PROCEED TO PHASE 10 » ; aucun changement dans `src/` avant ces approbations.

- **Environnement** : le Playwright du dépôt attend Chromium 1194. Faire pointer `/opt/pw-browsers/chromium-1194/chrome-linux` et `chromium_headless_shell-1194/chrome-linux` vers les versions 1243 installées (`cp -rs`, et le lien `headless_shell`). `npm run -s verifier` dure plus de 10 min : le lancer en arrière-plan.

## Phase 9 : passes 1 à 3 et revue (faites)

Passes 1 à 3 de la relance et revue complète de cohérence du 3 déc. 2026 : terminées, `STOP_REASON` aucun ; détail déplacé tel quel dans `docs/continuite/HISTORIQUE-V3.md` (dernière section) ; rapports `docs/rapports/v3/REVUE-COHERENCE-2026-12-03.md` et `PHASE-9.md` (« revue complète et passe 3 »). Une autre session Claude a déjà travaillé en parallèle sur la branche : avant chaque envoi, `git fetch` et avance rapide seulement.
- **Prochaine action (passe 4, avancée au vendredi 4 déc., 11 h 01 ; secours à 15 h 01 et 21 h 01 ; Félix, 4 déc. 2026, 10 h 35)** : `cross-spawn` 7.1.2 **fait le 4 déc.** par dérogation unique de Félix au délai de 7 jours (10 h 46 ; exception datée jusqu'au 6 déc.) : plus rien à faire, sauf vérifier que l'exception tombe ; restes de la relecture n° 2 (rapport de phase 9, « Restes pour la passe 4 ») ; cache du navigateur Playwright dans la CI, jobs `parcours` et `ecrans` (Félix, 4 déc. 2026 : « Oui je veux bien que la passe 4 s'en charge » ; `actions/cache` v5.1.0 = `caa296126883cff596d87d8935842f9db880ef25`, lu par `git ls-remote --tags https://github.com/actions/cache`, à revérifier ; clé = version exacte de Playwright ; cache manqué : `npx playwright install --with-deps chromium`, sinon `npx playwright install-deps chromium` ; `--only-shell` possible pour `ecrans` seulement) ; gate sur clone neuf ; CI verte ; contrôle de cohérence final ; rapport refait en 14 parties ; guide publié en document Claude ; demandes à Félix, une à la fois : lecture « règles générales » pour la nuit et seul à bord (revue, constat 5), P-2, P-1, P-3, puis les points de l'optimisation (rapport ci-dessous, § 3, par rang), puis validation d'ensemble.

## Relance — passe 4

Lancée le 4 déc. 2026 à 11 h 01 (tâche planifiée avancée par Félix, 10 h 35). Dernier commit à 10 h 47, contrôlé trois fois jusqu'à 11 h 08 : aucune autre session.
- **Fait** : ouverture au journal ; cache du navigateur Playwright dans `parcours` et `ecrans` (`actions/cache` v5.1.0, empreinte revérifiée par `git ls-remote`).
- **En cours** : restes de la relecture n° 2, gate sur clone neuf, CI verte, contrôle de cohérence final, rapport final, demandes à Félix.
- **STOP_REASON** : aucun.

## Optimisation

Session planifiée du 4 déc. 2026, 5 h 01 (demande de Félix du 3 déc., 19 h 29). Rapport : `docs/rapports/v3/OPTIMISATION-2026-12-04.md`.
- **Fait** : revue du 3 déc. vérifiée terminée ; quatre experts indépendants (agents en lecture seule), preuves contre-vérifiées ; lot 1 tests, CI et sécurité (`0cb1d24` : CI en trois jobs parallèles et un job `tests` final, e2e à date fixée et du jour, ports libres, `persist-credentials: false`, `.npmrc`, pare-feux et sabotages, 56/56) ; lot 2 spécifications (`fab7ec6` : fenêtres lues dans `tide_approaches`, bornes de Beaufort en m/s, unités et âge des prévisions, 22 tests ajoutés au catalogue 07, matrice) ; lot 3 documents et processus (continuité allégée, garde-fou en caractères).
- **Contrôles** : CI verte en 6 min 17 s au lieu de 14 min 12 s (`fab7ec6`, quatre jobs) ; sabotage 57/57 ; pare-feux 2 176/2 176 ; spécifications 365/365 ; e2e 847/847 à date fixée ; `npm run -s verifier` 8/8 en 719 s, code 0 (804 s et 7/8 avant) ; CI verte aussi sur `ace8bb3` (6 min 18 s) ; détail au rapport, § 5.
- **Proposé à Félix** : 14 points classés par gain (rapport, § 3), à poser un à la fois en passe 4 ; reports dans le périmètre listés au § 3.
- **STOP_REASON** : aucun.

## Règle de passation (limite de crédits, référentiel § 3.6)

Dès qu'un avertissement de crédits, de quota ou de contexte apparaît, ou que le reste à faire risque de ne pas tenir : ne rien commencer de nouveau ; lister ce qui reste obligatoire dans la phase ; si la clôture complète tient, finir la phase (tests, red-team, documents, sauvegarde, rapport) puis s'arrêter ; sinon s'arrêter au premier point sûr, sans sauter de contrôle, phase `IN PROGRESS` ou `BLOCKED`. Avant l'arrêt : tout écrire sur disque, commit atomique sur la branche de phase (jamais `main`), et mettre à jour ce fichier avec `STOP_REASON: CREDIT_LIMIT`, la phase et son statut exact, la sous-tâche terminée, la sous-tâche en cours, les tâches restantes dans l'ordre, les fichiers touchés, la branche, le dernier commit, l'état du diff, les tests et leurs codes de sortie, les preuves, les décisions prises et attendues, les risques et la prochaine action exacte. Rapport de passation marqué `ARRÊT AUTOMATIQUE — LIMITE DE CRÉDITS`, avec `PHASE TERMINÉE` ou `PHASE NON TERMINÉE — REPRISE NÉCESSAIRE`. À la reprise : relire `CLAUDE.md`, ce fichier, `docs/DECISIONS_LOG.md` et l'état Git réel, puis reprendre la prochaine tâche non terminée de la même phase, sans redemander le jeton. Une nouvelle phase exige toujours son propre jeton.
