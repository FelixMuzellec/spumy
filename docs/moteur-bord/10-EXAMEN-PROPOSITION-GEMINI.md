# Examen critique de la proposition de modèle de Gemini (3 déc. 2026)

Demande de Félix (3 déc. 2026, 8 h 13) : « Pour t'aider dans la construction du moteur, je te partage la réflexion de Gemini que tu devras challenger de façon top tier et qui te permettra in fine de construire tes moteurs. » Texte de la première version : `09-PROPOSITION-GEMINI.md`. La version complétée (même message) ajoute des références, des chiffres et des formules, repris ci-dessous (§ 4 et § 6). Examen fait par Claude ; il sera complété à la relance de la phase 9 (`docs/phases/PHASE-9-RELANCE.md`, point 7).

## Verdict

C'est une proposition sérieuse. La biologie est largement juste, avec des transpositions à signaler, et les mathématiques sont correctes. Surtout, elle converge avec ce que SPUMY a déjà spécifié : modèle de comptage, effet de poste rétréci vers un a priori, effort pris en compte. Ses deux apports majeurs sont la règle des sorties suivies en direct et l'entraînement sur prévisions archivées. Elle a trois défauts pour SPUMY :
- elle suppose des centaines de sorties et plusieurs pêcheurs ;
- elle affiche une probabilité de capture et un troisième score, ce que les décisions de Félix écartent ;
- elle ignore la sécurité, qui reste hors du modèle.

## 1. Ce qui converge avec les spécifications actuelles (`docs/specifications-v3/`)

| Gemini | SPUMY aujourd'hui | Lecture |
|---|---|---|
| Prédicteur linéaire sur le logarithme du taux de capture ; contribution de chaque facteur = poids × valeur | AP-01 : moteur « comme une régression linéaire », facteurs et poids documentés, note justifiée dans l'application | Même forme ; l'additivité donne « comment chaque élément a pesé » (V3-029) |
| Binomiale négative (mélange Gamma-Poisson), effort intégré sur la durée | Méthode cible GAMM-ZINB avec offset d'effort, échelle de parcimonie Poisson, ZIP, NB, ZINB (03, ligne 21) | SPUMY va plus loin : le ZINB traite en partie l'ambiguïté du zéro |
| Ridge par blocs = effets aléatoires (Bayes empirique), nouveau spot ramené vers son biotope | θ_x a priori Gamma(b₀, b₀), b₀ = 10, rétrécissement vers le modèle (AE-03, AE-04) | Même famille ; Gemini généralise à plusieurs paramètres par spot |
| Pression atmosphérique hors du noyau | Aucune pression dans le contrat BORD ni le moteur environnemental | Accord ; à garder |
| Lune : effet de gravité déjà porté par le marnage | Pas de terme lunaire dans le contrat BORD | Accord ; la lumière lunaire reste une hypothèse (§ 4) |
| Validation chronologique, Brier, calibration | K-01 à K-03 (phase 8) | À aligner : blocs de saisons, jamais de découpage aléatoire |

## 2. Apports à intégrer (recommandés)

