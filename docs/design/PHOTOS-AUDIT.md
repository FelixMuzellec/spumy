# Audit des photos d'interface (phase 12, P12-P02)

Écrit par `node scripts/audit-photos.mjs` d'après les mesures de `python3 scripts/audit-photos.py` (`data/photos/audit-pixels.json`) et les choix réels des écrans V3 (`pickPhoto`, mêmes appels que `src/app/v3`) ; ne pas modifier à la main : `tests/photos-v3.mjs` compare ce fichier au calcul. Statut : mesures VÉRIFIÉES par programme ; lectures à l'œil marquées INFÉRÉ. Toutes les photos sont des illustrations générées, fournies par Félix (`data/photos/catalogue.json`), marquées « Illustration » à l'écran.

## Règles

- **Faible (définition)** : affichée en V3 et publiée à moins de 1600 px de large ; le haut de Home et la photo de la fiche s'affichent jusqu'à 1 248 px de large sur ordinateur (relevé à 1 280, 1 440 et 1 920 px le 1er janv. 2027 ; contrôlé à 1 440 px par `tests/bord-v3.mjs`) : une photo plus étroite y est agrandie. Les cartes de Home (406 px) demandent 812 px : toutes les photos y suffisent. Les photos absentes de la V3 (bateau, espèces, matériel : écrans V2 seulement) ne sont pas jugées sur ce point.
- **Répétitive (image)** : empreinte visuelle (dHash, 64 bits) à 10 bits ou moins d'une autre photo : presque la même image.
- **Répétitive (écran)** : moins de 10 photos différentes pour les 123 fiches, en cadre large (ordinateur).
- **Définition sur ordinateur** : le plafond des fichiers publiés est 1 600 px (PT9-16, srcset 720, 1 200 et 1 600) ; dans un cadre de 1 248 px, la règle T-PERF-07 (« deux fois la largeur affichée, ou le plus grand fichier ») est donc tenue par le fichier de 1 600 px (1,28 fois). Un AVIF n'est gardé que s'il est plus léger que le WebP de même taille, à qualité égale (`scripts/photos-derives.py`) : son absence n'est pas un défaut d'image.
- **Générique (choix)** : la photo d'une fiche est choisie sans la situation du spot (lumière, ciel, mer, type de lieu non transmis).
- **À regarder** : netteté mesurée sous 100 (variance du laplacien à 720 px de large) ; jamais comptée en défaut sans un regard.

## Correction faite (session 6, 1er janv. 2027)

- Cadre large (`pickPhoto`, option `cadre: "large"`, haut de Home, et fiche sur ordinateur seulement, 1 024 px et plus) : une photo publiée à moins de 1 600 px de large n'y va plus ; le choix ordinaire est gardé quand il est net (haut de Home : `granit-crique`, photo validée le 28 déc. 2026, inchangée). Au téléphone, la fiche garde son choix ordinaire (12 photos différentes) ; sur ordinateur, 7 photos différentes, la plus fréquente sur 23 fiches sur 123. Changement à montrer à Félix.
- Photo de la fiche : taille demandée au navigateur d'après sa vraie largeur (jusqu'à 1 248 px), et non plus celle des cartes (420 px), qui faisait servir un fichier trop petit.

## Photos à remplacer (avant validation par Félix)

Chaque ligne : l'ancienne photo et son chemin, le défaut, le remplacement attendu, puis la commande complète, à lancer quand Félix aura fourni le nouvel original (aucune substitution avant : PF-31, § PHASE 12).

### roche-ciel-bleu

- Ancienne photo : `assets/photos/roche-ciel-bleu-1600.webp` (bord, pecheur) ; affichée en V3 : fiche au téléphone (16 sur 123), cartes de Home, réglage de la photo de fond.
- Défaut, faible (définition) : publiée à 893 px de large (893 × 1600) : agrandie dans un cadre large de 1 248 px (flou sur ordinateur) ; elle suffit aux cartes (406 px, 812 px demandés) ; sur ordinateur, remplacée par une photo large sur ses 16 fiches (gardée au téléphone).
- Remplacement attendu : original en paysage d'au moins 1 600 px de large (2 576 px comme les autres), même sujet ; à défaut, l'original actuel (1438 × 2576) publié à 1438 px de large, toujours sous 1 600.
- Commande : `node scripts/remplacer-photo.mjs roche-ciel-bleu <nouvel original>` (`--essai` pour voir les étapes sans rien écrire).

