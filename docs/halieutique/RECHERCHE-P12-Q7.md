# Recherche P12-Q7 — calamar, dorade grise, dorade royale : critères possibles d'une Favorabilité

Décision de Félix (1er janv. 2027, 17 h 29, `docs/DECISIONS_LOG.md`) : les trois espèces restent **sans note** ; Claude cherche des données de l'Ifremer ou d'autres sources crédibles ; les critères trouvés sont **proposés** à Félix, et aucune note n'est calculée avant sa décision.

Première passe : session 7 de la phase 12 (1er janv. 2027). Marques : `VÉRIFIÉ` = phrase lue mot pour mot dans la source ; `INFÉRÉ` = lu dans un résumé de la page, à relire mot pour mot avant tout usage ; `INCONNU` = cherché, non trouvé.

## Sources lues

| N° | Source | Éditeur | Espèces |
| --- | --- | --- | --- |
| S1 | Marcout, Foucher, Pierce, Robin, « Impact of environmental conditions on English Channel long-finned squid (*Loligo* spp.) recruitment strength and spatial location », *Frontiers in Marine Science* 11:1433071, 13 août 2024 ([lien](https://www.frontiersin.org/articles/10.3389/fmars.2024.1433071/full)) | Frontiers (Ifremer et université de Caen parmi les auteurs) | calmars |
| S2 | Mahé, Delpech, Carpentier, « Synthèse bibliographique des principales espèces de Manche orientale et du golfe de Gascogne », 2006 ([lien](https://archimer.ifremer.fr/doc/00000/6643/5840.pdf)) | Ifremer (Archimer) | calmars, dorade grise |
| S3 | J.-P. Robin, « Les calmars ne sont pas des poissons… », 2017 ([lien](https://www.oceano.org/wp-content/uploads/2020/02/89_Calmar_Robin.pdf)) | Institut océanographique | calmars |
| S4 | S. Avignon, thèse « Impact de l'évolution spatio-temporelle de la limite septentrionale de répartition sur des traits de vie chez la daurade royale *Sparus aurata* », 2017 ([lien](https://borea.mnhn.fr/sites/default/files/th%C3%A8se_VA_AVIGNON_Solene_06072017.2.pdf)) | Muséum national d'Histoire naturelle | dorade royale |
| S5 | Avignon et al., *Aquatic Living Resources* 30 (2017) 1 ([lien](https://www.alr-journal.org/articles/alr/abs/2017/01/alr160094/alr160094.html)) | EDP Sciences | dorade royale |

## Ce qui est trouvé

### Calmar (*Loligo vulgaris*, *L. forbesii*)

- Profondeur de ponte : *L. vulgaris* « mostly in water depths of under 50 m » ; *L. forbesii* « usually between 10 and 150 m » — S1, `VÉRIFIÉ`.
- Saison en Manche : ponte « around April » pour *L. vulgaris* ; recrues « from September onwards », plus de 80 % en novembre — S1, `VÉRIFIÉ`. Recrutement en fin d'été et début d'automne — S2, `INFÉRÉ`.
- Cycle d'un an, sans recouvrement des cohortes — S3, `VÉRIFIÉ` ; recrutement lié à la température — S3, `INFÉRÉ` (paraphrase ; aucun seuil).
- Température : incubation des œufs de *L. vulgaris* 45 à 70 jours à 12–14 °C — S1, `VÉRIFIÉ` (c'est une durée de développement, pas un seuil de présence ni de prise).
- Heure, marée, turbidité, lumière : `INCONNU` (non trouvés dans ces sources).
- Indépendance : S1 et S3 partagent un auteur (J.-P. Robin) ; S2 (Ifremer) est l'éditeur indépendant, mais sa fiche n'est lue qu'en résumé : deux éditeurs indépendants **pas encore atteints** pour un fait vérifié mot pour mot.

### Dorade grise (*Spondyliosoma cantharus*)

- Fonds rocheux ou sableux, de la surface à 100 m — S2, `INFÉRÉ`.
- Absente de Manche orientale de janvier à avril ; ponte en avril au large de la côte nord de la Bretagne ; nids sur gravier fin vers 20–30 m en Manche ; progression au printemps liée à l'isotherme de 9 °C — S2, `INFÉRÉ`.
- Heure, marée, turbidité, lumière : `INCONNU`.
- Une seule source (un seul éditeur) : insuffisant au regard de la règle « deux éditeurs indépendants ».

### Dorade royale (*Sparus aurata*)

- Abondance récemment en hausse sur les côtes de Bretagne, limite nord en extension — S5, `VÉRIFIÉ`.
- Juvéniles vers 30 m, adultes jusqu'à 150 m ; fonds sableux et rocheux, herbiers ; juvéniles en lagunes et estuaires du printemps à l'hiver ; ponte de l'automne à la fin de l'hiver dans le golfe de Gascogne — S4, `INFÉRÉ`.
- Heure, marée, turbidité, lumière : `INCONNU`.
- Indépendance : S4 et S5 ont la même autrice (S. Avignon) : une seule équipe, pas deux éditeurs indépendants.

## Critères qui pourraient être proposés à Félix (aucun n'est appliqué)

Ce sont des pistes à décider ; aucun poids n'est donné par une source, et SPUMY n'en invente pas.

1. **Saison → présence, pas un critère** : depuis PT9-10 (Félix, 4 déc. 2026, `docs/SPEC-MOTEUR-BATEAU.md`), la saison n'agit que par la présence (0,3 à 1), jamais comme critère de la note. La saison écrite pour le calmar (S1) irait donc dans sa présence ; pour les deux dorades, à confirmer par une seconde source. En faire un critère serait un **changement d'un point validé**, à présenter comme tel.
2. **Profondeur de la zone** (les trois) : bornes écrites (S1 ; S2 et S4 à relire).
3. **Température de l'eau** (dorade grise, dorade royale) : aucun seuil de prise ; l'isotherme de 9 °C de la dorade grise (S2, à relire) décrit sa migration de printemps, donc sa présence (PT9-10), pas un critère de la note.
4. **Nature du fond** (dorades) : roche et sable, herbiers (S2, S4, à relire).

**Reste à faire** (phase 12) : relire mot pour mot les fiches calmar et griset de S2 et les chapitres de S4 ; chercher une seconde source pour la dorade grise (Ifremer « Fiches espèces », MarLIN déjà cité dans `data/knowledge/bateau.json`) ; puis poser la question à Félix avec ces pistes. Jusqu'à sa décision, `tests/bateau-v3.mjs` (P12-E02) garantit qu'aucune des trois espèces n'est notée.

**Seconde passe, session 9 (2 janv. 2027)** : S2 et S4 de nouveau non ouverts (accord de lecture des deux sites demandé en session planifiée, sans réponse) ; dit à Félix le 2 janv. 2027 (session 9), avec deux voies : les PDF transmis en session, ou les deux sites autorisés. Aucune espèce notée d'ici là.

**Félix, 2 janv. 2027, 10 h 52** (journal) : lecture d'archimer.ifremer.fr et de borea.mnhn.fr autorisée ; seconde passe à refaire dans une prochaine session.

**Seconde passe, session 10 (2 janv. 2027, 11 h 31)** : S2 et S4 de nouveau non lus : malgré l’accord de Félix (10 h 52), la lecture de ces deux sites demande une approbation en direct que la session planifiée ne peut pas donner ; à faire avec Félix présent, ou avec les PDF transmis. Aucune note, aucune espèce changée.

## Seconde passe, lue mot pour mot (session 10, 2 janv. 2027, vers 15 h 10, Félix présent)

S2 et S4 lus (réponse HTTP 200). Citations mot pour mot ; pages d'après les repères imprimés de l'extrait (à une page près, `INFÉRÉ`).

**S2 (Ifremer, Mahé, Delpech, Carpentier 2006)**
- Calmar commun : « L’encornet commun vit entre 0 et 500 m de profondeur avec de plus fortes abondances entre 20 et 50 m » (p. 31) — `VÉRIFIÉ`.
- « Le recrutement intervient en Manche à la fin de l’été, début de l'automne (septembre-octobre) » (p. 32) — `VÉRIFIÉ` ; rejoint S1 (recrues « from September onwards ») : **deux éditeurs indépendants** (Frontiers, Ifremer) pour la saison du recrutement.
- Ponte de décembre à avril : « dans les eaux galiciennes » (p. 32) — hors de la zone, non repris.
- Encornet veiné : « présent sur des fonds de 50m et moins en Manche » (p. 33) ; « dans le golfe de Gascogne, […] surtout au delà de l’isobathe des 50 m » (p. 33) — `VÉRIFIÉ`.
- Nature du fond des calmars : non écrite — `INCONNU`.
- Dorade grise : « Il vit au dessus des fonds rocheux ou sableux de la surface à 100 m de profondeur » (p. 37) — `VÉRIFIÉ` (un seul éditeur).
- Migration liée à l'isotherme de 9 °C (p. 36) : présentée par la source comme une hypothèse (Soletchnik 1981) — `HYPOTHÈSE` ; présence seulement (PT9-10), jamais un critère.
- Ponte « essentiellement au printemps » ; « mai-juin dans le golfe de Gascogne » ; nids sur « des fonds de graviers fins dans les eaux côtières entre 20 et 30 m de profondeur en Manche » (p. 38) — `VÉRIFIÉ`.

**S4 (thèse S. Avignon, MNHN, 2017)**
- « Les juvéniles fréquentent communément des profondeurs d’environ 30 m et les adultes peuvent descendre jusqu’à 150 m » ; « dans les herbiers, les fonds sableux et rocheux » (p. 23) — `VÉRIFIÉ` (accents de l'extrait corrigés).
- Juvéniles en étangs littoraux et estuaires au printemps, retour en mer en hiver (p. 24) — `VÉRIFIÉ`.
- Golfe de Gascogne : reproduction de l'automne à la fin de l'hiver, « peu de données » (p. 25) — `INFÉRÉ` par la source elle-même (conditionnel).
- Seuils de température : seulement méditerranéens ou d'expérience (p. 31, p. 45), non repris — `INCONNU` pour la Bretagne.
- Marée, lumière, heure des repas : rien dans les pages lues — `INCONNU`. Chapitres après la p. 35 non lus mot pour mot.

**Bilan** : aucune source ne donne un poids ; l'heure, la marée et la lumière restent `INCONNU` pour les trois espèces. Seuls la profondeur et le fond sont écrits. Deux éditeurs indépendants : calmar (S1, S2) pour la profondeur et la saison ; dorade grise et dorade royale, un seul éditeur chacune. Aucune note n'est donnée avant la décision de Félix.
