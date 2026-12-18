# Phase 10 : ajouts demandés par Félix (7 et 10 déc. 2026)

Ces demandes s'ajoutent aux restes de la phase 10 (`SPUMY_AUDIT_CONTINUITY.md`, « Restes, dans l'ordre »). Elles sont traitées après ces restes, ou plus tôt si le travail en cours les touche, et avant le rapport. Félix les a présentées comme un travail « en même temps que la v10 » (7 déc.). Elles sont consignées au journal des décisions.

## A. Nouvel onglet : aide au choix du grammage

**Demande de Félix.**
- 7 déc. 2026, 14 h 51 : « intègre ce tableau dans l'application côté leurre ».
- 10 déc. 2026, 13 h 50 : « Le tableau que je t'ai donné est un exemple pour calculer le poids du leurre nécessaire en fonction de la profondeur et du courant. Celui-ci peut être une aide et faire l'objet d'un nouvel onglet. »

**Le tableau d'exemple.** Capture d'un site breton de pêche (nom de domaine terminé par « de-peche-bretagne.fr », ouvert depuis Facebook), qui cite les repères de Thierry Cendrier publiés sur Peche.com en 2024 :

| Situation | Tête plombée |
|---|---|
| Bord, fond de 1 à 4 m | 3 à 10 g (du bord, il part de 5 g) |
| Courant faible, slug | 10 g |
| Courant faible, shad en grattage | 15 g |
| Courant faible, shad dense | 21 g |
| Courant soutenu, à la volée | 20 g |
| Courant soutenu, en traction | 28 à 35 g |

Contexte donné par la source : « hors bord », un bateau sur 10 m de fond ; courant faible sous 1 nœud, soutenu de 2 à 4 nœuds. Le vent, le courant et le volume du leurre font monter le grammage. Statut : `À VÉRIFIER`. Retrouver l'article de Peche.com, source primaire, et en citer l'auteur, la date et le lien. Un repère qui reste de seconde main est affiché avec la source qui le rapporte, jamais sans source.

