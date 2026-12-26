# 04 — Contrats d'affichage et d'interaction, libellés uniques, Leurres conseillés

Phase 9 V3, 1er déc. 2026. Statut : **PROPOSÉ, soumis à la validation de Félix** (référentiel, phase 9 : « formaliser les contrats d'affichage et d'interaction de Favorabilité, Confiance, des états de vérification, de sécurité et du rang selon §§ 9.1 et 6.7 » ; « garantir qu'une même valeur métier produit les mêmes libellés, unités, statuts et règles dans la carte, les listes, les comparateurs et les fiches » ; « spécifier la sous-section Leurres conseillés »).

Les valeurs dépendent des approbations du document 02 (AP-xx) et du document 03 (AE-xx) : elles sont citées là où elles jouent.

## 1. Principe : une valeur, un rendu

Chaque valeur métier est rendue par **une seule fonction de présentation** (phase 10 : `src/app/presentation/`), appelée par la carte de recommandation, la pastille, la liste, la comparaison, la fiche, la bande de 24 h et la courbe de marée. Aucun composant ne formate lui-même un score, une unité ou un statut. Un test compare, pour une même entrée, le texte et la couleur de tous les composants (document 07, T-AFF-01).

## 2. Favorabilité

### 2.1 Ce qui est publié (niveau de publication, contrat 01 § 5 et AP-07)

| Niveau | Condition | Texte principal | Jauge | Pastille de carte | Bande 24 h et courbe de marée |
| --- | --- | --- | --- | --- | --- |
| Nombre | tout connu, Confiance moyenne ou haute, fenêtre déterminée | « 72/100 — Bon » | remplie jusqu'à 72, couleur du palier de 72 | anneau du palier, « 72 » | heure coloriée au palier |
| Classe seule | tout connu, Confiance faible ou inconnue | « Bon », sans nombre | pas de remplissage ; mot et pastille de couleur du palier à côté de la piste | anneau du palier, mot court (« Bon ») | heure coloriée au palier |
| Fourchette | intervalle de 1 à 20 points | « 60 à 75 » | piste neutre, deux repères aux bornes, sans remplissage coloré | anneau neutre, « ≥ 60 », signe ⚠ (le spot est « à vérifier ») | heure hachurée neutre, bornes en texte à l'appui |
| Qualitatif | intervalle de plus de 20 points, au moins la moitié des maximums connue | « au moins Moyen » | piste neutre, un repère à la borne basse | anneau neutre, « ≥ 40 », ⚠ | heure hachurée neutre |
| Aucune note | moins de la moitié connue, ou fenêtre non déterminable | « — », avec la raison | piste vide, « sans note » | pastille vide, « – » | heure non coloriée |
| Non recommandé | sécurité DANGER ou BLOCKED | « Non recommandé », avec la raison ; la Favorabilité n'est pas affichée | aucune | étiquette grise, score barré | heure grisée, signe octogone |
| Hors plage utile (si AP-05 approuvé) | coefficient hors de la plage utile documentée du poste | « Hors plage utile du poste », avec le coefficient | aucune | pastille vide, « – » | heure non coloriée |

Règles :
- la couleur, la longueur et le chiffre correspondent toujours à **la même valeur** ; sans valeur unique (fourchette, qualitatif), aucune couleur de palier (§ 6.7.5.1) ;
- les bornes des paliers sont 0–19, 20–39, 40–59, 60–74, 75–89, 90–100, arrondi à l'entier le plus proche avant le palier (« 19,5 s'affiche 20 ») ;
- « Favorables » ne lit que les notes publiées en nombre ou en classe seule, de 75 et plus, sécurité SAFE (avec ou sans prudence), hors « à vérifier » (V3-021).

### 2.2 Note ajustée par les sorties (document 03 § 4 ; AE-03, AE-04)

