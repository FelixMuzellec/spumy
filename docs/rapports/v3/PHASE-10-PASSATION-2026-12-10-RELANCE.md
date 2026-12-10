# Phase 10 — rapport de passation de la relance du 10 déc. 2026

**ARRÊT AUTOMATIQUE — LIMITE DE CRÉDITS** · **PHASE NON TERMINÉE — REPRISE NÉCESSAIRE**

Relance planifiée du 10 déc. 2026, ouverte à 13 h 01 (heure de Paris), en session neuve, au point consigné par la passation du matin (`PHASE-10-PASSATION-2026-12-10.md`). Arrêt au premier point sûr après la première partie des écrans : le reste de la phase (Carte, Météo, barre d'onglets, épreuves, suite complète, rapport) ne tient pas dans cette session. Aucun contrôle sauté ; tout est commité et envoyé sur `claude/v3-phase-10-implementation-bord` (proposition n° 31, en brouillon). C'était la seule relance planifiée : la date de reprise est demandée à Félix.

## Fait dans cette relance

| Sous-tâche | Livrable | Preuve |
| --- | --- | --- |
| 8. Présentation unique (04 § 1) | `src/app/presentation/index.js` : Favorabilité aux 7 niveaux de publication, Confiance, sécurité (jamais de vert), raisons « à vérifier » (04 § 5), formats et unités (04 § 7), vigilance, sources sans numéro de version, termes interdits | `tests/presentation-v3.mjs` 44/44 (T-AFF-02, 03, 05, 08, T-ACC-07, MAP-08) |
| 9. Journée pour les écrans | `src/app/v3/journee.js` : moteur → classement → une vue par spot, la même partout ; phrase, bande de 24 h, compteurs | `tests/journee-v3.mjs` 21/21 sur les 98 fiches (MAP-04, REC-05, REC-07, T-AFF-01, 06, 07, SEC-01, POS-06) |
| Reste 2. Adaptateur Open-Meteo | `src/core/meteo/openmeteo.js` : AROME, ECMWF en second et en secours, Marine ; requêtes groupées, maille de 0,01°, cache d'1 h, m/s, validation bornée, 429 sans nouvel essai, dernière valeur gardée jusqu'à 12 h | `tests/services-v3.mjs` 46/46 |
| Reste 1, première partie. Application BORD | `src/app/v3/` (Home, fiche et « Pourquoi ? », feuille de position : géolocalisation, coordonnées, recherche IGN), construite dans `bord-v3/` par `scripts/build-bord-v3.mjs`, à côté du site publié, sans y toucher | `tests/bord-v3.mjs` 37/37 (Chromium, services simulés : T-AFF-11, T-AFF-07, AC-UX-05/06/08, POS-02, POS-03, PRV-03, 320 à 1 280 px, axe deux thèmes) |

Contrôles du 10 déc. (codes de sortie 0) : lint, typecheck, couches (0 écart, couleurs en dur 253 = référence), pare-feux 2 226/2 226, sabotage 56/56 (avant les écrans), secrets, actions épinglées. Le mode BATEAU n'est pas touché (la carte « Offshore » mène à l'application actuelle) ; aucun spot V2 supprimé ; aucune règle de sécurité assouplie ; aucun fichier de la V2 publiée modifié.

## Reste à faire dans la phase (ordre)

1. Écrans, suite : Carte (pastilles C-20, groupes dépliés AC-UX-10, filtres et compteurs C-24, bulle C-25, fond Plan IGN attribué ; T-AFF-09, MAP-01 à 09) ; barre d'onglets (UX-05, UX-08 ; Météo, Journal, Profil) ; « jusqu'au poste » sur la carte de Home et la bulle (T-RTE-04) ; anciennes adresses (OPS-04, T-NAV-03).
2. T-KPI-01 (`scripts/calibration/verification.mjs`) ; épreuve V-10 et cas T-MOT-20 sur les journées archivées.
3. T-ACC-08 (mode plein soleil), T-PERF-07 (images 720, 1 200, 1 600 et AVIF : seules 720 et 1 600 existent aujourd'hui, écart à traiter).
4. `npm run -s verifier` en arrière-plan (dont e2e V2 et BATEAU), CI, rapport `docs/rapports/v3/PHASE-10.md` en 14 parties (PF-48), statut soumis à Félix.

## Choix faits par Claude, à dire à Félix (aucune règle de sécurité touchée)

- L'application BORD V3 est construite dans un dossier à part (`bord-v3/`) : la bascule du site reste une décision de Félix (`docs/MIGRATION-V3.md`).
- Météo demandée pour les spots à 90 min estimées au plus (budget d'appels) ; Open-Meteo compte un appel par point.
- Un spot « à vérifier » garde sa note publiée, avec le signe ⚠ (C-20) ; il n'entre jamais dans le Top ni dans « Favorables ».
- Les sources « règle V2 » s'affichent « règle des guides » (PF-11).
