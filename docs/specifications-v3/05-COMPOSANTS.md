# 05 — Spécification finale des composants

Phase 9 V3, 1er déc. 2026. Statut : **PROPOSÉ, soumis à la validation de Félix**. Base : Design System V3 § 7 à 11 (`docs/design/DESIGN-SYSTEM-V3.md`), prototype 6.2 (`src/prototype-v3/`), et les documents 01 à 04 de cette phase. Ce qui n'est pas répété ici reste tel que le Design System le dit.

Règles communes à tous les composants :
- **Responsive** : 320, 375, 390 px et bureau (≥ 1 024 px) ; aucun défilement horizontal ; à 320 px, l'ordre de priorité de UX-V3 § 4 (phrase et horaires, puis cartes, puis le reste).
- **Accessibilité** : WCAG 2.2 AA (contrastes mesurés dans les deux thèmes) ; cibles de 48 px à l'intégration (44 px au prototype) ; texte de 12 px au moins ; jamais la couleur seule ; focus visible et jamais caché ; mouvement réduit respecté ; nom accessible pour tout élément interactif.
- **Contenu** : formats du document 04 § 7 ; chaque valeur avec sa source et son heure au niveau de détail prévu ; aucune donnée de démonstration hors du prototype.
- **États communs** : chargement (squelette sans valeur ni statut), données absentes, données anciennes, hors ligne, erreur de service (Design System § 8).

Colonne « Prototype » : fichier et fonction qui servent de référence visuelle. Colonne « Δ phase 9 » : ce qui change ou s'ajoute.

## 1. Structure et navigation

| Id | Composant (prototype) | Variantes et états | Interactions et contenu | Responsive et accessibilité | Δ phase 9 |
| --- | --- | --- | --- | --- | --- |
| C-01 | En-tête et bascule Shore / Offshore (`app.jsx` `ModeToggle` ; `home.jsx` `HomeTop`) | pleine, resserrée (bande fixe) ; mode actif contour orange | toucher change de mode, garde position, date, cadrage | `radiogroup`, mode actif lisible sans couleur | — |
| C-02 | Champ de lieu (`carte6.jsx` `PlaceField`) | automatique, manuel, imprécis, ancien, aucun, refusé, indisponible (puce « Position indisponible » : réessayer ou saisir, UX-V3 § 5) | toucher ouvre la feuille de position (C-21) | bouton nommé « Position de référence : … » | état « indisponible » écrit (passe 4) |
| C-03 | Barre de navigation (`app.jsx` `Nav`) | mobile en bas ; bureau en haut | toucher un onglet ; glisser la barre (aimantation) | `nav`, `aria-current` ; défilement jusqu'au focus | Journal 5ᵉ ; Matériel seulement quand l'inventaire existe |
| C-04 | Jours (`home.jsx`) | Aujourd'hui, Demain, 7 jours ; Home, aujourd'hui : créneaux en cours ou à venir seulement, sinon le prochain et les cartes de demain (Félix, 17 déc. 2026, 13 h 47) | choix gardé entre onglets | groupe de boutons à état | — |
| C-05 | Écran de lancement (`app.jsx` `Launch`) | — | disparaît au premier rendu utile | aucune animation si mouvement réduit | — |

## 2. Scores, statuts, rang

