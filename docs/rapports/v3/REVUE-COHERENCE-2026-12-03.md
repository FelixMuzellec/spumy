# Revue complète de cohérence — phases 0 à 9 (3 déc. 2026)

Demande de Félix (3 déc. 2026, 18 h 58) : « une revue complète de tout ce qui a été fait depuis le début pour un contrôle de cohérence top tier ». Faite par la session planifiée de 19 h 01, sur la branche `claude/v3-phase-09-specifications-finales` (proposition n° 30), avant la passe 3 de la relance de la phase 9. Aucun changement dans `src/` (PF-19).

## 1. Méthode

- **Comme si un autre avait tout produit.** Trois relectures confiées à des agents séparés, en lecture seule, avec un contexte minimal (la grille et les fichiers, aucune conclusion de la session) :
  1. journal des décisions confronté aux spécifications, au moteur BATEAU, aux facteurs et poids, aux documents de la lumière et de Gemini, à `CLAUDE.md` et au rapport de phase 9 ;
  2. pare-feux, exigences, indicateurs, rapports des phases 1 à 9, continuité, `README`, `CHANGELOG`, sécurité, guide d'architecture, architecture cible, avec les tests lancés ;
  3. données et fiches de spots, comparées à la V2 (`v2-final`).
- **Contre-vérification par la session** : chaque constat a été relu sur le fichier avant correction ; chaque correction remplace une chaîne exacte, refusée si elle ne se trouve pas une seule fois (aucun constat appliqué à l'aveugle). Vérifications propres à la session : règles GitHub de `main` lues par l'API, étapes de la CI comparées à `npm test`, calcul de la cambrure refait, schémas Mermaid du guide rendus par `mmdc` (8 sur 8), signature de `cross-spawn@7.1.0` vérifiée à la main.
- **Statuts** : *corrigé* (commit cité) ; *présenté à Félix* (touche une décision validée ou une lecture de sa réponse) ; *accepté* (avec la raison).
- Les numéros de ligne sont ceux d'**avant** la correction.

## 2. Périmètre

Référentiel (par sections, au travers de `CLAUDE.md` et des rapports), journal des décisions (chaque ligne datée des 1er au 3 déc., les V3-0xx), `CLAUDE.md`, rapports `docs/rapports/v3/PHASE-1.md` à `PHASE-9.md`, `docs/specifications-v3/`, `docs/SPEC-MOTEUR-BATEAU.md`, `docs/moteur-bord/`, `data/knowledge/`, fiches et registre des spots (`data/spots/`), moteurs (`src/`, lecture seule), tests et CI, `docs/regles/` (pare-feux, exigences, indicateurs), `docs/security/THREAT_MODEL.md`, `docs/architecture/GUIDE-ARCHITECTURE.md`, `docs/ARCHITECTURE-V3.md`, `docs/DATA_SOURCES.md`, `README.md`, `CHANGELOG.md`, `SPUMY_AUDIT_CONTINUITY.md`.

## 3. Étape préalable : `cross-spawn`

Décision de Félix (3 déc. 2026, 8 h 50, « Mettre à jour aujourd'hui (Recommandé) »), qui modifie celle du 2 déc. (9 h 50, « attendre le 6 déc. »). Fait (commit `3e58c04`) :
- version **7.1.0**, la plus petite qui corrige GHSA-ghv9-86vm-4v8m (plage touchée ≥ 7.0.0 < 7.1.0, d'après `npm audit --json`) ;
- changement lu ligne à ligne depuis 7.0.6 : `lib/parse.js`, `lib/util/escape.js`, `lib/util/readShebang.js`, `README.md`, `package.json` ; tout le code modifié ne s'exécute que sous Windows (`parseNonShell` rend la main tout de suite ailleurs) ; aucune nouvelle dépendance, aucun script d'installation, aucun accès réseau. Les versions 7.1.1 et 7.1.2 durcissent encore l'échappement sous Windows : elles pourront être adoptées après leur délai de 7 jours (7.1.2 : 6 déc., 4 h 57) ;
- éditeur : `satazor`, seul mainteneur depuis l'origine ; aucune attestation de provenance (comme toutes les versions précédentes) ; signature du registre npm vérifiée à la main (ECDSA, clé `SHA256:DhQ8wR5APBvFHLF/+Tc+AYvPOdTpcIDqOhxsBHRwC7U`), `npm audit signatures` n'ayant pas pu télécharger depuis la session ;
- exception datée au délai de 7 jours dans `tests/pare-feux/failles-acceptees.json` (jusqu'au 6 déc. ; la version a 7 jours le 5 déc.) ;
- `npm ci --ignore-scripts` ; `npm audit` : 0 faille ; `node scripts/pare-feux/bibliotheques.mjs` : code 0.

## 4. Constats

### 4.1 Bloquant

| # | Constat | Preuve | Statut |
|---|---|---|---|
| 1 | La CI de la proposition n° 30 était rouge pour une cause que personne n'avait consignée : la règle SEC_HOULE, ajoutée à la spécification BATEAU, n'était portée par aucune connaissance de `data/knowledge/bateau.json` | CI de `3e58c04`, étape « Connaissances halieutiques » ; `node tests/knowledge.mjs` 27/28 ; `tests/knowledge.mjs:153` ; continuité l. 23 attribuait la CI rouge à `cross-spawn` | corrigé `b3e585e` (connaissance `sec-houle`, niveaux de preuve séparés pour les seuils déduits ; 28/28) |
| 2 | La CI ne lançait ni le test des spécifications V3 (365 contrôles) ni celui de la révision de saison, pourtant dans `npm test` : une régression des spécifications passait la CI | `.github/workflows/tests.yml` (aucune étape `test:specifications-v3`, `test:revision-saison`) ; `package.json` l. 32 | corrigé `d8616ec` (deux étapes ajoutées) |

### 4.2 Importants

| # | Constat | Preuve | Statut |
|---|---|---|---|
| 3 | « Trois scores sur 100 » dans le BATEAU, contre V3-006 et la décision du 3 déc. (17 h 46) | `docs/SPEC-MOTEUR-BATEAU.md:33` | corrigé `b3e585e` |
| 4 | BATEAU § 7 : bonus ±10 affiché à part, contre AE-06 (note sur 100 ajustée comme au BORD, sans libellé) | `SPEC-MOTEUR-BATEAU.md:298-299` ; `03:203` | corrigé `b3e585e` (V2 gelée et V3 distinguées) |
| 5 | SEC_NUIT « à décider », SEC_SEUL « À DÉCIDER », alors que la réponse du 2 déc. (10 h 53, « reste sur les règles générales ») les couvre | `SPEC-MOTEUR-BATEAU.md:171, 182, 113` | corrigé `b3e585e` selon une **lecture INFÉRÉE** (nuit : règle générale de prudence gardée ; seul à bord : aucune marge personnelle) ; **présenté à Félix** pour confirmation, à la validation d'ensemble ; **tranché** : Félix laisse la main à Claude (4 déc. 2026, 11 h 53), lecture gardée telle quelle |
| 6 | Scénario B16 faux avec les seuils décidés (force 4 déjà « à vérifier ») ; B14 incohérent avec le seuil d'activation | `SPEC-MOTEUR-BATEAU.md:339, 334` | corrigé `b3e585e` |
| 7 | Connaissance `sec-limites-felix` restée à « force 5 ou 50 km/h », « À DÉCIDER » | `data/knowledge/bateau.json` | corrigé `b3e585e` |
| 8 | Temps de navigation BATEAU « non calculé », contre le filtre Route validé | `06-DONNEES-SERVICES-STOCKAGE.md:132` | corrigé `e7306e1` |
| 9 | Archive de prévisions « épreuves seulement », contre la décision du 3 déc. (18 h 25) | `06:81` | corrigé `e7306e1` (usage, repli, licence) |
| 10 | Effort = chrono seulement, alors que D1 refusé fait compter les sorties saisies après coup | `03:69`, `07:92` | corrigé `e7306e1` |
| 11 | « D1 à D4 restent À DÉCIDER », contredit par le tableau qui suit | `03:75` | corrigé `e7306e1` |
| 12 | Lumière notée « 5 points proposé, à décider » dans la table des facteurs | `FACTEURS-ET-POIDS.md:17` | corrigé `e7306e1` |
| 13 | D3 absent du 02 § 0 bis ; D4 absent du 02 et des facteurs | `02:25`, `FACTEURS-ET-POIDS.md:18` | corrigé `e7306e1` |
| 14 | Aucun test d'acceptation pour les décisions des 2 et 3 déc. | `07` | corrigé `e7306e1` : T-MOT-14 à 16, T-BAT-01 à 03, T-JRN-04 et 05 |
| 15 | PF-36 et PF-37 gardaient les seuils V2 et « à valider » ; les décisions de vent et de houle n'étaient rattachées qu'à PF-12 (« une question à la fois ») | `docs/regles/PARE-FEUX.md:67-68` ; `tests/pare-feux/regles.mjs:234-245` | corrigé `d8616ec` (titres, sources, contrôles sur `tests/specifications-v3.mjs` et `tests/knowledge.mjs`) |
| 16 | PF-21 : contrat IGN « hors CI », or il tourne chaque jour et sur chaque proposition | `regles.mjs:151` ; `.github/workflows/contrat-ign.yml:29` | corrigé `d8616ec` |
| 17 | Rapports des phases 6 et 7 : « par délégation, à confirmer », sans la validation de Félix du 2 déc. (10 h 57) | `PHASE-6.md:32`, `PHASE-7.md:241` | corrigé `9b5f286` |
| 18 | Rapport de phase 9 : AP-09 « bloque », 19 points « à trancher », 354 contrôles, `cross-spawn` « à arbitrer », lumière « À DÉCIDER » | `PHASE-9.md:39-41, 166, 270, 288, 320, 342` | corrigé `9b5f286` (encadré daté aux §§ 2, 7 et 12 ; refonte en 14 parties à la passe 4) |
| 19 | Continuité : rafales « bloquant », lumière ouverte, CI rouge attribuée à `cross-spawn`, « 7 écarts » (il y en a 9), 9 examens de délai échus depuis le 30 nov. | `SPUMY_AUDIT_CONTINUITY.md:17, 23, 35` ; `failles-acceptees.json` | corrigé `d8616ec`, `a42e12c` |
| 20 | Modèle de menaces : protection de `main` « à faire par Félix », CORS IGN « non vérifié » | `THREAT_MODEL.md:27, 48` ; jeu de règles GitHub actif (API, 3 déc.) ; `PHASE-4.md:195` | corrigé `3b90aa2` ; la double authentification reste à vérifier par Félix |
| 21 | Guide d'architecture : les pare-feux « refusent un commit » ; en réalité les crochets ne contrôlent que l'attribution et les branches, les 50 règles agissent dans `npm test` et la CI | `GUIDE-ARCHITECTURE.md:35` ; `.githooks/` | corrigé `3b90aa2` |
| 22 | `DATA_SOURCES.md` : « 66 spots BORD » seulement, sans les 98 fiches V3 ni le registre | `docs/DATA_SOURCES.md:48` ; `data/spots/registre.json` | corrigé `3b90aa2` |

### 4.3 Mineurs

| # | Constat | Preuve | Statut |
|---|---|---|---|
| 23 | Cambrure : « Hs 1,0 m avec T ≤ 3,6 s » donne S = 0,0495 < 0,05 | `SPEC-MOTEUR-BATEAU.md:148` ; 1 / (1,56 × 3,6²) | corrigé `b3e585e` (T ≤ 3,5 s ; seuil exact 3,58 s) |
| 24 | Conditions périmées dans les tests : « si AP-05 approuvé », « si AE-03 (B) approuvé », T-MOT-11 sur AP-03 (statu quo) | `07:24, 32, 42` | corrigé `e7306e1` |
| 25 | Guide des décisions : AP-09 « le seul point qui bloque », AE-04 « théorique, mixte ou pratique » (libellé), `cross-spawn` « attendre le 6 déc. », Trévignon « laisser tel quel » | `GUIDE-DECISIONS.md:6, 13, 159, 163, 197-199, 204` | corrigé `e7306e1` (encadré « État au 3 déc. » et annotations ; la question posée est gardée telle quelle) |
| 26 | README des spécifications : approbations « À DÉCIDER », X-07 à approuver, seuils BATEAU non validés, « si AP-09 (a) » | `docs/specifications-v3/README.md:3, 43, 55, 58` | corrigé `e7306e1` |
| 27 | X-04 « proposée, soumise à Félix », alors que validée le 2 déc. | `04:122` | corrigé `e7306e1` |
| 28 | Rafales en Beaufort : « soumise à Félix », alors que confirmée le 2 déc. (11 h 38) | `02:29` | corrigé `e7306e1` |
| 29 | Signe « ! » : « DANGER et CAUTION » (02) contre « condition jugée dangereuse » (04) ; une simple donnée inconnue aurait porté le « ! » | `02:28`, `04:64` ; Félix, 2 déc. : « quand les conditions sont jugées dangereuses » | corrigé (aligné sur la citation, commit de ce rapport) |
| 30 | Documents lumière et Gemini : statuts « À DÉCIDER » dépassés ; « probabilité interne » contraire à AE-02 (a) ; lune « aucune variation » plus fort que la source ; V3-004 cité pour « sans secret » | `08-LUMIERE:5, 26` ; `11:35-36` ; `10:25-26, 38, 48, 94` | corrigé `e7306e1` |
| 31 | Renvois faux : leurres « 04 § 7 » (§ 9), « Pourquoi ? » « 02 § 7 » (§ 6) | `01:107-108` | corrigé `e7306e1` |
| 32 | Journal : V3-031 « reste la lumière », ligne Gemini « D1 à D4 À DÉCIDER » | `DECISIONS_LOG.md:39, 51` | corrigé `3b90aa2` (statuts mis à jour, datés) |
| 33 | `06` : étalonnage « sur les 66 spots » (98 au registre) ; `ARCHITECTURE-V3` : § 11 « à valider », « moteurs V2 gardés », « 66 spots » | `06:122` ; `ARCHITECTURE-V3.md:3, 5, 83, 90` | corrigé `e7306e1`, `3b90aa2` |
| 34 | Bilans générés : BAT-10 « à décider » compté « à faire » ; bilan des pare-feux sans unité (82 contre 100 cases) | `EXIGENCES.md:13` ; `PARE-FEUX.md:89-92` | corrigé `9b5f286` (générateur) |
| 35 | `CHANGELOG` arrêté aux phases 2 à 4 de la V3 ; `README` sans la phase 9, feuille de route V2 non signalée comme telle | `CHANGELOG.md:3` ; `README.md:28, 130-135` | corrigé `3b90aa2` |
| 36 | Fiche `moulinmer` : anomalie « cite le journal personnel » alors que le texte privé a été retiré le 23 nov. | `data/spots/fiches/moulinmer.json:573` ; QUAL-7 vrai pour 98/98 | **accepté** : message périmé sans effet sur la qualification ; régénéré par le script des fiches en phase 10 (aucune fiche modifiée à la main en phase 9) |
| 37 | Contrat `Spot` absent du document 06 ; correspondance des champs de fiche (`safety.acces_maree`…) vers `SpotSecurite` non écrite ; nom de `azimutCoteDeg` à aligner sur le schéma des fiches (snake_case, `additionalProperties: false`) | `06:25-56, 67` ; `data/schema/spot-v3.schema.json:7` | **accepté** pour la passe 4 : à écrire avant la phase 10, sans changer de décision (le champ est décidé, sa forme ne l'est pas) |
| 38 | Sources de SEC_HOULE (OMM n° 702, fiche Cerema-Shom, Wolfson 2900) lues en passe 2 mais sans lien consigné | `bateau.json`, connaissance `sec-houle` | **accepté** : liens à reporter par la contre-vérification de SEC_HOULE (passe 3) |

### 4.4 Incident de la revue elle-même

| # | Constat | Preuve | Statut |
|---|---|---|---|
| 39 | L'étape ajoutée à la CI (constat 2) avait un nom contenant « : » sans guillemets : le fichier de flux devenait invalide et **aucun test ne démarrait** sur GitHub depuis `d8616ec`. Le garde-fou existait (`tests/actions-epinglees.mjs:22-25`, lancé par `npm test`) ; la session a poussé sans le relancer. | passage « .github/workflows/tests.yml » en échec sur `7385cc9` (n° 47174300462) | corrigé `ada2a1d` par une autre session Claude (session_01FiSzXpfu8ZADRrJgvPqQrv), qui travaillait en parallèle sur la branche ; leçon : relancer `node tests/actions-epinglees.mjs` avant tout envoi qui touche `.github/` |

## 5. Vérifié sans écart (extrait)

- **Aucun spot V2 supprimé ni renommé** : 66 spots au tag `v2-final` (audierne 11, carantec 7, concarneau 10, crozon 7, logonna 11, pirou 10, plouguerneau 10), tous présents dans `data/spots/fiches/` avec `origin: v2_preserved` ; `node scripts/inventaire-spots-v2.mjs --verifier` : identiques ; `node tests/spots-v3.mjs` : 98 fiches, 1266/1266.
- **Indicateurs des fiches recalculés** : K-08 22/98, K-09 48/98, K-10 69/98, K-11 64,4 %, K-12 63/98, K-13 98/98 : identiques au rapport de phase 9 et à `docs/regles/KPI.md`.
- `azimutCoteDeg` jamais rempli par devinette ; aucune coordonnée de carnet-de-peche.com ni d'OpenStreetMap ; aucun texte privé.
- Vent BORD force 5 et 6, BATEAU force 4 et 5, rafales ou vent moyen + 1 : 02, 04, BATEAU et tests concordants ; conversions Beaufort–nœuds justes ; sommes de points à 100 (V2, V3, Confiance BATEAU).
- 50 règles, 98 exigences, 37 indicateurs : concordants entre continuité, guide et générateurs ; jetons des phases 3 à 9 présents au journal, aucun jeton de phase 10.
- CI conforme au modèle de menaces : droits en lecture, `npm ci --ignore-scripts`, actions épinglées, aucun secret.
- Guide d'architecture : 8 schémas Mermaid rendus sans erreur ; méthodes sourcées ; renvois existants.
- `CLAUDE.md` conforme au référentiel (V4.1.13) et aux consignes de conduite (deux scores, une question à la fois, demandes avec contexte, enjeu, recommandation, risques et lien).

## 6. Contrôles

| Contrôle | Résultat |
|---|---|
| `node tests/pare-feux.mjs` | 2164/2164, code 0 |
| `node tests/specifications-v3.mjs` | 365/365, code 0 |
| `node tests/knowledge.mjs` | 28/28, code 0 (27/28 avant correction) |
| `node tests/spots-v3.mjs` | 1266/1266, code 0 |
| `npm audit` | 0 faille |
| `npm test` et CI | voir la continuité (section « Revue complète et passe 3 ») |

## 7. Synthèse

39 constats : 2 bloquants (la CI rouge pour une cause non consignée, et deux suites de tests que la CI ne lançait pas), 20 importants, 16 mineurs, et un incident causé par la revue elle-même (constat 39), corrigé. 36 sont corrigés et commités, 3 acceptés avec leur raison. **Un point est présenté à Félix** : la lecture de sa réponse du 2 déc. (10 h 53) pour la nuit et le cas seul à bord en BATEAU (constat 5). Aucune décision validée n'a été changée. La cause commune des écarts est la vitesse des décisions des 2 et 3 déc. : elles étaient reportées dans le journal et dans le document le plus proche, pas toujours dans les documents voisins, et les statuts « À DÉCIDER » restaient en place. Parade : les tests d'acceptation ajoutés (T-MOT-14 à 16, T-BAT-01 à 03, T-JRN-04 et 05) et les contrôles de PF-36 et PF-37 lient désormais ces décisions à un test.
