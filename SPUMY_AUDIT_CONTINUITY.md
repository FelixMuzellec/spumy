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
| 11. Stabilisation et validation BORD | IN PROGRESS (jeton du 26 déc. 2026, 1 h 25 ; ouverte le 28 déc. 2026, 18 h 51 ; session 1 sur 4) | `docs/phases/PHASE-11-PERIMETRE.md` |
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

- **Session 1 (28 déc. 2026, 18 h 51)** : journal (position automatique « REPORTÉE EN PHASE 11 », « Oui 4 sessions », calendrier ; espèces BATEAU rattachées à la phase 12) ; périmètre et registre ; **P11-POS construit au BORD** (`src/app/v3/mode-position.js`, `main.jsx`, `home.jsx`, `feuille.jsx`) avec `tests/position-v3.mjs` (91 contrôles, deux thèmes, téléphone et ordinateur ; échoue sans la construction : essai fait) ; décision inscrite à `data/specifications-v3/decisions-testees.json`. Tests adaptés à la décision, chacun avec la raison écrite au test : `tests/bord-v3.mjs` (puce de POS-01, couleur d'accent lue dans la feuille, ouverture hors ligne, oubli de la position de la visite, rechargement en mode Manuelle) et `tests/recette-v3.mjs` (question à l'ouverture, marche à suivre, états « aucune » et « première demande ») ; nom de commune repris tout de suite pour la même position arrondie (ni requête en double, ni retour à « Ma position »). Aide `geolocaliser` de `tests/bord-v3.mjs` : la position prise à l'ouverture suffit ; un toucher de la puce (feuille ouverte puis fermée) garde le premier geste qui lit les écrans d'avance. Suites exécutées sur la construction finale : `position-v3` 91/91, `recette-v3` 44/44, `bord-v3` 551/551 (codes 0). **Vitesse** : `perf-v3` 37/41 (code 1) : avec la position prise à l'ouverture, Home 3,96 s et 948 Ko, Carte 4,36 s, Météo 4,33 s (objectifs 2,5 s et 500 Ko) ; point bloquant P11-PERF-POS au périmètre, question posée à Félix le 28 déc. 2026 vers 21 h. `acces-v3` 127/127 et `recette-v3` 44/44 après l'aide `geolocaliser` de `tests/simulation-v3.mjs` accordée à P11-POS (même raison). Non rejoués cette session : `e2e`, `upgrade`, `npm test` complet, registres (session suivante). Observations P11-POS-a (écrans lus d'avance seulement après 5 s sans geste) et P11-POS-b (question sur Home seulement) écrites au périmètre, à trancher en session 2. Liste des écarts BATEAU (P11-L3) : première version.
- Pare-feux : seule la clôture de la phase 10 est rouge, parce que les sources ont changé depuis son registre (attendu : réexécuter `node scripts/ecarts.mjs --phase 10 --executer`, puis `--phase 11 --executer`, environ 22 min chacun, machine au repos, une fois tout commité).

- **Suite de la session 1, avec Félix (28 déc. 2026, vers 21 h 28 à 22 h)** : réponse « Fais ce qui est recommandé » (P11-PERF-POS, journal), puis « Objectif à 4 s » pour la Carte et la Météo ouvertes avec la position prise. Fait : photo du haut stable ; photos des cartes demandées à l'approche de l'écran (`base.jsx`) ; liste allégée pour Home (`fiche-moteur.js`, `fiches-moteur.json`, 62 Ko), moteur identique contrôlé (`moteur-bord-v3` 218/218) ; fiches complètes et sources lues à part ; liste demandée après la photo du haut ; `perf-v3` : Home 2,48 s, 487 Ko (tenus), Carte et Météo avec position 3,4 à 3,6 s (objectif 4 s), seuils écrits au test. Cette continuation sert de session de construction de plus (cinq sessions acceptées) : rien n'est planifié en plus.

## Prochaine action

Session de 23 h 51 (construction), dans l'ordre :
1. Vérifier `bord-v3`, `recette-v3`, `acces-v3`, `position-v3`, `perf-v3` sur le dernier commit (liste allégée) ; corriger ce qui casse.
2. **Blocage de la Météo** ouverte avec la position (332 ms au dernier passage, objectif 200 ms ; seul échec de `perf-v3`, 50/51). Profil fait (`SANS_MINIF=1 node scripts/build-bord-v3.mjs`, profileur CDP, processeur ralenti 4 fois) : marées (`dh`, `extremes`, déjà en tranches de 12 ms), puis, propres à la Météo, `danger` de `meteo.jsx` (sécurité à l'heure de tous les spots d'un bloc) et le champ de vent. Piste : calculer `danger` par tranches après le premier affichage, sans rien changer à la règle ; test : `perf-v3`. Reconstruire ensuite en minifié (la construction est déterministe). Marge de Home (2,48 s) à surveiller.
   Suites vertes sur `597e050` (liste allégée) : `bord-v3` 551/551, `recette-v3` 44/44, `acces-v3` 127/127, `position-v3` 91/91, `moteur-bord-v3` 218/218.
3. Puis le périmètre : P11-R4 et P11-SEC (sabotage de la règle « journée entière »), P11-R3, P11-R1, P11-R2, P11-FIX, P11-MC, P11-RT (couverture, mutation), P11-L2 ; P11-POS-a et P11-POS-b ; registres des phases 10 et 11 exécutés ; push.
Questions à Félix, une à la fois, non bloquantes : P11-BAT-POS ; puis P11-Q1 à P11-Q3.

**Sessions restantes** (compte point par point, 28 déc. 2026, vers 22 h) : 3 planifiées (23 h 51 construction ; 29 déc. 4 h 51 contrôle séparé ; 9 h 51 corrections et envoi). La session de plus acceptée par Félix est celle-ci, continuée en direct. Si la construction ne tient pas à 23 h 51, la session de 4 h 51 la termine et le contrôle passe à 9 h 51 : écrire alors à Félix avant de demander une sixième session.

- **Environnement** : `npm run -s environnement` en tête de session. Suites lourdes une à la fois (2 cœurs). `tests/contrat-ign.mjs` échoue ici (réseau) ; la CI le mesure.

epos ; `docs/phases/PHASE-10-SESSIONS.md`). `npm run -s verifier` dure plus de 10 min : en arrière-plan, jamais pendant qu'un relecteur utilise un navigateur.

