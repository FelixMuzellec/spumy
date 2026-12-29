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
| 11. Stabilisation et validation BORD | IN PROGRESS (jeton du 26 déc. 2026, 1 h 25 ; ouverte le 28 déc. 2026, 18 h 51 ; session 3 sur 4 finie (contrôle séparé) ; **Étape : correction**) | `docs/phases/PHASE-11-PERIMETRE.md` |
| 12 à 15 | NOT STARTED ; jamais de phase 12 sans son propre jeton | — |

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
- **Échéances écrites** : 9 écarts d'exigences (`docs/regles/EXIGENCES.md`) ; plus aucune exception au délai de 7 jours : celle de `cross-spawn@7.1.2` est échue le 6 déc. et retirée le 10 déc. (`tests/pare-feux/failles-acceptees.json`, contrôle des bibliothèques sans exception : PASS) ; pare-feux, exigences et indicateurs prévus ## Phase 11 — avancement

Branche `claude/v3-phase-11-stabilisation-bord` (depuis `c49a196`, branche de la phase 10, laissée telle quelle). Périmètre écrit : `docs/phases/PHASE-11-PERIMETRE.md` (points P11-…, chacun avec ses T- et AC- et son test) ; registre : `node scripts/ecarts.mjs --phase 11` (`data/specifications-v3/perimetre-phase-11.json`). Quatre sessions (Félix, 26 déc. 2026, 12 h 19 ; 28 déc., 18 h 34) : 28 déc. 18 h 51 et 23 h 51 construction ; 29 déc. 4 h 51 contrôle séparé (audit final rigoureux, exigence de Félix) ; 9 h 51 corrections et envoi. Pas une de plus sans écrire à Félix.

- **Session 1 (28 déc. 2026, 18 h 51)** : journal, périmètre et registre ; P11-POS construit (remplacé en session 2 par la version publiée) ; P11-PERF-POS posé à Félix. Détail déplacé tel quel : `docs/continuite/HISTORIQUE-V3.md` (« Phase 11, session 1 »).
- Pare-feux : seule la clôture de la phase 10 est rouge, parce que les sources ont changé depuis son registre (attendu : réexécuter `node scripts/ecarts.mjs --phase 10 --executer`, puis `--phase 11 --executer`, environ 22 min chacun, machine au repos, une fois tout commité).

- **Suite de la session 1, avec Félix (28 déc., 21 h 28 à 22 h)** : « Fais ce qui est recommandé », « Objectif à 4 s » (P11-PERF-POS) ; détail dans l'historique.

