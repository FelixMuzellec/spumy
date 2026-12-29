# Phase 11 : contrôle séparé (session 3 sur 4)

## Contrôle du 29 déc. 2026, 4 h 51 à 7 h 40 environ

**Verdict : la phase 11 n'est pas prête à être soumise.**

Ce qui tient :
- Les points construits ont tous leur test, et ce test échoue sans la correction. Le contrôle a refait l'essai lui-même pour P11-R1/R2, P11-R3 et P11-R4 (mutation).
- Le moteur résiste aux 40 essais de mutation.
- Le verrou BATEAU tient : aucun fichier du mode BATEAU n'a changé.
- `bord-v3` est vert à la date fixée (601/601).

Ce qui ne tient pas :
- **CI rouge sur le dernier commit qu'elle a jugé** (`372897f`). La date du jour coupe `bord-v3` (CT-107). Les budgets de vitesse de Home échouent à la date fixée (CT-109).
- Les registres ne sont pas exécutés.
- La journée préparée par tranches peut montrer, pendant quelques instants, une sécurité calculée avec l'ancienne vigilance ou l'ancienne prévision (CT-111).
- L'export « sans coordonnées » laisse encore passer des positions écrites en texte libre (CT-113).
- Le cas « accordée une fois » de la position automatique reste à confirmer par Félix (CT-114).
- Deux essais de sabotage des pare-feux étaient périmés depuis l'ouverture de la phase 11 (CT-122) : la CI ne les avait jamais lancés, puisqu'elle s'arrête aux registres.

**Bilan : 0 bloquant, 8 majeurs, 8 mineurs.** Trois mineurs et la moitié d'un majeur (CT-122) sont corrigés ici, chacun avec son test.

Conditions du contrôle :
- La session n'a rien construit en phase 11. Code audité : `3d0e28e` ; corrections du contrôle : `b7166a8` à `1c35cc7`.
- Un relecteur séparé (red-team, sans navigateur) a relu le code de la phase. Il ne connaissait ni les réponses de la construction ni les verdicts de cette session. Le contrôle a ensuite rejoué ses preuves.
- Heure : tous les essais d'écran partent de l'heure fixée par `tests/heure-v3.mjs`. Seules exceptions, nommées : `perf-v3` et `captures-v3` (CT-110), et la date du jour (`E2E_DATE=aujourdhui`, voulue pour la couverture des dates).

### Commandes exécutées