1. **Sorties suivies en direct.** Seules les sorties démarrées avant la première prise, d'une durée minimale, entrent dans l'apprentissage. Les saisies faites après coup restent au journal. C'est la meilleure parade connue à l'oubli des bredouilles, et elle complète les garde-fous de la phase 8 (bredouilles et durées exigées). Coût : un bouton « Démarrer ma sortie » et une prise notée en un geste, horodatée. Proposé à Félix (§ 5, D1) : **refusé le 3 déc. 2026, 17 h 53** (« Non, tout compte »).
2. **Prévisions archivées pour apprendre.** Les variables d'apprentissage doivent être les prévisions qu'on avait, pas la météo constatée après coup. Sans serveur, on peut le faire de deux façons : enregistrer avec chaque sortie la prévision utilisée à son démarrage, ou relire `historical-forecast-api.open-meteo.com`, déjà cité dans `06-DONNEES-SERVICES-STOCKAGE.md` mais réservé aux épreuves. Horizon et licence vérifiés au § 7 (licence gratuite non commerciale) ; lecture de la prévision retenue par Félix le 3 déc. 2026, 18 h 25.
3. **Fenêtre de marée propre à chaque spot.** Un terme de phase de marée commun à tous les spots s'annule entre postes de pleine mer et postes de basse mer. La phase favorable vient de la fiche du spot, puis s'affine par ses sorties. Vérifier que le contrat le dit partout.
4. **Deux mécanismes nommés.** La présence du poisson sur le spot, et son activité (attaque). C'est la grille d'explication de chaque facteur, conforme à AE-02 : la Favorabilité porte sur la présence et l'activité, pas sur la chance d'une prise avec un leurre donné.
5. **Lumière × saison.** En bassin, les bars ont inversé deux fois par an leur rythme d'alimentation : diurnes en été et à l'automne, nocturnes en hiver, de nouveau diurnes au printemps (VÉRIFIÉ, Sánchez-Vázquez et al. 1998). Pour des bars sauvages de l'Atlantique, la transposition est INFÉRÉE. Candidat sérieux pour AP-06 bis, avec une Confiance basse tant que les sorties ne le confirment pas.
6. **Vent rapporté à la côte.** La composante du vent perpendiculaire à l'orientation de la côte (vent de mer ou de terre) demande l'azimut de chaque spot. C'est une donnée de fiche à créer, jamais devinée.
7. **Termes en cloche orthogonalisés.** Pour la température, la houle et le courant, la courbure doit être découplée de la pente. La formule est correcte. Les splines pénalisées du GAMM cible font la même chose en plus souple.

## 3. Ce qui ne convient pas à SPUMY, et l'alternative

| Point de Gemini | Pourquoi pas tel quel | Alternative |
|---|---|---|
| « Phase 0 » : aucune note tant qu'il n'y a pas 150 à 200 sorties minoritaires | Contraire à AP-01 et AE-04 (note théorique au départ, puis mélange). Un poids théorique sourcé n'est pas une invention : c'est un a priori, ce que Gemini admet lui-même (« priors faiblement informatifs ») | Note du modèle théorique dès le premier jour, Confiance basse, poids et sources dans le README |
| Score de « chance absolue » (« 58 % de toucher un bar en 2 h ») | AE-02 (« je ne calcule pas la chance de prendre un bar ») ; une probabilité affichée exige une calibration mesurée, impossible sans données | Ni calculée en production ni affichée (AE-02 (a), approuvée le 2 déc. 2026) ; objet d'étude seulement, jamais affichée avant une calibration validée |
| Troisième score, « opportunité saisonnière » | Deux scores seulement (V3-006) | Au plus une phrase dans le détail (« parmi les meilleurs jours de la saison pour ce spot »), si l'archive le permet ; option, pas score |
| Seuils EPV de 10 à 15 par paramètre | Règle empirique, jugée insuffisante seule (van Smeden et al. 2019 ; Riley et al. 2020) ; un pêcheur seul n'atteindra pas 150 sorties minoritaires avant des années | Poids environnementaux théoriques gardés ; on n'apprend que peu de paramètres par spot, rétrécis ; critères de taille de Riley pour décider d'en libérer d'autres |
| Effet pêcheur, pondération 1/m, erreurs groupées | Un seul pêcheur, sans serveur (V3-013) ; sorties importées tenues à part (décision du 27 nov.) | Inutile aujourd'hui ; à revoir seulement si le partage est un jour compté |
| API Météo-France, Copernicus, Shom SPM | Clé, compte ou abonnement : aucun secret possible dans une application sans serveur ; Shom SPM payant | Open-Meteo (déjà en place) ; Hub'Eau, sans clé, à étudier pour les spots d'estuaire ; Shom REFMAR à vérifier |
| Score sans sécurité | La sécurité ne se compense jamais (AP-09, PF-36) | Règles de sécurité d'abord, hors modèle ; la houle « en cloche » ne joue que sur la Favorabilité |
| Modèle centré sur le bord | BATEAU a son propre modèle et une note sur 100 (AE-06) | Même méthode, modèle séparé |

