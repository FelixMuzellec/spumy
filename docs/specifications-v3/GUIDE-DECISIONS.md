# Guide des décisions de la phase 9, point par point

Pour Félix, 1er déc. 2026. Chaque point a la même structure : **contexte**, **enjeu**, **ce que je recommande**, **risques**. Le détail technique est dans les documents [02](02-CONTRAT-MOTEUR-BORD.md) et [03](03-MOTEUR-ENVIRONNEMENTAL-ET-JOURNAL.md).

> **État au 3 déc. 2026 (revue de cohérence).** Ce guide est la question posée le 1er déc. ; les réponses de Félix sont au journal des décisions et reportées dans le document 02 § 0 bis. Toutes les questions de ce guide sont tranchées : AP-09 option (a) avec le signe « ! » (2 déc.) ; AP-01 à AP-05, AP-07, AP-08, AP-10 à AP-13 (2 déc., AP-03 : statu quo ; AP-12 : critère « deux phases de marée » refusé, consigne départementale si son application au spot est vérifiée) ; AP-06 bis : lumière à 15 points au départ (3 déc., 14 h 22) ; AE-01 à AE-06 (2 déc. ; AE-04 : un seul chiffre, **sans libellé** ; AE-06 : une note sur 100 en BATEAU aussi) ; X-04 et X-05 (2 déc.) ; `cross-spawn` mis à jour le 3 déc. (décision de 8 h 50) ; test de Trévignon corrigé (accord du 2 déc., 11 h 57). Les recommandations ci-dessous sont gardées telles qu'elles ont été posées.

Comment répondre (1er déc.) :
- d'abord AP-09, le seul point qui bloquait alors ;
- ensuite, une phrase suffit pour le reste : « J'approuve les recommandations », ou point par point (« AP-05 : non »).

Un point refusé garde le fonctionnement actuel. Il y a une exception : AP-09 et AP-10, qui touchent la sécurité. Sans ton accord sur ces deux points, le nouveau moteur n'est pas construit du tout.

---

## Le point qui bloque

### AP-09 — Un spot dont la fiche ne dit pas tout sur la sécurité (décidé le 2 déc. 2026 : option stricte, avec le signe « ! »)

- **Contexte.** Pour dire qu'un spot est sans alerte, SPUMY a besoin de quatre informations dans sa fiche :
  - peut-on y aller ou en revenir selon la marée ;
  - le poste est-il engagé (raz, falaise, isolement) ;
  - quelle houle supporte-t-il ;
  - quelle règle locale s'y applique.

  Aujourd'hui, aucune des 98 fiches n'a les quatre. Sur les 75 fiches où l'accès selon la marée est inconnu, par exemple, l'ancien SPUMY considère qu'il n'y a « pas d'alerte ».
- **Enjeu.** C'est le choix entre deux défauts :
  - montrer des spots sans savoir s'ils sont sûrs ;
  - n'en montrer aucun comme recommandé tant qu'on ne sait pas.
- **Ce que je recommande : rester strict.** Un spot reste « à vérifier » tant qu'une de ces informations manque. C'est ta règle : « une donnée de sécurité inconnue n'est jamais au vert ». En attendant, la page d'accueil affiche « Aucun spot documenté aujourd'hui » et ouvre la liste « à vérifier », avec la raison de chaque spot. La priorité suivante est de remplir les fiches, avec tes retours de terrain et la question Q7-03 sur les heures de retour à marée.
- **Risques.**
  - *Avec ma recommandation* : le Top 3 du bord sera vide tous les jours (mesuré sur 234 journées), jusqu'à ce que les fiches soient remplies. C'est frustrant, et tu pourrais être tenté de ne plus ouvrir l'application. Même avec des fiches remplies, environ un jour sur trois resterait sans spot documenté.
  - *Avec l'autre option* : des spots s'affichent tout de suite, mais un poste qui se coupe à marée montante pourrait apparaître « sans alerte ». C'est le risque le plus grave de l'application.

---

## Le moteur du bord (AP)

