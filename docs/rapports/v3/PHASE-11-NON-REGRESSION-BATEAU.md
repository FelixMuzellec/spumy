# Phase 11 — rapport de non-régression BATEAU (livrable P11-L2)

C'est un livrable du référentiel, [§ PHASE 11](../../SPUMY_MASTER_PROMPT.md#phase-11-----stabilisation-et-validation-bord) : « rapport de non-régression BATEAU ». Le verrou de la phase dit : « la validation BORD ne doit pas masquer une régression BATEAU ». Périmètre : [`docs/phases/PHASE-11-PERIMETRE.md`](../../phases/PHASE-11-PERIMETRE.md). Liste des écarts restants : [`PHASE-11-ECARTS-BATEAU.md`](PHASE-11-ECARTS-BATEAU.md).

Version : 29 déc. 2026 (session 2 de la phase 11, construction). Le contrôle séparé (session 3) la relira.

## 1. Ce qui est en ligne

Le mode BATEAU publié est celui de la V2 : `index.html`, `src/bateau/`, `src/engine.js`, ainsi que le moteur et les données communs de `src/core/`. La V3 y mène par le lien « Offshore ». Félix a reporté le mode BATEAU de la V3 en phase 12 (journal, 11 déc. 2026, 20 h 34). En phase 11, rien du mode BATEAU n'est construit : seule la non-régression est vérifiée.

## 2. Preuves

| Contrôle | Exigence | Commande | Résultat (29 déc. 2026) | Statut |
| --- | --- | --- | --- | --- |
| Fichiers du mode BATEAU identiques à la version publiée | BAT-01, verrou de la phase | `git diff origin/main --stat -- index.html src/bateau src/engine.js src/core` | vide : aucun fichier modifié par rapport à `main` (fusion de `main` faite en phase 11, commit `6858720`) | VÉRIFIÉ |
| Parcours V2 complet, dont le mode BATEAU (spots bateau personnels par coordonnées ou par carte, conditions heure par heure sur 7 jours, sorties et prises, modèle appris) | BAT-01, T-BAT-07 (parcours V2 seulement) | `node tests/e2e.mjs` | 847/847, code 0 (section « 0 ter », onglet Offshore : 39 contrôles) | VÉRIFIÉ |
| Mise à jour sans perte des données de l'appareil (V2 puis V3) | OFF-04, BAT-01 | `node tests/upgrade.mjs` | 12/12, code 0 | VÉRIFIÉ |
| Le bord et le bateau ne s'importent jamais | PF-20 | `node tests/layers.mjs` | 167 fichiers, 0 écart aux règles de couches | VÉRIFIÉ |
| Aucun appel IGN ni routage dans le mode BATEAU | T-RTE-03, RTE-03 | `node tests/services-v3.mjs` | 118/118, code 0 | VÉRIFIÉ |
| Bascule Shore / Offshore : l'Offshore mène au mode BATEAU en ligne, intact ; position, jour et cadrage gardés au retour | T-NAV-02, BAT-08 | `node tests/bord-v3.mjs` | contrôles T-NAV-02 verts (suite complète rejouée par le registre de fin de session ; voir la continuité) | VÉRIFIÉ (registre) |
| Spots V2 conservés | SPOT-01, PF-05 | `node tests/data.mjs`, `node scripts/inventaire-spots-v2.mjs --verifier` | 66 spots, 69/69 | VÉRIFIÉ |

## 3. Changements de la phase 11 et leur effet sur le mode BATEAU

- **Vitesse de la Météo du bord, Monte Carlo, mutation, export, fixture, pastilles** : ces changements touchent seulement `src/app/v3/`, `src/app/presentation/` et des tests. Le mode BATEAU (`index.html`, `src/bateau/`) n'importe aucun de ces fichiers (`tests/layers.mjs`). Effet sur le BATEAU : aucun (INFÉRÉ par les couches, VÉRIFIÉ par `tests/e2e.mjs`).
- **Fusion de `main` (#36 à #38)** dans la phase 11 : ce sont les corrections publiées du 26 et du 27 déc. 2026. Elles sont déjà en ligne et la phase 11 les reprend telles quelles. Le mode BATEAU y est identique.
- **Position automatique (P11-BAT-POS)** : le mode BATEAU en ligne n'a pas de position de référence à l'ouverture. La règle s'y appliquera avec le mode BATEAU V3, en phase 12 (écart n° 1 de la liste). Rien n'est changé en phase 11.

## 4. Défauts critiques du mode BATEAU en ligne

Aucun trouvé par les contrôles ci-dessus. La phase 12 doit traiter les écarts de la liste (`PHASE-11-ECARTS-BATEAU.md`, 19 points). Aucun n'est une régression : ce sont des extensions au-delà de la V2, soumises à la validation de Félix (verrou de la phase).

## 5. Limites

- La V2 n'est éprouvée que dans Chromium (PF-44, version V2, consigne non automatisable). Safari et Firefox arrivent avec la V3 (phase 12).
- `tests/contrat-ign.mjs` ne peut pas se juger ici (réseau fermé) : la CI le mesure.