- **Session 2 (28-29 déc. 2026, 23 h 51 à 3 h environ, construction)** : **fusion de `main`** (#36 à #38, corrections publiées du 26 et 27 déc., absentes de la branche ; commit `6858720`) ; position à l'ouverture : version publiée (#38) gardée (Félix, 29 déc. 2026, 2 h 00, « La version top tier », lu comme la recommandation ; journal), question « Partir de ta position ? » et `mode-position.js` retirés, `tests/position-v3.mjs` réécrit (68/68). Construit, chacun avec son test qui échoue sans lui (essai fait) : P11-PERF-POS (Météo avec position : blocage 61 à 108 ms, `perf-v3` 51/51), P11-R1 et P11-R2 (`carte.jsx`), P11-R3 (`journal.js`), P11-R4 et P11-RT (`scripts/mutation-moteur.mjs` : 40 règles, 100 % repérées, trois trous comblés dans `tests/moteur-bord-v3.mjs` ; K-04 92,12 %, K-06 tenu ; PF-45 v3 en contrôle), P11-MC (`tests/monte-carlo-v3.mjs`), P11-FIX (`tests/fixture-v3.mjs`), P11-L2 (`docs/rapports/v3/PHASE-11-NON-REGRESSION-BATEAU.md`). P11-POS-a examiné (lecture avancée retirée : Home à 527 Ko ; la copie hors ligne garde les écrans, contrôle sans geste). Suites exécutées sur la dernière construction (codes 0) : `position-v3` 68/68, `recette-v3` 44/44, `acces-v3` 127/127, `perf-v3` 51/51, `e2e` 847/847, `upgrade` 12/12, nœud : moteur 222, journée 64, journal 77, services 118, présentation 111, Monte Carlo 5, fixture 5, étude 96, couches 0 écart ; `bord-v3` : blocs CT-92 (22/22), P11-R1/R2 (4/4), P11-POS-a (4/4) rejoués après correction, suite entière rejouée par le registre. Captures `--captures` faites hors du dépôt (à refaire pour Félix en session 4).

- **Session 3 (29 déc. 2026, 4 h 51 à 7 h environ, contrôle séparé)** : rapport `docs/rapports/v3/PHASE-11-CONTROLE.md` (0 bloquant, 8 majeurs CT-109 à CT-114, CT-122 et CT-123, 8 mineurs CT-107 bis, CT-115 à CT-121). Corrigés avec leur test : CT-107 bis (`16614b2`, CT-107 indépendant de la date), CT-115 (`b7166a8`, `f95e39c` : export, noms sans coordonnée), CT-116 (`1c35cc7` : P11-POS-a avec la position accordée d'avance) ; CT-122 en partie (`a1c0ccd` : sabotage 62/63, reste l'essai de K-04, périmé). Suites (codes 0) : `bord-v3` 601/601 à la date fixée et à la date du jour (29 déc.), moteur 222, journal 78, journée 64, services 118, Monte Carlo 5, fixture 5, mutation 40/40, `perf-v3` 51/51 ici (rouge en CI : CT-109). `e2e` 847/847, `upgrade` 12/12. Registre de la phase 11 exécuté une fois (`3be487d`) : 14 suites à 0 ; `pare-feux` rouge par le seul registre de la phase 10, `pare-feux-sabotage` par CT-122 ; 168/195 critères verts, 27 reportés, 0 écart d'écran. CI sur `9a12577` (run 52464363833) : `parcours (aujourdhui)` vert ; `perf-v3` de nouveau rouge (CT-109) et job `parcours (fixe)` coupé à 45 min (CT-123) ; registres à réexécuter. Captures hors du dépôt. Message à Félix (29 déc., vers 6 h 30) : une session de plus nécessaire ; question CT-114 (« accordée une fois » : « Redemander à chaque ouverture », recommandé, ou « Ne rien redemander »).

## Prochaine action

Session de 9 h 51 : **corrections** selon l'ordre du rapport de contrôle (`docs/rapports/v3/PHASE-11-CONTROLE.md`, « Ordre de correction proposé ») : CT-111 et CT-112 (sécurité affichée pendant la préparation de la journée), CT-122 (essai de K-04), CT-109, CT-110 et CT-123 (vitesse de Home en CI, heure fixée dans `perf-v3` et `captures-v3`, job de CI coupé à 45 min), CT-113 (export), CT-114 selon la réponse de Félix, puis mineurs. Ensuite, une seule fois, machine au repos : `node scripts/ecarts.mjs --phase 10 --executer`, puis `--phase 11 --executer` ; CI verte sur le dernier commit ; captures à heure fixée (téléphone et ordinateur, clair et foncé) envoyées à Félix ; rapport en 14 parties ; proposition en brouillon. Les corrections et la clôture ne tiennent pas dans une seule session : Félix prévenu (29 déc. 2026) ; une 5e session attend son accord.
Questions à Félix, une à la fois : CT-114 posée le 29 déc. 2026 (session 3) ; puis P11-Q1 à P11-Q3, non bloquantes (P11-BAT-POS tranchée : phase 12, 29 déc. 2026, 3 h 18).

**Sessions restantes** : 1 planifiée (9 h 51, corrections) ; une 5e nécessaire, soumise à l'accord de Félix (message du 29 déc. 2026, session 3). Rien d'autre n'est planifié.

- **Environnement** : `npm run -s environnement` en tête de session. Suites lourdes une à la fois (2 cœurs). `tests/contrat-ign.mjs` échoue ici (réseau) ; la CI le mesure.

epos ; `docs/phases/PHASE-10-SESSIONS.md`). `npm run -s verifier` dure plus de 10 min : en arrière-plan, jamais pendant qu'un relecteur utilise un navigateur.

## Phase 9 (close)

Passes 1 à 4, revue et optimisation : faites, `STOP_REASON` aucun ; détail déplacé tel quel le 10 déc. 2026 dans `docs/continuite/HISTORIQUE-V3.md` (dernière section).

## Règle de passation (limite de crédits, référentiel § 3.6)

Dès qu'un avertissement de crédits, de quota ou de contexte apparaît, ou que le reste à faire risque de ne pas tenir : ne rien commencer de nouveau ; lister ce qui reste obligatoire dans la phase ; si la clôture complète tient, finir la phase (tests, red-team, documents, sauvegarde, rapport) puis s'arrêter ; sinon s'arrêter au premier point sûr, sans sauter de contrôle, phase `IN PROGRESS` ou `BLOCKED`. Avant l'arrêt : tout écrire sur disque, commit atomique sur la branche de phase (jamais `main`), et mettre à jour ce fichier avec `STOP_REASON: CREDIT_LIMIT`, la phase et son statut exact, la sous-tâche terminée, la sous-tâche en cours, les tâches restantes dans l'ordre, les fichiers touchés, la branche, le dernier commit, l'état du diff, les tests et leurs codes de sortie, les preuves, les décisions prises et attendues, les risques et la prochaine action exacte. Rapport de passation marqué `ARRÊT AUTOMATIQUE — LIMITE DE CRÉDITS`, avec `PHASE TERMINÉE` ou `PHASE NON TERMINÉE — REPRISE NÉCESSAIRE`. À la reprise (PT9-21, Félix, 4 déc. 2026) : `npm run -s contexte -- <phase>` et l'état Git réel, lecture par sections si besoin, puis reprendre la prochaine tâche non terminée de la même phase, sans redemander le jeton. Une nouvelle phase exige toujours son propre jeton.