| Commande | Code | Résultat |
| --- | --- | --- |
| `npm run -s environnement` | 0 | prêt ; réseau IGN ouvert |
| CI sur `372897f` (run 52435767379, dernier commit jugé ; `3d0e28e` ne change que la continuité, sans CI) | **rouge** | `statique` : seuls les registres des phases 10 et 11 ; la suite s'arrête aux pare-feux, si bien que Monte Carlo et la mutation n'y ont pas tourné. `parcours (aujourdhui)` : `bord-v3` arrêté à CT-107 (attente de 20 s dépassée). `parcours (fixe)` : `bord-v3`, `position-v3`, `recette-v3` et `acces-v3` verts, **`perf-v3` rouge** (CT-109), puis le job est annulé. `ecrans` vert |
| `node tests/monte-carlo-v3.mjs` | 0 | 5/5 |
| `node tests/fixture-v3.mjs` | 0 | 5/5 |
| `node tests/moteur-bord-v3.mjs` | 0 | 222/222 |
| `node tests/journal-v3.mjs` | 0 | 77/77, puis 78/78 avec le contrôle ajouté (CT-115) |
| `node tests/journee-v3.mjs` | 0 | 64/64 |
| `node tests/services-v3.mjs` | 0 | 118/118 |
| `node scripts/mutation-moteur.mjs` | 0 | score 100 % (40/40) ; aucune règle de sécurité ne survit (275 s) |
| `node tests/perf-v3.mjs` (ici, 5 h du matin) | 0 | 51/51. Home : 2 460 ms et 486 Ko, soit 40 ms et 14 Ko de marge (CT-109) |
| `node tests/bord-v3.mjs` (date fixée, avec les corrections du contrôle) | 0 | 601/601 (2 165 s) |
| `E2E_DATE=aujourdhui node tests/bord-v3.mjs` (29 déc. 2026, avec CT-107 corrigé) | 0 | 601/601 |
| Bloc CT-107 seul, à plusieurs instants (`SPUMY_HEURE`) | — | **rouge le 29 déc.** à 11 h 23 comme à 21 h 40 ; vert le 23 et le 28 déc. ; vert le 29 déc. après correction (CT-107 bis) |
| Essais de sabotage refaits par le contrôle | — | P11-R1/R2 : bloc rejoué avec la remontée retirée de `carte.jsx` : 0/4, puis 4/4 une fois rétablie. P11-R3 : portée remise à 3, puis NMEA retiré : 76/77 dans les deux cas. P11-R4 : M-R4-01 à M-R4-04 repérées (mutation). Export des noms (CT-115) : 77/78 sans la correction |
| P11-POS-a avec la permission accordée d'avance et la copie hors ligne active (script hors du dépôt) | — | position prise à l'ouverture (« Brest, automatique »), au premier lancement comme au rechargement |
| `node scripts/captures-v3.mjs --theme clair` et `--theme sombre` | 0 | 62 captures (8 écrans, 320, 390 et 1 280 px, plus les pages entières à 390 px, deux thèmes) ; gardées hors du dépôt (88 Mo de captures déjà dans le dépôt) ; à refaire et envoyer à Félix en session 4 |
| Verrou BATEAU : `git diff origin/main -- index.html src/bateau src/engine.js src/core` | — | vide |

### Défauts majeurs