### silhouette-couchant

- Ancienne photo : `assets/photos/silhouette-couchant-1600.webp` (bord, pecheur) ; affichée en V3 : fiche au téléphone (9 sur 123), cartes de Home, réglage de la photo de fond.
- Défaut, faible (définition) : publiée à 893 px de large (893 × 1600) : agrandie dans un cadre large de 1 248 px (flou sur ordinateur) ; elle suffit aux cartes (406 px, 812 px demandés) ; sur ordinateur, remplacée par une photo large sur ses 9 fiches (gardée au téléphone).
- Remplacement attendu : original en paysage d'au moins 1 600 px de large (2 576 px comme les autres), même sujet ; à défaut, l'original actuel (1438 × 2576) publié à 1438 px de large, toujours sous 1 600.
- Commande : `node scripts/remplacer-photo.mjs silhouette-couchant <nouvel original>` (`--essai` pour voir les étapes sans rien écrire).

### nuit-lune

- Ancienne photo : `assets/photos/nuit-lune-1600.webp` (bord, pecheur) ; affichée en V3 : fiche au téléphone (9 sur 123), cartes de Home, réglage de la photo de fond.
- Défaut, faible (définition) : publiée à 893 px de large (893 × 1600) : agrandie dans un cadre large de 1 248 px (flou sur ordinateur) ; elle suffit aux cartes (406 px, 812 px demandés) ; sur ordinateur, remplacée par une photo large sur ses 9 fiches (gardée au téléphone).
- Remplacement attendu : original en paysage d'au moins 1 600 px de large (2 576 px comme les autres), même sujet ; à défaut, l'original actuel (1438 × 2576) publié à 1438 px de large, toujours sous 1 600.
- Commande : `node scripts/remplacer-photo.mjs nuit-lune <nouvel original>` (`--essai` pour voir les étapes sans rien écrire).

### estuaire-pres-sales

- Ancienne photo : `assets/photos/estuaire-pres-sales-1600.webp` (bord, pecheur) ; affichée en V3 : fiche au téléphone (12 sur 123), cartes de Home, réglage de la photo de fond.
- Défaut, faible (définition) : publiée à 893 px de large (893 × 1600) : agrandie dans un cadre large de 1 248 px (flou sur ordinateur) ; elle suffit aux cartes (406 px, 812 px demandés) ; sur ordinateur, remplacée par une photo large sur ses 12 fiches (gardée au téléphone).
- Remplacement attendu : original en paysage d'au moins 1 600 px de large (2 576 px comme les autres), même sujet ; à défaut, l'original actuel (1438 × 2576) publié à 1438 px de large, toujours sous 1 600.
- Commande : `node scripts/remplacer-photo.mjs estuaire-pres-sales <nouvel original>` (`--essai` pour voir les étapes sans rien écrire).

### platier-aube-frontale

- Ancienne photo : `assets/photos/platier-aube-frontale-1600.webp` (bord, pecheur) ; affichée en V3 : fiche au téléphone (12 sur 123), cartes de Home, réglage de la photo de fond.
- Défaut, faible (définition) : publiée à 896 px de large (896 × 1200) : agrandie dans un cadre large de 1 248 px (flou sur ordinateur) ; elle suffit aux cartes (406 px, 812 px demandés) ; sur ordinateur, remplacée par une photo large sur ses 12 fiches (gardée au téléphone).
- Remplacement attendu : original en paysage d'au moins 1 600 px de large (2 576 px comme les autres), même sujet ; à défaut, l'original actuel (896 × 1200) publié à 896 px de large, toujours sous 1 600.
- Commande : `node scripts/remplacer-photo.mjs platier-aube-frontale <nouvel original>` (`--essai` pour voir les étapes sans rien écrire).

## Défauts de l'ensemble

