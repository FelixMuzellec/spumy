# Phase 12 — écarts à montrer à Félix (préparé en session 8, 2 janv. 2027)

Préparation de l'envoi de la session 18 (calendrier du 31 déc. 2026). Rien n'est décidé ici : chaque point est un écart constaté entre les écrans
réels et le prototype validé ou le Design System, avec ses captures (heure fixée, services simulés, fond de carte uni de l'environnement d'essai),
une recommandation et ses risques. Source des écarts d'écran : `data/specifications-v3/ecarts-ecrans-phase-12.json` (numéros de ce registre).
Captures : `docs/rapports/v3/captures-phase-12/` (téléphone 390 px et ordinateur 1 280 px, clair et foncé ; `proto-*` : prototype validé).

## Écarts d'écran corrigés en session 8 (pour information)

- n° 6, fiche de zone BATEAU : le tableau « Mer et vent sur 7 jours » qui dépasse le dit en mots et par une ombre (`v3-bateau-zone-390-clair.jpg`).
- n° 7, Carte et Météo BATEAU : marques en losange, leur nom écrit partout, posé du côté libre ; la grille s'éclaircit sous un nom
  (`v3-bateau-meteo-1280-clair.jpg`, `v3-bateau-meteo-390-fonce.jpg`).
- n° 5 en partie : « Avec quel bateau ? » à la largeur d'un formulaire sur ordinateur (`v3-bateau-avec-bateau-1280-fonce.jpg`).

## Écarts d'écran corrigés en session 9 (2 janv. 2027)

- n° 4, écrans BATEAU : barre d'onglets du prototype validé (Home, Carte, Météo, Profil) ; la fiche de zone reste sans barre, comme la fiche
  du bord ; Profil, commun aux deux modes, garde le mode ouvert. **À te montrer** : Journal et Grammage n'y sont pas, car ce sont les sorties
  et les leurres du bord (aucune donnée du bord en BATEAU) ; les sorties en bateau restent dans le mode Offshore actuel, à un toucher.
- n° 3, Home Offshore : le lieu (départ de la sortie : le port du bateau choisi, jamais la position du bord) et le jour (Aujourd'hui, Demain,
  7 jours : un verdict de sécurité par jour pour le même créneau), comme le prototype.
- n° 10, Profil : l'ordre du prototype (Journal, tes sorties, tes spots, tes bateaux, Affichage) ; « Pêcheur » vient après Affichage.

## Écarts d'écran ouverts (3)

| N° | Écran | Écart | Captures | Recommandation | Risques |
| --- | --- | --- | --- | --- | --- |
| 5 | « Sortir aujourd'hui ? » | heures au format de la langue du navigateur (« 07:00 AM » dans un navigateur en anglais) | `v3-bateau-avec-bateau-1280-fonce.jpg` | remplacer le champ natif par une liste d'heures en 24 h | change la saisie validée ; à décider |
| 8 | Home | photo reconnaissable sous un nom de spot (Pointe de l'Armorique) ; photos du bord faibles en cadre large sur ordinateur | `v3-home-390-clair.jpg`, `v3-home-1280-clair.jpg` ; audit : `docs/design/PHOTOS-AUDIT.md` | demander des photos supplémentaires (liste dans l'audit) avant tout remplacement | aucune photo n'est remplacée sans ton accord |
| 9 | Fiche BORD | au téléphone, « À vérifier », les manques, la vigilance et « Non évalués » passent avant la note ; photo sans le type de lieu, différente sur ordinateur ; « Fenêtre » sans source à côté | `v3-fiche-390-clair.jpg`, `v3-fiche-1280-clair.jpg` | garder la sécurité en tête (elle ne se compense jamais) ; remonter la note juste après | déplacer la sécurité plus bas serait un recul |

## Autres points à montrer

- Tailles du logo réellement utilisées : 16, 24 et 48 px (référentiel § PHASE 12 : 16/24/32/48/128/512 « lorsque pertinentes »).
- Photos : 7 photos pour 123 fiches sur ordinateur ; photos supplémentaires à demander (liste dans `docs/design/PHOTOS-AUDIT.md`).

## Recherche P12-Q7 (calamar, dorade grise, dorade royale)

Seconde passe tentée en session 8 : les deux documents à relire mot pour mot (Ifremer 2006, thèse Avignon 2017) n'ont pas pu être ouverts
depuis la session planifiée (accès aux sites demandé, resté sans réponse). À refaire ; d'ici là, aucune des trois espèces n'est notée
(`tests/bateau-v3.mjs`, P12-E02).
