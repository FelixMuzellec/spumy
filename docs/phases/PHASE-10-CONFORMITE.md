# Phase 10 : reprise de conformité (à partir du 11 déc. 2026, 19 h 01)

**Demande de Félix** (11 déc. 2026, 9 h 52) : « Il y a des gros écarts entre la version 10 livrée et le cahier des charges. » Claude a proposé de ne pas valider la phase 10 et de lancer une reprise de conformité, avec un contrôle de clôture renforcé. Félix a choisi « Ce soir » (vers 9 h 55). La reprise se fait en sessions neuves : le 11 déc. à 19 h 01, avec une reprise automatique le 12 déc. à 0 h 01.

## Constat (mesuré par Claude le 11 déc. 2026, vers 9 h 53, sur `be24c7c`)

- **Exigences dont la réalisation est prévue en phase 10** (`data/specifications-v3/tracabilite.json`) : 80. Seules 38 sont `accepte` dans `tests/pare-feux/exigences.mjs`. Les 42 autres se répartissent ainsi :
  - 12 `ecart`, écrits par la session elle-même ;
  - 9 `specifie` ;
  - 8 `prototype` ;
  - 13 sans état.

  Le rapport `PHASE-10.md` annonçait « 33 acceptées, 8 écarts ».
- **Non acceptées** : POS-03, REC-03, REC-06, REC-08, REC-09, REC-11, SEC-02, SEC-04, MAP-02, MAP-07, MAP-09, SPOT-05, SPOT-06, SPOT-08, SPOT-09, JRN-01 à JRN-06, PRO-01, PRO-03, BAT-06 à BAT-09, MET-01 à MET-05, UX-03, UX-04, UX-06, UX-07, UX-09, OFF-02, OFF-04, OFF-05, PRV-04, QA-02.
- **Tests d'acceptation** : 64 des 123 identifiants `T-…` de `07-ACCEPTATION-ET-TESTS.md` n'apparaissent dans aucun test, et 23 des 28 critères `AC-…` non plus. Exemples : T-JRN-01 à 06, T-LEU-01 à 04, T-MET-02 et 03, T-AJ-01 à 13, T-FIC-01 à 04, T-ACC-01 à 04 et 06, T-PERF-01, 02, 05 et 06.
- **Cause** : la clôture accepte un écart écrit par la session elle-même ; rien ne vérifie qu'un test cité existe ; le rapport n'est pas recoupé avec le registre.

## Méthode

1. **Statut.** La phase 10 repasse `IN PROGRESS` (continuité, rapport) ; elle n'est pas validée par Félix.
2. **Registre des écarts, généré.** Script `scripts/ecarts.mjs` (ou équivalent) qui produit `docs/rapports/v3/PHASE-10-ECARTS.md`. Pour chaque exigence et chaque critère de la phase, il indique :
   - le texte du cahier des charges ;
   - l'état ;
   - les tests cités, en disant s'ils existent et s'ils passent ;
   - l'écran concerné et l'écart observé.

   Le registre est régénéré à chaque lot.
3. **Contrôle de clôture renforcé** (pare-feux, PF-46). Une phase ne peut se déclarer terminée que si deux conditions sont réunies :
   - chacune de ses exigences est `accepte`, avec des tests cités qui existent et passent ;
   - ou bien elle est reportée par une décision de Félix lui-même, datée dans le journal, qui la cite.

   Une exigence sans état bloque. Le rapport ne peut pas annoncer d'autres chiffres que ceux du registre. Le contrôle est ajouté au test de sabotage, qui doit montrer qu'il attrape une clôture fautive.
