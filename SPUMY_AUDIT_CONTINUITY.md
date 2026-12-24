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
| 10. Implémentation BORD | **IN PROGRESS** : reprise de conformité (Félix, 11 déc. 2026, 9 h 52 : « gros écarts » ; non validée), `docs/phases/PHASE-10-CONFORMITE.md`, sessions depuis le 11 déc. ; avant : clôture du 10 déc. annoncée à tort | `docs/rapports/v3/PHASE-10.md` |
| 11 à 15 | NOT STARTED ; jamais de phase 11 sans son propre jeton | — |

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
- **Échéances écrites** : 9 écarts d'exigences (`docs/regles/EXIGENCES.md`) ; plus aucune exception au délai de 7 jours : celle de `cross-spawn@7.1.2` est échue le 6 déc. et retirée le 10 déc. (`tests/pare-feux/failles-acceptees.json`, contrôle des bibliothèques sans exception : PASS) ; pare-feux, exigences et indicateurs prévus par phase (paquet de contexte).
- **Indicateurs des spots** : objectifs suivis, jamais au détriment des spots ; à défaut de sources, voie empirique (journal).

## Phase 10 — avancement

Statut : **IN PROGRESS, reprise de conformité** (Félix, 11 déc. 2026, 9 h 52 : « gros écarts entre la version 10 livrée et le cahier des charges ») : méthode et ordre : `docs/phases/PHASE-10-CONFORMITE.md`. Le rapport du 10 déc. est à refaire d'après le registre des écarts. Branche `claude/v3-phase-10-implementation-bord` (depuis `6e4246c`, phase 9), proposition n° 31 en brouillon vers la branche de la phase 9. Diff de travail : propre (tout est commité et envoyé).
- **Avant le 16 déc.** (10 et 11 déc.) : détail dans `docs/continuite/HISTORIQUE-V3.md`.
- **Sessions de fin n° 1 et n° 2 (construction, 16 déc.)** : construction terminée, 122 fiches ; détail dans `docs/continuite/HISTORIQUE-V3.md`.
- **Du 16 déc. (contrôle n° 1) au 18 déc. vers 1 h (contrôle n° 2 et correction de CT-32 à CT-51, sessions de fin n° 3 et n° 4)** : détail dans `docs/continuite/HISTORIQUE-V3.md`.
- **Sessions de fin n° 5 et n° 6 du 18 déc. 2026 (contrôle n° 3, correction de CT-54 à CT-74)** : détail dans `docs/continuite/HISTORIQUE-V3.md`.