| Id | Composant (prototype) | Variantes et états | Interactions et contenu | Responsive et accessibilité | Δ phase 9 |
| --- | --- | --- | --- | --- | --- |
| C-10 | Jauge de score (`ui.jsx` `Gauge`) | grande (fiche), moyenne (carte), fine (Confiance) ; nombre, classe seule, fourchette, qualitatif, sans note, chargement | toucher ouvre « Pourquoi ? » | `role="meter"` seulement quand un nombre est publié : nombre (`aria-valuenow` = le chiffre affiché, de 0 à 100) ; fourchette (`aria-valuenow` = borne basse, `aria-valuetext` « de 60 à 75 », fourchette entière annoncée : PT9-19, décidé par Félix le 4 déc. 2026, test T-ACC-07) ; qualitatif (`aria-valuenow` = borne basse, `aria-valuetext` « au moins Moyen »). Classe seule, sans note, non recommandé, chargement : pas de `meter`, car ARIA l'exige avec `aria-valuenow` et aucun nombre n'est publié ; texte simple, nom accessible selon T-ACC-05 ; bornes 0, 19, 20, 39, 40, 59, 60, 74, 75, 89, 90, 100 | **états fourchette, qualitatif, classe seule** (04 § 2.1) |
| C-11 | Part de tes sorties dans la note (nouveau) | détail de la fiche seulement : « 40 % de tes 12 sorties », chiffre théorique, version | — | texte secondaire, contraste AA | **nouveau** (03 § 4.4) ; aucun libellé sur la carte, la pastille ou la liste (Félix, 2 déc. 2026) |
| C-12 | Pastille de statut (`ui.jsx` `Safety`) | Non recommandé, À vérifier (« ? » ou triangle), Prudence, Aucune alerte connue, information | toucher ouvre les raisons | le mot est le nom accessible | libellés du document 04 § 4 ; **écart du prototype** : « OK » et « Sécurité OK » sur fond vert (`ui.jsx` `Safety`, `carte6.jsx` `Bubble`) ; à l'intégration, « Aucune alerte connue », neutre, jamais vert (04 § 4, K-07) |
| C-13 | Carte de recommandation (`home.jsx` `RecCard`) | BORD ; BATEAU ; « Le plus proche » ; ex æquo ; chargée, incomplète, périmée, hors ligne | ouvrir la fiche ; « sur la carte » | `article` ; nom = lien ; 3 tailles de texte au plus | un seul chiffre, sans libellé ; Top vide (04 § 6) |
| C-14 | Zone « À vérifier » (`home.jsx` `HomeBord`) | repliée, ouverte ; ouverte d'office quand le Top est vide | liste sans rang, raison de chaque spot | `details` / `summary` | ouverture d'office ; libellés des raisons (04 § 5) |
| C-15 | Listes à part : non recommandés, hors plage utile | repliées | raison de chaque spot | `details` / `summary` | « hors plage utile » si AP-05 est approuvé |
| C-16 | Phrase de synthèse (`home.jsx` `HomeTop`) | BORD, BATEAU, sans position, Top vide | — | titre ; contraste mesuré sur le voile | phrase du Top vide |
| C-17 | Bande de 24 h (`home.jsx` `DayBand`) | colorée heure par heure ; neutre (Top vide) ; hachurée (fourchette) | — | horaires écrits à côté | états neutre et hachuré |

## 3. Cartes et météo

