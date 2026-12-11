# 09 — Aide au choix du grammage (onglet « Grammage »)

Phase 10 V3, 10 déc. 2026. Statut : **PROPOSÉ, soumis à la validation de Félix** (rapport de la phase 10). Changement demandé par Félix : 7 déc. 2026, 14 h 51 (« intègre ce tableau dans l'application côté leurre ») ; 10 déc. 2026, 13 h 50 (« un exemple pour calculer le poids du leurre nécessaire en fonction de la profondeur et du courant […] faire l'objet d'un nouvel onglet ») ; 10 déc. 2026, 14 h 00 (« le courant s'exprimera en nœud »). Demande détaillée : `docs/phases/PHASE-10-AJOUTS-FELIX.md` § A.

## 1. Source

- **Source primaire, retrouvée** : Thierry Cendrier, « Quel grammage de tête plombée faut-il utiliser pour la pêche du bar ? », Peche.com, publié le 6 juin 2024, https://www.peche.com/article/34833/quel-grammage-de-tete-plombee-faut-il-utiliser-pour-la-peche-du-bar (lue le 10 déc. 2026). Expérience de l'auteur, présentée par lui comme « une base », pas une vérité.
- **Relais de seconde main** (le tableau envoyé par Félix, site breton ouvert depuis Facebook) : il résume la même source ; il omet le repère « 25 g pour gratter » en courant soutenu. Le repère affiché suit la source primaire.
- Article plus récent lu pour contrôle (Max Billac, Figaro Nautisme, déc. 2026) : aucun chiffre, il refuse un « tableau universel » ; il confirme seulement la règle générale (le plus léger qui garde la trajectoire). Pas cité comme repère.

Statut des repères : `À VÉRIFIER` → **sourcés** (une source primaire nommée, datée, liée) ; niveau de preuve : retour d'expérience d'un auteur (niveau 3, « retour local »), jamais une règle validée.

## 2. Repères retenus (source primaire)

| Cas | Repère | Mode |
|---|---|---|
| Base générale | « à la volée, sans vent et peu de courant, 1 g par mètre » | bord et bateau |
| Bord, fond de 1 à 4 m | départ 5 g en linéaire, de 3 à 10 g au cours de la sortie ; grattage en travers du courant : 2 g de plus ; slug à la volée : 2 g de moins | BORD |
| Bateau, 10 m, courant de moins de 1 nœud | 21 g shad dense, 15 g pour gratter, 10 g slug ; 20 m : 10 g de plus | BATEAU (phase BATEAU) |
| Bateau, 10 m, courant soutenu de 2 à 4 nœuds | 28 à 35 g en traction, 25 g pour gratter, 20 g à la volée | BATEAU ; montré en BORD comme repère bateau, dit comme tel |
| Vent, volume du leurre | le vent (sens de la dérive, contraire, travers) et un leurre volumineux demandent plus de plomb ; un slug moins qu'un shad | qualitatif, aucun gramme |

## 3. Cahier des charges (BORD, cette phase)

- **Onglet** « Grammage » ajouté à la barre (UX-05, UX-08), après Journal (atteint en faisant défiler) ; ordre modifiable dans Profil comme les autres. L'ancienne ancre `#leurres` des guides y mène (OPS-04).
- **Entrées** : profondeur (m) saisie ; courant (nœuds) saisi ; technique (shad en linéaire, shad en grattage, slug à la volée) ; vent (calme, du vent) ; volume (petit et souple, moyen, gros ou paddle rigide). Un spot peut être choisi : sa fiche ne donne que son texte sourcé de profondeur et de courant, à lire ; aucune profondeur ni vitesse n'est déduite d'une fiche (les fiches n'ont pas de valeur chiffrée), aucune courbe de profondeur sans données réelles (V3-028).
- **Sortie** : un repère (gramme de départ, plage quand la source en donne une), son libellé de cas, la règle générale puis le cas présent (V3-029), les remarques (vent, volume, slug, ajuster de la moitié au double), et la source avec son lien.
- **Courant** : moins de 1 nœud, repère faible ; de 1 à moins de 2 nœuds, les deux repères montrés, avec la mention « entre les deux » (INFÉRÉ), sans valeur intermédiaire ; de 2 à 4 nœuds, repère soutenu (bateau, 10 m), dit comme tel ; au-delà de 4 nœuds, aucun repère, et l'écran le dit.
- **Hors périmètre** : la traction et le shad dense (techniques du bateau) attendent la phase BATEAU ; le mode BATEAU n'est ni changé ni masqué. L'aide n'entre ni dans la Favorabilité ni dans la sécurité.
- **Affichage** : Design System validé (classes du prototype : `card`, `chip`, `meta`), mode plein soleil, texte agrandi, clavier ; aucun terme interdit.

## 4. Critères d'acceptation et tests

| Id | Critère | Test |
|---|---|---|
| AG-01 | sans profondeur ou sans courant : aucun repère, ce qui manque est écrit | `tests/grammage-v3.mjs` |
| AG-02 | bord 1 à 4 m, courant faible : 5 g (linéaire), 7 g (grattage), 3 g (slug), plage 3 à 10 g | idem |
| AG-03 | au-delà de 4 m : base de 1 g par mètre seulement, sans plage inventée | idem |
| AG-04 | bornes du courant : 0,99 faible ; 1 et 1,99 « entre les deux » (deux repères, mention INFÉRÉ) ; 2 et 4 soutenu ; 4,01 aucun | idem |
| AG-05 | au-delà de 4 nœuds : aucun repère, l'écran le dit | idem et `tests/bord-v3.mjs` |
| AG-06 | courant soutenu : repère « en bateau, sur 10 m de fond » dit comme tel | idem |
| AG-07 | vent, gros volume : vers le haut de la plage, aucun gramme inventé | idem |
| AG-08 | source primaire citée (auteur, éditeur, date, lien) à l'écran | idem et `tests/bord-v3.mjs` |
| AG-09 | explication de la règle générale au cas présent | idem |
| AG-10 | onglet atteint par la barre et par l'ancienne ancre `#leurres` ; aucun terme interdit ; plein soleil | `tests/bord-v3.mjs` |