- **Session de fin n° 7 du 18 déc. 2026 (contrôle n° 4, 14 h 01)** : aucune source modifiée ; code audité `1d71595` ; **CI rouge depuis `9ed2c5f`** (plantage de `bord-v3` en CI, CT-75) ; suite complète (7 sur 8) et registre exécutés (31 exigences sur 82, 88 critères sur 195, chute due à deux preuves qui dépendent de l'heure, CT-76 et CT-77 ; 0 écart d'écran) ; captures `controle4-*` ; deux relectures séparées contre-vérifiées ; 0 bloquant, 7 majeurs (CT-75 à CT-81), 9 mineurs (CT-82 à CT-90), 1 point à soumettre à Félix (Carte l'après-midi avant un coup de vent). Rapport en tête de `docs/rapports/v3/PHASE-10-CONTROLE.md`.

- **Session de correction du 24 déc. 2026 (8 h 01, reprise n° 1 sur 3)** : CT-75 à CT-90 traités, chacun avec un test (CT-86 en partie : boutons au premier écran, légende et pied en faisant défiler, mesuré) ; heure du passage fixée dans les suites d'écran (`tests/heure-v3.mjs`) ; trouvés et corrigés en route : bascule Shore / Offshore à 44 px, photo du haut de Home trop petite (T-PERF-07), fiche et journée trop bloquantes (T-PERF-04). Commits `b50760b` à `390f483` ; **CI verte sur `a02e4f6`** (5 sur 5) ; registre exécuté : 72 exigences sur 82, 168 critères sur 195, 0 écart d'écran (`contrat-ign` réseau, `upgrade` une fois lent, vert seul et en CI) ; `bord-v3` vert la nuit, le matin et le soir ; réponses et restes dans `PHASE-10-CONTROLE.md` (« Réponses (session de correction, 24 déc. 2026) »). Question du Loc'h reposée à Félix le 24 déc. vers 8 h 05.

- **Publication** (Félix, 11 déc. 2026, « déverse la V3 dans main ») : proposition n° 32 fusionnée dans `main` (`d72ebde`), CI verte sur `222e2d9`, GitHub Pages déployé ; le site reste la V2 (reconstruite), la V3 BORD est à `/spumy/bord-v3/`. Retour arrière : `main` sur `v2-final`. Décisions du 11 déc. (1 h 08, 1 h 40) : Home à 5 cartes dont une très proche, non vérifiés à part ; carte sans « à vérifier », « ! » pour un danger avéré, dézoom au-delà d'1 h.

## Prochaine action

Suite : 24 déc. à 18 h 01. Étape : correction (`docs/phases/PHASE-10-SESSIONS.md`). Contrôle n° 5 (24 déc., 13 h 01, code audité `7979910`) : 0 bloquant, 7 majeurs, 8 mineurs, en tête de `docs/rapports/v3/PHASE-10-CONTROLE.md`. Puis, à la demande de Félix (14 h 45, journal : petit téléphone, moins d'éléments), CT-91, CT-92, CT-94, CT-95, CT-106 corrigés (320 × 568, 375 × 667, paysage, texte doublé) et relus deux fois par un agent séparé. Restent : CT-93 (export), CT-96 (T-PERF-07 sans `figer`), CT-105 (`test:upgrade` en CI), mineurs CT-97 à CT-104, CT-107, CT-108. Suites d'écran sur `39928d7` : `bord-v3` 520/520, `acces-v3`, `recette-v3`, `perf-v3` vertes ; CI rouge sur `0f895b2` (CT-92 en paysage et bulle de 390 × 844 en tempête, polices de la CI) : corrigé ensuite (paysage : bulle de bord à bord), essai ciblé 24/24 et `acces-v3` verts ; **CI du dernier commit à vérifier en premier à 18 h 01** ; `bord-v3` complet à relancer. Registre exécuté sur le code audité (`e27b732`) : 76/82, 168/195, 0 écart ; à réexécuter une fois après les corrections. Si tout ne tient pas : écrire à Félix ce qui reste, sans planifier (18 déc., 23 h 01).
1. **Décision de Félix à construire en premier à 18 h 01** (24 déc. 2026, vers 10 h 40, journal) : règles de sécurité communes sur la journée entière pour un spot sans horaire de marée (anse du Loc'h), avec test et relecture par un agent séparé.
2. **Questions à Félix, une à la fois** (non bloquantes) : chevrons de la barre d'onglets (CT-68) tranchée le 24 déc. vers 14 h 02 (repères, journal) ; prochaine, pas avant le 25 déc. : la Carte l'après-midi avant un coup de vent (contrôle n° 4, « À décider par Félix ») ; puis ouvrir la bulle d'un spot groupé en quatre touchers (AC-UX-10).
3. Heure des suites d'écran : fixée par `tests/heure-v3.mjs` ; `SPUMY_HEURE=AAAA-MM-JJTHH:MM:SSZ` pour un autre instant ; `perf-v3` à l'heure réelle (l'horloge simulée efface la mesure du premier affichage). Suites lourdes une à la fois : lancées ensemble sur 2 cœurs, des tests de carte échouent au hasard.
4. Après un changement de source ou de données : `node scripts/ecarts.mjs`, puis `--executer` dans le dépôt une fois tout commité (environ 22 min, machine au repos ; l'empreinte compte `data/`), jamais avec un `node_modules` en lien. `tests/contrat-ign.mjs` échoue ici : le réseau de la session refuse l'IGN ; la CI le mesure.
Rien publié ; ni phase 11, ni fusion dans `main`.

**Planification** : sessions du 24 déc. à 13 h 01 et 18 h 01 planifiées par Félix (18 déc. 2026, 23 h 01 : trois sessions, pas une de plus sans lui écrire).

- **Environnement** : `npm run -s environnement` en tête de session (navigateur attendu relié et lancé, IGN, machine au repos ; `docs/phases/PHASE-10-SESSIONS.md`). `npm run -s verifier` dure plus de 10 min : en arrière-plan, jamais pendant qu'un relecteur utilise un navigateur.

## Phase 9 (close)

Passes 1 à 4, revue et optimisation : faites, `STOP_REASON` aucun ; détail déplacé tel quel le 10 déc. 2026 dans `docs/continuite/HISTORIQUE-V3.md` (dernière section).

## Règle de passation (limite de crédits, référentiel § 3.6)

Dès qu'un avertissement de crédits, de quota ou de contexte apparaît, ou que le reste à faire risque de ne pas tenir : ne rien commencer de nouveau ; lister ce qui reste obligatoire dans la phase ; si la clôture complète tient, finir la phase (tests, red-team, documents, sauvegarde, rapport) puis s'arrêter ; sinon s'arrêter au premier point sûr, sans sauter de contrôle, phase `IN PROGRESS` ou `BLOCKED`. Avant l'arrêt : tout écrire sur disque, commit atomique sur la branche de phase (jamais `main`), et mettre à jour ce fichier avec `STOP_REASON: CREDIT_LIMIT`, la phase et son statut exact, la sous-tâche terminée, la sous-tâche en cours, les tâches restantes dans l'ordre, les fichiers touchés, la branche, le dernier commit, l'état du diff, les tests et leurs codes de sortie, les preuves, les décisions prises et attendues, les risques et la prochaine action exacte. Rapport de passation marqué `ARRÊT AUTOMATIQUE — LIMITE DE CRÉDITS`, avec `PHASE TERMINÉE` ou `PHASE NON TERMINÉE — REPRISE NÉCESSAIRE`. À la reprise (PT9-21, Félix, 4 déc. 2026) : `npm run -s contexte -- <phase>` et l'état Git réel, lecture par sections si besoin, puis reprendre la prochaine tâche non terminée de la même phase, sans redemander le jeton. Une nouvelle phase exige toujours son propre jeton.