## Phase 9 (close)

Passes 1 à 4, revue et optimisation : faites, `STOP_REASON` aucun ; détail déplacé tel quel le 10 déc. 2026 dans `docs/continuite/HISTORIQUE-V3.md` (dernière section).

## Règle de passation (limite de crédits, référentiel § 3.6)

Dès qu'un avertissement de crédits, de quota ou de contexte apparaît, ou que le reste à faire risque de ne pas tenir : ne rien commencer de nouveau ; lister ce qui reste obligatoire dans la phase ; si la clôture complète tient, finir la phase (tests, red-team, documents, sauvegarde, rapport) puis s'arrêter ; sinon s'arrêter au premier point sûr, sans sauter de contrôle, phase `IN PROGRESS` ou `BLOCKED`. Avant l'arrêt : tout écrire sur disque, commit atomique sur la branche de phase (jamais `main`), et mettre à jour ce fichier avec `STOP_REASON: CREDIT_LIMIT`, la phase et son statut exact, la sous-tâche terminée, la sous-tâche en cours, les tâches restantes dans l'ordre, les fichiers touchés, la branche, le dernier commit, l'état du diff, les tests et leurs codes de sortie, les preuves, les décisions prises et attendues, les risques et la prochaine action exacte. Rapport de passation marqué `ARRÊT AUTOMATIQUE — LIMITE DE CRÉDITS`, avec `PHASE TERMINÉE` ou `PHASE NON TERMINÉE — REPRISE NÉCESSAIRE`. À la reprise (PT9-21, Félix, 4 déc. 2026) : `npm run -s contexte -- <phase>` et l'état Git réel, lecture par sections si besoin, puis reprendre la prochaine tâche non terminée de la même phase, sans redemander le jeton. Une nouvelle phase exige toujours son propre jeton.