| Id | Composant (prototype) | Variantes et états | Interactions et contenu | Responsive et accessibilité | Δ phase 9 |
| --- | --- | --- | --- | --- | --- |
| C-20 | Pastille de carte (`geomap.jsx` `Ring`) | palier ; à vérifier ⚠ ; non recommandé barré ; sans note « – » ; fourchette ou qualitatif « ≥ N » anneau neutre ; classe seule (mot court) ; sélectionnée ; onde au toucher | toucher ouvre bulle ou panneau | bouton nommé « Spot, 82/100, Très bon, à 24 min » ; 52 px affichés | états « ≥ N » et mot court |
| C-21 | Feuille de position (`misc.jsx` `PositionSheet`) | les 9 états de UX-V3 § 5 | me géolocaliser ; saisir ; épingle ; dernières positions | `dialog`, Échap ferme, focus sur le titre | — |
| C-22 | Groupe de pastilles (`geomap.jsx` `arrange`) | nombre de spots, meilleure note du groupe | toucher : la carte zoome si tout le groupe tient ensuite à l'écran ; sinon, au zoom maximal, ou au troisième toucher de suite qui ne séparerait pas tout, la liste « N spots ici » s'ouvre (Félix, 17 déc. 2026, 10 h 02 ; délégué par Félix, 17 déc. 2026, 18 h 58) | « 12 spots, meilleur 78 » ; ni moyenne ; zone de 48 px | **gardé**, zoom au toucher (Félix, 17 déc. 2026, 10 h 02, qui remplace le dépliage du 2 déc.) ; chaque spot à sa vraie place, sans écartement ni trait |
| C-23 | Légende (`geomap.jsx` `Legend`) | repliée, détaillée | — | bornes écrites | ajout des signes « ≥ N » et « hors plage utile » |
| C-24 | Filtres de la Carte (`carte6.jsx`) | Tous, Favorables, À vérifier, Mes spots | compteur = pastilles ; règle affichée | `aria-pressed` | règle de « Favorables » (04 § 2.1) |
| C-25 | Bulle de spot (`carte6.jsx` `Bubble`) | — | distance, sorties, poissons, meilleur moment, note ; retoucher, Échap ou toucher du fond de carte ferme (sans croix, V3-028) | ne cache pas la pastille | note affichée (ajustée) ; **écart du prototype** : la bulle n'affiche pas la note (l'absence de ✕ est voulue, V3-028), et dit « km à vol d'oiseau » ; à l'intégration, distance par la route (« km · min », RTE) quand elle est connue, sinon « à vol d'oiseau » dit en clair |
| C-26 | Sections « pourquoi ce spot est bon » (`carte6.jsx` `TerrainSections`) | effet favorable, défavorable, neutre, inconnu ; hypothèse (niveau 4 ou 5) | — | signe + mot, jamais la couleur seule | — |
| C-27 | Nappe et traînées de vent (`carte6.jsx` `WindLayer`) | animée ; image fixe (mouvement réduit) ; en pause écran caché ; Vent ou Mer (BATEAU) | — | légende en nœuds ; couleurs d'illustration jamais pour un texte | — |
| C-28 | Panneau de spot (`carte6.jsx` `Panel`) | — | sécurité d'abord, puis ciel, air, eau, vent (nœuds), houle, pression, marée ; source et heure | 250 px au plus ; spot visible | **écart du prototype** : ancienne règle de vent (60 km/h) et « nds » ; à l'intégration, règle des rafales en Beaufort (T-MOT-14) et « nœuds » (04 § 7) |
| C-29 | Sections « comment la météo a pesé » (`carte6.jsx` `MeteoSections`) | nombre ; fourchette (critères connus et inconnus, sans somme) ; ajustement à part | — | — | formule P × somme (01 AC-P5-02) ; même écart de règle de vent que C-28 dans le prototype |
| C-30 | Curseur horaire et courbes du jour (Météo) | — | heure choisie gardée entre onglets | `input type=range` étiqueté | — |
| C-31 | Boutons de carte (me localiser, couches, vue d'ensemble, zoom) | — | couches seulement avec données réelles sourcées | nom accessible | — |

## 4. Fiche spot

| Id | Composant (prototype) | Variantes et états | Interactions et contenu | Responsive et accessibilité | Δ phase 9 |
| --- | --- | --- | --- | --- | --- |
| C-40 | Bloc des scores (`ui.jsx` `Score`) | nombre, classe seule, fourchette, qualitatif, sans note, non recommandé ; ajusté | Favorabilité, Confiance « ne change pas le rang », statut | disposition lisible, pas de grille à trois colonnes (UX-04) | un seul chiffre ; part de tes sorties et chiffre théorique dans le détail |
| C-41 | Courbe de marée (`spot.jsx` `TideCurve`) | heures favorables au palier ; hachurées (fourchette) ; nuit ; « maintenant » | glisser : heure, hauteur, conditions | description textuelle des horaires | état hachuré |
| C-42 | Indicateurs du jour | chacun : valeur, source, heure ; inconnu écrit | — | — | unités du document 04 § 7 |
| C-43 | Approche, stratégie (onglets de niveau) | Vue rapide, Détails, Expert | choix gardé par spot | `tablist` | — |
| C-44 | Leurres conseillés (nouveau composant de fiche) | générique complet ; champ non déterminable (raison écrite) ; plus tard : sélection dans l'inventaire après le générique | — | liste structurée, sources visibles | **nouveau** (04 § 9) |
| C-45 | « D'après tes sorties » (nouveau) | sous le seuil : « encore N sorties » ; au-dessus : comptes par condition, prises et bredouilles côte à côte | — | tableau avec en-têtes | **nouveau** (03 § 6) |
| C-46 | « Pourquoi ? » | 11 étapes (02 § 6) | dépliable | titres de niveau | ligne d'ajustement |
| C-47 | Réglementation et sources | règle avec zone, espèce, taille, période, quota, source, date ; « non lue » | liens externes | — | — |

## 5. Journal, Profil, données

| Id | Composant (prototype) | Variantes et états | Interactions et contenu | Responsive et accessibilité | Δ phase 9 |
| --- | --- | --- | --- | --- | --- |
| C-50 | Entrée de journal (`misc.jsx` `Journal`) | capture, sans capture, résultat inconnu, incomplète, annulée, non renseignée ; importée (« d'après les sorties de … ») ; journal vide : état vide du Design System § 7 (phrase, raison, action « + Noter une sortie ») | ouvrir, corriger | état écrit en toutes lettres | pêcheur ; importée à part |
| C-51 | Sortie en cours et chrono | en cours, en pause ; Start, Pause, Reprise, Stop | bandeau visible depuis Home | `role="timer"` sans annonce à chaque seconde | — |
| C-52 | Bilan au Stop (nouveau) | nombre de bars (0 permis), « je ne sais pas » | obligatoire au Stop ; aucune valeur par défaut | focus sur le champ, clavier numérique | **nouveau** (03 § 3) |
| C-53 | « Les notes de SPUMY face à tes sorties » (`misc.jsx` `NotesVsSorties`) | sous le seuil (sorties manquantes) ; au-dessus (agrégats) | — | tableau avec en-têtes | indicateurs du document 03 § 5 |
| C-54 | Saisie rapide (`misc.jsx` `QuickAdd`) | prise isolée ; sortie | — | `dialog` | — |
| C-55 | Profil (`misc.jsx` `Profil`) | — | rubriques de UX-V3 § 11 | — | Pêcheur ; Ajustement des notes |
| C-56 | Ajustement des notes (nouveau) | liste des spots ajustés : sorties, multiplicateur, version, date ; aucun spot ajusté : état vide (phrase qui dit qu'aucune note n'est encore ajustée et ce qu'il faut : 5 sorties complètes dont 2 avec prise sur un même spot, AC-P8-01), sans bouton de remise à zéro | « Remettre à zéro ce spot » (confirmation dans la page) | liste ; focus sur « Annuler » | **nouveau** (03 § 4.6) |
| C-57 | Mes données | sauvegarde : synchronisée, en attente, en échec ; export ; import ; effacement | export partagé : « retirer les coordonnées de mes spots personnels » coché par défaut | champ du jeton : collage et gestionnaire de mots de passe (CR-08) | import à part ; avertissement deux pêcheurs |
| C-58 | Confirmation dans la page | effacement, écrasement, remise à zéro | — | focus sur l'action prudente | remise à zéro |
| C-59 | Bandeau, message bref, état vide, squelette | Design System § 7 | — | `role="status"`, `aria-busy` | — |

## 6. BATEAU

| Id | Composant (prototype) | Variantes et états | Interactions et contenu | Responsive et accessibilité | Δ phase 9 |
| --- | --- | --- | --- | --- | --- |
| C-60 | Choix du bateau (`home.jsx` `BoatChooser`) | « Mon bateau » ; « Saisir pour cette sortie » | aucun verdict sans l'un ou l'autre | radios | — |
| C-61 | Verdict de sortie et cartes de zone (`home.jsx` `HomeBateau`) | Sortie possible ; À vérifier ; Sortie non recommandée | raisons, pire moment du créneau | — | gelé tant que BAT-04 n'est pas validé (01, AC-P11-02) |
| C-62 | Avis BATEAU en attente (`carte6.jsx` `BateauNotice`) | — | dit que la vue Offshore V6 n'est pas faite | — | gardé jusqu'à BAT-04 |
| C-63 | Rappels BATEAU | aide à la flottabilité, canal 16, BMS, itinéraire laissé | toujours affichés, jamais notés | — | — |

## 7. Composants retirés

Jauge de Pertinence ; note sur 10 ; bonus du journal (±10) ; « trajet maximal », « boîte complète » et choix du moteur dans les réglages ; sélecteur de guide. Aucun ne doit réapparaître (test de contenu, AC-UX-05).
