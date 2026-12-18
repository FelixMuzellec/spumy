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
- **Conformité — session de fin n° 3 (contrôle, 16 déc. 2026, 22 h 05)** : aucune source de l'application modifiée ; suite complète, registre exécuté, captures claires et foncées, deux relectures séparées contre-vérifiées ; rapport de contrôle écrit, 10 écarts d'écran ouverts au registre.

- **Sessions de fin du 17 déc. 2026, n° 1 et n° 2 (correction)** : CT-01 à CT-31 corrigés ; décisions de Félix du 17 déc. appliquées (10 h 02, 10 h 14, 10 h 30, 10 h 34, 11 h 06, 13 h 47) ; 10 h 02 avec une limite à 320 px, dite au rapport. Registre : 0 écart d'écran ouvert.
- **Session de fin n° 3 du 17 déc. 2026 (contrôle n° 2, 18 h 01)** : aucune source modifiée ; suite complète 8 sur 8, registre exécuté (76 exigences sur 82, 168 critères sur 195), captures refaites, deux relectures séparées contre-vérifiées ; 2 bloquants, 6 majeurs, 1 point à décider, 12 mineurs ; 5 écarts d'écran ouverts.
- **Session de fin n° 4 du 17 déc. 2026 (correction, 23 h 01)** : CT-32 à CT-51 corrigés, chacun avec un test qui échoue sans lui ; Tatihou (accès à basse mer, coefficient > 70, trois sources) ; relecture séparée par deux agents (moteur, écrans) : 1 reste bloquant et 6 majeurs trouvés, corrigés et testés ; 0 écart d'écran ouvert ; réponses dans `PHASE-10-CONTROLE.md` (« Réponses (session de fin n° 4) ») ; captures `correction2-clair-*` et `correction2-sombre-*`. Registre exécuté le 18 déc. vers 0 h 40 (75 exigences sur 82, 168 critères sur 195, le reste reporté par Félix ou hors BORD ; 0 écart d'écran) ; à refaire au contrôle n° 3, des sources ayant changé ensuite (zones de toucher de la Carte à 320 px, vues en CI). Question posée à Félix le 18 déc. 2026 vers 1 h (spot sans horaire de marée par tempête), sans réponse à la fin de la session.
- **Session de fin n° 5 du 18 déc. 2026 (contrôle n° 3, 4 h 01)** : aucune source modifiée ; code audité `874f0bf` (CI verte, 8 sur 8) ; suite complète et registre exécutés (76 exigences sur 82, 168 critères sur 195), captures `controle3-*`, deux relectures séparées ; 0 bloquant, 7 majeurs (CT-54 à CT-59, CT-74), 14 mineurs (CT-60 à CT-73) ; 6 écarts d'écran ouverts au registre. Rapport en tête de `docs/rapports/v3/PHASE-10-CONTROLE.md`.

- **Session de fin n° 6 du 18 déc. 2026 (correction, 9 h 01)** : en cours. Corrigés, chacun avec un test qui échoue sans lui : CT-54 et CT-55 (`b03752c`), CT-57 (`bd1b6fc`), CT-59 (`8ebbddf`), CT-58 (`9a31e08`), CT-74 (`1176a04`), CT-56 (`3fd9f0e`), CT-60 à CT-67 (`4ae6009` à `b09be42`), CT-68 (`76d4e48`), CT-69 et CT-70 (`a947565`), CT-71 (`a56745c`). Suivants : CT-72, CT-73, puis vérification séparée.

- **Publication** (Félix, 11 déc. 2026, « déverse la V3 dans main ») : proposition n° 32 fusionnée dans `main` (`d72ebde`), CI verte sur `222e2d9`, GitHub Pages déployé ; le site reste la V2 (reconstruite), la V3 BORD est à `/spumy/bord-v3/`. Retour arrière : `main` sur `v2-final`. Décisions du 11 déc. (1 h 08, 1 h 40) : Home à 5 cartes dont une très proche, non vérifiés à part ; carte sans « à vérifier », « ! » pour un danger avéré, dézoom au-delà d'1 h.

## Prochaine action

