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
| 10. Implémentation BORD | IN PROGRESS ; jeton « APPROVED — PROCEED TO PHASE 10 » (Félix, 4 déc. 2026, 12 h 03) ; ouverte le 10 déc. 2026 à 8 h 02 (tâche planifiée, session neuve) ; branche `claude/v3-phase-10-implementation-bord` | `docs/rapports/v3/PHASE-10.md` (à écrire) |
| 11 à 15 | NOT STARTED ; jamais de phase 11 sans son propre jeton | — |

## Checkpoint

- Phase 9 : branche `claude/v3-phase-09-specifications-finales` (depuis la phase 8), proposition en brouillon vers la branche de la phase 8. Sous-tâches : voir « Prochaine action ».
- Avancement phase 9 : décisions de Félix du 2 déc. 2026 consignées et reportées (02 § 0 bis, 03, 04, 06, SPEC BATEAU, FACTEURS-ET-POIDS.md) ; contrôle de cohérence indépendant fait ; rafales (2 déc.), AE-06 (2 déc.), lumière (3 déc., 15 points), houle et filtres BATEAU, D1 à D4 et prévisions archivées (3 déc.) décidés ; reste la validation d'ensemble ; `cross-spawn` 7.1.0 (3 déc., décision de 8 h 50).
- Phase 8 : branche `claude/v3-phase-08-validation-calibration` (depuis la phase 7), proposition n° 29 en brouillon vers la branche de la phase 7.
- Phase 7 : branche `claude/v3-phase-07-enrichissement-halieutique` (depuis `claude/v3-phase-6`), proposition n° 28 en brouillon vers `claude/v3-phase-6`.
- Branche de travail : `claude/v3-phase-6` (propositions en chaîne n° 16 à 20 jusqu'à `main`, toutes en brouillon ; rien n'est fusionné dans `main`, qui reste la V2 publiée, `v2-final` sur bb4f940). Les suivis du 24 et du 25 nov. (n° 21 à 26) y sont intégrés.
- Contrôles : `npm run -s verifier` (toutes les suites, une ligne chacune) ; CI de chaque proposition (pare-feux, sabotage, bibliothèques, indicateurs).
- Pare-feux : `docs/regles/PARE-FEUX.md` (50 règles), `docs/regles/EXIGENCES.md` (98 exigences), `docs/regles/KPI.md` (37 indicateurs, 10 sections). Crochets Git : `git config core.hooksPath .githooks` à chaque session.

## Points ouverts

- **Phase 9 validée** (Félix, 4 déc. 2026, 12 h 01) ; points du § 12 reportés en phase 10. Historique : AP-09 décidé (2 déc. 2026, option (a), signe « ! ») ; restent les points non tranchés (houle BATEAU validée le 3 déc., 17 h 43 ; filtres de faisabilité BATEAU à 17 h 46, route à part ; D1 refusé à 17 h 53) : (D1 à D4 tranchés : D1 refusé, D2 sans objet, D3 accepté avec un faible poids, D4 accepté à 17 h 59), prévisions archivées validées (3 déc. 2026, 18 h 25), validation d'ensemble (X-04 et X-05 validés le 2 déc., 9 h 50) (`docs/specifications-v3/README.md`, rapport § 12).
- **À arbitrer en phase 9** : livrables de la phase 8 soumis à revue (rapport § 12). questions Q7-01 à Q7-05 (`docs/halieutique/REGISTRE-INCONNUES-PHASE-7.md`, Q7-03 posée) ; décisions D6-01 à D6-21 après les phases 8 et 9 (notamment D6-15 et D6-21, règle de sécurité stricte).
- **Félix** : renommage des branches (`bash scripts/renommer-branches.sh`, `docs/BRANCHES.md`) ; réglages de sécurité recommandés (`docs/security/THREAT_MODEL.md`) ; archive ZIP de la V2 sur Drive reportée (« on verra cela plus tard »).
- **Échéances écrites** : 9 écarts d'exigences (`docs/regles/EXIGENCES.md`) ; plus aucune exception au délai de 7 jours : celle de `cross-spawn@7.1.2` est échue le 6 déc. et retirée le 10 déc. (`tests/pare-feux/failles-acceptees.json`, contrôle des bibliothèques sans exception : PASS) ; pare-feux, exigences et indicateurs prévus par phase (paquet de contexte).
- **Indicateurs des spots** : objectifs suivis, jamais au détriment des spots ; à défaut de sources, voie empirique (journal).