| Surface | Rendu |
| --- | --- |
| Carte de recommandation | un seul chiffre, « 72/100 — Bon », sans libellé (AE-04, Félix, 2 déc. 2026, 10 h 53) |
| Pastille, liste, bande 24 h | la note affichée (ajustée) seulement |
| Fiche, bloc des scores | « Favorabilité 72/100 — Bon » ; dans le détail : chiffre théorique, part de tes sorties (« 40 % de tes 12 sorties »), version |
| « Pourquoi ? » | ligne, par exemple « Ajustement par tes sorties : ×1,09 (intervalle 0,94 à 1,25), version 4 du 30 nov. » (valeurs d'exemple) après la formule du modèle |
| Comparaison | un seul chiffre par spot ; l'écart porte sur les chiffres affichés |

Sous le seuil d'activation, la note affichée est la note du modèle.

## 3. Confiance

| Élément | Règle |
| --- | --- |
| Texte | « 69/100 — Moyenne » ; mots Haute (≥ 70), Moyenne (≥ 40), Faible (< 40) |
| Jauge | fine, couleur du palier numérique de sa valeur (§ 6.7.5.1) ; le mot de la Confiance n'est jamais celui du palier |
| Toujours écrit dans la fiche | « qualité des données et des preuves · ne change pas le rang » |
| Détail | les six dimensions, la dimension limitante nommée ; « l'ajustement porte sur N sorties » quand il s'applique |
| Pastille de carte | jamais |
| Interdits | « % de chances », toute multiplication avec la Favorabilité, tout tri sur la Confiance |

## 4. États de sécurité

| État du moteur | Libellé au premier niveau | Signe | Couleur | Où il apparaît |
| --- | --- | --- | --- | --- |
| BLOCKED | Non recommandé | octogone | signe rouge dans la fiche et la liste (réservé à ce qui bloque) ; pastille de carte grise, score barré | carte « non recommandés » (liste à part), pastille barrée, fiche |
| DANGER | Non recommandé | octogone | idem (rouge dans la fiche, pastille grise) | idem |
| INSUFFICIENT_DATA | À vérifier | « ? » | ambre | zone « À vérifier », pastille ⚠, fiche |
| CAUTION | À vérifier | triangle | ambre | idem |
| SAFE avec prudence | Prudence | triangle discret | ambre clair, texte | cartes, fiche |
| SAFE sans prudence | Aucune alerte connue | aucun | neutre (jamais vert) | cartes, fiche, avec « vérifie sur place » |

**Signe « ! »** (Félix, 2 déc. 2026, AP-09) : sur la pastille et la carte de tout spot « Non recommandé » ou « À vérifier » pour une condition jugée dangereuse (vent, houle, marée), toujours accompagné de son mot ; jamais seul, jamais une couleur seule.

Chaque libellé est suivi de sa raison la plus déterminante, au mot précis (« Accès coupé par la marée après 11:40 »). Les facteurs non évalués sont listés dans la fiche sous l'état (D6-16). La vigilance Météo-France : « Vigilance orange vent (Météo-France, 06:00) », ou « Vigilance non lue : consulte vigilance.meteofrance.fr » tant que le relais n'existe pas ; jamais « aucune vigilance ».

## 5. État « À vérifier » et ses raisons

Libellés uniques des raisons (AP-11), repris tels quels partout :

| Raison | Libellé |
| --- | --- |
| Sécurité INSUFFICIENT_DATA : accès selon la marée inconnu | « Accès selon la marée non documenté » |
| Contrainte de marée non située | « Contrainte de marée : heure de retour non documentée » |
| Engagement inconnu | « Engagement du poste non documenté » |
| Houle maximale inconnue (côte ouverte) | « Houle supportée par le poste non documentée » |
| Réglementation locale non lue | « Réglementation locale non lue » |
| Sécurité CAUTION (vent, houle) | la règle, au mot précis : « Rafales de force 5 (20 nœuds) à 10:00 » |
| Note en intervalle | « Données incomplètes : [critère] inconnu » |
| Position non contrôlée | « Position du poste à confirmer » |
| Fenêtre non déterminable | « Fenêtre non déterminable : [raison] » |
| Contradiction | « Informations contradictoires : [champ] » |

« À vérifier » ne dépend jamais du seul chiffre (REC-07) et ne vaut jamais « mauvais spot » : le texte d'aide dit « vérifie sur place avant de pêcher ».

## 6. Rang et groupes

| Groupe | Affichage | Numéro de rang |
| --- | --- | --- |
| Documentés (Top) | 3 cartes ; 4 ou 5 si égalité stricte ; « + N autres à égalité » au-delà de 5 | oui (1, 2, 3 ; « ex æquo » écrit) |
| Place réservée | 3ᵉ carte « Le plus proche », sans bonus | oui (3) |
| « À vérifier » | zone repliée, ordre : borne basse puis temps de route | **non** : une liste, jamais un rang |
| Hors plage utile (AP-05) | liste à part, repliée | non |
| Non recommandés | liste à part, repliée, avec la raison | non |
| Exclus (plus de 60 min, temps inconnu, accès fermé) | non montrés au Top ; accessibles par « voir les spots au-delà d'1 h » | non |

**Top vide** (cas de tous les jours avec les fiches actuelles, AP-09 (a) décidé le 2 déc. 2026) : Home écrit « Aucun spot documenté aujourd'hui · N spots à vérifier » ; la zone « À vérifier » s'ouvre d'elle-même ; la phrase de synthèse ne promet rien et ne cite aucune heure favorable d'un spot « à vérifier ». Seule exception : quand il ne reste aucun créneau aujourd'hui, Home donne le prochain, avec « sécurité non vérifiée » s'il ne l'est pas (Félix, 17 déc. 2026, 13 h 47). La bande de 24 h reste neutre (aucune heure coloriée sans spot documenté).

Raison du rang (une ligne par carte) : la composante qui la distingue le plus, au mot précis (« courant portant sur le platier à mi-marée montante ») ; l'égalité et la place réservée sont écrites.

## 7. Libellés, unités et formats uniques

| Valeur | Format unique | Exemple |
| --- | --- | --- |
| Favorabilité | `NN/100 — Mot` ; mot d'un des 6 paliers ou d'un statut | « 72/100 — Bon » |
| Confiance | `NN/100 — Haute|Moyenne|Faible` | « 69/100 — Moyenne » |
| Fenêtre | `HH:MM–HH:MM`, heure locale | « 07:30–11:00 » ; « Fenêtre non déterminable : marée du port inconnue » |
| Temps de route vérifié | `N min` + source au détail | « 24 min » |
| Temps de route estimé | `~N min, estimation` | « ~25 min, estimation » |
| Temps de route sans point d'accès (RTE-04) | même format, suivi de « jusqu'au poste » | « 24 min jusqu'au poste » ; « ~25 min jusqu'au poste, estimation » |
| Distance et temps (bulle) | `D,D km · N min` | « 3,4 km · 8 min » |
| Vent moyen et rafales | **nœuds** partout (V6) ; direction en points cardinaux | « 14 nœuds de NO, rafales 22 » |
| Seuils de vent dans une raison | force Beaufort des rafales (ou du vent moyen + 1 si les rafales manquent), puis nœuds | « rafales de force 6 (23 nœuds) » ; « vent moyen force 5 + 1, rafales inconnues » |
| Bornes de Beaufort (calcul) | bornes OMM en **m/s**, seules utilisées par les règles (tests `tests/specifications-v3.mjs`) : force 4 de 5,5 à moins de 8,0 m/s (10,7 à 15,5 nœuds) ; force 5 de 8,0 à moins de 10,8 m/s (15,6 à 20,9 nœuds) ; force 6 de 10,8 à moins de 13,9 m/s (21,0 à 27,0 nœuds) ; force 7 de 13,9 à moins de 17,2 m/s ; les nœuds ne servent qu'à l'affichage (précisé par l'optimisation du 4 déc. 2026 : la colonne en nœuds arrondie de l'échelle, 17–21 et 22–27, décale les seuils d'environ 1 nœud) | une rafale de 21,5 nœuds est de force 6 |
| Houle | hauteur en m (virgule), période en s, direction | « 1,4 m · 9 s · O » |
| Eau | °C, une décimale | « 12,5 °C » |
| Pression | hPa et tendance | « 1 018 hPa, en baisse » |
| Coefficient | entier | « coef. 92 » |
| Source et heure | `Source, HH:MM` à côté de la valeur | « Open-Meteo (AROME), 06:00 » |
| Âge | `il y a N min` ou `il y a N h` | « Météo d'il y a 3 h » |
| Photo | mention « Illustration » | — |

**Contradiction résolue (X-04, validée par Félix le 2 déc. 2026, 9 h 50 : « ce qui est le plus pratique pour toi »)** : le Design System (flèche de vent avec force Beaufort, phrase « vent de force 7 ») et la version 6 (vent en nœuds partout) divergent. Proposition : nœuds pour toute valeur de vent ; la force Beaufort n'apparaît que dans les raisons de sécurité, parce que les règles validées sont écrites en forces (PF-36), et toujours avec son équivalent en nœuds.

Termes interdits à l'écran : « V2 », « phase », « /10 », « sur 10 », « Pertinence », « Sans doute », « % de chances », « sûr », « sans danger », « sécurisé », « Sécurité OK » et « OK » comme statut de sécurité (ajout de l'optimisation du 4 déc. 2026 : le prototype affiche « Sécurité OK » en vert, voir 05 C-12).

## 8. Interactions

| Geste | Effet | Règle |
| --- | --- | --- |
| Toucher une carte de recommandation | ouvre la fiche | le bouton « sur la carte » est distinct |
| Toucher une pastille (Carte) | ouvre la bulle ; retoucher, Échap ou toucher du fond de carte la ferme (bulle sans croix, V3-028) | la bulle ne cache pas la pastille |
| Toucher une pastille (Météo) | ouvre le panneau à droite ; la carte se décale | le panneau ne masque ni les jours ni la pastille |
| Toucher la jauge ou « Pourquoi ? » | ouvre le détail | jamais un menu caché |
| Glisser sur la courbe de marée | heure, hauteur, conditions du moment | ne change pas d'onglet |
| Filtre de la Carte | change les pastilles et le compteur | compteur = pastilles affichées |
| Comparer | choix de 2 spots (P6, `#comparer=<id>,<id>`) | aucun verdict automatique |
| Remettre à zéro un spot (Profil) | confirmation dans la page | focus sur « Annuler » |

## 9. Leurres conseillés (référentiel § 7.4.1)

### 9.1 Conseil générique : obligatoire dès le cœur de V3

**Entrées** (toutes lues sur le spot et le créneau, aucune sur la boîte) : espèce (le bar en BORD) ; mode ; date et fenêtre ; saison ; phase et hauteur de marée ; profondeur au poste ; courant (fiche, coefficient) ; état de l'eau (clarté déduite : pluie, houle, coefficient, niveau de preuve 4) ; lumière ; mer et vent par rapport à la côte ; proies documentées du mois ; stratégie de la fiche.

**Sorties**, chacune avec sa raison courte, sa source et son niveau de preuve :

| Champ | Contenu | Précision permise |
| --- | --- | --- |
| Familles | 1 à 3 familles classées (surface, poisson nageur, souple non plombé ou texan, souple plombé, métal) | l'ordre entre familles est une déduction (niveau 4), écrit comme tel |
| Couche de nage | surface, sous-surface, mi-eau, près du fond | — |
| Taille | plage en cm | jamais une valeur unique sans source |
| Couleurs | une ou deux familles de couleurs (naturel, clair, sombre, flashy) | jamais une référence commerciale |
| Grammage | plage en g selon profondeur et courant | plage seulement |
| Densité | flottant, suspending, coulant | si déterminant |
| Animation | récupération et rythme | — |
| Pourquoi | 2 à 4 raisons (exemple de forme : « courant portant à mi-marée : souple plombé de 15 à 25 g pour tenir la couche ») | règle générale avant le cas du spot |

**Base existante** : le moteur V2 (`src/bord/engine/lures.js`) calcule déjà la situation, les familles, la taille, la couleur et l'animation, règles sourcées (`data/knowledge/bar-bord.json`, `regles_leurres`). **Écart relevé** : en V2, le grammage (`weightAdvice`) et la présentation partent d'un leurre de la boîte (`pick`), et la boîte par défaut est celle de Félix. En V3, le grammage générique vient de la cible (`headTarget`) seule, sans aucun leurre possédé (§ 7.4.1 : « l'inventaire ne doit jamais dicter ni déformer le conseil générique »). Les sources de niveau 5 (arguments de fabricants) ne fondent jamais seules une règle générique.

**BORD et BATEAU** : conseils distincts ; aucune transposition d'une pêche au lancer à une pêche verticale. En BATEAU, le conseil se fait par espèce de la zone, quand la spécification BATEAU sera validée (BAT-04).

**Sans données** : si un champ ne peut pas être déterminé, il est absent et la raison est écrite (« profondeur au poste inconnue : grammage non conseillé ») ; jamais une valeur par défaut.

### 9.2 Sélection dans l'inventaire : documentée à part, hors du cœur V3

Règles pour plus tard, quand Matériel existera (MAT-01) ; **aucune dépendance du cœur V3** :
- au plus 3 leurres possédés (un prioritaire, deux alternatives), chacun avec le motif de la correspondance et ses limites ;
- uniquement des caractéristiques renseignées (type, longueur, grammage, couleur, couche, densité, action, montage) ; une donnée inconnue reste inconnue, jamais déduite du nom commercial ;
- aucun leurre ne correspond : « aucun leurre de ta boîte ne correspond » et le conseil générique reste ;
- pas de note de qualité d'un leurre ; ni marque, ni prix, ni popularité ;
- compatibilité avec la canne seulement si ses limites sont renseignées ; sinon, la limite est dite ;
- l'inventaire ne touche jamais Favorabilité, Confiance, sécurité, éligibilité ni rang (REC-10 ; test d'invariance à la phase 10).

Tant que Matériel n'existe pas : aucune place vide, aucun message qui invite à saisir sa boîte, aucun bouton inerte (référentiel § 7.4.1).