Étape : correction (`docs/phases/PHASE-10-SESSIONS.md`). Contrôle n° 3 fait (session de fin n° 5, 18 déc. 2026, 4 h 01) : 7 majeurs et 14 mineurs, 6 écarts d'écran ouverts. Ordre restant (estimation INFÉRÉE : 1 session de correction, 1 de vérification séparée, puis la soumission) :
1. **Correction**, dans l'ordre du rapport (« Ordre de correction proposé ») : CT-54 et CT-55 (groupes hors ligne en tempête : aucun danger ni spot caché), CT-59 et CT-57, CT-58 et CT-74 (fiche à 2 528 ms en CI), CT-56 avec T-ACC-03 étendu à 1 280 px, puis les mineurs CT-60 à CT-73 (dont CT-73 : rendre MAP-03 stable). Chaque correction avec un test qui échoue sans elle, en clair et en foncé ; fermer chaque écart du registre avec son test.
2. **Vérification séparée** des corrections par une session ou un agent qui ne les a pas faites.
3. **Questions à Félix, une à la fois** (non bloquantes) : posée le 18 déc. 2026 vers 1 h, en attente : règles météo sur la journée entière pour un spot sans horaire de marée (anse du Loc'h) ; recommandation : oui ; ensuite : ouvrir la bulle d'un spot groupé en quatre touchers (AC-UX-10, lecture du critère).
4. Soumission : `PHASE-10.md` refait d'après le registre (`node scripts/ecarts.mjs --cloture`), captures envoyées à Félix, proposition vers `main` en brouillon, jamais fusionnée.
5. Après un changement de source ou de données : `node scripts/ecarts.mjs`, puis `--executer` dans le dépôt une fois tout commité (environ 17 min, machine au repos ; l'empreinte compte `data/`), jamais avec un `node_modules` en lien. `tests/contrat-ign.mjs` échoue ici : le réseau de la session refuse l'IGN ; la CI le mesure. Pas de suite complète pendant qu'un relecteur utilise un navigateur (sabotage en échec une fois ainsi).
Rien publié ; ni phase 11, ni fusion dans `main`.

- **Environnement** : le Playwright du dépôt attend Chromium 1194. Faire pointer `/opt/pw-browsers/chromium-1194/chrome-linux` et `chromium_headless_shell-1194/chrome-linux` vers les versions 1243 installées (`cp -rs`, puis un lien `headless_shell` vers `chrome-headless-shell`, pas vers le fichier de licence). `npm run -s verifier` dure plus de 10 min : le lancer en arrière-plan.

## Phase 9 (close)

Passes 1 à 4, revue et optimisation : faites, `STOP_REASON` aucun ; détail déplacé tel quel le 10 déc. 2026 dans `docs/continuite/HISTORIQUE-V3.md` (dernière section).

## Règle de passation (limite de crédits, référentiel § 3.6)

Dès qu'un avertissement de crédits, de quota ou de contexte apparaît, ou que le reste à faire risque de ne pas tenir : ne rien commencer de nouveau ; lister ce qui reste obligatoire dans la phase ; si la clôture complète tient, finir la phase (tests, red-team, documents, sauvegarde, rapport) puis s'arrêter ; sinon s'arrêter au premier point sûr, sans sauter de contrôle, phase `IN PROGRESS` ou `BLOCKED`. Avant l'arrêt : tout écrire sur disque, commit atomique sur la branche de phase (jamais `main`), et mettre à jour ce fichier avec `STOP_REASON: CREDIT_LIMIT`, la phase et son statut exact, la sous-tâche terminée, la sous-tâche en cours, les tâches restantes dans l'ordre, les fichiers touchés, la branche, le dernier commit, l'état du diff, les tests et leurs codes de sortie, les preuves, les décisions prises et attendues, les risques et la prochaine action exacte. Rapport de passation marqué `ARRÊT AUTOMATIQUE — LIMITE DE CRÉDITS`, avec `PHASE TERMINÉE` ou `PHASE NON TERMINÉE — REPRISE NÉCESSAIRE`. À la reprise (PT9-21, Félix, 4 déc. 2026) : `npm run -s contexte -- <phase>` et l'état Git réel, lecture par sections si besoin, puis reprendre la prochaine tâche non terminée de la même phase, sans redemander le jeton. Une nouvelle phase exige toujours son propre jeton.
