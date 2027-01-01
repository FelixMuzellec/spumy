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
| 11. Stabilisation et validation BORD | **VALIDATED** par Félix (31 déc. 2026, 12 h 11 : « Je valide la version 11 et planifie la version 12. ») ; publication par la proposition n° 39 en attente de sa décision (brouillon, jamais fusionnée sans son accord) | `docs/rapports/v3/PHASE-11.md` |
| 12. Intégration UX/UI et développement complet V3 | IN PROGRESS (jeton du 31 déc. 2026, 12 h 45 ; ouverte le 31 déc. 2026, 14 h 31, session 1 sur 12) | — |
| 13 à 15 | NOT STARTED ; jamais de phase 13 sans son propre jeton | — |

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
- **Échéances écrites** : 9 écarts d'exigences (`docs/regles/EXIGENCES.md`) ; plus aucune exception au délai de 7 jours : celle de `cross-spawn@7.1.2` est échue le 6 déc. et retirée le 10 déc. (`tests/pare-feux/failles-acceptees.json`, contrôle des bibliothèques sans exception : PASS) ; pare-feux, exigences et indicateurs prévus ## Phase 11 (validée le 31 déc. 2026)

Sessions 1 à 7 et clôture bis : détail déplacé tel quel dans `docs/continuite/HISTORIQUE-V3.md` (« Phase 11 — avancement »).

## Phase 12 — avancement

Branche `claude/v3-phase-12-integration-ux` (depuis `394707c`, branche de la phase 11, laissée telle quelle). Périmètre écrit : `docs/phases/PHASE-12-PERIMETRE.md` (45 points P12-…, six lots verticaux, chacun avec ses T- et AC- et son test ; contrôlé par `tests/specifications-v3.mjs`) ; registre : `node scripts/ecarts.mjs --phase 12` (`data/specifications-v3/perimetre-phase-12.json`). **Seize sessions** (Félix, 31 déc. 2026, 18 h 32, « OK pour les 16 sessions »), toutes les cinq heures, du 31 déc. 14 h 31 au 3 janv. 2027 17 h 31 : 2 à 11 construction, 12 contrôle séparé, 13 à 15 correction (re-contrôle en 15), 16 envoi.

- **Session 1 (31 déc. 2026, 14 h 31)** : journal (phase 11 validée, jeton et calendrier de la phase 12) ; périmètre et registre ; PF-52 : complément de la phase 11 constaté ; **moteur de sécurité BATEAU** (`src/bateau/v3/securite.js`, `parametres.js` ; onze règles SEC_*, aucun verdict sans bateau, verdict non publié avant la validation des seuils, `VERDICT_PUBLIE = false`) et `tests/bateau-v3.mjs` (72 contrôles : T-BAT-01, 02, 05, 06, 09, B1 à B7, B11, B15, B16, sabotage) ; relecture indépendante (3 bloquants, 3 majeurs, 2 mineurs), tout corrigé avec ses tests. Rien n'est encore branché à l'écran : le mode BATEAU en ligne est inchangé.
- **Session 2 (31 déc. 2026, 19 h 31)** : P12-B11, contrôles instables traités (commit `77a96de`) : AC-P13-04 attend la journée d'après les 13 h sur Home puis une fiche prête ; CT-109 : photo reprise sans décision avant réception de son fichier ; `tests/perf-v3.mjs` 58/58 ; cause exacte non reproduite (INFÉRÉ), jugée aux registres de fin de session : **verts aux deux registres** (bord-v3, perf-v3). Puis P12-Q1 porté à chaque endroit (dix lieux testés) ; P12-S05, mutation étendue (27 essais M-BAT, 67/67) ; moteur BATEAU par espèce, Confiance, « Plus loin », bateau de la sortie (`especes.js`, `confiance.js`, `sortie.js` ; T-BAT-03, 04, 08 moteur, 10, 11, 12) ; P12-E02 : trois espèces nouvelles documentées, non notées (P12-Q7). Questions ajoutées : P12-Q6, P12-Q7.
- **Session 3 (1er janv. 2027, 0 h 31)** : lot 2 construit : Météo BATEAU (Vent et Mer), Carte BATEAU et fiche de zone, « Mes bateaux » du Profil, position à l'ouverture (P12-D04), obsolescence ; revue R2 des écrans (0 bloquant, 5 majeurs, 11 mineurs, corrigés avec tests ; B4/B5 en question P12-Q8) ; P12-B12 (OpenStreetMap en secours du Plan IGN). Détail : périmètre, lignes P12-D01 à P12-D07 et P12-B12.
- **Session 4 (1er janv. 2027, 5 h 31)**, en cours : CI « aujourdhui » rouge examinée : P11-R1/R2 dépendait de la date (pastille la plus haute masquée par la colonne de la légende ou groupée), essai rendu indépendant (72a51eb) ; T-PERF-01 Météo sans position vert à la CI suivante (bruit, INFÉRÉ). P12-B15 BATEAU (fa7de46) : adresses `#bateau-meteo` et `#bateau-carte` lues comme Home (photo de 167 Ko, coquille du BORD) : corrigé, cartes BATEAU de 3,4 s à 2,1 s ; 87/87. P12-B04 (ddb72d4) : `tests/sources-v3.mjs` (33/33), temps de route, marée et comparaison sourcés. En cours : P12-B06 BATEAU (48 px, `tests/acces-v3.mjs`), P12-B05.

