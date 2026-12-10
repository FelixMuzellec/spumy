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

Statut : **IN PROGRESS**. Branche `claude/v3-phase-10-implementation-bord` (depuis `6e4246c`, phase 9), proposition n° 31 en brouillon vers la branche de la phase 9. Diff de travail : propre (tout est commité et envoyé).
- **Ouverture** (10 déc. 2026, 8 h 02) : ligne d'ouverture au journal (source : jeton du 4 déc., 12 h 03, PF-14) ; exception `cross-spawn` échue retirée.
- **Sous-tâches 1 à 6** (report des 21 points, moteur, contrats JSDoc, fiches, créneaux, météo) : faites ; détail dans `docs/continuite/HISTORIQUE-V3.md` (« Phase 10 — sous-tâches 1 à 6 »).
- **Sous-tâche 7, position et routage** : faite. `src/core/position/position.js` (DEVICE et MANUAL, 9 états, puce, clé de cache à 100 m) ; `src/core/routage/routage.js` et `ign.js` (règles IGN du 23 nov.) ; `tests/services-v3.mjs` 32/32 ; PF-21 et PF-35 (v3) « contrôlé ».
- **Contrôles du 10 déc.** (codes de sortie 0) : `tests/moteur-bord-v3.mjs` 132/132 ; `tests/services-v3.mjs` 32/32 ; `tests/specifications-v3.mjs` 543/543 ; pare-feux 2 212/2 212 ; sabotage 56/56 ; unitaires des 7 guides verts ; e2e V2 847/847 (après le déplacement de la marée) ; typecheck, lint, couches, indicateurs sans recul. CI **verte** sur `7a06e9a` (5 jobs) ; les échecs de `d73ea44` à `d957ca9` venaient de la longueur de ce fichier, d'un « : » dans le YAML, du libellé PF-43 et du registre des sources non régénéré, tous corrigés.
- **Relance du 10 déc., 13 h 01** (session neuve) : sous-tâche 8, présentation unique `src/app/presentation/` (`tests/presentation-v3.mjs` 44/44) ; 9, journée pour les écrans `src/app/v3/journee.js` (`tests/journee-v3.mjs` 21/21) ; reste 2, adaptateur Open-Meteo `src/core/meteo/openmeteo.js` (`tests/services-v3.mjs` 46/46) ; reste 1, première partie : application BORD `src/app/v3/` (Home, fiche, « Pourquoi ? », position) construite dans `bord-v3/` (`scripts/build-bord-v3.mjs`), `tests/bord-v3.mjs` 37/37. Passation : `docs/rapports/v3/PHASE-10-PASSATION-2026-12-10-RELANCE.md`.
- **Restes, dans l'ordre** : 1. Carte (C-20 à C-25, AC-UX-10, T-AFF-09, MAP-01 à 09), barre d'onglets (UX-05, UX-08), « jusqu'au poste » sur Home (T-RTE-04), OPS-04 ; 2. T-KPI-01 ; V-10 et T-MOT-20 ; 3. T-ACC-08, T-PERF-07 (images 1 200 et AVIF absentes) ; 4. `npm run -s verifier` en arrière-plan (e2e V2 et BATEAU), CI ; rapport `PHASE-10.md` en 14 parties (PF-48), statut soumis à Félix.
- **Décisions prises par Claude, à dire à Félix dans le rapport** (valeurs HYPOTHÈSE déléguées, aucune règle de sécurité assouplie) : Cotentin de mars à mai à 30 en « preuves des règles » ; points BATEAU redistribués au prorata ; novembre de l'abri à 0,925 ; convention de l'azimut de côte (D4) ; rafales connues en partie : la plus forte compte aussi ; application BORD à part dans `bord-v3/` (bascule : décision de Félix) ; météo des spots à 90 min estimées au plus.
- **Ajouts de Félix (7 et 10 déc.)** : onglet d'aide au grammage, trois spots du bord, un spot bateau privé : `docs/phases/PHASE-10-AJOUTS-FELIX.md`, à traiter après les restes 1 à 3 et avant le rapport.
- **Reprise planifiée** par Félix : 10 déc. 2026 à 18 h 31, secours à 23 h 31. Aucune question ouverte à Félix.
- **STOP_REASON: CREDIT_LIMIT** (10 déc. 2026, relance de 13 h 01) : reste de la phase trop long pour la session ; arrêt au premier point sûr, sans contrôle sauté ; diff propre, tout envoyé ; CI **verte** sur `65e36a0` (Tests, dont `test:bord-v3`, contrats IGN et Open-Meteo).

## Prochaine action

Reprendre la phase 10 au reste n° 1 (Carte et barre d'onglets ; Home et fiche faits : `src/app/v3/main.jsx`), sans redemander le jeton : `npm run -s contexte -- 10`, puis cette section ; le paquet et `docs/specifications-v3/` (01, 04, 05) suffisent ; Design System : `src/design/v3/`, prototype 6.2 (`src/prototype-v3/`) comme référence visuelle. Arrêt à la fin de la phase 10 ; jamais de phase 11 sans son jeton ; jamais de fusion dans `main`.

- **Environnement** : le Playwright du dépôt attend Chromium 1194. Faire pointer `/opt/pw-browsers/chromium-1194/chrome-linux` et `chromium_headless_shell-1194/chrome-linux` vers les versions 1243 installées (`cp -rs`, et le lien `headless_shell`). `npm run -s verifier` dure plus de 10 min : le lancer en arrière-plan.

## Phase 9 (close)

Passes 1 à 4, revue et optimisation : faites, `STOP_REASON` aucun ; détail déplacé tel quel le 10 déc. 2026 dans `docs/continuite/HISTORIQUE-V3.md` (dernière section).

## Règle de passation (limite de crédits, référentiel § 3.6)

Dès qu'un avertissement de crédits, de quota ou de contexte apparaît, ou que le reste à faire risque de ne pas tenir : ne rien commencer de nouveau ; lister ce qui reste obligatoire dans la phase ; si la clôture complète tient, finir la phase (tests, red-team, documents, sauvegarde, rapport) puis s'arrêter ; sinon s'arrêter au premier point sûr, sans sauter de contrôle, phase `IN PROGRESS` ou `BLOCKED`. Avant l'arrêt : tout écrire sur disque, commit atomique sur la branche de phase (jamais `main`), et mettre à jour ce fichier avec `STOP_REASON: CREDIT_LIMIT`, la phase et son statut exact, la sous-tâche terminée, la sous-tâche en cours, les tâches restantes dans l'ordre, les fichiers touchés, la branche, le dernier commit, l'état du diff, les tests et leurs codes de sortie, les preuves, les décisions prises et attendues, les risques et la prochaine action exacte. Rapport de passation marqué `ARRÊT AUTOMATIQUE — LIMITE DE CRÉDITS`, avec `PHASE TERMINÉE` ou `PHASE NON TERMINÉE — REPRISE NÉCESSAIRE`. À la reprise (PT9-21, Félix, 4 déc. 2026) : `npm run -s contexte -- <phase>` et l'état Git réel, lecture par sections si besoin, puis reprendre la prochaine tâche non terminée de la même phase, sans redemander le jeton. Une nouvelle phase exige toujours son propre jeton.
