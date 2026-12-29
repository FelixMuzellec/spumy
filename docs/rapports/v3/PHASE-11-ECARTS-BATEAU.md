# Phase 11 — écarts BATEAU restant à traiter (livrable P11-L3)

Livrable du référentiel, [§ PHASE 11](../../SPUMY_MASTER_PROMPT.md#phase-11-----stabilisation-et-validation-bord) : « liste des écarts BATEAU restant à traiter ». Périmètre : [`docs/phases/PHASE-11-PERIMETRE.md`](../../phases/PHASE-11-PERIMETRE.md). Première version : 28 déc. 2026 (session 1) ; complétée par le rapport de non-régression BATEAU (P11-L2) et relue par le contrôle séparé.

Le mode BATEAU en ligne est celui de la V2 (`src/bateau/`, `index.html` ; lien « Offshore » de la V3). Félix a reporté le mode BATEAU de la V3 en phase 12 (11 déc. 2026, 20 h 34, journal). Rien n'en est construit en phase 11, sauf ce qu'exige le verrou : aucune régression du mode BATEAU en ligne.

## Écarts rattachés à la phase 12 (décision datée de Félix)

| N° | Écart | Identifiants | Source | Phase |
| --- | --- | --- | --- | --- |
| 1 | Position automatique à l'ouverture, partie BATEAU (P11-BAT-POS). INFÉRÉ : le mode BATEAU en ligne n'a ni position de référence à l'ouverture ni feuille de position ; la règle de Félix s'y appliquera avec le mode BATEAU V3 ; rattachement confirmé par Félix le 29 déc. 2026, 3 h 18 (« Oui phase 12 ») | T-BAT-07 | Félix, 26 déc. 2026, 12 h 00 ; rattachement à confirmer par Félix | 12 |
| 2 | Espèces BATEAU : calamar, dorade (grise, *Spondyliosoma cantharus*, INFÉRÉ, à préciser) et dorade royale (*Sparus aurata*) | BAT-05, T-BAT-11 | Félix, 26 déc. 2026, 1 h 26 ; rattachée à la phase 12 le 28 déc. 2026 | 12 |
| 3 | Seuils de vent BATEAU (force 4 « à vérifier », force 5 « non recommandé », rafales) | T-BAT-01 | report du 11 déc. 2026 | 12 |
| 4 | Houle BATEAU (seuils B, C, D, facteur 1,25, cambrure) | T-BAT-02 | idem | 12 |
| 5 | Zones au-delà du temps de route maximal, rangées dans « Plus loin » | T-BAT-03 | idem | 12 |
| 6 | Scénarios B1 à B16 de `SPEC-MOTEUR-BATEAU.md` | T-BAT-04 | idem | 12 |
| 7 | Règles SEC_ORAGE et SEC_DONNEES | T-BAT-05, T-BAT-06 | idem | 12 |
| 8 | Parcours BATEAU de la V2 repris sur l'application V3 | T-BAT-07, BAT-01 | idem | 12 |
| 9 | Bateau de la sortie (profil ou saisie) ; aucun verdict sans l'un ou l'autre | T-BAT-08, BAT-09, AC-P11-01 | idem | 12 |
| 10 | SEC_MER et SEC_CATEGORIE sur la même hauteur | T-BAT-09 | idem | 12 |
| 11 | Donnée inconnue = plage entière ; multi-espèces | T-BAT-10 | idem | 12 |
| 12 | Critères des espèces (ni « proies » ni « saison ») | T-BAT-11 | idem | 12 |
| 13 | Confiance BATEAU (six dimensions, minimum) | T-BAT-12 | idem | 12 |
| 14 | Seuils BATEAU validés par Félix avant toute mise en ligne | AC-P11-02, BAT-04 | idem | 12 |
| 15 | Aucune Pertinence, aucune note sur 10, modèle « d'après tes sorties » | AC-P11-03, BAT-06 | idem | 12 |
| 16 | Aucun temps de navigation sans profil et abri | AC-P11-04, BAT-07 | idem | 12 |
| 17 | Couche Mer en BATEAU seulement | T-MET-01, MET-02 | idem | 12 |
| 18 | Navigateurs Safari (WebKit) et Firefox | PF-44 (version V3) | registre des pare-feux | 12 |
| 19 | Bonus à étudier : carte marine (épaves, hauts-fonds) | V3-024 | Félix : « pas obligatoire aujourd'hui » | à décider |

## Écarts trouvés par la non-régression de la phase 11

Aucun à ce jour (28 déc. 2026, session 1). Le rapport de non-régression BATEAU (P11-L2, session 2) les ajoutera ici, chacun avec sa gravité et sa phase ; un défaut critique du mode BATEAU en ligne est traité en phase 11 (verrou du référentiel).