## Prochaine action

**D'abord (session 4)** : registres des phases 10 et 11 à exécuter une fois chacun, en fin de session, machine au repos. Passages de la session 3 (1er janv. 2027) : phase 10 verte sauf le contrat IGN (réseau) et T-POS-02 (tuiles OpenStreetMap du secours) ; phase 11 : 185 critères verts sur 195, tout vert sauf le contrat IGN. Pendant ces passages, une autre session a poussé trois corrections d'essais sur la branche (923ead6 contrat IGN lu dans `fond.js`, efb357e T-POS-02 et OpenStreetMap, d915a3b CT-107 indépendant de la date) : les résultats des deux registres sont donc périmés et les clôtures des phases 10 et 11 refusées par `tests/pare-feux.mjs` jusqu'au prochain passage. Publication de la phase 11 (proposition n° 39) : en attente de Félix, ne pas fusionner. **CI de fin de session 3** (commit 7633c55) : « statique » rouge sur les seuls registres périmés ; « ecrans-v3 » rouge sur T-PERF-01, Météo sans position, plus grand affichage 2 524 ms pour 2 500 (vert en local, 58/58) : à examiner d'abord en session 4 (fond commun `fond.js` entré dans le paquet principal ? bruit de mesure ?), rattaché à P12-B11 et P12-B15 ; contrat, ign, ecrans verts.

Puis construire, dans l'ordre : **lot 2 fini** (écrans BATEAU, revue R2 faite en session 3 ; reste P12-B15 côté BATEAU : budgets de vitesse des écrans BATEAU) ; puis lot 1 : P12-B04 (source et heure de chaque chiffre, contrôle à ajouter), P12-B05 (ordre carte → spot → justification → détail, contrôle à ajouter), P12-B06 (PF-39 au registre), P12-B07 (PF-40), P12-B08, P12-B09, P12-B11, P12-B13, P12-B15, P12-B16 (B01, B03, B12, B14 faits) ; revue R1 ; puis lots 3 à 6 et le transverse.
Questions à Félix, une à la fois : P12-Q0, Q1, Q2 tranchées ; **P12-Q3 posée** (polices, 31 déc. 2026, session 2) ; puis P12-Q6 (lectures des critères BATEAU), P12-Q7 (critères des trois espèces nouvelles), P12-Q8 (B4 et B5 en V3), P12-Q4, P12-Q5 ; puis P11-Q1 à P11-Q3, non bloquantes.

**Sessions restantes** : 13 planifiées (sessions 4 à 16, jusqu'au 3 janv. 2027, 17 h 31) ; construction : 8 sessions (4 à 11) pour environ 5 de travail compté (lot 1 : 2, lots 3 à 6 : 1,5, transverse : 1, revues : 0,5) : la construction tient d'ici la session 11 (INFÉRÉ) ; pas une session de plus sans l'accord de Félix.

- **Environnement** : `npm run -s environnement` en tête de session. Suites lourdes une à la fois (2 cœurs). `tests/contrat-ign.mjs` échoue ici (réseau) ; la CI le mesure.

epos ; `docs/phases/PHASE-10-SESSIONS.md`). `npm run -s verifier` dure plus de 10 min : en arrière-plan, jamais pendant qu'un relecteur utilise un navigateur.

## Phase 9 (close)

Passes 1 à 4, revue et optimisation : faites, `STOP_REASON` aucun ; détail déplacé tel quel le 10 déc. 2026 dans `docs/continuite/HISTORIQUE-V3.md` (dernière section).

## Règle de passation (limite de crédits, référentiel § 3.6)

Dès qu'un avertissement de crédits, de quota ou de contexte apparaît, ou que le reste à faire risque de ne pas tenir : ne rien commencer de nouveau ; lister ce qui reste obligatoire dans la phase ; si la clôture complète tient, finir la phase (tests, red-team, documents, sauvegarde, rapport) puis s'arrêter ; sinon s'arrêter au premier point sûr, sans sauter de contrôle, phase `IN PROGRESS` ou `BLOCKED`. Avant l'arrêt : tout écrire sur disque, commit atomique sur la branche de phase (jamais `main`), et mettre à jour ce fichier avec `STOP_REASON: CREDIT_LIMIT`, la phase et son statut exact, la sous-tâche terminée, la sous-tâche en cours, les tâches restantes dans l'ordre, les fichiers touchés, la branche, le dernier commit, l'état du diff, les tests et leurs codes de sortie, les preuves, les décisions prises et attendues, les risques et la prochaine action exacte. Rapport de passation marqué `ARRÊT AUTOMATIQUE — LIMITE DE CRÉDITS`, avec `PHASE TERMINÉE` ou `PHASE NON TERMINÉE — REPRISE NÉCESSAIRE`. À la reprise (PT9-21, Félix, 4 déc. 2026) : `npm run -s contexte -- <phase>` et l'état Git réel, lecture par sections si besoin, puis reprendre la prochaine tâche non terminée de la même phase, sans redemander le jeton. Une nouvelle phase exige toujours son propre jeton.
