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
| 9. Spécifications fonctionnelles et techniques finales | IN PROGRESS, relance en passes ; toutes les questions AP, AE et D1 à D4 tranchées par Félix (2 et 3 déc.) ; reste sa validation d'ensemble ; `cross-spawn` mis à jour le 3 déc. ; e2e de Trévignon corrigé ; ouverte le 1er déc. 2026, 17 h 44 | `docs/rapports/v3/PHASE-9.md` |
| 10 à 15 | NOT STARTED ; jamais de phase 10 sans son propre jeton | — |

## Checkpoint

- Phase 9 : branche `claude/v3-phase-09-specifications-finales` (depuis la phase 8), proposition en brouillon vers la branche de la phase 8. Sous-tâches : voir « Prochaine action ».
- Avancement phase 9 : décisions de Félix du 2 déc. 2026 consignées et reportées (02 § 0 bis, 03, 04, 06, SPEC BATEAU, FACTEURS-ET-POIDS.md) ; contrôle de cohérence indépendant fait ; rafales (2 déc.), AE-06 (2 déc.), lumière (3 déc., 15 points), houle et filtres BATEAU, D1 à D4 et prévisions archivées (3 déc.) décidés ; reste la validation d'ensemble ; `cross-spawn` 7.1.0 (3 déc., décision de 8 h 50).
- Phase 8 : branche `claude/v3-phase-08-validation-calibration` (depuis la phase 7), proposition n° 29 en brouillon vers la branche de la phase 7.
- Phase 7 : branche `claude/v3-phase-07-enrichissement-halieutique` (depuis `claude/v3-phase-6`), proposition n° 28 en brouillon vers `claude/v3-phase-6`.
- Branche de travail : `claude/v3-phase-6` (propositions en chaîne n° 16 à 20 jusqu'à `main`, toutes en brouillon ; rien n'est fusionné dans `main`, qui reste la V2 publiée, `v2-final` sur bb4f940). Les suivis du 24 et du 25 nov. (n° 21 à 26) y sont intégrés.
- Contrôles : `npm run -s verifier` (toutes les suites, une ligne chacune) ; CI de chaque proposition (pare-feux, sabotage, bibliothèques, indicateurs).
- Pare-feux : `docs/regles/PARE-FEUX.md` (50 règles), `docs/regles/EXIGENCES.md` (98 exigences), `docs/regles/KPI.md` (37 indicateurs, 10 sections). Crochets Git : `git config core.hooksPath .githooks` à chaque session.

## Points ouverts

- **Phase 9, à Félix** : AP-09 décidé (2 déc. 2026, option (a), signe « ! ») ; restent les points non tranchés (houle BATEAU validée le 3 déc., 17 h 43 ; filtres de faisabilité BATEAU à 17 h 46, route à part ; D1 refusé à 17 h 53) : (D1 à D4 tranchés : D1 refusé, D2 sans objet, D3 accepté avec un faible poids, D4 accepté à 17 h 59), prévisions archivées validées (3 déc. 2026, 18 h 25), validation d'ensemble (X-04 et X-05 validés le 2 déc., 9 h 50) (`docs/specifications-v3/README.md`, rapport § 12).
- **À arbitrer en phase 9** : livrables de la phase 8 soumis à revue (rapport § 12). questions Q7-01 à Q7-05 (`docs/halieutique/REGISTRE-INCONNUES-PHASE-7.md`, Q7-03 posée) ; décisions D6-01 à D6-21 après les phases 8 et 9 (notamment D6-15 et D6-21, règle de sécurité stricte).
- **Félix** : renommage des branches (`bash scripts/renommer-branches.sh`, `docs/BRANCHES.md`) ; réglages de sécurité recommandés (`docs/security/THREAT_MODEL.md`) ; archive ZIP de la V2 sur Drive reportée (« on verra cela plus tard »).
- **Échéances écrites** : 9 écarts d'exigences (`docs/regles/EXIGENCES.md`) ; une exception au délai de 7 jours, `cross-spawn@7.1.0` jusqu'au 6 déc. (`tests/pare-feux/failles-acceptees.json` ; les 9 examens échus le 30 nov. ont été retirés le 3 déc.) ; pare-feux, exigences et indicateurs prévus par phase (paquet de contexte).
- **Indicateurs des spots** : objectifs suivis, jamais au détriment des spots ; à défaut de sources, voie empirique (journal).