## 4. Affirmations à vérifier ou à corriger

- **Lune** : pas d'effet de la phase de lune sur l'abondance des juvéniles de *D. labrax* (p = 0,182), mais un régime alimentaire qui change (p = 0,021) (VÉRIFIÉ, Rodríguez-García et al. 2024, *Fishes* 9(5):173). Mais la source porte sur des juvéniles (classes 1+ et 2+, 23 cm en moyenne), pris à la senne de plage dans le golfe de Cadix. Ce n'est pas une preuve d'absence chez des adultes pêchés au leurre en Bretagne. Lumière lunaire : HYPOTHÈSE, qui pèse sur la Confiance et non sur la note. Elle contredit en partie la réponse de Félix sur la pleine lune, à trancher par les sorties.
- **Hypoxie** : le seuil de « 7,4 mg/L » de la première version est faux, car c'est presque la saturation. La version complétée cite 3,2 et 4,5 mg/L chez des juvéniles en bassin (Pichavant et al. 2001), à vérifier.
- **Température** : l'optimum de 20 à 24 °C vient de l'élevage. L'eau de Bretagne et du Cotentin reste en dessous : dans la plage utile, l'effet est surtout croissant. La courbure serait mal estimée ; la borne froide compte davantage. L'attribution « SMR et AMR croissent jusqu'à 24 °C » à Claireaux et al. 2006 est à vérifier : cet article porte sur la vitesse de nage et le coût du transport chez des juvéniles.
- **BARGIP** (1 220 marques, 482 récupérées, 39,5 %), retour dans un rayon de 50 km, domaines vitaux de moins de 4,7 km² : à vérifier dans de Pontual et al. 2019 et 2023.
- **Prés salés du Mont-Saint-Michel** (8,1 % de la masse par marée ; estomacs pleins de 67,4 % à 98,6 %) : il s'agit de bars de l'année (Laffaille et al. 2001), à ne pas transposer tel quel aux adultes.
- **Marées vertes** (aucun poisson pris au-delà de 0,35 kg/m², baie de Saint-Brieuc) : nourriceries de juvéniles (Le Luherne et al. 2017). Pertinent comme exclusion locale, à vérifier.
- **Pression** : l'argument physique est solide (10 hPa ≈ 10 cm d'eau). L'étude sur la perchaude citée en appui est une source faible (revue étudiante), sans incidence sur la conclusion.
- **Masque terre-mer** : le paramètre `cell_selection=sea` d'Open-Meteo est à vérifier dans la documentation, puis à adopter pour les spots dont le point tombe à terre.

## 5. Points à présenter à Félix (relance du 6 déc.)

Chaque point est présenté avec son contexte, son enjeu, la recommandation et les risques, et un lien vers ce document.
- **D1, apprentissage sur les seules sorties suivies en direct.** **Refusé par Félix** (3 déc. 2026, 17 h 53 : « Non, tout compte »). Recommandé à l'origine. Enjeu : des poids sans biais de bredouilles oubliées. Risque : apprentissage plus lent, et les saisies faites après coup ne comptent pas.
- **D2, probabilité de capture interne seulement.** **Sans objet** : AE-02 (a), approuvée le 2 déc. 2026, va plus loin (ni calculée en production, ni affichée tant qu'AE-01 n'est pas activé) ; rien à demander (passe 2). Recommandé, dans la ligne d'AE-02. Enjeu : aucun chiffre trompeur à l'écran. Risque : aucun pour l'utilisateur.
- **D3, lumière × saison** — **accepté par Félix** (3 déc. 2026, 17 h 58 : « Oui, avec un faible poids ») (bars plus nocturnes en hiver) comme a priori de faible poids. Recommandé si la revue de la lumière le confirme. Risque : transposition d'un résultat obtenu en bassin.
- **D4, vent rapporté à la côte** — **accepté par Félix** (3 déc. 2026, 17 h 59), qui demande l'azimut de chaque spot. Recommandé. Coût : une donnée par fiche, sourcée.

## 6. Références citées par Gemini (à vérifier une à une à la relance)

