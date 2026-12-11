# Facteurs du moteur BORD et leurs poids théoriques

2 déc. 2026, phase 9. Demandé par Félix (AP-01, 2 déc. 2026) : « documenter les facteurs choisis comme pertinents et leurs poids théoriques », avec un moteur « mathématique, comme une régression linéaire », dont les poids partent de la théorie et s'affinent avec l'expérience.

Ce document est la référence courte. Le détail des variables écartées ou candidates est dans [02-VARIABLES-ET-FACTEURS.md](02-VARIABLES-ET-FACTEURS.md) ; les barèmes exacts de chaque critère sont dans `docs/SPEC-MOTEUR-BORD-V2.md` § 4. Les niveaux de preuve vont de N1 (étude scientifique) à N5 (avis de pêcheurs, sans étude).

## 1. La note aujourd'hui : une somme pondérée, multipliée par la présence

```
Favorabilité = arrondi( P × (fenêtre + coefficient + lumière + vent et mer) )
```

| Facteur | Poids théorique (points maximum sur 100) | Ce qui le fait varier | Preuve de la règle | Preuve du poids |
| --- | --- | --- | --- | --- |
| Fenêtre de marée du poste | 25 (fenêtre « prime ») ou 15 (« bonne ») en V2 ; **30 ou 18 en V3** (PT9-08, Félix, 4 déc. 2026, expérimental, HYPOTHÈSE ; épreuve V-10) ; hors fenêtre, pas de créneau | l'heure par rapport aux fenêtres de la fiche | N4 (savoir de pêcheur) : le signal de marée vu sur environ 35 % des bars marqués (de Pontual 2023) décrit un poisson au repos sur le fond, sans lien établi avec l'alimentation ni le flot (relecture de la passe 3, `12-PARAMETRES-RELANCE.md`) | N4 (estimé) |
| Coefficient | 20 en V2 ; **25 en V3** (PT9-08) | la place du coefficient dans la plage utile du poste (trapèze) ; plage INCONNUE : critère inconnu, aucune plage par défaut ; plage INFÉRÉE : note gardée, Confiance baissée (PT9-11) | N2 : le courant croît avec le coefficient (atlas de courants du SHOM, Licence Ouverte 2.0) ; aucun lien établi avec l'activité du bar ; plage du poste N4 | N4 |
| Lumière | 25 en V2 ; **15 au départ en V3** (AP-06 bis, Félix, 3 déc. 2026), les 10 points libérés allant à la marée (+5) et au coefficient (+5) (PT9-08, 4 déc. 2026) | V2 : aube et crépuscule au plus haut (25), nuit 15, jour au plus bas (5 à 11 selon le ciel et la mer) ; V3 : même ordre, ramené à 15 (aube et crépuscule 15, nuit 9, jour 3) ; de jour, valeur unique, sans bonus de ciel couvert ni de mer formée (PT9-10) ; la nuit un peu mieux notée en hiver (D3, Félix, 3 déc. 2026 ; départ proposé +3 de décembre à février, HYPOTHÈSE) | N2 : bar plus actif en lumière basse, mais en bassin et en cage (Millot et Bégout 2009, Chen 2023) ; recherche faite (AP-06, `08-LUMIERE-PHASE-9.md`) : aucun effet démontré en milieu naturel ; 5 points recommandés, 15 décidés par Félix (AP-06 bis, 3 déc. 2026, 14 h 22) ; règle V3 au niveau N4 | N4 |
| Vent et mer | 30 | force et direction par rapport à l'exposition du poste ; en V3, composante du vent perpendiculaire à la côte (vent de mer ou de terre) calculée avec l'orientation sourcée de la côte (`Spot.azimutCoteDeg`), sinon l'exposition du poste (D4, Félix, 3 déc. 2026, 17 h 59) | N2 : vent de mer modéré favorable, vent de terre défavorable de jour (pêcheurs) | N4 |
| **Présence P** (multiplicateur de 0,3 à 1) | — | la plus restrictive de la saison (mois) et de la température de l'eau ; V3 : novembre 0,85, palier bas sous 9 °C, eau au-dessus de 19 °C sans pénalité (PT9-05 à PT9-07, 4 déc. 2026) | N1 pour le cycle saisonnier et le frai ; N4 pour les valeurs mensuelles et les paliers de température | N4 |