| N° | Défaut | Cahier des charges | Preuve attendue de la correction |
| --- | --- | --- | --- |
| CT-109 | **Vitesse de Home rouge en CI, à la date fixée.** Run 52435767379 : LCP 4 260 ms, 592 Ko ; la photo d'en-tête `granit-crique-1200.avif` est téléchargée deux fois (préchargée dans la page, puis redemandée), soit 167 Ko de trop. Ici, elle ne l'est qu'une fois (2 460 ms, 486 Ko) : les marges sont de 40 ms et 14 Ko. Même symptôme déjà vu le 16 déc. 2026 (en-tête de cache). Cause non trouvée (INFÉRÉ : préchargement et `srcset` qui ne choisissent pas le même fichier dans le Chromium de la CI, ou relecture sans cache) | T-PERF-01, T-PERF-05, QA-03 | cause nommée ; `perf-v3` vert en CI sur le dernier commit ; marge de Home écrite |
| CT-110 | **`perf-v3` (et `scripts/captures-v3.mjs`) suivent l'horloge réelle** (`horloge: false`, `Date.now()`). Ce que montre Home, et donc le poids et la vitesse mesurés, dépend de l'heure du passage. La CI a mesuré à 4 h 31 ; une capture de 5 h ne montre pas la même journée qu'une capture de 13 h (`captures-phase-10/controle5-*`). L'exception est documentée depuis la phase 10, mais la règle de la phase dit « jamais » (`docs/phases/PHASE-11-PERIMETRE.md`) | règle de la phase (heure), PF-52 | heure fixée sans fausser la mesure du premier affichage (par exemple `Date` seule remplacée par un script d'initialisation, sans faux minuteurs), ou exception datée de Félix |
| CT-111 | **Journée précédente montrée pendant la préparation, sans comparer la météo, la vigilance ni l'heure** (`main.jsx`, `journee` : repli si même date, même `joursAvant`, même registre, même position). Une vigilance qui passe de verte à orange, ou une nouvelle prévision qui annonce un coup de vent, laisse l'ancienne sécurité et les anciennes notes à l'écran pendant que les 123 spots sont recalculés. Pendant ce temps, l'âge affiché est celui de la nouvelle prévision (`infoMeteo`), si bien que des chiffres anciens portent l'heure récente. Fenêtre temporaire (INFÉRÉ : une passe sur le catalogue) | PF-07, PF-02, T-SEC-01, T-SRV-02 | repli limité aux entrées qui ne touchent pas la sécurité (temps de route), ou « calcul en cours » ; test : vigilance ou vent fort reçu pendant la préparation, l'ancienne sécurité n'est jamais montrée |
| CT-112 | **Erreur du moteur pendant la préparation relancée dans un `setTimeout`** (`main.jsx`, `tranche`). Elle n'atteint plus la barrière d'erreur (`barriere.jsx`) : la journée précédente reste affichée sans limite (même jour, même position), avec son ancienne sécurité. Avant la phase 11, l'écran d'erreur s'affichait. Aucune entrée réelle qui fasse lever le moteur n'est connue (INFÉRÉ) | PF-07, T-SEC-03 | erreur rendue à la barrière, ou journée retirée ; test : moteur qui lève (entrée forgée), l'écran ne garde pas l'ancienne journée |
| CT-113 | **Export « sans coordonnées » : positions écrites en texte libre qui passent encore** (`journal.js`, `sansCouples`, liste `ENTRE`). Preuves rejouées, toutes sorties intactes : « 48.12345 nord -4.65432 ouest », « 48.12345 nord, 4.65432 ouest », « Lat 48.12345 Long. -4.65432 », « position GPS 48.123456 sur -4.654321 », « 48.12345 (spot) -4.65432 », « 48.12345 x -4.65432 », « 48.12345 * -4.65432 », « 48.1234 − 4.5678 » (signe moins U+2212), « 4812.345N 00439.259W ». « N48 07.407 W004 39.259 » garde sa longitude | T-EXP-01, AC-P9-02, PF-16 | ces dix formes retirées ; heures, poids, caps et séries gardés (contrôle des faux positifs de CT-93) |
| CT-114 | **Position automatique, cas « accordée une fois » : tranché par Félix (29 déc. 2026, 11 h 03 : « Redemander à chaque ouverture » ; journal), à construire.** Félix (26 déc. 2026, 12 h 00) : « si on n'a pas autorisé l'application à le faire à chaque fois, l'application doit nous poser la question ». Version gardée (#38, « La version top tier », 29 déc., lu comme la recommandation, INFÉRÉ) : après une autorisation donnée une seule fois à la première ouverture, l'ouverture suivante ne demande rien et n'a pas de position (`tests/position-v3.mjs`, l. 99 : « rien n'est redemandé d'office », puce « aucune »). Le mode n'est pas passé en « Automatique » (l. 85 : mode gardé `null` ou `auto`), alors que la décision du 27 déc. veut qu'« Automatique » relise le téléphone à chaque ouverture | décisions du 26 et du 27 déc. 2026, T-POS-01, AC-P14-01 | réponse de Félix (question en file, n° 1) ; test du cas tranché, deux thèmes, téléphone et ordinateur |
| CT-122 | **Deux essais de sabotage périmés** (`tests/pare-feux-sabotage.mjs`, 61/63 au registre). Premier essai, « rapport de la phase 11 sans solutions comparées » : la ligne de la phase 11, ajoutée à la continuité en session 1, était lue avant la ligne d'essai. **Corrigé** (`a1c0ccd`) : 62/63. Second essai, « seuil non atteint sans écart écrit » : il retire l'écart de K-04 et attend un échec, mais K-04 vaut maintenant 92,12 % (≥ 90 %, session 2). L'écart de K-04 (« phase 11 ») est donc sans objet, et l'essai ne prouve plus rien. Ni la CI ni la construction ne l'avaient vu : `statique` s'arrête aux registres. Aussi : K-04 se mesure sur `scripts/etude-moteur-bord` (`data/kpi/mesures.json`), le périmètre parle de `src/bord/v3` (92,15 %) | PF-42, PF-49, PF-52, QA-03 | écart de K-04 retiré ou justifié ; essai visant un indicateur réellement sous son seuil ; `pare-feux-sabotage` 63/63 |
| CT-123 | **Job `parcours (fixe)` coupé à 45 min en CI** (run 52464363833 : début 6 h 26 UTC, annulé à 7 h 11 min 49 s, pendant `perf-v3`). `bord-v3` dure maintenant environ 35 min en CI ; à la suite viennent `position-v3`, `recette-v3`, `acces-v3`, `perf-v3` puis `upgrade`. Même si CT-109 était corrigé, le job n'irait pas au bout | QA-03 | durée du job mesurée ; limite relevée ou suites réparties sur deux jobs, sans contrôle retiré ; `parcours (fixe)` vert |

### Défauts mineurs

| N° | Défaut | Preuve attendue |
| --- | --- | --- |
| CT-107 bis | **Corrigé** (`16614b2`). CT-107 dépendait de la date du passage : à 320 × 568, le 29 déc., tous les spots sont groupés au cadrage automatique (deux groupes de 21 et 19) et le test attendait une pastille seule. Il zoome maintenant sur un groupe | bloc vert le 23, le 28 et le 29 déc. (fait) ; CI `parcours (aujourdhui)` verte |
| CT-115 | **Corrigé** (`b7166a8`, application reconstruite `f95e39c`). L'export partagé laissait une coordonnée écrite dans le nom d'un spot personnel ou dans le nom du pêcheur (seules les sorties étaient filtrées). Le relecteur l'avait classé majeur. Le contrôle le classe mineur : il faut que la personne écrive elle-même une position dans un nom | `journal-v3` 78/78 avec la correction, 77/78 sans (fait) |
| CT-116 | **Corrigé** (`1c35cc7`). Le contrôle P11-POS-a disait « position prise à l'ouverture », mais il simulait une demande refusée à l'ouverture (d'où l'« observation » de la construction : « Refus du système »). Il prend maintenant la position accordée d'avance et exige la puce « automatique » | bloc 4/4 (fait) |
| CT-117 | Reste de P11-R3, non corrigé : deux nombres rangés dans deux objets imbriqués différents ; tableaux de tableaux (`[[48.12345], [-4.65432]]`) ; nombres sous des noms de mesure (`poidsA`, `poidsB`) ; « 48.123 kg, -4.654 » ; Plus Codes, geohash, UTM, Lambert | décision écrite (risque accepté par Félix) ou contrôle de ces formes |
| CT-118 | Météo : pendant la préparation de la journée (`journee` nul), aucun avertissement de vent fort, même à force 8 (`meteo.jsx`, `concernes`). Le « ! » de chaque spot le dit quand il est calculé | avertissement lu sur les spots de la vue, ou dit « en cours » ; test |
| CT-119 | Météo : le calcul du danger à l'heure affichée (`danger`) ne dépend pas de la vigilance. Une vigilance reçue après la prévision n'y entre qu'au calcul suivant de la journée (réglage du linter coupé pour cette ligne) | dépendance ajoutée ; test |
| CT-120 | Carte au départ, 390 × 844 : « Tous 38 » alors que 40 spots sont à 1 h de route ou moins (même essai à 320 px : 40). Deux spots proches restent hors du cadrage de départ (CT-28 : « au départ, ceux à 1 h de route ou moins ») | les 40 dans le cadre, ou le compteur l'explique ; test |
| CT-121 | Périmètre écrit en retard sur l'état. P11-POS décrit encore la question « Partir de ta position ? » (retirée) et « 91 contrôles » (68). P11-L3 est marqué « session 2 » alors qu'il est écrit. K-04 vaut 92,15 % dans le périmètre et 92,12 % dans la continuité | périmètre à jour à la soumission |

### Contrôle point par point (périmètre)

| Point | Preuve vue par le contrôle | Verdict |
| --- | --- | --- |
| P11-SEC | `moteur-bord-v3` 222/222, `services-v3` 118/118, mutation 40/40 sans survivante ; `bord-v3` 601/601 | tient ; CT-111 et CT-112 touchent l'affichage de la sécurité |
| P11-R4 | M-R4-01 à M-R4-04 repérées ; règle inchangée | tient |
| P11-POS | `position-v3` : CI verte (run 52435767379) ; 5 cas, deux thèmes, téléphone et ordinateur ; position jamais stockée (relu par le relecteur : seul le mode, et la position choisie à la main) | à confirmer (CT-114) |
| P11-POS-a | contrôle refait avec la position accordée d'avance (CT-116) | tient |
| P11-POS-b | ouverture directe sur `#carte` : la question de l'application n'existe plus ; demande du système à l'ouverture, ou aide « sans position » (AC-P14-02) | tient |
| P11-BAT-POS | rattaché à la phase 12 (Félix, 29 déc. 2026, 3 h 18) | hors phase, écrit |
| P11-PERF-POS | ici, 51/51 ; en CI, Home rouge | **ne tient pas** (CT-109, CT-110) |
| P11-E2E | `bord-v3` 601/601 (date fixée et date du jour) ; `recette-v3`, `acces-v3`, `position-v3` verts au registre ; `e2e` 847/847 | tient ; CI à remettre au vert (CT-109, CT-122) |
| P11-FIC, P11-HAL, P11-INV, P11-MEME, P11-RTE, P11-V2 | registre : 168 critères verts sur 195, 27 reportés par Félix ; `e2e` 847/847, `upgrade` 12/12 | tiennent ; à reconfirmer au registre de la session 4 |
| P11-MC | 5/5, graine fixe, jour fixé ; aucune dépendance à l'heure | tient |
| P11-FIX | 5/5 ; échoue si un rang est écrit (essai de la construction, non refait) | tient |
| P11-RT | mutation 100 % ; red-team faite (CT-111 à CT-113, CT-115, CT-117 à CT-119) ; K-04 à remesurer dans le registre | en cours |
| P11-R1, P11-R2 | sabotage refait : 0/4 sans la correction, 4/4 avec | tient |
| P11-R3 | sabotage refait : 76/77 ; reste CT-113 et CT-117 | tient pour son périmètre |
| P11-L2 | rapport relu ; verrou vérifié (diff vide) | tient |
| P11-L3 | `PHASE-11-ECARTS-BATEAU.md` écrit | tient |
| P11-L1 | session 4 | à faire |
| P11-Q1 à P11-Q3 | non posées ; CT-114 passe en tête de file | à poser, une à la fois |

### Écrans

Captures (hors du dépôt, session 3) de Home, Carte, Météo, Fiche, Journal, Profil, Grammage et Ajouter, à 320, 390 et 1 280 px, en clair et en foncé. Elles ont été comparées pixel à pixel aux captures du contrôle n° 5 de la phase 10 (validées), et à l'œil au prototype pour Home, Carte et Météo :
- Ajouter, Profil et Journal : identiques ou presque (0 à 0,6 %).
- Carte : 0,5 à 3,2 %, à cause des spots et des groupes du jour.
- Home : 10 à 19 %. La photo du haut est stable, celle de la coquille (P11-PERF-POS, voulu), et le « mieux noté » change avec l'heure (CT-110).
- Fiche et Météo : 2 à 13 %, à cause des données de l'heure.
- Structure identique au prototype : en-tête, Shore et Offshore, puce de position, jours, carte du jour, barre d'onglets.
- Aucun « V2 » à l'écran ; un seul slogan.

Le contrôle n'a trouvé aucun écart de structure. Les captures doivent être refaites à heure fixée pour Félix (CT-110).

### Non vérifié

Services réels, téléphones réels, Safari et Firefox (phase 12), lecteur d'écran, `contrat-ign` (réseau fermé ici, mesuré par la CI). Registre des phases 10 et 11 non exécuté ici : il doit l'être une seule fois, après les corrections de la session 4, la machine au repos.

### Ordre de correction proposé (session de 9 h 51)

1. CT-111 et CT-112 (sécurité affichée), chacun avec son test ; CT-122 (court, rend la CI lisible).
2. CT-109, CT-110 et CT-123 (vitesse en CI, heure fixée, durée du job).
3. CT-113 (export).
4. CT-114 selon la réponse de Félix.
5. Mineurs CT-117 à CT-121 s'il reste du temps, sinon reportés en clair au rapport.
6. Registres des phases 10 et 11 exécutés une fois, CI verte sur le dernier commit, captures à heure fixée envoyées à Félix, rapport en 14 parties, proposition en brouillon.

Estimation : ces corrections et la clôture ne tiennent pas dans une seule session. Il en faut une de plus (écrit à Félix le 29 déc. 2026).

### Suite des corrections (sessions 4 à 6, 29 déc. 2026)

Chaque correction a un test qui échoue sans elle (essai fait). Les écrans sont éprouvés en clair et en foncé, sans dépendre de l'heure du passage.

| Point | État | Preuve |
| --- | --- | --- |
| CT-109 | **Corrigé** (session 6, `d423cc8`, `fa8b833`). Cause : React créait un second élément d'image, puis réécrivait ses tailles, et le Chromium de la CI redemandait le fichier chaque fois. Correction : la photo de la coquille est gardée telle quelle (`garderPhotoCoquille`, `base.jsx`) ; ses tailles ne sont réécrites que si le fichier reçu ne couvre pas la largeur mesurée × la densité (PF-43) | `perf-v3` 56/56 en CI (run 52529338709, `7fb41c3`) : Home LCP 2 428 ms (marge 72 ms), 490 Ko (marge 10 Ko), photo demandée une fois. 52/56, puis 0/4 sur le contrôle des attributs, sans la correction |
| CT-110, CT-111, CT-112, CT-113, CT-118, CT-119, CT-121, CT-122, CT-123 | Corrigés en session 4 | continuité, session 4 |
| CT-114 | Construit en session 5 (décision de Félix, 29 déc. 2026, 11 h 03) | `position-v3` 72/72 |
| CT-117 | **Corrigé** (session 6, `4224f90`, relu `b881596`). Retirés de l'export partagé : positions rangées dans des objets ou tableaux imbriqués différents, sous des noms de mesure, entre les observations et un autre champ, après une unité (« 48.123 kg, -4.654 »), à trois décimales séparées par des mots quand l'un dépasse 10, et en code (Plus Code, geohash de la France, UTM, Lambert). Gardés : poids, heures, mots, téléphone, prix, identifiants, séries de mesures, nombres calculés par l'application | `journal-v3` 84/84 ; 81/83 sans la correction |
| CT-120 | **Corrigé** (session 6, `3157db6`, relu `ac4f930`). La Carte se recadre sur les spots arrivés après le premier cadrage, tant que la vue n'a pas été touchée | bloc 4/4, 2/4 sans la correction |

Relecture séparée (session 6, sous-agent qui n'a rien produit) : 0 bloquant, 2 majeurs, 2 mineurs, tous traités.
- Majeur, CT-120 : la carte se recadrait sur la seule position à chaque nouveau calcul de la journée. **Corrigé** : essai au retour en ligne, 8/8, 4/8 sans la correction.
- Majeur, CT-117 : l'entrée V2 BATEAU reprise (`origineV2`) sortait vide de l'export partagé. **Corrigé** : `journal-v3` 84/84, 83/84 sans la correction ; tailles en cm gardées.
- Mineur, CT-114 : un lieu choisi à la main pendant la demande du système passait en Automatique. **Corrigé** : `position-v3` 76/76, 72/76 sans la correction.
- Mineur, conséquence de CT-111 : Home retirait la liste environ 5 s à chaque nouveau calcul (toutes les 5 min). Rien de faux n'était montré. Question posée à Félix le 29 déc. 2026 vers 14 h 40. **Décidé** par Félix (15 h 10, « Ce que tu recommandes ») et **construit** (`journeeAffichable`) : quand seule l'heure a avancé de 5 min au plus, la journée reste, grisée, avec « Mise à jour… ». Tests : `journee-v3` 75/75 (74/75 sans la correction) ; Home et Carte en deux thèmes, 4/4 (0/4 sans la correction).

Seconde relecture (même relecteur, sur la suite) : 0 bloquant, 1 majeur, 3 mineurs, tous corrigés.
- Majeur : l'essai CT-120 ne passait plus par le chemin corrigé. Il avance maintenant aussi l'horloge de 6 min.
- Mineur : la pilule « Mise à jour… » couvrait la marque et le slogan. Elle est maintenant sur la photo de Home et dans la source au pied de la Carte et de la Météo ; un essai contrôle qu'elle ne couvre ni la marque, ni le slogan, ni les alertes, ni les boutons, 12/12.
- Mineur : la police de la pilule n'était pas valide. Corrigée.
- Mineur : une position pouvait être rangée dans l'entrée V2 sous un nom de météo. Elle est maintenant retirée ; `journal-v3` 85/85 (84/85 sans la correction).

### Annexe : passages lancés en fin de contrôle

| Commande | Code | Résultat |
| --- | --- | --- |
| `E2E_DATE=aujourdhui node tests/bord-v3.mjs` (29 déc. 2026, CT-107 corrigé) | 0 | 601/601 (2 280 s) |
| `node scripts/ecarts.mjs --phase 11 --executer` (6 h 26 à 7 h 12, machine au repos, une seule fois ; commit `3be487d`) | 0 | 14 suites à 0 : `bord-v3` (2 172 s), `position-v3`, `recette-v3`, `acces-v3`, `perf-v3`, `contrat-ign`, `calibration`, `specifications-v3`, `presentation-v3`, `services-v3`, moteur, journal, journée, fixture. 2 suites à 1 : `pare-feux` (seul le registre de la phase 10, non réexécuté, comme prévu) et `pare-feux-sabotage` (CT-122). **1 exigence acceptée sur 1 ; 168 critères verts sur 195, 27 reportés par Félix ; 0 écart d'écran ouvert** |
| `node tests/pare-feux-sabotage.mjs` après le premier correctif de CT-122 | 1 | 62/63 (reste K-04) |
| `node tests/e2e.mjs` (parcours V2, dont le mode BATEAU, section « 0 ter ») | 0 | 847/847 (275 s) |
| `node tests/upgrade.mjs` (mise à jour d'un téléphone, données gardées) | 0 | 12/12 |
| `node tests/monte-carlo-v3.mjs` (hors registre, rejoué à part) | 0 | 5/5 |
| CI sur `9a12577` (run 52464363833, lancée par ce contrôle) | **rouge** | `parcours (aujourdhui)` **vert** (CT-107 bis tenu en CI) ; `ecrans` vert ; `statique` : registres des phases 10 et 11 (celui de la phase 11 est périmé par la correction de `tests/pare-feux-sabotage.mjs`, faite après son exécution) ; `parcours (fixe)` : `e2e`, `bord-v3`, `position-v3`, `recette-v3`, `acces-v3` verts, **`perf-v3` rouge à nouveau** (Home : 4 196 ms, 592 Ko, photo téléchargée deux fois : CT-109 reproduit), puis job coupé à 45 min (CT-123) |

Le registre est à réexécuter une fois en session 4, après les corrections, avec celui de la phase 10.
