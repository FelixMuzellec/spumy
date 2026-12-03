# La lumière et le bar : recherche de la phase 9 (AP-06)

2 déc. 2026. Demande de Félix (AP-06, 2 déc. 2026) : « Fais plus de recherche sur le sujet. Revoir l'impact réel dans le moteur suite à ces recherches. Si tu n'es pas confiant concernant l'impact de la lumière d'un spot, alors la note de confiance est impactée. »

Recherche faite le 2 déc. 2026 par un agent de recherche séparé, sur des sources publiques lues (liste au § 4). Statut de la proposition : **décidée par Félix le 3 déc. 2026, 14 h 22** (« Peut être 15 points au départ » : 15 points, ni les 25 de la V2 ni les 5 recommandés ; D3 ajouté le 3 déc. à 17 h 58 ; `11-LUMIERE-VERIFICATION-RELANCE.md`) ; rien ne change dans `src/` (PF-19).

## 1. Ce que dit la règle actuelle

Le critère « lumière » vaut **25 points sur 100**, autant que la fenêtre de marée. L'aube et le crépuscule ont le maximum ; le plein jour, 5 à 11 points selon le ciel et la mer. La règle source (`lumiere-basse`, `data/knowledge/bar-bord.json`) est notée N2, mais elle repose sur des études **en bassin et en cage** seulement (Millot et Bégout 2009 ; Chen 2023).

## 2. Ce que montrent les études en milieu naturel

| Étude | Ce qu'elle a mesuré | Résultat sur la lumière | Niveau |
| --- | --- | --- | --- |
| Goossens et al. 2023, « Fisheries measures protect European seabass groups with distinct habitat use differently », *ICES Journal of Marine Science* 80 : 1899-1910 | 63 bars sauvages marqués, 57 détectés, télémétrie (pression et accélération), port de Zeebrugge | « seabass were significantly more active during the day » : résultat obtenu en comparant deux zones du port (Vandamme et Boudewijn), pas un test général jour-nuit ; seulement deux classes, jour et nuit (lever et coucher du soleil), sans aube ni crépuscule (vérifié dans le texte le 2 déc. 2026) | N1, portée limitée |
| Heerah et al. 2017, *Movement Ecology* 5:20 | 40 bars, marques archives, environ un an (Capbreton, La Turballe, Saint-Quay, Dunkerque) | plus profonds le jour dans leurs phases actives (surtout l'hiver) ; près des côtes en été, peu d'écart jour-nuit et un **signal de marée net** | N1 |
| Quayle et al. 2009 (Springer) | 11 marques archives, mer du Nord et Manche | seuls 2 bars montrent un rythme jour-nuit | N1, anecdotique |
| Maes et al. 1999, *Journal of Fish Biology* 54 : 1329-1333 | jeunes bars, estuaire très turbide de l'Escaut, novembre | même abondance de jour et de nuit | N1, limité |
| Bégout Anras et al. 1997 ; Millot et Bégout 2009 ; Chen 2023 et 2025 | bassins, marais endigué, cages | rythmes qui changent selon le groupe et s'inversent d'eux-mêmes ; plus profonds en plein soleil de midi | N2 |

**Conclusions.**
- **Établi en milieu naturel** : un rythme vertical jour-nuit (plus profond le jour) ; plus d'activité le jour dans deux zones d'un port belge (portée limitée) ; près des côtes l'été, la marée structure davantage le comportement que la lumière.
- **Non établi** : un pic d'alimentation ou de touches à l'aube ou au crépuscule ; un lien entre l'heure et les prises ; un effet de la nébulosité, de la turbidité ou de la lune.
- La règle « le bar mord davantage en lumière basse » relève au mieux du savoir de pêcheurs (N3 à N4). **La seule mesure d'activité jour-nuit trouvée en milieu naturel va plutôt dans l'autre sens**, avec une portée limitée (un port, deux zones), et activité et prise ne sont pas la même chose.

## 3. AP-06 bis — proposition pour le moteur (décidée le 3 déc. 2026 : 15 points au départ)

| Option | Effet |
| --- | --- |
| (a) Statu quo : classes V2, 25 points | un quart de la note repose sur une règle qu'aucune étude de terrain ne soutient |
| (b) **Lumière ramenée à 5 points sur 100**, en fonction continue de la hauteur du soleil (léger bonus du crépuscule civil au soleil bas, de −6° à +10°), sans pénalité la nuit ; les 20 points libérés sont répartis entre la fenêtre de marée et le coefficient, dont les règles sont mieux étayées (N2 ; leurs poids restent N4) ; nébulosité et lune sans effet sur la note | la note ne fait plus de saut à l'aube ; la marée pèse davantage, comme le montrent les études |
| (c) Lumière retirée de la note, affichée en information | plus de bonus du tout, alors que le savoir de pêcheurs n'est pas contredit pour les touches |

**Recommandée : (b).** C'est la seule option qui suit les preuves sans jeter le savoir de pêcheurs. La répartition exacte des 20 points (par exemple marée 35, coefficient 30) est à éprouver sur les journées archivées en phase 10 avant toute mise en ligne, et le journal dira ensuite si la lumière mérite plus ou moins (régression, `FACTEURS-ET-POIDS.md`).

**Confiance** (demande de Félix) : la règle de lumière passe au niveau N4, ce qui limite la dimension « preuves des règles » ; à l'écran, la fiche dit : « l'effet de la lumière sur le bar sauvage n'est pas démontré en milieu naturel ». La Confiance ne change jamais le rang.

**Changement d'un point validé** : la structure des points (V2, reprise en AP-02) change. C'est présenté comme un changement, avec son impact, et non appliqué.

## 4. Sources lues

- Goossens et al. 2023 : https://www.vliz.be/imisdocs/publications/392799.pdf
- Heerah et al. 2017 : https://link.springer.com/10.1186/s40462-017-0111-3
- Quayle et al. 2009 : https://www.cefas.co.uk/data-and-publications/publications/list/publication-abstract/?id=15819
- Bégout Anras et al. 1997 : https://www.vliz.be/imisdocs/publications/ocrd/121102.pdf
- Millot et Bégout 2009 : https://archimer.ifremer.fr/doc/00000/6874/6063.pdf
- Chen et al. 2023 : https://www.frontiersin.org/journals/marine-science/articles/10.3389/fmars.2023.1168953/full ; 2025 : https://www.frontiersin.org/journals/marine-science/articles/10.3389/fmars.2024.1497336/full
- Maes et al. 1999 : https://www.vliz.be/imisdocs/publications/ocrd/238057.pdf
- Consultées sans résultat sur la lumière : Goossens et al. 2024 ; de Pontual et al. 2019 (résumé) et 2023 ; Wright et al. 2024 ; Doyle et al. 2017 ; Spitz et al. 2013 ; Inland Fisheries Ireland, données des pêcheurs 2018-2020 ; rapport « All About The Bass » 2025 ; Pita et Fernández-Márquez 2014.
