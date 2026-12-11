# Phase 10 — rapport de passation du 10 déc. 2026

**ARRÊT AUTOMATIQUE — LIMITE DE CRÉDITS** · **PHASE NON TERMINÉE — REPRISE NÉCESSAIRE**

Session planifiée du 10 déc. 2026, ouverte à 8 h 02 (heure de Paris) ; arrêt au premier point sûr à 9 h 05, le contexte de la session ne permettant pas d'ouvrir l'intégration aux écrans. Aucun contrôle sauté ; tout est commité et envoyé sur `claude/v3-phase-10-implementation-bord` (proposition n° 31, en brouillon). Reprise : relance planifiée du même jour à 13 h 01, en session neuve, au point consigné dans `SPUMY_AUDIT_CONTINUITY.md` (« Phase 10 — avancement »).

## Fait

| Sous-tâche | Livrable | Preuve |
| --- | --- | --- |
| Ouverture | ligne au journal, branche, proposition n° 31 ; exception `cross-spawn` échue retirée | pare-feux, contrôle des bibliothèques sans exception |
| 1. Report des 21 points tranchés par Félix | marques PT9-01 à PT9-21 dans les spécifications (01 à 08, BATEAU, paramètres, poids), connaissances, indicateurs, PF-43, reprise par le paquet de contexte ; 17 tests ajoutés au catalogue 07 | `data/specifications-v3/points-phase-9.json`, `tests/specifications-v3.mjs` 543/543 |
| 2. Moteur BORD V3 | `src/bord/v3/` : paramètres décidés, Favorabilité en intervalle, sécurité (une règle par fonction, le pire l'emporte), Confiance à six dimensions avec la table des déclencheurs et la deuxième dimension, classement en étapes | `tests/moteur-bord-v3.mjs` (132 contrôles au total), sabotage de chaque règle de sécurité |
| 3. Contrats JSDoc | `src/bord/v3/types.js`, typecheck étendu (PF-32) | `npm run typecheck`, code 0 |
| 4. Lecture des fiches V3 | `src/bord/v3/fiche.js` ; correspondance au document 06 § 2 | 98 fiches lues, 66 spots V2 ; Top vide avec les fiches actuelles (AP-09 (a)), comme en phase 8 |
| 5. Créneaux du jour | marée et soleil sans guide (`src/core/maree.js`, `soleil.js`), registre `data/maree/ports.json`, `creneaux.js` | 198 comparaisons avec la V2 : mêmes fenêtres, mêmes coefficients ; unitaires des 7 guides et e2e V2 847/847 |
| 6. Météo du créneau | `src/bord/v3/meteo.js`, `evaluerJournee` | vent, rafales des deux modèles, maille de vagues ≤ 15 km, âge (PT9-01) |
| 7. Position et routage | `src/core/position/`, `src/core/routage/` (règles IGN du 23 nov.) | `tests/services-v3.mjs` 32/32 ; PF-21 et PF-35 (v3) contrôlés |

Le mode BATEAU n'est pas touché ; aucun spot V2 n'est supprimé ; aucune règle de sécurité n'est assouplie ; le moteur V2 publié garde son comportement (ses tests sont verts).

## Reste à faire dans la phase (ordre)

1. Intégration aux écrans avec le Design System validé (Home : éléments de base d'abord, spot n° 1 et sa sécurité visibles sans défiler, hors ligne signalé ; Carte ; fiche ; « Pourquoi ? »).
2. Adaptateur réseau Open-Meteo (requêtes groupées, cache d'une heure, m/s).
3. T-KPI-01 ; épreuve V-10 et cas T-MOT-20 sur les journées archivées.
4. Tests d'écran T-ACC-07, T-ACC-08, T-AFF-11, T-PERF-07 ; BATEAU vérifié non cassé.
5. `npm run -s verifier`, CI, puis rapport `PHASE-10.md` en 14 parties (PF-48) et statut soumis à Félix.

## Choix délégués à signaler à Félix (HYPOTHÈSE, à éprouver)

Cotentin de mars à mai à 30 en « preuves des règles » (retire le nombre affiché, ne change jamais le rang) ; points des critères BATEAU retirés (saison, proies) redistribués au prorata ; novembre de l'abri à 0,925 (même construction que la table V2) ; convention de l'azimut de côte pour D4 ; rafales connues pour une partie des heures : la plus forte compte aussi (jamais moins prudent).