## Prochaine action

**Phase 9 rédigée, puis relance complète demandée par Félix** (2 déc. 2026, 11 h 38, journal) : en quatre passes (Félix, 3 déc. 2026, 8 h 20 et 8 h 44 ; `docs/phases/PHASE-9-PASSES.md`) : passe 1 le 3 déc. à 8 h 24, passe 2 le 3 déc. à 13 h 31, passe 3 le 3 déc. à 19 h 01, passe 4 (finale) le samedi 6 déc. à 19 h 01 (secours le 6 déc. à 23 h 01 et le 7 déc. à 5 h 01), en sessions neuves, sur cette branche, cadrage `docs/phases/PHASE-9-RELANCE.md`. Refaire et revérifier chaque livrable comme si un autre l'avait produit, sans ignorer aucune décision consignée (1er et 2 déc. compris) ; `cross-spawn` mis à jour le 3 déc. (décision de Félix, 8 h 50) ; vérifier la réponse de Félix sur la lumière (`docs/moteur-bord/08-LUMIERE-REPONSE-FELIX.md`) et revoir AP-06 bis ; houle critique en BATEAU (hauteur, période) à établir par sources ; proposition de modèle de Gemini à remettre en question et à intégrer (`docs/moteur-bord/10-EXAMEN-PROPOSITION-GEMINI.md`) ; règle des rafales gardée ; en fin de phase : contrôle de cohérence complet et guide d'architecture (agile, Lean Six Sigma, schémas). AP-09 décidé (2 déc. 2026) ; encore en attente de Félix : les points non tranchés (rapport `docs/rapports/v3/PHASE-9.md`), validation d'ensemble (test de Trévignon : accord du 2 déc., 11 h 57, corrigé à la relance). Aucune phase 10 sans « APPROVED — PROCEED TO PHASE 10 » ; aucun changement dans `src/` avant ces approbations.

- **Environnement** : le Playwright du dépôt attend Chromium 1194. Faire pointer `/opt/pw-browsers/chromium-1194/chrome-linux` et `chromium_headless_shell-1194/chrome-linux` vers les versions 1243 installées (`cp -rs`, et le lien `headless_shell`). `npm run -s verifier` dure plus de 10 min : le lancer en arrière-plan.

## Relance — passe 1

Lancée le 3 déc. 2026 à 8 h 24 ; aucun commit ni état consigné (constat de la passe 2, 13 h 31). Travail repris par la passe 2.

## Relance — passe 2

