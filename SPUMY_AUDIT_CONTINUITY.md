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
- **Avant la reprise** (10 déc.) : détail déplacé dans `docs/continuite/HISTORIQUE-V3.md`.
- **Conformité — session 1 (construction, 11 déc. 2026, 19 h 01 ; commits `af1d677` à `54396f6`)** :
  - registre des écarts généré : `node scripts/ecarts.mjs` → `docs/rapports/v3/PHASE-10-ECARTS.md` (82 exigences, 195 critères T- et AC-, écrans) ; `--executer` lance chaque suite citée et garde son code (`PHASE-10-RESULTATS.json`, valable sur l'arbre où il a été obtenu, sinon « à relancer ») ; `--cloture` dit ce qui manque ;
  - clôture renforcée (PF-46, PF-52, critère 13) dans `tests/pare-feux.mjs` : phase close seulement si validée par Félix dans le tableau ci-dessus ; rapport « terminée » ou « soumise » → contrôle de clôture complet ; décisions de Félix testées (`data/specifications-v3/decisions-testees.json`) ; sabotage : 6 essais de plus (62/62 avant ces essais) ;
  - périmètre : `data/specifications-v3/perimetre-phase-10.json` (BATEAU, STOCKAGE-13, HUMAIN, HÉBERGEMENT : bloquants jusqu'au report daté de Félix) ; question 1 posée à Félix : report BATEAU en phase 13 (réponse attendue) ;
  - comparaison écran par écran : `scripts/captures-v3.mjs` (captures dans `docs/rapports/v3/captures-phase-10/`) ; 12 écarts relevés, 8 ouverts : Carte (groupes à 320 et 390 px, typologie du terrain), Météo (carte du vent, panneau « Comment la météo a pesé »), Journal (absent), Profil (pêcheur, thème, photo, Mes données), Fiche (photo, pression, lune, Leurres conseillés), Home (photo choisie dans Profil), ajout d'un spot ;
  - construit, chacun avec son test : icône « symbole sur marine » et manifeste V3 (critère 11 ; `tests/brand.py` 48/48) ; hors ligne signalé sur chaque écran avec l'heure des données, au-delà de 12 h « prévision trop ancienne » ; sécurité au premier écran de la fiche ; fiche complète (courbe de marée, indicateurs sourcés, marée et fenêtres, approche, stratégie, « Pourquoi ? » dans l'ordre du contrat, réglementation, sources ; textes des fiches sans terme interdit, `texteFiche`) ; jours Aujourd'hui · Demain · 7 jours (prévision à 7 jours), mode actif marqué, haut de Home fixe ; noms des spots sur la Carte ; comparaison de deux spots ; SEC-02, SEC-04, REC-03, REC-06, REC-09 acceptées ;
  - contrôles (codes 0) : bord-v3 134/134, présentation 60/60, journée 26/26, services 68/68, contrat 28/28, pare-feux 2 421/2 421, sabotage 62/62 ; registre exécuté sur `3fdc4d7` (16 suites vertes) : 46 exigences acceptées sur 82, 72 critères verts sur 195, 7 écarts d'écran ouverts ; Profil (pêcheur, thème, photo) fait ; `npm run -s verifier` à lancer avant le contrôle.

- **Publication** (Félix, 11 déc. 2026, « déverse la V3 dans main ») : proposition n° 32 fusionnée dans `main` (`d72ebde`), CI verte sur `222e2d9`, GitHub Pages déployé ; le site reste la V2 (reconstruite), la V3 BORD est à `/spumy/bord-v3/`. Retour arrière : `main` sur `v2-final`. Décisions du 11 déc. (1 h 08, 1 h 40) : Home à 5 cartes dont une très proche, non vérifiés à part ; carte sans « à vérifier », « ! » pour un danger avéré, dézoom au-delà d'1 h.

## Prochaine action

Reprise de conformité de la phase 10 (`docs/phases/PHASE-10-CONFORMITE.md`). **Session 1 (construction) inachevée** : la reprise du 12 déc. à 0 h 01 la continue, dans l'ordre de la méthode (point 5), sans rien refaire : (1) Météo en carte avec couche de vent animée (MET-01, MET-03 à MET-05, T-MET-02, T-MET-03, T-ACC-04) ; (2) Journal BORD (JRN-01 à JRN-06, T-JRN-01 à 06, T-AJ-01 à 13 écrits) ; (3) Leurres conseillés génériques sans boîte (SPOT-05, T-LEU-01 à 04) ; (4) ajout d'un spot privé (SPOT-06, T-SPOT-01) ; (5) Profil (PRO-01, PRO-03, T-PRO-01, Mes données T-EXP-02) ; (6) hors ligne et stockage (OFF-02, T-OFF-02) ; (7) accessibilité T-ACC-01 à 06 et budgets T-PERF ; (8) T-MOT-09, T-MOT-11 ; puis couverture des spots (critère 12) ; à chaque lot : `node scripts/ecarts.mjs`, et `--executer` (dans une copie de travail, 15 min) avant la fin. Questions à Félix : une à la fois. Question 1 tranchée le 11 déc. à 20 h 34 : le mode BATEAU est reporté en phase 12 (22 identifiants, `perimetre-phase-10.json`, « reports »). La synchronisation, l'essai d'utilisation et les réglages de l'hébergeur ne sont pas reportés : la confirmation de Félix est demandée. Le registre est régénéré, mais ses résultats sont « à relancer », car l'arbre des sources a changé : relancer `node scripts/ecarts.mjs --executer` d'abord. Rien n'est publié ; jamais de phase 11 ; jamais de fusion dans `main`.

- **Environnement** : le Playwright du dépôt attend Chromium 1194. Faire pointer `/opt/pw-browsers/chromium-1194/chrome-linux` et `chromium_headless_shell-1194/chrome-linux` vers les versions 1243 installées (`cp -rs`, et le lien `headless_shell`). `npm run -s verifier` dure plus de 10 min : le lancer en arrière-plan.

## Phase 9 (close)

Passes 1 à 4, revue et optimisation : faites, `STOP_REASON` aucun ; détail déplacé tel quel le 10 déc. 2026 dans `docs/continuite/HISTORIQUE-V3.md` (dernière section).

## Règle de passation (limite de crédits, référentiel § 3.6)

Dès qu'un avertissement de crédits, de quota ou de contexte apparaît, ou que le reste à faire risque de ne pas tenir : ne rien commencer de nouveau ; lister ce qui reste obligatoire dans la phase ; si la clôture complète tient, finir la phase (tests, red-team, documents, sauvegarde, rapport) puis s'arrêter ; sinon s'arrêter au premier point sûr, sans sauter de contrôle, phase `IN PROGRESS` ou `BLOCKED`. Avant l'arrêt : tout écrire sur disque, commit atomique sur la branche de phase (jamais `main`), et mettre à jour ce fichier avec `STOP_REASON: CREDIT_LIMIT`, la phase et son statut exact, la sous-tâche terminée, la sous-tâche en cours, les tâches restantes dans l'ordre, les fichiers touchés, la branche, le dernier commit, l'état du diff, les tests et leurs codes de sortie, les preuves, les décisions prises et attendues, les risques et la prochaine action exacte. Rapport de passation marqué `ARRÊT AUTOMATIQUE — LIMITE DE CRÉDITS`, avec `PHASE TERMINÉE` ou `PHASE NON TERMINÉE — REPRISE NÉCESSAIRE`. À la reprise (PT9-21, Félix, 4 déc. 2026) : `npm run -s contexte -- <phase>` et l'état Git réel, lecture par sections si besoin, puis reprendre la prochaine tâche non terminée de la même phase, sans redemander le jeton. Une nouvelle phase exige toujours son propre jeton.
