# 08 — Matrice de traçabilité

Phase 9 V3, 1er déc. 2026. Statut : **PROPOSÉ**. La matrice complète, lue par les programmes, est `data/specifications-v3/tracabilite.json`. Elle est contrôlée par `tests/specifications-v3.mjs` : chaque exigence du registre y figure ; chaque référence pointe vers une section, un critère d'acceptation (document 01) ou un test (document 07) qui existe ; chaque composant du document 05 y figure, avec sa référence au prototype vérifiée.

## 1. Deux chaînes

1. **Exigence → spécification → critère d'acceptation → test → phase de réalisation** : les 98 exigences de `docs/REQUIREMENTS.md`.
2. **Design → composant → implémentation → test visuel ou fonctionnel** : les 47 composants du document 05 ; design = Design System V3 (§ 7 et § 11) et maquettes de Félix ; prototype = fonction de `src/prototype-v3/` ; implémentation = `src/app/` à la phase 10 ; tests = tests du prototype qui existent (`tests/prototype-v3.mjs`) et tests à écrire (document 07).

La matrice de la phase 3 (valeur visible → règle → code → composant → test, `docs/design/REVUES-V3.md` § 12) reste valable pour le prototype ; celle-ci la prolonge jusqu'à l'application.

## 2. Couverture

| Famille | Exigences | Avec critère ou test | Avec test | Report écrit (raison et phase) |
| --- | --- | --- | --- | --- |
| POS, RTE | 11 | 11 | 11 | — |
| REC, SEC | 17 | 16 | 16 | SEC-05 : approbation de Félix (cette phase) |
| MAP, SPOT | 18 | 17 | 17 | SPOT-07 : données (phases 5, 7 et 10) |
| JRN, PRO, MAT | 10 | 9 | 9 | PRO-02 : indicateurs choisis après étude |
| BAT | 10 | 8 | 8 | BAT-05 : après l'approbation de BAT-04 (questions 16 à 25) ; BAT-10 : à étudier (V3-024) |
| MET, UX | 14 | 13 | 13 | UX-01 : contrôlé à chaque phase par `tests/brand.py` |
| OFF, PRV, DAT, QA, OPS | 18 | 15 | 15 | QA-03 (CI) ; OPS-02 et OPS-03 (retour arrière fait, archive à la clôture) ; PRV-02 et OPS-01 ont un test depuis le report des points du 4 déc. 2026 (T-SEC-04, T-PRO-01) |
| **Total** | **98** | **89** | **89** | **9 reports écrits** |

Les chiffres se recalculent depuis le fichier JSON. Le test échoue si :
- une exigence n'a ni critère, ni test, ni report écrit autre que « phase 10 » ;
- une exigence a un critère mais aucun test (chaque critère a désormais son test, au besoin « à écrire » au document 07 § 6 bis) ;
- un critère du document 01 ou un test du document 07 n'est cité nulle part dans la matrice (exigence, composant, ou critère hors registre).

**Passe 4 (4 déc. 2026)** : la relecture n° 2 avait trouvé 16 exigences sans test, 19 critères et 25 tests hors de la matrice, et trois liens qui ne prouvaient pas l'exigence. Corrigé :
- SPOT-06 (ajout manuel d'un spot) citait T-EXP-01 (export) : remplacé par T-SPOT-01 ; BAT-01 (aucune fonction BATEAU perdue) citait T-MIG-01 (migration) : remplacé par T-BAT-07, repris de `tests/e2e.mjs` ; DAT-02 (un adaptateur par fournisseur) citait T-SRV-01 (états d'erreur) : remplacé par T-DON-02 et T-MAP-01 ; T-SRV-01 prouve SEC-02 et MET-04 ;
- MAP-05 spécifiée (attribution du fond de carte : AC-P4-06, 06 § 3) ; RTE-04 spécifiée (« jusqu'au poste » : AC-P3-06, 04 § 7, 06 § 5) ;
- 20 tests ajoutés, tous **à écrire** (07 § 6 bis) ; les autres critères et tests sont rattachés à l'exigence qu'ils prouvent ;
- quatre critères ne prouvent aucune exigence du registre : AC-P3-05, AC-P4-03, AC-P7-05 et AC-UX-09. Ils sont rangés à part (`criteresHorsRegistre`), avec leur origine et leur test.

## 3. Ce que la matrice ne prouve pas

- Elle prouve que chaque exigence a une spécification et un contrôle **prévu**, pas que l'application les tient : la preuve viendra des tests de la phase 10 et suivantes.
- Les tests humains (T-H-01 à T-H-04) ne s'automatisent pas.
- Un lien exigence → test dit quel test doit la prouver, pas qu'il en couvre chaque mot. Reste connu : le haut de Home fixe au défilement (UX-09) n'a pas de test dédié.
