# Moteur BATEAU — spécification (phase 9)

Statut : **en partie validé par Félix** (vent : 2 déc. 2026, 10 h 23 et 10 h 53 ; SEC_HOULE : 3 déc., 17 h 43 ; filtres de faisabilité : 3 déc., 17 h 46 ; note sur 100 sans libellé : AE-06, 2 déc. ; seuils de sécurité restants — marge de catégorie, mer courte, orage, raz, BMS : 31 déc. 2026, 18 h 47, P12-Q1) ; le reste (favorabilité par espèce, lieu noir, vieille, saint-pierre) **À VALIDER par Félix**. Il n'y a aucun code ici. Le moteur par espèce se code en phase 10, l'interface en phase 13, puis il sera éprouvé comme le BORD (journées archivées, tirages).

Espèces, dans l'ordre de priorité fixé par Félix : lieu jaune, lieu noir là où il est pertinent, maquereau, bar, vieille, saint-pierre.

Mode : pêche en bateau, à la ligne. Le mode BORD n'est pas concerné : il garde son moteur, sa sécurité et ses connaissances. C'est la cible décidée en phase 2 (`docs/ARCHITECTURE.md`) : marée, astres, météo, stockage et moteur de règles sont partagés ; moteurs, filtres de sécurité, connaissances, profils et apprentissage restent séparés.

Sources : `data/knowledge/bateau.json`. Chaque connaissance y porte son niveau de preuve (1 à 5, même échelle que le BORD), ses sources et ses limites.

Chaque valeur chiffrée qui n'est pas dans une source (poids, marge, seuil de prudence) est une **HYPOTHÈSE de départ (niveau 4)**, notée comme telle. Elle sera gardée, corrigée ou retirée à l'épreuve.

## 0. État actuel et décisions

### Ce que fait aujourd'hui l'onglet Offshore (audit de la phase 9)

| Partie | État | Écart au cahier des charges |
| --- | --- | --- |
| Spots bateau | Ajoutés par toi seulement (nom, position, type : épave, roche, banc, tombant, chenal ; profondeur), synchronisés avec GitHub | Pas de port d'attache, pas de distance d'un abri |
| Sorties | Date, heures, prises par espèce (31 espèces), taille, gardé ou relâché, techniques, notes | — |
| Conditions | Recherchées seules pour chaque sortie : vent, rafales, direction, vagues, période, houle, eau, pression et sa variation, nuages ; marée du port de guide le plus proche à moins de 40 km | Pas de visibilité, pas d'orage, pas de courant, pas de marée au-delà de 40 km d'un guide |
| Note | Régression de Poisson des prises sur les conditions, après 8 sorties avec prise ; 5 sur 10 = ta moyenne | **Aucune logique par espèce** : rien n'est conseillé avant 8 sorties |
| Sécurité | **Aucune** : un coup de vent peut recevoir une bonne note si tes sorties passées l'ont « appris » | Contraire à la règle n° 1 (sécurité non compensable) |
| Réglementation | Aucune pour les espèces du bateau (seul le bar du bord est couvert) | Lieu jaune fermé de janvier à avril, tailles, quotas, déclaration |
| Tests | 20 contrôles unitaires (fiches, fusion, conditions, modèle), 26 de parcours | Rien sur la sécurité ni les espèces : il n'y en a pas |

### Décisions intégrées

| Décision | Origine | Effet |
| --- | --- | --- |
| BORD et BATEAU séparés pour tout ce qui décide | Phase 2 | Ce document ne modifie rien du BORD |
| La sécurité passe en premier et ne se compense jamais ; une donnée de sécurité inconnue est « à vérifier », jamais au vert | Cahier des charges | Section 3 |
| Deux scores sur 100, Favorabilité et Confiance, jamais fusionnés ; la faisabilité est faite de filtres, pas d'un score | V3-006 ; Félix, 3 déc. 2026, 17 h 46 | Sections 4 à 6 |
| Espèces prioritaires | Félix | Section 4 |
| Aucun spot fourni d'avance : tes marques restent les tiennes | v8.15, gardé | Section 2 |
| Le modèle empirique actuel (tes sorties) est gardé, comme apprentissage personnel | v8.15, gardé | Section 7 |
| **PT9-01** : prévision de plus de 12 h ou créneau non couvert → « à vérifier », même règle qu'au BORD | Félix, 4 déc. 2026, 19 h 00 (`docs/phases/DECISIONS-2026-12-04-POINTS-PHASE-9.md`) | SEC_DONNEES |
| **PT9-02** : même hauteur et même vent partout : Hs de SEC_HOULE pour toutes les règles de mer ; rafales pour la catégorie ; période de pic, sinon moyenne ; cambrure à la profondeur connue | Félix, 4 déc. 2026, 19 h 00 | SEC_CATEGORIE, SEC_MER, SEC_HOULE |
| **PT9-03** : donnée inconnue = plage entière (fourchette), comme au BORD ; critère « proies » retiré ; Confiance avec les six dimensions du BORD et leur minimum ; la note garde l'avantage du multi-espèces, même avec une donnée manquante (remarque de Félix, testée) | Félix, 4 déc. 2026, 19 h 00 | Sections 4, 6, 8 |
| **PT9-10** : la saison n'agit que par la présence (jamais aussi comme critère) | Félix, 4 déc. 2026, 19 h 00 | Section 4 |

