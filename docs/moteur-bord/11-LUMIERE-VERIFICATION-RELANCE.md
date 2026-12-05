# Lumière : vérification des réponses de Félix (relance de la phase 9, passe 2)

3 déc. 2026. Consigne de Félix (2 déc. 2026, 11 h 38 et 11 h 45) : « Vérifie ces conclusions et adapte ta note en conséquence », « à challenger comme tous les autres paramètres ». Textes vérifiés : `08-LUMIERE-REPONSE-FELIX.md`. Recherche faite par un agent de recherche séparé, sur les sources citées puis sur des sources primaires (études sur *Dicentrarchus labrax*, organismes publics, textes officiels). Contre-vérification par une autre passe à faire (passe 3). Rien ne change dans `src/` (PF-19).

## 1. Ce que sont vraiment les sources citées

| Source citée | Ce qu'elle est | Porte-t-elle sur l'affirmation ? |
|---|---|---|
| archimer.ifremer.fr/doc/00879/99121 | thèse de 1986 sur des **larves d'élevage** (photopériode et survie) | non |
| mdpi.com/2410-3888/11/3/183 | étude de 2026 sur la **truite arc-en-ciel** en bassin | non |
| pmc.ncbi.nlm.nih.gov/articles/PMC6581246 | Brill et al. 2019, *PLoS ONE* : électrorétinogramme de **juvéniles de bar d'écloserie** | oui, avec réserves (§ 2) |
| iovs.arvojournals.org (2381268) ; PMC8829447 | inaccessibles lors de la recherche | non établi |
| academic.oup.com/icesjms/…/fsaf190 | Edwards et al. 2025 : 130 bars adultes suivis en mer des Wadden ; migrations, fidélité estivale (79 % à moins de 10 km), résidence médiane de 136 jours | **la lumière n'y est pas étudiée** ; la marée seulement évoquée |
| blogs, vidéo, vendeur de lampes, groupe Facebook (réponse de 11 h 38) | savoir de pêcheurs | insuffisants seuls (cadrage, point 4) |

## 2. Affirmation par affirmation

| # | Affirmation | Statut | Ce que disent les sources primaires |
|---|---|---|---|
| 1 | Pic d'activité à l'aube et au crépuscule | **INFÉRÉ**, en partie contredit en milieu naturel | En bassin, rythme plastique, qui s'inverse avec la saison (diurne l'été, nocturne l'hiver ; Sánchez-Vázquez et al. 1998, rapporté par Millot et Bégout 2009) et parfois spontanément en quelques jours. En milieu naturel, plus d'activité le jour (Goossens et al. 2023, port de Zeebrugge), sans analyse séparée de l'aube ou du crépuscule. |
| 2 | Sensibilité spectrale de 530 à 600 nm | **INFÉRÉ** (la fourchette ne correspond pas aux pics mesurés) | Pigments à 389, 512 et 611 nm (380, 497 et 598 nm avec 5 % de taurine) : le pic global dépend de l'alimentation ; juvéniles d'écloserie (Brill et al. 2019). |
| 3 | « Fenêtre d'avantage visuel » du bar sur le lançon et le sprat au crépuscule | **HYPOTHÈSE** | Aucune étude comparant la vision du bar et celle de ses proies. |
| 4 | Plein soleil en eau claire : le bar quitte le bord ; ciel couvert : activité prolongée | **INFÉRÉ** (cages) | En cages en mer, évitement de la surface de 12 h à 17 h (Chen et al. 2023). Rien sur la nébulosité chez le bar sauvage. |
| 5 | Nouvelle lune : patrouille du bord ; pleine lune : prudence | **HYPOTHÈSE** | Juvéniles sauvages du golfe de Cadix : pas d'effet de la phase de lune sur l'abondance (p = 0,182), mais un régime alimentaire qui change (p = 0,021) (Rodríguez-García et al. 2024, *Fishes* 9(5):173). Aucune donnée sur les adultes au leurre. |
| 6 | Lumière artificielle : embuscade à la lisière ombre et lumière | **INFÉRÉ** (autres espèces) | Prédation plus forte sous éclairage artificiel que dans la nuit noire, espèces non nommées sous un quai (Bolton et al. 2017). Aucune étude sur *D. labrax*. |
| 7 | Turbidité et écume font « couvercle » ; marée montante à l'aube = pic de capturabilité | **HYPOTHÈSE** | Source citée hors sujet (§ 1). Aucune donnée de capturabilité trouvée. |
| 8 | « En France, l'usage d'une source lumineuse pour attirer le poisson est interdit » | **EN PARTIE VÉRIFIÉ** | Chasse sous-marine : foyer lumineux interdit partout (Code rural et de la pêche maritime, art. R921-90 à R921-92, repris par la DIRM Nord Atlantique-Manche Ouest, 2024, et mer.gouv.fr). Pêche à la ligne du bord ou en bateau : **pas d'interdiction nationale trouvée** ; interdiction régionale signalée par la DIRM NAMO (synthèse d'avril 2024 : « Interdiction de pêcher avec un dispositif lumineux »), qui renvoie au décret du 4 juillet 1853 (Bretagne : art. 204, quartier de Brest, et 211, Lorient ; Pays de la Loire : art. 56 et 57, Lorient et Rochefort). Texte de 1853 et article R921-92 sur Légifrance non lus directement : à confirmer. |