Biologie : de Pontual et al. 2019 (ICES JMS 76(2):501-515) et 2023 (ICES JMS 80(6):1606-1618, pages corrigées au § 7) ; Claireaux, Couturier, Groison 2006 (J Exp Biol 209:3420-3428) ; Stoner 2004 (J Fish Biol 65:1445-1471) ; Sánchez-Vázquez et al. 1998 (Chronobiol Int 15(6):607-622, VÉRIFIÉ) et 1995 (J Biol Rhythms) ; Cerezo Valverde et al. 2005 (Physiol Behav 85(4):394-403) ; Laffaille et al. 2001 (Estuaries 24:116-125) ; Stamp 2021 (thèse, Plymouth) ; Rodríguez-García et al. 2024 (Fishes 9(5):173, VÉRIFIÉ) ; Pichavant et al. 2001 (J Fish Biol 59(4):875-883) ; Le Luherne et al. 2017 (PLoS ONE 12(1):e0170110) ; Montgomery et al. 2021 (bioRxiv) et PMC9374223 (2022) ; Pickett et Pawson 1994 ; VanderWeyst 2014 (Bemidji State).
Statistique : Hilbe 2011 ; Peduzzi et al. 1996 (J Clin Epidemiol 49(12):1373-1379) ; MacKenzie et al. 2002 (Ecology 83(8):2248-2255) ; Brier 1950 ; Cameron et Miller 2015 ; Harrell 2015. Ajoutées par Claude : van Smeden et al. 2019 (Stat Methods Med Res) ; Riley et al. 2020 (BMJ 368:m441).
Données : Météo-France AROME et ARPEGE (data.gouv.fr) ; Copernicus Marine IBI_ANALYSISFORECAST_PHY_005_001 ; Shom SPM, API et REFMAR ; api-maree.fr ; Hub'Eau Hydrométrie v2 ; Open-Meteo Marine.

## 7. Vérification des références et des chiffres (relance, passe 2, 3 déc. 2026)

Faite par un agent de recherche séparé, sources lues (Archimer, éditeurs, PMC, documentations officielles) ; contre-vérification par une autre passe à faire (passe 3). Les § 4 et § 6 ci-dessus sont à lire avec ces corrections.

