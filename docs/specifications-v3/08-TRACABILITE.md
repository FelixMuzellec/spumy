# 08 — Matrice de traçabilité

Phase 9 V3, 1er déc. 2026. Statut : **PROPOSÉ**. La matrice complète, lue par les programmes, est `data/specifications-v3/tracabilite.json`. Elle est contrôlée par `tests/specifications-v3.mjs` : chaque exigence du registre y figure ; chaque référence pointe vers une section, un critère d'acceptation (document 01) ou un test (document 07) qui existe ; chaque composant du document 05 y figure, avec sa référence au prototype vérifiée.

## 1. Deux chaînes

1. **Exigence → spécification → critère d'acceptation → test → phase de réalisation** : les 98 exigences de `docs/REQUIREMENTS.md`.
2. **Design → composant → implémentation → test visuel ou fonctionnel** : les 47 composants du document 05 ; design = Design System V3 (§ 7 et § 11) et maquettes de Félix ; prototype = fonction de `src/prototype-v3/` ; implémentation = `src/app/` à la phase 10 ; tests = tests du prototype qui existent (`tests/prototype-v3.mjs`) et tests à écrire (document 07).

La matrice de la phase 3 (valeur visible → règle → code → composant → test, `docs/design/REVUES-V3.md` § 12) reste valable pour le prototype ; celle-ci la prolonge jusqu'à l'application.

## 2. Couverture

| Famille | Exigences | Avec critère ou test | Report écrit (raison et phase) |
| --- | --- | --- | --- |
| POS, RTE | 11 | 11 | — |
| REC, SEC | 17 | 16 | SEC-05 : approbation de Félix (cette phase) |
| MAP, SPOT | 18 | 17 | SPOT-07 : données (phases 5, 7 et 10) |
| JRN, PRO, MAT | 10 | 9 | PRO-02 : indicateurs choisis après étude |
| BAT | 10 | 8 | BAT-05 : après l'approbation de BAT-04 (questions 16 à 25) ; BAT-10 : à étudier (V3-024) |
| MET, UX | 14 | 13 | UX-01 : contrôlé à chaque phase par `tests/brand.py` |
| OFF, PRV, DAT, QA, OPS | 18 | 11 | PRV-02 (`tests/secrets.mjs`) ; QA-01 (budgets, phases 10 à 12), QA-03 (CI) ; OPS-01 à OPS-04 (dépôt, retour arrière fait, archive à la clôture, migration) |
| **Total** | **98** | **85** | **13 reports écrits** |

Les chiffres se recalculent depuis le fichier JSON ; le test échoue si une exigence n'a ni critère, ni test, ni report écrit autre que « phase 10 ».

## 3. Ce que la matrice ne prouve pas

- Elle prouve que chaque exigence a une spécification et un contrôle **prévu**, pas que l'application les tient : la preuve viendra des tests de la phase 10 et suivantes.
- Les tests humains (T-H-01 à T-H-04) ne s'automatisent pas.
