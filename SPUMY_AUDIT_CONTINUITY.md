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
- **Sous-tâche 2, moteur BORD V3** : fait. `src/bord/v3/` (parametres, favorabilite, securite une règle par fonction, confiance avec la table PT9-09 et la deuxième dimension, classement une fonction par étape, index) ; `tests/moteur-bord-v3.mjs` 102/102 (T-MOT-01 à 08, 10, 12 à 20, T-SEC-01 à 03, SEC-02, RTE-01), couverture c8 99,7 % des instructions, 86,7 % des branches ; branché dans `npm test` et la CI ; complexité mesurée (aucune fonction au-delà de 15) ; le moteur V2 publié n'est pas touché.
- **Sous-tâche 3, contrats JSDoc** : faite. `src/bord/v3/types.js` et annotations ; `src/bord/v3/**` dans `npm run typecheck` (PF-32, V3-020) : code 0.
- **Sous-tâche 4, lecture des fiches V3** : faite. `src/bord/v3/fiche.js` (correspondance écrite au document 06 § 2) ; testée sur les 98 fiches : 66 spots V2 lus, aucune rubrique INCONNUE devinée, aucun azimut deviné ; T-MOT-07 sur fiches réelles (Top vide, AP-09 (a), comme la phase 8) ; `tests/moteur-bord-v3.mjs` 111/111 ; déclencheur « régime déduit » (domaine 80, règle de 01-CONTRAT reprise) ajouté à la table.
- **Sous-tâche 5, créneaux du jour** : faite. Marée et soleil sortis de la configuration de guide (`src/core/maree.js`, `src/core/soleil.js` ; `tide.js` et `core.js` gardent les mêmes exports pour la V2 : unitaires des 7 guides verts) ; registre `data/maree/ports.json` ; `src/bord/v3/creneaux.js` : mêmes fenêtres et coefficients que la V2 (198 comparaisons) ; fichiers publiés reconstruits (empreinte seule).
- **Sous-tâche 6, météo du créneau et journée** : faite. `src/bord/v3/meteo.js` (réponses Open-Meteo par modèle et marine → entrées : vent moyen, rafales heure par heure des deux modèles, accord, houle seulement si la maille est à 15 km au plus, eau à 30 km, âge depuis la récupération, couverture du créneau) ; rafales connues en partie : la plus forte compte aussi ; `evaluerJournee` (fiche + marée + météo) ; `tests/moteur-bord-v3.mjs` 131/131 ; e2e V2 847/847 après le déplacement de la marée (code 0).
- **Sous-tâche 7, position et routage** : faite. `src/core/position/position.js` (DEVICE et MANUAL, 9 états, puce, clé de cache à 100 m, coordonnées collées) ; `src/core/routage/routage.js` (isochrone, marge de 3 km, estimation marquée, « jusqu'au poste ») et `ign.js` (délais, un seul nouvel essai, Retry-After ≤ 10 s, quota, annulation, 4 appels/s) ; `tests/services-v3.mjs` 32/32 (un défaut de Retry-After trouvé par le test et corrigé) ; PF-21 et PF-35 (v3) passés « contrôlé ».
- **Restes, dans l'ordre** : intégration aux écrans (Home : éléments de base, hors ligne ; Carte ; fiche) avec le Design System validé ; tests BATEAU (T-BAT-09 à 12) sans casser le BATEAU ; T-KPI-01 ; épreuve V-10 (T-MOT-20) ; rapport PHASE-10.md ; `npm run -s verifier` puis CI.
- **STOP_REASON** : aucun.

## Prochaine action

**Phase 10, Implémentation BORD** (jeton de Félix, 4 déc. 2026, 12 h 03) : tâches déplacées sur le compte le 4 déc. au jeudi 10 déc. 2026, 8 h 01 (lancement) et 13 h 01 (relance), en sessions neuves. Premier travail : reporter dans les spécifications et leurs tests les points tranchés par Félix le 4 déc. à 19 h 00 (`docs/phases/DECISIONS-2026-12-04-POINTS-PHASE-9.md`). Branche `claude/v3-phase-10-implementation-bord` partie de `claude/v3-phase-09-specifications-finales` (validée), proposition en brouillon vers elle. Entrée : `npm run -s contexte -- 10`, puis rapport de la phase 9 (§ 12 et § 13) et spécifications `docs/specifications-v3/`. Le moteur dans `src/` peut désormais changer, selon les spécifications validées ; le mode BATEAU ne doit jamais être cassé, masqué ni dégradé ; aucun spot V2 supprimé. Les 21 points du § 12 de la phase 9 sont tous tranchés (4 déc. à 19 h 00 et 5 déc. à 10 h 29). Dérogation au délai de 7 jours étendue à la phase 10 pour `cross-spawn` seulement (Félix, 4 déc., 12 h 01). Arrêt à la fin de la phase 10 ; jamais de phase 11 sans son jeton ; jamais de fusion dans `main`.

- **Environnement** : le Playwright du dépôt attend Chromium 1194. Faire pointer `/opt/pw-browsers/chromium-1194/chrome-linux` et `chromium_headless_shell-1194/chrome-linux` vers les versions 1243 installées (`cp -rs`, et le lien `headless_shell`). `npm run -s verifier` dure plus de 10 min : le lancer en arrière-plan.

## Phase 9 (close)

Passes 1 à 4, revue et optimisation : faites, `STOP_REASON` aucun ; détail déplacé tel quel le 10 déc. 2026 dans `docs/continuite/HISTORIQUE-V3.md` (dernière section).

## Règle de passation (limite de crédits, référentiel § 3.6)

Dès qu'un avertissement de crédits, de quota ou de contexte apparaît, ou que le reste à faire risque de ne pas tenir : ne rien commencer de nouveau ; lister ce qui reste obligatoire dans la phase ; si la clôture complète tient, finir la phase (tests, red-team, documents, sauvegarde, rapport) puis s'arrêter ; sinon s'arrêter au premier point sûr, sans sauter de contrôle, phase `IN PROGRESS` ou `BLOCKED`. Avant l'arrêt : tout écrire sur disque, commit atomique sur la branche de phase (jamais `main`), et mettre à jour ce fichier avec `STOP_REASON: CREDIT_LIMIT`, la phase et son statut exact, la sous-tâche terminée, la sous-tâche en cours, les tâches restantes dans l'ordre, les fichiers touchés, la branche, le dernier commit, l'état du diff, les tests et leurs codes de sortie, les preuves, les décisions prises et attendues, les risques et la prochaine action exacte. Rapport de passation marqué `ARRÊT AUTOMATIQUE — LIMITE DE CRÉDITS`, avec `PHASE TERMINÉE` ou `PHASE NON TERMINÉE — REPRISE NÉCESSAIRE`. À la reprise (PT9-21, Félix, 4 déc. 2026) : `npm run -s contexte -- <phase>` et l'état Git réel, lecture par sections si besoin, puis reprendre la prochaine tâche non terminée de la même phase, sans redemander le jeton. Une nouvelle phase exige toujours son propre jeton.