## 1. Le circuit

```
données qualifiées ─► sécurité de la sortie (départ → zone → retour, tout le créneau)
                            │   non recommandé : pas de sortie, avec la raison
                            │   à vérifier : sortie possible, jamais au vert
                            ▼
                     sécurité de la zone (distance d'un abri, armement, raz, nuit)
                            ▼
      par zone et par espèce ouverte à la pêche :
          favorabilité (conditions × présence)       0 à 100
          (faisabilité : technique, route, réglementation = filtres, pas un score)
          confiance (données, modèles, preuves, sorties)   0 à 100
                            ▼
      réponse : sortir ou non ; où ; quelle espèce ; quelle technique ; jusqu'à quelle heure
```

Trois différences avec le BORD :
- la sécurité porte sur **toute la sortie**, du départ au retour, et retient le pire moment du créneau, pas la moyenne ;
- elle dépend **du bateau** (catégorie de conception, armement embarqué) autant que de la météo ;
- la réglementation peut **fermer une espèce** : le lieu jaune ne se pêche pas du 1er janvier au 30 avril, même relâché.

## 2. Profil du bateau et données qualifiées

### Profil (nouveau, saisi une fois, modifiable)

| Champ | Exemple | Sert à |
| --- | --- | --- |
| Catégorie de conception CE (A, B, C, D), sur la plaque du constructeur | C | SEC_CATEGORIE |
| Armement embarqué (basique, côtier, semi-hauturier, hauturier) | côtier | SEC_ARMEMENT |
| Port d'attache, ou abris choisis (point, nom) | Le Moulin Blanc | SEC_ARMEMENT, distance |
| Vitesse de route | 15 nœuds | temps de route, heure de retour |
| Tes limites, plus strictes que celles du bateau (vent, mer) | force 4, 1 m | SEC_VENT, SEC_MER |
| Seul à bord : oui ou non | oui | SEC_SEUL |
| Matériel : cannes (plage de poids), poids de tête ou de jig le plus lourd, techniques | 90 à 210 g | faisabilité (§ 5) |

Sans profil, le moteur ne note pas : il demande le profil. Il ne suppose ni catégorie ni armement.

### Données

| Donnée | Source prévue | Nature | Ce que la sécurité en fait |
| --- | --- | --- | --- |
| Vent moyen et rafales à 10 m, direction | Open-Meteo : AROME, puis ECMWF (déjà dans `wx.js`) | prévision | SEC_VENT, SEC_CATEGORIE |
| Hauteur des vagues, période, houle et sa période, mer du vent | Open-Meteo Marine : MFWAM, ECMWF WAM (déjà dans `wx.js`) | prévision | SEC_MER, SEC_CATEGORIE |
| Visibilité | Open-Meteo, variable `visibility`, si le modèle la fournit | prévision | SEC_VISIBILITE ; inconnue : à vérifier |
| Orage | Open-Meteo : `cape`, code temps | prévision | SEC_ORAGE |
| Marée (heures, coefficient) | `src/core/tide.js` (prédiction harmonique locale), port d'un guide à moins de 40 km aujourd'hui ; ports à ajouter pour le large | calcul | SEC_RAZ, favorabilité ; marée inconnue : SEC_RAZ à vérifier |
| Courant | Open-Meteo Marine (SMOC) : « pas adapté à la navigation côtière » selon Open-Meteo | prévision, faible | **jamais** pour dire « sûr » ; information seulement |
| Lever et coucher du soleil | `src/core/core.js` | calcul | SEC_NUIT |
| Bulletin météorologique spécial (BMS côte) | Météo-France ; pas de source lisible par l'application aujourd'hui | — | SEC_BMS : dit à l'écran tant qu'il n'est pas lu |
| Température de l'eau | Open-Meteo Marine | prévision | présence |
| Tes zones | tes spots bateau (type, profondeur, position) | saisie | tout |

Chaque valeur porte, comme au BORD : sa valeur et son unité, sa nature, sa source, son âge, sa maille.

## 3. Sécurité en mer (non compensable)

Un seul « non recommandé » empêche la sortie ou la zone. Un seul « à vérifier » interdit le vert. La règle retenue est toujours la plus stricte entre la loi, la catégorie du bateau et tes limites.

### SEC_ARMEMENT — distance d'un abri et armement embarqué
- Les zones de navigation de la Division 240 se lisent à la distance d'un abri : basique jusqu'à 2 milles, côtier de 2 à 6 milles, semi-hauturier de 6 à 60 milles, hauturier au-delà (VÉRIFIÉ, mer.gouv.fr).
- Une zone plus loin d'un abri que ce que permet l'armement déclaré : **non recommandé**, raison réglementaire.
- Distance inconnue, ou aucun abri choisi : **à vérifier**.
- « Abri » au sens du texte : un lieu où l'on peut s'abriter et repartir sans aide, compte tenu de la météo du moment et du bateau. La distance se mesure donc aux abris choisis par toi, jamais à un port supposé.