4. **Comparaison écran par écran.** Pour chaque écran du site publié (https://felixmuzellec.github.io/spumy/bord-v3/), comparer au cahier des charges (`01`, `04`, `05`), au prototype validé (`src/prototype-v3/`) et au Design System, avec des captures téléphone (320 et 390 px) et ordinateur. Chaque différence entre au registre.
5. **Construction des manques du BORD**, dans l'ordre :
   - sécurité (SEC, REC) ;
   - Home, fiche et « Pourquoi ? » ;
   - Carte ;
   - Météo (MET) ;
   - Journal (JRN) ;
   - leurres conseillés et aide au grammage ;
   - ajout d'un spot (SPOT, T-AJ) ;
   - hors ligne (OFF) ;
   - ergonomie et accessibilité (UX, ACC) ;
   - budgets de vitesse (PERF), sans perte de qualité d'affichage.

   Chaque point est fait avec son test d'acceptation ; décisions de Félix des 4, 5, 10 et 11 déc. comprises (Home à 5 cartes dont une très proche ; aucune information « à vérifier » sur la carte, seulement les dangers avérés).
6. **Ce qui ne relève pas du BORD de la phase 10** (BATEAU, stockage de la phase 13, approbations en attente) n'est pas construit. Chaque point est présenté à Félix, un à la fois, pour un report qu'il décide lui-même.
7. **Relecture indépendante.** Au moins une passe confiée à un agent séparé (lecture seule, contexte minimal : registre, cahier des charges, captures), puis contre-vérifiée.
8. **Remarques de Félix.** Celles qu'il envoie, avec ou sans captures, entrent au registre en priorité.
9. **Clôture.** Registre à zéro écart non décidé, suite complète, CI verte, rapport `PHASE-10.md` refait d'après le registre (14 parties, PF-48), statut soumis à Félix. **Rien n'est republié** sur le site sans un nouvel accord de Félix.

## Barre de sortie : « résultat top tier » (Félix, 11 déc. 2026, 9 h 57)

Félix : « J'exige un résultat top tier. » La phase 10 ne peut être soumise à Félix que si **tous** ces critères sont remplis et prouvés dans le rapport (commande, code de sortie, capture ou mesure). À défaut, elle reste `IN PROGRESS`.

1. **Exigences.** Toutes les exigences BORD de la phase 10 sont `accepte`, avec des tests qui existent et passent. Les seules exceptions sont les reports décidés par Félix lui-même, datés dans le journal.
2. **Tests d'acceptation.** Tous les identifiants `T-…` et `AC-…` de `07-ACCEPTATION-ET-TESTS.md` qui relèvent du BORD de la phase 10 existent dans les tests et sont verts.
3. **Écrans.** Aucun écart non décidé avec le cahier des charges, le prototype validé et le Design System, sur téléphone (320 et 390 px) et sur ordinateur, en thème clair et en thème foncé (Félix, 11 déc. 2026, 20 h 40 : « Tu ne m'as pas présenté de version claire et foncée » ; `node scripts/captures-v3.mjs --prefixe clair --theme clair` et `--prefixe sombre --theme sombre`). Les captures avant et après sont jointes au registre. Les décisions de Félix du 11 déc. sont respectées (Home à 5 cartes dont une très proche ; sur la carte, seulement les dangers avérés).
4. **Accessibilité.** WCAG 2.2 AA : aucune violation sérieuse ou critique d'axe sur chaque écran ; clavier, texte agrandi à 200 % et mode plein soleil vérifiés.
5. **Performance avec qualité.**
   - Budgets validés tenus (blocage ≤ 200 ms, au plus 16 tuiles et 800 Ko au premier affichage de la carte, relevé par Félix le 17 déc. 2026, 17 h 29, K-22 et K-23 mesurés en laboratoire).
   - Aucune perte de qualité visible : définition servie ≥ 2 fois la largeur affichée, contrôlée par comparaison d'images.
6. **Sécurité.** Aucune règle assouplie ; aucune donnée inconnue au vert ; tests de sécurité et pare-feux verts, sabotage compris.
7. **Indicateurs.** Aucun recul sur la référence (`data/kpi/reference.json`) ; chaque indicateur dû en phase 10 est mesuré.
8. **Relecture indépendante.** Aucun défaut bloquant ni majeur ouvert ; chaque constat porte sa réponse.
9. **Rapport.** Ses chiffres sont ceux du registre, contrôlés par un test. Il dit honnêtement ce qui reste et pourquoi.
10. **Remarques de Félix.** Toutes celles reçues avant la soumission sont traitées, ou présentées pour décision.
11. **Icône d'application** (Félix, 11 déc. 2026, 10 h 24).
    - Contenu : les icônes de la V3 sont le symbole sans anneau crème sur le marine #172B3A, et le manifeste propre à la V3 est en place.
    - Preuves : `python3 -I tests/brand.py` vert, contrôle négatif compris, et captures de l'écran d'accueil iPhone et Android (section « Icône d'application »).
12. **Couverture des spots** (Félix, 11 déc. 2026, 10 h 28 et vers 10 h 51).
    - Contenu : les fiches d'Étel, du Berchis, de Penvins, de l'Arcouest et de l'île Callot existent ; les postes à un seul éditeur et les zones de chasse sous-marine atteignables du bord sont intégrés selon la décision de Félix ; les huit zones restantes sont recherchées.
    - Preuves : `node tests/couverture-v3.mjs --cloture` sort avec le code 0, et `node tests/spots-v3.mjs` est vert (section « Couverture des spots »).

13. **Règle permanente de qualité** (Félix, 11 déc. 2026, 11 h 22 ; `CLAUDE.md`, PF-52). Le contrôle de clôture existe et passe, avec un test de sabotage par point :
    - il est tiré du cahier des charges : les identifiants `T-` et `AC-` sont présents dans les tests, et les tests cités existent et sont verts ;
    - il refuse tout écart sans décision datée de Félix ;
    - il exige le rapport de contrôle indépendant `PHASE-NN-CONTROLE.md` et les captures comparées ;
    - il vérifie que chaque décision de Félix est testée partout où elle s'applique ;
    - il ne lit plus une phase comme close parce que son rapport existe : il exige le statut validé par Félix.

La barre compte donc **13 critères**. Les critères 11 et 12 ont été ajoutés le 11 déc. vers 11 h 10, à la question de Félix « C'est inscrit dans la phase 10 ? ». Le critère 13 a été ajouté à 11 h 22. Une session dont la consigne parle de « 10 » ou de « 12 critères » applique les 13.

## Organisation en trois sessions (Félix, 11 déc. 2026, 10 h 01)

> **Remplacée le 11 déc. 2026 à 20 h 40** : à la demande de Félix, la suite de la phase 10 se fait en dix sessions à partir du jeudi 17 déc. à 8 h 01 ; le déroulé est dans `docs/phases/PHASE-10-SESSIONS.md`. Le texte ci-dessous reste comme trace.

Félix : « Ça serait trop long. Tu dois m'envoyer une version aboutie top tier respectant scrupuleusement le cahier des charges que l'on s'est fixé pendant notre conversation. Si cela nécessite 3 sessions avec une version de contrôle et de correction. Fais le. »

Conséquences :
- Aucune liste de remarques n'est attendue de Félix. Le point 8 de la méthode et le critère 10 de la barre de sortie portent sur les remarques déjà consignées au journal et dans la conversation.
- Le cahier des charges qui fait foi : `docs/specifications-v3/`, le journal des décisions, ainsi que `PHASE-10-AJOUTS-FELIX.md` et `DECISIONS-2026-12-04-POINTS-PHASE-9.md`.

| Session | Quand | Rôle |
|---|---|---|
| 1. Construction | 11 déc., 19 h 01 ; reprise le 12 déc. à 0 h 01 | Points 1 à 6 de la méthode : registre généré, clôture renforcée et son test de sabotage, comparaison écran par écran, construction de tous les manques du BORD, chacun avec son test |
| 2. Contrôle | 12 déc., 5 h 01 | Audit indépendant, sans corriger, comme si un autre avait tout produit : registre régénéré, suite complète, captures de chaque écran, confrontation point par point avec la barre de sortie, relecture par un agent séparé. Sortie : `docs/rapports/v3/PHASE-10-CONTROLE.md`, liste des défauts classés (bloquant, majeur, mineur) avec leurs preuves |
| 3. Correction | 12 déc., 10 h 01 ; reprise à 15 h 01 | Correction de chaque défaut du contrôle, avec un test qui l'empêche de revenir ; nouvelle vérification des points corrigés par un agent séparé ; barre de sortie complète ; rapport `PHASE-10.md` refait d'après le registre |

- Une session qui trouve la précédente inachevée la termine d'abord.
- Une session qui trouve la précédente en cours (dernier commit de moins de 20 minutes) ne fait rien.

**Estimation et reprises de secours** (Félix, 11 déc. 2026, 11 h 09 : « Combien de session as tu besoin alors ? »).
- Estimation de Claude (INFÉRÉ, pas une mesure) : 6 à 7 sessions, dont 3 pour la construction, 1 pour le contrôle et 2 à 3 pour la correction. Le travail ajouté le matin (icône, couverture des spots, postes à un seul éditeur) le justifie.
- Le plan en prévoyait 5. Deux reprises de secours sont ajoutées, le 12 déc. à 20 h 01 et le 13 déc. à 1 h 01. Elles ne font rien si la phase est déjà soumise.
- Chaque session reprend au point consigné, sans rien refaire, dans l'ordre construction → contrôle → correction.
- Si le travail ne tient pas, la dernière session écrit à Félix ce qui est fait, ce qui reste et le nombre de sessions encore nécessaires.

**Livraison à Félix.** C'est ainsi que Claude lit « m'envoyer une version aboutie », ce que Félix peut corriger. Quand toute la barre de sortie est remplie et prouvée :
- la mise à jour de la V3 en ligne (`/spumy/bord-v3/`, où Félix a placé la V3 le 11 déc.) est préparée en proposition vers `main`, en brouillon, CI verte ; la V2 publiée ne change pas ; le retour arrière est documenté ;
- Félix reçoit le rapport et le lien de la proposition, et la phase lui est soumise ;
- la fusion, donc la mise en ligne, se fait seulement avec son accord explicite (règle du dépôt, inchangée).

Si la barre n'est pas remplie, aucune proposition n'est faite : Félix reçoit l'état exact et ce qui manque.

## Icône d'application (Félix, 11 déc. 2026, 10 h 17 à 10 h 24)

Félix a demandé si l'icône du téléphone serait le poisson avec le cercle orange. Claude a répondu que oui, avec le médaillon sur fond crème. Félix : « Non ce n'est pas l'icône validé de l'application ». Sur une planche de trois icônes, il a choisi le n° 2, « symbole sur marine » (décision au journal ; modifie V3-027, « icônes sur le fond crème »).

**Icône validée.** Le symbole de la correction du 23 nov., c'est-à-dire le disque orange et le poisson sans anneau crème (`assets/brand/v3/spumy-symbole-744.png`), posé sur le marine de l'application, #172B3A (`PALETTE.navy`), comme sur la maquette Home (`docs/design/maquettes-v6/home.jpg`). Planche montrée à Félix : symbole à 84 % du côté, coins arrondis par le téléphone.

Constat (Claude, 11 déc. 2026, vers 10 h 20) :
- VÉRIFIÉ : les icônes actuelles de la V3 (`assets/brand/v3/icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon-180.png`, `favicon-32.png`) sont le médaillon sur fond crème : ce n'est pas l'icône validée.
- VÉRIFIÉ : la V3 publiée (`bord-v3/index.html` sur `main`) déclare l'icône iPhone et l'icône d'onglet, mais aucun fichier d'installation (manifeste) ; `scripts/build-bord-v3.mjs` n'en produit pas.
- INFÉRÉ : sans manifeste, la V3 ne s'installe pas comme une application sur Android ; le navigateur crée un raccourci dont il choisit l'icône.

À faire en session 1 (exigences OFF-01, « Application installable », et PF-10) :
1. Régénérer les cinq icônes de la V3 depuis `spumy-symbole-744.png` sur un fond plein #172B3A, par `scripts/logos-v3.py`, réduction Lanczos seulement :
   - 192 et 512 px : symbole à 84 % du côté ;
   - version à masque (Android) : symbole entier dans la zone sûre de 80 % ;
   - iPhone 180 px : fond plein, sans transparence, car iOS remplit le transparent en noir ;
   - onglet 32 px.
2. Étendre `tests/brand.py` :
   - pixels du poisson et du disque identiques à ceux du symbole réduit, orange ±2 ;
   - fond #172B3A, sans aucun anneau crème ;
   - contrôle négatif : l'ancienne icône sur fond crème est refusée.
3. Mettre à jour `assets/brand/v3/ORIGINE.txt` et `docs/design/BRAND-MANIFEST.md`.
4. Garde de la maquette : `tests/prototype-v3.mjs` attend aujourd'hui le « logo complet sur le fond crème d'origine » pour l'écran de lancement, qui n'est pas l'icône. Ne pas toucher à l'écran de lancement sans décision de Félix.
5. Manifeste propre à la V3 :
   - nom SPUMY ;
   - ces icônes ;
   - `theme_color` et `background_color` #172B3A ;
   - un identifiant distinct de celui de la V2.

   Un test vérifie que la page le déclare et que chaque icône déclarée existe et vient de `assets/brand/v3/`.
6. Vérifier à taille réelle (captures 180 et 48 px) que le bout de la queue, sombre sur le marine, reste lisible. Le poisson ne se retouche jamais ; si la lisibilité pose problème, la question va à Félix.
7. Ajouter l'icône d'écran d'accueil (iPhone et Android) à la comparaison écran par écran.

Les icônes de la V2 en ligne ne changent pas : elles seront remplacées quand la V3 remplacera la V2. Le hors-ligne et la synchronisation suivent le cahier des charges ; la synchronisation relève de la phase 13.

## Couverture des spots (Félix, 11 déc. 2026, 10 h 28 ; décision « Maintenant, ici » vers 10 h 35)

Félix : « je suis très surpris que tu n'aies pas réussi à identifier de spot sur les îles bretonnes, dans la ria d'Étel ou encore dans le golfe du Morbihan ».

**Constat (VÉRIFIÉ dans le dépôt).** Le catalogue compte deux spots sur des îles bretonnes : Groix (pointe des Chats) et Belle-Île (pointe des Poulains).
- Le 23 nov., la recherche avait trouvé, chacun avec deux éditeurs, l'embouchure d'Étel, la pointe du Berchis (golfe) et la pointe de Penvins. Ils ont été écartés parce que le géocodage IGN ne connaissait pas leur nom, et aucune autre recherche n'a suivi.
- Les îles n'avaient jamais été cherchées une à une.

**Fait le 11 déc. par cette session.**
- Pages lues et sources ajoutées à `data/sources/manuelles.json` : pecheaubar.com (auteurs nommés sur sa page « Qui sommes-nous »), aucoindepeche.fr (Kévin Moineau), peche.com (bar à la mouche en Bretagne).
- Positions redemandées pour Étel, le Berchis et Penvins, avec des toponymes voisins et des adresses de la Base Adresse Nationale. `scripts/collecte-candidats.mjs` gagne pour cela l'index « address » de la Géoplateforme ; la fiche signale alors une position de repère.
- Nouveaux candidats :
  - `arcouest` : pointe de l'Arcouest, face à Bréhat, nommée par pecheaubar.com et carnet-de-peche.com ;
  - `callot` : île Callot ; le second éditeur, lechasseursousmarin.com, reste à lire.
- Demande de collecte : `data/spots/collecte/demande.json`, « candidats ». La CI la traite sur la proposition n° 31.
- Registre de couverture `data/spots/couverture-v3.json` (34 zones). Chaque recherche y est datée, avec ses requêtes, ses pages lues, ce qui a été trouvé et la raison quand rien n'entre.
- Pare-feu PF-51 (`tests/couverture-v3.mjs`, lancé par la CI) : une zone obligatoire ne peut pas disparaître, et un poste à deux éditeurs ne reste pas en note. En mode `--cloture`, toute zone « a_rechercher » bloque.

**À faire en session 1.**
1. **Positions (faites le 11 déc. vers 10 h 50).** La CI, passage 48756971310, a trouvé un repère IGN pour les quatre postes. Le journal est sauvegardé dans `data/spots/collecte/candidats-2026-12-11.json` ; le choix et sa raison sont dans `data/spots/candidats-v3.json` (`toponyme`, `commune`, `categorie`, `note_position`) :
   - Étel : le Magouër (Plouhinec), un lieu-dit habité ; le poste reste à placer sur la barre ;
   - le Berchis : la Plage de Berchis (Larmor-Baden, adresse BAN) ;
   - Penvins : la chapelle Notre-Dame de la Côte (Sarzeau) ;
   - l'Arcouest : la Pointe de l'Arcouest (Ploubazlanec, lieu-dit BAN).

   Reste à lancer `node scripts/fiches-candidats.mjs data/spots/collecte/candidats-2026-12-11.json`, puis la réglementation (`scripts/reglementation-fiches.mjs`, `reglementation-locale.mjs`), la qualification (`scripts/qualifier-fiches.mjs`), le registre des sources, la construction et tous les tests. Les fiches doivent dire que la position est celle d'un repère, avec sa précision.
2. **Île Callot.** Elle a déjà un éditeur de pêche (pecheaubar.com) : elle est gardée selon le point 5, et son repère IGN est connu (« Île Callot », Carantec). Lire aussi la zone « Île Callot » de lechasseursousmarin.com, qui peut lui donner un second éditeur. L'accès par la chaussée submersible, praticable seulement autour de la basse mer (Routard), entre dans la sécurité de la fiche, « à vérifier ».
3. **Zones encore à rechercher.** Chercher les huit zones « a_rechercher » (rivière d'Auray, rivière de Crac'h, Vilaine, Trieux et Jaudy, Léguer, Île Grande / Milliau / Renote, Rance, Chausey) avec la même méthode. Pour chaque zone, faire la fiche si deux éditeurs nomment le poste, sinon noter la trace datée. `node tests/couverture-v3.mjs --cloture` doit passer avant la clôture de la phase.
4. **Îles et temps de route.** Vérifier comment le temps de route du BORD (60 min, IGN) traite une île sans pont, et le documenter. Le spot doit apparaître quand la position de référence est sur l'île ; la traversée n'est jamais comptée comme de la route.
5. **Postes à un seul éditeur : décision de Félix (11 déc., vers 10 h 51).** Félix : « Si les postes de chasse sous marines sont indiqués ce sont des spots bateau s'ils sont en pleine mer et si atteignable du bord alors tu les conserves ». Cela modifie PF-18 pour le BORD : un poste nommé par un seul éditeur est gardé.
   - **Postes cités par un site de pêche.** Les quatre postes (Pont-Lorois, Port-Blanc et Kerners, Penboc'h, pointe sud d'Arzon) deviennent des candidats, puis des fiches, avec une position IGN.
   - **Zones de chasse sous-marine.** Lire la partie « Le parcours » de chaque zone (Groix : Pen Men, Saint-Nicolas, pointe de la Croix ; Belle-Île : Talut, Arzic, île de Bangor, anse du Vazen ; Rhuys : Grand Mont, Saint-Jacques, Grand Rohu ; et celles que la recherche des zones restantes trouvera). Si le départ ou la mise à l'eau se fait depuis la côte, la zone devient un spot BORD. Si le départ se fait en bateau (comme le passage des Sœurs ou la chaussée du Béniguet), elle devient un spot BATEAU, noté pour la phase du mode bateau sans toucher au BATEAU actuel.
   - **Garde-fous.** Statut « à vérifier », Confiance basse, jamais dans le Top 3 (PF-27), sécurité inconnue jamais « au vert ». La fiche dit « un seul éditeur » : il faut adapter `scripts/fiches-candidats.mjs`, dont le texte dit aujourd'hui « deux éditeurs indépendants », et les contrôles de qualification qui exigent deux éditeurs, chacun avec un test. Le registre de couverture et PF-51 suivent la nouvelle règle.
   - **Ce qui ne change pas dans PF-18.** Les pages réservées aux abonnés ne sont jamais lues, et les coordonnées des éditeurs ne sont jamais reprises.