## 3. Conséquences pour le moteur (AP-06 bis)

**Décision de Félix (3 déc. 2026, 14 h 22)** : « Peut être 15 points au départ ». La lumière pèse 15 points sur 100 au départ (au lieu de 25, et des 5 recommandés), poids affiné ensuite par les sorties. Ce qui suit était la recommandation soumise ; le reste (Confiance, lune, nuages) s'applique tel quel.


- Les réponses de Félix ne changent pas la conclusion de la recherche du 2 déc. (`08-LUMIERE-PHASE-9.md`) : **aucun effet de la lumière sur les prises du bar sauvage n'est démontré** ; le seul effet établi est un cycle jour-nuit, plastique selon le lieu et la saison.
- La recommandation (b) tenait au moment de la vérification (avant la décision de 14 h 22, qui fixe 15 points) : lumière ramenée à 5 points sur 100, en fonction continue de la hauteur du soleil, sans effet de la nébulosité ni de la lune sur la Favorabilité. Ces effets, et la turbidité, l'écume et la lumière artificielle, restent des hypothèses : elles **baissent la Confiance**, jamais ne montent la Favorabilité (cadrage, point 4).
- Piste présentée avec D3 (`10-EXAMEN-PROPOSITION-GEMINI.md`), **acceptée par Félix le 3 déc. 2026 (17 h 58), avec un faible poids** : le signe du léger bonus de lumière basse pourrait dépendre de la saison (rythme nocturne l'hiver en bassin). Faible poids, Confiance basse, à trancher par les sorties.
- Conseil de leurres : la couleur selon la lumière reste un conseil générique (savoir de pêcheurs, N3 à N4), jamais un facteur de la note.
- Libellé réglementaire : la fiche ne dit pas « interdit en France » ; elle dit, pour la chasse sous-marine, « foyer lumineux interdit », et pour la pêche à la ligne, « dispositif lumineux interdit en Bretagne et Pays de la Loire selon la DIRM NAMO ; vérifier la règle locale » (texte à confirmer).

## 4. Sources lues

- Brill et al. 2019 : https://pmc.ncbi.nlm.nih.gov/articles/PMC6581246/
- Millot et Bégout 2009 : https://archimer.ifremer.fr/doc/00000/6874/6063.pdf
- Goossens et al. 2023 : https://www.vliz.be/imisdocs/publications/392799.pdf
- Chen et al. 2023 : https://www.frontiersin.org/journals/marine-science/articles/10.3389/fmars.2023.1168953/full
- Rodríguez-García et al. 2024 : https://www.mdpi.com/2410-3888/9/5/173
- Bolton et al. 2017 : https://pubmed.ncbi.nlm.nih.gov/27780095/
- Edwards et al. 2025 : https://academic.oup.com/icesjms/article/82/10/fsaf190/8301210
- Cerqueira 1986 : https://archimer.ifremer.fr/doc/00879/99121/
- Liu et al. 2026 (truite) : https://www.mdpi.com/2410-3888/11/3/183
- Réglementation : mer.gouv.fr (pêche de loisir) ; synthèses de la DIRM NAMO (2024) et de la préfecture de Vendée (2020) ; Légifrance non accessible depuis la recherche.