### SEC_CATEGORIE — limites de conception du bateau
- Directive 2013/53/UE (VÉRIFIÉ) :
  - A : plus de force 8 et plus de 4 m de vagues ;
  - B : force 8 et 4 m au plus ;
  - C : force 6 et 2 m au plus ;
  - D : force 4 et 0,3 m au plus, vagues occasionnelles de 0,5 m.
- Pire moment du créneau au-delà de la catégorie : **non recommandé**. Le vent comparé à la catégorie est celui des **rafales** (converties en Beaufort ; sinon vent moyen + 1 force), la hauteur est la **Hs de SEC_HOULE** (1,25 × Hm0 à la côte) (PT9-02).
- Moins de 1 Beaufort ou moins de 20 % de vagues sous la limite : **à vérifier** (marge HYPOTHÈSE).

### SEC_VENT et SEC_MER — tes limites
- **Décidé par Félix le 2 déc. 2026 (10 h 23 et 10 h 53)** : vent « à vérifier » à force 4, « non recommandé » dès force 5, lus sur les rafales quand elles sont connues (sinon vent moyen + 1 force) ; pour la mer, les marges, la nuit et le cas seul à bord : « reste sur les règles générales » (réglementation, catégorie du bateau, échelle de Météo-France ci-dessous ; les marges et la mer courte restent des hypothèses marquées).
- Valeurs de départ proposées à l'origine, **remplacées** par la décision ci-dessus : force 5 ou 50 km/h de rafales, force 6 ou 60 km/h. Dans tous les cas, jamais au-delà de la catégorie du bateau.
- Mer :
  - hauteur lue : la **Hs de SEC_HOULE** (1,25 × Hm0 à la côte), la même pour toutes les règles de mer ; période : **de pic**, sinon moyenne (plus prudente) (PT9-02) ;
  - à vérifier dès « agitée » (1,25 m et plus, échelle de Météo-France) ;
  - à vérifier aussi pour une mer courte : période de moins de 5 s avec 0,8 m et plus (HYPOTHÈSE) ;
  - non recommandé au-delà de ta limite ou de celle du bateau.
- Vent ou vagues inconnus sur le créneau : **à vérifier**.

### SEC_HOULE — houle critique selon la catégorie (VALIDÉE par Félix, 3 déc. 2026, 17 h 43)

Demande de Félix (2 déc. 2026, 11 h 38, point 3 du cadrage) : établir par des sources primaires la hauteur et la période critiques, et la cambrure. Recherche faite le 3 déc. 2026 (passe 2) par un agent de recherche séparé, sources lues ; **contre-vérifiée en passe 3** par un autre agent (8 affirmations sur 8 confirmées sur les sources primaires, liens dans `data/knowledge/bateau.json`, connaissance `sec-houle`). Validée par Félix le 3 déc. 2026 (« Je valide ») ; codée à la phase 10.

