# 01 — Architecture de l'information, parcours, écrans et critères d'acceptation UX

Phase 9 V3, 1er déc. 2026. Statut : **PROPOSÉ, soumis à la validation de Félix** (référentiel, phase 9 : « consolider et faire valider »). Ce document consolide ce qui est déjà validé ; il n'en retire rien (PF-04). Ce qui est nouveau est marqué **NOUVEAU (phase 9)**, avec la décision dont il découle.

## 1. Sources consolidées et ce qu'elles valent

| Source | Ce qu'elle apporte | Statut |
| --- | --- | --- |
| `docs/design/UX-V3.md` version 2, § 1 à 15 | tâches prioritaires, scénarios, architecture, navigation, position, écrans | VALIDÉ (jalon 1, Félix, 20 nov. 2026, 13 h 46 ; V3-023) |
| `docs/design/PROTOTYPE-V6.md`, prototype version 6.2 (`prototype-v3/`) | Home, Carte vue pêche, Météo vue conditions, niveaux d'information | VALIDÉ (V3-028, V3-029 ; accord sur la 6.2 INFÉRÉ du jeton de phase 4, rapport de phase 3) |
| `docs/design/DESIGN-SYSTEM-V3.md` § 7 à 11 | composants, états, rédaction | VALIDÉ AVEC RÉSERVES (V3-022, V3-025, V3-027) |
| `docs/design/REVUES-V3.md` § 12 et 13 | traçabilité valeur → règle → composant → test ; critères CR-01 à CR-16 | repris par PF-40 |
| Journal des décisions, 27 nov. 2026, 5 h 46 à 6 h 14 | note ajustée par les sorties, pêcheurs séparés, « d'après tes sorties », retours de terrain | VALIDÉ (à spécifier ici) |
| Phases 5 à 8 (fiches, moteur, épreuve) | ce que les écrans peuvent afficher honnêtement | rapports de phase |

**Product Discovery et tests de prototypes : l'écart, dit honnêtement.**
- Les hypothèses H1 à H10 (`docs/design/DISCOVERY.md`) restent À VALIDER : aucun test utilisateur n'a été fait (REVUES § 9, « TEST UTILISATEUR NON EFFECTUÉ »).
- Ce qui fonde ce document : les décisions de Félix, ses maquettes, les revues expertes (Nielsen, plateformes, WCAG 2.2 AA mesuré par axe) et les épreuves du moteur.
- Conséquence : le test T1 à T8 devient un **critère d'acceptation** (AC-UX-01, § 6), à passer sur l'application intégrée avant la recette du jalon 4, et non un préalable à la phase 10. Ce n'est pas une donnée inventée : c'est un contrôle reporté, écrit.

## 2. Architecture de l'information (finale)

Reprend UX-V3 § 3 sans changement de structure. Ajouts **NOUVEAU (phase 9)** en gras.

```
SPUMY
├─ En-tête : bascule Shore (BORD) / Offshore (BATEAU) · champ de lieu avec bouton de localisation
├─ Barre défilante : 4 onglets visibles (Home · Carte · Météo · Profil), puis Journal ; Matériel quand l'inventaire existe
├─ Home
│   ├─ synthèse : photo « Illustration », phrase, jours, bande de 24 h, vigilance
│   ├─ 3 cartes de recommandation (4 ou 5 si égalité) ; place « Le plus proche »
│   ├─ À vérifier (zone distincte, repliée)
│   ├─ Comparer
│   └─ + Noter une sortie · sortie en cours
├─ Carte (vue pêche) : carte → bulle → « pourquoi ce spot est bon aujourd'hui » → détail sourcé
├─ Météo (vue conditions) : carte du vent → panneau du spot → « comment la météo a pesé » → détail sourcé
├─ Fiche spot
│   ├─ identité, scores (Favorabilité, **un seul chiffre, sans libellé (AE-04)**), Confiance, sécurité
│   ├─ courbe de marée et heures favorables ; indicateurs du jour
│   ├─ approche ; stratégie ; Leurres conseillés (générique, puis inventaire plus tard)
│   ├─ **« D'après tes sorties »** (sur l'appareil seulement ; rien sous 5 sorties dont 2 avec prise)
│   ├─ Pourquoi ? ; réglementation ; sources
├─ Journal : sorties (états typés), + Ajouter une prise, sortie en cours (chrono), **« Les notes de SPUMY face à tes sorties »**, **sorties importées « d'après les sorties de … », à part**
└─ Profil
    ├─ Journal ; statistiques ; mes spots et mes marques ; mes bateaux
    ├─ **Pêcheur : ton nom (saisi une fois, porté par chaque sortie)**
    ├─ **Ajustement des notes : état par spot, versions, remise à zéro d'un spot**
    ├─ Affichage : ordre des onglets, photo de fond de Home, thème, mode terrain
    ├─ Mes données : sauvegarde GitHub, transfert, export (aussi depuis le Journal), **import des sorties d'un autre pêcheur**, effacement
    └─ Aide et règles ; à propos
```