Facteurs **écartés** de la note, faute de preuve ou de donnée : pression atmosphérique, phase de la lune, proies, fréquentation, salinité, oxygène. Les rafales ne jouent que sur la sécurité.

## 2. De la théorie à la pratique : la forme mathématique proposée

Une régression linéaire « pure » ne convient pas à un nombre de bars : il ne peut pas être négatif, il vaut souvent 0, et il varie beaucoup d'une sortie à l'autre. La forme juste est une **régression linéaire sur le logarithme du taux de prise** (modèle de comptage, Poisson puis ZINB) :

```
log(prises attendues) = log(durée de pêche) + log λ₀ + log(Favorabilité théorique / 100) + log θ_spot + Σ βₖ × écartₖ
```

- La **Favorabilité théorique** (§ 1, une somme pondérée) entre telle quelle comme point de départ fixe (« décalage ») : c'est elle qui porte les poids théoriques. Une somme ne se traduit pas exactement en poids d'un modèle logarithmique ; on ne prétend donc pas convertir 25, 20, 25 et 30 en βₖ.
- Chaque **βₖ** mesure l'**écart** à la théorie pour un facteur (par exemple « le vent compte plus que prévu »). Au départ, tous les βₖ valent 0, avec un a priori qui les retient près de 0 : la théorie seule décide.
- **Avec l'expérience**, les βₖ sont estimés sur toutes tes sorties complètes : un βₖ ne s'écarte de 0 que si tes sorties le justifient. C'est l'arbitrage voulu par Félix entre modèle théorique et modèle pratique (AE-01). Un βₖ se lit simplement : « +1 point de ce facteur = +x % de prises en plus de ce que prévoit la théorie ».
- **Par spot**, le multiplicateur θ_spot est appris sur les sorties de ce spot (note ajustée, AE-03 et AE-04). Des poids propres à un spot (par exemple l'effet du vent sur un poste exposé) ne seront estimés que lorsque ce spot aura des dizaines de sorties, et toujours rapprochés du poids général (modèle hiérarchique). Avec 5 à 40 sorties, estimer tous les poids d'un spot reviendrait à apprendre du hasard (phase 8 : sous quelques dizaines de sorties par spot, classer des spots, c'est classer du bruit).

## 3. Comment trouver les facteurs qui comptent vraiment

1. **Comparer hors échantillon** : on met de côté les sorties les plus récentes, on ajuste le modèle avec et sans un facteur, et on garde le facteur seulement s'il prédit mieux les sorties mises de côté.
2. **Lire l'intervalle de chaque poids** : un facteur dont l'intervalle contient zéro n'a pas d'effet établi ; il n'est pas montré comme tel.
3. **Régulariser** : les poids qui n'apportent rien sont tirés vers zéro (ou vers le poids théorique), pour ne pas sur-apprendre.
4. **Par zone ou par type de poste** (abri, côte ouverte) avant le spot : on regroupe les postes semblables, ce qui demande beaucoup moins de sorties par groupe.

Calendrier réaliste : rien de mesurable avant 40 sorties complètes (bredouilles comprises) ; des poids généraux fiables vers quelques centaines ; des poids propres à un spot seulement pour les spots très pratiqués.

## 4. Ce que l'application montre

Dans « Pourquoi ? », en une ligne par facteur, la règle générale puis le cas du spot : points obtenus sur le maximum, raison courte, niveau de preuve. Puis la présence P et la formule, puis la part de tes sorties dans le chiffre (théorique, mixte ou pratique).

**Relance de la phase 9, passe 3 (3 déc. 2026)** : chaque paramètre hors lumière remis en question sur ses sources, propositions P-1 à P-3 (novembre, palier bas de température, eau chaude) soumises à Félix : `12-PARAMETRES-RELANCE.md`.