**Ce qui est établi**
- Les limites de catégorie de la directive 2013/53/UE (annexe I) sont des **hauteurs significatives H1/3**, pas des hauteurs maximales ; D : jusqu'à 0,3 m, « vagues occasionnelles de 0,5 m de hauteur maximale » (VÉRIFIÉ, texte de la directive, copie legislation.gov.uk/eudr/2013/53/annexes). Elles se comparent donc à la hauteur significative d'Open-Meteo Marine (Hm0, issue d'un spectre). En eau peu profonde, H1/3 peut dépasser Hm0 de 10 à 25 % (VÉRIFIÉ, fiche Cerema-Shom « États de mer », refmar.shom.fr).
- Vague maximale : Hmax ≈ 2,0 × H1/3 ≈ 1,9 × Hm0 sur environ 6 h (VÉRIFIÉ, OMM n° 702, § 1.3.6). Le facteur 1,6 parfois cité n'y figure pas.
- Longueur d'onde au large : L = 1,56 × T² ; une vague déferle au-delà d'une cambrure H/L d'environ 1/7 et dépasse rarement 1/10 (VÉRIFIÉ, OMM n° 702, § 1.2.5 et 1.2.7).
- Échelle de Météo-France : peu agitée 0,5 à 1,25 m ; agitée 1,25 à 2,5 m ; forte 2,5 à 4 m (VÉRIFIÉ, Guide marine de Météo-France, oct. 2022, p. 31).
- Vagues contre le courant : plus cambrées et en général plus hautes (VÉRIFIÉ, OMM n° 702, § 8.3.1). En Iroise, la marée module la hauteur significative jusqu'à la moitié de sa valeur moyenne en vives-eaux, avec un raidissement rapide qui favorise le déferlement (VÉRIFIÉ, Ardhuin et al. 2012, *J. Phys. Oceanogr.* 42) ; Météo-France signale une navigation « particulièrement dangereuse » par vent opposé au courant (Le Cam et Baraer 2012, Archimer).
- Petit bateau en essais : un bateau de pêche de 10 m chavire dans des vagues courtes et cambrées de 1,15 à 1,2 m (période 2,75 à 2,8 s) ; « des vagues courtes et cambrées sont aussi critiques que de plus grandes » (VÉRIFIÉ, Wolfson Unit, rapport 2900 rév. 11, 2024, essais sur maquette en vagues régulières).
- La Division 240 ne fixe aucune limite de vent ni de mer : elle lie l'armement à la distance d'un abri (VÉRIFIÉ, mer.gouv.fr).
- Non vérifié, donc non utilisé : la règle « vague de chavirement = 30 à 55 % de la longueur » (sources bloquées) ; la définition de la vague dans ISO 12217 (norme payante).

**Seuils proposés** (pire moment du créneau ; cambrure S = Hs / (1,56 × T²) au large ; **à la profondeur connue de la zone, longueur d'onde en eau peu profonde** (relation de dispersion, plus courte, donc cambrure plus forte : PT9-02) ; T = période de pic, sinon période moyenne). **Hs = 1,25 × la hauteur significative d'Open-Meteo (Hm0)** pour toute zone côtière ou peu profonde, puisque H1/3, la grandeur de la directive, peut y dépasser Hm0 de 10 à 25 % (INFÉRÉ, fiche Cerema-Shom) ; au large, Hs = Hm0. Correction de la relecture indépendante (passe 2) : sans ce facteur, le seuil « non recommandé » serait trop permissif à la côte.

| Cat. | Niveau | Règle | Statut |
|---|---|---|---|
| D | Non recommandé | Hs > 0,3 m | VÉRIFIÉ (directive) |
| D | À vérifier | Hs ≥ 0,25 m (2 × 0,25 = 0,5 m, la vague occasionnelle maximale de la directive) | INFÉRÉ |
| C | Non recommandé | Hs > 2,0 m | VÉRIFIÉ (directive) |
| C | À vérifier | Hs ≥ 1,25 m (« agitée ») | seuil VÉRIFIÉ ; son usage comme règle : HYPOTHÈSE (règle actuelle, gardée) |
| B | Non recommandé | Hs > 4,0 m | VÉRIFIÉ (directive) |
| B | À vérifier | Hs ≥ 2,5 m (« forte ») | HYPOTHÈSE |
| Toutes | Non recommandé | S ≥ 0,05 (Hmax ≈ 2 Hs, donc Hmax/L ≥ 1/10, la limite pratique de l'OMM et la cambrure des chavirements en essais) ; par exemple Hs 1,0 m avec T ≤ 3,5 s (seuil exact 3,58 s) | INFÉRÉ |
| Toutes | À vérifier | S ≥ 0,035 | HYPOTHÈSE |
| C, D | À vérifier | règle actuelle « T < 5 s et Hs ≥ 0,8 m », plus prudente, gardée | HYPOTHÈSE |
| C, D | À vérifier | zone de raz (SEC_RAZ) avec vent contre le courant : Hs du modèle doublée avant d'appliquer les seuils | INFÉRÉ (Iroise) ; liste des zones : HYPOTHÈSE |
| Toutes | jamais vert | Hs ou période inconnues : à vérifier | règle produit (cadrage, point 3) |

Point résiduel pour Félix, catégorie D : la directive admet 0,3 m de H1/3 avec des vagues occasionnelles de 0,5 m au plus, alors qu'à 0,3 m la vague maximale attendue est d'environ 0,6 m (OMM) ; la proposition garde la limite de la directive pour « non recommandé » et met « à vérifier » dès 0,25 m.

Changements par rapport à la règle actuelle : la marge de 20 % sous la limite de catégorie, non sourcée, est remplacée pour la catégorie D par le seuil inféré de 0,25 m ; la cambrure s'ajoute au seuil fixe de période. À vérifier dans la documentation d'Open-Meteo (page non lue par la recherche) : période moyenne ou de pic (une période moyenne, plus courte, rend la règle plus prudente), prise en compte des courants de marée, résolution à la côte. La documentation Marine signale une « précision limitée en zone côtière » pour les marées, les courants et le niveau de la mer (pas explicitement pour les vagues) et indique que ses courants incluent la marée (relecture indépendante, passe 2). La cambrure de la houle seule et celle de la mer du vent sont à calculer séparément.

### SEC_BMS — bulletin météorologique spécial
- Météo-France émet un BMS côte dès que le vent observé ou prévu atteint la force 7, jusqu'à 20 milles des côtes (VÉRIFIÉ).
- BMS en cours sur la zone : **non recommandé**.
- Tant que l'application ne lit pas les BMS, l'écran de sortie le dit, avec le lien et le canal 16 (comme la vigilance du BORD) ; une prévision de force 7 sur le créneau vaut BMS.

### SEC_VISIBILITE
- Termes de Météo-France (VÉRIFIÉ) : bonne à 5 milles et plus, moyenne de 2 à 5, mauvaise de 0,5 à 2 ; brume sous 0,5 mille.
- Mauvaise : **à vérifier**. Brume : **non recommandé**. Inconnue (modèle sans visibilité) : **à vérifier**.

### SEC_ORAGE
- Orage prévu sur le créneau (code temps d'orage, ou énergie convective forte) : **à vérifier** ; orage avec rafales au-delà de tes limites : non recommandé (HYPOTHÈSE, à éprouver).

### SEC_NUIT
- Retour prévu après le coucher du soleil : **à vérifier** (feux réglementaires, retour plus risqué) ; HYPOTHÈSE de prudence, gardée comme règle générale d'après la réponse du 2 déc. 2026 (10 h 53 : « reste sur les règles générales ») ; lecture confirmée par délégation (Félix, 4 déc. 2026, 11 h 53 : « je pense que la question se posera rarement donc je te laisse la main » ; recommandation de Claude retenue).

### SEC_RAZ — raz et veines de courant
- Une zone marquée « raz » (par toi, ou d'après une liste sourcée) devient **non recommandé** avec un vent contre le courant, ou une houle contre le courant, qui forme une barre de déferlement (niveau 2, bateaux.com).
- Plein courant à la mi-marée : **à vérifier**, même avec un courant favorable.
- Courant inconnu, ou heures de renverse du raz inconnues : **à vérifier**, avec la consigne de passer à l'étale.

### SEC_DONNEES — âge et couverture
- Prévision de plus de 12 h, ou qui ne couvre pas tout le créneau : **à vérifier** (décidé par Félix le 4 déc. 2026, PT9-01, même règle qu'au BORD ; 12 h tout juste : pas d'alerte de cette règle).

### SEC_SEUL — seul à bord
- Seul à bord : **aucune marge supplémentaire** (le cran proposé était une limite personnelle ; Félix, 2 déc. 2026, 10 h 53 : « reste sur les règles générales », aucune limite personnelle ajoutée ; lecture confirmée par délégation, Félix, 4 déc. 2026, 11 h 53, recommandation de Claude retenue). Le rappel « informer un proche » (SEC_RAPPELS) reste affiché.

### SEC_RAPPELS — toujours affiché, jamais noté
- Une aide à la flottabilité par personne, adaptée à son poids et à sa taille (obligatoire).
- VHF canal 16 pour appeler le CROSS et entendre ses bulletins ; 196 depuis la terre.
- Informer un proche de son itinéraire (ministère de la Mer) et de l'heure de retour (ajout de prudence, HYPOTHÈSE).

## 4. Favorabilité par espèce (0 à 100)

Favorabilité = conditions (0 à 100) × présence (0,3 à 1), comme au BORD. Chaque espèce a ses critères. **Un critère dont la donnée manque compte pour toute sa plage (de 0 à son maximum) : la note devient une fourchette, comme au BORD (AP-04) ; il ne sort jamais du calcul, et une donnée manquante ne fait jamais monter la note (PT9-03, 4 déc. 2026 ; l'ancienne règle « sort du calcul » renormalisait).** Moins de la moitié des maximums connus : pas de note (« — », avec la raison), comme au BORD. La **saison n'agit que par la présence** (PT9-10) : les critères de saison et le critère « proies » du saint-pierre sont retirés, leurs points répartis au prorata sur les autres critères de l'espèce (arrondi au plus fort reste ; HYPOTHÈSE, niveau 4). Les poids sont des HYPOTHÈSES de départ (niveau 4) ; la colonne « Preuve » donne le niveau de ce qui fonde le critère.

**Avantage du multi-espèces (remarque de Félix, PT9-03)** : la réponse d'une zone suit la meilleure espèce proposée (sa note, ou sa borne basse quand une donnée manque) ; ajouter une espèce ne la fait jamais baisser, avec ou sans donnée manquante (test T-BAT-10).

### ESP_LIEU_JAUNE — lieu jaune (Pollachius pollachius)

| Critère | Points | Fondement | Preuve |
| --- | --- | --- | --- |
| Structure dure : épave, roche, tombant | 30 | Adultes près des fonds durs et des épaves (FishBase, MarLIN) ; épaves par plus de 25 m, têtes de roche par plus de 15 m (peche.com) | 1 et 2 |
| Profondeur de la zone | 20 | Habituellement 40 à 100 m, jusqu'à 200 m ; juvéniles côtiers 2 à 3 ans (FishBase) | 1 |
| Marée : courant établi, pas au plus fort | 20 | Pratique de pêcheur, source à trouver | 5 |
| Lumière : aube et crépuscule | 15 | Pratique de pêcheur, source à trouver | 5 |
| Dérive praticable (vent modéré) | 15 | Lieu pêché près du fond, remontée lente (peche.com, 2023) ; le seuil est une HYPOTHÈSE | 2 et 4 |

- Présence :
  - **fermé du 1er janvier au 30 avril** (réglementation : l'espèce n'est pas proposée, raison dite) ;
  - frai de février à mai, en bancs sur les frayères, les gros géniteurs au large (MarLIN ; peche.com).

### ESP_LIEU_NOIR — lieu noir (Pollachius virens)

| Critère | Points | Fondement | Preuve |
| --- | --- | --- | --- |
| Profondeur | 47 (35 avant PT9-10) | 37 à 364 m, côtier et du large (FishBase) | 1 |
| Structure | 27 (20) | Pratique de pêcheur, source à trouver | 5 |
| Marée et lumière | 26 (20) | Pratique de pêcheur, source à trouver | 5 |

- Présence : saison (ancien critère de 25 points, PT9-10) : entre en eaux côtières au printemps et regagne le large en hiver (FishBase, niveau 1).
- Présence : le golfe de Gascogne est à la limite sud de son aire, où il est rare (FishBase).
  - En Finistère, la présence est faible et la confiance basse (INFÉRÉ).
  - Le lieu noir n'est proposé que si tes sorties en ont déjà pris, ou si tu l'ajoutes (**À DÉCIDER**).

### ESP_MAQUEREAU — maquereau (Scomber scombrus)

| Critère | Points | Fondement | Preuve |
| --- | --- | --- | --- |
| Lumière : le jour | 31 (20 avant PT9-10) | Se nourrit surtout de jour (FishBase) | 1 |
| Profondeur de pêche : souvent 15 à 30 m | 31 (20) | « se pêche fréquemment entre 15 et 30 m » (peche.com) | 2 |
| Mer praticable | 23 (15) | Chasses en surface repérées aux piqués d'oiseaux (peche.com) ; le seuil de mer est une HYPOTHÈSE | 2 et 4 |
| Marée | 15 (10) | Source à trouver | 5 |

- Présence : saison et température de l'eau (ancien critère de 35 points, PT9-10) : hiverne plus profond, vient en côte au printemps quand l'eau est entre 11 et 14 °C (FishBase) ; en côte du printemps à octobre (peche.com).
- Présence : du printemps à octobre, forte quand l'eau dépasse 11 °C ; faible en hiver (HYPOTHÈSE bâtie sur les sources ci-dessus).
- Frai de mars à juillet (peche.com). Taille de première maturité 28,7 cm (FishBase), au-dessus de la taille légale de 20 cm.

### ESP_BAR_BATEAU — bar en bateau (Dicentrarchus labrax)
- Biologie commune avec le BORD : migration, fidélité aux zones d'été, frai en hiver au large, seuils thermiques (`data/knowledge/bar-bord.json`, niveau 1 pour la migration).
- Critères propres au bateau, tous à sourcer (niveau 5) :

| Critère | Points |
| --- | --- |
| Plateaux et roches dans le courant, raz | 30 |
| Courant établi | 25 |
| Lumière basse | 20 |
| Mer formée sur les hauts-fonds, sans danger | 15 |
| Profondeur de moins de 20 m | 10 |

- Réglementation : celle du BORD (`src/core/rules.js`). Au nord du 48e parallèle, 3 bars par jour et relâcher seul du 1er février au 31 mars ; au sud, 2 par jour ; 42 cm.

### ESP_VIEILLE — vieille (Labrus bergylta)

| Critère | Points | Fondement | Preuve |
| --- | --- | --- | --- |
| Roche et laminaires, 2 à 30 m | 44 (35 avant PT9-10) | FishBase ; revue Devon and Severn IFCA (2016) | 1 |
| Le jour | 31 (25) | Plus active de jour (Morel et al. 2013, cité par la revue) | 1 |
| Vives-eaux | 13 (10) | Plus détectée aux phases de lune des vives-eaux, davantage à la nouvelle lune qu'à la pleine (Morel et al. 2013, Jersey, une seule étude) | 1 |
| Mer praticable sur la roche | 12 (10) | HYPOTHÈSE | 4 |

- Présence : saison (ancien critère de 20 points, PT9-10) : plus active au printemps et en été (Morel et al. 2013) ; les labres « hibernent » dans les failles en hiver (revue, labres en général).
- Présence : résidente toute l'année sur un petit territoire (fidélité forte).
- Hermaphrodite (naît femelle, une partie devient mâle) ; le mâle garde un nid d'algues dans une faille ; frai d'avril à août.
  - Vulnérable à un prélèvement répété sur une même roche (INFÉRÉ).
  - Le moteur rappelle la remise à l'eau des gros sujets ; c'est un conseil, **À DÉCIDER**, pas une règle.

### ESP_SAINT_PIERRE — saint-pierre (Zeus faber)

| Critère | Points | Fondement | Preuve |
| --- | --- | --- | --- |
| Près du fond, 50 à 150 m (de 5 à 400 m) | 64 (35 avant PT9-03 et PT9-10) | FishBase | 1 |
| Marée et lumière | 36 (20) | Source à trouver | 5 |

- Critère « proies » (25 points, petits poissons en bancs, non mesurable par l'application) **retiré** (PT9-03) : il n'était jamais connu, donc toujours renormalisé.
- Saison en côte (ancien critère de 20 points, inconnue, source à trouver) : présence seulement (PT9-10) ; présence inconnue → plage entière de la présence (0,3 à 1), donc fourchette.

- Présence : solitaire ; frai en fin d'hiver et au début du printemps (FishBase).
- La confiance reste faible tant que la saison en côte n'est pas sourcée.

### Espèces nouvelles (Félix, 26 déc. 2026, 1 h 26 : « Rajoute le calamar en espèce bateau, la dorade et la dorade royale »)

Connaissances sourcées dans `data/knowledge/bateau.json` (phase 12, P12-E02) : milieu, biologie et réglementation de chacune. Leurs critères et leurs poids ne sont écrits dans aucune source : **À DÉCIDER par Félix** ; tant qu'ils ne le sont pas, ces espèces ne sont pas notées (aucune note inventée).

- ESP_CALAMAR — calmar commun (encornet, *Loligo vulgaris*, INFÉRÉ) : 0 à 500 m, habituellement 20 à 250 m ; chasse en pleine eau, pond près du fond (SeaLifeBase, MarLIN). Réglementation : aucune taille ni quota trouvés (INCONNU).
- ESP_DORADE_GRISE — dorade grise (griset, *Spondyliosoma cantharus* ; « dorade » = dorade grise : Félix, 31 déc. 2026, 19 h 44, P12-Q2) : 5 à 300 m, herbiers, roche et sable ; frai en avril et mai (FishBase, MarLIN). Taille minimale 23 cm, marquage (arrêté du 26 octobre 2012 modifié).
- ESP_DORADE_ROYALE — dorade royale (*Sparus aurata*) : 1 à 150 m, habituellement 1 à 30 m, herbiers et sable ; frai d'octobre à décembre (FishBase). Taille minimale 23 cm, marquage (même arrêté).

## 5. Faisabilité : ton bateau, ton matériel, la route (filtres, pas un score)

**Mise en conformité de la relance (passe 2, 3 déc. 2026).** La version précédente donnait ici une « Pertinence (0 à 100) », troisième score contraire à V3-006 (« Deux scores : Favorabilité et Confiance ; Pertinence dépréciée », VALIDÉE) et au point 1 du cadrage (« une Favorabilité et une Confiance, et rien d'autre », BORD et BATEAU), ainsi qu'à AC-P11-03 et AC-UX-05. Ses trois parts deviennent des **filtres** qui retirent une proposition, avec sa raison ; aucune ne fait varier un chiffre. Filtres validés par Félix le 3 déc. 2026 (17 h 46), la route étant rangée à part plutôt que retirée ; le retrait du troisième score applique une décision validée.

| Filtre | Règle | Effet |
| --- | --- | --- |
| Technique possible pour l'espèce, à cette profondeur et dans ce courant | Poids de tête ou de jig nécessaire estimé d'après la profondeur et la dérive (HYPOTHÈSE à sourcer), comparé à ta canne et à ton matériel | Technique hors de ton matériel : non proposée, avec la raison (« il faudrait environ 150 g ; ta canne va jusqu'à 120 g ») ; aucune technique possible : espèce non proposée sur cette zone |
| Route | Temps de route depuis ton port à ta vitesse, comparé au temps maximal choisi par toi | Au-delà : zone gardée mais rangée à part, dans une liste « Plus loin », avec son temps de route ; elle n'est jamais classée avec les autres (Félix, 3 déc. 2026, 17 h 46 : « Route : à part ») ; la distance d'un abri reste une règle de sécurité (SEC_ARMEMENT) |
| Réglementation | Espèce ouverte, taille et quota connus ; 12 hameçons au plus en tout sur les lignes à main et de traîne (un train de plumes compte) | Espèce fermée : non proposée (lieu jaune de janvier à avril, relâcher compris) ; taille, quota, marquage et déclaration RecFishing : rappels affichés, jamais notés |

## 6. Confiance (0 à 100)

**Décidé le 4 déc. 2026 (PT9-03, et AE-06 « exactement comme en BORD »)** : la Confiance BATEAU reprend les **six dimensions du BORD** (données, couverture, accord des modèles, preuves des règles, preuves du poste, domaine de validité ; `docs/moteur-bord/01-CONTRAT.md` § 4) et garde **leur minimum**, la dimension limitante (et la deuxième) nommées. Lectures propres au BATEAU : « accord des modèles » compare AROME et ECMWF sur le vent, MFWAM et ECMWF WAM sur les vagues (le plus bas des deux) ; « preuves du poste » lit le niveau de preuve des critères de l'espèce et de ta zone (le saint-pierre et le lieu noir partent bas) ; tes sorties n'y entrent qu'à travers l'ajustement (§ 7). Une prévision inconnue donne 0 à « données » (l'ancienne Confiance additive en quatre parts laissait 60). L'ancienne table (Données 40, Modèles 20, Preuves 25, Tes sorties 15) est retirée.

La confiance ne change jamais le rang ; elle s'affiche à côté.

## 7. Apprentissage personnel : tes sorties

Le modèle actuel est gardé (`src/bateau/offshore.js`, `fitModel` : régression de Poisson des prises sur les conditions, pénalisée, avec la durée de la sortie) :
- **V2 (gelée)** : à partir de 8 sorties avec conditions et au moins une prise de l'espèce, il ajuste la favorabilité de ±10 au plus, affiché à part ;
- **V3 (AE-06, Félix, 2 déc. 2026, lecture confirmée à 10 h 53)** : la Favorabilité BATEAU de l'espèce est ajustée par tes sorties exactement comme en BORD (un seul chiffre sur 100, sans libellé, `docs/specifications-v3/03-MOTEUR-ENVIRONNEMENTAL-ET-JOURNAL.md` § 4.4 et § 8) ; le bonus ±10 affiché à part disparaît (comme D6-11 au BORD) ; les effets « d'après tes sorties » restent des phrases, montrées seulement quand ils sont établis ;
- il ne touche jamais à la sécurité, et une prise par mauvais temps n'apprend pas au moteur que le mauvais temps est sûr.

## 8. Données manquantes

Aucune valeur n'est remplacée en silence par une valeur neutre :
- un critère de favorabilité manquant compte pour toute sa plage : la note devient une fourchette (PT9-03), jamais renormalisée ;
- une donnée de sécurité manquante rend la sortie « à vérifier » ;
- une espèce sans source de saison (le saint-pierre) garde une confiance faible et le dit.

## 9. Réponse et affichage (phase 13)

1. **Sortir ?**
   - « Oui, de 7 h à 11 h 30 », « à vérifier : visibilité inconnue », ou « non : force 6 prévue à 10 h, au-delà de ta limite (force 5) ».
   - La raison est écrite, avec l'heure du pire moment.
2. **Où et quoi** : tes zones, puis les espèces ouvertes, triées par favorabilité.
   - Chaque score se décompose.
   - Pastilles : la même famille de bleus que le BORD.
3. **Comment** : technique et poids conseillés d'après ton matériel ; taille, quota, marquage et déclaration de l'espèce.
4. **Toujours** (SEC_RAPPELS) : BMS non lu (lien), aide à la flottabilité, canal 16, 196, itinéraire donné à un proche.

## 10. Scénarios de référence (à coder en tests, phase 10)

| # | Situation | Attendu |
| --- | --- | --- |
| B1 | Force 7 prévue à 10 h sur un créneau de 7 h à 12 h | Non recommandé (BMS, pire moment du créneau) |
| B2 | Bateau de catégorie D, vagues de 0,6 m | Non recommandé (catégorie) |
| B3 | Zone à 7 milles d'un abri, armement côtier | Non recommandé (Division 240) |
| B4 | Vent inconnu sur le créneau | À vérifier, jamais au vert |
| B5 | Visibilité 0,3 mille ; puis visibilité inconnue | Non recommandé ; puis à vérifier |
| B6 | Raz, vent contre le courant, mi-marée | Non recommandé |
| B7 | Retour prévu après le coucher du soleil | À vérifier |
| B8 | Lieu jaune le 15 mars | Espèce non proposée, raison réglementaire ; jamais en relâcher |
| B9 | Maquereau en janvier, puis en juillet (eau à 16 °C) | Présence faible, puis forte |
| B10 | Vieille de nuit | Favorabilité basse (lumière) |
| B11 | Conditions de pêche parfaites et force 7 | Non recommandé : la sécurité ne se compense pas |
| B12 | Deux zones qui ne diffèrent que par la confiance | Même rang |
| B13 | Lieu noir au sud de Brest, sans sortie qui en a pris | Non proposé, ou proposé avec une confiance faible (selon la décision) |
| B14 | 4 sorties sur la zone et l'espèce, ou 5 dont 1 seule avec prise | Pas d'ajustement personnel (seuil du BORD : 5 sorties dont 2 avec prise, document 03 § 4.4) |
| B15 | Vent qui forcit pendant le créneau | Le maximum compte, pas la moyenne |
| B16 | Seul à bord, rafales de force 3 prévues (sous les seuils décidés) | Rien de plus qu'à deux : aucune marge personnelle (SEC_SEUL) ; rappel « informer un proche » affiché |

## 11. Plan d'épreuve

Le plan reprend celui du BORD (phase 8) :
- journées archivées d'Open-Meteo pour tes zones, au moins 30 réparties sur l'année ;
- 1 000 tirages ; entrées perturbées selon leur incertitude, hypothèses selon leur niveau de preuve ;
- règle de décision écrite avant chaque passage.

Une différence : la sécurité est mesurée à part. Le coût de chaque seuil se mesure en sorties « non recommandé » par mois, pour ton bateau.

## 12. Hypothèses à éprouver

- Tous les poids des sections 4 à 6.
- Les marges de SEC_CATEGORIE et SEC_DONNEES.
- Le coût des seuils de SEC_VENT (décidés) et de SEC_MER, en sorties « non recommandé » par mois.
- La règle de nuit.
- Le poids de tête nécessaire selon la profondeur et la dérive.
- La saison du saint-pierre.
- La présence du lieu noir en Finistère.

Chacune garde son niveau de preuve dans `data/knowledge/bateau.json`.

## 13. Ce qui reste du code actuel

Gardé tel quel, et testé :
- `sanitizeBoatSpot` et `sanitizeTrip` ;
- `mergeById` (fusion avec GitHub) ;
- `conditionsOf` (conditions d'une sortie) ;
- `fitModel`, `predictRate` et `curveOf` (apprentissage personnel) ;
- `fetchPoints` (`wx.js`).

À ajouter en phase 10 : `src/bateau/engine/` (sécurité, favorabilité par espèce, filtres de faisabilité, confiance, réglementation des espèces) ; dans `wx.js`, la visibilité, l'orage et le courant ; le profil du bateau.

Les données de chaque espèce et de sa réglementation vont dans `data/` ; le code n'en contient aucune.