Origine des ajouts : décisions de Félix du 27 nov. 2026 à 5 h 52 (note ajustée et modèle seul), 5 h 55 (seule, réversible), 6 h 05 (pêcheurs séparés, import à part) et 6 h 14 (rubrique « d'après tes sorties »).

## 3. Navigation, liens et retour

Repris de UX-V3 § 4 et PROTOTYPE-V6 § 2 à 4, sans changement :
- on change d'onglet en le touchant ; glisser la barre fait apparaître les autres, par onglet entier ;
- la bascule de mode garde la position, la date et le cadrage ; elle change les règles et les listes, sans mélanger les données (BAT-08) ;
- chaque onglet garde son état ;
- liens : `#home`, `#carte`, `#meteo`, `#journal`, `#profil`, `#spot=<id>`, `#comparer=<id>,<id>`, `#mode=bateau` (syntaxe de référence ; le prototype lit `#spot-<id>` et `#comparer-<a>-<b>`, écart à corriger à l'intégration) ; une ancre inconnue ramène à `#home` en corrigeant l'adresse ; un identifiant de spot inconnu ramène à `#carte` avec « Spot introuvable », jamais un autre spot ;
- anciennes adresses `<guide>.html#…` : redirection (OPS-04, `docs/MIGRATION-V3.md`).

**Précision (phase 9)** : la partie haute de Home se resserre en bande fixe au défilement (V6) ; la barre du bas reste visible sur tous les écrans, sauf feuille modale plein écran (Design System, feuille glissante : « ne cache jamais la navigation »).

## 4. Parcours

Chaque parcours a ses étapes, ses états d'exception et ses critères d'acceptation (identifiants `AC-…`, repris dans la matrice de traçabilité, document 08).

### P1 — Où et quand pêcher, depuis ma position (BORD ; tâche 1)

1. Ouverture : Home, position automatique ou manuelle lisible dans le champ de lieu.
2. Phrase de synthèse avec le créneau ; bande de 24 h colorée heure par heure par la vraie note.
3. 3 cartes classées selon le contrat (document 02 § 4) ; horaires en tête.
4. Toucher une carte ouvre la fiche ; « sur la carte » ouvre la Carte cadrée sur le spot.

| Id | Critère d'acceptation |
| --- | --- |
| AC-P1-01 | Les cartes montrent exactement les spots et l'ordre de la règle de classement, pour une même entrée (test de contrat sur fixtures) |
| AC-P1-02 | Les horaires de chaque carte sont ceux de la fenêtre qui sert au rang ; sinon « Fenêtre non déterminable » et sa raison (REC-09) |
| AC-P1-03 | La bande de 24 h, la phrase et les cartes donnent les mêmes horaires (Design System, frise du jour) |
| AC-P1-04 | Aucun spot « à vérifier », non recommandé ou sans note complète parmi les cartes (REC-05, V-04) |
| AC-P1-05 | Moins de 3 spots admissibles : seulement ceux-là, et une phrase qui dit pourquoi ; aucun emplacement vide décoré |
| AC-P1-06 | **Top vide** (cas mesuré tous les jours avec les fiches actuelles, phase 8) : Home dit « Aucun spot documenté aujourd'hui · N spots à vérifier » et ouvre la zone « À vérifier », sans phrase qui promette une pêche (document 04 § 6) |
| AC-P1-07 | Phrase de synthèse : jamais de promesse, jamais « sûr », vigilance citée si elle est connue ; « Vigilance non lue » sinon, avec le lien (SEC-03, document 04 § 4) |
| AC-P1-08 | **Éléments de base d'abord (PT9-14, version de Félix, 4 déc. 2026, 19 h 00)** : tant que la position ou le mode (BORD ou BATEAU) ne sont pas connus, Home les demande (service commun de position, 06 § 4 : appareil, dont la position réseau approximative du navigateur signalée comme telle, jamais un service de localisation par l'adresse IP (V3-010) ; saisie ; épingle ; choix Shore / Offshore), sans afficher de spot n° 1 ni de phrase de pêche. Une fois connus, la phrase, le spot n° 1 et son libellé de sécurité (avec le signe « ! » s'il y a lieu) sont visibles sans défiler, à 320 × 568 et 390 × 844 (test T-AFF-11) |

### P2 — Changer de point de départ (tâche 4)

Repris de UX-V3 § 5 : feuille de position, « Me géolocaliser », lieu modifiable (géocodage inverse), épingle, dernières positions sur l'appareil.

| Id | Critère d'acceptation |
| --- | --- |
| AC-P2-01 | Les 9 états du tableau UX-V3 § 5 sont rendus, chacun avec quoi, pourquoi, que faire (POS-07) |
| AC-P2-02 | Changer de position recalcule liste, carte, temps de route et recommandations, avec l'heure de mise à jour (POS-06) |
| AC-P2-03 | Aucune position par l'adresse IP, aucune région par défaut (V3-010, PRV-03) |
| AC-P2-04 | Un refus de permission laisse la saisie manuelle disponible au même écran (POS-02) |

### P3 — Vérifier un spot avant de partir (tâche 3)

Fiche spot dans l'ordre UX-V3 § 9 : identité ; scores ; sécurité et raisons ; courbe de marée ; indicateurs ; approche ; stratégie ; Leurres conseillés ; « d'après tes sorties » ; « Pourquoi ? » ; réglementation et sources.

| Id | Critère d'acceptation |
| --- | --- |
| AC-P3-01 | La sécurité et ses raisons sont au premier écran de la fiche, jamais repliées si elles changent la décision (SEC-04) |
| AC-P3-02 | Chaque valeur des indicateurs du jour porte sa source et son heure (PF-02) |
| AC-P3-03 | La réglementation porte zone, espèce, taille, période, quota, source et date de vérification ; à défaut, « réglementation locale non lue » et l'état de sécurité qui en découle (SPOT-04, D6-15) |
| AC-P3-04 | « Leurres conseillés » s'affiche sans inventaire, complet (document 04 § 9) |
| AC-P3-05 | « Pourquoi ? » suit l'ordre du contrat (document 02 § 6) ; aucune décomposition inventée |
| AC-P3-06 | Point d'accès (RTE-04) : sans point d'accès dans la fiche, le temps de route va jusqu'à la position du poste et le dit, « jusqu'au poste » (document 04 § 7), sur la carte de Home, la bulle et la fiche ; avec un point d'accès, le temps va jusqu'à l'accès, sans mention |

### P4 — Carte, la vue pêche (V3-029)

Repris de PROTOTYPE-V6 § 3 : carte au premier écran, bulle courte, « pourquoi ce spot est bon aujourd'hui » en faisant défiler, détail sourcé.

| Id | Critère d'acceptation |
| --- | --- |
| AC-P4-01 | Compteurs des filtres égaux au nombre de pastilles affichées (MAP-04) |
| AC-P4-02 | « Favorables » = note complète de 75 ou plus, sécurité SAFE (avec ou sans prudence), pas « à vérifier » (MAP-08, V3-021) |
| AC-P4-03 | La bulle ne contient que : distance « km · min », sorties et poissons du journal de l'appareil, meilleur moment, note |
| AC-P4-04 | Aucune courbe de profondeur sans donnée réelle sourcée (CR-15) |
| AC-P4-05 | Chaque effet du terrain renvoie à une règle sourcée et à son niveau de preuve ; sans source, aucun effet annoncé (MAP-09) |
| AC-P4-06 | Fond de carte attribué (MAP-05, V3-012) : le nom du fournisseur affiché (Plan IGN, ou OpenStreetMap en secours) reste visible et lisible sur la carte, dans les deux thèmes et à 320 px ; le texte exact suit les conditions de chaque fournisseur (`docs/DATA_SOURCES.md`) ; hors ligne, « carte indisponible hors ligne » ; aucune tuile demandée hors de la vue, aucun préchargement |

### P5 — Météo, la vue conditions (V3-029)

Repris de PROTOTYPE-V6 § 4 et UX-V3 § 8.

| Id | Critère d'acceptation |
| --- | --- |
| AC-P5-01 | Le panneau commence par la sécurité ; chaque valeur a sa source et son heure ; aucune ligne en double |
| AC-P5-02 | « Comment la météo a pesé dans la note » : les points de chaque critère sur leur maximum, leur somme, le facteur de présence P et la formule ; `arrondi(P × somme)` redonne exactement la note théorique (modèle seul) (MET-05 ; décision du 24 nov. 2026 sur la note du panneau). Quand la note n'est publiée qu'en fourchette ou en qualitatif, les critères connus et inconnus sont listés, sans somme inventée. Quand l'ajustement par les sorties s'applique, il est une ligne à part, après la formule |
| AC-P5-03 | Aucune zone nommée ; la couleur du vent ne reprend jamais celle des paliers (MET-03) |
| AC-P5-04 | Mouvement réduit : image fixe ; animation en pause quand l'écran est caché (CR-16) |

### P6 — Comparer deux spots, le détour (tâche 6)

Repris de UX-V3 § 10 et du référentiel § 6.7.5.3.

| Id | Critère d'acceptation |
| --- | --- |
| AC-P6-01 | « +X min de route pour +Y points de Favorabilité » seulement si même fenêtre de comparaison, deux notes complètes et données comparables ; sinon « avantage non établi » et la raison |
| AC-P6-02 | Aucun verdict automatique, aucun seuil de détour, aucun score composite |
| AC-P6-03 | Les fenêtres différentes sont signalées (REC-09) |

### P7 — Noter une sortie (tâche 5)

1. « + Noter une sortie » (Home) ou Journal : démarrer le chrono (Start), Pause, Reprise, Stop.
2. **Au Stop, le bilan est demandé** : nombre de bars (0 permis), ou « je ne sais pas » ; jamais de valeur par défaut.
3. La sortie garde la note affichée au moment du départ (Favorabilité, Confiance, version du modèle ; JRN-06) **et le nom du pêcheur**.
4. Ajout de prise isolée possible à tout moment (« + Ajouter une prise »).

| Id | Critère d'acceptation |
| --- | --- |
| AC-P7-01 | Une sortie sans bilan reste `resultat_inconnu` ; jamais comptée comme bredouille (JRN-01) |
| AC-P7-02 | Une bredouille se note en 3 gestes (Start, Stop, « 0 ») (UX-V3 S7) |
| AC-P7-03 | L'effort compté est la durée du chrono, pauses exclues (document 03 § 3) |
| AC-P7-04 | L'instantané de la note est figé au départ et n'est jamais recalculé après coup (JRN-06) |
| AC-P7-05 | Une sortie porte toujours un pêcheur ; sans nom saisi, la sortie est enregistrée et le nom est demandé une fois, sans bloquer |

### P8 — La note s'affine avec mes sorties (NOUVEAU, phase 9 ; décisions du 27 nov. 2026)

1. Après chaque sortie notée complète, la note ajustée du spot se met à jour seule (document 03 § 4).
2. Fiche et cartes : un seul chiffre, sans libellé (AE-04, Félix, 2 déc. 2026) ; la part de tes sorties et le chiffre théorique restent dans le détail de la fiche.
3. Profil, Ajustement des notes : chaque spot ajusté, son nombre de sorties, ses versions, « Remettre à zéro ce spot ».
4. Fiche : rubrique « D'après tes sorties » (conditions des sorties avec prise sur ce spot), rien sous le seuil.

| Id | Critère d'acceptation |
| --- | --- |
| AC-P8-01 | Sous 5 sorties complètes dont 2 avec prise sur le spot, aucune note ajustée ni rubrique : seul ce qui manque est dit : max(0, 5 − sorties) sorties et max(0, 2 − sorties avec prise) sorties avec prise (« encore 1 sortie avec prise ») |
| AC-P8-02 | Un seul chiffre par spot à l'écran, sans libellé ; le détail de la fiche donne la part de tes sorties (calculée sur le spot) et le chiffre théorique |
| AC-P8-03 | Remettre un spot à zéro rend exactement la note théorique ; les versions précédentes restent consultables |
| AC-P8-04 | L'ajustement ne touche jamais la sécurité, l'état « à vérifier », la Confiance ni la publication (document 03 § 4.5) |
| AC-P8-05 | Seules les sorties du pêcheur de l'appareil entrent dans sa note ajustée |

### P9 — Partager des sorties entre pêcheurs (NOUVEAU, phase 9 ; décision du 27 nov. 2026, 6 h 05)

1. Export : choix « retirer les coordonnées de mes spots personnels » proposé (décision du 27 nov.) ; **coché par défaut : proposition de cette phase**, dans le sens de la vie privée (PF-16).
2. Import : les sorties d'un autre pêcheur restent à part, affichées « d'après les sorties de [nom] » ; elles ne touchent pas la note ajustée.
3. Sauvegarde GitHub : une par personne ; avertissement si deux pêcheurs visent le même dépôt.

| Id | Critère d'acceptation |
| --- | --- |
| AC-P9-01 | Importer les sorties d'un autre ne change aucune note ajustée (test d'invariance) |
| AC-P9-02 | L'export partagé ne contient aucune coordonnée de spot personnel si l'option est cochée |
| AC-P9-03 | Deux noms de pêcheur différents dans un même dépôt de sauvegarde déclenchent l'avertissement avant écriture |

### P10 — Retour de terrain vers la fiche commune (décision du 27 nov. 2026, 6 h 14)

Hors de l'application : Félix transmet à Claude une photo ou une note (accès, danger, contrainte de marée) ; la fiche commune est mise à jour au statut INFÉRÉ « d'après Félix », datée, sans aucune donnée du journal (registre Q7-03). **Aucun écran n'est créé** pour cela en V3 : un bouton d'envoi serait un élément non spécifié par une décision (référentiel, phase 9). Une proposition d'écran pourra être faite plus tard, comme un changement.

### P11 — Sortir en bateau ? (tâche 2 ; BATEAU)

Repris de UX-V3 § 6 (BATEAU) et de `docs/SPEC-MOTEUR-BATEAU.md` : bateau enregistré ou saisi (BAT-09), verdict sur le pire moment du créneau, zone par zone, avant les espèces (BAT-03).

| Id | Critère d'acceptation |
| --- | --- |
| AC-P11-01 | Aucun verdict sans bateau enregistré ou saisi (BAT-09) |
| AC-P11-02 | Tant que Félix n'a pas validé les seuils BATEAU (questions 16 à 25, BAT-04), le verdict BATEAU n'est pas mis en ligne ; l'onglet garde le fonctionnement actuel (BAT-01) |
| AC-P11-03 | Aucune Pertinence, aucune note sur 10 ; modèle présenté « d'après tes sorties » (BAT-06, REC-12) |
| AC-P11-04 | Aucun temps de navigation sans profil et abri choisis (BAT-07) |

### P12 — Sauvegarder, exporter, effacer (Profil, Mes données)

| Id | Critère d'acceptation |
| --- | --- |
| AC-P12-01 | Export depuis le Journal et depuis Profil, même action (D-15) |
| AC-P12-02 | Conflit de synchronisation : jamais d'écrasement silencieux ; choix « garder l'une, l'autre ou les deux » (OFF-05) |
| AC-P12-03 | Effacement : confirmation dans la page, focus sur l'action prudente ; aucune boîte du navigateur |

### P13 — Hors ligne (S6)

| Id | Critère d'acceptation |
| --- | --- |
| AC-P13-01 | Bandeau « Hors ligne : données de HH:MM » ; chaque valeur en cache affiche son âge (OFF-03) |
| AC-P13-02 | Marée et lumière calculées sur place ; temps de route « estimation » ; carte et météo disent qu'elles ont besoin du réseau |
| AC-P13-03 | Une sortie notée hors ligne est enregistrée sur l'appareil et marquée « à sauvegarder » |
| AC-P13-04 | **Hors ligne signalé en permanence (PT9-14)** : un signal visible sur chaque écran tant que l'appareil est hors ligne, avec l'heure des dernières données ; au-delà de 12 h, la sécurité passe « à vérifier » (PT9-01) (test T-AFF-11) |

### P14 — Premier lancement

| Id | Critère d'acceptation |
| --- | --- |
| AC-P14-01 | Demande d'autorisation du système une seule fois ; refus sans insistance (UX-V3 § 5) |
| AC-P14-02 | Sans position : phrase d'aide, aucune recommandation, aucune position inventée |

## 5. Écrans

| Id | Écran | Spécification de référence | Ce que la phase 9 fixe en plus |
| --- | --- | --- | --- |
| E01 | Home BORD | UX-V3 § 6 ; PROTOTYPE-V6 § 2 | Top vide (AC-P1-06) ; un seul chiffre, sans libellé (document 04 § 2) |
| E02 | Home BATEAU | UX-V3 § 6 (BATEAU) | gel tant que BAT-04 n'est pas validé (AC-P11-02) |
| E03 | Carte BORD, vue pêche | PROTOTYPE-V6 § 3 ; UX-V3 § 7 | pastille « fourchette » et « qualitatif » (document 04 § 3) |
| E04 | Carte BATEAU | UX-V3 § 2 (B4) ; V3-024 à étudier | — |
| E05 | Météo BORD | PROTOTYPE-V6 § 4 ; UX-V3 § 8 | AC-P5-02 en fourchette |
| E06 | Météo BATEAU (couche Mer) | UX-V3 § 8 point 6 | — |
| E07 | Fiche spot | UX-V3 § 9 | rubriques « D'après tes sorties » (document 03 § 6) et Leurres conseillés (document 04 § 9) |
| E08 | Comparaison | UX-V3 § 10 | — |
| E09 | Feuille de position | UX-V3 § 5 | — |
| E10 | Journal | UX-V3 § 11 ; PROTOTYPE-V6 § 5 | bilan obligatoire au Stop ; pêcheur ; sorties importées à part |
| E11 | Journal : « Les notes de SPUMY face à tes sorties » | JRN-06 ; PROTOTYPE-V6 § 5 | indicateurs agrégés (document 03 § 5) |
| E12 | Profil | UX-V3 § 11 | Pêcheur ; Ajustement des notes ; import |
| E13 | Profil, Mes données | UX-V3 § 11 ; ARCHITECTURE-V3 § 6 | export partagé sans coordonnées privées |
| E14 | Profil, Affichage (dont mode terrain) | UX-V3 § 11 | mode terrain et Aide à prototyper (CR-09, ouvert) ; mode plein soleil (AC-UX-11, PT9-15) |
| E15 | Bateau de la sortie | UX-V3 § 6 (BATEAU 1) | — |
| E16 | Écran de lancement, états vides, hors ligne, erreurs | UX-V3 § 12 ; Design System § 8 | — |

**Écrans de référence visuelle** : les captures du prototype 6.2 et les maquettes de Félix (`docs/design/maquettes-v6/`). Aucun écran ne s'invente à l'intégration : un besoin non couvert ici passe par une décision consignée (référentiel, phase 9).

## 6. Critères d'acceptation UX transverses

| Id | Critère | Preuve |
| --- | --- | --- |
| AC-UX-01 | Test d'utilisabilité T1 à T8 (REVUES § 9) sur l'application intégrée, avec Félix et des proches volontaires ; réussite attendue écrite pour chaque tâche ; T7 obligatoire (fixture 53 / 69) ; **nombre de personnes (PT9-17, Félix, 4 déc. 2026)** : autant de volontaires que possible, 5 visés (K-15 à K-17, UX-04), 3 au minimum, le nombre réel dit dans le résultat ; aucun canal de remarques dans l'application (Félix, 5 déc. 2026, 10 h 29 : « Oublie ce point ») | compte rendu, avant le jalon 4 |
| AC-UX-02 | WCAG 2.2 AA mesuré (axe) dans les deux thèmes, à 320, 375, 390 px et sur bureau (UX-06) | tests automatiques |
| AC-UX-03 | Cibles tactiles de 48 px au moins à l'intégration (MAP-03, D-11) ; 44 px tolérés dans le prototype | test |
| AC-UX-04 | Texte de 12 px au moins ; chiffres tabulaires pour les scores | test |
| AC-UX-05 | Aucun « V2 », « phase », « /10 », « sur 10 », Pertinence, « Sans doute », « % de chances », ni aucun terme interdit de 04 § 7 (« sûr », « sans danger », « Sécurité OK »…) à l'écran (UX-03, REC-12) | test de contenu |
| AC-UX-06 | Un seul slogan, en tête de Home (UX-03) | test de contenu |
| AC-UX-07 | Chargement : squelettes sans statut provisoire (UX-07) | test |
| AC-UX-08 | Toutes les photos marquées « Illustration » (CR-10) | test |
| AC-UX-09 | Critères CR-01 à CR-16 (REVUES § 13), pris tels quels (PF-40) | recette |
| AC-UX-10 | Carte : à chaque niveau de zoom, chaque spot est atteignable en un toucher, ou en touchant son groupe : la carte zoome et sépare ses spots, trois touchers au plus depuis le cadrage de départ ; sa liste s'ouvre quand il ne tient pas à l'écran une fois séparé (délégué par Félix, 17 déc. 2026, 18 h 58) (Félix, 17 déc. 2026, 10 h 02 ; remplace « un toucher de plus au plus »). Les pastilles qui se recouvrent sont regroupées en une pastille de groupe (nombre de spots, meilleure note du groupe) ; la liste ne s'ouvre que s'ils restent groupés au zoom maximal ; zones de toucher de 48 px sans chevauchement (D-11, AC-UX-03). Le toucher choisit toujours le spot montré sous le doigt, jamais un voisin caché (accord de Félix, 2 déc. 2026, 11 h 57 ; défaut constaté sur le site V2, où la pastille de l'Aven et du Bélon recouvre certains jours celle de Trévignon) | test T-AFF-09 |
| AC-UX-11 | **Accessibilité retenue (PT9-15, Félix, 5 déc. 2026, 10 h 29 : « OK sauf le point 1 »)** : mode plein soleil dans Profil, Affichage (texte de 16 px au moins, contraste de 7:1 au moins) ; application utilisable avec le texte du téléphone agrandi (200 %) et au clavier. Écarté : le bilan de fin de sortie en gros boutons, la saisie actuelle reste | test T-ACC-08 |
