# Rapport de phase 9 — SPUMY V3 : spécifications fonctionnelles et techniques finales

Rapport final de la relance, refait en 14 parties par la passe 4 (4 déc. 2026). Branche `claude/v3-phase-09-specifications-finales`, proposition n° 30 en brouillon vers la branche de la phase 8.

La phase a été ouverte le 1er déc. 2026 à 17 h 44 sur le jeton de Félix « APPROVED — PROCEED TO PHASE 9 » (28 nov., 12 h 33). Félix a demandé une relance complète (2 déc., 11 h 38), en quatre passes (3 déc., 8 h 20 et 8 h 44) ; la passe 4 a été avancée au 4 déc. (10 h 35). Le rapport initial du 1er déc. et les compléments de chaque passe sont gardés tels quels en annexe, en fin de fichier. Le statut final revient à Félix lui-même.

**Statut final : VALIDATED** par Félix lui-même (4 déc. 2026, 12 h 01 : « Je valide la phase 9 »). Les points encore ouverts du § 12 restent à décider en phase 10 (journal des décisions, même date).

## 1. Objectif et périmètre

Le périmètre est celui du référentiel, « PHASE 9 — Spécifications fonctionnelles et techniques finales ». Chaque puce a son document dans `docs/specifications-v3/` :

| Puce du référentiel | Document |
| --- | --- |
| Architecture de l'information, parcours, écrans, critères d'acceptation UX | `01-PRODUIT-PARCOURS-ECRANS.md` |
| Contrat final du moteur BORD (approbation explicite) | `02-CONTRAT-MOTEUR-BORD.md` (AP-01 à AP-13) ; `docs/moteur-bord/FACTEURS-ET-POIDS.md` |
| Moteur environnemental et adaptation par le journal, soumis à part | `03-MOTEUR-ENVIRONNEMENTAL-ET-JOURNAL.md` (AE-01 à AE-06, D1 à D4) |
| Contrats d'affichage, libellés, Leurres conseillés | `04-AFFICHAGE-LIBELLES-LEURRES.md` |
| Composants | `05-COMPOSANTS.md` |
| Données, services, stockage, position, routage, hors ligne | `06-DONNEES-SERVICES-STOCKAGE.md` |
| Critères d'acceptation et tests | `07-ACCEPTATION-ET-TESTS.md` |
| Cohérence et traçabilité | `README.md`, `08-TRACABILITE.md`, `data/specifications-v3/tracabilite.json` |
| Moteur BATEAU | `docs/SPEC-MOTEUR-BATEAU.md` |
| Guide d'architecture (demande de Félix) | `docs/architecture/GUIDE-ARCHITECTURE.md` |

Limites tenues : aucun changement dans `src/` (PF-19) ; rien du journal de Félix dans le dépôt (PF-17) ; aucune décision tranchée à sa place ; aucun spot retiré ni rétrogradé ; rien sur `main`, rien de fusionné.

## 2. Synthèse exécutive

- **Toutes les questions de conception sont tranchées par Félix** (2 et 3 déc. 2026) : AP-01 à AP-13, AE-01 à AE-06, X-04, X-05, rafales, lumière (AP-06 bis, 15 points), houle BATEAU (SEC_HOULE), filtres de faisabilité BATEAU, D1 à D4, prévisions archivées. Tout est au journal et reporté dans les spécifications.
- **Deux scores par spot, et rien d'autre** : Favorabilité et Confiance, en BORD comme en BATEAU. La « Pertinence » BATEAU est devenue des filtres de faisabilité.
- **Spécifications contrôlées par programme** : 384 contrôles ; 87 exigences sur 98 ont un test, les 11 autres un report écrit avec sa phase ; chaque critère et chaque test est dans la matrice.
- **CI verte**, plus rapide : trois jobs en parallèle (optimisation du 4 déc.), puis cache du navigateur de test (passe 4) : 5 min 46 s avec le cache, 6 min 44 s sans.
- **`cross-spawn` 7.1.2** installé par dérogation unique de Félix (4 déc., 10 h 46) ; `npm audit` à 0 ; exception datée au 6 déc.
- **Reste à Félix** : quelques confirmations et propositions (§ 12), puis la validation d'ensemble. Sans elle, la phase reste IN PROGRESS, et la phase 10 demande son propre jeton.

## 3. Travail réalisé

| Étape | Produit | Commits |
| --- | --- | --- |
| Rédaction (1er déc.) | documents 01 à 08, étude de la note ajustée, test des spécifications | 89a16df à cb8a913 |
| Réponses de Félix (2 déc.) | AP, AE, X-04, X-05, rafales reportés | annexe, complément du 2 déc. |
| Passe 2 (3 déc.) | lumière vérifiée, houle BATEAU sourcée, Gemini examiné et intégré, Trévignon corrigé, guide d'architecture | annexe, passe 2 |
| Revue complète et passe 3 (3 déc.) | 39 constats (36 corrigés), relectures n° 1 et n° 2, paramètres du moteur remis en question (P-1 à P-3) | b3e585e à f64ea49 |
| Optimisation (4 déc., 5 h 01) | CI en jobs parallèles, spécifications précisées, 14 propositions classées | 0cb1d24 à e610f4b |
| Passe 4 (4 déc., 11 h 01) | cache du navigateur dans la CI ; restes de la relecture n° 2 (matrice, indicateurs, composants) ; contrôle de cohérence final ; gate ; ce rapport | 588a150 à ce commit |

## 4. Justification des changements

Rien ne change dans l'application. Les spécifications reprennent les décisions de Félix ; ce qui n'est pas décidé est marqué proposition ou HYPOTHÈSE.

### Solutions comparées

**Cache du navigateur de test dans la CI** (décision du 4 déc., 8 h 27) :

| Solution | Effet |
| --- | --- |
| (a) Installer le navigateur à chaque passage | simple ; environ une minute de plus par job |
| (b) `actions/cache` épinglée, clé = version exacte de Playwright ; cache manqué : installation complète ; cache trouvé : dépendances système seules | navigateur toujours accordé à la bibliothèque ; 5 min 46 s au lieu de 6 min 44 s |
| (c) Image Docker de Playwright | plus rapide encore, mais une image de plus à épingler et à surveiller |

**Recommandée et faite : (b).** `actions/cache` v6 existe, mais la décision nommait v5.1.0, dont l'empreinte a été revérifiée.

**Protocole de K-02 à petit échantillon** :

| Solution | Effet |
| --- | --- |
| (a) Juger la pente dès 40 sorties | un modèle parfaitement calibré échoue 6 fois sur 10 |
| (b) Publier la pente dès 40 sorties, sans verdict ; juger à 400 (AP-13, décidé) | K-01 et K-03 jugent d'ici là |

**Recommandée et appliquée : (b)**, déjà décidée par Félix ; seul le texte de l'indicateur était en retard.

### Mise en œuvre pas à pas

