# Exigences du cahier des charges et leurs preuves

Généré par `node tests/pare-feux.mjs --ecrire` depuis `tests/pare-feux/exigences.mjs` et `docs/REQUIREMENTS.md`. Ne pas modifier à la main.

Félix (25 nov. 2026, 7 h 25) : les exigences sont reliées aux pare-feux (PF-46). Une phase ne se clôt pas sans que ses exigences aient leur preuve, ou leur écart écrit avec la phase où il se résout.

## Bilan

- acceptée : 83
- tenue sur le prototype : 0
- spécifiée et éprouvée sur l'étude : 4
- écart : 5
- à faire : 5
- à décider : 1

## Exigences

| Exigence | Phase | État | Preuve, ou écart |
| --- | --- | --- | --- |
| POS-01 | 3, 10 | acceptée | `tests/bord-v3.mjs` |
| POS-02 | 10 | acceptée | `tests/bord-v3.mjs`, `tests/services-v3.mjs` |
| POS-03 | 10 | acceptée | `tests/bord-v3.mjs` ; reprise de conformité (16 déc. 2026) : preuves sur l'application intégrée |
| POS-04 | 4, 10 | acceptée | `tests/services-v3.mjs` |
| POS-05 | 3, 10 | acceptée | `tests/services-v3.mjs`, `tests/bord-v3.mjs` |
| POS-06 | 10 | acceptée | `tests/journee-v3.mjs` |
| POS-07 | 3, 10 | acceptée | `tests/services-v3.mjs` |
| RTE-01 | 10 | acceptée | `tests/moteur-bord-v3.mjs` |
| RTE-02 | 10 | acceptée | `tests/services-v3.mjs` |
| RTE-03 | 10 | acceptée | `tests/services-v3.mjs` |
| RTE-04 | 5, 7 | acceptée | `tests/spots-v3.mjs`, `tests/services-v3.mjs`, `tests/bord-v3.mjs` |
| REC-01 | 6, 10 | acceptée | `tests/moteur-bord-v3.mjs`, `tests/presentation-v3.mjs` |
| REC-02 | 6, 10 | acceptée | `tests/moteur-bord-v3.mjs` |
| REC-03 | 6 | acceptée | `tests/moteur-bord-v3.mjs`, `tests/presentation-v3.mjs` ; reprise de conformité (11 déc. 2026) : preuves sur le moteur intégré (src/bord/v3) |
| REC-04 | 6, 10 | acceptée | `tests/moteur-bord-v3.mjs`, `tests/journee-v3.mjs` |
| REC-05 | 6, 10 | acceptée | `tests/journee-v3.mjs`, `tests/moteur-bord-v3.mjs` |
| REC-06 | 6 | acceptée | `tests/moteur-bord-v3.mjs` ; reprise de conformité (11 déc. 2026) : preuve sur le moteur intégré |
| REC-07 | 3, 10 | acceptée | `tests/journee-v3.mjs`, `tests/bord-v3.mjs` ; modifiée par Félix (11 déc. 2026, 1 h 08) : plus de mention « à vérifier » sur la carte, « ! » pour un danger avéré seulement ; Home et fiche disent ce qui n'est pas vérifié |
| REC-08 | 6 | acceptée | `tests/moteur-bord-v3.mjs`, `tests/recette-v3.mjs` ; reprise de conformité (16 déc. 2026) : preuves sur l'application intégrée |
| REC-09 | 3, 10 | acceptée | `tests/presentation-v3.mjs`, `tests/bord-v3.mjs` |
| REC-10 | 6, 10 | acceptée | `tests/moteur-bord-v3.mjs` ; aucun code V3 ne lit la boîte ; le conseil générique de leurres arrive avec SPOT-05, sans boîte |
| REC-11 | 5 à 8 | acceptée | `tests/moteur-bord-v3.mjs`, `tests/calibration.mjs` ; reprise de conformité (16 déc. 2026) : preuves sur l'application intégrée |
| REC-12 | 6, 9 | acceptée | `tests/journee-v3.mjs`, `tests/presentation-v3.mjs`, `tests/bord-v3.mjs` ; la clé V2 `bar:moteur` n'est lue par aucun code V3 |
| SEC-01 | 6, 10 | acceptée | `tests/journee-v3.mjs`, `tests/moteur-bord-v3.mjs` |
| SEC-02 | 6 | acceptée | `tests/moteur-bord-v3.mjs`, `tests/bord-v3.mjs` ; visibilité : facteur non évalué, toujours listé (D6-16 (a)) |
| SEC-03 | 9, 10 | acceptée | `tests/services-v3.mjs`, `tests/bord-v3.mjs` ; relais à déployer par Félix (scripts/relais-vigilance/LISEZMOI.md) ; d'ici là, rappel et lien affichés |
| SEC-04 | 3 | acceptée | `tests/moteur-bord-v3.mjs`, `tests/bord-v3.mjs` |
| SEC-05 | 6, 9 | écart, acceptation finale en phase 13 | seuils BORD validés (13 nov. 2026) ; seuils BATEAU (questions 16 à 25) toujours à valider par Félix (BAT-04) ; aucune mise en ligne de la V3 avant ; `docs/specifications-v3/02-CONTRAT-MOTEUR-BORD.md` |
| MAP-01 | 3, 10 | acceptée | `tests/bord-v3.mjs` |
| MAP-02 | 3 | acceptée | `tests/presentation-v3.mjs`, `tests/bord-v3.mjs` ; reprise de conformité (16 déc. 2026) ; « à vérifier » n'est plus un signe de la carte (Félix, 11 déc. 2026, 1 h 08) |
| MAP-03 | 3, 10 | acceptée | `tests/bord-v3.mjs` |
| MAP-04 | 10 | acceptée | `tests/bord-v3.mjs`, `tests/journee-v3.mjs` |
| MAP-05 | 3, 10 | acceptée | `tests/bord-v3.mjs` |
| MAP-06 | 5, 7 | acceptée | `tests/spots-v3.mjs` ; phase 7 : 98 positions en décimales ; 29 non contrôlées ou douteuses, signalées par QUAL-3 et jamais corroborées |
| MAP-07 | 3 | acceptée | `tests/acces-v3.mjs` ; reprise de conformité (16 déc. 2026) : preuves sur l'application intégrée |
| MAP-08 | 3, 10 | acceptée | `tests/presentation-v3.mjs`, `tests/journee-v3.mjs` |
| MAP-09 | 3, 5, 10 | acceptée | `tests/presentation-v3.mjs`, `tests/bord-v3.mjs` ; reprise de conformité (16 déc. 2026) : preuves sur l'application intégrée |
| SPOT-01 | toutes | acceptée | `tests/spots-v3.mjs`, `scripts/inventaire-spots-v2.mjs` |
| SPOT-02 | 5, 7 | acceptée | `tests/spots-v3.mjs` |
| SPOT-03 | 5, 7 | acceptée | `tests/spots-v3.mjs`, `tests/presentation-v3.mjs`, `tests/bord-v3.mjs` ; phase 7 : présentes ou marquées inconnues sur les 98 fiches ; 32 fiches n'ont encore aucune phase documentée (docs/halieutique/REGISTRE-INCONNUES-PHASE-7.md) |
| SPOT-04 | 5, 9 | acceptée | `tests/spots-v3.mjs`, `tests/presentation-v3.mjs` |
| SPOT-05 | 3, 10 | acceptée | `tests/bord-v3.mjs`, `tests/presentation-v3.mjs` ; reprise de conformité (16 déc. 2026) : preuves sur l'application intégrée |
| SPOT-06 | 10 | acceptée | `tests/bord-v3.mjs` ; reprise de conformité (16 déc. 2026) : preuves sur l'application intégrée |
| SPOT-07 | 5, 7, 8 | acceptée | `docs/validation/REVUE-INDEPENDANTE-PHASES-5-7.md`, `docs/validation/AUDIT-FICHES-PHASE-8.md`, `tests/calibration.mjs` ; phase 8 : revue indépendante sans constat MAJEUR après contre-vérification ; aucun ajout sans source ; le Trégor reste le trou le plus long (COUVERTURE.md § 7) |
| SPOT-08 | 3 | acceptée | `tests/bord-v3.mjs` ; reprise de conformité (16 déc. 2026) : preuves sur l'application intégrée |
| SPOT-09 | 3, 7 | acceptée | `tests/bord-v3.mjs`, `tests/presentation-v3.mjs` ; reprise de conformité (16 déc. 2026) : preuves sur l'application intégrée |
| JRN-01 | 13 | acceptée | `tests/journal-v3.mjs`, `tests/bord-v3.mjs` ; reprise de conformité (16 déc. 2026) : journal BORD de l'application intégrée |
| JRN-02 | 13 | acceptée | `tests/bord-v3.mjs`, `tests/journal-v3.mjs` ; reprise de conformité (16 déc. 2026) : journal BORD de l'application intégrée |
| JRN-03 | 4, 13 | acceptée | `tests/journal-v3.mjs`, `tests/bord-v3.mjs`, `tests/upgrade.mjs` ; reprise de conformité (16 déc. 2026) : journal BORD de l'application intégrée |
| JRN-04 | 13 | acceptée | `tests/journal-v3.mjs`, `tests/bord-v3.mjs` ; reprise de conformité (16 déc. 2026) : journal BORD de l'application intégrée |
| JRN-05 | 6, 13 | acceptée | `tests/journal-v3.mjs` ; reprise de conformité (16 déc. 2026) : journal BORD de l'application intégrée |
| JRN-06 | 3, 6, 8, 13 | acceptée | `tests/journal-v3.mjs`, `tests/bord-v3.mjs` ; reprise de conformité (16 déc. 2026) : journal BORD de l'application intégrée |
| PRO-01 | 13 | acceptée | `tests/bord-v3.mjs`, `tests/recette-v3.mjs` ; reprise de conformité (16 déc. 2026) : preuves sur l'application intégrée |
| PRO-02 | 13 | à faire, phase 13 | — |
| PRO-03 | 3, 13 | acceptée | `tests/bord-v3.mjs` ; reprise de conformité (16 déc. 2026) : preuves sur l'application intégrée |
| MAT-01 | 12 | à faire, phase 12 | — |
| BAT-01 | toutes | acceptée | `tests/e2e.mjs` |
| BAT-02 | 4 | acceptée | `tests/upgrade.mjs` |
| BAT-03 | 9, 10 | écart, acceptation finale en phase 13 | « Sortir aujourd'hui ? » dépend des seuils BATEAU (questions 16 à 25) non validés (BAT-04) ; le mode BATEAU en ligne n'est pas touché en phase 10 ; `tests/layers.mjs` |
| BAT-04 | 9 | écart, acceptation finale en phase 13 | seuils BATEAU (questions 16 à 25) toujours à valider par Félix ; verdict BATEAU gelé d'ici là (AC-P11-02) |
| BAT-05 | 9 | écart, acceptation finale en phase 13 | espèces BATEAU spécifiées après la validation des seuils BATEAU (BAT-04) |
| BAT-06 | 9 | spécifiée et éprouvée sur l'étude, acceptation finale en phase 13 | `docs/specifications-v3/03-MOTEUR-ENVIRONNEMENTAL-ET-JOURNAL.md` |
| BAT-07 | 9 | spécifiée et éprouvée sur l'étude, acceptation finale en phase 13 | `docs/specifications-v3/06-DONNEES-SERVICES-STOCKAGE.md` |
| BAT-08 | 3 | écart, acceptation finale en phase 12 | aucune donnée BORD dans BATEAU : tenu par les couches (tests/layers.mjs) ; le test de tâche 6 auprès d'utilisateurs n'a pas été mené (hypothèse H6 « À VALIDER », docs/design/DISCOVERY.md) ; `tests/layers.mjs` |
| BAT-09 | 3, 9 | spécifiée et éprouvée sur l'étude, acceptation finale en phase 13 | `docs/specifications-v3/01-PRODUIT-PARCOURS-ECRANS.md` |
| BAT-10 | à décider | à décider | — |
| MET-01 | 3, 6 | acceptée | `tests/bord-v3.mjs`, `tests/presentation-v3.mjs` ; reprise de conformité (16 déc. 2026) : preuves sur l'application intégrée |
| MET-02 | 3, 9 | spécifiée et éprouvée sur l'étude, acceptation finale en phase 12 | `docs/specifications-v3/05-COMPOSANTS.md`, `docs/specifications-v3/07-ACCEPTATION-ET-TESTS.md` |
| MET-03 | 3 | acceptée | `tests/presentation-v3.mjs` ; reprise de conformité (16 déc. 2026) : preuves sur l'application intégrée |
| MET-04 | 3, 6 | acceptée | `tests/bord-v3.mjs`, `tests/presentation-v3.mjs` ; reprise de conformité (16 déc. 2026) : preuves sur l'application intégrée |
| MET-05 | 3, 5, 6 | acceptée | `tests/presentation-v3.mjs`, `tests/bord-v3.mjs`, `tests/knowledge.mjs` ; reprise de conformité (16 déc. 2026) : preuves sur l'application intégrée |
| UX-01 | 3 | acceptée | `tests/brand.py` |
| UX-02 | 3 | acceptée | `tests/design-v3.mjs` |
| UX-03 | 3 | acceptée | `tests/bord-v3.mjs`, `tests/pare-feux.mjs` ; reprise de conformité (16 déc. 2026) : preuves sur l'application intégrée |
| UX-04 | 3 | acceptée | `tests/recette-v3.mjs`, `tests/presentation-v3.mjs` ; reprise de conformité (16 déc. 2026) : disposition prouvée sur l'application ; l'essai de compréhension avec des personnes (AC-UX-01) est reporté après la phase 10 par Félix (16 déc. 2026, 12 h 07) |
| UX-05 | 3, 10 | acceptée | `tests/bord-v3.mjs` |
| UX-06 | 3, 14 | acceptée | `tests/acces-v3.mjs`, `tests/bord-v3.mjs`, `tests/recette-v3.mjs` ; reprise de conformité (16 déc. 2026) : preuves sur l'application intégrée |
| UX-07 | 3 | acceptée | `tests/acces-v3.mjs` ; reprise de conformité (16 déc. 2026) : preuves sur l'application intégrée |
| UX-08 | 3, 10 | acceptée | `tests/bord-v3.mjs` |
| UX-09 | 3, 10 | acceptée | `tests/bord-v3.mjs` |
| OFF-01 | 4 | acceptée | `tests/upgrade.mjs`, `tests/bord-v3.mjs` |
| OFF-02 | 3, 13 | acceptée | `tests/bord-v3.mjs`, `tests/recette-v3.mjs` ; reprise de conformité (16 déc. 2026) : hors ligne, obsolète, connexion requise et en attente rendus ; « synchronisé » et « échec de synchronisation » arrivent avec la synchronisation, reportée en phase 13 par Félix (16 déc. 2026, 12 h 07) |
| OFF-03 | 10 | acceptée | `tests/presentation-v3.mjs`, `tests/bord-v3.mjs` |
| OFF-04 | 4 | acceptée | `tests/journal-v3.mjs`, `tests/recette-v3.mjs`, `tests/upgrade.mjs` ; reprise de conformité (16 déc. 2026) : preuves sur l'application intégrée |
| OFF-05 | 13 | à faire, phase 13 | — |
| PRV-01 | 4, 10 | acceptée | `tests/services-v3.mjs`, `tests/bord-v3.mjs` ; la position du téléphone n'est jamais écrite sur l'appareil (seule la clé arrondie part vers l'IGN) ; trois positions choisies à la main au plus, arrondies à 100 m et effaçables (06 § 4, UX-V3 § 5) ; spots personnels privés : SPOT-06, phase 13 |
| PRV-02 | 2, 14 | à faire, phase 14 | — |
| PRV-03 | 10 | acceptée | `tests/services-v3.mjs`, `tests/bord-v3.mjs` |
| PRV-04 | 13 | acceptée | `tests/bord-v3.mjs`, `tests/journal-v3.mjs` ; reprise de conformité (16 déc. 2026) : journal BORD de l'application intégrée |
| DAT-01 | 4 | acceptée | `tsconfig.typecheck.json`, `tests/socle.mjs`, `tests/services-v3.mjs` |
| DAT-02 | 4 | acceptée | `tests/socle.mjs`, `tests/services-v3.mjs` |
| QA-01 | 4 | acceptée | `docs/socle/perf-avant.json`, `docs/regles/KPI.md` ; mesure AVANT consignée (phase 4) ; seuils : ceux des Core Web Vitals, fixés par la norme, et planchers de qualité graphique (PF-43), par délégation de Félix (25 nov. 2026, 10 h 31) ; tenue des seuils : K-21 à K-24, phase 12 |
| QA-02 | 4 à 14 | acceptée | `tests/journee-v3.mjs`, `tests/recette-v3.mjs` ; reprise de conformité (16 déc. 2026) : preuves sur l'application intégrée |
| QA-03 | toutes | acceptée | `.github/workflows/tests.yml` |
| OPS-01 | toutes | acceptée | `.githooks/pre-push`, `scripts/pare-feux/branche.mjs` |
| OPS-02 | 4 | acceptée | `docs/DECISIONS_LOG.md` |
| OPS-03 | 15 | à faire, phase 15 | — |
| OPS-04 | 10 | acceptée | `tests/bord-v3.mjs` |
