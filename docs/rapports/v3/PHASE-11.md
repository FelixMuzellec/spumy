# Rapport de phase 11 — SPUMY V3 : stabilisation et validation BORD

Rapport de clôture en 14 parties (§ 16 du référentiel, PF-48), commencé le 29 déc. 2026 (session de clôture, 18 h 51) et achevé le 30 déc. 2026 d'après les registres exécutés ce jour-là. Il vaut **rapport de validation BORD** (livrable P11-L1). Les deux autres livrables du référentiel sont à part : [rapport de non-régression BATEAU](PHASE-11-NON-REGRESSION-BATEAU.md) (P11-L2) et [liste des écarts BATEAU restant à traiter](PHASE-11-ECARTS-BATEAU.md) (P11-L3).

Branche `claude/v3-phase-11-stabilisation-bord`. Jeton : « Approved - proceed to phase 11. » (Félix, 26 déc. 2026, 1 h 25). Périmètre écrit : [`docs/phases/PHASE-11-PERIMETRE.md`](../../phases/PHASE-11-PERIMETRE.md). Contrôle séparé : [`PHASE-11-CONTROLE.md`](PHASE-11-CONTROLE.md). Rien n'est fusionné dans `main`.

**Registre : 1 exigences acceptées sur 1, 0 reportées par Félix ; 185 critères verts sur 195, 10 reportés par Félix ; 0 écarts d'écran ouverts.** (Registre refait le 1er janv. 2027, session 6 de la phase 12, machine au repos : toutes les suites vertes, perf-v3 comprise, sauf le contrat IGN, rouge par le réseau de la machine des sessions pendant ce passage ; vert au registre de la phase 10 une heure plus tôt et relancé seul juste après, 24/24 ; la CI le juge.) (Registre refait le 1er janv. 2027, session 3 de la phase 12 : toutes les suites vertes sauf le contrat IGN, jugé par la CI faute de réseau dans la session ; précédent, 31 déc. 2026, session 2 : 184 critères verts sur 195, 11 reportés.) (Registre refait le 31 déc. 2026, session 2 de la phase 12, toutes les suites vertes : seize critères du mode BATEAU, reportés à la validation, ont maintenant leur test vert. À la validation de Félix, le 31 déc. 2026 à 12 h 11 : 168 critères verts sur 195, 27 reportés.)

Phase 10 (registre refait sur le même arbre, car la phase 11 touche les mêmes sources) : **Registre : 76 exigences acceptées sur 82, 6 reportées par Félix ; 185 critères verts sur 195, 10 reportés par Félix ; 0 écarts d'écran ouverts.** (1er janv. 2027, session 6 de la phase 12 ; à la validation : 168 critères verts sur 195, 27 reportés.)

**Statut proposé : phase 11 soumise à Félix.** Rien n'est annoncé « clos » avant sa validation.

## 1. Objectif et périmètre

Le périmètre est celui du référentiel, « PHASE 11 — Stabilisation et validation BORD » : tests E2E ; validation des fiches et des données ; tests halieutiques ; tests de sécurité ; sensibilité et Monte Carlo ; non-régression V2 ; invariance du classement (§ 9.3) ; fixture « Favorabilité 53/100 — À vérifier », « Confiance 69/100 — Moyenne » ; mêmes statuts et compteurs dans la liste, la carte, le filtre et la fiche ; trajet et ajout manuel ; performance et hors ligne ; red-team et corrections.

S'y ajoutent, écrits au périmètre :
- la demande de Félix reportée en phase 11 : **position automatique à l'ouverture** (26 déc. 2026, 12 h 00 ; P11-POS) et sa vitesse (P11-PERF-POS) ;
- les quatre risques mineurs du § 10 de la phase 10 (P11-R1 à P11-R4) ;
- les pare-feux et indicateurs dus : PF-45 (moteur éprouvé : couverture K-04, mutation K-06), PF-48, PF-52 ; K-08 à K-12.

**Verrou du référentiel** : la validation BORD ne masque aucune régression BATEAU. Rien du mode BATEAU n'est construit en phase 11 (reporté en phase 12 par Félix, 11 déc. 2026, 20 h 34).

Hors périmètre (décisions datées de Félix) : mode BATEAU V3 (phase 12), synchronisation (phase 13), essai d'utilisation et réglages de l'hébergeur (fin de projet), Safari et Firefox (phase 12).

## 2. Synthèse exécutive