- **Répétitive (écran)** : 7 photos différentes pour 123 fiches en cadre large, sur ordinateur (la plus fréquente sur 23 fiches) : sous le seuil de 10. Photos supplémentaires à demander à Félix : des paysages du bord d'au moins 1 600 px de large, sans lieu reconnaissable (ni phare, ni port, ni granit), d'abord de nuit, de pluie et d'estuaire, lieux et lumières les moins couverts.
- **Générique (choix)** : la fiche et les cartes choisissent leur photo par le seul identifiant du spot ; le type de lieu (plage, estuaire, falaise…) de la fiche n'est pas transmis : une plage peut montrer une falaise. Proposition à soumettre à Félix (change les photos affichées) : transmettre le type de lieu de la fiche (`lieuOfSpotType`).

## Toutes les photos

| Photo | Fichier | Largeur publiée | Netteté | Luminance | Contraste | Affichée en V3 | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- |
| estuaire-averse | `assets/photos/estuaire-averse-1600.webp` | 1600 px | 544 | 121.8 | 59.7 | fiche sur ordinateur (13 sur 123), fiche au téléphone (9 sur 123), cartes de Home, réglage de la photo de fond | aucun défaut mesuré |
| falaise-mer-formee | `assets/photos/falaise-mer-formee-1600.webp` | 1600 px | 2210.9 | 149.2 | 68.8 | fiche sur ordinateur (13 sur 123), fiche au téléphone (8 sur 123), cartes de Home, réglage de la photo de fond | aucun défaut mesuré |
| lancer-ressac | `assets/photos/lancer-ressac-1600.webp` | 1600 px | 2454.9 | 138.2 | 80.2 | fiche sur ordinateur (22 sur 123), fiche au téléphone (9 sur 123), cartes de Home, réglage de la photo de fond | aucun défaut mesuré |
| semi-rigide-falaises | `assets/photos/semi-rigide-falaises-1600.webp` | 1600 px | 2702.5 | 110.5 | 71.2 | — | non affichée en V3 |
| roches-eau-turquoise | `assets/photos/roches-eau-turquoise-1600.webp` | 1600 px | 4128 | 142.7 | 76 | fiche sur ordinateur (18 sur 123), fiche au téléphone (12 sur 123), cartes de Home, réglage de la photo de fond | aucun défaut mesuré |
| boite-leurres | `assets/photos/boite-leurres-1600.webp` | 1600 px | 1920.5 | 108.7 | 78.7 | — | non affichée en V3 |
| phare-tempete | `assets/photos/phare-tempete-1600.webp` | 1600 px | 1256.1 | 130.6 | 52.7 | — | non affichée en V3 |
| lieu-jaune-goemon | `assets/photos/lieu-jaune-goemon-1600.webp` | 1600 px | 2257.6 | 124.7 | 70.5 | — | non affichée en V3 |
| bar-roche | `assets/photos/bar-roche-1600.webp` | 1600 px | 2978.5 | 134.2 | 70.5 | — | non affichée en V3 |
| phare-pointe-aube | `assets/photos/phare-pointe-aube-1600.webp` | 1600 px | 1668.3 | 129.4 | 68.8 | cartes de Home, réglage de la photo de fond | aucun défaut mesuré |
| falaises-couchant | `assets/photos/falaises-couchant-1600.webp` | 1600 px | 1529.4 | 125.5 | 80.7 | fiche sur ordinateur (18 sur 123), fiche au téléphone (10 sur 123), cartes de Home, réglage de la photo de fond | aucun défaut mesuré |
| abbaye-crepuscule | `assets/photos/abbaye-crepuscule-1600.webp` | 1600 px | 608 | 74.4 | 53.5 | cartes de Home, réglage de la photo de fond | aucun défaut mesuré |
| plage-averse | `assets/photos/plage-averse-1600.webp` | 1600 px | 543.5 | 149.5 | 40.2 | fiche sur ordinateur (23 sur 123), fiche au téléphone (11 sur 123), cartes de Home, réglage de la photo de fond | aucun défaut mesuré |
| mesure-bar | `assets/photos/mesure-bar-1600.webp` | 1600 px | 2092.8 | 110.9 | 79.5 | — | non affichée en V3 |
| port-crepuscule | `assets/photos/port-crepuscule-1600.webp` | 1600 px | 981.7 | 99.7 | 68.1 | cartes de Home, réglage de la photo de fond | aucun défaut mesuré |
| maquereau-roche | `assets/photos/maquereau-roche-1600.webp` | 1600 px | 2188.5 | 123.1 | 64.9 | — | non affichée en V3 |
| granit-crique | `assets/photos/granit-crique-1600.webp` | 1600 px | 3046.1 | 156.8 | 67.4 | haut de Home, cartes de Home, réglage de la photo de fond | aucun défaut mesuré |
| nuit-frontale | `assets/photos/nuit-frontale-1600.webp` | 1600 px | 848.3 | 41.1 | 41.3 | fiche sur ordinateur (16 sur 123), fiche au téléphone (6 sur 123), cartes de Home, réglage de la photo de fond | aucun défaut mesuré |
| roche-ciel-bleu | `assets/photos/roche-ciel-bleu-1600.webp` | 893 px | 1383.4 | 150.9 | 61.6 | fiche au téléphone (16 sur 123), cartes de Home, réglage de la photo de fond | faible (définition) |
| semi-rigide-lieu | `assets/photos/semi-rigide-lieu-1600.webp` | 893 px | 759.3 | 127.1 | 60 | — | non affichée en V3 |
| tempete-roches | `assets/photos/tempete-roches-1600.webp` | 893 px | 585.7 | 86.4 | 51.9 | — | non affichée en V3 |
| lieu-jaune-boudin | `assets/photos/lieu-jaune-boudin-1600.webp` | 893 px | 191.1 | 112.8 | 76.1 | — | non affichée en V3 |
| silhouette-couchant | `assets/photos/silhouette-couchant-1600.webp` | 893 px | 70.4 (à regarder) | 96 | 72 | fiche au téléphone (9 sur 123), cartes de Home, réglage de la photo de fond | faible (définition) |
| semi-rigide-aube-port | `assets/photos/semi-rigide-aube-port-1600.webp` | 893 px | 348.9 | 136.8 | 73.8 | — | non affichée en V3 |
| maquereau-banquette | `assets/photos/maquereau-banquette-1600.webp` | 893 px | 356.5 | 91.2 | 51.8 | — | non affichée en V3 |
| semi-rigide-brume | `assets/photos/semi-rigide-brume-1600.webp` | 893 px | 462.1 | 171.1 | 77.6 | — | non affichée en V3 |
| nuit-lune | `assets/photos/nuit-lune-1600.webp` | 893 px | 35.2 (à regarder) | 37.3 | 27.9 | fiche au téléphone (9 sur 123), cartes de Home, réglage de la photo de fond | faible (définition) |
| estuaire-pres-sales | `assets/photos/estuaire-pres-sales-1600.webp` | 893 px | 481.5 | 135.7 | 60.4 | fiche au téléphone (12 sur 123), cartes de Home, réglage de la photo de fond | faible (définition) |
| bar-eau-claire | `assets/photos/bar-eau-claire-1600.webp` | 896 px | 638.3 | 70.2 | 72.6 | — | non affichée en V3 |
| lieu-noir-pont-jig | `assets/photos/lieu-noir-pont-jig-1600.webp` | 896 px | 416.9 | 95.6 | 46.9 | — | non affichée en V3 |
| platier-aube-frontale | `assets/photos/platier-aube-frontale-1600.webp` | 896 px | 544.8 | 46.5 | 42.7 | fiche au téléphone (12 sur 123), cartes de Home, réglage de la photo de fond | faible (définition) |
| jigging-console-sondeur | `assets/photos/jigging-console-sondeur-1600.webp` | 1376 px | 772.5 | 119.7 | 75.1 | — | non affichée en V3 |

Mesures basses de netteté, verdicts à l'œil (INFÉRÉ, à confirmer par Félix) :

- silhouette-couchant : regardée le 1er janv. 2027 (session 6, puis relecteur R5) : silhouette sur ciel de couchant, grands aplats de ciel, nette sur le pêcheur et la roche.
- nuit-lune : regardée le 1er janv. 2027 (session 6, puis relecteur R5) : scène de nuit au clair de lune, douce par nature, sans flou de bougé ni de mise au point visible.