## Phase 10 — avancement

- **Ouverture** (10 déc. 2026, 8 h 02) : branche créée depuis la phase 9 (`6e4246c`), ligne d'ouverture au journal (source : jeton du 4 déc., 12 h 03, PF-14), exception `cross-spawn` échue retirée. - **Sous-tâche 1, report des 21 points (PT9-01 à PT9-21)** : faite. Marque « PT9-NN » dans chaque document touché (02 § 0 ter et AP-08, 01, 03, 05, 06, 07 § 2 bis, 08, SPEC BATEAU, 12-PARAMETRES-RELANCE, FACTEURS-ET-POIDS, connaissances, KPI, PF-43, CLAUDE.md et ce fichier pour la reprise) ; registre `data/specifications-v3/points-phase-9.json` contrôlé par `tests/specifications-v3.mjs` (543/543, dont T-MOT-21 et T-PRO-01 déjà automatiques) ; 17 tests ajoutés au catalogue 07, à écrire avant le code. Choix de Claude à signaler à Félix dans le rapport (valeurs HYPOTHÈSE déléguées) : Cotentin de mars à mai à 30 en « preuves des règles » (retire le nombre affiché), points BATEAU redistribués au prorata.
- **Sous-tâche suivante** : moteur BORD V3 dans `src/` selon 02 (contrat, présence, critères, sécurité, Confiance, classement), tests du document 07 d'abord.
- **STOP_REASON** : aucun.

## Prochaine action

**Phase 10, Implémentation BORD** (jeton de Félix, 4 déc. 2026, 12 h 03) : tâches déplacées sur le compte le 4 déc. au jeudi 10 déc. 2026, 8 h 01 (lancement) et 13 h 01 (relance), en sessions neuves. Premier travail : reporter dans les spécifications et leurs tests les points tranchés par Félix le 4 déc. à 19 h 00 (`docs/phases/DECISIONS-2026-12-04-POINTS-PHASE-9.md`). Branche `claude/v3-phase-10-implementation-bord` partie de `claude/v3-phase-09-specifications-finales` (validée), proposition en brouillon vers elle. Entrée : `npm run -s contexte -- 10`, puis rapport de la phase 9 (§ 12 et § 13) et spécifications `docs/specifications-v3/`. Le moteur dans `src/` peut désormais changer, selon les spécifications validées ; le mode BATEAU ne doit jamais être cassé, masqué ni dégradé ; aucun spot V2 supprimé. Les 21 points du § 12 de la phase 9 sont tous tranchés (4 déc. à 19 h 00 et 5 déc. à 10 h 29). Dérogation au délai de 7 jours étendue à la phase 10 pour `cross-spawn` seulement (Félix, 4 déc., 12 h 01). Arrêt à la fin de la phase 10 ; jamais de phase 11 sans son jeton ; jamais de fusion dans `main`.

- **Environnement** : le Playwright du dépôt attend Chromium 1194. Faire pointer `/opt/pw-browsers/chromium-1194/chrome-linux` et `chromium_headless_shell-1194/chrome-linux` vers les versions 1243 installées (`cp -rs`, et le lien `headless_shell`). `npm run -s verifier` dure plus de 10 min : le lancer en arrière-plan.

## Phase 9 : passes 1 à 3 et revue (faites)

Passes 1 à 3 de la relance et revue complète de cohérence du 3 déc. 2026 : terminées, `STOP_REASON` aucun ; détail déplacé tel quel dans `docs/continuite/HISTORIQUE-V3.md` (dernière section) ; rapports `docs/rapports/v3/REVUE-COHERENCE-2026-12-03.md` et `PHASE-9.md` (« revue complète et passe 3 »). Une autre session Claude a déjà travaillé en parallèle sur la branche : avant chaque envoi, `git fetch` et avance rapide seulement.
- **Passe 4** : faite le 4 déc. 2026 (section suivante).

## Relance — passe 4

