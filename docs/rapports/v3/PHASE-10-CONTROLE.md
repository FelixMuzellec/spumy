# Phase 10 : contrôle indépendant (16 déc. 2026, 22 h 05 à 23 h)

**Verdict : la phase 10 n'est pas prête à être soumise.** Le registre annonçait 0 écart. Le contrôle trouve 6 défauts bloquants, 17 majeurs et 8 mineurs. Étape suivante : correction.

Session n° 3, qui n'a rien construit ; code audité : `52dea60`. Aucune source de l'application n'a été modifiée ; seul un essai de sabotage a été ajusté (il supposait que ce rapport n'existait pas ; il le retire maintenant lui-même avant d'essayer). Deux relecteurs séparés (écrans ; moteur, sécurité et preuves) ont travaillé sans connaître les constats de la session, qui a ensuite relu le code ou rejoué chaque point retenu. `VÉRIFIÉ` : reproduit à l'exécution ou lu sans ambiguïté dans le code. Services simulés : aucun service réel n'a été appelé.

À savoir : avec les 122 fiches actuelles, aucun spot ne peut être « Aucune alerte connue » (D6-15 et D6-21, consignés au journal). CT-01, CT-03 et CT-05 sont donc en partie masqués aujourd'hui ; ils donneraient un faux « vert » dès qu'une fiche sera complétée. Pour voir ces cas, cinq fiches ont été rendues complètes dans les données simulées.

## Commandes exécutées

| Commande | Code | Résultat |
| --- | --- | --- |
| `npm run -s verifier` | 1 | 7 suites sur 8 ; `npm test` arrêté dans `tests/e2e.mjs` (V2) par un délai de 12 s dépassé, pendant que les relecteurs chargeaient la machine |
| `node tests/e2e.mjs`, deux fois, seule | 0, 0 | l'échec ne se reproduit pas (cause INFÉRÉE : charge ; CT-31) |
| `CONTRACT_MOCK=1 npm run -s test:contract` | 0 | suite que l'arrêt avait empêchée |
| `node scripts/ecarts.mjs --executer` | 0 | 18 suites vertes ; 76 exigences sur 82, 170 critères sur 195 |
| `node scripts/ecarts.mjs --cloture` (avant ce rapport) | 1 | rapport de contrôle absent ; `PHASE-10.md` sans les chiffres du registre |
| `python3 -I tests/brand.py` | 0 | 50/50 |
| `node tests/couverture-v3.mjs --cloture` ; `node tests/spots-v3.mjs` | 0 ; 0 | 34 zones, 0 à rechercher ; 122 fiches |
| `node scripts/inventaire-spots-v2.mjs --verifier` | 0 | 66 spots V2 identiques |
| `node scripts/kpi/mesurer.mjs --verifier` ; `node tests/pare-feux.mjs` | 0 ; 0 | aucun recul ; 2504/2504 |
| CI sur `52dea60` | verte | 8 contrôles |

Captures : `captures-phase-10/controle-clair-*` et `controle-sombre-*` (320, 390, 1 280 px), preuves `controle-preuve-*`.

## Défauts bloquants (sécurité faussée, perte de données, parcours impossible)