| Point | Verdict | Correction ou précision |
|---|---|---|
| BARGIP : 1 220 marques, 482 récupérées (39,5 %), rayon de 50 km | VÉRIFIÉ, **mal attribué** | Ces chiffres sont dans de Pontual et al. **2023**, ICES JMS 80(6):**1606-1618** (pages corrigées). L'article de 2019 (76(2):501-515) porte sur 246 marques en Iroise (14,6 % de retour). |
| « Domaines vitaux de moins de 4,7 km² » | **NON TROUVÉ** | Absent de l'article de 2023 (« 4,7 % » y désigne une part de poissons entrés dans un panache de centrale). À retirer ; pour la résidence, citer Stamp 2021 (qualitatif) ou Edwards et al. 2025 (79 % à moins de 10 km l'été). |
| Pichavant et al. 2001 : 3,2 et 4,5 mg/L | CORRIGÉ | Ce sont les **niveaux testés** en hypoxie chronique (juvéniles de bar et de turbot, 22 °C), pas des seuils ; 7,4 mg/L est la normoxie témoin. Ingestion 1,5 à 1,7 fois plus faible à 3,2 mg/L. |
| Claireaux et al. 2006 : SMR et AMR croissent jusqu'à 24 °C | VÉRIFIÉ | Plateau au-delà ; l'optimum se lit **22 à 24 °C** (vitesse de nage maximale), pas 20 à 24 °C. |
| Laffaille et al. 2001 : 8,1 % de la masse par marée ; estomacs pleins de 67,4 à 98,6 % | EN PARTIE VÉRIFIÉ | Résumé : « au moins 8 % » du poids, bars du **groupe 0** ; 8,1 % et 67,4 à 98,6 % non vérifiables (texte intégral inaccessible). |
| Le Luherne et al. 2017 : aucun poisson au-delà de 0,35 kg/m² | VÉRIFIÉ | Juvéniles, un seul site touché en baie de Saint-Brieuc : constat local, pas une règle. |
| Sánchez-Vázquez et al. 1995 | VÉRIFIÉ | *J Biol Rhythms* 10(3):256-266 ; alimentation de jour comme de nuit (« dual phasing »). |
| Cerezo Valverde et al. 2005 | **NON TROUVÉ** | L'auteur travaille sur le poulpe ; à retirer. |
| Montgomery et al. 2021 ; PMC9374223 | **MAL ATTRIBUÉ** | PMC9374223 existe et porte sur le bar : Stavrakidis-Zachou et al. 2022, *PLoS ONE* 17(8):e0272510 (juvéniles acclimatés à de fortes températures) ; citer sous ce nom. « Montgomery et al. 2021 » : non vérifiable, à retirer (relecture indépendante, passe 2). |
| VanderWeyst 2014 | VÉRIFIÉ, portée nulle | Rapport d'étudiant ; effet **nul** de la pression sur la perchaude en laboratoire : n'appuie aucun effet barométrique (la conclusion « pression hors du noyau » tient par l'argument physique). |
| Stoner 2004 ; Stamp 2021 ; Pickett et Pawson 1994 | VÉRIFIÉ (Stoner : titre seul) | — |
| Peduzzi 1996 ; MacKenzie 2002 ; van Smeden 2019 ; Riley 2020 ; Brier 1950 (*Mon. Wea. Rev.* 78:1-3) ; Hilbe 2011 ; Harrell 2015 | VÉRIFIÉ | — |
| « Cameron et Miller 2015 » | CORRIGÉ | Pour les modèles de comptage : Cameron et **Trivedi** 2013, *Regression Analysis of Count Data*, 2ᵉ éd. (Cameron et Miller 2015 porte sur les erreurs-types groupées). |
| Open-Meteo `cell_selection` | VÉRIFIÉ | Valeurs `land`, `sea`, `nearest` ; défaut `land` sur l'API de prévision ; la documentation Marine se contredit sur le défaut : passer `sea` explicitement. « Précision limitée en zone côtière ». |
| Open-Meteo Historical Forecast | VÉRIFIÉ | Couverture depuis 2021 ou 2022 selon le modèle (AROME France HD : 13 nov. 2022 ; **AROME France, hors HD, seulement depuis le 2 janv. 2024** ; GFS : 23 mars 2021 ; IFS HRES : 1er janv. 2017), d'après https://open-meteo.com/en/docs/historical-forecast-api (contre-vérifié en passe 3, 3 déc. 2026). Licence et gratuité : https://open-meteo.com/en/terms. Licence CC BY 4.0, attribution obligatoire. Gratuit pour un usage non commercial (moins de 10 000 appels par jour) ; **une application avec abonnement ou publicité est commerciale** et doit prendre un plan payant. |
| Hub'Eau hydrométrie v2 | VÉRIFIÉ | Sans clé, Licence Ouverte 2.0. |
| Shom REFMAR | VÉRIFIÉ, nuance | Observations libres (Etalab 2.0, citation obligatoire) ; **les prédictions de marée de data.shom.fr demandent une clé ou un abonnement**. |
| Copernicus Marine IBI_ANALYSISFORECAST_PHY_005_001 | VÉRIFIÉ | Compte gratuit obligatoire : incompatible avec une application sans secret (CLAUDE.md « Aucun secret dans le dépôt » ; V3-011 : une clé ne vit que dans un relais) sans relais. |

**Effet sur l'examen.** Le verdict ne change pas. Une référence de Gemini est introuvable (Cerezo Valverde 2005), une autre est mal attribuée (PMC9374223, en réalité Stavrakidis-Zachou et al. 2022) ; trois chiffres sont mal attribués ou mal lus. Cela confirme qu'aucun chiffre de la proposition n'entre dans le moteur sans sa source lue. Point nouveau pour Félix (avec D1 à D4) : la licence d'Open-Meteo, gratuite seulement pour un usage non commercial.