- **Ce qui est fait.** Tout le périmètre écrit est construit et prouvé par un test qui échoue sans lui. La position est prise à l'ouverture quand le téléphone l'a permise pour toujours ; Home reste rapide avec elle : 2,34 s ici, avec une marge réelle, depuis que le calcul des notes est chargé après le premier écran (30 déc. 2026, voir § 3).
- **Contrôle séparé.** Une session qui n'avait rien produit a trouvé 0 bloquant, 8 majeurs et 8 mineurs (29 déc. 2026, 4 h 51). Tous sont corrigés, chacun avec son test, ou tranchés par Félix (CT-114). Chaque lot de corrections a été relu par un agent qui ne l'avait pas écrit (quatre relectures, dont une dans cette session).
- **Sécurité.** Aucune règle n'est assouplie ; aucune donnée inconnue n'est au vert. Les 40 règles du moteur sont toutes repérées par la mutation (100 %).
- **Mode BATEAU.** Intact : fichiers identiques à la version en ligne, parcours V2 vert (`e2e`), mise à jour sans perte (`upgrade`).
- **Accueil allégé (30 déc. 2026).** Ici, l'accueil dépassait encore l'objectif (2,54 s pour 2,5 s), avec un blocage de 227 ms pour 200 ms. Le calcul des notes est maintenant chargé après la photo d'en-tête. Résultat : 2,34 s et 26 ms, sans toucher à la photo ni aux seuils. L'application démarre aussi plus tôt (2,0 s au lieu de 2,2 s) et les notes arrivent plus tôt (3,5 s au lieu de 3,8 s). Décision de Félix : « Maintenant, puis clôture ».
- **Trois décisions de Félix construites pendant la phase** : redemander la position à chaque ouverture quand elle a été donnée « une seule fois » (29 déc. 2026, 11 h 03) ; garder la liste, grisée, avec « Mise à jour… », pendant un nouveau calcul où seule l'heure a avancé (29 déc. 2026, 15 h 10) ; charger le calcul des notes après le premier écran (30 déc. 2026, 9 h 25).
- **Ce que Félix a à faire.** Regarder les captures, puis valider la phase ou dire ce qu'il faut reprendre (§ 12). La publication est une décision à part.

## 3. Travail réalisé

Huit sessions du 28 au 30 déc. 2026 : quatre prévues, quatre ajoutées à la demande de Félix, dont la session de clôture bis, poursuivie avec lui le 30 déc. Détail daté : [`docs/continuite/HISTORIQUE-V3.md`](../../continuite/HISTORIQUE-V3.md), sections « Phase 11 ».

| Point | Ce qui est fait | Preuve |
| --- | --- | --- |
| P11-POS | Position automatique à l'ouverture : version publiée (#38) gardée (Félix, 29 déc. 2026, 2 h 00) ; « accordée une fois » : redemandée à chaque ouverture (CT-114, Félix, 11 h 03) ; lieu choisi à la main pendant la demande gardé en mode Manuelle | `position-v3` |
| P11-PERF-POS | Photo du haut stable, photos des cartes à l'approche, liste allégée de Home (62 Ko au lieu de 230), journée préparée par tranches hors de l'affichage ; photo de la coquille gardée (CT-109) | `perf-v3` |
| P11-SEC, P11-R4 | Signe « ! », vigilance inconnue, désaccord des modèles, rafales, âge de la prévision ; danger du matin jamais assoupli | `moteur-bord-v3`, `journee-v3` |
| P11-RT | Mutation du moteur : 40 règles, 100 % repérées ; trois trous de tests comblés ; couverture des branches K-04 ≥ 90 % | `scripts/mutation-moteur.mjs`, `couverture` |
| P11-MC | Monte Carlo du moteur V3 (vent, houle, marée, heure) : jamais une sécurité inconnue au vert | `monte-carlo-v3` |
| P11-FIX | Fixture 53/100 « À vérifier » et 69/100 « Moyenne », sans rang déduit | `fixture-v3` |
| P11-R1, P11-R2 | Pastille ou nom amenés contre la barre d'onglets : la page les montre | `bord-v3` |
| P11-R3 | Export partagé sans coordonnées : formes forgées retirées (CT-113, CT-115, CT-117) | `journal-v3` |
| P11-E2E, P11-MEME, P11-RTE, P11-PERF, P11-V2, P11-INV, P11-FIC, P11-HAL | Suites rejouées par le registre | § 7 |
| P11-L2, P11-L3 | Rapport de non-régression BATEAU ; liste des écarts BATEAU (19 points, phase 12) | fichiers cités en tête |

Session 7 (clôture, 29 déc.) :
- **« Mise à jour… » sur la Carte et la Météo.** En CI, la mention placée dans la source au pied de la carte passait sur deux lignes et couvrait le bouton de la légende. Elle est maintenant sous l'en-tête de la carte, hors de son flux. La source reste entière (PF-02). Essai élargi à 320 px, texte doublé, Carte et Météo, deux thèmes : 4 sur 8 sans la correction, 8 sur 8 avec.
- **Relecture séparée de cette correction** (sous-agent) : 0 bloquant, 2 défauts moyens corrigés, chacun avec son essai. Le toucher passe aux pastilles des spots sous la mention ; en plein soleil, la mention fait au moins 16 px, sur Home comme sur la Carte (AC-UX-11). Résultat : 2 sur 10 sans la correction, 10 sur 10 avec.
- Registres exécutés une fois, rouges sur cette machine : l'accueil à 2 512 ms pour 2 500.