Lancée le 3 déc. 2026 à 13 h 31. La passe 1 n'ayant rien laissé, la passe 2 a repris son travail.
- **Fait** :
  - tâches de `PHASE-9-PASSES.md` : décision du 3 déc. (8 h 44) au journal, sources de PF-14, renvoi du cadrage, continuité ;
  - point 3 (houle en BATEAU) : seuils proposés et sourcés, `docs/SPEC-MOTEUR-BATEAU.md`, SEC_HOULE (À DÉCIDER par Félix) ;
  - point 4 (lumière) : réponses de Félix vérifiées une à une, `docs/moteur-bord/11-LUMIERE-VERIFICATION-RELANCE.md` ; la recommandation (b) d'AP-06 bis tient ;
  - point 7 (Gemini) : références et chiffres vérifiés, `10-EXAMEN-PROPOSITION-GEMINI.md` § 7 (2 références introuvables, 3 chiffres corrigés, licence d'Open-Meteo non commerciale) ;
  - point 1 (deux scores) : la « Pertinence (0 à 100) » de `SPEC-MOTEUR-BATEAU.md` § 5, troisième score contraire à V3-006, devient des filtres de faisabilité (forme à confirmer par Félix) ;
  - point 2 (vent) : seuils et exemples en nœuds cohérents dans 02 et 04 ;
  - point 6 (Trévignon) : e2e corrigé (point réellement touchable, zoom au besoin, `tests/e2e.mjs`, `visibleTap`) : 850/850 le 3 déc. ; rejoué à d'autres dates (`E2E_DATE`) ; exigence V3 AC-UX-10 et test T-AFF-09 ajoutés (01, 07).
- **Relecture indépendante n° 1 (faits et sources)** : faite en partie par un agent séparé, en lecture seule (13 affirmations revérifiées sur leurs sources, calculs refaits, spécifications confrontées au journal) ; constats corrigés : facteur 1,25 sur Hm0 à la côte (SEC_HOULE), PMC9374223 mal attribuée et non introuvable, X-04 et X-05 notés validés, lecture des prévisions archivées rattachée à D1, citations précisées. Non revérifiés : Ardhuin et al. 2012, Wolfson 2900, Division 240, début de l'Historical Forecast, Cameron et Trivedi, et l'ensemble des autres paramètres du moteur (facteurs, poids, seuils).
- **e2e à plusieurs dates** : 3 déc. 850/850 (deux fois de suite), 2 déc. 851/851, 10 déc. 851/851, 21 juin 2027 847/848 ; le toucher de Trévignon passe à toutes les dates ; l'échec de juin est un autre contrôle (« [logonna] onglet Leurres : conseil complet », `tests/e2e.mjs` l. 624), propre à la date, à analyser en passe 3 sans affaiblir le test.
- **Fait ensuite** : apports de Gemini intégrés (03 § 3.2, 06), K-01 à K-03 sur blocs chronologiques ; guide d'architecture (`docs/architecture/GUIDE-ARCHITECTURE.md`) ; rapport `PHASE-9.md` complété ; AP-09 noté décidé partout. **Reste de la passe 1** : remettre en question les autres paramètres du moteur ; demandes à Félix (AP-09 déjà décidé le 2 déc. ; AP-06 bis décidé le 3 déc. à 14 h 22 (15 points) ; houle validée à 17 h 43, filtres BATEAU à 17 h 46 ; D1 refusé à 17 h 53 (tout compte) ; une question à la fois : (D1 à D4 tranchés : D1 refusé, D2 sans objet, D3 accepté avec un faible poids, D4 accepté à 17 h 59), prévisions archivées validées (3 déc. 2026, 18 h 25) ; reste : validation d'ensemble ; licence Open-Meteo, information seulement).
- **Réponses de Félix pendant la passe 2** (questions une à la fois, à sa demande) : AP-06 bis (lumière à 15 points au départ, 14 h 22) ; SEC_HOULE validée (17 h 43) ; filtres BATEAU validés, route à part (17 h 46) ; D1 refusé, toute sortie complète compte (17 h 53) ; D2 sans objet (AE-02 (a)) ; D3 accepté avec un faible poids (17 h 58) ; D4 accepté (17 h 59) ; prévisions archivées retenues (18 h 25). Tout est reporté au journal, dans 02, 03, 06, FACTEURS-ET-POIDS, SPEC-MOTEUR-BATEAU et le rapport. Reste à Félix : validation d'ensemble (passe 4).
- **Prochaine action** : passe 3 (19 h 01) : finir la relecture n° 1 sur les points non revérifiés, remettre en question les autres paramètres du moteur, analyser l'échec e2e de juin, puis relecture indépendante n° 2 (produit et technique). Guide d'architecture : relecture en passe 3, publication en document Claude en passe 4.

## Revue complète et passe 3

