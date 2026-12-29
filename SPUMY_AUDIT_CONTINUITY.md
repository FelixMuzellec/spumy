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
| 11. Stabilisation et validation BORD | IN PROGRESS (jeton du 26 déc. 2026, 1 h 25 ; ouverte le 28 déc. 2026, 18 h 51 ; sessions 5 et 6 faites à la demande de Félix ; **Étape : clôture** (session du 29 déc. 2026, 18 h 51)) | `docs/phases/PHASE-11-PERIMETRE.md` |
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

- **Session 2 (28-29 déc. 2026, construction)** : fusion de `main` (#36 à #38) ; position de la version publiée gardée ; P11-PERF-POS, P11-R1 à P11-R4, P11-RT, P11-MC, P11-FIX, P11-L2 construits avec leur test. Détail déplacé tel quel : historique (« Phase 11, sessions 2 et 3 »).

- **Session 3 (29 déc. 2026, 4 h 51, contrôle séparé)** : `docs/rapports/v3/PHASE-11-CONTROLE.md` (0 bloquant, 8 majeurs, 8 mineurs) ; CT-107 bis, CT-115, CT-116 corrigés ; registre de la phase 11 exécuté une fois (`3be487d`, périmé depuis). Détail : historique.

- **Session 4 (29 déc. 2026, 9 h 51, corrections)** : CT-110 à CT-113, CT-118, CT-119, CT-121 à CT-123 corrigés, chacun avec son test ; relecture séparée traitée. Détail déplacé tel quel : historique (« Phase 11, session 4 »).

- **Sessions 5 et 6 (29 déc. 2026, 11 h 45 et 13 h 51, corrections)** : CT-114 construit (session 5). Session 6 : CT-109 corrigé (photo de la coquille gardée, tailles réécrites seulement si le fichier reçu ne suffit pas ; `perf-v3` 56/56 **en CI**, run 52529338709 sur `7fb41c3` : Home LCP 2 428 ms, 490 Ko), CT-120 (recadrage sur les spots arrivés ensuite), CT-117 (export : formes imbriquées, codes, unités). Relecture séparée de toutes les corrections depuis le contrôle (sous-agent) : 2 majeurs et 1 mineur corrigés (CT-120 au nouveau calcul, `origineV2` BATEAU dans l'export, mode Manuelle choisi pendant la demande) ; Home vide 5 s à chaque nouveau calcul : décidé par Félix (29 déc. 2026, 15 h 10, « Ce que tu recommandes ») et construit (journée gardée, grisée, « Mise à jour… », quand seule l'heure a avancé de 5 min au plus). Seconde relecture : 1 majeur et 3 mineurs corrigés. Registres des phases 10 et 11 exécutés une fois (`3a27b3f` : phase 10, 75 sur 82, UX-03 rouge par une boucle des pare-feux ; phase 11, 1 sur 1, 168 critères verts sur 195), puis la boucle corrigée (`tests/pare-feux.mjs`, `scripts/ecarts.mjs`, sabotage 63/63) : registres à refaire en tête de la clôture. Chaque correction avec un test qui échoue sans elle (essai fait). Suites (codes 0) : `journal-v3` 84/84, `position-v3` 76/76, `perf-v3` 56/56, blocs CT-120 8/8 ; `bord-v3` complet laissé à la CI. Détail : `docs/rapports/v3/PHASE-11-CONTROLE.md` (« Suite des corrections »).

## Prochaine action

Session de clôture (29 déc. 2026, 18 h 51), dans cet ordre : 1) CI de fin de session 6 lue (run 52565238722, `86b7cb7`) : `ecrans` et `parcours (fixe, ecrans-v3)` verts (`perf-v3` compris) ; `statique` rouge par les seuls registres (attendu) ; `parcours` rouge aux deux dates, 611/613 : seul l'essai « Décision du 29 déc. 2026 : Carte » (deux thèmes) échoue, car en CI la mention « Mise à jour… · » ajoutée en tête de la source au pied de la carte (`.attrib`, `carte.jsx`) la fait passer sur deux lignes et couvrir le bouton de la légende (`lg-btn`). À corriger d'abord, sans couper la source (PF-02) : par exemple, la mention dans une ligne à hauteur réservée sous la carte, ou dans le pied `.carte-pied`, pour la Carte comme pour la Météo ; garder l'essai de recouvrement, deux thèmes ; 2) machine au repos, une seule fois : `node scripts/ecarts.mjs --phase 10 --executer`, puis `--phase 11 --executer` (environ 40 min chacun). Les registres exécutés en session 6 (`3a27b3f`) sont périmés par les deux corrections des pare-feux faites ensuite : pendant le passage d'un registre, `tests/pare-feux.mjs` ne juge plus les registres et clôtures qu'il refait (UX-03 restait rouge en boucle : 75 exigences sur 82 au lieu de 76), et il ne coupe plus sa sortie dans un tube (essai de sabotage K-01). Attendu : 76 exigences sur 82 pour la phase 10, pare-feux et sabotage à 0 ; vérifier ensuite `node tests/pare-feux.mjs` seul (vert) ; 3) CI sur le dernier commit, un seul appel d'attente ; 4) captures à heure fixée (`scripts/captures-v3.mjs --theme clair` et `--theme sombre`) envoyées à Félix ; 5) rapport en 14 parties (`docs/rapports/v3/PHASE-11.md`, PF-48), avec la décision du 29 déc. 2026, 15 h 10 ; 6) proposition en brouillon vers `main`, sans fusion ; 7) message court à Félix.
Questions à Félix, une à la fois : CT-114 tranchée et construite ; Home vide pendant le calcul tranchée (29 déc. 2026, 15 h 10) et construite ; puis P11-Q1 à P11-Q3, non bloquantes.