### AP-01 — La méthode de calcul de la note
- **Contexte.** Il y avait trois façons de faire. La première garde le calcul actuel (marée, coefficient, lumière, vent, multipliés par la présence du bar selon la saison et l'eau) en supprimant les valeurs devinées. La deuxième est une version très simple (saison, marée et lumière). La troisième est un vrai modèle statistique.
- **Enjeu.** Il faut choisir la base de toutes les notes.
- **Ce que je recommande : la première**, nommée A1. Elle garde ce que tu as déjà validé et ne devine plus rien. La version simple sert de point de comparaison.
- **Risques.** Personne ne sait encore laquelle prédit le mieux tes prises : il faut tes sorties pour le dire. Le modèle statistique est impossible aujourd'hui, avec 3 sorties notées alors qu'il en faut des dizaines.

### AP-02 — Les barèmes de points et la présence du bar
- **Contexte.** Les barèmes datent de la V2 : 25 points pour la marée, 20 pour le coefficient, etc. Ce sont des estimations raisonnées, pas des valeurs publiées par des scientifiques.
- **Enjeu.** Il s'agit de les garder ou de les changer.
- **Ce que je recommande : les garder** et les éprouver sur tes sorties. Aucune source trouvée ne donne de meilleures valeurs, et le Top 3 reste stable à 10 points près quand on les fait varier. Seule une phrase fausse sur l'eau froide sera corrigée : les bars ne partent pas tous au large sous 7,5 °C.
- **Risques.** Si un barème est faux, toutes les notes le sont un peu. On ne le verra qu'avec tes sorties.

### AP-03 — La saison du bar au nord du 48ᵉ parallèle
- **Contexte.** Des études de marquage (Ifremer, Roscoff) montrent que le creux de saison est plutôt en mars qu'en février au nord de la Bretagne et en Iroise, et qu'avril y est plus faible.
- **Enjeu.** On peut corriger la saison pour 42 spots, de février à mai seulement, ou ne rien changer.
- **Ce que je recommande : corriger**, et seulement là où des sources le soutiennent. Rien ne change en Bretagne sud ni au Cotentin.
- **Risques.** L'effet mesuré est faible : le même premier spot reste en tête 96 jours sur 100, et c'est en avril que la correction change le plus. Les valeurs exactes sont estimées ; seul le sens du changement est sourcé. La rade de Brest, les abers et la baie de Douarnenez reçoivent une table déduite des zones voisines, sans marquage propre.

### AP-04 — Quand une donnée météo manque
- **Contexte.** Il arrive que le vent ou la température de l'eau soient inconnus.
- **Enjeu.** On peut deviner une valeur pour garder une note, ou montrer une fourchette.
- **Ce que je recommande : ne jamais deviner.** SPUMY montre une fourchette (« 60 à 75 ») ou « au moins Moyen », et le spot passe « à vérifier ».
- **Risques.** Il y aura plus de spots « à vérifier » en hiver, surtout quand l'eau manque. En revanche, aucune note ne fait croire à une précision qui n'existe pas.

### AP-05 — Un coefficient qui ne convient pas au poste
- **Contexte.** Certains postes ne pêchent qu'entre deux coefficients, par exemple de 45 à 80. Aujourd'hui, un coefficient hors de cette plage baisse un peu la note, mais le spot peut rester bien noté : 609 créneaux à 65 ou plus dans ce cas, mesurés en V2.
- **Enjeu.** On peut plafonner la note, la supprimer ce jour-là, ou garder le calcul actuel.
- **Ce que je recommande : pas de note ce jour-là pour ce poste**, avec la raison « coefficient hors de la plage utile du poste ». Plafonner demanderait d'inventer un plafond, qu'aucune source ne donne.
- **Risques.** Moins de spots favorables certains jours. Si la plage d'une fiche est fausse, un bon poste disparaît à tort, d'où l'importance de vérifier les plages.

### AP-06 — La lumière (aube, jour, crépuscule, nuit)
- **Contexte.** On peut garder quatre catégories, ou faire varier la note en douceur selon la hauteur du soleil.
- **Enjeu.** Le changement serait plus réaliste, mais sans preuve.
- **Ce que je recommande : garder les catégories.** Aucune étude en mer ne donne la forme exacte de l'effet de la lumière.
- **Risques.** La note fait un saut d'environ 15 points au passage de l'aube. C'est une marche artificielle, que « Pourquoi ? » expliquera.

### AP-07 — L'incertitude de la note et l'ordre du Top 3
- **Contexte.** Les barèmes eux-mêmes sont incertains. En les faisant varier, la note d'un spot bouge d'environ 12 points, et l'ordre exact du Top 3 n'est stable que dans 4 à 7 journées sur 10, selon l'ampleur de la variation.
- **Enjeu.** Il s'agit de montrer ou non cette incertitude.
- **Ce que je recommande : montrer un chiffre quand toutes les données sont là**, et dire dans « Pourquoi ? » quand deux spots sont à 2 points près. Je ne recommande pas d'afficher des fourchettes partout ni de créer un statut « équivalents ».
- **Risques.** Tu pourrais croire que le n° 1 est nettement meilleur que le n° 2 alors qu'ils se valent. Les fourchettes partout, elles, rendraient l'écran illisible et casseraient le filtre « Favorables ».

### AP-08 — La Confiance
- **Contexte.** La Confiance dit la solidité des données : fraîcheur, accord entre les modèles météo, preuves des règles, qualité de la fiche. Elle se calcule sur six critères.
- **Enjeu.** On peut faire une moyenne des six, ou retenir le plus faible.
- **Ce que je recommande : le plus faible**, en le nommant (« Confiance moyenne : preuves des règles »). Un point faible ne se rattrape pas par un point fort.
- **Risques.** Tant que la présence du bar reste une estimation, la Confiance du bord sera « moyenne » au mieux, partout. C'est honnête, mais peu différenciant. Elle ne change jamais le rang.

### AP-10 — Seuils de vent, désaccord des modèles, vigilance
- **Contexte.** Trois règles de sécurité :
  1. (décidé le 2 déc. : force 5 « à vérifier », force 6 « non recommandé ») tes seuils de vent du 13 nov. : « à vérifier » dès la force 6 ou des rafales de 60 km/h, « non recommandé » dès la force 8 ou 90 km/h ;
  2. que faire quand les deux modèles météo (AROME et ECMWF) ne sont pas d'accord ;
  3. comment lire la vigilance Météo-France, une fois qu'elle sera branchée.
- **Enjeu.** Ce sont des règles de sécurité : elles ne se compensent jamais.
- **Ce que je recommande :**
  1. garder tes seuils, car rien ne justifie de les changer ;
  2. retenir le plus fort des deux modèles, à la pire heure du créneau ;
  3. vigilance orange ou rouge (vent, vagues) = « non recommandé », jaune = « à vérifier ».
- **Risques.** Plus de « à vérifier » en hiver : 13 % des spots en février, 1 % sur l'année. Les jours où les modèles divergent, SPUMY sera plus prudent que nécessaire. Le risque inverse, rater un coup de vent, est pire.

### AP-11 — Les règles du classement
- **Contexte.** Plusieurs règles fines :
  - qui prend la place réservée au spot proche ;
  - comment départager des ex æquo ;
  - quelle fenêtre horaire compte ;
  - le bonus de ±10 points de l'ancien journal.
- **Enjeu.** Le classement doit être juste et lisible.
- **Ce que je recommande :**
  - le spot à 15 minutes ou moins prend la 3ᵉ place, et les spots déplacés restent nommés ;
  - au-delà de 5 ex æquo, départage par le temps de route ;
  - c'est la meilleure fenêtre sans alerte qui compte ;
  - le bonus de ±10 est remplacé par la note qui s'affine avec tes sorties (AE-03).
- **Risques.** Le bonus ±10 disparaît : pendant les premières semaines, tes sorties n'influencent plus les notes, jusqu'au seuil de 5 sorties dont 2 avec prise.

### AP-12 — Les critères d'une fiche « top »
- **Contexte.** Deux renforcements sont proposés :
  - une fiche « top » doit documenter au moins deux phases de marée ;
  - une consigne de sécurité générale du département ne suffit plus seule.
- **Enjeu.** Il s'agit de rendre l'étiquette « top » plus exigeante.
- **Ce que je recommande : les deux.**
- **Risques.** Mousterlin perd son étiquette « top » (une seule phase de marée documentée), et Surtainville sort des fiches dont la sécurité est documentée. Aucun spot n'est supprimé.

### AP-13 — Juger les notes sur tes sorties, et les couleurs
- **Contexte.** Un test vérifiera si les notes annoncent bien tes prises. Avec 40 sorties seulement, un critère trop strict échouerait 6 fois sur 10, même pour une note parfaite.
- **Enjeu.** Il faut éviter de condamner le moteur sur du hasard.
- **Ce que je recommande :** publier ce test dès 40 sorties, mais ne le juger qu'à 400. D'ici là, deux mesures plus robustes servent de juge. Garder aussi les couleurs et les seuils actuels (75 pour « Favorables »).
- **Risques.** Il faudra beaucoup de sorties avant un verdict ferme sur la justesse des notes.

---

## La note qui s'affine avec tes sorties (AE)

### AE-01 — Le modèle statistique « complet »
- **Contexte.** Le référentiel prévoit un vrai modèle statistique des prises. Il demande des dizaines à des centaines de sorties comparables. Il y en a 3.
- **Enjeu.** On peut l'activer maintenant, ou poser les conditions de son activation.
- **Ce que je recommande : ne pas l'activer.** Il ne s'activera que si quatre conditions sont réunies :
  1. au moins 40 sorties complètes ;
  2. il bat la méthode actuelle sur des sorties qu'il n'a pas vues ;
  3. sa justesse est mesurée ;
  4. tu l'approuves.
- **Risques.** Aucun pour toi aujourd'hui. Il faudra du temps avant qu'il existe.

### AE-02 — Une « chance de prendre un bar » en pourcentage
- **Contexte.** On pourrait afficher « 35 % de chances d'au moins un bar ».
- **Enjeu.** Un pourcentage faux serait pris pour une promesse.
- **Ce que je recommande : ne pas la calculer ni l'afficher**, tant que AE-01 n'est pas actif. Même plus tard, elle ne remplacerait jamais la Favorabilité sur 100. Ce serait une ligne à part, avec sa marge d'erreur.
- **Risques.** Tu n'as pas de pourcentage, mais tu n'as pas non plus de faux pourcentage.

### AE-03 — À quelle vitesse la note d'un spot suit tes sorties
- **Contexte.** Tu as décidé le 27 nov. que la note d'un spot s'ajuste seule à tes sorties, réversible, à partir de 5 sorties dont 2 avec prise. Il reste à régler sa réactivité. J'ai testé trois réglages sur des sorties simulées.
- **Enjeu.** C'est le compromis entre réactivité et bruit.
  - **Réactif** : la note d'un spot ordinaire bouge de 14 points au hasard, un spot sur deux de plus de 10 points.
  - **Prudent** : elle bouge de 5 à 8 points ; un vrai bon spot monte quand même, et la note ne bouge jamais de plus de −20 % à +25 %.
- **Ce que je recommande : le réglage prudent**, revu quand tu auras 40 sorties. C'est ta consigne : rester proche du modèle général tant qu'il y a peu de sorties.
- **Risques.**
  - Un spot vraiment exceptionnel sera sous-noté au début.
  - Un spot moins bon met plus de temps à descendre qu'un bon à monter : exiger 2 prises favorise les débuts chanceux.
  - Si tu ne pêches qu'un ou deux spots, l'ajustement ne peut presque rien apprendre : il compare un spot à tes autres spots.
  - Le calcul suppose que tes prises suivent à peu près la note du modèle. Si ce n'est pas le cas, l'ajustement corrige pour un mauvais motif. Tes 40 premières sorties le diront.

### AE-04 — Où tu vois l'ajustement
- **Contexte.** La note ajustée doit rester transparente.
- **Ce que je recommande :**
  - les cartes affichent « 72/100 — Bon · modèle seul : 66 » (remplacé le 2 déc. : un seul chiffre, sans libellé ; la part des sorties n'est que dans le détail de la fiche) ;
  - la fiche affiche « ajustée par tes 12 sorties » ;
  - la Confiance garde sa valeur et dit sur combien de sorties repose l'ajustement ;
  - le classement et le filtre « Favorables » suivent la note ajustée, comme tu l'as décidé.
- **Risques.** Deux chiffres sur la carte, c'est un peu plus chargé (sans objet depuis le 2 déc. : un seul chiffre). L'ajustement ne touche jamais la sécurité.

### AE-05 — « Les notes de SPUMY face à tes sorties »
- **Contexte.** Il s'agit d'un écran du journal qui compare les notes aux prises.
- **Ce que je recommande :**
  - rien de conclu sous 40 sorties : seulement le nombre qui manque ;
  - les sorties au résultat inconnu sont comptées à part, jamais comme des bredouilles ;
  - la part de sorties sans bilan est affichée.
- **Risques.** L'écran dépend de ta régularité : des bredouilles non notées font paraître un spot 60 % meilleur qu'il n'est. D'où le bilan demandé à chaque fin de sortie.

### AE-06 — Le mode bateau « d'après tes sorties »
- **Contexte.** Le modèle bateau actuel donne des notes de 0,1 à 9,9 même sur du hasard, dès 8 sorties.
- **Ce que je recommande :** ne montrer un effet (« le vent te réussit moins ») que s'il est clairement établi, sans note sur 10. Sinon, « pas encore d'effet établi ».
- **Risques.** Moins d'informations au début, mais aucune fausse leçon.

---

## Affichage

### X-04 — Le vent en nœuds partout
- **Contexte.** Tes maquettes de la version 6 donnent le vent en nœuds, alors que d'anciens écrans parlent en force Beaufort et en km/h.
- **Ce que je recommande :** les nœuds partout. La force Beaufort apparaît seulement dans les messages de sécurité, avec son équivalent (« force 6 (21 à 27 nœuds) », bornes OMM en m/s, 04 § 7 ; « 22 » corrigé en « 21 » le 4 déc. 2026 : 10,8 m/s = 21,0 nœuds, force et choix validés inchangés), parce que tes seuils sont écrits en forces.
- **Risques.** Il faut s'habituer aux nœuds si tu penses en km/h. Mélanger les unités serait pire.

### X-05 — La pastille de carte sans chiffre
- **Contexte.** Quand la note n'est qu'une fourchette, ou que la Confiance est faible, SPUMY ne doit pas afficher de chiffre précis. Or la pastille validée montre toujours un score.
- **Ce que je recommande :** dans ces cas, une pastille au contour neutre avec « ≥ 60 », ou le mot « Bon », sans la couleur d'un palier.
- **Risques.** C'est un peu moins lisible d'un coup d'œil, mais aucune couleur ne fait croire à une note précise.

---

## Hors des spécifications

### La faille de `cross-spawn` (vérification GitHub en rouge)
- **Contexte.** Une faille critique a été publiée fin novembre sur un outil utilisé seulement pour développer (vérification du code, mesure des tests). Elle ne touche que Windows et ne va jamais dans l'application. La version corrigée date du 29 nov. Notre règle refuse toute version de moins de 7 jours, parce que les attaques de 2026 passent par des versions piégées toutes fraîches.
- **Enjeu.** On peut accepter la faille quelques jours, ou attendre que la version corrigée ait 7 jours.
- **Ce que je recommande : attendre le 6 déc.**, puis mettre à jour. **Décision finale de Félix (3 déc. 2026, 8 h 50)** : « Mettre à jour aujourd'hui » ; fait le 3 déc. (version 7.1.0, exception datée à la règle des 7 jours).
- **Risques.** La vérification GitHub reste rouge jusque-là, ce qui masque un éventuel autre problème. Aucun risque pour l'application en ligne.

### Le test de l'ancien site qui échoue
- **Contexte.** Sur la carte de l'accueil du site actuel, le test touche une pastille et en ouvre une voisine. Il échouait déjà avant la phase 9 ; le résultat dépend du jour.
- **Ce que je recommande :** le laisser tel quel pour l'instant, et le rendre indépendant du jour quand tu le décideras. **Accord de Félix (2 déc. 2026, 11 h 57)** ; corrigé à la relance (passe 2, 3 déc.).
- **Risques.** Un faux échec répété peut habituer à ignorer le rouge.
