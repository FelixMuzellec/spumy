# Phase 10 : contrôles indépendants

Cinq contrôles : le cinquième (24 déc. 2026, après-midi) est en tête ; le quatrième (18 déc. 2026, après-midi), le troisième (18 déc., nuit), le deuxième (17 déc., soir), le premier (16 déc.) et les réponses des sessions de correction suivent, inchangés.

## Contrôle n° 5 (24 déc. 2026, 13 h 01 à 14 h)

**Verdict : la phase 10 n'est pas prête à être soumise.** Les corrections de la session de 8 h 01 tiennent (CT-75 à CT-90, voir le tableau), la CI est verte sur le dernier commit audité et le registre exécuté met au vert toutes les exigences et tous les critères du périmètre. Mais des scènes de tempête à 320 px, jamais éprouvées par les suites, montrent des dangers couverts sans être dits, et l'export « sans coordonnées » laisse encore passer des positions. Le contrôle trouve **0 bloquant, 7 majeurs, 8 mineurs** ; la CI est rouge sur le dernier commit de la session (`6f0a099`, CT-105). Étape suivante : correction (session de 18 h 01), après la décision de Félix du 24 déc. vers 10 h 40 (spot sans horaire de marée).

Session qui n'a rien corrigé avant ce contrôle ; code audité : `7979910`. Deux relecteurs séparés, sans les réponses de la session de 8 h 01 comme référence : code (moteur, présentation, journal, tests ; sans navigateur, 50 variantes d'export) ; écrans (8 écrans, 320, 390 et 1 280 px, clair et foncé, texte à 200 %, scènes de tempête et de coup de vent l'après-midi, heure fixée). La session a revu les deux bloquants annoncés par le relecteur des écrans (captures vues : classés majeurs, comme CT-78, car le danger reste dit ailleurs et revient à la fermeture) et rejoué l'export (`VÉRIFIÉ`). Services simulés : aucun service réel.

### Commandes exécutées

| Commande | Code | Résultat |
| --- | --- | --- |
| `npm run -s environnement` | 0 | prêt ; réseau IGN ouvert |
| CI sur `6f0a099` (après la correction et la décision des chevrons) | **rouge** | `parcours (fixe)` : `test:upgrade` 2/3 (CT-105) ; les 7 autres contrôles verts |
| CI sur `7979910` | verte | 8 contrôles sur 8 (`tests`, `parcours (fixe)`, `parcours (aujourdhui)`, `statique`, `ecrans`, `collecte`, `contrat`, `ign`) ; `tests` = `npm test` complet |
| `node scripts/ecarts.mjs --executer` (13 h 02 à 13 h 32, machine au repos) | 0 | **76 exigences acceptées sur 82 (6 reportées par Félix), 168 critères verts sur 195 (27 reportés par Félix), 0 écart d'écran** : tout le périmètre au vert. Toutes les suites à 0 sauf `contrat-ign` (code 1, sans message, 15 s) ; rejouée seule à 13 h 25 : 24/24 (passager, CT-104). `bord-v3` 1 138 s, `perf-v3`, `acces-v3`, `recette-v3`, `pare-feux-sabotage` à 0. Commit `e27b732` |
| `node scripts/captures-v3.mjs --theme clair` et `--theme sombre` | 0 | `captures-phase-10/controle5-clair-*`, `controle5-sombre-*` : 8 écrans dont Grammage et l'ajout, 320, 390, 1 280 px (CT-90 tenu) |
| Suites sans navigateur (relecteur code) | 0 | `journal-v3` 72/72, `presentation-v3` 105/105, `moteur-bord-v3` 211/211, `services-v3` 110/110, `journee-v3` 64/64 ; heure de Paris = `formatToParts` sur 200 006 instants |
| Scènes d'écran (relecteur écrans, scripts hors du dépôt) | — | axe (`color-contrast`, `target-size`) : 0 violation sur 8 écrans, 320 et 390 px, deux thèmes ; aucun défilement horizontal ; un slogan ; « V2 » absent ; aucun #9E4E1C |
| Recherche de l'heure réelle dans `tests/` | — | seul reste : T-PERF-07 (CT-96) ; `E2E_DATE=aujourdhui` et `perf-v3` voulus et documentés |

Preuves d'écran : `captures-phase-10/controle5-preuve-*` (clair et foncé).

### Défauts majeurs

| N° | Défaut | Cahier des charges | Preuve attendue de la correction |
| --- | --- | --- | --- |
| CT-91 | **Carte en tempête, 320 px : la liste d'un groupe couvre des « ! » d'autres spots sans les nommer ni les masquer.** Liste de y 162 à 432 sur presque toute la carte ; Feunteun Aod, Goyen, Leydé, Trénaouret couverts, pastilles restées visibles dessous. La règle de CT-78 et CT-85 (danger couvert écrit dedans) ne vise que la bulle et le panneau (`carte.jsx:375`). VÉRIFIÉ (captures vues) | sécurité jamais cachée (CT-53, CT-78, CT-85) | ligne « Danger avéré aussi sous cette liste : … » ; test en tempête à 320 px, deux thèmes, au moins un cas trouvé, 0 écart |
| CT-92 | **Carte en tempête, 320 px : la bulle descend sous la barre d'onglets.** 12 bulles sur 12 finissent entre y 547 et 605, barre à y 506 ; la ligne du danger couvert (Kermorvan, Landévennec) et le bouton « Fiche » sont sous la barre tant qu'on ne fait pas défiler. VÉRIFIÉ (capture vue) | C-25 ; sécurité jamais cachée ; AC-UX-03 | bas de la bulle au-dessus de la barre (ou bulle défilante, ligne du danger visible d'emblée) ; C-25 étendu à la tempête à 320 px, deux thèmes |
| CT-93 | **Export « sans coordonnées » : positions encore exportées.** Chaîne JSON dans une note (`{"lat":48.12345,"lon":-4.65432}`), paramètres d'URL (`lat=…&lon=…`), tableau à trois valeurs (altitude), objet neutre à trois nombres ou à nombres en texte, objet à deux décimales (retiré en texte, gardé en objet), séparateurs `|`, `&`, « puis », « vers », degrés-minutes sans `°` ou sans `'`. VÉRIFIÉ (rejoué par la session : 4 fuites sur 4 ; `journal.js:304`, `:316`, `:318`) | aucune coordonnée personnelle exportée (CT-45, CT-81) | `journal-v3` couvre chaque forme, échoue avant, passe après ; une seule règle pour le texte et les objets |
| CT-94 | **Preuve creuse : la bulle de la Carte (C-25, CT-66, CT-85).** `bord-v3.mjs:1513` : `if (!b) return null` sans compter les bulles ouvertes ; scène sans tempête, donc la vérification « danger caché sans être dit » ne voit jamais de « ! ». La moitié sécurité de CT-85 n'a aucune preuve positive (l'écran la tient à 390 px : `controle5-preuve-bulle-danger-ecrit-clair-390.png`). RELU | critère 2 ; critère 13 | nombre de bulles ouvertes affirmé ; scène en tempête où au moins un « ! » est couvert et nommé |
| CT-95 | **Météo, texte à 200 %, 320 px, en tempête : la carte quitte le premier écran.** En-tête et alerte jusqu'à y 437, barre à y 488 : 51 px de carte, aucune pastille ; l'alerte couvre zoom et vue d'ensemble. Variante de CT-86 que la correction (temps calme) ne couvre pas. VÉRIFIÉ (relecteur, deux thèmes) | V3-029 (carte au premier écran) ; critère 4 | au moins une pastille et les commandes visibles à 200 % en tempête (alerte repliable ou sur une ligne) ; test deux thèmes |
| CT-105 | **CI rouge sur `6f0a099` (dernier commit du contrôle) : `test:upgrade` interrompu, « page.reload: Timeout 30000ms exceeded » (job `parcours (fixe)`, 2/3, 13 h 36 UTC) ; `tests` le suit.** `bord-v3` 498/498, `recette-v3`, `acces-v3`, `perf-v3` verts avant lui dans le même job ; `parcours (aujourdhui)` vert. Rejoué ici trois fois, `E2E_DATE=fixe` : 12/12 chaque fois. Deuxième rechargement trop long du jour (déjà vu au registre de 8 h 01). Cause INCONNUE : le rechargement attend probablement la page entière pendant que le nouveau service worker s'installe (INFÉRÉ) ; le changement de `bd157a6` ne touche que le texte des rafales. VÉRIFIÉ (journal de la CI) | critère 13 ; T-UPG | cause trouvée, rechargement qui attend ce qu'il doit attendre, CI verte sur le dernier commit, sans relancer le job pour la faire passer |
| CT-96 | **Un test dépend encore de la date du passage.** Bloc T-PERF-07 (`bord-v3.mjs:937`) : contexte ouvert sans `figer`, réponses calées sur `MAINTENANT` (23 déc.) ; dès le 26 déc. 2026 vers 11 h UTC, l'horloge réelle sort des prévisions simulées et Home change de contenu. RELU | critère 13 (aucune preuve selon l'heure) | `figer(ctx, MAINTENANT)` et recherche outillée : aucun `newContext` sans `figer` dans les suites d'écran (hors `perf-v3`, documenté) |

### Défauts mineurs

| N° | Défaut | Preuve |
| --- | --- | --- |
| CT-97 | Carte, texte à 200 %, 320 px : badges « +N » sur les pastilles voisines ; une pastille coupée par la barre d'onglets | VÉRIFIÉ (relecteur). `controle5-preuve-carte-texte200-*-320.png` |
| CT-98 | Export : faux retraits, la note perd des heures ou des mesures (« 14.30 15.45 », « entre 10.25 et 12.75 », `{a:12.345,b:56.789}`) | VÉRIFIÉ (session : « 14.30 15.45 » → « (position retirée) ») |
| CT-99 | Bulle d'un spot dont la météo n'est pas arrivée (anse du Loc'h, tempête) : « — » seul, sans « Météo inconnue : sécurité à vérifier » (la fiche le dit). Rien au vert | VÉRIFIÉ (relecteur). `controle5-preuve-bulle-meteo-inconnue-*-320.png` |
| CT-100 | Même statut, deux mots : « Non vérifié » (cartes de Home), « À vérifier » (fiche) | VÉRIFIÉ (relecteur) |
| CT-101 | Noms : « Pointe du Bendy » posé entre deux « ! » ; Baie du Kernic sans nom sur la Météo à 1 280 px (nommée sur la Carte) | VÉRIFIÉ (relecteur). `controle5-*-carte-390.png`, `controle5-sombre-meteo-1280.png` |
| CT-102 | Compteur : « Tous 36 » sur la Carte des captures, 37 pastilles sur la Météo (Cap Coz) ; 37 aux passages à l'heure fixée. Ordre de chargement probable (INFÉRÉ) | test « compteur Carte = Météo » attendu |
| CT-103 | Grammage : cadres de saisie au style du navigateur (hors Design System § 7) ; Journal : vide d'environ 60 px sous « Démarrer » face au prototype ; captures pleine page de Home prises avant les photos différées | VÉRIFIÉ (relecteur) |
| CT-104 | Assertions sur des listes vides (CT-88 dans la scène hors ligne, T-SEC-01 par écran, AC-UX-03 sans compte des éléments mesurés) ; test CT-78 accepte un nom manquant dès que « autre » est écrit ; `contrat-ign` en échec une fois dans le registre, sans message (vert seul et en CI) | RELU (relecteur code) ; registre `e27b732` |

### Corrigé par ce contrôle (mineur, sans risque, avec son test)

| N° | Correction | Preuve |
| --- | --- | --- |
| CT-80 (reste) | Une rafale négative était dite « plus faible que le vent, écartée » ; elle compte désormais comme une heure sans rafale lue, comme pour le verdict de sécurité (`securite.js`, `valide`) | `presentation-v3` 106/106 ; 105/106 sans la correction. Commits `bd157a6`, `d4dc257` (fichiers publiés) |

Conséquence : le code a changé après le registre exécuté ; le registre écrit (`35d43e7`) attend une nouvelle exécution, à faire une seule fois par la session de 18 h 01 après ses corrections. Le registre du code audité reste dans `e27b732`.

### Correction faite à la demande de Félix pendant le contrôle (24 déc. 2026, 14 h 45 à 17 h)

Félix, 14 h 45 : « Fais au plus simple. Si un téléphone ne peut pas tout afficher. Réduis le nombre d'éléments, n'affiche pas le bandeau si le téléphone est trop petit » (journal). Fait dans cette session, après le contrôle, puis relu par un agent séparé qui ne l'a pas écrit.

| N° | Correction | Preuve |
| --- | --- | --- |
| CT-95 | Petit téléphone (640 px de haut au plus) ou texte agrandi, hors ordinateur : le bandeau de vent fort de la Météo se lit juste sous la carte ; chaque spot en danger garde son « ! ». Texte doublé à 320 px : la carte garde 278 px, 4 pastilles et ses commandes (51 px et 0 avant) | `bord-v3` CT-95 (320 × 568, texte normal et doublé, deux thèmes) ; 390 × 844 inchangé ; échec constaté sans la correction |
| CT-92 | Bulle : là où elle ne tient pas dans la partie vue (mesuré à l'écran, pas un seuil seul), elle s'arrête entre l'en-tête et la barre d'onglets, défile dans son cadre, dit ses dangers sous le nom et garde « Fiche » sur un pied opaque ; sur un petit téléphone, sans la distance ni le journal (dans la fiche). La relecture séparée a trouvé 375 × 667 et le paysage encore en défaut avec un seuil de hauteur seul : corrigé | `bord-v3` CT-92 (320 × 568, 375 × 667, paysage 844 × 390, deux thèmes ; au moins 4 bulles et un danger, couvert à 320 px) ; échec constaté sans la correction |
| CT-91 | Liste d'un groupe (Carte et Météo) : les « ! » d'autres spots qu'elle couvre sont masqués et nommés (« Danger avéré aussi sous cette liste : … »). Au passage, un défaut réel : sans spot choisi, chaque groupe était pris pour « le spot choisi » et jamais masqué | `bord-v3` CT-91 (320 × 568, deux thèmes) ; échec constaté sans la correction ; relecteur : Météo tenue aussi |
| CT-94 | Preuve positive : les tests CT-91 et CT-92 comptent leurs cas (au moins un danger couvert et nommé) | idem |

| CT-106 (trouvé par la relecture séparée, antérieur) | Panneau de la Météo là où la carte dépasse la partie vue (paysage, texte doublé) : il s'arrête au-dessus de la barre d'onglets ; quand il ne reste presque plus de place, la ligne de sécurité passe avant le nom | `bord-v3` CT-106 (paysage, 320 × 568 et paysage en texte doublé, deux thèmes) ; échec constaté sans la correction |
| Paysage en texte doublé (relecture séparée n° 2) | Bulle de bord à bord bornée par la barre d'onglets mesurée ; dangers et « Fiche » côte à côte sur le pied ; bulle remesurée quand la fenêtre change | `bord-v3` CT-92 (paysage en texte doublé, deux thèmes) |

Deux relectures séparées (agent qui n'a pas écrit ce code) : la première a trouvé 375 × 667 et le paysage en défaut et CT-106 ; la seconde, le paysage en texte doublé ; tout corrigé et rejoué. Limite connue (INFÉRÉ acceptable) : en paysage avec le texte doublé, la bulle n'a que 124 px de haut ; le nom du spot y passe sous les dangers (il reste dans le nom lu de la bulle). **CT-107 (mineur)** : à 320 px, le nom du spot choisi est coupé par la bulle. **CT-108 (mineur)** : en paysage avec le texte doublé, le bouton « Couches » chevauche le champ de recherche. Restent aussi CT-93, CT-96, CT-105 et les mineurs CT-97 à CT-104.

### Corrections du 24 déc., 8 h 01, rejouées

| N° | État | Comment |
| --- | --- | --- |
| CT-75 | tenu | CI verte sur `a02e4f6` et `7979910` (deux jobs `parcours`) ; `bord-v3` vert dans le registre |
| CT-76, CT-77 | tenus | `acces-v3` et `bord-v3` (OFF-03) verts ; logique de l'avance d'horloge relue |
| CT-78 | tenu | Météo 390 px, coup de vent 13 h–23 h, curseur 15 h : 14 panneaux couvrent un « ! », 14 le nomment, deux thèmes ; reste CT-104 (test) |
| CT-79 | tenu | pied de la Carte : source et âge de la météo |
| CT-80 | tenu | trous, `null`, `NaN`, chaînes, tableau vide ; reste corrigé ci-dessus |
| CT-81, CT-82 | en partie | CT-93, CT-98 ; « poids … kg » tenu |
| CT-83, CT-84 | tenus | reste CT-96 (T-PERF-07) ; `main.jsx:390` (heure de mise à jour affichée) lit encore l'horloge, sans effet sur un verdict |
| CT-85 | en partie | écran tenu à 390 px ; preuve creuse (CT-94) ; 320 px en tempête : CT-92 |
| CT-86 | en partie | CT-95, CT-97 |
| CT-87 à CT-90 | tenus | CT-90 : captures Grammage et ajout faites |
| Couleurs, slogan, « V2 », logo, mode BATEAU | tenus | `src/bateau` hors du diff ; bascule Shore / Offshore 48 px |

### Les 13 critères

| N° | Critère | Verdict | Raison |
| --- | --- | --- | --- |
| 1 | Exigences | OUI (code audité) | 76 sur 82, les 6 autres reportées par Félix ; à réexécuter après correction |
| 2 | Tests d'acceptation | NON | preuve creuse CT-94 ; CT-104 |
| 3 | Écrans | NON | 0 écart au registre ; CT-91, CT-92, CT-95, CT-97, CT-99 à CT-103. Aucun écart de structure avec le prototype pour Home, Carte, Météo, Profil |
| 4 | Accessibilité | NON | axe : 0 violation ; CT-95, CT-97 (texte à 200 %) |
| 5 | Performance | OUI | `perf-v3` vert dans le registre et en CI ; marges faibles (Home 2 468 ms pour 2 500 à 8 h 01) |
| 6 | Sécurité | NON | CT-91, CT-92 (dangers couverts), CT-93 (positions exportées) ; aucune règle assouplie, aucune donnée inconnue au vert |
| 7 | Indicateurs | OUI | suite verte |
| 8 | Relecture indépendante | NON | faite ; 7 majeurs ouverts |
| 9 | Rapport | NON | `PHASE-10.md` à refaire à la soumission |
| 10 | Remarques de Félix | NON | décision du 24 déc. vers 10 h 40 (spot sans horaire de marée) pas encore construite ; les autres appliquées |
| 11 | Icône | OUI | `marque` vert |
| 12 | Couverture des spots | OUI | `couverture-v3`, `spots-v3` verts |
| 13 | Règle de qualité | NON | CI verte sur `7979910`, rouge sur `6f0a099` (CT-105) ; sabotage 63/63 ; CT-94, CT-96 |

### Non vérifié

Services réels, marées face au SHOM, vrai fond de carte, téléphones réels, lecteur d'écran, Safari et Firefox, plein soleil, mode bateau au-delà des suites, Météo en coup de vent à 320 px (panneau), chaque spot groupé (échantillon).

### Ordre de correction proposé (session de 18 h 01)

1. Décision de Félix du 24 déc. vers 10 h 40 (règles communes sur la journée entière, anse du Loc'h), avec test. 2. CT-91, CT-92, CT-93 (sécurité), chacun avec un test en tempête à 320 px, deux thèmes. 3. CT-105 (CI), CT-94, CT-96 (preuves). 4. CT-95. 5. Mineurs s'il reste du temps, sinon reportés en clair au rapport. 6. Registre exécuté une fois, CI verte sur le dernier commit, relecture par un agent séparé, puis soumission si les 13 critères sont prouvés ; sinon, rapport à Félix de ce qui reste. Estimation (INFÉRÉE) : le tout ne tient probablement pas en une session ; la session de 18 h 01 dira à Félix ce qui reste et le nombre de sessions nécessaires, sans en planifier.

## Contrôle n° 4 (18 déc. 2026, 14 h 01 à 15 h 45)

**Verdict : la phase 10 n'est pas prête à être soumise.** Les corrections de la session n° 6 tiennent pour l'essentiel (CT-54 à CT-59, CT-63 à CT-65, CT-67 à CT-71 tenus) ; mais **la CI est rouge depuis `9ed2c5f`** (trois commits) et deux preuves du registre dépendent de l'heure du passage : le registre exécuté retombe à 31 exigences sur 82. Le contrôle trouve **0 bloquant, 7 majeurs, 9 mineurs et 1 point à décider par Félix**. Étape suivante : correction.

Session de fin n° 7, qui n'a rien corrigé ; code audité : `1d71595`. Aucune source ni aucun test n'a été modifié ; seuls ce rapport, le registre exécuté (`PHASE-10-ECARTS.md`, `PHASE-10-RESULTATS.json`) et les captures `controle4-*` sont écrits. Deux relecteurs séparés (moteur, services et journal, sans navigateur ; écrans en clair et en foncé, 320, 390 et 1 280 px, texte normal et à 200 %) ont jugé sans lire les réponses de la session n° 6 ; la session a relu au code ou rejoué chaque défaut majeur (`RELU` : lu au code par la session ; `VÉRIFIÉ` : rejoué ou vu). Services simulés : aucun service réel.

### Commandes exécutées

| Commande | Code | Résultat |
| --- | --- | --- |
| `npm run -s verifier` (13 h 05 à 13 h 27 UTC, machine au repos) | 1 | 7 lignes sur 8 ; `npm test` arrêté à `bord-v3` 474/475 : « OFF-03 : au-delà d'une heure, la météo est relue toute seule » (CT-77) ; les suites placées après `bord-v3` dans `npm test` ne tournent pas dans ce passage |
| `node scripts/ecarts.mjs --executer` (13 h 27 à 13 h 49 UTC) | 0 | `bord-v3` en échec (OFF-03, même cas) ; `acces-v3` en échec (AC-UX-03 à 320 px clair et foncé, 390 px, 1 280 px : CT-76) ; `contrat-ign` en échec (réseau de la session fermé à l'IGN, refus 403) ; toutes les autres vertes, dont `perf-v3` et `pare-feux-sabotage` ; **31 exigences acceptées sur 82, 88 critères verts sur 195, 0 écart d'écran ouvert** (chute mécanique : une suite en échec retire toutes ses exigences) |
| Suites isolées (relecteur moteur) | 0 | `moteur-bord-v3` 211/211, `services-v3` 110/110, `journal-v3` 70/70, `journee-v3` 64/64, `presentation-v3` 104/104 ; anciens fichiers de `874f0bf` remis dans une copie : les tests de CT-58, CT-60, CT-61, CT-62, CT-64, CT-65 échouent sans leur correction ; CT-63 : la suite ne se charge pas sans la fonction, son branchement dans `main.jsx` n'a pas de test |
| `node scripts/captures-v3.mjs --theme clair` et `--theme sombre` | 0 | `captures-phase-10/controle4-clair-*` et `controle4-sombre-*` (320, 390, 1 280 px) ; Grammage absent du script (CT-90) |
| Reproductions de la session (scripts hors du dépôt) | — | CT-75 : scène de `bord-v3.mjs:1012` rejouée à 7 h, 10 h, 12 h et 14 h UTC, 390 et 320 px : spot atteint chaque fois (non reproduit) ; CT-77 : relecture d'OFF-03 rejouée en partant à 8 h 30, 11 h 30 et 13 h 55 UTC ; CT-76 : liens mesurés lus dans la page |
| CI sur `1d71595` | **rouge** | 5 contrôles sur 8 verts ; `parcours (fixe)` et `parcours (aujourdhui)` plantent dans `bord-v3` (CT-75), `tests` les suit ; même plantage sur `b2adbc2` et `9ed2c5f` (ligne 1011) |

Preuves d'écran : `captures-phase-10/controle4-preuve-*`.

### Défauts majeurs

| N° | Défaut | Cahier des charges | Preuve |
| --- | --- | --- | --- |
| CT-75 | **CI rouge depuis `9ed2c5f`, sans que la suite le dise ici.** Dans les deux jobs `parcours`, `tests/bord-v3.mjs` plante (« Cannot read properties of null (reading 'click') », ligne 1012, scène « tempête de 13 h à 22 h ») : `atteindre` rend -1 (le spot de tête n'est ni sur la carte ni dans un groupe après un toucher) et le test clique sans le vérifier. Conséquence : en CI, `recette-v3`, `acces-v3` et `perf-v3` ne tournent plus depuis trois commits ; le budget de la fiche (CT-74) n'est pas reprouvé en CI. Non reproduit ici (quatre heures de départ, deux largeurs) ; cause INCONNUE : spot vraiment hors d'atteinte sur une machine lente, ou test | critère 13 ; critère 5 ; MAP-01 | VÉRIFIÉ (journaux de la CI des trois commits) |
| CT-76 | **AC-UX-03 échoue : la mesure lit des liens cachés.** Les boutons « Fiche » de la liste repliée de Home (`details.card` fermé, `LigneSpot`) sont mesurés comme s'ils étaient à l'écran (« pas touchable en son centre »). L'utilisateur ne les voit pas tant que la liste est fermée ; ce n'est pas un défaut de l'écran (INFÉRÉ) mais une preuve qui dépend du contenu du moment (la session n° 6 l'avait verte) et retire `acces-v3` du registre | AC-UX-03 ; critère 2 | VÉRIFIÉ (session : liens dans `DETAILS.card` fermé, `elementFromPoint` vide) |
| CT-77 | **OFF-03 instable, peut-être un défaut de l'application.** Avec l'horloge simulée, la météo est redemandée (compteur 4 → 7) mais Home affiche encore « il y a 1 h » après 70 min, et jusqu'à 90 min en partant à 11 h 30 UTC ; en partant à 13 h 55 UTC, le test passe. Échec dans les deux passages du contrôle (13 h 15 et 13 h 35 UTC). Cause probable (INFÉRÉ) : réponses arrivées après l'avance de l'horloge, donc coupées par le délai de 8 s ; une relecture vraiment perdue n'est pas exclue : à trancher par la correction | OFF-03 ; CT-07 ; critère 2 | VÉRIFIÉ (session, trois heures de départ) |
| CT-78 | **Météo à 390 px : le panneau d'un spot couvre des groupes marqués « ! ».** Coup de vent l'après-midi, heure 15:00, toucher Kerlouan : le panneau cache « 73 +6 ! » (Île de Térénez) et « 64 ! » (Baie du Kernic). Rien de couvert à 320 ni à 1 280 px. Le danger reste dit ailleurs (fermer le panneau, liste), mais il disparaît de la vue d'ensemble tant que le panneau est ouvert | sécurité jamais cachée (CT-53, CT-54) ; C-28 | VÉRIFIÉ (relecteur ; capture vue par la session). `controle4-preuve-bulle-couvre-danger-meteo-clair-390.png`, `-sombre-` |
| CT-79 | **Carte : notes sans source ni heure.** La bulle donne « 68/100 — Bon » et un meilleur moment ; l'écran Carte ne dit nulle part d'où vient la météo ni son âge (pied : « Fond : Plan IGN © IGN – Géoplateforme » seulement) ; Home et Météo le disent. `carte.jsx:410` n'écrit `meteo.attribution` que sur la Météo. Défaut ancien, manqué par les contrôles 1 à 3 | CLAUDE.md : « chaque chiffre a sa source et son heure » ; T-MAP-03 (la source peut aller au pied, pas dans la bulle) | VÉRIFIÉ (relecteur, toutes largeurs ; capture vue) ; RELU `src/app/v3/carte.jsx:410`. `controle4-preuve-bulle-carte-sans-source-sombre-320.png` |
| CT-80 | **CT-60, variante : une forte rafale connue disparaît du texte quand une heure de rafale manque.** Rafales `[3, null, 25, 25]` m/s pour un vent de 9 m/s : « 17 nœuds de NO, rafale lue plus faible que le vent, écartée » ; la force 10 lue n'est pas dite, ni l'heure manquante. Texte seulement (Comparaison) : le verdict de sécurité lit bien le maximum | 01 P6 ; CT-18 ; information fausse | VÉRIFIÉ (relecteur, trois variantes) ; RELU `src/app/v3/meteo-donnees.js:141` (`valides.length && r.every(fini)`) |
| CT-81 | **CT-62 en partie : des positions écrites en clair dans une note sortent de l'export « sans coordonnées ».** « 48.12345 et -4.65432 », « lat 48.12345 lon -4.65432 », « 48.12345, -4.65432 m du phare » (le « m » est pris pour une unité), « 48,12345 -4,65432 h » ; un objet `{p, q}` sous des clés neutres ; un couple à deux décimales (environ 1 km) | aucune coordonnée personnelle exportée ; CT-45 | VÉRIFIÉ (relecteur) ; RELU `src/app/v3/journal.js:314` |

### Défauts mineurs

| N° | Défaut | Preuve |
| --- | --- | --- |
| CT-82 | CT-61 en partie : l'export « sans coordonnées » prend « s » et « e » minuscules pour des hémisphères (drapeau `i`) : « Poids 1.250, 2.500 et 3.000 kg » devient « Poid(position retirée)t 3.000 kg ». Le journal n'est pas touché | VÉRIFIÉ (relecteur) ; RELU `src/app/v3/journal.js:314` |
| CT-83 | Preuves à l'heure réelle : MAP-03 (`bord-v3.mjs:432`, Carte sans heure fixée, reste de CT-73) et le test de CT-59 (`bord-v3.mjs:1418`, créneaux de marée du jour réel) peuvent changer d'un jour ou d'une heure à l'autre | INFÉRÉ (lu) |
| CT-84 | `DangerVenir` (Home) lit `Date.now()` au lieu du `maintenant` de l'application ; écart de 5 min au plus, sans effet sur le verdict | INFÉRÉ. `src/app/v3/home.jsx:99` |
| CT-85 | CT-66 en partie : à 390 px, la bulle de la Carte couvre encore des noms et une pastille voisins (légende et boutons bien masqués) | VÉRIFIÉ (relecteur). `controle4-preuve-bulle-noms-clair-390.png` |
| CT-86 | Texte à 200 % à 320 px, Carte et Météo : zoom, vue d'ensemble, attribution et ligne de source passent sous la barre d'onglets au premier écran ; tout revient en faisant défiler | VÉRIFIÉ (relecteur). `controle4-preuve-commandes-carte-sous-onglets-texte200-clair-320.png`, `-sombre-` |
| CT-87 | Météo en tempête, en ligne, 320 px : un groupe « +8 ! » reste sous l'alerte « Vent fort » de 0,5 à 1,2 s, puis la carte se recadre | VÉRIFIÉ (relecteur). `controle4-preuve-tempete-groupe-sous-alerte-clair-320.png`, `-sombre-` |
| CT-88 | Hors ligne en tempête, liste d'un groupe : la tête « Pointe du Cap Coz » s'affiche « ≥ 20 au moins Faible · 20 min » sans dire à l'écran que sa météo n'a pas été lue (seul le nom lu à voix haute le dit) ; rien au vert | VÉRIFIÉ (relecteur) |
| CT-89 | Texte à 200 % à 1 280 px : la rangée de filtres reste large de 464 px et coupe « Mes spots » alors qu'il reste de la place ; elle défile | VÉRIFIÉ (relecteur) |
| CT-90 | `scripts/captures-v3.mjs` ne fait pas l'écran Grammage : la série de captures exigée (chaque écran, clair et foncé) est incomplète ; Grammage contrôlé en navigateur seulement | VÉRIFIÉ (session : aucune capture Grammage dans `captures-phase-10/`) |

### À décider par Félix (une question à la fois, après celles déjà en file)

- **Carte l'après-midi avant un coup de vent.** Félix a décidé de garder la journée entière sur la Carte (17 déc. 2026, 17 h 05), en acceptant « à vérifier » sur la Carte contre « Non recommandé » à Home. Le contrôle voit une conséquence plus large : à 15 h, coup de vent de force 9 annoncé de 16 h à minuit, la bulle propose « Meilleur moment 06:39–10:09 » (passé), sans « ! », et la légende dit « Sans « ! » : aucun danger connu » ; la Météo dit « Sécurité à 15:00 : non recommandé ». Preuve : `controle4-preuve-carte-bulle-sans-danger-apresmidi-reelles-clair-390.png`, `-sombre-`. Recommandation (INFÉRÉ) : garder la journée entière, mais marquer « ! » sur la Carte dès qu'un créneau en cours ou à venir du jour est « Non recommandé ». Question en file après celle du 18 déc. vers 1 h (spot sans horaire de marée) et celle des chevrons (CT-68).

### Corrections de la session n° 6 rejouées

| N° | État | Comment |
| --- | --- | --- |
| CT-54, CT-55 | tenus | hors ligne en tempête, 320 px, clair et foncé, Carte et Météo : chaque groupe en danger porte « ! » ; Carte « Tous 37 » = 5 + 32 ; reste CT-87 (passager, en ligne) |
| CT-56 | tenu | 1 280 px à 200 % : aucun défilement horizontal, 6 onglets, attribution entière ; reste CT-89 |
| CT-57 | tenu | contraste 7,5 sur #172B3A, 9,1 sur #0D1A25 (calcul) |
| CT-58 | tenu | test et cinq variantes (cache ancien, trou qui se déplace, panne de 12 h 05, réponse vide, valeurs absurdes) |
| CT-59 | tenu | Home, coup de vent l'après-midi, 320 et 390 px, deux thèmes, à 4 h et 10 h ; test à la date réelle (CT-83) |
| CT-60 | en partie | CT-80 |
| CT-61, CT-62 | en partie | CT-82, CT-81 |
| CT-63 | tenu | fonction testée ; branchement de `main.jsx` lu, sans test |
| CT-64, CT-65 | tenus | 20 000 entrées V2 tirées au hasard : aucune exception, chaque entrée reprise ou comptée |
| CT-66 | en partie | CT-85 ; panneau Météo : CT-78 |
| CT-67 à CT-71 | tenus | reste CT-88 pour la liste d'un groupe |
| CT-72 | sans objet | lecture d'AC-P4-03 acceptée |
| CT-73 | en partie | nom du mieux noté vu à 320 et 390 px (4 essais par thème) ; mesure encore à l'heure réelle (CT-83) |
| CT-74 | non reprouvé | `perf-v3` vert ici ; ne tourne plus en CI (CT-75) |
| Couleurs, slogan, « V2 », logo | tenus | aucun #9E4E1C ; un seul slogan ; logo sans filtre |

### Les 13 critères

| N° | Critère | Verdict | Raison |
| --- | --- | --- | --- |
| 1 | Exigences | NON | registre : 31 sur 82 (deux suites en échec, CT-76, CT-77) ; 76 sur 82 au contrôle n° 3 |
| 2 | Tests d'acceptation | NON | AC-UX-03 et OFF-03 en échec (CT-76, CT-77) ; preuves à l'heure réelle (CT-83) |
| 3 | Écrans | NON | 0 écart ouvert au registre, mais CT-78, CT-79, CT-85 à CT-89 ; captures Grammage absentes (CT-90) |
| 4 | Accessibilité | NON | axe sans violation (7 écrans, 320 et 1 280 px, deux thèmes) ; CT-86, CT-89 |
| 5 | Performance | NON PROUVÉ | `perf-v3` vert ici ; ne tourne plus en CI (CT-75), budget de la fiche non reprouvé |
| 6 | Sécurité | NON | CT-78 (danger couvert), CT-81 (positions exportées) ; aucune règle assouplie, aucune donnée inconnue au vert |
| 7 | Indicateurs | OUI | suite des indicateurs, code 0 |
| 8 | Relecture indépendante | NON | faite ; 7 majeurs ouverts |
| 9 | Rapport | NON | `PHASE-10.md` à refaire à la soumission |
| 10 | Remarques de Félix | OUI | décisions du 16 et du 17 déc. appliquées ; question du 18 déc. vers 1 h sans réponse ; un point nouveau à lui soumettre |
| 11 | Icône | OUI | `marque` 50/50 |
| 12 | Couverture des spots | OUI | `couverture-v3` 6/6 ; `spots-v3` 1500/1500 |
| 13 | Règle de qualité | NON | CI rouge sur trois commits (CT-75) ; sabotage 63/63 |

### Non vérifié

Services réels, justesse des marées face au SHOM, vrai fond de carte, téléphones réels, lecteur d'écran, Safari et Firefox, mode plein soleil, mode bateau au-delà des suites, chaque spot groupé (échantillon), cause de CT-75 en CI.

### Ordre de correction proposé

1. CT-75 (CI verte, `atteindre` vérifié, cause trouvée), CT-77, CT-76 : sans eux, rien n'est prouvé. 2. CT-78, CT-81, CT-79. 3. CT-80. 4. Mineurs, dont CT-90 (captures Grammage). 5. Suite complète, registre exécuté, CI verte sur le dernier commit, puis vérification séparée. Chaque correction avec un test qui échoue sans elle, en clair et en foncé. Estimation (INFÉRÉE) : 1 session de correction, 1 de vérification séparée, puis la soumission.

### Réponses (session de correction, 24 déc. 2026, 8 h 01)

Commits `b50760b` (CT-81, CT-82), `1fc2176` (CT-80), `ab56a48` (heure fixée), `16010df` (le reste, avec les fichiers publiés de `bord-v3/`), `3a0c596` (fichiers publiés de la V2, calcul de marée partagé), `33ba7aa` (preuves à toute heure, CT-55 la nuit). Session qui corrige, sans contrôler son propre travail : la vérification séparée revient à la session de 13 h 01. Chaque correction a un test qui échoue sans elle (échec constaté avant la correction ou en retirant la correction), en clair et en foncé quand l'écran est en jeu. Services simulés.

**Heure du passage fixée (CT-75, CT-77, CT-83).** Les suites d'écran partent d'un instant fixé (`tests/heure-v3.mjs`) : réponses simulées et horloge du navigateur ensemble. Par défaut le 23 déc. 2026 à 11 h 23 à Paris (heure du passage rouge de la CI) ; le job « aujourd'hui » de la CI : la date du jour à 21 h 40 (le soir) ; `SPUMY_HEURE=…` pour un autre instant (essais faits la nuit, le matin et le soir). `bord-v3`, `acces-v3`, `recette-v3` en dépendent ; `perf-v3` garde l'horloge réelle (l'horloge simulée de Playwright efface la mesure du premier affichage, FCP ; mesuré), avec des réponses simulées à la même heure. Les suites du moteur, des services et de la journée avaient déjà leurs dates fixées. Seul reste lié à la date, par principe : l'échéance des failles acceptées (délai de 7 jours).

| N° | Cause et correction | Preuve |
| --- | --- | --- |
| CT-75 | **Cause trouvée** (reproduite à 11 h 23 et à 4 h, Paris) : Météo à 320 × 568 avec l'alerte de vent fort, toucher un groupe de 36 spots ouvre sa liste ; la tête du groupe change à l'arrivée de la météo, le groupe glisse sous l'en-tête, n'est plus dessiné, et sa liste se fermait : spots inaccessibles. La liste se prend désormais parmi tous les groupes du filtre. Second plantage de la CI (ligne 549, « undefined ») : à la vue d'ensemble, tous les spots peuvent être groupés ; le test cliquait une pastille seule inexistante, et un test de la fiche était sauté sans le dire. Les deux tests passent par les groupes et vérifient ce qu'ils touchent | `bord-v3` (CT-75, C-22), échoue sans la correction à l'heure fixée |
| CT-77 | Cause : le test avançait l'horloge simulée (`runFor`) pendant qu'une demande de météo était en vol, ou juste après l'avoir lancée par un minuteur de la même avance ; son délai de 8 s expirait d'un coup (vu aussi en CI sur `77616ac`). L'horloge avance par `fastForward` et seulement une fois les demandes finies ; la première relecture après une heure échoue exprès et la suivante doit aboutir (une relecture perdue par l'application ferait échouer le test). L'application n'est pas en cause | `bord-v3` (OFF-03), stable à 4 × de ralentissement |
| CT-76 | Mesure au doigt : un bouton d'un `details` fermé n'est pas mesuré ; chaque écran est mesuré une seconde fois, tous ses `details` ouverts. Témoin : un bouton de 12 px caché dans un `details` fermé n'est compté que déplié. La mesure dépliée a trouvé un vrai défaut : bascule Shore / Offshore de la bande de Home à 44 px de large, passée à 48 px | `acces-v3` (AC-UX-03, témoin CT-76) |
| CT-78 | Un « ! » que le panneau de la Météo couvre est écrit dans le panneau, avec son nom (« Danger avéré aussi sous ce panneau : … ») ; place du panneau prise sans son glissement d'entrée | `bord-v3` (CT-78, 390 px, deux thèmes, 9 cas) |
| CT-81, CT-82 | Export « sans coordonnées » : positions écrites avec « et », « lat … lon », suivies de « m » ou de « h », à deux décimales, ou sous des clés neutres `{ p, q }` : retirées ; une suite de poids suivie d'une unité reste entière ; lettres d'hémisphère en capitale seulement, hors d'un mot | `journal-v3` |
| CT-79 | Carte : le pied donne la source et l'âge de la météo des notes (« Notes : météo Open-Meteo (AROME), il y a 5 min · Fond : Plan IGN… ») ; légende et zones relevées d'autant | `bord-v3` (CT-79, trois largeurs, deux thèmes) |
| CT-80 | Forte rafale et heure manquante : « rafales au moins 49 (une heure sans rafale lue, …) » ; sans rafale valide : « rafales inconnues » | `presentation-v3` |
| CT-83 | Heure fixée (ci-dessus) : MAP-03 et le test de CT-59 ne dépendent plus du jour ni de l'heure | `bord-v3` |
| CT-84 | `DangerVenir` lit l'heure de l'application (celle du calcul), plus l'horloge. Vérifié au code : un essai à l'écran ne distingue rien, l'application se recalcule d'elle-même à la fin de chaque créneau (premier essai fait ainsi, retiré : il échouait la nuit pour cette raison) | `bord-v3` (CT-84, lecture de `home.jsx` et `main.jsx`) |
| CT-85 | Bulle de la Carte : pastilles et noms voisins qu'elle couvre masqués le temps qu'elle est ouverte ; un danger ainsi masqué est écrit dans la bulle | `bord-v3` (CT-66, CT-85) |
| CT-86 | **En partie.** Texte doublé à 320 × 568 : les boutons (position, zoom, vue d'ensemble) se posent au bas de la partie vue, au-dessus de la barre d'onglets. La légende et le pied restent au bas de la carte, atteints en faisant défiler : montés eux aussi, ils ne laissaient qu'une pastille au premier écran (mesuré : Carte 2 sur 7, Météo 1 sur 4) | `acces-v3` (CT-86, deux thèmes) |
| CT-87 | En-tête qui change de hauteur (alerte qui arrive) : relu avant l'affichage ; aucune pastille sous l'alerte pendant le recadrage | `bord-v3` (CT-87, relevé toutes les 40 ms, deux thèmes) |
| CT-88 | Liste d'un groupe : une note en borne (« ≥ 20 ») dit sa raison à l'écran | `bord-v3` (CT-88 : test dédié, météo reçue vide au sud, à toute heure, deux thèmes ; et dans la scène hors ligne en tempête) |
| CT-55 (revu, trouvé la nuit) | Hors ligne à 320 × 568, la ligne « Carte indisponible hors ligne » de l'en-tête ne laissait plus de place : 5 spots sur 37 manquaient à 3 h 10 (et une fois le soir). Le bandeau du haut et le pied le disent déjà : retirée sur petit écran | `bord-v3` (CT-55, reproduit seul la nuit et le matin, vert après) |
| UX-09 (CI) | « Brest » mesure 34,4 px avec les polices de la CI, sous le seuil de 35 px du test : le lieu est jugé d'après son nom entier | `bord-v3` (UX-09) |
| CT-89 | Ordinateur, texte doublé : les filtres de la Carte passent à la ligne | `acces-v3` (CT-89, deux thèmes) |
| CT-90 | `scripts/captures-v3.mjs` fait Grammage et l'ajout d'un spot ; un test vérifie que la série couvre chaque écran | `acces-v3` (CT-90) |
| T-PERF-07 (trouvé ici, à l'heure fixée) | Photo en largeur dans le haut de Home : affichée par sa hauteur, plus large que l'écran ; la taille annoncée en tient compte, et l'AVIF de 1 200 px ne sert plus quand l'écran en demande plus | `bord-v3` (T-PERF-07) |

**Mesures de la session** (machine de la session, 2 cœurs, services simulés). **CI verte sur `a02e4f6`** (5 contrôles sur 5, dont `parcours (fixe)` à 11 h 23 et `parcours (aujourdhui)` à 21 h 40) ; registre exécuté sur `a02e4f6` : **72 exigences sur 82, 168 critères sur 195, 0 écart d'écran** (`contrat-ign` : réseau fermé ici ; `upgrade` : un rechargement trop long pendant le registre, vert seul 12/12 et en CI). `bord-v3` complet à 3 h 10 (nuit) : 496/496 ; scène hors ligne en tempête à 21 h 40 : 18/18 ; à l'heure fixée : 495/495 ; `acces-v3` 127/127 ; `recette-v3` 44/44 ; `perf-v3` 41/41 seul (marges : premier affichage de Home 2 468 ms pour 2 500, inchangé, 2 464 avant ; fiche 180 ms de blocage pour 200, 294 avant à la même heure ; journée 172 ms) ; `journal-v3` 72/72, `presentation-v3` 105/105, `moteur-bord-v3` 211/211, `journee-v3` 64/64, `services-v3` 110/110, unitaires V2 (8 guides) verts ; heure de Paris calculée identique à `formatToParts` sur 300 000 instants tirés au hasard et aux changements d'heure.

**Échec sans la correction, constaté** (24 déc. 2026, vers 11 h 30 : application de `d16ae61` avec les tests de cette session, à l'heure fixée) : `bord-v3` 474/498, échouent CT-78 (deux thèmes), CT-79 (trois largeurs, deux thèmes), CT-84, CT-85 (C-25, 320 et 390 px, deux thèmes), CT-87 (deux thèmes), CT-88 (scène hors ligne et test dédié, deux thèmes), T-PERF-07 ; `acces-v3` : CT-86 (Carte et Météo, deux thèmes), CT-89 (deux thèmes), CT-90, AC-UX-03 (bascule de 44 px, 320 et 390 px). CT-80, CT-81, CT-82 : échec constaté en retirant la correction (`presentation-v3`, `journal-v3`). Ne dépendent pas de l'application : CT-76 (témoin de la mesure), CT-77 (avance de l'horloge). **CT-75** : reproduit deux fois sur deux en scène isolée avant la correction (11 h 23 et 4 h), mais pas dans ce passage complet : il dépend du moment où la météo change la tête du groupe (INFÉRÉ) ; trois commits rouges en CI auparavant. CT-55 (nuit) : reproduit seul à 3 h 10 et à 11 h 23 avant la correction, pas dans ce passage. Captures : `captures-phase-10/correction5-clair-*` et `correction5-sombre-*` (320, 390 et 1 280 px, chaque écran, Grammage et l'ajout compris ; services simulés, heure réelle).

**Restes, à relire par le contrôle** :
- CT-86 en partie (ci-dessus).
- Sensibilité à la charge (INFÉRÉ) : avec deux ou trois suites lancées ensemble sur cette machine, MAP-03 à 320 px et T-MAP-01 (« 0 tuile ») une fois chacun ; verts lancés seuls (MAP-03 : 12 passages). La CI lance une suite à la fois. Les échecs du soir (OFF-03, CT-55) avaient de vraies causes, corrigées ci-dessus.
- `perf-v3` reste à l'heure réelle (voir plus haut) : ses marges sont faibles ; la fiche et la journée ont été allégées, pas le premier affichage de Home.
- Point « Carte l'après-midi avant un coup de vent » : toujours à soumettre à Félix (file des questions) ; rien construit.
- Réponse de Félix arrivée pendant la session (24 déc., vers 10 h 40, journal) : règles de sécurité communes sur la journée entière pour un spot sans horaire de marée (anse du Loc'h). Non construite ici ; première tâche de la session de 18 h 01.

---


## Contrôle n° 3 (18 déc. 2026, 4 h 01 à 6 h)

**Verdict : la phase 10 n'est pas prête à être soumise.** Les corrections du contrôle n° 2 tiennent pour l'essentiel : CT-32, CT-39, CT-41 à CT-44, CT-47, CT-49 à CT-52 tenus ; CT-33 et CT-35 tenus. Mais le contrôle trouve **0 bloquant, 7 majeurs et 14 mineurs** nouveaux ou restants, dont deux dans la famille de CT-53 (danger ou spots cachés par un groupe, hors ligne en tempête). Étape suivante : correction.

Session de fin n° 5, qui n'a rien corrigé ; code audité : `874f0bf`. Aucune source ni aucun test n'a été modifié ; seuls ce rapport, le registre des écarts d'écran (6 écarts ouverts) et les captures de preuve sont écrits. Deux relecteurs séparés (moteur, sécurité et données ; écrans en clair et en foncé, 320, 390 et 1 280 px, texte normal et à 200 %) ont travaillé sans lire les réponses de la session de correction ; la session a rejoué ou relu au code chaque défaut majeur (`RELU` : lu au code par la session ; `VÉRIFIÉ` : rejoué). Services simulés : aucun service réel n'a été appelé d'ici.

### Commandes exécutées

| Commande | Code | Résultat |
| --- | --- | --- |
| `npm run -s verifier` (machine chargée par les deux relecteurs) | 1 | 7 suites sur 8 ; `npm test` arrêté au sabotage (62/63, « phase lue close sur son seul rapport » non arrêtée dans ce passage) |
| `node tests/pare-feux-sabotage.mjs`, seul | 0 | 63/63 : l'échec précédent venait de la charge ou du worktree d'un relecteur (INFÉRÉ) |
| `npm test`, seul | 1 | toutes les suites vertes sauf `bord-v3` 446/447 : « Carte 390 × 844 : noms… le mieux noté compris (MAP-03) » en échec une fois (`mieux: false`), vert au passage suivant (CT-73) |
| `node scripts/ecarts.mjs --executer` | 0 | 19 suites sur 20 (dont `bord-v3` 576 s, `perf-v3` et `pare-feux-sabotage` à 0) ; `tests/contrat-ign.mjs` échoue ici (réseau de la session fermé à l'IGN, refus 403), vert en CI ; 76 exigences acceptées sur 82, 6 reportées par Félix ; 168 critères verts sur 195, 27 reportés par Félix ; 6 écarts d'écran ouverts (relancé après l'ajout des écarts au registre) |
| `node scripts/captures-v3.mjs`, clair et foncé | 0 | `captures-phase-10/controle3-clair-*` et `controle3-sombre-*` (320, 390, 1 280 px) |
| Suites isolées par le relecteur moteur | 0 | `moteur-bord-v3` 210/210, `services-v3` 108/108, `journal-v3` 65/65, `journee-v3` 61/61 ; fichiers de `0993ea3` remis dans une copie : les tests CT-32, CT-33, CT-34, CT-35, CT-39, CT-41 à CT-43 échouent sans leur correction |
| CI sur `874f0bf` | verte | 8 contrôles sur 8, dont `ign` et `ecrans` |

Preuves d'écran : `captures-phase-10/controle3-preuve-*`.

### Défauts majeurs

| N° | Défaut | Cahier des charges | Preuve |
| --- | --- | --- | --- |
| CT-54 | **Danger caché par la tête d'un groupe (variante de CT-53).** Tempête partout, Home ouvert en ligne puis réseau coupé, Météo à 320 px : groupe « ≥ 20 +31 », en tête Pointe du Cap Coz (« au moins », sans météo lue), **sans « ! »**, alors que son nom lu à voix haute dit « danger avéré sur 31 » et que sa liste montre 31 « ! ». Le « ! » ne vient que si la tête est en danger, ou si tous sont en danger ou sans note : une tête à note partielle, non lue, efface le danger des autres. Le danger n'est pas tu en entier (liste, voix), mais il disparaît de la vue d'ensemble | REC-07 ; T-SEC-01 ; CT-11, CT-53 | VÉRIFIÉ (relecteur, deux thèmes), RELU `src/app/v3/carte.jsx:376` (`tousMal`). `controle3-preuve-groupe-sans-danger-clair-meteo-320.png`, `-sombre-` |
| CT-55 | **Carte hors ligne en tempête à 320 px : 32 spots sur 37 absents**, sans « +N » ni message ; « Tous 5 ». La Météo, au même moment, en montre 37 ; sans tempête, la Carte montre « +36 ». Faire glisser ne les ramène pas. Cause probable : la tête du grand groupe tombe sous la légende et le groupe sort de la partie libre (INFÉRÉ) | MAP-01 ; AC-UX-10 ; CT-37 | VÉRIFIÉ (relecteur ; capture vue par la session). `controle3-preuve-carte-spots-absents-clair-320.png`, `-sombre-` |
| CT-56 | **Texte agrandi à 200 % sur ordinateur (1 280 px) : la page défile de 628 px à l'horizontale** ; Journal et Grammage hors écran dans la barre d'onglets (Home, Carte, Météo, Journal ; deux thèmes) ; attribution IGN coupée. T-ACC-03 ne mesure que 320 et 390 px | WCAG 1.4.4 et 1.4.10 ; AC-UX-11 ; T-ACC-03 | VÉRIFIÉ (relecteur ; capture vue par la session : quatre onglets seulement). `controle3-preuve-texte-200-clair-home-1280.png`, `controle3-preuve-texte-200-sombre-carte-1280.png` |
| CT-57 | **Signe « ! » de danger presque illisible en thème foncé** : blanc sur `--danger-ink` #F3A79E, contraste 1,94 (4,5 exigé pour un texte de 14 px ; en clair 7,23). Le signe est ce qui évite que le danger passe par la couleur seule | WCAG 1.4.1 et 1.4.3 ; AC-UX-04 | VÉRIFIÉ (relecteur), RELU `src/prototype-v3/v6.css:94` (`color: #fff`) et `src/app/v3/app.css:68`. `controle3-preuve-signe-danger-sombre-390.png` |
| CT-58 | **Houle bloquée à « inconnue » alors que le service répond.** Si chaque réponse de houle a des heures vides là où l'ancienne série avait une valeur, la série est « gardée » avec l'âge le plus ancien, et cet âge ne rajeunit jamais : 3,5 m affichée avec l'âge de la première lecture pendant 10 h, puis houle inconnue à partir de 12 h, durablement. Aucun danger au vert (houle inconnue : « à vérifier ») ; mais âge faux, houle connue perdue, Confiance baissée. Fréquence réelle : INCONNU | 06 § 3 (« chaque source garde son âge ») ; OFF-03 | VÉRIFIÉ (relecteur, script rejoué), RELU `src/core/meteo/openmeteo.js` (`completerHoule`, `marineLe: gardee ? avant : …`) |
| CT-59 | **Home : coup de vent de l'après-midi absent du premier écran.** Force 9 de 13 h à 22 h : la carte du jour dit « Prudence » pour le créneau calme de 3 h 59 à 5 h 59, sa frise ne marque pas l'après-midi, rien ne dit le coup de vent ; la fiche, elle, le dit (CT-35). Même famille que CT-35 et CT-36 ; la règle exacte d'affichage est à confirmer contre 04 § 1 par la correction | 04 § 1 et § 4 ; AC-P1-08 ; SEC-01 | VÉRIFIÉ (relecteur ; capture vue par la session). `controle3-preuve-home-coup-de-vent-clair-390.png` |
| CT-74 | **Fiche hors budget en CI, sans fichier en trop (reste de CT-52).** Sur `b6ac286`, où seuls des données et des documents changent, « parcours (fixe) » échoue : fiche, plus grand affichage 2 528 ms pour 2 500 (élément texte, 676 Ko, mêmes fichiers qu'à `874f0bf`). Sur `874f0bf` : 2 412 ms, et Home 2 376 ms. La demande en trop de CT-52 a disparu, mais la marge (moins de 4 %) ne tient pas au hasard des machines de la CI : le budget validé n'est pas prouvé | T-PERF-01 ; K-22 ; critère 5 | VÉRIFIÉ (journaux de la CI des deux commits) |

### Défauts mineurs

| N° | Défaut | Preuve |
| --- | --- | --- |
| CT-60 | Heure reprise d'ECMWF : rafale affichée plus faible que le vent (« vent 18, rafales 6 ») et raison « rafales inconnues » alors qu'une rafale est connue mais contredite. Verdict de sécurité juste | VÉRIFIÉ (relecteur). `src/bord/v3/meteo.js:68`, `src/app/v3/meteo-donnees.js:121`, `src/bord/v3/securite.js:76` |
| CT-61 | Export « sans coordonnées » : « bar de 0,800 / 1,200 kg » devient « bar de (position retirée) kg » ; une clé `x` des conditions est retirée. Le journal n'est pas touché | VÉRIFIÉ (relecteur). `src/app/v3/journal.js:295-296` |
| CT-62 | CT-45 en partie : des formes forgées passent encore (tableau `[48.12345,-4.65432]` sous une clé neutre, degrés-minutes-secondes, « N48.123 W004.65 », clé `loc`). Aucune fuite en usage normal | VÉRIFIÉ (relecteur) |
| CT-63 | Note figée au départ d'une sortie : vigilance d'un seul jour pour un créneau qui passe minuit (`vigilanceDe` au lieu de `vigilanceCreneau`). Sans effet sur les écrans de décision | INFÉRÉ (lu). `src/app/v3/main.jsx:368` |
| CT-64 | Reprise V2 : une sortie refusée par la validation (spot nommé « constructor », `spotId` objet) n'est ni reprise ni comptée dans `illisibles`. Le stockage V2 reste intact | VÉRIFIÉ (relecteur). `src/app/v3/journal.js:279` |
| CT-65 | Ancien : une durée V2 absurde (`"1e10"`) fait échouer la reprise ; le Journal montre l'écran d'erreur de CT-33 à chaque ouverture | VÉRIFIÉ (relecteur). `src/app/v3/journal.js:248`, `journal-stock.js:64` |
| CT-66 | CT-46 en partie : à 320 px, la bulle couvre la légende repliée ; à 390 px, les noms voisins et les boutons de la carte | VÉRIFIÉ (relecteur). `controle3-preuve-bulle-legende-sombre-320.png` |
| CT-67 | CT-38 en partie : à 320 px et 200 %, « 0 sortie · 0 poisson » se lit à travers et autour du bouton « Fiche » collant (fond à 94 %) | VÉRIFIÉ (relecteur). `controle3-preuve-bulle-texte-200-clair-320.png` |
| CT-68 | CT-48 en partie : bouton de position 46 × 48 px à 320 px (Carte, Météo) ; chevrons de la barre d'onglets sur 26 px de l'onglet Profil ; Profil, « Monter » et « Descendre » non touchables en leur centre | VÉRIFIÉ (relecteur, `elementFromPoint`) |
| CT-69 | 1 280 px : ouvrir la légende fait descendre la page de 361 px ; en-tête, recherche et filtres sortent de l'écran | VÉRIFIÉ (relecteur). `controle3-preuve-legende-1280.png` |
| CT-70 | Courbe de marée de la fiche : PM, BM et heures (environ 8 px) ne grossissent pas à 200 % | VÉRIFIÉ (relecteur). `controle3-preuve-courbe-texte-200-clair-320.png` |
| CT-71 | Hors ligne en tempête : l'anse du Loc'h s'affiche « — · 20 min » avec « ! » dans la liste d'un groupe, sans « Non recommandé » ni raison | VÉRIFIÉ (relecteur) |
| CT-72 | Bulle de la Carte sans l'état de sécurité (« Prudence ») que Home donne pour le même spot et le même créneau ; défaut seulement si la bulle doit le porter (INFÉRÉ ; 04 § 2 à relire) | VÉRIFIÉ (relecteur) |
| CT-73 | Test instable : MAP-03 (« le mieux noté compris », Carte 390 px) a échoué une fois dans `npm test` à 4 h 45 (heure de Paris), puis est passé dans le registre exécuté ; cause INCONNUE (heure réelle de l'essai, ou ordre des noms). Une preuve qui change d'un passage à l'autre ne prouve rien | VÉRIFIÉ (deux passages, même code) |

Point d'attention (INFÉRÉ) : un service de houle en panne est redemandé à chaque lecture, sans pause ; à surveiller pour le budget d'appels (refus 429).

### Corrections du contrôle n° 2 rejouées

| N° | État | Comment |
| --- | --- | --- |
| CT-32 | tenu | 4 cas rejoués « Non recommandé » ; tirage au hasard : 57 dangers tus sur 3 974 sans la correction, 0 avec |
| CT-33 | tenu | import contrôlé champ par champ (rejoué) ; écran d'erreur tenu par `bord-v3`, non rejoué ici ; reste CT-65 |
| CT-34 | en partie | cas du contrôle tenu ; CT-58 en sort |
| CT-35 | tenu | moteur rejoué ; rendu de la fiche tenu par `bord-v3`, non rejoué ici ; Home : CT-59 |
| CT-36 | non rejoué | tenu par `bord-v3` (vert au registre exécuté), non rejoué à la main par ce contrôle ; Home du jour : CT-59 |
| CT-37 | tenu | Météo hors ligne à 320 px : « +36 », 37 spots ; Carte en tempête : CT-55 |
| CT-38 | en partie | CT-67 ; « SPUMY » masqué exprès à 200 %, symbole gardé |
| CT-39 | tenu | Portbail, 24 déc. : 04:49–06:49 « Non recommandé » ; Régnéville idem |
| CT-41 à CT-44 | tenus | |
| CT-45 | en partie | CT-61, CT-62 |
| CT-46 | en partie | CT-66 |
| CT-47 | tenu | anneau crème et halo marine |
| CT-48 | en partie | CT-68 |
| CT-49 à CT-51 | tenus | |
| CT-52 | en partie | plus de demande en trop (seule l'image du symbole en ouvrant Carte ou Météo) ; la fiche dépasse encore en CI (CT-74) |
| CT-53 | en partie | CT-54 |
| Règle de groupe (17 déc., 18 h 58) | tenue sur échantillon | spot atteint en 1 à 2 touchers, Carte et Météo, 320 et 390 px, calme et tempête |
| Couleurs (17 déc., 10 h 02) | tenue | aucun #9E4E1C ; bouton marine #172B3A en clair, crème #E9DCC6 en foncé |
| Slogan, « V2 », logo | tenus | |

### Les 13 critères

| N° | Critère | Verdict | Raison |
| --- | --- | --- | --- |
| 1 | Exigences | NON | 76 sur 82, les 6 autres reportées par Félix ; mais OFF-03 n'est pas tenu dans le cas de CT-58 ; OFF-03 touché par CT-58 |
| 2 | Tests d'acceptation | NON | T-ACC-03 ne mesure pas l'ordinateur (CT-56) |
| 3 | Écrans | NON | 6 écarts ouverts au registre (CT-54 à CT-57, CT-59, CT-67) |
| 4 | Accessibilité | NON | axe sans violation ; CT-56, CT-57, CT-68, CT-70 |
| 5 | Performance | NON PROUVÉ | `perf-v3` à 0 ici, machine au repos, et CI verte sur `874f0bf` ; mais fiche à 2 528 ms en CI sur `b6ac286` (CT-74) |
| 6 | Sécurité | NON | CT-54, CT-59 (danger hors de la vue d'ensemble) ; aucune règle assouplie, aucune donnée inconnue au vert |
| 7 | Indicateurs | OUI | aucun recul (suite des indicateurs, code 0) |
| 8 | Relecture indépendante | NON | faite ; 7 majeurs ouverts |
| 9 | Rapport | NON | `PHASE-10.md` à refaire à la soumission |
| 10 | Remarques de Félix | OUI | décisions du 16 et du 17 déc. au journal et appliquées ; question du 18 déc. vers 1 h (spot sans horaire de marée par tempête) sans réponse |
| 11 | Icône | OUI | `tests/brand.py`, 50/50 |
| 12 | Couverture des spots | OUI | `couverture-v3` 6/6, 34 zones, 0 à rechercher ; `spots-v3` 1500/1500 |
| 13 | Règle de qualité | OUI | sabotage 63/63 (seul) ; contrôle de clôture |

### Non vérifié

Services réels, justesse des marées face au SHOM, fréquence réelle des séries de houle à trous (CT-58), vrai fond de carte, téléphones réels, lecteur d'écran, Safari et Firefox, mode plein soleil (suites du dépôt seulement), mode bateau au-delà des suites, chaque spot groupé (échantillon seulement).

### Ordre de correction proposé

1. CT-54, CT-55 (groupes hors ligne en tempête : aucun danger ni spot caché). 2. CT-59, CT-57. 3. CT-58, CT-74. 4. CT-56, avec T-ACC-03 étendu à 1 280 px. 5. Mineurs. 6. Vérification séparée, puis soumission. Chaque correction avec un test qui échoue sans elle, en clair et en foncé. Estimation (INFÉRÉE) : 1 session de correction, 1 de vérification séparée, puis la soumission.

---

### Réponses (session de fin n° 6, 18 déc. 2026, 9 h 01)

Chaque correction de l'application a un test qui échoue sans elle (échec constaté avant la correction, en clair et en foncé). Les 6 écarts d'écran ouverts au registre sont fermés avec leur test (`data/specifications-v3/ecarts-ecrans-phase-10.json`).

| N° | Correction | Commit | Preuve |
| --- | --- | --- | --- |
| CT-54, CT-55 | Hors ligne en tempête : un groupe porte « ! » dès qu'il contient un danger avéré ; cadrage qui laisse chaque spot dans la partie libre | `b03752c` | `bord-v3` |
| CT-57 | Signe « ! » en thème foncé : marine sur rose, contraste 7,5 | `bd1b6fc` | `bord-v3` |
| CT-58 | Houle : chaque heure garde son âge ; seule l'heure de plus de 12 h redevient inconnue | `9a31e08` | `services-v3` |
| CT-59 | Home : créneaux « non recommandé » à venir du n° 1 au premier écran, avec heures et raison | `8ebbddf` | `bord-v3` |
| CT-74 | Fiche ouverte à son adresse sans charger la carte (52 Ko) | `1176a04` | `perf-v3` |
| CT-56 | Ordinateur, texte doublé : onglets à la ligne ; T-ACC-03 à 1 280 px | `3fd9f0e` | `acces-v3` |
| CT-60 | Rafale plus faible que le vent : dite écartée, raison exacte | `4ae6009` | `moteur-bord-v3`, `presentation-v3` |
| CT-61, CT-62 | Export sans coordonnées, sans perte des autres champs | `0dee9a7` | `journal-v3` |
| CT-63 | Note figée au départ : vigilance de chaque créneau, sur ses deux jours | `054b0f5` | `journee-v3` |
| CT-64, CT-65 | Reprise du journal : sortie refusée comptée et dite ; durée absurde sans blocage | `2cd2d02` | `journal-v3` |
| CT-66 | Bulle : boutons et légende couverts masqués tant qu'elle est ouverte | `a9c4494` | `bord-v3` |
| CT-67 | Bulle en texte doublé : « Fiche » sur un pied opaque | `b09be42` | `bord-v3` |
| CT-68 | 48 px au doigt en largeur aussi : bouton de position à 320 px, « Monter » et « Descendre » de Profil ; chevrons de la barre d'onglets devenus de simples signes, transparents aux touchers (la barre défile au doigt, à la souris et au clavier) | `76d4e48` | `acces-v3` (AC-UX-03 en hauteur et en largeur, 320 px clair et foncé, 390 px, 1 280 px foncé) |
| CT-69 | Ordinateur : marge basse de défilement (barre du bas) réservée au téléphone ; ouvrir la légende à la souris ou au clavier laisse la page en place | `a947565` | `acces-v3` (clair et foncé) |
| CT-70 | Courbe de marée : heures à 13 px × taille du texte / 16, à toute largeur (avant : 9 px à 320 px, 41 px à l'ordinateur) ; quand les heures des pleines ou basses mers ne tiennent plus côte à côte, elles passent sous le dessin en texte ordinaire | `a947565` | `acces-v3` (320 px, clair et foncé, texte normal et à 200 % : taille, cadre, aucun chevauchement) |
| CT-71 | Liste d'un groupe : un spot marqué « ! » dit « Non recommandé » une fois, avec sa raison (sur la Météo : « à HH:00 », l'heure affichée) ; fond opaque, boutons couverts masqués, liste au-dessus de l'attribution du fond | `a56745c` | `bord-v3` (Carte et Météo hors ligne en tempête, clair et foncé) |
| CT-72 | **Sans objet, rien changé.** 01 AC-P4-03 et 07 T-MAP-03 : « La bulle ne contient que : distance, sorties et poissons, meilleur moment, note ». 04 § 4 met « Prudence » sur les cartes (de Home) et la fiche, pas dans la bulle ; le « ! » d'un danger avéré y reste (AP-09) | — | lecture des spécifications (VÉRIFIÉ) |
| CT-73 | **Cause trouvée** pendant la suite complète de 10 h 27 (heure de Paris), grâce à la mesure qui écrit désormais les pastilles en cause : à 320 × 568, le groupe le mieux noté (75, Île de Térénez), serré entre deux pastilles, les boutons et ta position, n'avait aucune place sur une ligne ; son nom restait caché. Le meilleur spot change avec l'heure : d'où un échec qui allait et venait. Correction : sans place sur une ligne, le nom passe sur deux lignes, dessous ou dessus, sans rien couvrir (clair et foncé vus). La mesure exige en plus une carte posée | `30f3687`, `b2adbc2` | `presentation-v3` (scène relevée : échoue sans la correction), `bord-v3` |

Relecture séparée (agent qui n'a pas fait les corrections, code `9ed2c5f`, sans navigateur) : 0 bloquant, 2 majeurs, 6 mineurs ; tous traités dans `b2adbc2` ; les deux majeurs et le faux positif de l’export avec un test qui échoue sans la correction :
- majeur, CT-60 : dans la Comparaison, une heure à rafale plus faible que le vent effaçait la forte rafale d'une autre heure. Corrigé : la plus forte rafale non contredite est donnée, l'écart est dit (`presentation-v3`) ;
- majeur, CT-71 : sur la Météo, un spot « À vérifier » sur la journée mais « Non recommandé » à l'heure affichée disait l'état de la journée dans la liste d'un groupe. Corrigé : l'état de l'heure d'abord (`journee-v3`, fonction `ligneDangerGroupe`) ;
- mineurs : mesures à une ou deux décimales prises pour une position à l'export (arrondi de `n × 100`, `journal-v3`) ; carte posée exigée par MAP-03 ; heures de la courbe à 12 px au moins ; T-ACC-03 à 1 280 px aussi en foncé ; lecture de l'attribution pendant le rendu gardée (repli à 24 px, risque faible) ;
- **changement d'un point validé, à présenter à Félix** (CT-68) : le prototype validé avait des chevrons cliquables au bout de la barre d'onglets ; ils sont devenus de simples signes, transparents aux touchers, parce qu'ils prenaient les touchers de l'onglet Profil. La barre défile au doigt, à la souris (glisser, molette) et au clavier. Question en file, après celle du 18 déc. vers 1 h.

## Contrôle n° 2 (17 déc. 2026, 18 h 01 à 19 h 10)

**Verdict : la phase 10 n'est pas prête à être soumise.** Les corrections de CT-01 à CT-31 tiennent, sauf CT-19 (texte doublé), tenu en partie. Le contrôle trouve 8 défauts nouveaux : 2 bloquants et 6 majeurs, un point de sécurité à décider par Félix et 12 mineurs. Étape suivante : correction.

Session de fin n° 3, qui n'a rien corrigé ; code audité : `0993ea3`. Aucune source ni aucun test n'a été modifié. Deux relecteurs séparés (moteur, sécurité et preuves ; écrans) ont travaillé sans connaître les constats de la session, qui a rejoué ou relu chaque défaut bloquant et majeur. Services simulés : aucun service réel n'a été appelé d'ici. `RELU` : constat mesuré par un relecteur, non rejoué par la session.

### Commandes exécutées

| Commande | Code | Résultat |
| --- | --- | --- |
| `npm run -s verifier` | 0 | 8 suites sur 8 ; `npm test` complet en 1 231 s |
| `node scripts/ecarts.mjs --executer` | 0 | 19 suites vertes sur 20 ; `tests/contrat-ign.mjs` échoue ici (réseau de la session fermé à l'IGN), vert en CI ; 76 exigences sur 82, 168 critères sur 195, le reste reporté par Félix |
| `node scripts/ecarts.mjs --cloture` (avant ce rapport) | 1 | `PHASE-10.md` sans les chiffres du registre |
| `node tests/couverture-v3.mjs --cloture` | 0 | 34 zones, 0 à rechercher |
| `node tests/perf-v3.mjs`, machine au repos | 0 | 31/31 ; fiche : premier affichage 0,95 s, blocage 103 ms pour 200 |
| CI sur `0993ea3` | verte | 8 contrôles, dont `ign` (vrai Plan IGN) |

Captures : `captures-phase-10/controle-clair-*` et `controle-sombre-*` (320, 390, 1 280 px, refaites ce soir) ; preuves `controle2-preuve-*`.

### Défauts bloquants

| N° | Défaut | Cahier des charges | Preuve |
| --- | --- | --- | --- |
| CT-32 | **Rafale dangereuse effacée par le relais.** Si AROME donne une rafale mais qu'il manque son vent moyen ou sa direction à la même heure, l'heure entière est reprise d'ECMWF et la rafale connue disparaît. Rafales AROME de 20 m/s (force 8), ECMWF calme : 6 créneaux sur 6 « aucune alerte » ; sans le trou, 6 « Non recommandé ». Cas sans doute rare (fréquence inconnue) ; masqué aujourd'hui, car aucune fiche réelle n'est complète | SEC-01, AP-10 ; « un danger établi l'emporte toujours » | VÉRIFIÉ, rejoué. `src/bord/v3/meteo.js:60-61`. Attendu : garder la plus forte rafale connue |
| CT-33 | **Écran blanc durable après l'import d'un fichier abîmé.** Un spot personnel sans date d'ajout, ou une sortie dont une prise est vide, est accepté et enregistré ; l'écran devient blanc, et le Journal reste blanc à chaque ouverture. Aucune barrière d'erreur dans la V3 | AC-P8-05 ; 06 § 7 | VÉRIFIÉ en navigateur, les deux fichiers. `src/app/v3/journal.js`, `lireExport` ; `mes-spots.js`, `ficheDe` ; `controle2-preuve-import-ecran-blanc-390.png`. Attendu : contenu validé avant toute écriture, et un écran d'erreur qui laisse exporter et revenir |

### Défauts majeurs

| N° | Défaut | Cahier des charges | Preuve |
| --- | --- | --- | --- |
| CT-34 | **Houle connue effacée par une panne de la seule houle.** Houle de 3,5 m lue ; une heure après, le service de houle échoue et la prévision répond : la houle devient inconnue, et le reste une heure même si le service revient. Un danger connu devient « inconnu » | 06 § 3, « dernière valeur gardée » ; OFF-03 | VÉRIFIÉ, rejoué au code et dans la fiche. `src/core/meteo/openmeteo.js:152-155`. Chaque source doit garder son propre âge |
| CT-35 | **Fiche : danger à venir tu.** À 13 h 30, coup de vent annoncé de 15 h à 19 h (force 9) : la fiche dit « Prudence », sans vent fort. Sous la courbe, 3 créneaux sur 4, sans dire que le quatrième est retiré ; « Créneaux du jour », replié, écrit « Non recommandé · Non recommandé » sans raison. La décision du 17 déc., 17 h 05 garde les créneaux passés ; elle ne couvre pas un danger à venir passé sous silence | SEC-04 ; AC-P3-01 ; 04 § 4 | VÉRIFIÉ, rejoué (Kernic). `controle2-preuve-fiche-danger-tu-390.png` |
| CT-36 | **Home « 7 jours » sans état de sécurité** : ni dans le bandeau (la pastille « Prudence » d'« Aujourd'hui » disparaît pour le même créneau), ni sur la ligne de chaque jour | 04 § 1 et § 4 ; AC-P1-08 | VÉRIFIÉ, rejoué. `controle2-preuve-7-jours-390.png` |
| CT-37 | **Météo hors ligne à 320 px : une pastille seule**, sans « +N » ; les autres spots manquent sans que rien ne le dise. La Carte, au même moment, montre bien son groupe. Distinct de la limite de regroupement déjà connue | MAP-01 ; AC-UX-10 | VÉRIFIÉ, rejoué. `controle2-preuve-hors-ligne-meteo-320.png` |
| CT-38 | **Texte doublé (reste de CT-19).** Fiche : les créneaux sous la courbe sortent de l'écran, note coupée. Carte : le texte de la bulle déborde de 78 px sur les boutons ; le bouton « Fiche » est hors de la carte (857 px pour 782 à 390 ; 662 pour 506 à 320). En-tête : « SPUMY » caché sous la bascule. T-ACC-03 ne voit rien de cela : il n'ouvre pas la bulle et ne compare le texte qu'au bord de l'écran, pas au cadre qui le porte | AC-UX-11 ; WCAG 1.4.4 ; T-ACC-03 | VÉRIFIÉ : bulle et en-tête rejoués ; fiche sur la capture du relecteur (42 px à 390, 112 à 320). `controle2-preuve-texte-200-*` |

### Ajouté après la première écriture : vitesse irrégulière en CI

| N° | Défaut | Cahier des charges | Preuve |
| --- | --- | --- | --- |
| CT-52 (majeur) | **Écrans hors budget au hasard des passages de la CI**, qui est rouge. `6506b26` : plus grand affichage de la Carte 2,71 s et de la Météo 2,66 s pour 2,5 ; `7b81fed`, où seuls des documents changent : Météo 2,67 s, fiche 3,20 s, Carte tenue (2,14 s). Chaque écran hors budget reçoit 172 Ko de plus qu'à `0993ea3` (Carte 656 Ko au lieu de 484, fiche 839 au lieu de 667). Ici, sur le même code : 484 Ko, 2,01 s et 1,94 s, 31/31. Un fichier est donc demandé certaines fois seulement (INFÉRÉ ; poids voisin d'une photo d'en-tête de Home ; cause non trouvée). À faire : que `tests/perf-v3.mjs` nomme les fichiers reçus par ces écrans, puis supprimer la demande en trop | T-PERF-01, T-PERF-05 | VÉRIFIÉ dans le journal de la CI ; non reproduit ici. **Réponse (session n° 2, 17 déc. 2026, soir, après ce contrôle)** : cause lue dans la CI (initiateur de la requête) : la lecture anticipée du navigateur trouvait dans la page la photo d'en-tête de Home (167 Ko), même rangée dans un bloc inactif. Un premier correctif (bloc de texte) n'a pas suffi. Les coquilles sont maintenant en texte JSON sans aucune balise (`scripts/build-bord-v3.mjs`) ; `tests/perf-v3.mjs` refuse toute balise d'image dans la page, nomme les fichiers reçus et dit qui les demande. À relire avec les corrections |
| CT-53 (majeur) | **Danger caché dans un groupe de la Carte**, trouvé le 17 déc. 2026 au soir, après ce contrôle, avec l'arrivée de l'anse du Loc'h : en tempête, un spot sans fenêtre de marée documentée passait en tête de son groupe, et le groupe perdait le « ! » de ses sept spots « Non recommandé ». **Corrigé** (session n° 2) : un spot sans note ne cache plus le danger des autres. À relire avec les corrections | REC-07, T-SEC-01, CT-11 | `tests/bord-v3.mjs`, tempête ; échoue sans la correction |

### À décider par Félix

1. **Postes atteints à basse mer seulement, juste avant la pleine mer** (CT-39). La règle du 17 déc., 10 h 30 est appliquée à la lettre, mais laisse un trou : Portbail, 24 déc., 04:49–06:49, pleine mer à 07:18 : « à vérifier », alors que la fiche dit le platier accessible à basse mer seulement. Même cas à Régnéville ; sur 60 jours, 122 et 123 créneaux finissent 30 minutes avant la pleine mer (RELU ; l'exemple est rejoué). Recommandation : pour ces postes, « Non recommandé » dès que le créneau est plus proche de la pleine mer que de la basse mer (mi-marée, sans chiffre inventé). Risque : moins de créneaux sur ces postes. **Répondu le 17 déc. 2026, 21 h 13** : raccourcir ces créneaux ; appliqué à la mi-marée après ce contrôle, par la session qui l'a fait, donc à relire séparément (`tests/moteur-bord-v3.mjs` et `tests/bord-v3.mjs`, CT-39 ; essai de retrait fait). À voir ensuite : 11 postes que le flot peut isoler (dont Agon et Gouville) restent « à vérifier » quant à la marée.
2. **À 320 px, liste d'un groupe** : répondu (délégué par Félix, 17 déc. 2026, 18 h 58) et appliqué après ce contrôle, par la session n° 2 : zoom si tout le groupe tient ensuite à l'écran, sinon sa liste ; trois touchers au plus, mesurés à 320 et 390 px, Carte et Météo, avec et sans alerte (`tests/bord-v3.mjs`, T-AFF-09). Code non vu par ce contrôle : à relire avec les corrections.

### Défauts mineurs

| N° | Défaut |
| --- | --- |
| CT-40 | Preuves partielles. `AC-P4-01` (`tests/journee-v3.mjs:175`) recalcule la formule qu'il contrôle ; la vraie preuve porte un autre nom (MAP-04). `AC-P3-05` accepte une fiche sans aucun critère. Vitesse : Carte et Météo mesurées sans position ; avec position, le blocage cumulé est écrit mais jamais comparé à 200 ms (48 ms ce soir). Aucun essai de la houle seule en panne, ni d'une heure AROME partielle |
| CT-41 | Import : `versionsAjustement` ou `remises` mal formés, erreur technique en anglais ou contenu absurde accepté (RELU) |
| CT-42 | Vigilance, dormant tant que le relais n'est pas en service : un créneau de « Demain » qui commence ce soir ignore la vigilance de ce soir (rejoué : 2 créneaux) |
| CT-43 | Sortie en bateau corrigée ou supprimée dans l'application actuelle après la reprise : la V3 garde l'ancienne version (RELU) |
| CT-44 | Tatihou : le texte dit l'île reliée à basse mer, l'accès à marée est « inconnu » (RELU) ; aucun créneau aujourd'hui |
| CT-45 | Export « sans coordonnées » : une position glissée dans les conditions d'une sortie reprise ressortirait (donnée forgée ; aucune fuite en usage normal) (RELU) |
| CT-46 | Carte : sans place à droite, la bulle couvre la pastille choisie (C-25). Légende ouverte recouverte par la bulle. Météo, 1 280 px : le panneau couvre une partie de l'attribution. En foncé, le point du palier le plus bas est presque invisible |
| CT-47 | Focus au clavier sur la photo d'une carte de Home, thème clair : contraste d'environ 1,2 pour 3 (RELU) |
| CT-48 | Zones de toucher sous 48 px : jours et filtres 40 à 42 px, boutons 46, lien de vigilance 16 à 19 (RELU ; à confronter à AC-UX-03 et D-11) |
| CT-49 | Fiche à 320 px : la liste des facteurs non évalués passe avant les consignes propres au poste, rejetées sous le premier écran |
| CT-50 | Textes : deux coefficients du jour différents sans explication ; « sous la plage utile » marqué « Favorable » ; « en haut à droite » pour un champ au centre ; « Le terrain de Île de Térénez » ; « Dimanche 20 Décembre » ; bouton d'import en anglais et coupé ; erreur d'ajout de spot sans style ni focus (RELU pour partie) |
| CT-51 | Météo : avec un coup de vent à l'heure affichée, les pastilles gardent la note du meilleur créneau sans signe ; l'alerte au-dessus le dit. Adresse `#carte=inconnu` non corrigée tant qu'aucune position n'est choisie. Nappe de vent absente hors ligne, et dite (« Vent : aucune donnée reçue ») |

### Réponses (session de fin n° 4, 17 déc. 2026, 23 h 01 à 1 h)

Chaque correction a un test qui échoue sans elle (essais de retrait faits : CT-32, CT-33, CT-34, CT-38, et la relecture ci-dessous). Les 5 écarts d'écran du registre sont fermés avec leur test. Captures claires et foncées : `captures-phase-10/correction2-clair-*` et `correction2-sombre-*` (320, 390, 1 280 px), refaites après la relecture.

| N° | Correction | Preuve |
| --- | --- | --- |
| CT-32 | Une rafale ou un vent d'AROME plus forts restent quand ECMWF reprend l'heure ; un vent moyen plus fort que la rafale donnée à la même heure se lit en « vent moyen + 1 » ; carte du vent : une rafale reçue reste lue | `moteur-bord-v3` (dont 4 000 créneaux au hasard : 0 danger tu), `services-v3` |
| CT-33 | Import contrôlé champ par champ avant toute écriture ; journal déjà abîmé : entrées mises à part (`illisibles`), jamais effacées, sauvegardées avec le reste ; écran d'erreur qui laisse sauvegarder et revenir à Home | `journal-v3`, `bord-v3` (clair et foncé) |
| CT-34 | Houle et eau avec leur propre âge ; houle en panne ou réponse partielle : la valeur connue reste et le service est redemandé à la lecture suivante ; réponse sans vent : le vent connu reste ; la Confiance lit l'âge le plus ancien | `services-v3`, `moteur-bord-v3` |
| CT-35 | Fiche : créneau « non recommandé » à venir, son heure et sa raison au premier écran ; dit sous la courbe ; « Créneaux du jour » donne la raison ; la raison en tête est celle des créneaux à venir | `bord-v3`, `journee-v3` |
| CT-36 | « 7 jours » : état de sécurité dans le bandeau et sur chaque jour | `bord-v3` |
| CT-37 | Météo à 320 px : un zoom plus large où chaque groupe tient ; recadrage quand la carte change de hauteur tant que la personne n'y a pas touché | `bord-v3` (calme, vent fort, hors ligne, 320 et 360 px) |
| CT-38 | Bulle pleine largeur et défilante en texte doublé ; « SPUMY » entier ou absent ; créneaux de la fiche lisibles ; bande resserrée de Home ; T-ACC-03 ouvre la bulle et le panneau et compare chaque texte à son cadre ; la taille de texte changée pendant l'usage est suivie | `acces-v3`, `bord-v3` |
| CT-40 | AC-P4-01 prouvé par le compte à l'écran ; AC-P3-05 exige un critère ; blocage comparé à 200 ms avec position, Carte et Météo ; houle seule en panne et heure AROME partielle éprouvées | `perf-v3`, `journee-v3`, `bord-v3` |
| CT-41 | Versions et remises contrôlées, comptées si écartées | `journal-v3` |
| CT-42 | Vigilance lue pour chaque jour que touche un créneau ; un jour non lu garde le rappel | `services-v3`, `journee-v3` |
| CT-43 | Sortie en bateau corrigée ou supprimée dans l'application actuelle : la V3 suit | `journal-v3` |
| CT-44 | Tatihou : accès à basse mer seulement, par coefficient supérieur à 70 (Figaro Nautisme ; Routard ; Ulysse), consigne et restriction sourcées | `spots-v3`, `moteur-bord-v3` |
| CT-45 | Export partagé : aucune clé de position, même composée, ni couple de coordonnées dans un texte | `journal-v3` |
| CT-46 | Bulle jamais sur le spot (glissement à l'ouverture, dessous ou dessus après un geste) ; la carte ne saute jamais sous le doigt ; légende et bulle s'excluent ; attribution à 1 280 px ; palier sombre visible | `bord-v3` |
| CT-47 | Focus sur une photo : anneau clair bordé de marine, sous les heures | `bord-v3` |
| CT-48 | Zones de toucher mesurées au doigt, 48 px partout (lien de vigilance compris) | `acces-v3` |
| CT-49 | Fiche : consignes du poste avant les facteurs non évalués | `bord-v3` |
| CT-50 | Textes corrigés ; bouton d'import en français ; erreur d'ajout encadrée, avec le focus | `bord-v3`, `moteur-bord-v3` |
| CT-51 | Météo : « ! » sur la pastille à l'heure d'un danger ; adresse d'un spot inconnu corrigée sans position | `bord-v3` |

Relecture séparée de ces corrections (deux agents qui n'ont rien corrigé, moteur et écrans) : un reste bloquant (vent moyen AROME caché par une rafale ECMWF calme), six majeurs (houle effacée par une réponse partielle, raison d'un créneau passé en tête, mention illisible en texte doublé, Météo vide à 320 px hors ligne avec vent fort, bande de Home en texte doublé, carte qui sautait sous le doigt) et des mineurs : tous corrigés et testés ci-dessus, sauf :
- **spot sans fenêtre documentée par tempête** (anse du Loc'h, candidate) : Home peut le montrer « Non vérifié · Fenêtre non déterminable » alors que le vent est fort toute la journée ; aucun créneau, donc aucune règle de sécurité ne s'y applique (règle du moteur validée). À présenter à Félix ;
- **ouvrir la bulle d'un spot groupé** demande parfois un quatrième toucher (la liste ou la pastille vient en trois, AC-UX-10) ; la lecture du critère est à confirmer par Félix ;
- prévision en panne au premier appel avec une houle reçue, ou prévision de plus de 12 h : la houle n'est pas gardée seule (le spot reste « à vérifier », jamais au vert).

### CT-01 à CT-31 rejoués

Rejoués ce soir hors des suites : CT-01 (15 692 créneaux face à un calcul solaire séparé, 0 désaccord), CT-03, CT-04, CT-07, CT-10, CT-11, CT-13, CT-15, CT-21, CT-25, CT-27 ; CT-19 en partie (CT-38). Les autres, dont CT-05 (ouverture sans réseau), sont tenus par les suites du dépôt, relancées et vertes. CT-20 : aucune fiche ne donne d'azimut de côte, la règle D4 reste sans effet ; à dire dans `PHASE-10.md`. Paluden et Kermorvan : la règle de pleine mer y est plus stricte que la fiche, jamais moins ; rien à corriger. Alerte de vent fort : la carte se recadre dessous en 1 à 3 s à 320 et 390 px.

### Les 13 critères

| N° | Critère | Verdict | Raison |
| --- | --- | --- | --- |
| 1 | Exigences | NON | SEC-01, SEC-04 et l'import, touchés par CT-32 à CT-35 |
| 2 | Tests d'acceptation | NON | T-ACC-03 ne voit pas CT-38 ; CT-40 |
| 3 | Écrans | NON | 5 écarts ouverts au registre |
| 4 | Accessibilité | NON | axe sans violation ; texte doublé (CT-38), focus (CT-47) |
| 5 | Performance | NON PROUVÉ | budgets tenus ici et en CI sur `0993ea3`, dépassés dans un passage sur `6506b26` (CT-52) ; mesure à compléter (CT-40) |
| 6 | Sécurité | NON | CT-32, CT-34, CT-35, CT-36 |
| 7 | Indicateurs | OUI | aucun recul |
| 8 | Relecture indépendante | NON | faite ; défauts bloquants et majeurs ouverts |
| 9 | Rapport | NON | `PHASE-10.md` à refaire |
| 10 | Remarques de Félix | OUI | décisions des 16 et 17 déc. au journal et appliquées ; deux questions ouvertes ci-dessus |
| 11 | Icône | OUI | `tests/brand.py`, 50/50 |
| 12 | Couverture des spots | OUI | contrôle de clôture à 0 |
| 13 | Règle de qualité | OUI | contrôle de clôture et sabotage verts |

### Non vérifié

Services réels, justesse des marées face au SHOM, fréquence des heures AROME incomplètes, vrai fond de carte sous les noms, téléphones réels, lecteur d'écran, Safari et Firefox, mode plein soleil (suites du dépôt seulement), mode bateau au-delà des suites.

### Ordre de correction proposé

1. CT-32, CT-33. 2. CT-34 à CT-36. 3. CT-52, CT-37, CT-38, avec T-ACC-03 refait. 4. CT-39 selon la réponse de Félix. 5. Mineurs, CT-40 d'abord. 6. `PHASE-10.md`, captures, proposition vers `main` en brouillon. Chaque correction a un test qui échoue sans elle. Estimation (INFÉRÉE) : 1 à 2 sessions de correction, une vérification séparée, puis la soumission.

---

## Contrôle n° 1 (16 déc. 2026, 22 h 05 à 23 h)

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

**Poids du fond de carte : budget d'origine non tenu, relevé depuis.** Le vrai Plan IGN pèse 420 à 773 Ko pour 16 tuiles, mesuré par la CI le 17 déc. 2026, pour 400 Ko autorisés (T-PERF-05, PT9-20). L'ancien « 25 Ko par tuile » était une supposition. Les tuiles arrivent après les pastilles et ne retardent aucune information. Décidé par Félix le 17 déc. 2026 à 17 h 29 : budget relevé à 800 Ko, Plan IGN gardé.

**Couleur** (Félix, 17 déc. 2026, 10 h 02 ; « Marine », 10 h 34) : le marron #9E4E1C a disparu ; bouton marine en clair, crème en foncé, orange #F07824 en touches ; chaque endroit est lu à l'écran dans les deux thèmes (`tests/bord-v3.mjs`).

**Regroupement de la Carte** (Félix, 17 déc. 2026, 10 h 02) : vraies positions, zoom au toucher d'un groupe, liste au zoom maximal, noms des mieux notés. Mesuré à 390 px autour de Brest : chaque spot groupé est atteint en un à trois touchers (avant : deux, par une liste).

**Six postes de rade** (Félix, 17 déc. 2026, 10 h 14) : abrités de la houle seulement ; sécurité identique, prouvée par test.

**Poste recouvert à marée haute** (Félix, 17 déc. 2026, 10 h 30 ; point 2 de « À décider ») : 12 postes que leur fiche dit recouverts, ou atteints à basse mer seulement, sont « Non recommandé » quand la pleine mer tombe dans le créneau ; Térénez, au-dessus du coefficient 85 seulement. Sur 30 jours, chaque créneau concerné est vérifié par un calcul de marée séparé. À juger : à Paluden et à Kermorvan, la fiche ne parle que d'un gué et d'un îlot, pas de tout le poste ; la règle la plus prudente y est appliquée.

## Réponses (session de fin n° 2, 17 déc. 2026, 13 h 01)

Écrites par une session qui a corrigé : elles ne valent pas contrôle.

**Consigne la plus prudente de la fiche** (Félix, 17 déc. 2026, 11 h 06 ; point 3 de « À décider »). Kernic « Non recommandé » au-dessus du coefficient 95, Carteret au-dessus de 90 ; Leydé et Trénaouret passent à l'engagement 3. La valeur V2 d'avant, la source et la date sont dans chaque fiche. Preuves : 60 jours de créneaux rejoués (`tests/moteur-bord-v3.mjs`) ; Home, Carte, fiche et comparaison (`tests/bord-v3.mjs`) ; et `tests/spots-v3.mjs` : une consigne de courant chiffrée (`quand.coefAbove`) ne peut rester plus stricte que la limite du moteur, et l'avertissement de Douarnenez donne l'engagement 3 partout. Deux fiches restent hors de ce contrôle, sans rien durcir d'office : Renote (un éditeur de chasse sous-marine conseille 80 au plus) et Mousterlin (retour coupé au-dessus de 75).

**Créneaux déjà passés** (Félix, 17 déc. 2026, 13 h 47 ; point 4 de « À décider »). Home n'affiche plus que les créneaux en cours ou à venir, dans les cartes, la bande de 24 h et la ligne « Aujourd'hui » des 7 jours ; l'écran se refait à la fin de chaque créneau. S'il n'en reste aucun, Home le dit, donne le prochain (demain) et montre les cartes de demain. La Carte, la Météo et la fiche gardent la journée entière, comme décidé. S'il ne reste que des créneaux non recommandés, Home donne aussi le prochain et les garde listés. **Conséquence de sécurité, acceptée par Félix** (17 déc. 2026, 17 h 05 : « Garder la journée entière ») : l'après-midi, la Carte et la fiche peuvent retenir un créneau du matin, déjà passé. À 17 h depuis Brest, Brézellec est « Non recommandé » à Home (nuit sur un poste engagé) et « à vérifier » sur la Carte et dans sa fiche (09:10–11:40). Mesuré par la relecture séparée sur 30 jours simulés par temps calme : 212 cas à Brest, au moins un chaque jour. Preuves : sept heures de la journée rejouées (`tests/journee-v3.mjs`) ; Home à 12 h, 16 h et 23 h 30 (`tests/bord-v3.mjs`).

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

**Limite à 320 px de large, levée depuis** (17 déc. 2026, 18 h 58) (petit téléphone ancien). La partie libre de la carte y est si petite qu'un toucher n'avance souvent que d'un cran de zoom : jusqu'à cinq touchers sur la Carte, pour trois demandés par T-AFF-09. Dans l'onglet Météo, une partie des spots d'un groupe sort de l'écran pendant le zoom (8 sur 35 par temps calme, 24 sur 36 avec l'alerte de vent fort) : il faut alors déplacer la carte. Mesuré le 17 déc. 2026, fiches rendues complètes, départ de Brest.

**À décider par Félix : état au 17 déc. 2026, après-midi.** Les quatre points du contrôle sont répondus et appliqués ; l'analyse de photos est gardée pour la V4 (13 h 50). Restent, une question à la fois :
- aucune : les questions de cette session sont répondues.

**Relecture séparée de cette session** (agent qui n'a rien produit, 17 déc. 2026) : aucun bloquant, 3 majeurs, 8 mineurs.

| Constat | Réponse |
| --- | --- |
| Majeur : le prochain créneau d'un spot vérifié était dit vérifié même quand ce créneau était « à vérifier » | Corrigé : jugé créneau par créneau ; `tests/journee-v3.mjs` |
| Majeur : s'il ne restait que des créneaux non recommandés, ni prochain créneau ni cartes de demain | Corrigé : `tests/journee-v3.mjs` |
| Majeur : sécurité différente entre Home et la Carte ou la fiche l'après-midi | Décidé par Félix (17 déc. 2026, 17 h 05) : la Carte et la fiche gardent la journée entière |
| Mineurs : tests trop faibles, prochain créneau cherché dans les 5 cartes seulement, réveils inutiles, phrases trop fortes de ce rapport, spécification 04 non mise à jour | Corrigés |
| Mineur : la journée est recalculée à chaque passage entre Home et un autre onglet | Gardé : 3,7 ms mesurées sous Node par la relecture ; non mesuré sur téléphone |
