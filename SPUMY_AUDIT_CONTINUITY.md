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
| 10. Implémentation BORD | **IN PROGRESS** : reprise de conformité (Félix, 11 déc. 2026, 9 h 52 : « gros écarts » ; non validée), `docs/phases/PHASE-10-CONFORMITE.md`, sessions le 11 déc. à 19 h 01 et le 12 déc. à 0 h 01 ; avant : clôture du 10 déc. annoncée à tort | `docs/rapports/v3/PHASE-10.md` |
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

Statut : **IN PROGRESS, reprise de conformité** (Félix, 11 déc. 2026, 9 h 52 : « gros écarts entre la version 10 livrée et le cahier des charges ») : 38 exigences acceptées sur 80, 64 tests d'acceptation absents ; méthode et ordre : `docs/phases/PHASE-10-CONFORMITE.md`. Le rapport du 10 déc. est à refaire d'après le registre des écarts. Branche `claude/v3-phase-10-implementation-bord` (depuis `6e4246c`, phase 9), proposition n° 31 en brouillon vers la branche de la phase 9. Diff de travail : propre (tout est commité et envoyé).
- **Ouverture** (10 déc. 2026, 8 h 02) : ligne d'ouverture au journal (source : jeton du 4 déc., 12 h 03, PF-14) ; exception `cross-spawn` échue retirée.
- **Sous-tâches 1 à 6** (report des 21 points, moteur, contrats JSDoc, fiches, créneaux, météo) : faites ; détail dans `docs/continuite/HISTORIQUE-V3.md` (« Phase 10 — sous-tâches 1 à 6 »).
- **Sous-tâches 7 à 9, restes 2 et 1 (première partie)** (position, routage, présentation, journée, Open-Meteo, Home et fiche) : faits ; détail et contrôles dans `docs/continuite/HISTORIQUE-V3.md`.
- **Relance du 10 déc., 18 h 31** (session neuve) : reste 1 fait : Carte `src/app/v3/carte.jsx` (Plan IGN, pastilles de 48 px, groupes dépliés en liste, filtres et compteurs, bulle « jusqu'au poste »), barre et en-tête `nav.jsx` (UX-05, UX-08, OPS-04 : 7 pages de redirection dans `bord-v3/guides/`, V2 publiée intacte), `ecrans.jsx` (Météo, Journal, Profil, plein soleil : T-ACC-08 en partie) ; `tests/bord-v3.mjs` 79/79, commit `55bb48c`.
- **Clôture** (reprise de secours du 10 déc., 23 h 31) : PF-23 posé (relais `scripts/relais-vigilance/`, lecture `src/core/meteo/vigilance.js`, déploiement : action de Félix) ; preuves des exigences reliées, 33 acceptées et 8 écarts écrits (POS-03, SPOT-05 : 11 ; REC-09, MAP-09, UX-09 : 12 ; SEC-05, SPOT-06, BAT-03 : 13) ; K-29 inscrit ; rapport en 14 parties ; contrôle de clôture des pare-feux 2 374/2 374.
- **Décisions prises par Claude, à dire à Félix dans le rapport** (valeurs HYPOTHÈSE déléguées, aucune règle de sécurité assouplie) : Cotentin de mars à mai à 30 en « preuves des règles » ; points BATEAU redistribués au prorata ; novembre de l'abri à 0,925 ; convention de l'azimut de côte (D4) ; rafales connues en partie : la plus forte compte aussi ; application BORD à part dans `bord-v3/` (bascule : décision de Félix) ; météo des spots à 90 min estimées au plus.
- **Ajouts de Félix (7 et 10 déc.)** : faits (`docs/phases/PHASE-10-AJOUTS-FELIX.md`, « Résultats ») : aide au grammage spécifiée (`09-AIDE-GRAMMAGE.md`, soumise à Félix) et mise en œuvre (BORD) ; Porte du Homet non intégré ; Pointe du Millier = `trenaouret` ; Pellay hors du dépôt.
- **Questions à Félix** (une à la fois, rapport § 12) : validation de la phase ; déploiement du relais ; `09-AIDE-GRAMMAGE.md` ; Pellay (publier ou garder privé).
- **Suite complète** (`npm run -s verifier`, sur `6bed409` plus le rapport) : 8/8 suites au vert, code 0 (npm test 678 s, accessibilité 0 violation, mise à jour 12/12, prototypes 244/244 et 227/227, marque 35/35, indicateurs sans recul) ; CI **verte** sur `d37e29d` (Tests, contrats IGN et Open-Meteo).

- **Publication** (Félix, 11 déc. 2026, « déverse la V3 dans main ») : proposition n° 32 fusionnée dans `main` (`d72ebde`), CI verte sur `222e2d9`, GitHub Pages déployé ; le site reste la V2 (reconstruite), la V3 BORD est à `/spumy/bord-v3/`. Retour arrière : `main` sur `v2-final`. Décisions du 11 déc. (1 h 08, 1 h 40) : Home à 5 cartes dont une très proche, non vérifiés à part ; carte sans « à vérifier », « ! » pour un danger avéré, dézoom au-delà d'1 h.

## Prochaine action

Reprise de conformité de la phase 10, en trois sessions : construction le 11 déc. à 19 h 01 (suite à 0 h 01), contrôle le 12 déc. à 5 h 01, correction à 10 h 01 (suite à 15 h 01). Suivre `docs/phases/PHASE-10-CONFORMITE.md`, dont « Icône d'application » (symbole sur marine, Félix 11 déc. 10 h 24) et « Couverture des spots » (Félix 11 déc. 10 h 28). Pour la couverture : la collecte CI des positions d'Étel, du Berchis, de Penvins et de l'Arcouest est demandée sur la proposition n° 31 ; registre `data/spots/couverture-v3.json`, pare-feu PF-51. Jamais de phase 11 sans son jeton « APPROVED — PROCEED TO PHASE 11 » ; jamais de fusion dans `main`. Si Félix donne l'adresse du relais : l'écrire dans `RELAIS` (`src/core/meteo/vigilance.js`), vérifier la première vraie réponse, relancer les tests.

- **Environnement** : le Playwright du dépôt attend Chromium 1194. Faire pointer `/opt/pw-browsers/chromium-1194/chrome-linux` et `chromium_headless_shell-1194/chrome-linux` vers les versions 1243 installées (`cp -rs`, et le lien `headless_shell`). `npm run -s verifier` dure plus de 10 min : le lancer en arrière-plan.

## Phase 9 (close)

Passes 1 à 4, revue et optimisation : faites, `STOP_REASON` aucun ; détail déplacé tel quel le 10 déc. 2026 dans `docs/continuite/HISTORIQUE-V3.md` (dernière section).

## Règle de passation (limite de crédits, référentiel § 3.6)

Dès qu'un avertissement de crédits, de quota ou de contexte apparaît, ou que le reste à faire risque de ne pas tenir : ne rien commencer de nouveau ; lister ce qui reste obligatoire dans la phase ; si la clôture complète tient, finir la phase (tests, red-team, documents, sauvegarde, rapport) puis s'arrêter ; sinon s'arrêter au premier point sûr, sans sauter de contrôle, phase `IN PROGRESS` ou `BLOCKED`. Avant l'arrêt : tout écrire sur disque, commit atomique sur la branche de phase (jamais `main`), et mettre à jour ce fichier avec `STOP_REASON: CREDIT_LIMIT`, la phase et son statut exact, la sous-tâche terminée, la sous-tâche en cours, les tâches restantes dans l'ordre, les fichiers touchés, la branche, le dernier commit, l'état du diff, les tests et leurs codes de sortie, les preuves, les décisions prises et attendues, les risques et la prochaine action exacte. Rapport de passation marqué `ARRÊT AUTOMATIQUE — LIMITE DE CRÉDITS`, avec `PHASE TERMINÉE` ou `PHASE NON TERMINÉE — REPRISE NÉCESSAIRE`. À la reprise (PT9-21, Félix, 4 déc. 2026) : `npm run -s contexte -- <phase>` et l'état Git réel, lecture par sections si besoin, puis reprendre la prochaine tâche non terminée de la même phase, sans redemander le jeton. Une nouvelle phase exige toujours son propre jeton.