Session de clôture bis (29 déc., 23 h 51, puis avec Félix le 30 déc.) :
- **Mesure seule, machine au repos** : accueil à 2 540 ms, blocage à 227 ms, donc rouge. La consigne était de s'arrêter : arrêt, et message à Félix. Félix : « Reprends de façon top tier ».
- **Piste essayée puis annulée** : charger la photo avant l'application. La mesure tombait à 1,7 s. Mais le logo de lancement reste affiché jusqu'au démarrage de l'application, et ce démarrage reculait de 0,6 s. La personne aurait donc vu l'accueil plus tard : c'était un gain de façade. La piste « photo plus légère », proposée d'abord par erreur, est contraire à PF-43 : retirée.
- **Cause réelle** : le premier écran pèse 491 Ko pour une limite de 500. Sur une 4G lente, ce poids impose environ 2,5 s. Seule une réduction d'octets donne un gain réel.
- **Construit** (Félix, 30 déc. 2026, 9 h 25 : « Maintenant, puis clôture ») :
  - le calcul des notes (`src/app/v3/moteur.js`, environ 34 Ko compressés) part après la photo d'en-tête sur Home, et il est lu d'avance avec chaque autre écran ;
  - modules sortis tels quels, sans changement de règle : `journee-vue.js` (aides d'affichage), `commune.js` (nom de la commune) et `src/bord/v3/ports.js` (port de marée) ;
  - deux tests ajoutés dans `perf-v3` : le premier écran est sans le calcul, et le calcul est demandé après la photo quand la position est prise à l'ouverture.
- **Relecture séparée** (agent qui n'avait rien écrit, code seulement) : 0 bloquant. Le point majeur est corrigé : le nom de la commune faisait partir le calcul avant la photo. Le point mineur est laissé et écrit au § 10.
- **Mesures ici, machine au repos** (médiane de 3, téléphone simulé en 4G lente) :

| Mesure | Avant | Après |
| --- | --- | --- |
| Accueil, plus grand affichage | 2 540 ms | 2 344 ms |
| Blocage au premier écran | 227 ms | 26 ms |
| Application prête (fin du logo de lancement) | 2,2 s | 2,0 s |
| Notes affichées | 3,8 s | 3,5 s |
| Carte, avec position | 3 720 ms | 3 412 ms |
| Météo, avec position | 3 836 ms | 3 456 ms |

- Registres des phases 10 et 11 exécutés (§ 7).
  - Un premier passage, le 30 déc., a été faussé par deux défauts de documents, de mon fait : l'heure de la décision n'avait pas le format du journal, et la continuité dépassait 12 000 caractères. Le contrôle des pare-feux était rouge (75 exigences sur 82).
  - Les deux défauts sont corrigés et les deux registres refaits en entier. Ils étaient conformes : 76 sur 82 et 1 sur 1. Mais la clôture a ensuite refusé l'absence du dossier des captures comparées, que la phase 11 ne déclarait pas.
  - Ce dossier est maintenant déclaré (`data/specifications-v3/ecarts-ecrans-phase-11.json`). Les captures ont été refaites et comparées au prototype : aucun écart nouveau. Comme ce fichier fait partie des sources jugées, les deux registres ont été refaits une troisième fois (§ 7).
- **CI rouge sur `e088d43` : deux défauts qui existaient avant la phase, révélés par la date du 30 déc. 2026, et corrigés** :
  - **Tests unitaires de la V2** (`tests/unit.mjs`). Les scénarios datés du 10 oct. 2026 ont plus de 80 jours depuis le 30 déc. L'application passe alors, comme prévu, à l'archive météo : 427 sur 437, rouge aussi sur `main` et sur la version d'hier. L'horloge du test est maintenant décalée au 12 oct. 2026, sans figer l'heure. Rien n'est changé dans l'application V2 ni dans le mode BATEAU. Les 7 guides et le fuseau d'Auckland sont verts.
  - **Danger du n° 1 sur petit téléphone** (CT-59, 320 × 568, contrôle à la date du jour). Avec les cinq créneaux « non recommandé » du 30 déc., la ligne finissait à 507 px pour une limite de 508 ici, même géométrie sur la version d'hier. Elle passait dessous en CI (617 sur 619).
    - Correction, dans la mise en page compacte des petits écrans seulement : 8 px sous les boutons Shore et Offshore au lieu de 10, marges intérieures du bandeau photo à 10 px, et titre du bandeau à 20 px au lieu de 22 sous 600 px de haut. Aucun texte ni aucune règle ne changent. La ligne finit maintenant à 462 px au lieu de 507, soit 44 px au-dessus de la barre d'onglets (424 px à la date fixée).
    - Un premier essai resserrait aussi l'espace au-dessus des boutons. Le registre l'a refusé : la barre du haut couvrait 3,5 px de leur zone de toucher de 48 px (AC-UX-03). Cet espace est rétabli.
    - Test durci : il juge maintenant au haut réel de la barre d'onglets, avec 12 px de marge pour le rendu des polices. Sans la correction, il échoue ici (6 sur 8) ; avec elle, il passe aux deux dates (8 sur 8).
  - **Cause de l'écart entre la CI et la machine de session** (prouvée le 31 déc.) : l'application demande la police « Roboto » mais la fournit sous le nom « Roboto Variable » (de même pour « Roboto Condensed » et « Montserrat »). Ses propres polices ne servent donc jamais. Le texte est en Roboto seulement sur un appareil qui l'a déjà (Android, cette machine) ; ailleurs (CI, iPhone, ordinateur), une police de secours plus large prend la place. Ce défaut existait avant la phase. Il n'est pas corrigé : le corriger ajoute environ 130 Ko de polices au premier écran, au-delà du budget de 500 Ko, et c'est une décision de Félix (§ 12).
- **CI du 31 déc. : deux autres contrôles dépendaient de la date, l'application n'était pas en cause. Les deux tests sont corrigés et vérifiés à plusieurs instants** :
  - **DAT-02** (« au-delà d'AROME, les valeurs d'ECMWF »). Le test coupait AROME 60 h après l'instant du passage. Le 31 déc., le créneau du 2 janv. commence à 23:00 le 1er (pleine mer à 00:11), encore couvert par AROME : l'application citait AROME à bon droit. AROME s'arrête maintenant 6 h avant minuit du surlendemain. Vert les 23, 30 et 31 déc., les 1er janv., 28 mars, 15 juin et 31 oct. 2027 (changements d'heure compris) ; rouge le 31 déc. aussi sur la version d'avant la phase.
  - **T-AFF-09** (spot groupé atteint en 3 touchers au plus, Météo, 320 × 568). La météo des spots arrive par vagues et la carte refait ses groupes à chaque arrivée. Le test relevait les groupes trop tôt : un spot relevé groupé était seul ensuite (« 0 toucher », compté comme échec), un autre passait dans un groupe plus grand. Le test attend maintenant une carte stable (3 s sans changement, 20 s au plus). Vert deux fois le 31 déc. à 21 h 40 et à l'heure fixée ; même échec sur la version du 29 déc.
  - **Fiche hors ligne depuis 13 h** (« Pourquoi ? » absent, deux fois sur six en CI le 30 déc.) : non reproduit. Le test écrit maintenant l'état de la page et échoue proprement au lieu d'arrêter la suite ; il n'a plus échoué depuis.
  - Les registres ont donc été refaits sur ces corrections :
    - phase 10, toutes les suites vertes ;
    - phase 11, d'abord rouge par la vitesse : la machine de session avait ralenti d'un bloc, y compris sur le Journal et la Fiche, que rien n'a touchés. La vitesse, repassée seule, était verte (58 sur 58), et le registre de la phase 11 a été refait seul, vert.

### Défauts du contrôle, repassés un par un

| Défaut | Gravité | Correction | Preuve rejouée dans cette session |
| --- | --- | --- | --- |
| CT-107 bis | mineur | CT-107 indépendant de la date (`16614b2`) | `bord-v3` au registre ; CI `parcours (aujourdhui)` |
| CT-109 | majeur | photo de Home demandée une seule fois (`d423cc8`, `fa8b833`) | `perf-v3` au registre ; CI `parcours (fixe, ecrans-v3)` |
| CT-110 | majeur | `perf-v3` et captures à l'heure fixée | `perf-v3` au registre ; captures de cette session |
| CT-111, CT-112 | majeurs | ancienne journée gardée seulement si tout est identique ; erreur du moteur rendue à la barrière | `journee-v3` au registre |
| CT-113, CT-115, CT-117 | majeur, mineurs | export : formes en texte libre, noms, formes imbriquées et codes retirés | `journal-v3` au registre |
| CT-114 | majeur | décision de Félix (11 h 03) construite | `position-v3` au registre |
| CT-116 | mineur | contrôle P11-POS-a avec la position accordée d'avance | `bord-v3` au registre |
| CT-118, CT-119 | mineurs | Météo : avertissement pendant la préparation ; vigilance dans le danger à l'heure | `bord-v3` au registre |
| CT-120 | mineur | « Tous » compte chaque spot à 1 h ou moins ; pas de recadrage au nouveau calcul | `bord-v3` au registre |
| CT-121 | mineur | périmètre à jour | `PHASE-11-PERIMETRE.md` |
| CT-122 | majeur | sabotages des pare-feux à jour | `pare-feux-sabotage` au registre |
| CT-123 | majeur | suites d'écran sur leur propre machine en CI (60 min) | CI du dernier commit (§ 7) |

## 4. Justification des changements

Chaque changement vient d'une demande ou d'une décision de Félix consignée au journal, d'un point du référentiel ou d'un défaut d'un contrôle. Aucune règle de sécurité n'est assouplie.

### Solutions comparées

**1. Vitesse avec la position prise à l'ouverture (P11-PERF-POS)**

| Solution | Avantages | Inconvénients |
| --- | --- | --- |
| Relâcher les objectifs (4 s, 1 Mo) | rien à construire | contraire aux objectifs écrits (T-PERF-01, T-PERF-05) |
| Ne plus prendre la position à l'ouverture | rapide | contraire à la demande de Félix (26 déc. 2026) |
| **Recommandée et faite (Félix, 28 déc. 2026, 21 h 28 et 21 h 47) : objectifs de Home gardés, application allégée ; Carte et Météo ouvertes avec la position à 4 s au plus** | Home à 2,43 s et 490 Ko en CI ; même moteur, contrôlé | marges faibles (70 ms, 10 Ko) : chaque ajout sur Home se paie |

**2. Position donnée « une seule fois » (CT-114)**

| Solution | Avantages | Inconvénients |
| --- | --- | --- |
| **Recommandée et faite (Félix, 29 déc. 2026, 11 h 03) : redemander à chaque ouverture** | la personne garde la main ; rien n'est supposé | une question à chaque ouverture tant que la permission n'est pas « toujours » |
| Ne rien redemander (version en ligne) | aucune question | la position reste celle d'une autre fois |

**3. Liste pendant un nouveau calcul (décision du 29 déc. 2026, 15 h 10)**

| Solution | Avantages | Inconvénients |
| --- | --- | --- |
| Retirer la liste pendant le calcul (environ 5 s) | rien d'ancien n'est montré | Home vide toutes les 5 min |
| **Recommandée et faite : garder la liste, grisée, avec « Mise à jour… », si seule l'heure a avancé de 5 min au plus** | rien de faux : vigilance, prévision, jour, position et registre identiques, sinon la liste est retirée | la note peut dater de 5 min pendant le calcul |

**4. Place de « Mise à jour… » sur la Carte (session 7)**

| Solution | Avantages | Inconvénients |
| --- | --- | --- |
| Dans la source du pied (avant) | discret | passe sur deux lignes et couvre la légende (CI, texte agrandi) |
| Dans l'en-tête, en flux | lisible | la hauteur de l'en-tête change : sur la Météo, les pastilles disparaissaient un instant (essai) |
| **Recommandée et faite : sous l'en-tête, hors de son flux, sans capter le toucher** | lisible en tête ; rien ne bouge ; source entière | peut passer quelques secondes sur une pastille, que l'on touche quand même |

**5. Accueil au-dessus de 2,5 s sur cette machine (30 déc. 2026)**

| Solution | Avantages | Inconvénients |
| --- | --- | --- |
| Photo d'en-tête plus légère | simple | interdit : un budget n'est jamais tenu en dégradant l'image (PF-43) |
| Photo chargée avant l'application | mesure à 1,7 s | gain de façade : le logo de lancement reste jusqu'au démarrage de l'application, qui recule de 0,6 s ; essayée puis annulée |
| Laisser la CI juger (2,45 s, verte) | aucun changement | 50 ms de marge ; règle de jugement changée |
| **Recommandée et faite (Félix, 30 déc. 2026, 9 h 25) : calcul des notes chargé après le premier écran** | gain réel partout : accueil 2,34 s, blocage 26 ms, application et notes plus tôt ; aucune règle ni image touchée | le premier écran ne doit plus réimporter le moteur : un test le surveille (`perf-v3`) |

### Mise en œuvre pas à pas

**Regarder la phase 11 sans rien publier (Félix, 10 minutes)**
1. Ouvrir les captures envoyées dans la conversation : Home, Carte, Météo, fiche, Journal et Profil, au téléphone et à l'ordinateur, en clair et en foncé.
2. Ouvrir la proposition en brouillon sur GitHub (lien dans le message de soumission), onglet « Files changed » si besoin.
3. Répondre : « Je valide la phase 11 », ou dire ce qu'il faut reprendre.

**Publier, si Félix le décide (une fois, 2 minutes)**
1. Sur la page de la proposition, vérifier que la ligne des contrôles est verte (coche verte).
2. Cliquer sur « Ready for review », puis « Merge pull request », puis « Confirm merge ».
3. Attendre environ 2 minutes, puis ouvrir `https://felixmuzellec.github.io/spumy/bord-v3/` sur le téléphone. Une fois ouverte, l'application propose sa mise à jour d'elle-même.

La V2 et le mode BATEAU restent à leur adresse. Pour revenir en arrière : bouton « Revert » sur la même page, puis « Merge » de la proposition qu'il crée.

**Déployer le relais de la vigilance (P11-Q3, facultatif)** : `scripts/relais-vigilance/LISEZMOI.md` (15 minutes, comptes Météo-France et Cloudflare gratuits). D'ici là, l'application dit « Vigilance non lue » et ne met jamais une vigilance inconnue au vert.

## 5. Livrables

- **Rapport de validation BORD** : ce fichier (P11-L1).
- **Rapport de non-régression BATEAU** : [`PHASE-11-NON-REGRESSION-BATEAU.md`](PHASE-11-NON-REGRESSION-BATEAU.md) (P11-L2).
- **Liste des écarts BATEAU restant à traiter** : [`PHASE-11-ECARTS-BATEAU.md`](PHASE-11-ECARTS-BATEAU.md) (P11-L3), 19 points, tous rattachés à la phase 12 sauf la carte marine (à décider).
- **Code** : `src/app/v3/` (position, vitesse, journée par tranches, export, carte ; calcul des notes à part : `moteur.js`, `journee-vue.js`, `commune.js`), `src/bord/v3/ports.js` ; `src/core/` inchangé pour le BATEAU.
- **Tests ajoutés** : `tests/position-v3.mjs`, `tests/monte-carlo-v3.mjs`, `tests/fixture-v3.mjs`, `scripts/mutation-moteur.mjs` ; blocs ajoutés à `bord-v3`, `journal-v3`, `journee-v3`, `perf-v3` (dont les deux contrôles du calcul des notes hors du premier écran).
- **Registres** : `PHASE-11-ECARTS.md`, `PHASE-11-RESULTATS.json`, `PHASE-11-MONTE-CARLO.json`, `PHASE-11-CONTROLE.md` ; ceux de la phase 10, refaits.
- **Captures** : `docs/rapports/v3/captures-phase-10/` (refaites à l'heure fixée le 30 déc. 2026, clair et foncé, téléphone et ordinateur).

## 6. Git et état du dépôt

- **Branche** : `claude/v3-phase-11-stabilisation-bord`, plus de 110 commits devant `main`, tous poussés ; aucun commit dans `main`.
- **Proposition** : [n° 39](https://github.com/FelixMuzellec/spumy/pull/39), en brouillon vers `main`, jamais fusionnée sans l'accord de Félix.
- **Mode BATEAU** : `git diff origin/main --stat -- index.html src/bateau src/engine.js src/core` vide.
- **Secrets et données personnelles** : aucun secret ; aucun spot personnel ; rien du journal ni des sorties de Félix.

## 7. Preuves

Commandes exécutées les 30 et 31 déc. 2026 sur cette machine (2 cœurs), machine au repos, une à la fois ; codes de sortie consignés.

| Commande | Résultat | Code |
| --- | --- | --- |
| `npm run -s environnement` | prêt, machine au repos | 0 |
| `node tests/perf-v3.mjs` (29 déc., 23 h 52, avant la correction) | 54/56 : Home 2 540 ms, blocage 227 ms | 1 |
| `node tests/perf-v3.mjs` (après la correction) | 58/58 : Home 2 344 ms, blocage 26 ms, 493 Ko ; à 20 h 36, machine plus lente : 58/58, Home 2 392 ms | 0 |
| `node scripts/ecarts.mjs --phase 10 --executer` (31 déc., 8 h 38 à 9 h 30) | 22 suites, toutes vertes ; 76 exigences sur 82, 168 critères verts sur 195 | 0 |
| `node scripts/ecarts.mjs --phase 11 --executer` (31 déc., 9 h 30 à 10 h 22) | 16 suites, toutes vertes (contrat IGN compris) ; 1 exigence sur 1, 168 critères verts sur 195 | 0 |
| `npm run -s test:unit` (7 guides et fuseau d'Auckland) | tous verts, dont Logonna 437/437 | 0 |
| `E2E_DATE=aujourdhui node tests/bord-v3.mjs` | 619/619 à la date du jour | 0 |
| `node tests/pare-feux.mjs` seul | 2 655/2 655 | 0 |
| `node scripts/ecarts.mjs --phase 11 --cloture` | sans écart | 0 |
| `node tests/contrat-ign.mjs` seul, à 21 h 30 | 24/24 | 0 |

`tests/contrat-ign.mjs` juge le service réel de l'IGN. Il est rouge dans le registre de la phase 11 : une tuile sur 16 du Plan IGN ne répond pas pendant la suite (zoom 11, autour de Brest). **Repassé seul, il passe (24 sur 24).** Le matin, il était rouge seul aussi deux fois, alors que les 16 tuiles demandées à part répondaient toutes. Aucune modification de la phase ne touche les tuiles ni la carte. C'est noté tel quel, sans maquillage ; la CI le mesure aussi depuis GitHub.

**Registres refaits plusieurs fois le 30 déc.** Les trois premières fois, pour un défaut de mes documents, jamais de l'application :
- l'heure d'une décision n'avait pas le format du journal, et la continuité dépassait 12 000 caractères ;
- le dossier des captures comparées n'était pas déclaré ;
- le fichier qui le déclare n'était cité nulle part.

Puis après les deux corrections du § 3, et une fois de plus pour la phase 11 seule, après un ralentissement de la machine. Seuls les derniers passages, complets, sont retenus.

**CI** : `tests.yml` lancé à la main (`workflow_dispatch`) sur le dernier commit de la branche, celui de ce rapport ; son résultat est donné dans la proposition et dans le message de soumission à Félix.

## 8. Résultats fonctionnels et qualité

| Critère de la barre de sortie | Preuve | État |
| --- | --- | --- |
| 1. Exigences de la phase | registre de la phase 11 | tenu : 1 exigence sur 1 |
| 2. Critères T- et AC- | registre de la phase 11 : critères verts ; hors BORD reportés par Félix | tenu : 168 critères verts sur 195 ; les 27 autres reportés par Félix (BATEAU, synchronisation) |
| 3. Écrans | 0 écart d'écran ouvert ; captures à heure fixée, téléphone et ordinateur, clair et foncé | tenu ; comparaison par Félix |
| 4. Accessibilité | `acces-v3` (axe, clavier, texte à 200 %, plein soleil) | tenu |
| 5. Vitesse | `perf-v3` au registre et en CI | tenu |
| 6. Sécurité | tests SEC, mutation 100 %, Monte Carlo, pare-feux et sabotage | tenu |
| 7. Relecture indépendante | contrôle séparé et cinq relectures : 0 bloquant ouvert, 0 majeur ouvert | tenu |
| 8. Décisions de Félix | testées partout où elles s'appliquent (`decisions-testees.json`) | tenu |
| 9. Verrou BATEAU | non-régression BATEAU (P11-L2) | tenu |
| 10. Rapport | chiffres du registre, `ecarts.mjs --cloture` | tenu : `node scripts/ecarts.mjs --phase 11 --cloture` sans écart (30 déc. 2026) |

Ce qui reste incertain :
- le format de la réponse de Météo-France tant que le relais n'est pas déployé (INFÉRÉ) ;
- aucun essai auprès d'utilisateurs (reporté par Félix) ;
- Safari et Firefox : non éprouvés (phase 12).

## 9. Matrice des exigences

Tableau complet, généré et contrôlé : [`PHASE-11-ECARTS.md`](PHASE-11-ECARTS.md) (et [`PHASE-10-ECARTS.md`](PHASE-10-ECARTS.md)).

Reportées par Félix (journal), avec leur phase : BAT-06 à BAT-09 et MET-02 (mode BATEAU, phase 12) ; OFF-05 (synchronisation, phase 13). Les critères hors BORD (T-BAT-, AC-P11-, T-MET-01) suivent le même report.

## 10. Red-team et risques

**Contrôles menés :**
- contrôle séparé (session 3) : suites rejouées, chaque règle de sécurité tentée, verrou BATEAU vérifié ;
- cinq relectures par un agent qui n'avait pas écrit le code (sessions 4, 6 deux fois, 7, et la session de clôture bis) ;
- mutation du moteur (40 règles, 100 %), Monte Carlo, essais de sabotage des pare-feux.

**Risques résiduels (mineurs), non corrigés, écrits ici :**
- **« Mise à jour… » en paysage, texte doublé** : avec plusieurs messages en tête de la Carte, la mention pourrait approcher le bouton de la légende (HYPOTHÈSE de la relecture, non essayée). Elle ne capte pas le toucher et ne dure que le temps du calcul. Phase de rattachement proposée : 12.
- **La note peut dater de 5 min** pendant un nouveau calcul ; elle est grisée et dite « Mise à jour… » (décision du 29 déc. 2026, 15 h 10).
- **Marge de poids du premier écran de Home** : 493 Ko pour 500. La marge de temps est maintenant réelle (2,34 s ici), mais tout ajout sur Home doit être mesuré.
- **Polices du Design System jamais chargées** (défaut antérieur à la phase, § 3) : sur iPhone et ordinateur, le texte n'est pas en Roboto. Décision attendue de Félix (§ 12). Phase de rattachement proposée : 12.
- **Petit téléphone, jours très chargés** : avec plus de cinq créneaux « non recommandé », la ligne du danger pourrait de nouveau approcher la barre d'onglets à 320 × 568 (HYPOTHÈSE : la marge est de 29 px pour cinq créneaux, soit environ une ligne et demie). Le test le signalerait. Phase de rattachement proposée : 12.
- **Échec du chargement du calcul des notes** (réseau coupé au mauvais moment) : le message dit « Fiches des spots indisponibles : recharge la page. ». Il est juste quant à l'action à faire, mais vague sur la cause : point mineur de la relecture du 30 déc., laissé tel quel. Phase de rattachement proposée : 12.

### Menaces actuelles et parades

Veille faite le 29 déc. 2026.

- **Ver « AI Hulud » visant les assistants de code** (CSO Online, 22 déc. 2026). Avec des jetons GitHub volés, il dépose dans les dépôts des fichiers de configuration d'assistants (Claude Code, Gemini, Cursor). Le voleur se lance dès que le dossier est ouvert dans l'assistant. Plus de 400 dépôts touchés, sur environ 50 comptes. « A stolen token keeps working after the files are deleted ».
  - Parade dans SPUMY : les règles de `CLAUDE.md` sont comparées aux tests à chaque passage (`tests/pare-feux.mjs`), un ajout s'y voit ; aucun jeton dans le dépôt ni dans les Actions (`tests/secrets.mjs`) ; crochets locaux qui refusent le push sur `main`.
  - Pour Félix : révoquer tout jeton GitHub ancien ou inutilisé (réglages GitHub, « Developer settings »).
- **Propositions malveillantes venues de copies du dépôt** (CSO Online, 22 déc. 2026, recherche SafeDep ; attaque des 18 et 19 déc.). Un compte a ouvert puis refermé des propositions dans 9 projets. Les CI et les aperçus ont lancé son code, ce qui a fait fuir une clé d'API.
  - Parade dans SPUMY : aucune Action ne lit de secret ; `persist-credentials: false` ; aucune Action déclenchée par `pull_request_target` ; Actions en lecture seule (`contents: read`).
  - Pour Félix : garder l'approbation obligatoire des contributions extérieures (réglage GitHub par défaut).
- **Comptes de robots de CI détournés chez HashiCorp** (StepSecurity, 7 déc. 2026). Des jetons de longue durée ont servi à pousser des Actions voleuses de secrets dans 12 dépôts. L'attaquant a changé six fois de technique en 80 minutes.
  - Parade dans SPUMY : actions épinglées par empreinte complète (`tests/actions-epinglees.mjs`) ; les cinq Actions du dépôt n'ont que la lecture (`permissions: contents: read`).
- **Incident des systèmes de développement de Redis** (redis.io, 16 déc. 2026, mis à jour le 22 déc.). Des jetons GitHub compromis ont servi à ajouter des Actions malveillantes dans 9 dépôts publics. Aucun logiciel n'a été modifié.
  - Même parade dans SPUMY : aucun secret à lire dans les journaux de CI.
- **Bilan de l'année** (Matthews Wong, 25 déc. 2026). Environ 17 attaques de la chaîne d'approvisionnement : Trivy (76 étiquettes d'action déplacées), TanStack, keyv. Conseil : installer depuis le fichier de verrouillage et attendre quelques jours avant une nouvelle version.
  - Parade dans SPUMY : `npm ci --ignore-scripts` ; délai de 7 jours sur les nouvelles versions (PF-47, plus long que les 3 jours conseillés) ; Dependabot (proposition n° 33) à relire avant toute fusion.

Sources de la veille :
- [CSO Online, « Shai-Hulud-like worm targeting AI agents via GitHub », 22 déc. 2026](https://www.csoonline.com/article/4264509/shai-hulud-like-worm-targeting-ai-agents-via-github.html)
- [CSO Online, « Malicious GitHub pull requests expose secrets without a single code merge », 22 déc. 2026](https://www.csoonline.com/article/4264380/malicious-github-pull-requests-expose-secrets-without-a-single-code-merge.html)
- [StepSecurity, « HashiCorp CI bot compromise timeline », 7 déc. 2026](https://www.stepsecurity.io/blog/hashicorp-ci-bot-compromise-timeline)
- [Redis, « Security incident: Redis development systems », 16 déc. 2026](https://redis.io/blog/security-incident-redis-development-systems-122026/)
- [Matthews Wong, « Software supply chain attacks of 2026: year in review », 25 déc. 2026](https://www.matthewswong.com/en/blog/software-supply-chain-attacks-2026/)

## 11. Qualité et conformité

- **Aucune fabrication** : chaque chiffre vient d'une commande exécutée (§ 7) ou d'un fichier du dépôt.
- **Trois temps** : construction (sessions 1 et 2), contrôle séparé (session 3, `PHASE-11-CONTROLE.md`), corrections (sessions 4 à 7 et clôture bis), chacune relue par un agent qui ne l'avait pas écrite.
- **Critères tirés du cahier des charges** : chaque T- et AC- du périmètre a un test qui existe et passe, ou un report daté de Félix (registre).
- **Tests sans dépendance à l'heure** : écrans, vitesse et captures à l'heure fixée (`tests/heure-v3.mjs`) ; la date du jour est essayée à part, exprès, en CI.
- **Décisions de Félix** : aucune décision validée n'est retirée ; les deux décisions du 29 déc. et celle du 30 déc. sont construites et testées (`decisions-testees.json`).
- **Mode BATEAU** : intact (P11-L2). **Spots V2** : aucun supprimé (66). **BORD** : le bar seul (PF-35).
- **Reste à faire** : chaque point ouvert a sa phase (§ 10, § 12, liste BATEAU).

## 12. Questions utilisateur et décisions attendues

Question ouverte par la clôture (une à la fois, après la validation) : **polices du Design System** — les charger vraiment (environ 130 Ko de plus au premier écran, au-delà du budget de 500 Ko, à compenser ou à décider), ou garder les polices de l'appareil (état actuel) et corriger le jeton pour que ce soit écrit.


1. **Validation de la phase 11.** Valider, ou dire ce qu'il faut reprendre. Recommandation : valider ; tout le périmètre est prouvé (§ 7, § 8).
2. **Publication** : fusionner ou non la proposition en brouillon (§ 4, pas à pas). La V2 et le mode BATEAU restent en ligne dans les deux cas.

Questions déjà ouvertes, non bloquantes, à poser une à la fois après la validation :
- P11-Q1 : la Carte l'après-midi avant un coup de vent ;
- P11-Q2 : la bulle d'un spot groupé, ouverte en quatre touchers ;
- P11-Q3 : le déploiement du relais de la vigilance.

## 13. Prochaine phase proposée

Phase 12, avec son propre jeton : le mode BATEAU V3, d'après la liste des écarts BATEAU (19 points, dont la position automatique au mode BATEAU et les espèces calamar, dorade grise et dorade royale), puis Safari et Firefox. Le spot bateau personnel transmis par Félix le 10 déc. y est repris, hors du dépôt.

## 14. Arrêt

La phase 11 est soumise à Félix le 31 déc. 2026. Statut : **en attente de sa validation** ; rien n'est annoncé « clos ».

Aucune phase 12 ne démarre sans son jeton. Aucune fusion dans `main` sans l'accord de Félix.