Lancée le 4 déc. 2026 à 11 h 01 (tâche planifiée avancée par Félix, 10 h 35). Dernier commit à 10 h 47, contrôlé trois fois jusqu'à 11 h 08 : aucune autre session.
- **Fait** : ouverture au journal ; cache du navigateur dans `parcours` et `ecrans` (`actions/cache` v5.1.0, empreinte revérifiée ; CI 5 min 46 s avec le cache, 6 min 44 s sans) ; restes de la relecture n° 2 (matrice : 87/98 exigences testées, 11 reports ; K-02, K-15 à K-17, K-22, K-23, K-34 ; C-02, C-10, C-50, C-56) ; contrôle de cohérence final par un relecteur séparé (8 écarts, tous corrigés) ; rapport `PHASE-9.md` refait en 14 parties (anciennes parties en annexe) ; guide publié en document Claude (https://claude.ai/artifact/Y16dD5Jr18gtpkWgg3pfyw) ; gate sur clone neuf 8/8, code 0 (848 s, `d40d313`) ; CI verte sur `94e7f3e` (le commit suivant ne touche que le journal et ce fichier).
- **Demandes à Félix**, une à la fois (rapport, § 12) : 1. nuit et seul à bord (constat 5) tranchée (Félix laisse la main, 4 déc., 11 h 53 : lecture gardée) ; 2. P-2 posée le 4 déc. ; puis P-1, P-3, les 14 points de l'optimisation, les points de la passe 4, la validation d'ensemble. `cross-spawn` : vérifier que l'exception tombe le 6 déc. (rien d'autre).
- **STOP_REASON** : aucun.

## Optimisation

Session planifiée du 4 déc. 2026, 5 h 01 (demande de Félix du 3 déc., 19 h 29). Rapport : `docs/rapports/v3/OPTIMISATION-2026-12-04.md`.
- **Fait** : revue du 3 déc. vérifiée terminée ; quatre experts indépendants (agents en lecture seule), preuves contre-vérifiées ; lot 1 tests, CI et sécurité (`0cb1d24` : CI en trois jobs parallèles et un job `tests` final, e2e à date fixée et du jour, ports libres, `persist-credentials: false`, `.npmrc`, pare-feux et sabotages, 56/56) ; lot 2 spécifications (`fab7ec6` : fenêtres lues dans `tide_approaches`, bornes de Beaufort en m/s, unités et âge des prévisions, 22 tests ajoutés au catalogue 07, matrice) ; lot 3 documents et processus (continuité allégée, garde-fou en caractères).
- **Contrôles** : CI verte en 6 min 17 s au lieu de 14 min 12 s (`fab7ec6`, quatre jobs) ; sabotage 57/57 ; pare-feux 2 176/2 176 ; spécifications 365/365 ; e2e 847/847 à date fixée ; `npm run -s verifier` 8/8 en 719 s, code 0 (804 s et 7/8 avant) ; CI verte aussi sur `ace8bb3` (6 min 18 s) ; détail au rapport, § 5.
- **Proposé à Félix** : 14 points classés par gain (rapport, § 3), à poser un à la fois en passe 4 ; reports dans le périmètre listés au § 3.
- **STOP_REASON** : aucun.

## Règle de passation (limite de crédits, référentiel § 3.6)

Dès qu'un avertissement de crédits, de quota ou de contexte apparaît, ou que le reste à faire risque de ne pas tenir : ne rien commencer de nouveau ; lister ce qui reste obligatoire dans la phase ; si la clôture complète tient, finir la phase (tests, red-team, documents, sauvegarde, rapport) puis s'arrêter ; sinon s'arrêter au premier point sûr, sans sauter de contrôle, phase `IN PROGRESS` ou `BLOCKED`. Avant l'arrêt : tout écrire sur disque, commit atomique sur la branche de phase (jamais `main`), et mettre à jour ce fichier avec `STOP_REASON: CREDIT_LIMIT`, la phase et son statut exact, la sous-tâche terminée, la sous-tâche en cours, les tâches restantes dans l'ordre, les fichiers touchés, la branche, le dernier commit, l'état du diff, les tests et leurs codes de sortie, les preuves, les décisions prises et attendues, les risques et la prochaine action exacte. Rapport de passation marqué `ARRÊT AUTOMATIQUE — LIMITE DE CRÉDITS`, avec `PHASE TERMINÉE` ou `PHASE NON TERMINÉE — REPRISE NÉCESSAIRE`. À la reprise (PT9-21, Félix, 4 déc. 2026) : `npm run -s contexte -- <phase>` et l'état Git réel, lecture par sections si besoin, puis reprendre la prochaine tâche non terminée de la même phase, sans redemander le jeton. Une nouvelle phase exige toujours son propre jeton.