Lancée le 3 déc. 2026 à 19 h 01 (tâche planifiée ; demande de Félix du 3 déc., 18 h 58). Dernier commit de la branche à 18 h 26 : plus de 20 minutes avant, aucune autre session.
- **Fait** :
  - étape 1 : décision du 3 déc. (8 h 50) au journal et dans PF-14 ; `cross-spawn` 7.0.6 → 7.1.0 (changement lu, éditeur et signature vérifiés, exception datée), `npm audit` sans faille (commit 3e58c04) ;
  - étape 2 en cours : trois relectures par agents séparés (décisions et spécifications ; règles, rapports et continuité ; données des spots), contre-vérifiées ; corrections commitées (b3e585e à 9b5f286) : CI rouge (SEC_HOULE sans connaissance), spécifications, BATEAU, pare-feux PF-36 et PF-37, CI qui ne lançait pas les tests des spécifications, sécurité, rapports, documents périmés.
  - rapport de la revue : `docs/rapports/v3/REVUE-COHERENCE-2026-12-03.md` (39 constats ; 36 corrigés, 3 acceptés ; 1 lecture présentée à Félix : nuit et seul à bord en BATEAU) ; `npm test` local code 0 (e2e 850/850) sur `a95448a` ;
  - incident : l'étape de CI ajoutée cassait le YAML (« : » dans un nom) ; corrigé par une **autre session Claude** qui travaille en parallèle sur la branche (`ada2a1d`, 18 h 29 UTC). Avant chaque envoi : `git fetch` et avance rapide seulement.
  - CI verte sur GitHub (`b72e9c3`, passage 47174795221) ; message à Félix envoyé ;
  - **passe 3** : relecture n° 1 terminée (8 affirmations de SEC_HOULE et de l'archive revérifiées, liens reportés) ; autres paramètres du moteur remis en question (`docs/moteur-bord/12-PARAMETRES-RELANCE.md`, propositions P-1 à P-3 à Félix) ; relecture n° 2 produit et technique par un agent séparé, contre-vérifiée, corrections dans 01, 03 à 07 et la matrice ; échec e2e de juin analysé et corrigé (test trop strict sur « Poids », leurre sans plomb) ; guide d'architecture relu (8 schémas rendus) ; bilan dans `docs/rapports/v3/PHASE-9.md`, section « revue complète et passe 3 ».
- **STOP_REASON** : aucun ; passe 3 terminée.
- **Prochaine action (passe 4, samedi 6 déc., 19 h 01)** : `cross-spawn` 7.1.2 si son délai de 7 jours est passé (6 déc., 4 h 57), exception de 7.1.0 retirée ; restes de la relecture n° 2 (rapport de phase 9, « Restes pour la passe 4 ») ; gate sur clone neuf ; CI verte ; contrôle de cohérence final ; rapport refait en 14 parties ; guide publié en document Claude ; demandes à Félix, une à la fois : lecture « règles générales » pour la nuit et seul à bord (revue, constat 5), P-2, P-1, P-3, puis validation d'ensemble.

## Règle de passation (limite de crédits, référentiel § 3.6)

Dès qu'un avertissement de crédits, de quota ou de contexte apparaît, ou que le reste à faire risque de ne pas tenir : ne rien commencer de nouveau ; lister ce qui reste obligatoire dans la phase ; si la clôture complète tient, finir la phase (tests, red-team, documents, sauvegarde, rapport) puis s'arrêter ; sinon s'arrêter au premier point sûr, sans sauter de contrôle, phase `IN PROGRESS` ou `BLOCKED`. Avant l'arrêt : tout écrire sur disque, commit atomique sur la branche de phase (jamais `main`), et mettre à jour ce fichier avec `STOP_REASON: CREDIT_LIMIT`, la phase et son statut exact, la sous-tâche terminée, la sous-tâche en cours, les tâches restantes dans l'ordre, les fichiers touchés, la branche, le dernier commit, l'état du diff, les tests et leurs codes de sortie, les preuves, les décisions prises et attendues, les risques et la prochaine action exacte. Rapport de passation marqué `ARRÊT AUTOMATIQUE — LIMITE DE CRÉDITS`, avec `PHASE TERMINÉE` ou `PHASE NON TERMINÉE — REPRISE NÉCESSAIRE`. À la reprise : relire `CLAUDE.md`, ce fichier, `docs/DECISIONS_LOG.md` et l'état Git réel, puis reprendre la prochaine tâche non terminée de la même phase, sans redemander le jeton. Une nouvelle phase exige toujours son propre jeton.