1. **Lire les points à confirmer** : § 12 de ce rapport, puis le lien donné dans chaque message.
2. **Répondre une question à la fois**, par une phrase (« d'accord », « non », ou une autre valeur).
3. **Consigner** (par Claude) : une ligne datée au journal, puis le document concerné, puis `node tests/pare-feux.mjs --ecrire`.
4. **Vérifier** : `node tests/specifications-v3.mjs` (384/384), `node tests/pare-feux.mjs`, puis `npm run -s verifier` (8 suites, plus de 10 min).
5. **Valider l'ensemble** : la phrase de Félix fait passer la phase 9 à VALIDATED. La phase 10 demande ensuite « APPROVED — PROCEED TO PHASE 10 ».

## 5. Livrables

| Livrable | Fichier |
| --- | --- |
| Spécifications finales V3 | `docs/specifications-v3/` (README, 01 à 08, GUIDE-DECISIONS) |
| Moteur BORD : facteurs, poids, paramètres | `docs/moteur-bord/FACTEURS-ET-POIDS.md`, `11-LUMIERE-VERIFICATION-RELANCE.md`, `12-PARAMETRES-RELANCE.md` |
| Moteur BATEAU | `docs/SPEC-MOTEUR-BATEAU.md` |
| Matrice de traçabilité | `data/specifications-v3/tracabilite.json`, 08 |
| Contrôle automatique | `tests/specifications-v3.mjs` (dans `npm test`) |
| Guide d'architecture | `docs/architecture/GUIDE-ARCHITECTURE.md` |
| Revue et optimisation | `docs/rapports/v3/REVUE-COHERENCE-2026-12-03.md`, `OPTIMISATION-2026-12-04.md` |

## 6. Git et état du dépôt

- Tous les commits sont sur la branche de la phase et poussés ; `main` inchangée ; rien de fusionné ; proposition n° 30 en brouillon.
- `src/` : aucun fichier touché. Aucun spot touché, aucun secret, rien du journal de Félix.
- Une autre session Claude a travaillé en parallèle le 3 déc. : chaque envoi s'est fait après `git fetch`, en avance rapide seulement.

## 7. Preuves

| Commande (4 déc. 2026) | Code | Résultat |
| --- | --- | --- |
| `node tests/specifications-v3.mjs` | 0 | 384/384 |
| `node tests/pare-feux.mjs` | 0 | 2181/2181 |
| `node tests/pare-feux-sabotage.mjs` | 0 | 57/57 violations arrêtées |
| `node tests/actions-epinglees.mjs` | 0 | 21 actions, 8 images de runner |
| `npm run -s verifier` sur clone neuf (`d40d313`) | 0 | 8/8 suites en 848 s |
| CI « Tests » (GitHub) | succès | `3615280` (cache manqué, 6 min 44 s), `091ffdb` (cache trouvé, 5 min 46 s), `d40d313` (6 min 17 s) ; contrats IGN et Open-Meteo, collecte des accès : succès |

**Gate sur clone neuf** (4 déc. 2026, clone de la branche dans un dossier vide, `npm ci --ignore-scripts` code 0, puis `npm run -s verifier`) : construction sans écart ; `npm test` (lint, pare-feux, sabotage, unitaires, e2e) code 0 en 540 s ; accessibilité 0 violation ; mise à jour sans perte 12/12 ; prototype V2 244/244 ; prototype V3 227/227 ; marque 35/35 ; indicateurs sans recul (couverture du moteur : 89,73 % des branches, 98,53 % des instructions). **8/8, code 0.** Les commits suivants ne touchent que des documents (rapport, continuité, guide) ; leurs contrôles rapides et la CI sont rejoués.

## 8. Résultats fonctionnels et qualité

| Indicateur | Valeur |
| --- | --- |
| Exigences avec test | 87 sur 98 ; 11 reports écrits (08 § 2) |
| Critères et tests dans la matrice | tous ; 20 tests nouveaux marqués « à écrire » (07 § 6 bis) |
| Composants | 47, chacun avec états et accessibilité |
| K-01 à K-03 | non mesurés : 3 sorties notées ; phase 13 |

- **Ce qui fonctionne** : chaque décision de Félix a sa trace dans un document et, pour les seuils, dans un test ou un pare-feu.
- **Ce qui ne fonctionne pas encore** : aucune fiche ne peut être SAFE (données de sécurité manquantes, AP-09) : le Top documenté est vide ; aucun test utilisateur.
- **Ce qui reste incertain** : H9-01, le réglage de la note ajustée sur de vraies sorties, les valeurs de départ HYPOTHÈSE (§ 12).

## 9. Matrice des exigences

Tableau complet : `docs/regles/EXIGENCES.md` et `08-TRACABILITE.md`. Passe 4 : liens qui ne prouvaient pas l'exigence corrigés (SPOT-06 → T-SPOT-01 ; BAT-01 → T-BAT-07 ; DAT-02 → T-DON-02 et T-MAP-01) ; MAP-05 spécifiée (AC-P4-06) ; RTE-04 spécifiée (AC-P3-06). Quatre critères ne prouvent aucune exigence du registre : AC-P3-05, AC-P4-03, AC-P7-05, AC-UX-09, rangés à part avec leur origine. Reste connu : le haut de Home fixe au défilement (UX-09) n'a pas de test dédié.

## 10. Red-team et risques

**Relecteurs séparés de la passe 4** (agents, contexte minimal, contre-vérifiés) : restes de la relecture n° 2 ; puis contrôle de cohérence final du diff du 4 déc. contre le journal, les spécifications, les pare-feux, les indicateurs, la CI et les exceptions. Bilan : 8 écarts, aucun bloquant ; tous corrigés (rapport et continuité en retard, ligne du journal de 10 h 46 qui modifiait celle de 10 h 35 sans le dire, budgets de temps de blocage et de tuiles posés sans décision, C-25, X-04).

**Risques résiduels** : Top vide tant que les fiches ne sont pas documentées (effet voulu d'AP-09) ; H9-01 ; aucun test utilisateur avant l'intégration ; la dérogation `cross-spawn` doit tomber le 6 déc. (le pare-feu signale toute exception échue).

### Menaces actuelles et parades

Veille du 1er déc. 2026 (annexe, § 10) toujours valable : campagne « wfx » sur GitHub Actions, vers npm Miasma et IronWorm. Parades en place et contrôlées : actions épinglées par empreinte (y compris `actions/cache`), `persist-credentials: false`, installation sans scripts (`.npmrc`), délai de 7 jours sur les versions (PF-47, une seule dérogation datée), workflows inscrits au registre, aucun secret dans la CI. Un cache de CI peut être empoisonné par un passage d'une autre branche : ici la clé ne dépend que de la version de Playwright, le cache ne contient que le navigateur téléchargé par Playwright, et les propositions venant de dépôts tiers n'écrivent pas dans le cache de la branche.

## 11. Qualité et conformité

- Aucune fabrication : chaque chiffre vient d'un fichier du dépôt ou d'une mesure consignée ; les valeurs non décidées sont marquées.
- Aucune décision validée retirée ; les écarts sont présentés à Félix.
- Deux scores seulement ; sécurité hors modèle ; une donnée de sécurité inconnue n'est jamais au vert.

## 12. Questions utilisateur et décisions attendues

**Tranchées par Félix le 4 déc. 2026 à 19 h 00**, sauf l'accessibilité (O-13) et le canal de remarques des testeurs : `docs/phases/DECISIONS-2026-12-04-POINTS-PHASE-9.md`. Le texte ci-dessous est gardé tel quel.

Posées une à la fois (PF-12), dans cet ordre ; la valeur actuelle reste tant que Félix n'a pas répondu :
1. **Nuit et seul à bord en BATEAU** (revue, constat 5) : **tranché** le 4 déc. 2026 à 11 h 53, Félix laisse la main à Claude ; lecture gardée (nuit : « à vérifier » ; seul à bord : aucune marge en plus, rappel « informer un proche »).
2. **P-2** : eau sous 9 °C au lieu de 7,5 °C pour le palier bas de présence.
3. **P-1** : novembre de 0,95 à 0,85.
4. **P-3** : eau chaude sans pénalité, Confiance baissée.
5. **Les 14 points de l'optimisation** (`OPTIMISATION-2026-12-04.md` § 3, par rang).
6. **Points de la passe 4** : nombre de personnes du test d'utilisabilité (5 pour K-15 à K-17, 3 à 5 en AC-UX-01) ; source de mesure réelle de K-22 et K-23 ; borne basse pour `aria-valuenow` de C-10 ; budgets de temps de blocage et de tuiles (T-PERF-04 et 05).
7. **Validation d'ensemble** de la phase 9.

Déjà ouvertes, non reposées : Q7-01 à Q7-05 ; fiches à revoir (02 § 3) ; renommage des branches ; réglages de sécurité recommandés.

## 13. Prochaine phase proposée

Phase 10 (implémentation du moteur et des parcours), avec son propre jeton « APPROVED — PROCEED TO PHASE 10 », après la validation d'ensemble. Premier travail : écrire les tests du document 07 avant le code, puis documenter en priorité les données de sécurité des fiches.

## 14. Arrêt

Relance de la phase 9 terminée (passes 1 à 4). Statut : **IN PROGRESS, en attente de Félix** (questions du § 12, puis validation d'ensemble). Rien de planifié au-delà ; aucune phase 10 sans son jeton ; aucun changement du moteur dans `src/`.

## Annexe — rapport initial du 1er déc. 2026 et compléments des passes (tels quels, titres décalés d'un niveau)

### 1. Objectif et périmètre

Le périmètre est celui du référentiel, « PHASE 9 — Spécifications fonctionnelles et techniques finales » (lignes 2722 et suivantes). Chaque puce y a son document :

| Puce du référentiel | Document |
| --- | --- |
| Architecture de l'information, parcours, écrans, critères d'acceptation UX | `docs/specifications-v3/01-PRODUIT-PARCOURS-ECRANS.md` |
| Contrat final du moteur, critères, seuils, paramètres (approbation explicite) | `02-CONTRAT-MOTEUR-BORD.md` (AP-01 à AP-13) |
| Moteur environnemental probabiliste et moteur d'adaptation par le journal, soumis à part | `03-MOTEUR-ENVIRONNEMENTAL-ET-JOURNAL.md` (AE-01 à AE-06) |
| Probabilité de capture : interne ou affichée ; jamais la Favorabilité | 03 § 2 (AE-02) |
| Contrats d'affichage et d'interaction (Favorabilité, Confiance, vérification, sécurité, rang) | `04-AFFICHAGE-LIBELLES-LEURRES.md` § 1 à 8 |
| Leurres conseillés : conseil générique, puis personnalisation documentée à part | 04 § 9 |
| Même valeur, mêmes libellés, unités, statuts et règles partout | 04 § 1 et § 7 |
| Composants : variantes, états, interactions, contenus, responsive et accessibilité | `05-COMPOSANTS.md` |
| Contrats de données et d'interaction ; données, API, permissions, erreurs, repli | `06-DONNEES-SERVICES-STOCKAGE.md` § 1 à 3 |
| Position dynamique ; routage BORD de 60 min au plus ; accès nautique BATEAU | 06 § 4 à 6 |
| Journal, hors ligne et synchronisation | 06 § 7 |
| Critères d'acceptation et tests | `07-ACCEPTATION-ET-TESTS.md` |
| Cohérence entre maquettes, prototypes, exigences, architecture et données | `README.md`, registre des contradictions X-01 à X-11 |
| Matrice de traçabilité design → composant → implémentation → test | `08-TRACABILITE.md`, `data/specifications-v3/tracabilite.json` |

Limites tenues :
- aucun changement dans `src/` (PF-19) ;
- rien du journal de Félix dans le dépôt (PF-17) : l'étude de la note ajustée ne contient que des sorties synthétiques ;
- aucune décision tranchée à la place de Félix ;
- aucun spot retiré ni rétrogradé.

### 2. Synthèse exécutive

> **Mise à jour du 3 déc. 2026 (revue complète de cohérence).** Les §§ 2 à 14 décrivent l'état du 1er déc. Depuis : AP-09 et tous les points AP, AE, D1 à D4 sont tranchés par Félix (2 et 3 déc. ; journal des décisions) ; `cross-spawn` est passé en 7.1.0 le 3 déc. (décision de Félix, 8 h 50) et la faille est corrigée ; la CI était rouge le 3 déc. pour une autre cause (SEC_HOULE sans connaissance BATEAU), corrigée par la revue ; le test des spécifications compte 365 contrôles. Voir `docs/rapports/v3/REVUE-COHERENCE-2026-12-03.md` et les compléments en fin de rapport. Le rapport est refait en 14 parties à la passe 4.


- **Les spécifications V3 sont écrites et contrôlées.**
    - Huit documents couvrent toutes les puces du référentiel.
    - Les 98 exigences et les 47 composants sont reliés à leurs critères et à leurs tests dans une matrice.
    - Un programme vérifie cette matrice à chaque `npm test` (354 contrôles).
- **Félix a 19 points à trancher** : 13 sur le contrat du moteur (AP) et 6 sur le moteur environnemental et le journal (AE). Chacun a ses options, ses chiffres et une recommandation. Une réponse groupée suffit.
- **Le point qui bloque est AP-09**, la règle de sécurité stricte.
    - Avec les fiches actuelles, elle laisse le Top 3 BORD vide tous les jours (phase 8).
    - Elle est recommandée, parce qu'elle est la seule conforme à « une donnée de sécurité inconnue n'est jamais au vert ».
    - Sans son approbation, le moteur V3 n'est pas implémenté. Aucun défaut permissif n'est prévu.
- **La note ajustée par les sorties** (décisions du 27 nov.) est spécifiée, avec une étude chiffrée sur des journaux synthétiques.
    - Un réglage réactif déplacerait de 14 points en médiane la note d'un spot qui n'a rien de particulier.
    - Le réglage recommandé (a priori fort, note bornée de −20 % à +25 %) ramène ce bruit à 5 à 8 points, tout en laissant apparaître un vrai écart.
- **La probabilité de capture** n'est ni calculée en production ni affichée (recommandé). Si elle l'était un jour, ce serait une troisième ligne distincte, jamais la Favorabilité.
- **Onze contradictions** sont relevées. Neuf sont résolues par des décisions existantes ou par la spécification. Deux touchent un rendu validé et sont soumises à Félix : le vent en nœuds et la pastille sans nombre.
- **Écart dit** : aucun test utilisateur n'a eu lieu (Product Discovery). Il devient un critère d'acceptation, avant le jalon 4.

### 3. Travail réalisé

| Sous-tâche | Produit | Commit |
| --- | --- | --- |
| 1. Ouverture | journal, état courant, branche, proposition n° 30 | 89a16df |
| 2. Parcours, écrans, critères UX | 01 : 14 parcours, 53 critères d'acceptation de parcours et 9 transverses, 16 écrans | fffe265 |
| 3. Contrat du moteur BORD | 02 : AP-01 à AP-13, fiches à revoir | 6ae3731 |
| 4. Moteur environnemental et journal | 03 : AE-01 à AE-06 ; étude `scripts/specifications-v3/ajustement-note.mjs` | f01abe6 |
| 5. Affichage, libellés, Leurres conseillés | 04 | 12e27b4 |
| 6. Composants | 05 : 47 composants | a34a356 |
| 7. Données, services, stockage | 06 | dd10a3e |
| 8. Tests, traçabilité, cohérence | 07, 08, README ; `tests/specifications-v3.mjs` dans `npm test` | 216acf9 |
| 9. Revue indépendante et corrections | 1 MAJEUR, 6 MINEURS, 4 REMARQUES repris | e969436 |
| 10. Exigences de la phase reliées | registre des pare-feux, `docs/regles/EXIGENCES.md` | cb8a913 |

### 4. Justification des changements

L'application ne change pas. Les spécifications consolident ce qui est validé, sans rien en retirer. Ce qui est nouveau découle des décisions de Félix du 27 nov. (5 h 46 à 6 h 14) ou est présenté comme une proposition soumise à Félix.

#### Solutions comparées

**Comment faire apprendre à un spot ses propres sorties sans faire bouger les notes au hasard ?** (03 § 4.3)

| Solution | Bruit sur un spot ordinaire, à 10 sorties | Vrai écart retrouvé (spot 1,5 fois meilleur, 40 sorties) |
| --- | --- | --- |
| (A) a priori faible (b₀ = 2), sans borne | 14 points en médiane ; 63 % des spots bougent de 10 points ou plus | ×1,40 |
| (B) a priori fort (b₀ = 10), bornes de 0,8 à 1,25 | 6 points ; 24 % | ×1,25 (borne) |
| (C) a priori moyen (b₀ = 5), bornes de 0,67 à 1,5 | 9 points ; 45 % | ×1,33 |

**Recommandée : (B).** C'est elle qui applique le mieux la consigne de Félix (« rapprochement vers le modèle général tant que les sorties d'un spot sont peu nombreuses »). Un vrai écart apparaît quand même, plafonné. Ses réglages seront revus à 40 sorties complètes, première mesure possible de K-01 à K-03.

**Que faire tant que les fiches n'ont pas leurs données de sécurité ?** (02, AP-09)

| Solution | Effet |
| --- | --- |
| (a) Règle stricte : « à vérifier » tant que la donnée manque | Top documenté vide 234 jours sur 234 ; zone « À vérifier » ouverte, avec la raison de chaque spot |
| (b) Comportement V2 : pas de règle, pas d'alerte | Top rempli tout de suite ; une donnée de sécurité inconnue passe au vert |

**Recommandée : (a)**, avec la documentation des fiches comme priorité de la phase 10. L'option (b) n'est jamais le défaut.

**Comment rendre une note qui n'est qu'une fourchette ?** (04 § 2.1)

| Solution | Effet |
| --- | --- |
| Couleur du palier de la borne basse | contraire au § 6.7.5.1 : la couleur doit correspondre à une valeur unique |
| **Anneau neutre et « ≥ N », jauge sans remplissage, deux repères** | aucune couleur sans valeur ; le spot reste « à vérifier » |
| Masquer le spot | contraire à REC-07 : « à vérifier » reste visible |

**Recommandée : la deuxième**, soumise à Félix (X-05), parce qu'elle touche la pastille validée.

#### Mise en œuvre pas à pas

1. **Relire les points à trancher** : ouvrir `docs/specifications-v3/README.md`, tableau « Points soumis à Félix », puis 02 et 03. Chaque point donne ses options, ses chiffres et une recommandation.
2. **Répondre** :
    - soit en une phrase : « J'approuve les recommandations des documents 02 et 03 » ;
    - soit point par point : « AP-05 : plafond plutôt que veto ».
3. **Consigner** (par Claude, à la réponse) :
    1. une ligne par décision dans `docs/DECISIONS_LOG.md`, avec l'heure ;
    2. V3-031 passe point par point de « À DÉCIDER » à « VALIDÉE » ;
    3. `node tests/pare-feux.mjs --instantane` enregistre les décisions validées.
4. **Vérifier la cohérence** après toute modification d'un document de spécification : `node tests/specifications-v3.mjs` doit afficher `354/354`. Si une exigence, un critère ou un composant manque, le test le nomme.
5. **Recalculer l'étude** de la note ajustée après un changement de réglage :
    1. modifier `B0` ou `BORNES` dans `scripts/specifications-v3/ajustement-note.mjs` ;
    2. lancer `node scripts/specifications-v3/ajustement-note.mjs` ;
    3. reporter les nouveaux chiffres dans 03 § 4.3, que le test compare cellule par cellule.
6. **À la phase 10**, écrire les tests du document 07 avant le code. Les contrats cibles sont en 06 § 2.

### 5. Livrables

| Livrable du référentiel | Fichier |
| --- | --- |
| Spécifications finales V3 | `docs/specifications-v3/` (README et 01 à 08) |
| Contrats de données et d'interaction | 06 § 2 et § 3 ; 04 § 8 |
| Critères d'acceptation | 01 (AC-P1-01 à AC-P14-02, AC-UX-01 à AC-UX-09) ; 07 (tests) |
| Matrice de traçabilité | `data/specifications-v3/tracabilite.json` ; 08 |
| Étude de la note ajustée | `scripts/specifications-v3/ajustement-note.mjs` ; `data/moteur-bord/ajustement-phase-9.json` |
| Contrôle automatique | `tests/specifications-v3.mjs` (dans `npm test`) |

### 6. Git et état du dépôt

- **Commits** : 21 commits atomiques, rapport compris, tous poussés. `main` est inchangée et rien n'est fusionné.
- **Proposition** : n° 30, en brouillon vers la branche de la phase 8.
- **`src/`** : aucun fichier touché.
- **Données** : aucun spot touché, aucun secret, rien du journal de Félix.
- **Veille** : aucune trace de la campagne « wfx » de novembre 2026 sur le dépôt (§ 10) : ni branche `wfx-docs` ou `ci-check-NNNN` parmi les 31 branches, ni proposition « docs: dependency audit notes », ni commit « ci: refresh build cache », ni workflow inattendu. Les workflows présents sont `collecte-spots.yml`, `contrat-ign.yml`, `contrat-open-meteo.yml`, `epreuve.yml` et `tests.yml`.

### 7. Preuves

> Mise à jour du 3 déc. 2026 : voir l'encadré du § 2 (points tranchés, `cross-spawn` mis à jour).

Contrôles pendant la phase :

| Commande | Code | Résultat |
| --- | --- | --- |
| `node tests/specifications-v3.mjs` | 0 | 354/354 ; sabotage vérifié : un chiffre faussé dans 03 fait échouer le test |
| `node scripts/specifications-v3/ajustement-note.mjs --verifier` | 0 | étude à jour |
| `npm run -s lint` | 0 | 19/19 règles |
| `npm run -s typecheck` | 0 | — |
| `node tests/pare-feux.mjs` | 0 | 2124/2124 |
| `npm run -s verifier` | (voir § 7 bis) | — |

#### 7 bis. Suite complète et CI

`npm run -s verifier`, lancé le 1er déc. sur 216acf9 (avant les corrections de la revue, qui ne touchent que des documents et le test des spécifications, relancé ensuite à 354/354) : **7 suites sur 8 au vert**.

| Suite | Code | Résultat |
| --- | --- | --- |
| construction sans écart | 0 | — |
| npm test | **1** | une seule vérification en échec, dans l'e2e du site V2 gelé : « carte de l'accueil : toucher un spot donne sa note » (848/849). Le clic au centre de la pastille de Trévignon tombe sur celle de l'Aven et du Bélon. **Échec antérieur à la phase** : reproduit à l'identique sur le dernier commit de la phase 8 (e1e446c), relancé seul deux fois ; il dépend du jour, pas de ce travail (aucun fichier de `src/` ni du site V2 touché). Non corrigé : ce test protège le site en ligne, et le changer demanderait l'accord de Félix |
| accessibilité | 0 | 0 violation |
| mise à jour sans perte | 0 | 12/12 |
| prototype V2 | 0 | 244/244 |
| prototype V3 | 0 | 227/227 |
| marque | 0 | 35/35 |
| indicateurs | 0 | aucun recul |

**CI de la proposition n° 30** : « contrat » et « ign » au vert ; « tests » **en échec** dès l'étape des bibliothèques. Une faille **critique** a été publiée fin novembre sur `cross-spawn` 7.0.6 ([GHSA-ghv9-86vm-4v8m](https://github.com/advisories/GHSA-ghv9-86vm-4v8m) : injection de commande sous Windows, en lançant des fichiers batch). C'est une dépendance de développement (ESLint, c8), jamais publiée dans l'application. Les versions corrigées (7.1.x) datent du 29 nov. 2026 : la règle des 7 jours (PF-47) les refuse jusqu'au 6 déc. Accepter la faille d'ici là est une décision de sécurité : elle revient à Félix (§ 12), et rien n'a été contourné.

### 8. Résultats fonctionnels et qualité

| Indicateur | Valeur | Commentaire |
| --- | --- | --- |
| Exigences avec critère ou test | 85 sur 98 | 13 reports écrits, avec leur raison et leur phase (08 § 2) |
| Composants reliés au prototype et aux tests | 47 sur 47 | 7 nouveaux composants, sans prototype : marqués « nouveau » |
| K-08 sécurité documentée | 22 fiches sur 98 | inchangé (aucune fiche modifiée dans cette phase) |
| K-09 crédibilité | 48 sur 98 | inchangé |
| K-10 exactitude de la position | 69 sur 98 | inchangé |
| K-11 complétude moyenne | 64,4 % | inchangé |
| K-12 conformité réglementaire | 63 sur 98 | inchangé |
| K-01 à K-03 calibration | non mesurés | 3 sorties notées ; phase 13 |

- **Ce qui fonctionne** : chaque exigence a une spécification ; chaque référence de la matrice pointe vers quelque chose qui existe ; les chiffres cités dans 03 sont recalculés et comparés.
- **Ce qui ne fonctionne pas encore** : aucune fiche ne peut être SAFE, donc il n'y a aucun Top documenté (AP-09). Il n'y a pas de test utilisateur.
- **Ce qui reste incertain** :
    - l'hypothèse H9-01 (prises attendues proportionnelles à la note du modèle) ;
    - le bon réglage de la note ajustée sur de vraies sorties ;
    - la lisibilité de la pastille sans nombre.

### 9. Matrice des exigences

| Exigence (phase 9) | État en fin de phase | Preuve, ou écart |
| --- | --- | --- |
| REC-12 | spécifiée ; acceptation en phase 10 | 05 § 7 ; AC-UX-05 ; T-AFF-04 |
| SEC-03 | spécifiée ; relais en phase 10 | 04 § 4 ; 06 § 3 ; T-SRV-02 |
| SEC-05 | spécifiée, **soumise à Félix** | AP-09, AP-10 ; aucune mise en ligne sans sa décision |
| SPOT-04 | spécifiée | AC-P3-03 |
| BAT-03, BAT-06, BAT-07, BAT-09, MET-02 | spécifiées ; acceptation en phases 12 et 13 | 01 P11 ; 03 § 8 ; 06 § 6 ; 05 C-27 |
| BAT-04, BAT-05 | **écart écrit** | seuils BATEAU (questions 16 à 25) toujours à valider par Félix ; verdict BATEAU gelé (AC-P11-02) ; phase 13 |
| QA-02, QA-03, OPS-01, SPOT-01, BAT-01 | tenues ou prévues | 07 ; CI ; branche ; aucun spot touché |

Tableau complet : `docs/regles/EXIGENCES.md` et `data/specifications-v3/tracabilite.json`.

### 10. Red-team et risques

**Passe 1, auteur.** Constats trouvés et corrigés pendant la rédaction :
- la note du panneau Météo « somme égale à la note » contredisait la formule P × somme (X-03) ;
- une valeur de plafond inventée pour la Confiance au Cotentin, remplacée par « valeur non donnée par la phase 7, effet nul aujourd'hui » ;
- Mousterlin mal qualifié dans AP-12 ;
- les délais des services non IGN, et la validité d'une position, sont maintenant marqués « proposés » ;
- le test acceptait « phase 10 » comme raison de report : resserré, et 5 tests ajoutés au catalogue (T-NAV-01, T-NAV-02, T-MET-01, T-FIC-01, T-PRO-01).

**Passe 2, relecteur indépendant** (agent séparé, en lecture seule, avec une grille de 8 points). Bilan : 1 MAJEUR, 6 MINEURS, 4 REMARQUES. Tous les chiffres de 02 et de 03 ont été vérifiés dans leurs sources. Constats et reprises :

| Constat | Reprise |
| --- | --- |
| **MAJEUR** : « un point refusé garde le comportement actuel » aurait ramené, pour AP-09, la règle permissive (donnée de sécurité inconnue au vert) | exception de sécurité écrite (02 § 0 et § 7) : sans AP-09 (a), le moteur V3 n'est pas implémenté ; l'option (b) n'est jamais le défaut ; contrôlé par le test |
| Le test pouvait passer à vide (casse, chiffres de 03 non comparés, tableau de 08 non recalculé) | approbation détectée sans tenir compte de la casse ; cellules de 03 § 4.3 comparées au fichier ; totaux de 08 recalculés ; essai de sabotage fait |
| D6-10 (seuils de vent) classée « validée » sans être posée | ajoutée à AP-10 |
| Questions déjà ouvertes absentes (confirmation des phases 6 et 7, Q7-01 à Q7-03, engagement, BATEAU) | rappelées dans le README, sans être reposées |
| « Bruit de 5 ou 6 points » trop optimiste | « 5 à 8 points » |
| X-05 (pastille sans nombre) marqué résolu alors qu'il touche un rendu validé | « proposée à Félix » |
| Couleur de « Non recommandé » contradictoire | pastille grise, signe rouge dans la fiche et la liste |
| Remarques : limites de l'étude, export « coché par défaut », valeurs d'exemple | écrites |

**Risques résiduels** :
- **Top vide** pendant des semaines si AP-09 (a) est approuvé et que les fiches ne sont pas documentées. Ce n'est pas un défaut : c'est l'effet de la règle de sécurité. La réponse est de documenter les fiches (Q7-03, retours de terrain de Félix).
- **H9-01** : si les prises ne suivent pas la note du modèle, la note ajustée corrige le spot pour un mauvais motif. Elle se mesurera à 40 sorties.
- **Biais d'activation** : un spot moins bon met plus longtemps à descendre qu'un meilleur à monter (03 § 4.3).
- **Pas de test utilisateur** avant l'intégration (AC-UX-01).

#### Menaces actuelles et parades

Veille faite le 1er déc. 2026. Elle complète celle du 25 nov. (`docs/security/THREAT_MODEL.md`), dont les parades restent en place.

| Menace (2026) | Comment elle frappe | Parade dans SPUMY | État |
| --- | --- | --- | --- |
| Campagne « wfx » (wfx Phantom, wfx Loot), à partir du 10 nov. : comptes GitHub détournés (jetons volés, dont un jeton OAuth du GitHub CLI) ; 4 837 comptes et 61 764 dépôts touchés selon Aikido ; voleur exécuté dans au moins 1 806 dépôts | une proposition-sonde « docs: dependency audit notes » sur une branche `wfx-docs`, puis trois charges : étapes ajoutées à un workflow (« ci: refresh build cache »), script caché lancé par un `postinstall` npm, ou nouveau workflow `build-audit-*.yml`. La charge vole les secrets, échange le jeton OIDC contre des accès au nuage, puis efface ses traces en une minute | aucun secret dans le dépôt ni dans la CI ; installation sans scripts (`npm ci --ignore-scripts`) ; workflows inscrits au registre (un nouveau fait échouer les tests) ; actions épinglées ; `main` protégée | **contrôlé le 1er déc.** : aucune trace sur le dépôt (§ 6) |
| Vers npm Miasma (nouvelle variante) et IronWorm (juin) : ils visent aussi les clés des outils d'IA de programmation | une bibliothèque piégée se republie avec les jetons volés | mêmes parades que pour ChainDrop (verrou intègre, installation sans scripts, versions récentes refusées) | en place, contrôlé par les pare-feux |

**Recommandations pour Félix**, non automatisables, par ordre d'importance :
1. Révoquer les autorisations OAuth et les jetons GitHub dont tu ne te sers plus, en particulier ceux du GitHub CLI : Settings, Applications, Authorized OAuth Apps ; puis Developer settings, Tokens.
2. Garder la double authentification par clé de sécurité ou par application, jamais par SMS.
3. Dans les réglages du dépôt : Actions, General, « Workflow permissions » en lecture seule.

Sources (lues le 1er déc. 2026) :
- [Cloud Security Alliance, note de recherche sur la campagne wfx, 12 nov. 2026](https://labs.cloudsecurityalliance.org/research/csa-research-note-wfx-github-ci-secret-stealer-20261112-csa/)
- [StepSecurity, « wfx Phantom: the GitHub Actions secret stealer »](https://www.stepsecurity.io/blog/wfx-phantom-the-github-actions-secret-stealer)
- [Techaeris, attaque de GitHub Actions, 12 nov. 2026](https://techaeris.com/2026/11/12/github-actions-attack-hits-1835-repos/)
- [The Hacker News, IronWorm et nouvelle variante de Miasma, juin 2026](https://thehackernews.com/2026/06/ironworm-and-new-miasma-worm-variant.html)
- [Cloud Security Alliance, Miasma et IronWorm](https://labs.cloudsecurityalliance.org/research/csa-research-note-miasma-ironworm-ai-coding-supply-chain-202/)

### 11. Qualité et conformité

- **Aucune fabrication** : chaque chiffre vient d'un fichier du dépôt, ce que le relecteur a vérifié. Les valeurs proposées sont marquées « proposé », « hypothèse » ou « exemple ».
- **Décisions validées** : aucune n'est retirée. Celles qui touchent un rendu validé sont soumises (X-04, X-05).
- **Sécurité** : aucune règle ne rend un spot praticable à tort ; l'ajustement ne touche jamais la sécurité (03 § 4.5).
- **Vie privée** : rien du journal de Félix ; l'étude est synthétique.
- **Règles absolues** : deux scores seulement ; pas de Pertinence ; aucun découpage géographique (X-10) ; un seul slogan ; pas de « V2 » à l'écran.

### 12. Questions utilisateur et décisions attendues

> Mise à jour du 3 déc. 2026 : voir l'encadré du § 2 (points tranchés, `cross-spawn` mis à jour).

**Posée maintenant (une seule, la bloquante)** : **AP-09**. Tant qu'une fiche n'a pas ses données de sécurité (accès selon la marée, engagement, houle supportée, réglementation locale), le spot reste-t-il « à vérifier », quitte à ce que le Top 3 BORD soit vide aujourd'hui ? C'est la règle recommandée (a).

**Ensuite, en une réponse groupée** :
- AP-01 à AP-08 et AP-10 à AP-13, contrat du moteur (document 02) ;
- AE-01 à AE-06, moteur environnemental et journal (document 03) ;
- X-04 (vent en nœuds) et X-05 (pastille sans nombre) ;
- validation d'ensemble des documents 01 et 04 à 08 ;
- fiches à revoir (02 § 3) : Pointe du Raz, Sainte-Marguerite, Goury, Paluden.

**Pour que la CI repasse au vert** (sans urgence, aucune mise en ligne n'est en jeu) : la faille `cross-spawn` (§ 7 bis). Deux voies : (1) l'accepter jusqu'au 7 déc., avec sa raison écrite, puis mettre à jour ; (2) attendre le 6 déc. et mettre à jour sans l'accepter. Recommandée : (2), puisque rien ne presse. Et le test e2e du site V2 qui échoue selon le jour : le laisser tel quel ou le rendre indépendant du jour.

**Déjà ouvertes, non reposées** : confirmation des phases 6 et 7 ; Q7-01 à Q7-03 ; niveaux d'engagement ; seuils BATEAU (questions 16 à 25).

### 13. Prochaine phase proposée

**Phase 10 du référentiel** (implémentation du moteur et des parcours), avec son propre jeton.
- **Prérequis** :
    - les approbations de cette phase, au moins AP-09 ;
    - la validation de la phase 9 par Félix ;
    - le jeton « APPROVED — PROCEED TO PHASE 10 ».
- **Premier travail** :
    - écrire les tests du document 07 avant le code ;
    - remplacer les contrats JSDoc (06 § 2) ;
    - documenter en priorité les données de sécurité des fiches.

### 14. Arrêt

Livrables de la phase 9 terminés. Statut : **IN PROGRESS, en attente de Félix**. TESTED n'est pas revendiqué : `npm test` sort en code 1 (un échec antérieur à la phase, § 7 bis) et la CI est rouge (faille `cross-spawn` à arbitrer). La validation reste à Félix lui-même. Il n'y a ni phase 10 sans son propre jeton, ni rien de planifié au-delà. Aucun changement du moteur dans `src/` avant les approbations de cette phase.

### Complément du 2 déc. 2026 (réponses de Félix et travaux qui en découlent)

**Décisions de Félix** (journal des décisions, 2 déc. 2026, de 9 h 24 à 10 h 57 ; tableau complet : `docs/specifications-v3/02-CONTRAT-MOTEUR-BORD.md` § 0 bis et document 03) :
- tous les points AP-01 à AP-13 et AE-01 à AE-06 ont une réponse ; X-04 (vent en nœuds) et X-05 (pastille neutre) approuvés ;
- **vent** : au bord, « à vérifier » quand les rafales atteignent force 5, « non recommandé » au-dessus ; en bateau, force 4 et au-dessus ; rafales inconnues : vent moyen + 1 force ;
- **note d'un spot** : un seul chiffre, sans libellé, au bord comme en bateau ; part de la pratique fixée par Claude sur délégation (`w = ΣΛ / (b₀ + ΣΛ)`, comptée sur le spot) ;
- **moteur** : forme « régression » retenue (régression sur le logarithme du taux de prise), poids théoriques puis affinés ;
- **AP-12** : deux phases de marée refusé ; consigne propre au spot, ou départementale si son application au spot est vérifiée ;
- **phases 6 et 7** : validées par Félix sous condition d'architecture inchangée ; la vérification de la condition est faite par Claude (INFÉRÉ : paramètres et affichage changés, architecture inchangée) et soumise à Félix.

**Travaux ajoutés** :

| Livrable | Fichier |
| --- | --- |
| Facteurs et poids théoriques, forme mathématique, recherche des facteurs majeurs | `docs/moteur-bord/FACTEURS-ET-POIDS.md` |
| Recherche sur la lumière en milieu naturel ; proposition AP-06 bis | `docs/moteur-bord/08-LUMIERE-PHASE-9.md` |
| Effet mesuré de la règle des rafales | `scripts/specifications-v3/effet-rafales.mjs`, `data/moteur-bord/rafales-phase-9.json` |
| Sécurisation des données des API, signe « ! », chiffre unique | documents 03, 04 et 06 |
| Contrôle de cohérence des décisions (relecteur indépendant) | constats repris dans les documents et le journal |

**Ce que mesure l'effet des rafales** (252 journées-guides archivées, soit 36 dates × 7 guides, de 6 h à 21 h, bornes de Beaufort de l'OMM, aux points de prévision des spots ; rafales du premier modèle seulement) :

| Règle | Heures sans alerte de vent | « À vérifier » | « Non recommandé » | Journées sans aucune heure libre |
| --- | --- | --- | --- | --- |
| 13 nov. (vent moyen 6 et 8, rafales 60 et 90 km/h) | 90,2 % | 9,7 % | 0,1 % | 1 sur 252 |
| 2 déc., bord (rafales force 5 et au-dessus) | 50,5 % | 24,0 % | 25,6 % | 20 sur 252 |
| 2 déc., bateau, aux mêmes points côtiers (rafales force 4 et au-dessus) | 26,3 % | 24,1 % | 49,5 % | 60 sur 252 |

La conversion des rafales en force Beaufort, comparée aux mêmes seuils, est une lecture de Claude (INFÉRÉ), soumise à Félix. La nouvelle règle est beaucoup plus prudente : au bord, une heure sur deux porte une alerte de vent, et en février 81,5 % des heures sont « non recommandé ». C'est la décision de Félix ; la mesure lui est présentée pour qu'il la juge en connaissance de cause.

**Contrôles** : `node tests/specifications-v3.mjs` 365/365 après correction de l'échelle de Beaufort (code 0) ; `node tests/pare-feux.mjs` 2137/2137 (code 0). La CI reste rouge pour la seule faille `cross-spawn` (mise à jour approuvée par Félix, après le 6 déc.). Le test e2e de Trévignon, antérieur à la phase, attend l'accord explicite de Félix pour être corrigé.

**Encore à décider par Félix** : AP-06 bis (poids de la lumière) ; garder ou adoucir la règle des rafales au vu de la mesure ; validation d'ensemble de la phase 9.

**Statut** : IN PROGRESS, en attente de Félix ; TESTED n'est pas revendiqué tant que `npm test` et la CI ne sont pas au vert.

### Relance de la phase 9 — passe 2 (3 déc. 2026, 13 h 31)

Organisation en quatre passes (Félix, 3 déc. 2026, 8 h 44 ; `docs/phases/PHASE-9-PASSES.md`). La passe 1 (8 h 24) n'a laissé ni commit ni état : la passe 2 a repris son travail. Le rapport complet en 14 parties sera refait par la passe 4 (samedi 6 déc.).

| Point du cadrage | Fait | Où | Statut |
|---|---|---|---|
| 1. Deux scores | la « Pertinence (0 à 100) » du BATEAU, troisième score contraire à V3-006, devient des filtres de faisabilité | `docs/SPEC-MOTEUR-BATEAU.md` § 5 | retrait : décision validée ; filtres VALIDÉS (Félix, 3 déc. 2026, 17 h 46 ; route rangée à part) |
| 2. Vent | seuils, exemples en nœuds et bornes de Beaufort cohérents (02, 04, tests) | — | conforme |
| 3. Houle en BATEAU | hauteur significative, cambrure, raz : seuils par catégorie, chacun VÉRIFIÉ, INFÉRÉ ou HYPOTHÈSE | `docs/SPEC-MOTEUR-BATEAU.md`, SEC_HOULE | VALIDÉE (Félix, 3 déc. 2026, 17 h 43) |
| 4. Lumière | les deux réponses de Félix vérifiées une à une : deux sources citées hors sujet (larves d'élevage, truite), aucune affirmation confirmée telle quelle chez le bar sauvage ; interdiction de la lumière : nationale pour la chasse sous-marine, régionale (Bretagne, DIRM NAMO) pour la ligne | `docs/moteur-bord/11-LUMIERE-VERIFICATION-RELANCE.md` | recommandation (b) d'AP-06 bis maintenue ; **décidé par Félix le 3 déc. 2026, 14 h 22 : 15 points** |
| 6. Trévignon | e2e : toucher d'un point réellement visible de la pastille (`document.elementFromPoint`), zoom au besoin ; rejouable à toute date (`E2E_DATE`) ; V3 : AC-UX-10 et T-AFF-09 | `tests/e2e.mjs`, 01, 07 | e2e 850/850 le 3 déc., 851/851 au 2 déc. ; autres dates en cours |
| 7. Gemini | références vérifiées : 1 introuvable (Cerezo Valverde 2005), 1 mal attribuée (PMC9374223 : Stavrakidis-Zachou et al. 2022), « Montgomery 2021 » non vérifiable, chiffres BARGIP mal attribués (2023, pas 2019), « 4,7 km² » absent de la source, optimum thermique 22 à 24 °C ; apports retenus intégrés (sorties suivies en direct, prévisions archivées, vent rapporté à la côte, blocs chronologiques pour K-01 à K-03) | `10-EXAMEN-PROPOSITION-GEMINI.md` § 7 ; 03 § 3.2 ; 06 | D1 refusé, D2 sans objet, D3 et D4 acceptés (Félix, 3 déc. 2026) |
| Guide d'architecture | rédigé ; 8 schémas Mermaid rendus sans erreur | `docs/architecture/GUIDE-ARCHITECTURE.md` | relecture en passe 3, publication en passe 4 |
| Cohérence avec le journal | AP-09, approuvé par Félix le 2 déc. (option stricte, signe « ! »), était encore présenté comme « le point qui bloque » dans 02, le README et la continuité : corrigé | 02, README, GUIDE-DECISIONS, continuité | corrigé |

**Nouveau point pour Félix** : la licence gratuite d'Open-Meteo couvre un usage non commercial ; une application avec abonnement ou publicité devrait prendre un plan payant (sans effet tant que V3-005 tient : usage privé, gratuit).

**Méthode** : trois recherches faites par des agents séparés, sur des sources lues, puis une relecture indépendante en lecture seule (13 affirmations revérifiées, calculs refaits, spécifications confrontées au journal), dont les constats sont corrigés (facteur 1,25 sur Hm0 à la côte, PMC9374223, X-04 et X-05 validés, prévisions archivées rattachées à D1). La passe 3 finit cette relecture. e2e : le toucher de Trévignon passe aux quatre dates essayées ; au 21 juin 2027, un autre contrôle échoue (onglet Leurres de Logonna), à analyser. Aucun changement dans `src/`.

**Décidé le 3 déc. 2026, 14 h 22** : AP-06 bis, lumière à 15 points au départ ; à 17 h 43, seuils de houle en BATEAU validés ; à 17 h 46, filtres de faisabilité en BATEAU validés (route à part) ; à 17 h 53, D1 refusé (toute sortie complète compte). **Encore à décider par Félix, une question à la fois** : (D1 à D4 tranchés : D1 refusé, D2 sans objet, D3 accepté avec un faible poids, D4 accepté à 17 h 59) ; prévisions archivées validées (3 déc. 2026, 18 h 25) ; validation d'ensemble.

### Relance de la phase 9 — revue complète et passe 3 (3 déc. 2026, 19 h 01)

Demande de Félix (3 déc. 2026, 18 h 58) : revue complète de cohérence, puis passe 3. Rapport de la revue : `docs/rapports/v3/REVUE-COHERENCE-2026-12-03.md` (39 constats, 36 corrigés, 3 acceptés).

| Point | Fait | Où | Statut |
|---|---|---|---|
| `cross-spawn` | 7.0.6 → 7.1.0 (décision de Félix, 3 déc., 8 h 50) ; changement lu, signature vérifiée, exception datée au délai de 7 jours | `package-lock.json`, `tests/pare-feux/failles-acceptees.json` | fait ; `npm audit` sans faille ; CI verte sur `b72e9c3` |
| Relecture n° 1, points restants | 8 affirmations de SEC_HOULE et de l'archive Open-Meteo revérifiées sur les sources primaires par un agent séparé : toutes confirmées ; liens reportés ; couverture d'AROME France (hors HD) seulement depuis janvier 2024 | `data/knowledge/bateau.json` (`sec-houle`), `10-EXAMEN-PROPOSITION-GEMINI.md` § 7, document 03 | fait |
| Autres paramètres du moteur | marée, coefficient, vent, présence, température remis en question sur leurs sources ; niveaux de preuve corrigés (marée N4, coefficient : SHOM) ; trois propositions de changement de tables V2 | `docs/moteur-bord/12-PARAMETRES-RELANCE.md` | P-1 à P-3 **à décider par Félix** (passe 4, une question à la fois) |
| Relecture n° 2 (produit et technique) | agent séparé ; contre-vérifiée ; corrigés : contrats manquants (`Spot`, `Fiche`, `JournalVue`, `ConseilLeurres`, `ApresSorties`), part des sorties dans `Ajustement`, budget d'appels et quota, stockage plein et photos, fusion des versions, identité du pêcheur, format d'export, politique de sécurité de la page, groupe de pastilles (AC-UX-10), écarts du prototype nommés, liens profonds, libellés, renvois | documents 01, 03, 04, 05, 06, 07, matrice | fait ; restes listés ci-dessous |
| e2e de juin | l'échec du 21 juin 2027 venait du test : à Logonna, le leurre conseillé est un souple nagé « sans plomb », et le test exigeait un chiffre sur la ligne « Poids ». Le test accepte désormais un grammage ou « sans plomb » ; rien d'autre n'est affaibli | `tests/e2e.mjs` l. 624-626 | corrigé ; e2e 848/848 au 21 juin 2027 et 850/850 au 3 déc. 2026 (codes 0) |

**Restes pour la passe 4** (relecture n° 2 ; faits par la passe 4 le 4 déc. 2026, voir § 9 et § 10 en tête de rapport) :
- matrice : 16 exigences sans test, 19 critères et 25 tests hors matrice ; liens exigence → test qui ne prouvent pas l'exigence (SPOT-06, BAT-01, DAT-02) ; MAP-05 (attribution) et RTE-04 (« jusqu'au poste ») à spécifier ;
- indicateurs : K-02 (seuil à 40 sorties contre « aucun verdict avant 400 », AP-13), K-15 à K-17 (5 personnes contre 3 à 5 en AC-UX-01), K-22 et K-23 (aucune source de mesure réelle), K-34 (hors ligne non mesuré) : protocoles à aligner, sans changer de seuil validé sans Félix ;
- composants : `aria-valuenow` de C-10 sans note, état « indisponible » de C-02, états vides de C-50 et C-56.