| N° | Défaut | Cahier des charges | Preuve |
| --- | --- | --- | --- |
| CT-01 | **Nuit non vue sur un poste engagé** quand elle n'est pas la plus longue part du créneau. Dinan, 27 mars 2026, 18 h 27 à 21 h 27 : 1 h 15 de nuit, aucune alerte. 525 créneaux sur 6 077 (un jour sur cinq de 2026), sur les 16 postes engagés | SEC-04, « nuit sur un spot engagé « non recommandé » » | VÉRIFIÉ. `src/bord/v3/creneaux.js:68` (`lum === "nuit"`). La lecture vient de la V2 ; la correction rend la règle plus stricte |
| CT-02 | **Météo : sécurité d'une autre heure.** À 16 h, le panneau écrit « aucune alerte connue » au-dessus de « Rafales : 47 nœuds » : c'est la sécurité du créneau de 8 h 37, et rien ne le dit | AC-P5-01 ; « la sécurité ne se compense jamais » | VÉRIFIÉ. `src/app/v3/meteo.jsx`, `Panneau` (`v.securite`) ; `controle-preuve-vent-fort-meteo-390.png` |
| CT-03 | **Fin de créneau non lue pour le vent.** De 8 h 10 à 9 h 50, seule la valeur de 9 h est lue ; un coup de vent à 10 h est ignoré et le créneau est dit « couvert » | AP-10, « la plus forte des rafales prévues sur le créneau » ; PT9-01 | VÉRIFIÉ. `src/bord/v3/meteo.js`, `heuresDu`. Non vérifié : si la rafale d'Open-Meteo est le maximum de l'heure précédente (page non lue), ce qui aggraverait le défaut |
| CT-04 | **Fiche ouverte depuis « Demain » : marée, indicateurs et « maintenant » d'aujourd'hui** sous la fenêtre de demain, sans le dire. Depuis « 7 jours », la fiche est celle d'aujourd'hui. Les heures de marée servent à décider du retour | AC-P3-02 ; 05 C-04 | VÉRIFIÉ. `src/app/v3/main.jsx:284`, `jour={jourParis(maintenant)}` sans `decal` |
| CT-05 | **La V3 ne s'ouvre pas sans réseau.** Aucun service worker dans la V3 ; météo gardée en mémoire seulement. Rechargée hors ligne : `ERR_INTERNET_DISCONNECTED`. Celui de la V2 peut aider si la V2 a déjà été ouverte sur l'appareil, mais il écarte `assets/` | 06 § 7 (OFF-01) ; 06 § 3, « dernière valeur gardée sur l'appareil » | VÉRIFIÉ. OFF-01 est « accepté » sur `tests/upgrade.mjs`, qui n'ouvre jamais la V3 |
| CT-06 | **Sauvegarde non fiable.** (a) Après effacement, ou sur un appareil où le nom est déjà saisi, son propre export revient « à part, au nom de … » : sorties non comptées et non corrigeables. (b) L'export par défaut retire les coordonnées des spots ajoutés ; à l'import, ces spots disparaissent sans un mot | AC-P8-05 ; Félix, 16 déc. 2026, 12 h 07 (l'export sert de sauvegarde) | VÉRIFIÉ. `src/app/v3/journal.js`, `importer` et `lireExport` |

## Défauts majeurs (exigence non tenue, information fausse, preuve creuse)

| N° | Défaut | Cahier des charges | Preuve |
| --- | --- | --- | --- |
| CT-07 | Météo jamais relue tant que la position ne change pas ; âge figé à « il y a 0 min » des heures après | OFF-03 ; 06 § 3 (1 h) | VÉRIFIÉ. `main.jsx`, `infoMeteo` |
| CT-08 | Au retour du réseau, ni météo ni trajets ne sont relus | AC-P13-01, AC-P13-02 | VÉRIFIÉ |
| CT-09 | Consignes de sécurité des fiches cachées dans « Pourquoi ? » ; 10 fiches sans fenêtre ne les montrent nulle part, dont Callot et le Grand Bé (risque d'être bloqué sur l'îlot) | SEC-04, « visible sans ouvrir de détail » | VÉRIFIÉ. `fiche.jsx:88-99` |
| CT-10 | Premier écran de Home sans le spot n° 1 ni son libellé de sécurité : première carte à 914 px pour un écran de 844, à 988 px (page entière) pour 568. À 320 px, Home s'ouvre défilée de 84 px : marque et slogan cachés | AC-P1-08 | VÉRIFIÉ. T-AFF-11 ne contrôle ce point que s'il existe un spot vérifié, donc jamais |
| CT-11 | Carte et Météo : un groupe de spots tous « Non recommandé » n'a pas le signe « ! » | 04 § 4 ; Félix, 11 déc. 2026, 1 h 08 | VÉRIFIÉ. `controle-preuve-tempete-carte-390.png` |
| CT-12 | Météo, téléphone : le panneau couvre les jours, l'heure et l'alerte de vent fort | 04 § 8 | VÉRIFIÉ |
| CT-13 | Hors ligne, bandeau illisible sous le logo en Carte et Météo | AC-P13-04 | VÉRIFIÉ. `controle-preuve-hors-ligne-carte-390.png` |
| CT-14 | « Accès selon la marée non documenté » affiché sur 21 des 24 fiches où la contrainte est connue. T-AFF-08 exige ce mauvais libellé | 04 § 5 | VÉRIFIÉ |
| CT-15 | « Spot introuvable » pour un spot qui existe, si on recharge sa fiche sans position | 01 § 3 | VÉRIFIÉ. `fiche-ecran.jsx:12` |
| CT-16 | Home : bouton « sur la carte », raison du rang et « Comparer » absents des cartes | 01 P1 ; 04 § 6, § 8 ; prototype | VÉRIFIÉ |
| CT-17 | Fiche : courbe de marée sans geste ; approche et stratégie sans les trois niveaux ; jauge fine de Confiance absente | 04 § 8 ; 05 C-41, C-43, C-10 | VÉRIFIÉ. C-43 n'a aucun test dans la traçabilité |
| CT-18 | Comparaison : vent de la fenêtre, kilomètres, réglementation et raison du rang absents | 01 P6 | VÉRIFIÉ par la relecture, non rejoué |
| CT-19 | Texte doublé : Home (497 px) et Grammage (472 px) débordent d'un écran de 390. Le test « 200 % » n'agrandit aucun texte, il rétrécit l'écran | AC-UX-11 ; WCAG 1.4.4 ; T-ACC-03, T-ACC-08 | VÉRIFIÉ par simulation ; à confirmer sur téléphone |
| CT-20 | Moteur : trois règles écrites mais jamais alimentées : azimut de la côte (D4, aucune fiche, aucun champ au schéma), lune visible, accès fermé ; et pas de relais par ECMWF quand AROME s'arrête avant la fin | 02 D4, AP-08, § 4 ; 06 § 3 ; T-MOT-15, 16, 19 | VÉRIFIÉ. Horizon réel d'AROME non vérifié |
| CT-21 | Vigilance : phénomène « vagues-submersion » absent de la réponse, compté vert ; la vigilance du jour est appliquée à Demain et aux 7 jours. Sans effet tant que le relais n'est pas en service | T-SRV-02 ; « inconnue, jamais au vert » | VÉRIFIÉ. `src/core/meteo/vigilance.js:92` |
| CT-22 | **Le registre compte vert ce qui n'est pas testé** : un identifiant est « vert » dès que son texte apparaît dans une suite verte, même en commentaire. T-SRV-01 et T-MIG-01 n'ont aucun test. T-NAV-02, T-SEC-03 et T-OFF-02 n'en couvrent qu'une partie. Le « 170 sur 195 » n'est donc pas une preuve | CLAUDE.md, « une déclaration n'est pas une preuve » ; critères 1, 2 et 13 | VÉRIFIÉ. `scripts/ecarts.mjs`, `ou` |
| CT-23 | Performance mesurée sur Home surtout ; poids des tuiles supposé (25 Ko chacune), jamais mesuré | 07 § 4 ter ; critère 5 | VÉRIFIÉ. `tests/perf-v3.mjs:50` |

## Défauts mineurs

| N° | Défaut |
| --- | --- |
| CT-24 | « Remettre à zéro ce spot » agit sans confirmation (04 § 8) ; le test fige l'absence de confirmation |
| CT-25 | Créneaux autour de minuit dessinés sur la mauvaise soirée ; « Demain » faux la nuit d'un changement d'heure (calcul par 24 h) |
| CT-26 | Journal : une prise suivie de « 0 » donne « Bredouille enregistrée » mais reste « Avec prise » |
| CT-27 | Adresse `#carte=<spot>` d'un spot groupé : rien n'est choisi ; ancre inconnue non corrigée |
| CT-28 | Carte ouverte plus large que « 1 h de route » : « Tous 113 » à 1 280 px pour 37 spots à 1 h |
| CT-29 | Présentation : liens de sources au bleu par défaut du navigateur, hors Design System, dans les deux thèmes ; heures de la courbe de marée superposées au tracé et à « maintenant » ; même photo sur deux cartes voisines de Home ; légende éclatée ; note chiffrée en Météo quand la note publiée est « classe seule » |
| CT-30 | Libellé de vent sans nœuds ni heure (04 § 5) ; Grammage : « vise le haut de la plage » sans plage donnée |
| CT-31 | `tests/e2e.mjs` dépend de la vitesse de la machine (délai de 12 s) |

## À décider par Félix (une question à la fois)

1. **Déjà posée le 16 déc.** : six postes de rade, « abri » ou « roche ». Sans réponse à ce jour.
2. **Poste soumis à la marée proposé autour de la pleine mer.** Granville (9 jours sur 30), Penmarc'h (3), Cap-Coz (6) et Térénez (13 sur 22) ; la fiche dit que le poste est recouvert ou s'atteint à basse mer. Le comportement suit la spécification (06 § 2 : « à vérifier »), mais la spécification est peut-être trop souple. Recommandation : « Non recommandé » quand l'heure de pleine mer tombe dans le créneau d'un poste recouvert à marée haute. Risque : moins de créneaux. Nuance : à Térénez, une source dit l'accès permanent sous le coefficient 85 ; la fiche doit être précisée d'abord.
3. **Fiches qui se contredisent** : Kernic (consigne à 95, limite du moteur inconnue), Carteret (consigne à 90, moteur à 108), Leydé et Trénaouret (même avertissement que Lostmarc'h, engagement plus bas). Recommandation : la valeur la plus prudente.
4. **Créneaux déjà passés** : à 22 h, Home propose encore 8 h 07 à 10 h 07. Recommandation : marquer « passé » et mettre en avant le prochain.

## Reports attribués à Félix

Les deux décisions citées (11 déc. 20 h 34 ; 16 déc. 12 h 07) existent au journal et leurs listes sont celles du périmètre. Elles ne couvrent pas les parties non testées de CT-20 et CT-22.

## Les 13 critères

| N° | Critère | Verdict | Raison |
| --- | --- | --- | --- |
| 1 | Exigences | NON | OFF-01, OFF-03, SEC-04 et UX touchées par CT-01 à CT-19 |
| 2 | Tests d'acceptation | NON | CT-22 |
| 3 | Écrans | NON | 10 écarts ouverts au registre |
| 4 | Accessibilité | NON | axe sans violation ; texte à 200 % non prouvé (CT-19) |
| 5 | Performance | NON PROUVÉ | Home tenue (blocage 194 ms pour 200) ; le reste n'est pas mesuré (CT-23) |
| 6 | Sécurité | NON | CT-01 à CT-04, CT-09, CT-11, CT-14 |
| 7 | Indicateurs | OUI | aucun recul |
| 8 | Relecture indépendante | NON | faite ; défauts bloquants et majeurs ouverts |
| 9 | Rapport | NON | `PHASE-10.md` à refaire |
| 10 | Remarques de Félix | NON | CT-11 et CT-28 touchent la décision du 11 déc. |
| 11 | Icône | OUI | `tests/brand.py` ; captures iPhone et Android présentes |
| 12 | Couverture des spots | OUI | contrôle de clôture à 0 |
| 13 | Règle de qualité | NON | CT-22 : le contrôle accepte un identifiant sans test |

## Non vérifié

Services réels, justesse des marées face au SHOM, fond de carte réel (les captures ont un fond uni et un vent uniforme), téléphones réels, lecteur d'écran, Safari et Firefox, exactitude des fiches face à leurs sources, mode plein soleil (seulement par les suites du dépôt).

## Ordre de correction proposé

1. CT-22 d'abord, pour que le registre dise vrai. 2. Sécurité : CT-01 à CT-04, CT-09, CT-11, CT-14, CT-21. 3. Hors ligne et sauvegarde : CT-05 à CT-08, CT-13. 4. Écrans : CT-10, CT-12, CT-15 à CT-19. 5. Moteur et mesures : CT-20, CT-23. 6. Mineurs. Chaque correction a un test qui échoue sans elle. Estimation (INFÉRÉE) : 3 à 4 sessions de correction, au lieu de 1 ou 2.

## Réponses (session de fin n° 1, 17 déc. 2026)

Écrites par la session qui a corrigé : elles ne valent pas contrôle. Le nouveau contrôle revient à une session qui n'a rien corrigé. Chaque test nommé échoue sans la correction ; les retraits essayés un par un sont dits « retrait essayé ».

| N° | Réponse | Test |
| --- | --- | --- |
| CT-01 | Corrigé : une part de nuit dans le créneau suffit, quelle que soit sa durée | `tests/moteur-bord-v3.mjs` ; retrait essayé |
| CT-02 | Corrigé : le panneau lit la sécurité de l'heure affichée (`securiteHeure`), et le dit | `tests/bord-v3.mjs`, bloc 9 |
| CT-03 | Corrigé : toutes les heures qui touchent le créneau sont lues, fin comprise. Documentation Open-Meteo lue : la rafale est le maximum de l'heure précédente, le vent moyen est une valeur à l'heure dite | `tests/moteur-bord-v3.mjs` ; retrait essayé |
| CT-04 | Corrigé : la fiche suit le jour choisi (marée, lumière, indicateurs) et le nomme ; « maintenant » seulement aujourd'hui | bloc 9 |
| CT-05 | Corrigé : copie hors ligne propre à la V3, météo gardée sur l'appareil avec son âge, V2 intacte. Première version livrée en défaut (`sw.js` ne s'installait pas) : vue par le test, la construction s'arrête maintenant si la liste n'est pas écrite | bloc 9, OFF-01 |
| CT-06 | Corrigé : à l'import, la personne dit si le fichier est le sien ; deux exports (sauvegarde entière, partage sans coordonnées) ; un spot sans position est annoncé | `tests/journal-v3.mjs`, `tests/bord-v3.mjs` |
| CT-07, CT-08 | Corrigé : météo relue après une heure et au retour du réseau, trajets compris ; l'âge avance | bloc 9 |
| CT-09 | Corrigé : consignes visibles sans ouvrir de détail, même sans fenêtre | bloc 9 |
| CT-10 | Corrigé : spot n° 1 et libellé de sécurité au premier écran (390 et 320 px) ; Home ne s'ouvre plus défilée | bloc 9, AC-P1-08 |
| CT-11 | Corrigé : « ! » quand tous les spots du groupe sont « Non recommandé » ; la légende n'a pas changé (Félix, 16 déc. 2026, 23 h 46) | bloc 9 |
| CT-12, CT-13 | Corrigé : le panneau laisse voir les jours, l'heure et l'alerte ; bandeau hors ligne entier | bloc 9 |
| CT-14 | Corrigé : le libellé dit la contrainte connue ; T-AFF-08 rectifié | `tests/journee-v3.mjs` |
| CT-15, CT-16, CT-17, CT-18 | Corrigé : fiche ouverte sans position ; bouton carte, raison du rang et Comparer ; courbe au doigt, niveaux de preuve, jauge de Confiance ; comparaison complète | `tests/bord-v3.mjs` |
| CT-19 | Corrigé : les tailles suivent le réglage de la personne ; le test double réellement le texte (8 écrans, 390 et 320 px). Non vérifié sur un vrai téléphone | `tests/acces-v3.mjs`, T-ACC-03 |
| CT-20 | Corrigé : relais ECMWF heure par heure, lune visible, accès fermé ; azimut de côte au schéma et lu par le moteur. **Reste vrai : aucune fiche ne donne encore d'azimut sourcé**, la règle D4 reste donc sans effet | `tests/moteur-bord-v3.mjs` |
| CT-21 | Corrigé : phénomène absent = non lu ; la vigilance ne vaut que pour son jour | `tests/services-v3.mjs` ; retrait essayé |
| CT-22 | Corrigé : un identifiant n'est vert que s'il ouvre le nom d'un contrôle réellement exécuté et réussi. Le registre baisse là où la preuve manquait | `tests/pare-feux.mjs` et son essai de sabotage |
| CT-23 | Corrigé : Carte, Météo, Fiche et Journal mesurés ; poids réel des tuiles mesuré en CI (réseau IGN inaccessible ici) | `tests/perf-v3.mjs`, `tests/contrat-ign.mjs` |
| CT-24, CT-26 | Corrigé : confirmation avant remise à zéro ; « 0 » retire la prise | `tests/bord-v3.mjs`, `tests/journal-v3.mjs` |
| CT-25 | Corrigé : jours du calendrier de Paris, changement d'heure compris | `tests/journee-v3.mjs` |
| CT-27, CT-28 | Corrigé : le spot visé est choisi même groupé, adresse inconnue rectifiée ; au départ, seulement les spots à une heure | bloc 9 |
| CT-29, CT-30 | Corrigé | bloc 9, `tests/presentation-v3.mjs`, `tests/grammage-v3.mjs` |
| CT-31 | Délai porté à 30 s : le test ne dépend plus d'une machine chargée | `tests/e2e.mjs` |

Les quatre points « À décider par Félix » restent ouverts : rien n'a été changé sur eux.

### Relecture séparée des corrections (17 déc. 2026, agent qui n'a rien produit)

Elle a refusé la clôture ; chaque constat a été corrigé, avec un essai de retrait pour les trois premiers.

| Constat | Réponse | Test |
| --- | --- | --- |
| **Bloquant, créé par CT-03** : une seule heure sans prévision effaçait un danger connu. Tempête du 17 déc. : 54 spots « Non recommandé » devenaient 43, et le Goyen montait en tête | Un danger établi aux heures connues l'emporte toujours, l'heure manquante est dite en plus ; la veille et un jour de plus sont demandés. Rejoué sur les mêmes 1 342 cas : 0 recul | `tests/moteur-bord-v3.mjs`, `tests/services-v3.mjs` |
| **Majeur** : la position exacte du téléphone entrait dans la clé du cadrage gardé | Plus aucune position du téléphone dans la clé ; centre gardé à 1 km près | `tests/services-v3.mjs`, PRV-01 |
| **Majeur** : page rechargée pendant l'usage (première visite après la V2, ou deux onglets) | Rechargement seulement avant tout geste, ou sur accord | `tests/services-v3.mjs`, OFF-01 |
| Âge de la météo flatteur ; « ce qui le distingue » parfois faux ; itinéraires en échec jamais redemandés ; fiche sans position jamais relue ; nappe de vent en échec partiel | Corrigés. La relecture périodique de la fiche sans position, des itinéraires et de la nappe n'a pas de test propre | `tests/journee-v3.mjs` pour la raison du rang |
| CT-18, CT-25 : tests trop faibles ; OFF-01 : la météo pouvait venir de la simulation | Tests refaits ; retraits essayés pour CT-18 et CT-25 | `tests/presentation-v3.mjs`, `tests/journee-v3.mjs`, `tests/bord-v3.mjs` |
| Nappe de vent absente si la V3 est rouverte sans réseau | **Non corrigé** : la carte reste sans nappe, la météo de chaque spot est là. À juger au prochain contrôle | — |
| CT-31 : 30 s ne suppriment pas la dépendance à la machine | Exact : le risque baisse, il ne disparaît pas | — |

Trouvé en plus pendant la correction : dans la feuille de position, toute donnée reçue retirait le clavier du champ en cours de saisie. Corrigé, testé (C-21).

### Ce que les nouvelles mesures ont montré (CT-23)

**Vitesse.** Mesurés pour la première fois, les écrans ouverts par leur adresse ne tenaient pas les budgets : premier affichage 2,4 s pour 1,5 ; fiche complète 5,1 s pour 2,5. Corrigé : coquille légère pour chaque écran, photo de Home demandée sur Home seulement, fichiers de l'écran lus en même temps que l'application, fiche partagée ouverte avec son seul fichier, lecture des 122 fiches par tranches, créneaux gardés en mémoire. Laboratoire, 17 déc. 2026, `tests/perf-v3.mjs` 31/31 :

| Écran | Premier affichage (1,5 s) | Plus grand affichage (2,5 s) | Blocage (200 ms) |
| --- | --- | --- | --- |
| Home | 1,15 s | 2,43 s | 96 ms |
| Carte | 1,08 s | 2,09 s | 106 ms |
| Météo | 1,07 s | 2,04 s | 131 ms |
| Fiche | 1,28 s | 2,22 s (avant : 5,06 s) | 181 ms |
| Journal | 0,98 s | 1,79 s | 141 ms |

Journée calculée sur Home : tâche la plus longue 91 ms (avant : 223 ms).

**Poids du fond de carte : budget non tenu.** Le vrai Plan IGN pèse 420 à 773 Ko pour 16 tuiles, mesuré par la CI le 17 déc. 2026, pour 400 Ko autorisés (T-PERF-05, PT9-20). L'ancien « 25 Ko par tuile » était une supposition. Les tuiles arrivent après les pastilles et ne retardent aucune information. Le contrôle `ign` de la CI reste rouge tant que Félix n'a pas tranché : relever le budget à 800 Ko (recommandé) ou changer de fond.

**Couleur** (Félix, 17 déc. 2026, 10 h 02 ; « Marine », 10 h 34) : le marron #9E4E1C a disparu ; bouton marine en clair, crème en foncé, orange #F07824 en touches ; chaque endroit est lu à l'écran dans les deux thèmes (`tests/bord-v3.mjs`).

**Regroupement de la Carte** (Félix, 17 déc. 2026, 10 h 02) : vraies positions, zoom au toucher d'un groupe, liste au zoom maximal, noms des mieux notés. Mesuré à 390 px autour de Brest : chaque spot groupé est atteint en un à trois touchers (avant : deux, par une liste).

**Six postes de rade** (Félix, 17 déc. 2026, 10 h 14) : abrités de la houle seulement ; sécurité identique, prouvée par test.

**Poste recouvert à marée haute** (Félix, 17 déc. 2026, 10 h 30 ; point 2 de « À décider ») : 12 postes que leur fiche dit recouverts, ou atteints à basse mer seulement, sont « Non recommandé » quand la pleine mer tombe dans le créneau ; Térénez, au-dessus du coefficient 85 seulement. Sur 30 jours, chaque créneau concerné est vérifié par un calcul de marée séparé. À juger : à Paluden et à Kermorvan, la fiche ne parle que d'un gué et d'un îlot, pas de tout le poste ; la règle la plus prudente y est appliquée.

## Réponses (session de fin n° 2, 17 déc. 2026, 13 h 01)

Écrites par une session qui a corrigé : elles ne valent pas contrôle.

**Consigne la plus prudente de la fiche** (Félix, 17 déc. 2026, 11 h 06 ; point 3 de « À décider »). Kernic « Non recommandé » au-dessus du coefficient 95, Carteret au-dessus de 90 ; Leydé et Trénaouret passent à l'engagement 3. La valeur V2 d'avant, la source et la date sont dans chaque fiche. Preuves : 60 jours de créneaux rejoués (`tests/moteur-bord-v3.mjs`) ; Home, Carte, fiche et comparaison (`tests/bord-v3.mjs`) ; et `tests/spots-v3.mjs` : une consigne de courant chiffrée (`quand.coefAbove`) ne peut rester plus stricte que la limite du moteur, et l'avertissement de Douarnenez donne l'engagement 3 partout. Deux fiches restent hors de ce contrôle, sans rien durcir d'office : Renote (un éditeur de chasse sous-marine conseille 80 au plus) et Mousterlin (retour coupé au-dessus de 75).

**Créneaux déjà passés** (Félix, 17 déc. 2026, 13 h 47 ; point 4 de « À décider »). Home n'affiche plus que les créneaux en cours ou à venir, dans les cartes, la bande de 24 h et la ligne « Aujourd'hui » des 7 jours ; l'écran se refait à la fin de chaque créneau. S'il n'en reste aucun, Home le dit, donne le prochain (demain) et montre les cartes de demain. La Carte, la Météo et la fiche gardent la journée entière, comme décidé. S'il ne reste que des créneaux non recommandés, Home donne aussi le prochain et les garde listés. **Conséquence de sécurité à trancher** : l'après-midi, la Carte et la fiche peuvent retenir un créneau du matin, déjà passé. À 17 h depuis Brest, Brézellec est « Non recommandé » à Home (nuit sur un poste engagé) et « à vérifier » sur la Carte et dans sa fiche (09:10–11:40). Mesuré par la relecture séparée sur 30 jours simulés par temps calme : 212 cas à Brest, au moins un chaque jour. Preuves : sept heures de la journée rejouées (`tests/journee-v3.mjs`) ; Home à 12 h, 16 h et 23 h 30 (`tests/bord-v3.mjs`).

**Défauts trouvés pendant la session, hors du rapport de contrôle**

| Constat | Réponse | Test |
| --- | --- | --- |
| La CI était rouge depuis 11 h 07 : à 320 px, aucun nom de spot sur la Carte ; le mieux noté n'avait jamais le sien, contre la décision du 17 déc., 10 h 02 | Un nom serré glisse le long de sa pastille ; le mieux noté est servi en premier et a le sien au cadrage de départ, à 320, 390 et 1 280 px. Après un zoom ou un déplacement, il peut rester caché faute de place | `tests/presentation-v3.mjs`, `tests/bord-v3.mjs`, MAP-03 |
| Toucher un groupe pouvait faire disparaître un de ses spots (Lostmarc'h) : au zoom suivant, il rejoignait un voisin mieux noté, caché sous les boutons | Le cadrage tient compte de la pastille où chaque spot sera vraiment dessiné | `tests/bord-v3.mjs`, C-22 |
| Revenir de « Favorables » à « Tous » sur un petit téléphone rouvrait la carte un cran plus loin | Le cadrage prend le zoom le plus proche où chaque pastille tient en entier hors de l'en-tête, des boutons et de la légende | `tests/presentation-v3.mjs`, MAP-01 |
| Météo avec l'alerte de vent fort : jusqu'à quatre touchers pour un spot groupé à 390 px | Trois au plus, dans les deux onglets, avec ou sans alerte | `tests/bord-v3.mjs`, T-AFF-09 |
| Météo sur petit téléphone, alerte de vent fort un peu plus haute (vu par la CI) : aucune pastille à l'écran | Les mieux notées sont cadrées d'abord, autant qu'il en tient : jamais une carte vide | `tests/bord-v3.mjs`, MAP-01, C-28 ; échoue sans la correction |
| Vitesse : premier affichage de la Carte, de la Météo et de la fiche à 1,53 à 1,64 s en CI pour 1,5 ; blocage de la fiche entre 135 et 218 ms ici pour 200 | Les fichiers de l'écran demandé partent une fois la feuille de styles reçue. Ici, deux passages : fiche 1,00 et 1,01 s, blocage 174 et 173 ms. Le blocage de la fiche reste proche du budget : à surveiller au contrôle | `tests/perf-v3.mjs`, 31/31 ici |
| Registre : huit citations d'exigences visaient un commentaire ou un nom de contrôle disparu (RTE-04, MAP-03, JRN-03, BAT-02, MET-05, OFF-01, OFF-04, DAT-01) | Chaque citation vise maintenant un contrôle qui existe et qui passe ; aucune exigence n'a changé d'état | `node scripts/ecarts.mjs --executer` |
| K-29 en recul : lecture de fiche trop complexe | Découpée ; K-29 revenu à 0 | `node scripts/kpi/mesurer.mjs --verifier` |

**Limite qui reste, à 320 px de large** (petit téléphone ancien). La partie libre de la carte y est si petite qu'un toucher n'avance souvent que d'un cran de zoom : jusqu'à cinq touchers sur la Carte, pour trois demandés par T-AFF-09. Dans l'onglet Météo, une partie des spots d'un groupe sort de l'écran pendant le zoom (8 sur 35 par temps calme, 24 sur 36 avec l'alerte de vent fort) : il faut alors déplacer la carte. Mesuré le 17 déc. 2026, fiches rendues complètes, départ de Brest.

**À décider par Félix : état au 17 déc. 2026, après-midi.** Les quatre points du contrôle sont répondus et appliqués ; l'analyse de photos est gardée pour la V4 (13 h 50). Restent, une question à la fois :
- poids du fond de carte (T-PERF-05, ci-dessus) : seul point qui laisse la CI rouge ;
- **en premier, pour la sécurité** : créneau montré par la Carte et la fiche l'après-midi, étendre la règle de Home (recommandé) ou garder la journée entière ;
- à 320 px, ouvrir directement la liste « N spots ici » quand le groupe ne tient pas à l'écran une fois séparé (recommandé) : cela modifie la décision du 17 déc., 10 h 02, qui réserve la liste au zoom maximal.

**Relecture séparée de cette session** (agent qui n'a rien produit, 17 déc. 2026) : aucun bloquant, 3 majeurs, 8 mineurs.

| Constat | Réponse |
| --- | --- |
| Majeur : le prochain créneau d'un spot vérifié était dit vérifié même quand ce créneau était « à vérifier » | Corrigé : jugé créneau par créneau ; `tests/journee-v3.mjs` |
| Majeur : s'il ne restait que des créneaux non recommandés, ni prochain créneau ni cartes de demain | Corrigé : `tests/journee-v3.mjs` |
| Majeur : sécurité différente entre Home et la Carte ou la fiche l'après-midi | **Ouvert** : la portée « Home seulement » est celle de la décision ; question posée à Félix |
| Mineurs : tests trop faibles, prochain créneau cherché dans les 5 cartes seulement, réveils inutiles, phrases trop fortes de ce rapport, spécification 04 non mise à jour | Corrigés |
| Mineur : la journée est recalculée à chaque passage entre Home et un autre onglet | Gardé : 3,7 ms mesurées sous Node par la relecture ; non mesuré sur téléphone |