**Sessions restantes** : 2 planifiées à la demande de Félix (29 déc. 2026, « Donc planifie en 2 ») : voir les tâches planifiées ; pas une de plus sans lui écrire.

- **Environnement** : `npm run -s environnement` en tête de session. Suites lourdes une à la fois (2 cœurs). `tests/contrat-ign.mjs` échoue ici (réseau) ; la CI le mesure.

epos ; `docs/phases/PHASE-10-SESSIONS.md`). `npm run -s verifier` dure plus de 10 min : en arrière-plan, jamais pendant qu'un relecteur utilise un navigateur.

## Phase 9 (close)

Passes 1 à 4, revue et optimisation : faites, `STOP_REASON` aucun ; détail déplacé tel quel le 10 déc. 2026 dans `docs/continuite/HISTORIQUE-V3.md` (dernière section).

## Règle de passation (limite de crédits, référentiel § 3.6)

Dès qu'un avertissement de crédits, de quota ou de contexte apparaît, ou que le reste à faire risque de ne pas tenir : ne rien commencer de nouveau ; lister ce qui reste obligatoire dans la phase ; si la clôture complète tient, finir la phase (tests, red-team, documents, sauvegarde, rapport) puis s'arrêter ; sinon s'arrêter au premier point sûr, sans sauter de contrôle, phase `IN PROGRESS` ou `BLOCKED`. Avant l'arrêt : tout écrire sur disque, commit atomique sur la branche de phase (jamais `main`), et mettre à jour ce fichier avec `STOP_REASON: CREDIT_LIMIT`, la phase et son statut exact, la sous-tâche terminée, la sous-tâche en cours, les tâches restantes dans l'ordre, les fichiers touchés, la branche, le dernier commit, l'état du diff, les tests et leurs codes de sortie, les preuves, les décisions prises et attendues, les risques et la prochaine action exacte. Rapport de passation marqué `ARRÊT AUTOMATIQUE — LIMITE DE CRÉDITS`, avec `PHASE TERMINÉE` ou `PHASE NON TERMINÉE — REPRISE NÉCESSAIRE`. À la reprise (PT9-21, Félix, 4 déc. 2026) : `npm run -s contexte -- <phase>` et l'état Git réel, lecture par sections si besoin, puis reprendre la prochaine tâche non terminée de la même phase, sans redemander le jeton. Une nouvelle phase exige toujours son propre jeton.