**Ce qu'il faut faire.**
- **Spécifier d'abord** (cahier des charges et critères d'acceptation, avec tests).
  - Nouvel onglet ajouté à la barre d'onglets (`01`, UX-05, UX-08) ; changement demandé par Félix, à inscrire comme tel.
  - **Entrées :**
    - la profondeur, saisie ou reprise de la fiche du spot si elle est sourcée ; jamais de courbe de profondeur sans données réelles (V3-028) ;
    - le courant, **exprimé en nœuds** (Félix, 10 déc. 2026, 14 h 00 : « le courant s'exprimera en nœud ») : la vitesse vient d'une donnée sourcée et fiable si elle existe, sinon l'utilisateur la saisit. Les repères de la source se lisent ainsi : « faible » en dessous de 1 nœud, « soutenu » de 2 à 4 nœuds.
      - Entre 1 et 2 nœuds, les deux repères sont montrés, avec la mention qu'on est entre les deux (INFÉRÉ), sans valeur inventée.
      - Au-delà de 4 nœuds, aucun repère n'est donné ; l'écran le dit.
    - la technique : slug, shad en grattage, shad dense, volée, traction ;
    - le vent ;
    - le volume du leurre.
  - **Sortie :** une plage de grammage, avec son explication, de la règle générale au cas présent (V3-029), et sa source.
- **Mettre en œuvre la partie BORD** dans cette phase.
  - Les repères BATEAU, donnés pour 10 m de fond, attendent la phase BATEAU : le mode BATEAU n'est ni cassé ni changé.
  - Les règles habituelles s'appliquent : Design System validé, mode plein soleil, texte agrandi et clavier, qualité d'affichage au meilleur niveau.
  - L'outil est une aide : il n'entre ni dans la Favorabilité ni dans la sécurité.

## B. Spots du bord à intégrer (Félix, 7 déc. 2026, 14 h 51)

Règles habituelles de qualification :
- deux éditeurs indépendants qui nomment le poste ;
- aucune page réservée aux membres, aucune connexion ;
- les données OSM ne sont jamais stockées ;
- accès, stationnement, risques et réglementation vérifiés ;
- statut `candidate` tant qu'une seule source existe ;
- aucun spot V2 supprimé.

1. **Porte du Homet, Cherbourg (Manche).**
   - Source : un commentaire YouTube vieux d'environ un an, dans lequel l'auteur d'une vidéo de prise d'un bar dit avoir pêché « à Cherbourg à la porte du Homet ».
   - À vérifier en priorité : le droit d'accès. Le Homet touche au port militaire, avec des zones réglementées ou interdites. Un poste dont l'accès est interdit n'entre pas ; il est consigné comme écarté, avec sa source.
2. **Pellay.**
   - Source : une photo de Félix (panneau « Pellay », impasse, terre-plein, pins, armoiries d'une commune). La photo n'a pas de position GPS. Félix précise (10 déc. 2026, 13 h 57) : « Pellay désigne un lieu-dit situé à Beuzec-Cap-Sizun », la même commune que la Pointe du Millier.
   - Situer le lieu-dit par des sources publiques (cadastre, IGN, BAN), et le rapprocher de la Pointe du Millier et de `trenaouret` (même secteur ?).
   - Si aucune source publique n'en fait un poste de pêche, c'est un spot personnel de Félix : il reste hors du dépôt public (CLAUDE.md : « ni coordonnée de spot personnel »), et on demande à Félix s'il veut le rendre public.
   - La photo n'entre jamais dans le dépôt.
3. **Pointe du Millier, Beuzec-Cap-Sizun (Finistère).**
   - La fiche `trenaouret` cite déjà « le parking de la pointe du Millier ».
   - Décider, selon les règles de dédoublonnage, entre une fiche à part et le même poste.
   - Sources, accès et risques à documenter.

## C. Spot bateau (Félix, 10 déc. 2026, 13 h 50)

Félix a transmis un premier spot bateau non vérifié. Les spots bateau sont personnels : sa position et son nom ne sont jamais écrits dans le dépôt public. Ils sont donnés à part, dans la consigne de la session. Il sera ajouté aux spots bateau de Félix quand leur écran existera (phase BATEAU), ou par Félix lui-même. Une vérification sur des cartes publiques peut être faite sans rien enregistrer.

## Résultats (relance du 10 déc. 2026, 18 h 31)

### A. Aide au grammage : spécifiée et mise en œuvre pour le BORD

- Source primaire retrouvée : Thierry Cendrier, « Quel grammage de tête plombée faut-il utiliser pour la pêche du bar ? », Peche.com, 6 juin 2024, https://www.peche.com/article/34833/quel-grammage-de-tete-plombee-faut-il-utiliser-pour-la-peche-du-bar. Le tableau reçu en est un relais de seconde main ; il omet « 25 g pour gratter » en courant soutenu. Statut : sourcé, niveau 3 (retour d'expérience d'un auteur).
- Spécification : `docs/specifications-v3/09-AIDE-GRAMMAGE.md` (AG-01 à AG-10), soumise à Félix. Mise en œuvre : `src/app/v3/grammage.js`, onglet « Grammage » (`src/app/v3/ecrans.jsx`), après Journal dans la barre ; `tests/grammage-v3.mjs` 13/13, `tests/bord-v3.mjs` (section 10). Les repères BATEAU (traction, shad dense, 10 et 20 m) attendent la phase BATEAU ; le mode BATEAU n'est pas touché.

### B. Spots du bord

1. **Porte du Homet, Cherbourg : non intégré, consigné comme écarté pour l'instant.** Une seule mention, un commentaire YouTube (ni éditeur, ni second groupe de sources). Les pages publiques lues le 10 déc. 2026 décrivent la « voie du Homet » comme une ancienne voie ferrée devenue voie piétonne et cyclable, de la gare à la porte du Midi de l'arsenal, ouverte au public à partir du 2 août 2024 (Tendance Ouest, 30 juil. 2024, https://www.tendanceouest.com/actualite-421119-cherbourg-la-voie-du-homet-bientot-praticable-une-date-devoilee) ; aucune ne parle de pêche, ni des limites du port militaire, ni d'une « porte du Homet ». Sans deuxième source qui nomme le poste et sans droit d'accès établi au bord de l'eau, aucune fiche n'est créée (pas même `candidate`). À reprendre si une source publique de pêche nomme le poste et que l'accès est vérifié (préfecture maritime, Marine nationale).
2. **Pellay, Beuzec-Cap-Sizun : hors du dépôt.** Le lieu-dit existe dans les adresses publiques (code postal 29790) ; aucune source publique n'en fait un poste de pêche. C'est donc un spot personnel : ni sa position ni sa photo n'entrent dans le dépôt. Question posée à Félix : veut-il le rendre public ?
3. **Pointe du Millier, Beuzec-Cap-Sizun : même poste que `trenaouret`, pas de fiche à part.** La fiche `trenaouret` part déjà du parking de la pointe du Millier (approche V2 : escaliers, cale de Pors Lanvers, GR34 ; parking BD TOPO à 432 m du poste, 9 min à pied selon l'IGN). Les pages publiques lues (Routard, Visorando, patrimoine.bzh, ZNIEFF) décrivent la pointe, son phare et la randonnée vers Trénaouret ; aucune n'en fait un poste de pêche distinct. Règle de dédoublonnage : même accès, aucune source de pêche indépendante → même poste. Aucun spot V2 supprimé.

### C. Spot bateau

Reçu et gardé hors du dépôt (aucun nom, aucune position ici) ; à reprendre dans l'écran des spots bateau personnels de la phase BATEAU.
