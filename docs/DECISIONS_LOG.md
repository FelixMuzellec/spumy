# Journal des décisions — SPUMY V3

Format ADR. Le registre des exigences (`docs/REQUIREMENTS.md`) et la vision (`docs/VISION-V3.md`) sont validés par le même jeton (20 nov. 2026, 4 h 25). Une décision « validée » vient de Félix (date et heure) ou du référentiel maître (`docs/SPUMY_MASTER_PROMPT.md`). Une décision « proposée » attend Félix et ne s'applique pas encore. Ce journal passe avant le référentiel en cas de contradiction, sauf en matière de sécurité, de protection et de préservation des données (référentiel, ordre de priorité).

## Index

| ADR | Décision | Statut |
| --- | --- | --- |
| V3-001 | La V3 suit le référentiel V4.1.13 ; le prompt V2 s'arrête | VALIDÉE (Félix, 20 nov. 2026, 0 h 58) |
| V3-002 | Logo BRAND repris, invariants ; Inshore et Offshore facultatifs ; photos transmises utilisables | VALIDÉE (Félix, 20 nov. 2026, 0 h 58) |
| V3-003 | Réserve P1-14 de la phase 1 acceptée | VALIDÉE PAR INFÉRENCE (jeton de phase 2, 20 nov., 1 h 24) |
| V3-004 | Lien Drive retiré de la copie publique du référentiel | APPLIQUÉE (mineure, réversible) |
| V3-005 | Usage : Félix et quelques proches, gratuit, non commercial | VALIDÉE (Félix, 20 nov. 2026, 1 h 30) |
| V3-006 | Deux scores : Favorabilité et Confiance ; Pertinence dépréciée | VALIDÉE (référentiel § 9.1) |
| V3-007 | Aucun secteur ; position de référence dynamique ; 60 min de route au plus en BORD | VALIDÉE (référentiel § 0.2, § 8.1) |
| V3-008 | Une seule application à deux modes, catalogue de spots unique, hébergement statique, stack conservée | VALIDÉE (jeton de phase 3, 20 nov. 2026, 4 h 25) |
| V3-009 | Temps de route BORD par la Géoplateforme IGN (isochrone, puis itinéraire) | VALIDÉE (jeton de phase 3, 20 nov. 2026, 4 h 25) |
| V3-010 | Position : « Me géolocaliser » et « Saisir une position » ; pas de localisation par l'adresse IP | VALIDÉE (jeton de phase 3, 20 nov. 2026, 4 h 25) |
| V3-011 | Vigilance Météo-France lue par un petit relais gratuit qui garde la clé | VALIDÉE (Félix, 20 nov. 2026, 4 h 18) |
| V3-012 | Fond de carte : Plan IGN, OpenStreetMap en secours ; aucun préchargement hors ligne | VALIDÉE (jeton de phase 3, 20 nov. 2026, 4 h 25) |
| V3-013 | Données de l'utilisateur sur l'appareil, sans compte ; sauvegarde GitHub et export gardés | VALIDÉE (jeton de phase 3, 20 nov. 2026, 4 h 25) |
| V3-014 | Branche BATEAU de la phase 13 reprise en V3 (Pertinence retirée, seuils à valider) | VALIDÉE (Félix, 20 nov. 2026, 4 h 18) |
| V3-015 | Ancienne note sur 10 retirée ; modèle BATEAU présenté « d'après tes sorties » | VALIDÉE (Félix, 20 nov. 2026, 4 h 18) |
| V3-016 | Une place du Top 3 réservée à un spot admissible à 15 min ou moins de ta position | VALIDÉE (Félix, 20 nov. 2026, 4 h 18) |
| V3-017 | Navigation : Décision, Carte, Journal, Profil, Matériel ; bascule BORD / BATEAU | VALIDÉE (référentiel § 6.4) ; **remplacée en partie par V3-023** (jalon 1) |
| V3-018 | Identifiants de spot V2 gardés comme identifiants V3 | VALIDÉE (jeton de phase 3, 20 nov. 2026, 4 h 25) |
| V3-019 | Point de retour `v2-final` ; branches gardées | VALIDÉE (Félix, 23 nov. 2026, 19 h 07) ; **exécutée** : étiquette `v2-final` sur bb4f940, publiée par Félix le 23 nov. à 20 h 00 (Release « v2-final — V2 publiée (10.0) ») |
| V3-020 | Contrats typés par JSDoc et contrôle `tsc --checkJs`, sans migration TypeScript | VALIDÉE (jeton de phase 3, 20 nov. 2026, 4 h 25) ; appliquée en Phase 4 |
| V3-021 | Seuil du filtre « Favorables » : **75** (début de « Très bon ») | VALIDÉE (Félix, 20 nov. 2026, question 9) |
| V3-022 | Design System V3 : jetons dans `src/design/v3/tokens.js`, CSS généré, repère de valeur des jauges ; pastilles revues par V3-025 | VALIDÉE AVEC RÉSERVES (jalon 2, Félix, 20 nov. 2026, 15 h 40 ; voir V3-027) |
| V3-023 | Jalon 1 : Home (ex-Décision), onglet Météo, barre de 4 onglets modifiable, glissement entre onglets, position automatique ou manuelle, horaires mis en avant, courbe de marée dans la fiche, vent dans la comparaison, bateau enregistré ou saisi | VALIDÉE (Félix, 20 nov. 2026, 13 h 46) |
| V3-024 | Carte marine (épaves, hauts-fonds) en couche BATEAU | BONUS À ÉTUDIER (Félix : « pas obligatoire aujourd'hui ») |
| V3-025 | Refonte visuelle après le jalon 2 : photos en grand, cartes à photo, disque de score, pastilles-étiquettes avec score, nuit marine par défaut, barre déplaçable à la souris | VALIDÉE AVEC RÉSERVES (jalon 2, Félix, 20 nov. 2026, 15 h 40 ; voir V3-027) |
| V3-026 | Pas de vraies photos de spots : photos d'illustration seulement, marquées « Illustration » | VALIDÉE (Félix, 20 nov. 2026, 15 h 02 : « trop lourd pour l'application ») |
| V3-027 | Jalon 2 : direction visuelle, principes du Design System et prototype version 5.2 ; 6 réserves suivies | VALIDÉE AVEC RÉSERVES (Félix, 20 nov. 2026, 15 h 40) |
| V3-028 | Prototype version 6 d'après les maquettes de Félix : Home, Carte vue pêche, Météo vue conditions ; slogan autorisé ; Shore / Offshore ; finition et qualité d'information « top tier » ; pas de retour sur ce qui est validé | VALIDÉE (Félix, 23 nov. 2026, 5 h 58 à 6 h 22) ; réalisation au feu vert |
| V3-029 | Finalité des onglets : Carte = typologie du terrain et ses effets sur la pêche du bar ; Météo = chaque élément météo et son effet, expliqués scientifiquement ; toujours du général au spécifique | VALIDÉE (Félix, 23 nov. 2026, 6 h 59 et 7 h 03) |
| V3-030 | Juger les notes de SPUMY sur le journal de sorties et faire s'affiner le modèle, par la boucle contrôlée du référentiel | VALIDÉE (Félix, 23 nov. 2026, 8 h 11) |
| V3-031 | Moteur BORD : 21 questions de conception provisoires (D6-01 à D6-21), à arbitrer après les phases 8 et 9 | DÉCIDÉE EN GRANDE PARTIE (Félix, 2 déc. 2026 : AP-01 à AP-13, `docs/specifications-v3/02-CONTRAT-MOTEUR-BORD.md` § 0 bis) ; seuils de rafales décidés le 2 déc. à 10 h 53 ; lumière décidée le 3 déc. à 14 h 22 (AP-06 bis, 15 points) ; reste la validation d'ensemble (statut mis à jour par la revue de cohérence du 3 déc. 2026) |
| — | Félix, 10 déc. 2026, 14 h 00 : « le courant s'exprimera en nœud » (onglet d'aide au grammage) | Courant saisi et affiché en nœuds ; repères de la source : faible sous 1 nœud, soutenu de 2 à 4 nœuds ; entre 1 et 2 nœuds, les deux repères montrés (INFÉRÉ) ; au-delà de 4 nœuds, aucun repère (`docs/phases/PHASE-10-AJOUTS-FELIX.md`, A) | VALIDÉE |
| — | Félix, 10 déc. 2026, 13 h 57 : « Est-ce que tu pourras aussi remplacer la V2 avec la version actuelle de la V3, à partir de maintenant, dès qu'une phase est terminée? » ; à la question de Claude (V3 sans mode BATEAU ni carte finie ; options : V3 à côté puis bascule, remplacement tout de suite, rien pour l'instant), réponse vers 14 h : « Rien publier pour l'instant » | Aucune publication : la V2 reste seule en ligne, rien n'est fusionné dans `main` ; la publication de la V3 sera reparlée plus tard avec Félix | VALIDÉE |
| — | Félix, 10 déc. 2026, 13 h 57 : « Pellay désigne un lieu-dit situé à Beuzec-Cap-Sizun » | Point B.2 de `docs/phases/PHASE-10-AJOUTS-FELIX.md` précisé : commune connue, à rapprocher de la Pointe du Millier et de `trenaouret` ; règle inchangée sur un spot personnel | VALIDÉE |
| — | Félix, 11 déc. 2026, 1 h 08 (heure de lecture par Claude), après la clôture de la phase 10 : « je ne veux pas d'informations à vérifier sur la carte. Je veux simplement une information quand il y a un réel danger avéré » ; Home garde ses 3 spots (« si on veut plus de sites, on regarde la carte ») ; « sur Home tu dois afficher des sites non vérifiés au départ s'il n'y a pas assez de sites vérifiés. Pas besoin de bouton » ; « la carte doit afficher les spots à une heure de route de base mais on doit pouvoir zoomer et dézoomer pour afficher moins ou plus de spots » ; « déverse la V3 dans main » (V3 publiée à côté, `bord-v3/`, choix « V3 à côté » de la même conversation) | Home : 3 cartes ; les spots vérifiés d'abord (Top du moteur inchangé : PF-27, REC-05) ; s'il en manque, les mieux notés non vérifiés complètent, à part, sous « Sécurité non vérifiée », chacun avec ce qui n'a pas pu être vérifié ; jamais un spot non recommandé. Carte : aucune mention « à vérifier » ; « ! » seulement pour un danger avéré (AP-09) ; cadrage de départ sur les spots à 1 h de route ou moins, les autres apparaissent en dézoomant (RTE-01 : seuil de la recommandation, pas de l'affichage). La fiche dit toujours ce qui n'a pas pu être vérifié ; aucune règle de sécurité assouplie (le rapprochement avec la règle stricte AP-09 a été expliqué à Félix) | VALIDÉE (Félix) |
| — | Félix, 10 déc. 2026, 13 h 50 : « planifie la reprise de la phase 10 » ; « Termine ce que tu avais commencé préalablement dans cette conversation. Le tableau que je t'ai donné est un exemple pour calculer le poids du leurre nécessaire en fonction de la profondeur et du courant. Celui-ci peut être une aide et faire l'objet d'un nouvel onglet » ; « Je te joins un premier spot de bateau non vérifié » ; « si tu entres dans ta limite planifie la reprise automatique de ton travail » | Reprise de la phase 10 planifiée (10 déc. à 18 h 31, secours à 23 h 31). Nouvel onglet d'aide au grammage (profondeur, courant, technique), changement de la barre d'onglets demandé par Félix, à spécifier puis à mettre en œuvre pour le BORD en phase 10 ; repères BATEAU à la phase BATEAU. Spot bateau personnel : hors du dépôt public. Détail : `docs/phases/PHASE-10-AJOUTS-FELIX.md` | VALIDÉE |
| — | Félix, 7 déc. 2026, 14 h 51 (avec trois captures : un tableau de grammage de tête plombée, un commentaire YouTube, une photo d'un panneau « Pellay ») : « Reprends ce travail en même temps que la v10 mais intègre ce tableau dans l'application côté leurre. Par ailleurs intègre les spots indiqués sur les photos et le spot Pointe du millier à beuzec cap sizun » | Spots du bord à qualifier en phase 10 : Porte du Homet (Cherbourg ; droit d'accès à vérifier, port militaire), Pellay (photo de Félix, lieu à identifier ; spot personnel hors du dépôt si aucune source publique), Pointe du Millier (Beuzec-Cap-Sizun ; à rapprocher de la fiche `trenaouret`). Détail : `docs/phases/PHASE-10-AJOUTS-FELIX.md` | VALIDÉE |
| — | Félix (4 déc. 2026, 12 h 03) : « APPROVED — PROCEED TO PHASE 10 » — ouverture de la phase 10 le 10 déc. 2026 à 8 h 02 par la tâche planifiée (session neuve) : phase 9 VALIDATED (Félix, 4 déc. 2026, 12 h 01), ses 21 points ouverts tous tranchés (4 déc., 19 h 00 ; 5 déc., 10 h 29) | Branche `claude/v3-phase-10-implementation-bord` partie de `claude/v3-phase-09-specifications-finales`, proposition en brouillon vers elle ; premier travail : report des 21 points dans les spécifications et leurs tests (`docs/phases/DECISIONS-2026-12-04-POINTS-PHASE-9.md`) ; puis implémentation BORD selon les spécifications validées seulement ; mode BATEAU jamais cassé, masqué ni dégradé ; aucun spot V2 supprimé ; Design System validé tel quel ; aucune règle de sécurité assouplie (dérogation `cross-spawn` close le 6 déc.) ; journal de Félix hors du dépôt ; arrêt à la fin de la phase, jamais de phase 11 sans son jeton | CONSTAT |
| — | Félix, 5 déc. 2026, 14 h 47 : « C'est durant la 13 min de la vidéo » (témoignage de Ludovic Bigot, point n° 8) | Passage du témoignage situé pendant la 13e minute de la vidéo ; statut inchangé (témoignage N5, cas d'épreuve) | VALIDÉE |
| — | Félix, 5 déc. 2026, 10 h 29 : « 8. Je t'ai mis un print screen de la vidéo youtube. 15. OK sauf le point 1. 17. Oublie ce point. » | N° 8 : source du témoignage identifiée (vidéo YouTube « Top 5 des leurres pour pêcher le bar du bord en hiver (Avec Ludovic BIGOT) », chaîne « La grange de Tom Sawyer », publiée un 19 déc. ; passage à horodater) ; n° 15 : mode plein soleil et usage au texte agrandi et au clavier retenus, bilan de fin de sortie en gros boutons écarté ; n° 17 : aucun canal de remarques dans l'application. Plus aucun des 21 points n'est à décider (`docs/phases/DECISIONS-2026-12-04-POINTS-PHASE-9.md`) | VALIDÉE |
| — | Félix, 4 déc. 2026, 19 h 00, réponses aux 21 points restés ouverts de la phase 9 (P-1 à P-3, 14 points de l'optimisation, 4 points de la passe 4), présentés en une fois à sa demande : réponses recopiées telles quelles dans `docs/phases/DECISIONS-2026-12-04-POINTS-PHASE-9.md` | 18 points validés, dont le n° 14 dans la version de Félix (accueil : éléments de base d'abord, hors ligne signalé) et le n° 20 délégué à Claude ; n° 3 avec la remarque du multi-espèces en BATEAU ; n° 7 tranché avec les sources ajoutées ; n° 8 expérimental, avec le témoignage rapporté de Ludovic Bigot en cas d'épreuve ; n° 15 (accessibilité) et canal de remarques du n° 17 À DÉCIDER. Report dans les spécifications et leurs tests : premier travail de la phase 10 | VALIDÉE ; n° 15 et canal du n° 17 À DÉCIDER |
| — | Jeton « APPROVED — PROCEED TO PHASE 10 » (Félix, 4 déc. 2026, 12 h 03, réponse à la question de Claude ; demandé à 12 h 01 : « Je valide la phase 9. Est-ce que tu peux programmer la phase 10 à 15H01 aujourd'hui et une relance. »). Phase 10 (« Implémentation BORD ») lancée le 4 déc. 2026 à 15 h 01 dans une session neuve, relance à 20 h 01 ; arrêt à sa fin ; jamais de phase 11 sans son jeton | VALIDÉE |
| — | Félix, 4 déc. 2026, 12 h 01 : « Je valide la phase 9 » ; « J'autorise à ne pas respecter la règle de sécurité de façon exceptionnelle pour cette phase concernant cross-spawn » | Phase 9 VALIDATED par Félix (validation d'ensemble). Lecture de Claude (INFÉRÉ) : cette validation ne tranche pas les points encore ouverts du § 12 du rapport (P-1 à P-3, les 14 points de l'optimisation, les points de la passe 4) ; ils restent À DÉCIDER et sont présentés en phase 10, un à la fois, quand le travail les touche. Dérogation à la règle des 7 jours (PF-47) étendue à la phase 10, pour `cross-spawn` seulement : exception `cross-spawn@7.1.2` jusqu'au 6 déc. 2026, date où la version passe le délai d'elle-même ; aucune autre règle de sécurité n'est assouplie | VALIDÉE |
| — | Félix, 4 déc. 2026, 11 h 53 (heure de lecture par Claude), à la question 1 de la passe 4 (nuit et seul à bord en BATEAU, revue du 3 déc., constat 5) : « Question 1 : je pense que la question se posera rarement donc je te laisse la main. » | Délégation : la recommandation de Claude est retenue, la lecture du 2 déc. (10 h 53) est confirmée : SEC_NUIT, retour après le coucher du soleil « à vérifier » ; SEC_SEUL, aucune marge supplémentaire, rappel « informer un proche » affiché (`docs/SPEC-MOTEUR-BATEAU.md`) | DÉCIDÉE |
| — | Ouverture de la passe 4 (finale) de la relance (4 déc. 2026, 11 h 01) par la tâche planifiée, avancée par Félix (4 déc., 10 h 35). Dernier commit de la branche à 10 h 47 ; trois contrôles jusqu'à 11 h 08 sans nouveau commit (plus de 20 minutes) ; passes 1 à 3 et optimisation terminées, `STOP_REASON` aucun ; aucune réponse de Félix depuis 10 h 46 | La passe 4 fait : cache du navigateur Playwright dans la CI (décision du 4 déc., 8 h 27), restes de la relecture n° 2, gate sur clone neuf, CI verte, contrôle de cohérence final, rapport final, demandes à Félix une à la fois. `cross-spawn` 7.1.2 déjà installé : rien à refaire, dérogation non étendue | FAITE le 4 déc. 2026 (gate 8/8 sur clone neuf, CI verte sur `94e7f3e`) ; question 1 posée à Félix (nuit et seul à bord) ; validation d'ensemble attendue |
| — | Félix, 4 déc. 2026, 10 h 46 (heure de lecture par Claude), après l'avis que `cross-spawn` 7.1.2 n'aurait pas ses 7 jours avant le 6 déc. : « J'autorise à passer outre cette règle de sécurité pour cette fois. » | **Modifie la décision du 4 déc. 2026, 10 h 35** (« la passe 4 garde 7.1.0 »). **Dérogation unique à PF-47** (délai de 7 jours) pour `cross-spawn@7.1.2` : changement lu ligne à ligne, empreinte et signature vérifiées, exception datée jusqu'au 6 déc. dans `tests/pare-feux/failles-acceptees.json` (celle de 7.1.0 retirée) ; `npm audit` à 0 ; la règle reste en vigueur pour toute autre version | DÉCIDÉE |
| — | Félix, 4 déc. 2026, 10 h 35 (heure de lecture par Claude) : « Continue et avance la session de samedi à aujourd'hui » | Passe 4 (finale) de la relance avancée du samedi 6 déc., 19 h 01, au vendredi 4 déc., 11 h 01 ; reprises de secours à 15 h 01 et 21 h 01 le même jour (tâches planifiées déplacées) ; `cross-spawn` 7.1.2 n'aura pas ses 7 jours (6 déc., 4 h 57) : la passe 4 garde 7.1.0 et laisse cette mise à jour à faire après le 6 déc. (PF-47 inchangé) | DÉCIDÉE |
| — | Félix, 4 déc. 2026, 8 h 27 (heure de lecture par Claude), à la proposition d'ajouter tout de suite le cache du navigateur de test dans la CI ou de le laisser à la passe 4 : « Oui je veux bien que la passe 4 s'en charge » | Cache du navigateur Playwright dans la CI confié à la passe 4 (prévue alors le 6 déc. 2026 ; avancée au 4 déc. et fait ce jour-là, commit 588a150), empreinte de `actions/cache` v5.1.0 notée dans la continuité, à revérifier avant usage (PF-47) | DÉCIDÉE |
| — | Félix, 3 déc. 2026, 19 h 29 : « Est-ce que la session de 04H01 peut servir à une optimisation top tier de tous les aspects plus qu'à une revue ? » ; session planifiée lancée le 4 déc. 2026 à 5 h 01 (heure de Paris) ; dernier commit de la branche le 3 déc. à 19 h 19 UTC, plus de 20 minutes avant ; revue complète du 3 déc. trouvée terminée | Optimisation de tous les aspects dans la phase 9 (aucune phase 10, aucun changement dans `src/`, aucune décision validée changée) : appliqué ce qui reste dans le périmètre (tests, CI, outils, pare-feux, spécifications, documents), le reste présenté à Félix classé par gain ; rapport `docs/rapports/v3/OPTIMISATION-2026-12-04.md` | CONSTAT |
| — | Félix, 3 déc. 2026, 8 h 50 : « mon abonnement s'arrête ce soir » ; juste après (heure exacte non consignée), à la question de Claude sur `cross-spawn` : « Mettre à jour aujourd'hui (Recommandé) » | **Modifie la décision du 2 déc. 2026, 9 h 50** (« attendre le 6 déc., puis mettre à jour »), qui n'est plus tenable si la passe du samedi ne peut pas tourner. `cross-spawn` passe de 7.0.6 à **7.1.0**, plus petite version qui corrige GHSA-ghv9-86vm-4v8m (plage touchée ≥ 7.0.0 < 7.1.0) : changement lu ligne à ligne (Windows seulement, aucune nouvelle dépendance, aucun script d'installation), même éditeur (satazor, seul mainteneur depuis l'origine), signature du registre npm vérifiée à la main (aucune attestation de provenance, comme pour toutes les versions précédentes) ; publiée le 28 nov. 2026, elle n'a pas 7 jours : **exception datée et motivée** à la règle des 7 jours (PF-47), inscrite dans `tests/pare-feux/failles-acceptees.json` (`delai_examinees`, jusqu'au 6 déc. 2026). Aucune faille acceptée : la faille est corrigée. Installation par `npm ci --ignore-scripts`, puis `npm audit`, suite complète et CI sur GitHub (passe 3 de la relance, 3 déc. 2026, 19 h 01) | VALIDÉE |
| — | Félix, 3 déc. 2026, 18 h 25 (heure de lecture par Claude), à la question de Claude sur les prévisions gardées au Start (faire apprendre la note sur la prévision du moment ou sur la météo constatée après coup) : « La prévision » (option recommandée) | **Prévisions archivées retenues** : l'apprentissage lit `JournalEntry.conditions.prevues` (prévision gardée au Start, jamais réécrite) ; une sortie saisie après coup lit la prévision archivée de son créneau (API Historical Forecast d'Open-Meteo, couverture depuis fin 2022 environ selon le modèle ; usage gratuit seulement non commercial, conforme à V3-005) ; sans prévision disponible, la sortie reste au journal et compte à part pour l'apprentissage | VALIDÉE |
| — | Félix, 3 déc. 2026, 17 h 59 (heure de lecture par Claude), à la question de Claude sur D4 (vent rapporté à la côte : ajouter à chaque fiche l'orientation de la côte, sourcée, et la prendre en compte dans la note) : « Oui » (option recommandée) | **D4 accepté** : champ `Spot.azimutCoteDeg` (orientation de la côte, avec sa source, jamais devinée) ajouté aux fiches ; la composante du vent perpendiculaire à la côte (vent de mer ou de terre) entre dans le critère « vent et mer » ; un spot sans orientation garde la règle actuelle (exposition du poste). Données à renseigner en phase 10, avec les autres données de fiche | VALIDÉE |
| — | Félix, 3 déc. 2026, 17 h 58 (heure de lecture par Claude), à la question de Claude sur D3 (faire varier le bonus de lumière selon la saison, d'après un résultat en bassin non démontré chez le bar sauvage ; « non, pas pour l'instant » recommandé) : « Oui, avec un faible poids » | **D3 accepté** : dans les 15 points de lumière (AP-06 bis), la nuit est un peu mieux notée en hiver, avec un faible poids ; règle au niveau de preuve N4 (HYPOTHÈSE, Sánchez-Vázquez et al. 1998, en bassin), Confiance basse ; valeur de départ proposée par Claude : +3 points la nuit de décembre à février (HYPOTHÈSE), à éprouver sur les journées archivées en phase 10, puis jugée par les sorties d'hiver | DÉCIDÉE (faible poids ; valeur à éprouver) |
| — | Félix, 3 déc. 2026, 17 h 53 (heure de lecture par Claude), à la question de Claude sur D1 (ne faire apprendre la note que sur les sorties démarrées par Start avant la première prise, recommandé ; ou faire compter toute sortie complète) : « Non, tout compte » | **D1 refusé** : toute sortie complète (durée et bilan déclarés, bredouille comprise) entre dans l'apprentissage du spot, même saisie après coup ; les règles du tableau 3.1 du document 03 restent (bilan exigé, jamais de 0 par défaut, prise isolée sans effort exclue). `suivieEnDirect` est gardé comme simple information, pour mesurer le biais des bredouilles oubliées (indicateur, jamais filtre). La lecture des prévisions archivées à la place de la météo observée n'est pas tranchée par cette réponse : à reproposer | DÉCIDÉE |
| — | Félix, 3 déc. 2026, 17 h 46 (heure de lecture par Claude), à la question de Claude sur les filtres qui remplacent la « Pertinence » du BATEAU (matériel, route, réglementation) : « Route : à part » (les zones trop loin restent visibles, rangées dans une liste « plus loin », au lieu d'être retirées ; les deux autres filtres tels quels) | **Faisabilité BATEAU validée** (`docs/SPEC-MOTEUR-BATEAU.md` § 5) : technique hors du matériel non proposée, avec la raison ; espèce fermée non proposée ; tailles, quotas et déclaration rappelés, jamais notés ; **zone au-delà du temps de route maximal : gardée, rangée à part dans « Plus loin », avec son temps de route**, jamais classée avec les autres. Aucun troisième score (V3-006) | VALIDÉE |
| — | Félix, 3 déc. 2026, 17 h 43 (heure de lecture par Claude), à la question de Claude sur la houle en BATEAU (seuils par catégorie ; exemple de la catégorie C : « à vérifier » dès 1,25 m, « non recommandé » au-delà de 2 m ; hauteur prévue majorée de 25 % près de la côte ; vagues courtes et creuses « non recommandé » ; hauteur doublée dans un raz par vent contre le courant) : « Je valide » (option recommandée) | **SEC_HOULE validée** telle que proposée (`docs/SPEC-MOTEUR-BATEAU.md`, SEC_HOULE) : seuils de toutes les catégories (B, C, D), facteur 1,25 sur Hm0 à la côte, cambrure (non recommandé dès S ≥ 0,05, à vérifier dès 0,035), règle « T < 5 s et Hs ≥ 0,8 m » gardée, hauteur doublée en zone de raz par vent contre le courant, donnée inconnue jamais au vert. Rien dans `src/` avant la phase 10 | VALIDÉE |
| — | Félix, 3 déc. 2026, 14 h 22 (heure de lecture par Claude), pendant la passe 2 : « Une question après l'autre » ; puis, à la question de Claude sur le poids de la lumière (AP-06 bis : (a) garder 25 points, (b) 5 points, recommandée, (c) retirer de la note), réponse libre : « Peut être 15 points au départ » | Questions à Félix posées une à la fois, chacune attendant sa réponse avant la suivante (PF-12, déjà en vigueur ; rappel). **AP-06 bis** : lumière à **15 points sur 100 au départ** (au lieu de 25), poids théorique de départ affiné ensuite par les sorties ; les 10 points libérés vont à la fenêtre de marée et au coefficient, répartition à éprouver sur les journées archivées en phase 10 ; la règle de lumière passe au niveau de preuve N4 (Confiance limitée) ; lune, nébulosité, turbidité et lumière artificielle ne jouent que sur la Confiance (`docs/moteur-bord/11-LUMIERE-VERIFICATION-RELANCE.md`). « Peut être » : poids de départ révisable, lu comme une décision provisoire (INFÉRÉ) ; la forme (classes V2 ou fonction continue de la hauteur du soleil) reste à proposer | DÉCIDÉE (poids de départ, révisable) |
| — | Ouverture de la passe 2 de la relance (3 déc. 2026, 13 h 31) par la tâche planifiée. Constat : la passe 1 (8 h 24) n'a laissé ni commit ni section de continuité ; dernier commit de la branche à 8 h 44, plus de 20 minutes avant | La passe 2 fait d'abord les deux tâches de `PHASE-9-PASSES.md`, puis reprend le travail de la passe 1 depuis le début du cadrage (`docs/phases/PHASE-9-RELANCE.md`), sans rien refaire de ce qui est déjà acquis ; la relecture indépendante n° 1 suit si le temps le permet, sinon la passe 3 (19 h 01) reprend | CONSTAT |
| — | Félix, 3 déc. 2026, 8 h 44, en réponse à la question de Claude sur une reprise de la passe 1 le jour même (option 2, reprise à 13 h 31) : « je veux bien que de toute façon si cette session n'est pas utile pour continuer le travail qu'elle le soit pour faire une 2ème passe. Une 3ème passe doit aussi être organisée ce soir. » | Relance en quatre passes (`docs/phases/PHASE-9-PASSES.md`, qui remplace la section « Deux passes » du cadrage) : passe 1 le 3 déc. à 8 h 24 (tout sauf `cross-spawn`) ; passe 2 le 3 déc. à 13 h 31 (finir la passe 1 si elle a été coupée, sinon relecture indépendante n° 1 : faits et sources) ; passe 3 le 3 déc. à 19 h 01 (finir la passe précédente, sinon relecture indépendante n° 2 : produit et technique) ; passe 4, finale, le samedi 6 déc. à 19 h 01, secours à 23 h 01 et le 7 déc. à 5 h 01 (`cross-spawn`, gate sur clone neuf, CI verte, cohérence finale, rapport final) | VALIDÉE |
| — | Félix, 3 déc. 2026, 8 h 20, en réponse à la question de Claude (la tâche de relance, déplacée sur le compte au 3 déc. à 8 h 01 avec le texte de Gemini ajouté, a tourné une minute sans rien écrire) : « Je veux qu'une première passe soit faite maintenant et une autre samedi pour s'assurer que tout fonctionne sur github » | Relance en deux passes (`docs/phases/PHASE-9-RELANCE.md`, « Deux passes ») : passe 1 lancée le 3 déc. 2026, tout sauf `cross-spawn` ; passe 2 le samedi 6 déc. à 19 h 01 (relecture indépendante de la passe 1, `cross-spawn`, gate sur clone neuf, CI verte sur GitHub, cohérence, rapport final) ; reprises le 6 déc. à 23 h 01 (heure fixée par Félix sur le compte) et le 7 déc. à 5 h 01 | VALIDÉE |
| — | Félix, 2 déc. 2026, 18 h 41 : « Challenge cette vision de Gemini pour savoir si elle peut t'aider pour la construction de ton modèle » (pièce jointe) ; 3 déc. 2026, 8 h 13 : « Pour t'aider dans la construction du moteur, je te partage la réflexion de Gemini que tu devras challenger de façon top tier et qui te permettra in fine de construire tes moteurs » (version complétée, avec références) | Texte de la première version tel quel : `docs/moteur-bord/09-PROPOSITION-GEMINI.md` ; examen critique de Claude : `docs/moteur-bord/10-EXAMEN-PROPOSITION-GEMINI.md` (convergences avec la méthode cible GAMM-ZINB, apports recommandés, points écartés au nom de V3-006, AE-02, AP-01, AE-04, V3-013 et de la sécurité, affirmations à vérifier, points D1 à D4 à présenter à Félix). Relance du 6 déc. : examen complété, sources vérifiées, apports retenus intégrés aux spécifications, D1 à D4 présentés à Félix ; aucune décision validée n'est changée d'office | VALIDÉE (demande) ; D1 à D4 tranchés le 3 déc. 2026 (lignes de 17 h 53 à 17 h 59) |
| — | Félix, 2 déc. 2026, 11 h 57, en réponse à l'explication du test de Trévignon (« si tu veux qu'il soit corrigé samedi, écris « corrige le test de Trévignon » ») : « Je t'autorise à adopter une solution top tier pour que l'application reste top tier et réponde au cahier des charges. » | Vaut accord pour corriger le test de Trévignon (e2e du site V2 gelé), lors de la relance du 6 déc. Solution retenue par Claude, sur délégation : (1) site V2 gelé, aucun fichier du site modifié : le test suit le geste réel d'un utilisateur, à une date fixée ; il touche un point de la pastille de Trévignon réellement visible (vérifié par le navigateur), et zoome d'abord si elle est entièrement recouverte, comme le ferait l'utilisateur ; la limite (pastilles qui se recouvrent selon le jour) est consignée ; (2) V3 : exigence ajoutée aux spécifications, avec son test d'acceptation : à chaque niveau de zoom, chaque spot est atteignable en un toucher au plus après le premier, les pastilles qui se recouvrent étant regroupées puis dépliées au toucher, avec des zones de 48 px sans chevauchement (D-11), vérifié pour tous les spots sur plusieurs dates | VALIDÉE (accord et délégation) |
| — | Félix, 2 déc. 2026, 11 h 45 : « avant de planifier la tâche je complète ma réponse concernant la lumière que tu devras challenger comme tous les autres paramètres ; si tu as besoin d'input, fais-moi signe » (complément sourcé : physiologie visuelle et rythme circadien, conditions lumineuses au bord, turbidité, houle et écume, marée, applications) | Complément ajouté tel quel à `docs/moteur-bord/08-LUMIERE-REPONSE-FELIX.md`. Relance du 6 déc. : la lumière et **chacun des autres paramètres du moteur** sont remis en question de la même façon (sources primaires, statut de chaque affirmation, poids revu) ; une question à Félix quand une donnée de terrain manque | VALIDÉE (demande) |
| — | Félix, 2 déc. 2026, 11 h 38 (conversation de suivi, réponses aux messages de la phase 9) : (1) « Je veux que tu relances la phase 9 complètement le 6 décembre sans ignorer mes réponses préalables pour être certain que tout fonctionne et tout est top tier » ; sur `cross-spawn` : « c'est pour cela que l'on lancera une nouvelle phase de construction de la phase 9 le 6 décembre au soir » ; (2) « je veux m'assurer qu'il y aura bien un score de probabilité et un score de confiance pour chaque spot. Je t'ai déjà expliqué le fonctionnement du score de probabilité réparti en la théorie et le pratique » ; (3) « Règle pour le vent : attention quand rafale force 5 du bord et rafale force 4 en bateau » ; (4) « Houle en bateau : définir la taille et la vitesse de l'onde critique » ; (5) lumière (AP-06 bis) : réponse sourcée, texte tel quel dans `docs/moteur-bord/08-LUMIERE-REPONSE-FELIX.md`, « Vérifie ces conclusions et adapte ta note en conséquence » ; (6) « Tu valides les phases 6 et 7 » ; (7) « à la fin de cette phase 9, tu fasses un contrôle de cohérence complet et que tu produises un document technique top tier qui m'aiderait dans la construction d'une architecture pour application top tier dans le cadre d'un projet agile, sigma, et qui m'explique comment on schématise l'architecture comme le ferait un rev ops ou un architecte top tier » | (1) Phase 9 relancée en entier le samedi 6 déc. 2026 à 19 h 01 (session neuve ; reprises le 7 déc. à 0 h 01 et 5 h 01), sur la même branche : chaque livrable refait et revérifié comme si un autre l'avait produit, toutes les décisions consignées gardées ; mise à jour de `cross-spawn` (accord du 2 déc., 9 h 50 ; la 7.1.2 passe le délai de 7 jours le 6 déc. à 4 h 57). (2) Confirme V3-006, AE-02 et AE-04 : pour chaque spot, la Favorabilité (le « score de probabilité » de Félix, INFÉRÉ d'après AE-02 : un seul chiffre, mélange du modèle théorique et des sorties selon leur nombre) et la Confiance ; aucun troisième score. (3) Confirme 10 h 23 et 10 h 53 (« à vérifier » dès la rafale force 5 au bord, force 4 en bateau) et garde la règle des rafales (question du complément du rapport de phase 9). (4) Nouveau : hauteur et période critiques de la houle en BATEAU, établies par sources selon la catégorie de conception du bateau, proposées à Félix. (5) AP-06 bis : chaque affirmation vérifiée sur sources primaires, poids de la lumière revu. (6) Déjà consigné à 10 h 57. (7) Contrôle de cohérence complet et guide d'architecture en fin de phase 9 | VALIDÉE (demandes) ; (4) et (5) à proposer à Félix |
| — | Félix, 2 déc. 2026, 10 h 57 : « Je valide les phases 6 et 7 si les réponses données lors de cette session 9 ne changent rien à l'architecture des sessions passées et futures » | Phases 6 et 7 **VALIDATED par Félix**, sous condition. Condition vérifiée par Claude : l'architecture ne change pas (deux scores, Favorabilité A1 = présence × somme des points, contrat de sécurité en cinq états, ordre du classement, moteur 2 du journal ZINB et bayésien, cible GAMM-ZINB ; la « régression » demandée est la forme log-linéaire déjà prévue). Changent des **paramètres et l'affichage** : seuils de vent (force 5 et 6, lus sur les rafales), note d'un spot en un seul chiffre sans libellé, critère AP-12, coefficient hors plage utile (veto seulement si certain). Les scripts d'étude de la phase 6 gardent les anciens seuils de vent jusqu'à la phase 10 | VALIDÉE sous condition ; vérification de la condition par Claude (INFÉRÉ), soumise à Félix |
| — | Félix, 2 déc. 2026, 10 h 53, réponses à la liste des décisions : (1) « Si tu connais les rafales c'est ce que l'on va regarder comme limite et pas le vent moyen. Si tu n'as pas l'information, on peut considérer que les rafales rajoutent +1 à la force du vent moyen » ; (2) « Oui mais je ne veux pas de libellé, que ce soit au bord ou en bateau » ; (3) correction du test de l'ancien site : « D'accord mais je ne comprends pas bien » ; (4) autres seuils BATEAU : « reste sur les règles générales » ; (5) questions sur les fiches (Q7-01 à Q7-03, fiches à revoir) : « je n'en sais rien, je ne connais pas ces sites » ; (6) confirmation des phases 6 et 7 : « je ne comprends pas ta question » | (1) **Vent, BORD et BATEAU** : la limite se lit sur les rafales quand elles sont connues, converties en force Beaufort et comparées aux mêmes seuils (BORD : « à vérifier » à force 5, « non recommandé » dès force 6 ; BATEAU : force 4 et force 5) ; rafales inconnues : force du vent moyen + 1. Remplace la règle des seuils de rafales en km/h. (2) AE-06 lu comme la Favorabilité BATEAU ajustée : confirmé ; **AE-04 modifié** : aucun libellé « théorique », « mixte » ou « pratique » à l'écran, au bord comme en bateau ; la part des sorties reste dans le détail de la fiche, pour justifier la note (AP-08). (3) Accord de principe à expliquer ; correction du test refusée à Claude par le contrôle de sécurité de la session : attend Félix. (4) BATEAU : règles générales de `docs/SPEC-MOTEUR-BATEAU.md` § 3 (réglementation, catégorie du bateau, échelle de mer de Météo-France) ; marges et mer courte restent des hypothèses marquées ; aucune limite personnelle ajoutée. (5) Aucune réponse de terrain : fiches inchangées, « à vérifier » ; à documenter par la recherche (sources publiques). (6) Question reformulée, réponse à 10 h 57 | VALIDÉE (1, 2, 4) ; EN ATTENTE (3, 6) |
| — | Félix, 2 déc. 2026, 10 h 23 : « À vérifier à partir de force 5 du bord et force 4 en bateau, au-dessus non recommandé » | BORD V3 : « à vérifier » à force 5, « non recommandé » dès force 6 (confirme la décision de 9 h 33). **BATEAU (PF-37, SEC_VENT de la spécification BATEAU)** : « à vérifier » à force 4, « non recommandé » dès force 5 ; remplace les valeurs de départ proposées (force 5 et force 6) ; jamais au-delà de la catégorie du bateau. Seuils de rafales : décidés à 10 h 53 (limite lue sur les rafales). Appliqué en phase 10 (BORD) et 13 (BATEAU) | VALIDÉE (seuils de force) |
| — | Félix, 2 déc. 2026, 10 h 01 : « ok pour AP-12, si pas de fiche de sécurité pour le spot en particulier voir si la consigne du département s'applique au spot » | AP-12, second critère (QUAL-5) VALIDÉ avec une précision : la sécurité d'une fiche est documentée par une consigne propre au spot ; à défaut, une consigne départementale compte seulement si son application au spot est vérifiée (le lieu, le type de poste ou le danger qu'elle vise correspondent au spot, source à l'appui) ; sinon, la fiche reste non documentée (K-08). Appliqué aux fiches en phase 10 | VALIDÉE |
| — | Félix, 2 déc. 2026, 9 h 57 : « AP11, je suis d'accord » ; « AP 12, une fiche « top » doit documenter au moins deux phases de marée : je ne suis pas d'accord. S'il n'y a pas de risque pour la marée descendante pourquoi avoir une fiche ? » | AP-11 VALIDÉ (règles de classement D6-08, D6-18 ; bonus ±10 remplacé par la note ajustée). AP-12, critère « deux phases de marée » (Q7-04) **refusé** : qualification TOP_TIER inchangée, Mousterlin reste TOP_TIER. AP-12, second critère (une consigne générale ne suffit plus seule à documenter la sécurité, QUAL-5) : sans réponse, À DÉCIDER |  VALIDÉE (AP-11) ; REFUSÉE (Q7-04) |
| — | Félix, 2 déc. 2026, 9 h 52 : « Tu peux adapter le poids théorique et pratique en fonction de ce que tu penses être juste » (réponse à la question de Claude : 40 sorties sur le spot ou au total ?) | AE-04 précisé par Claude, sur délégation : un seul chiffre affiché, mélange du modèle et des sorties du spot ; part pratique w = ΣΛ / (b₀ + ΣΛ), comptée sur le spot ; libellé « théorique » sous le seuil validé (5 sorties dont 2 avec prise), « mixte · N % tes sorties » ensuite, « pratique » dès w ≥ 0,9 ; bornes 0,8 à 1,25 revues à 40 sorties au total (`docs/specifications-v3/03-MOTEUR-ENVIRONNEMENTAL-ET-JOURNAL.md` § 4.4). Félix peut le revoir à tout moment | VALIDÉE (par délégation) |
| — | Félix, 2 déc. 2026, 9 h 50 (heure de lecture par Claude), suite des réponses de la phase 9 : AE-03 « Je suis d'accord avec toi » ; AE-04 « Je ne veux qu'un chiffre sur la carte : soit le chiffre théorique en dessous de 40 sorties, soit le chiffre pratique, soit un mix des deux en fonction du nombre de sorties. Il faut que la loi des grands nombres arbitre le chiffre présenté et fasse la distinction entre théorique, les différents mix et le 100 % pratique » ; AE-05 d'accord ; AE-06 d'accord, « mais je veux aussi une note sur 100 » ; X-04 « ce qui est le plus pratique pour toi » ; X-05 « couleur neutre » ; faille `cross-spawn` : « Je suis d'accord » (attendre le 6 déc., puis mettre à jour) | AE-03 (B) VALIDÉ : b₀ = 10, bornes 0,8 à 1,25. AE-05 VALIDÉ. X-04 VALIDÉ (nœuds partout, force Beaufort dans les raisons de sécurité). X-05 VALIDÉ (anneau neutre sans chiffre unique). `cross-spawn` : mise à jour après le 6 déc., sans acceptation de la faille. **AE-04 modifie la décision du 27 nov. 2026, 5 h 52** (deux chiffres côte à côte) : un seul chiffre affiché, dont la part « pratique » croît avec le nombre de sorties, et un libellé qui dit théorique, mix ou pratique ; le seuil de 40 sorties reste à préciser (spot ou total). **AE-06 modifie en partie V3-015 et UX-V3 B6** (modèle BATEAU « jamais comme une note ») : une note sur 100 en BATEAU aussi, d'après les sorties, les effets n'étant montrés que lorsqu'ils sont établis | VALIDÉE EN PARTIE |
| — | Félix, 2 déc. 2026, 9 h 33 : « Force 6 = non recommandé » (réponse à la question de Claude sur AP-10 : « force 6 est déjà beaucoup du bord ») | **Modifie PF-36 pour la V3** : vent BORD « à vérifier » dès force 5, « non recommandé » dès force 6. Seuils de rafales : décidés à 10 h 53 (limite lue sur les rafales). Appliqué au moteur V3 en phase 10 ; l'application en ligne (V2) garde force 6 et 8 jusqu'à la migration. « En bateau, le seuil est force 4 » : information pour les seuils BATEAU (PF-37, questions 16 à 25), sans décision tant que « à vérifier » ou « non recommandé » n'est pas précisé | VALIDÉE (seuils de force) |
| — | Félix, 2 déc. 2026, 9 h 24 (heure de lecture par Claude) : « Oui » à la question de Claude (les prochaines sessions présentent leurs demandes avec contexte, enjeu, recommandation et risques, et un lien direct) ; demandé avant : « de vrais liens quand tu me demandes de faire certaines choses » | Consigne de conduite : chaque demande à Félix donne contexte, enjeu, recommandation, risques et un lien cliquable vers le passage concerné (`CLAUDE.md`, Économie de jetons) | VALIDÉE (consigne) |
| — | Félix, 2 déc. 2026, 9 h 24 (heure de lecture par Claude), réponses aux points d'approbation de la phase 9 (`docs/specifications-v3/GUIDE-DECISIONS.md`), relues par Claude avant consignation définitive : AP-01 « d'accord », mais à terme un moteur statistique ou mixte ; moteur mathématique « comme une régression linéaire », poids théoriques au départ puis affinés par spot selon l'expérience, facteurs et poids documentés dans un README, note justifiée succinctement dans l'application ; AP-02 d'accord ; AP-03 « ne rien changer » ; AP-04 sécuriser les données des API, fourchette si une donnée manque quand même ; AP-05 pas de note seulement si c'est certain, sécurité traitée par la sécurité, explication dans la fiche, Confiance baissée si incertain ; AP-06 « fais plus de recherche », revoir l'impact réel, Confiance baissée si l'effet est incertain ; AP-07 d'accord ; AP-08 Confiance = données collectées et certitude de l'interprétation, justifiée dans l'application ; AP-09 d'accord, avec un signe « ! » quand les conditions sont jugées dangereuses ; AP-10 « force 6 est déjà beaucoup du bord », « en bateau, le seuil est force 4 », le reste d'accord ; AP-11 pas encore d'avis ; AP-12 fiche claire et concise, détail en sous-partie à ouvrir, données manquantes → Confiance ; AP-13 d'accord si c'est juste mathématiquement ; AE-01 d'accord, but : trouver le poids de chaque facteur et arbitrer entre modèle théorique et modèle pratique ; AE-02 « je ne calcule pas la chance de prendre un bar mais la favorabilité que le poisson se trouve sur site » | AP-02, AP-07, AP-09, AE-01, AE-02 (a) : VALIDÉS. AP-03 : statu quo (table de saison V2 gardée partout). AP-01, AP-04, AP-05, AP-06, AP-08, AP-13 : validés avec les précisions de Félix, à intégrer aux spécifications. AP-10 (seuil de vent du bord) et AP-12 (critères « top ») : à préciser. AP-11, AE-03 à AE-06, X-04, X-05 : sans réponse, À DÉCIDER | VALIDÉE EN PARTIE |
| — | Ouverture de la phase 9 (1er déc. 2026, 17 h 44) par la tâche planifiée de lancement, dont la date a été avancée sur le compte (prévue le jeudi 3 déc. à 8 h 01) ; jeton du 28 nov. 2026, 12 h 33. Branche `claude/v3-phase-09-specifications-finales` partie de la branche de la phase 8, proposition en brouillon vers elle ; périmètre exact du référentiel (PHASE 9) ; aucun changement de moteur dans `src/` ; statut final soumis à Félix lui-même, sans délégation | APPLIQUÉE |
| — | Jeton « APPROVED — PROCEED TO PHASE 9 » (Félix, 28 nov. 2026, 12 h 33, réponse à la question de Claude ; demandé à 12 h 15 : « Planifie la session 9, jeudi à 8h01 »). Phase 9 prévue le jeudi 3 déc. 2026 à 8 h 01 (lancement avancé au 1er déc. 2026, 17 h 44 : ligne d'ouverture) dans une session neuve, reprises de secours à 13 h 01 et 18 h 01 ; arrêt à sa fin, rien de planifié au-delà ; jamais de phase 10 sans son jeton | VALIDÉE |
| — | Jeton « APPROVED — PROCEED TO PHASE 8 » (Félix, 26 nov. 2026, 23 h 48, réponse à la question de Claude ; demandé à 13 h 20 : « De la même façon, est ce que tu peux planifier la phase 8 pour la nuit prochaine? », puis à 23 h 24 : « Et donc la phase 8? »). Phase 8 lancée dans une session neuve, reprises de secours à 3 h 51 et 7 h 51 ; arrêt à sa fin, rien de planifié au-delà | VALIDÉE |
| — | Félix, 24 nov. 2026, 10 h 53 à 11 h 04. But du moteur : anticiper le comportement alimentaire du bar selon le moment de la journée, la saison, la marée et la météo, grâce à une documentation scientifique top tier et à l'expérience de pêche, en évolution permanente. Exigence : être « top tier concernant le comportement du bar et son alimentation » en Bretagne et dans le Cotentin, jusqu'à Cherbourg et ses abords ; la migration est partielle (correction de Félix). Planification : phase 7 le jeudi 26 nov. 2026 à 8 h 01, cette revue régionale en priorité n° 1 | VALIDÉE (planification et priorité) |
| — | Félix, 25 nov. 2026, 20 h 36 : « comment faire en sorte d'avoir les mêmes exigences et les mêmes résultats en exécutant un prompt qui optimise tout cela mais en optimisant le nombre de tokens dépensé. Pour résumer : mêmes résultats, mêmes exigences, mêmes contrôles mais moins de tokens. » Effets : paquet d'entrée `npm run -s contexte -- <phase>` (environ 10 000 jetons au lieu d'environ 45 000 à lire), complétude contrôlée phase par phase (PF-50) ; continuité réduite à l'état courant, historique gardé tel quel dans `docs/continuite/HISTORIQUE-V3.md` ; vérification en une commande `npm run -s verifier` ; cadrage de la phase 7 dans `docs/phases/PHASE-7-CADRAGE.md` (le message de la tâche planifiée peut être court) ; section « Économie de jetons » de CLAUDE.md | VALIDÉE (demande) |
| — | Félix, 25 nov. 2026, 10 h 31 : (1) « Je pense qu'il sera difficile d'avoir plus d'informations concernant les spots de pêche. Si Claude arrive à trouver davantage d'informations c'est top. Si non, il va falloir naviguer de façon empirique. Il ne faut pas que ces tests soient au détriment des spots. » (2) « Pour la complexité, il faut juger si elle est nécessaire pour répondre aux contraintes demandées ou non. » (3) « Concernant les critères techniques, je te laisse le soin de déterminer de façon top tier les barres d'admissibilité. » Effets : (1) indicateurs des spots (K-08 à K-12) devenus objectifs suivis, qui n'écartent, ne cachent ni ne bloquent aucun spot, cliquet sur le nombre de fiches ; K-37, aucun spot retiré pour un indicateur ; recherche d'informations poursuivie en phase 7, puis voie empirique (journal) ; (2) complexité jugée fonction par fonction (`tests/pare-feux/complexite.mjs` : 1 nécessaire, 4 hors produit, 5 prototype réécrits en phase 12, 3 à simplifier en phase 10) ; (3) seuils hors norme fixés par Claude, chacun avec sa justification (`docs/regles/KPI.md`) | VALIDÉE ; seuils fixés par délégation |
| — | Félix, 25 nov. 2026, 9 h 37 : « Pour t'assurer de la qualité de tes tests et ne pas être biaisé, il y a des standards internationaux top tier. Ces standards sont assurés par des KPIs auxquels tu dois te confronter pour chaque section de l'application. » Registre `tests/pare-feux/kpis.mjs` : 36 indicateurs, 10 sections (moteur, sécurité des avis, données, ergonomie, accessibilité, performance et qualité graphique, sécurité, code et tests, compatibilité et fiabilité, confidentialité) ; normes OMM, ISO/IEC 25010, 25012, 29119, ISO 9241-11, SUS, WCAG 2.2, RGAA 4.1.2, Core Web Vitals, OWASP ASVS 5.0.0, OpenSSF Scorecard, NIST SP 500-235, RGPD ; mesures par programme (`scripts/kpi/mesurer.mjs`), cliquet, tableau `docs/regles/KPI.md` (règle PF-49). Seuils : ceux de la norme quand elle en fixe ; sinon seuils fixés par Claude (délégation du 25 nov., 10 h 31) | VALIDÉE |
| — | Félix, 25 nov. 2026, 8 h 13 : « Oui » à la surveillance des failles des bibliothèques (élargit la décision du 23 nov. 2026, 19 h 07 : Dependabot reste limité aux actions ; la surveillance est un contrôle, sans mise à jour automatique). « Claude doit être capable de proposer des solutions pour se prémunir contre les attaques les plus modernes. Claude doit être aussi capable de proposer les meilleures solutions techniques (architecture, UX, fonctionnalité, sécurité etc) pour répondre aux défis proposés et de les détailler, si besoin, dans le but qu'une personne qui n'y connaisse rien puisse les implémenter. » Règles PF-47 (attaques modernes : bibliothèques, Actions, pages ; veille à chaque phase, `docs/security/THREAT_MODEL.md`) et PF-48 (rapports de phase : solutions comparées, mise en œuvre pas à pas, menaces actuelles et parades, à partir de la phase 7) | VALIDÉE |
| — | Félix, 25 nov. 2026, 7 h 25 : « Oui » à la proposition de 7 h 21 (relier les 98 exigences aux pare-feux ; inscrire les contrôles manquants avec leur phase : navigateurs Safari et Firefox, vitesse, part du code exercée par les tests et essais de sabotage), avec une contrainte : « La vitesse d'affichage ne doit pas se faire au détriment de la qualité du graphisme et de l'affichage. Les 2 doivent cohabiter. » Règles PF-43 (vitesse et qualité graphique ensemble, planchers de qualité dès maintenant), PF-44, PF-45, PF-46 ; tableau `docs/regles/EXIGENCES.md`. Surveillance des failles des bibliothèques (npm) : présentée comme un changement de la décision du 23 nov. 2026, 19 h 07 (Dependabot pour les actions seulement) | VALIDÉE (exigences, contrôles, contrainte) ; surveillance des bibliothèques VALIDÉE à 8 h 13 |
| — | Félix, 25 nov. 2026, 6 h 32 : « Sois sûr de mettre en place les pare-feux nécessaires pour que mes indications soient respectées. Bien entendu, à chaque version de l'application les règles sont différentes et donc les pare-feux devront s'adapter. » Registre versionné `tests/pare-feux/regles.mjs` (tableau `docs/regles/PARE-FEUX.md`) : chaque consigne, et pour chaque version (v2 en ligne, v3) son contrôle, son échéance de phase, ou la raison de son absence ; contrôlé par `tests/pare-feux.mjs` (npm test, CI), par la CI de chaque proposition et par les crochets Git de Claude | VALIDÉE (demande) ; EXÉCUTÉE (branche `claude/v3-suivi-pare-feux`) |
| — | Félix, 24 nov. 2026, 21 h 45 : « uniformiser le nom des différentes phases de développement dans les branches de GitHub ». Modèle : `claude/<programme>-phase-<NN>-<sujet>`, et `claude/<programme>-suivi-<sujet>` hors phase ; `v2` pour le premier programme, `v3` pour le programme en cours (`docs/BRANCHES.md`). Le renommage des 20 branches existantes passe par le compte de Félix (`scripts/renommer-branches.sh`), parce que le relais Git de la session refuse l'opération ; la phase 7 suit le modèle | VALIDÉE (modèle) ; renommage EN ATTENTE de Félix |
| — | Félix, 24 nov. 2026, 22 h 52 : « v sans majuscule » dans le nom des branches (`claude/v2-…`, `claude/v3-…`). Les branches V2 renommées à la main en `claude/V2-…` sont reprises par `scripts/renommer-branches.sh` vers les noms de `docs/BRANCHES.md` | VALIDÉE |
| — | Félix, 24 nov. 2026, 22 h 26 et 22 h 48 : tout code ou fichier inutile est supprimé ; « Oui ou en phase 15. Le but est d'avoir un code top mondial à la fin. » Choix du moment laissé à Claude : le nettoyage de suivi (oublis de l'inventaire de phase 4, proposition n° 21) est intégré tout de suite à `claude/v3-phase-6`, donc au départ de la phase 7. Façon de faire proposée par Claude, conforme au § 12.2 et au registre `docs/socle/NETTOYAGE.md` : chaque phase retire ce qu'elle remplace, avec audit des dépendances, tests et restauration possible, et la phase 15 fait l'audit final | VALIDÉE (intégration) |
| — | Jeton « APPROVED — PROCEED TO PHASE 4 » (23 nov. 2026, 13 h 50) : phase 3 VALIDATED, version 6.2 du prototype comprise (accord lu dans la demande du jeton, INFÉRÉ) ; critères de recette CR-01 à CR-16 du prototype pris comme critères de l'intégration (phases 10 à 12) | VALIDÉE |
| — | Réponses de Félix au rapport de phase 4 (23 nov. 2026, 14 h 54) : protection de `main` « oui » (pose toujours refusée par le relais de la session, HTTP 403, à faire par Félix) ; étalonnage IGN reporté « si c'est la meilleure option » (oui : il exige les points d'accès audités en phase 5 et l'adaptateur IGN ; le test CORS et joignabilité de l'IGN, promis en phase 4 par le rapport de phase 2, n'est pas reporté) ; ESLint et épinglage des actions maintenant « si c'est la meilleure solution technique » (oui : ESLint 10, la 9 étant en fin de vie depuis le 6 août 2026) ; fusions des phases 2 à 4 attendues jusqu'à l'intégration de la V3 « oui » | VALIDÉE |
| — | Réponses de Félix du 23 nov. 2026 (19 h 07, « Oui » aux recommandations) : V3-019 (étiquette `v2-final`, branches gardées) ; **D-11 : 48 px** au moins par zone invisible, appliqué à l'intégration (le prototype 6.2 reste à 44 px) ; **D-15 : export aux deux endroits**, même action (Journal ; Profil, Mes données), T6 pour confirmer ; **Dependabot** pour les actions GitHub seulement (mensuel, groupé, attente de 7 jours), actif à la fusion dans `main` ; **IGN** : politique de résilience chiffrée, validation des réponses, étalonnage mesuré avec marge autour de 60 min, contrat enrichi (V3-009 complétée, non modifiée) | VALIDÉE |
| — | Jeton « APPROVED — PROCEED TO PHASE 5 » (23 nov. 2026, 20 h 02) : phase 4 VALIDATED (protection de `main` corrigée par Félix à 19 h 47 ; étiquette `v2-final` publiée par Félix à 20 h 00) | VALIDÉE |
| — | Réponses de Félix au rapport de phase 5 (23 nov. 2026, 22 h 25) : (1) adresses des pages citées par la V2 « je ne les connais pas » ; (2) retrait du texte privé des fiches publiques « Très bien » ; (3) aucun spot public connu dans les quatre zones vides ; (4) postes de Pirou, Gouville, Surtainville « pas vraiment » | (2) EXÉCUTÉE : 40 fiches nettoyées (sessions, matériel personnel, tournures « ton journal », « ta boîte »), texte intégral gardé dans la sauvegarde V2, test ajouté ; (1), (3), (4) : rien à changer, anomalies maintenues |
| — | Félix (23 nov. 2026, 22 h 33) : « je veux que tu respectes les consignes et que tu rouvres la phase 5 » | Phase 5 ROUVERTE (sous-tâche 5.12, passe exhaustive : adresses des sources V2 relevées dans les conversations passées, pages lues et évaluées, listes de coins par département pour les zones vides, requalification) ; le jeton de phase 5 reste valable, aucune tâche de phase 6 |
| — | Félix (23 nov. 2026, 23 h 10) : « Je pense que tu peux faire beaucoup mieux. J'avais trouvé beaucoup de spots. Tu penses que tu peux t'améliorer en essayant de chercher sur les forums ou autres » | Phase 5 reste OUVERTE : sous-tâche 5.13, passe forums et listes complètes (forums publics, blogs, listes départementales lues en entier, fiches d'éditeurs) ; même règle d'entrée (deux éditeurs indépendants qui nomment le poste), aucune page réservée aux membres, aucune connexion ; aucune tâche de phase 6 |
| — | Félix (23 nov. 2026, 23 h 15) : « planifie cette tâche pendant la nuit quand tu renouvelles ta limite : APPROVED — PROCEED TO PHASE 6. Il faut bien sûr que la phase 5 passe les tests d'une rigueur absolue avant cela. Si tu valides phase 6. Après 3 passages pour challenger tes inputs et que cette phase est validée planifie la tâche — PROCEED TO PHASE 7. Respecte bien les différentes phases. » | **Jetons conditionnels** (modifie l'« arrêt obligatoire » des § 16 et phases 5 à 7 du référentiel, hors sécurité). Phase 6 : jeton valable seulement quand la phase 5 est close, tous ses gates PASS (5.13 terminée, `npm ci`, build sans écart, `npm test`, `test:a11y`, `test:upgrade`, `test:prototype`, `test:prototype-v3` sur clone neuf, codes 0 ; passes de challenge ; rapport à jour). Phase 7 : jeton valable seulement quand la phase 6 est close après trois passes de challenge de ses données et hypothèses, dont au moins une par un relecteur qui n'a pas produit le travail, sans défaut bloquant ouvert ; statut `VALIDATED (par délégation de Félix, 23 nov., 23 h 15 ; à confirmer par Félix)`. Chaque phase garde sa branche, sa proposition en brouillon, son rapport en 14 parties et son point d'arrêt ; si un gate échoue ou si une question bloque, arrêt et question à Félix, sans démarrer la phase suivante. Rien n'est fusionné ; aucune phase 8 ; aucun changement de moteur implémenté avant l'approbation explicite après la phase 9 (référentiel, phase 6). Reprises planifiées la nuit dans cette session |
| — | Ouverture de la phase 6 (24 nov. 2026, 5 h 15) par le jeton conditionnel de Félix du 23 nov., 23 h 15 : phase 5 close avec tous ses gates PASS (rapport de phase 5, troisième complément, § 7) | Branche `claude/v3-phase-6` partie de `claude/v3-phase-5` ; périmètre exact du référentiel (conception PROVISOIRE du moteur BORD) ; aucun changement de moteur implémenté ; choix provisoires inscrits au registre pour arbitrage après les phases 8 et 9 |
| — | Félix (25 nov. 2026, 21 h 23) : « tu peux la lancer maintenant et la finir demain si non terminée » — ouverture de la phase 7 à 21 h 30, par le jeton conditionnel du 23 nov., 23 h 15 : phase 6 close (VALIDATED par délégation, à confirmer par Félix) | Branche `claude/v3-phase-07-enrichissement-halieutique` partie de `claude/v3-phase-6` ; périmètre du référentiel (phase 7) et cadrage `docs/phases/PHASE-7-CADRAGE.md` ; priorité n° 1 : revue régionale du comportement et de l'alimentation du bar ; aucun changement de moteur dans `src/` ; aucune phase 8 |
| — | Félix (26 nov. 2026, 23 h 48) : « APPROVED — PROCEED TO PHASE 8 » — ouverture de la phase 8 le 26 nov. 2026 à 23 h 57 par la tâche planifiée : phase 7 close (VALIDATED par délégation, à confirmer par Félix) | Branche `claude/v3-phase-08-validation-calibration` partie de `claude/v3-phase-07-enrichissement-halieutique` ; périmètre du référentiel (phase 8) ; revue indépendante des phases 5 et 7 (au moins une passe par un relecteur séparé) ; calibration K-01 à K-03 sur des sorties notées en nombre, sinon outil et jeux synthétiques, écart dit ; journal de Félix hors du dépôt (indicateurs agrégés seulement) ; aucun changement de moteur dans `src/` ; statut final soumis à la validation de Félix (pas de délégation) ; aucune phase 9 |
| — | Félix, 27 nov. 2026, 5 h 46 : « Il est vraiment nécessaire que le moteur affine les notes de chaque spot avec les retours des expériences au bord. » (après sa réponse : aucune sortie passée retrouvable) | Confirme et précise V3-030 : l'apprentissage se fait spot par spot (multiplicateur du poste θ_x, moteur 2), à partir des sorties notées au bord ; le retrait du bonus V2 de ±10 (D6-11) ne retire pas cet apprentissage, il le remplace. Garde-fous mesurés en phase 8 : bredouilles et durées exigées, aucun effet affiché sous 5 sorties dont 2 avec prise, rapprochement vers le modèle général tant que les sorties d'un spot sont peu nombreuses. Spécification en phase 9, réalisation en phase 13 ; PF-34 | VALIDÉE (consigne) |
| — | Félix, 27 nov. 2026, 5 h 52 : « Peut être en prévoir une 3ème qui serait la note ajustée avec la réalité et le retour d'expérience. » Puis « Que recommandes tu? » et « Oui » à la recommandation de Claude | Forme retenue, compatible avec V3-006 (deux scores, inchangé) : la Favorabilité affichée est la note ajustée par les sorties du spot, avec à côté la note du modèle seul (ex. « Favorabilité 72 · modèle seul : 66 ») ; le classement suit la note ajustée ; les deux chiffres sont égaux, et seul le modèle s'affiche, tant que le spot n'a pas 5 sorties dont 2 avec prise ; la Confiance dit combien de sorties portent l'ajustement. Spécification en phase 9, réalisation en phase 13 ; PF-34 ; reste à trancher : correction appliquée seule (réversible) ou après accord | VALIDÉE (forme d'affichage, à spécifier) |
| — | Félix, 27 nov. 2026, 5 h 55 : « Toute seule, réversible » (réponse à la question de Claude : la correction d'un spot s'applique-t-elle seule ou après son accord ?) | **Modifie en partie V3-030 et la boucle du § 9.3.1 du référentiel**, pour la seule note ajustée d'un spot : elle se met à jour seule après chaque sortie notée, sans approbation, dans des limites fixées en phase 9 ; la note du modèle seul reste toujours affichée à côté ; chaque version est gardée et le spot peut être remis à zéro (retour arrière). Le reste de la boucle est inchangé : un changement du modèle général (tables, paramètres communs) garde validation hors échantillon et approbation. Jamais en sécurité : l'ajustement ne touche que la Favorabilité, jamais un état de sécurité ; PF-34 | VALIDÉE |
| — | Félix, 27 nov. 2026, 6 h 05 : « Si plusieurs personnes utilisent l'application comment être certain que les données de l'un ne pollue pas le score des chiffres de l'autre ? Ou inversement, si 2 pêcheurs veulent partager leur expérience comment font il ? » Puis « Oui » à la proposition de Claude | Sans compte ni serveur (V3-013, inchangée) : (1) chaque sortie porte le nom de son pêcheur (saisi une fois) ; (2) la note ajustée d'un spot n'apprend que des sorties de son pêcheur ; (3) les sorties importées d'un autre restent à part, affichées « d'après les sorties de … », sans toucher la note ajustée ; (4) plus tard, en option, les compter spot par spot, avec un poids plus faible, seulement si le pêcheur le choisit ; (5) une sauvegarde GitHub par personne, avec un avertissement si deux pêcheurs visent le même dépôt ; (6) l'export partagé propose de retirer les coordonnées des spots personnels (PF-16). Spécification en phase 9, réalisation en phase 13 ; PF-25, PF-34 | VALIDÉE (à spécifier) |
| — | Félix, 27 nov. 2026, 6 h 14 : « Quand on rentre des informations par rapport à un spot dans notre journal, est ce que les informations sur sa fiche s'affinent également. » Puis « Oui » à la proposition de Claude | (1) Rubrique « d'après tes sorties » sur la fiche, sur l'appareil seulement, remplie automatiquement à partir des conditions enregistrées de chaque sortie (phase de marée, coefficient, lumière, vent) : rien avant 5 sorties dont 2 avec prise ; elle ne modifie jamais la fiche commune (PF-17). (2) Retours de terrain de Félix (accès, danger, contrainte de marée), transmis à Claude avec photo ou note, intégrés à la fiche commune au statut INFÉRÉ « d'après Félix », datés, sans aucune donnée du journal (voie des 10 spots en attente, registre Q7-03). Spécification en phase 9, réalisation en phase 13 ; PF-17, PF-34 | VALIDÉE (à spécifier) |
| — | Félix, 27 nov. 2026, 6 h 15 : « Je valide la phase 8. » | Phase 8 VALIDATED par Félix (rapport `docs/rapports/v3/PHASE-8.md`, proposition n° 29 en brouillon, rien de fusionné). Ce n'est pas un jeton de phase 9 : aucune phase 9 sans « APPROVED — PROCEED TO PHASE 9 » ; rien de planifié | VALIDÉE |

## Décisions V2 encore en vigueur

Reprises telles quelles tant qu'aucune décision V3 ne les révise (source : `docs/historique/CONTINUITE-V2.md`, `docs/SPEC-MOTEUR-BORD-V2.md`, `docs/SPEC-MOTEUR-BATEAU.md`).

| Décision V2 | Source | Statut en V3 |
| --- | --- | --- |
| La sécurité passe en premier et ne se compense jamais ; une donnée de sécurité inconnue est « à vérifier », jamais au vert | cahier des charges V2, phase 2 | Conforme au référentiel ; gardée |
| Vent BORD : « à vérifier » dès la force 6 ou 60 km/h de rafales ; « non recommandé » dès la force 8 ou 90 km/h | Félix, 13 nov. 2026 | Gardée dans l'application en ligne ; **remplacée pour la V3** par force 5 « à vérifier » et force 6 « non recommandé » (Félix, 2 déc. 2026, 9 h 33 et 10 h 23), limite lue sur les rafales (10 h 53) |
| Espèce BORD : le bar seul | Félix, 13 nov. 2026 | Conforme au référentiel (§ 4.1) |
| Paliers de Favorabilité 75, 65, 55, 45 | phase 8 V2, 19 nov. 2026 | Gardés jusqu'à la Phase 8 V3 (calibration) |
| La Confiance ne change jamais le rang | Félix, phase 2 V2 | Conforme (§ 9.1) |
| Pertinence (trois scores) | Félix, phase 2 V2 | **Remplacée par V3-006** |
| Temps de trajet maximal 45 min, dans la Pertinence | question 3 de la phase 6 V2, sans réponse | **Remplacée par V3-007** (60 min, filtre et non score) |
| Seuils BATEAU (vent, mer, marges) : valeurs proposées « à valider » | questions 16 à 25 V2, ouvertes | Vent fixé par Félix le 2 déc. 2026 (10 h 23) : force 4 « à vérifier », force 5 « non recommandé », lus sur les rafales (10 h 53) ; mer, marges, nuit, seul à bord : règles générales de la spécification BATEAU (10 h 53) ; liées à V3-014 |

---

## V3-001 — La V3 suit le référentiel V4.1.13

- **Date** : 20 nov. 2026, 0 h 58. **Statut** : VALIDÉE par Félix (« On arrête la master prompt de la V2 ici. À partir de maintenant on commence la V3 avec le prompt ci-joint. »).
- **Effet** : phases numérotées 1 à 15 du référentiel ; suivi V2 archivé (`docs/historique/CONTINUITE-V2.md`) ; la proposition n° 15 (phase 13 V2) reste un brouillon jusqu'à V3-014.

## V3-002 — Logos et photos

- **Date** : 20 nov. 2026, 0 h 58. **Statut** : VALIDÉE par Félix.
- **Décision** : le logo de marque BRAND est repris. Ses invariants ne changent jamais :
    - le dessin du poisson ;
    - l'orange de l'aplat du disque, mesuré à **#C76A31** sur `assets/brand/sources/spumy.jpg`. L'aplat est uniforme (écart type d'environ 2) ; la mesure est faite sur un JPEG, et un original sans perte, s'il existe, fera foi.

  Les logos Inshore et Offshore ne sont pas obligatoires : ils peuvent servir, être adaptés ou ne pas être utilisés. Cette décision passe avant le § 19 du référentiel, qui en fait des logos obligatoires. Les photos transmises (`assets/photos/`) sont utilisables, toujours comme « Illustration ».
- **Conséquences** :
    - la variante sombre actuelle (queue du poisson recolorée, défaut D1 de la phase 1) doit être remplacée en Phase 3 ;
    - le jeton `brand` #d9772f doit être séparé en `brand-logo-orange` (#C76A31, protégé) et `accent-orange` (#F07824, palette du référentiel).

## V3-003 — Réserve de la phase 1

- **Date** : 20 nov. 2026, 1 h 24. **Statut** : VALIDÉE PAR INFÉRENCE.
- **Contexte** : le rapport de phase 1 proposait deux voies, relier un navigateur ou accepter la réserve P1-14 (site en ligne non ouvert dans un vrai navigateur). Félix a donné le jeton de la phase 2 sans relier de navigateur.
- **Effet** : P1-14 reste ouvert ; le contrôle sera fait dès qu'un navigateur sera relié, au plus tard en Phase 3 (captures AVANT).

## V3-004 — Lien Drive retiré de la copie publique

- **Statut** : APPLIQUÉE par Claude (mineure, réversible).
- **Raison** : le dépôt est public, et le lien du dossier Drive d'archivage (§ 0.2.1) n'a pas à y figurer. La copie `docs/SPUMY_MASTER_PROMPT.md` le remplace par une mention ; l'original de Félix le garde.

## V3-005 — Usage privé, gratuit, non commercial

- **Date** : 20 nov. 2026, 1 h 30. **Statut** : VALIDÉE par Félix (« Moi et quelques proches »).
- **Effets** :
    - les services gratuits sont admis : Open-Meteo, Géoplateforme IGN, tuiles OpenStreetMap ;
    - hébergement statique (GitHub Pages), sans compte ni serveur à soi ;
    - obligations RGPD réduites, mais protection des données gardée (référentiel § 11).
- **Réversibilité** : un passage au public ou au commercial rouvrira V3-008, V3-009, V3-012 et `docs/DATA_SOURCES.md` (licences commerciales). Les adaptateurs de V3-008 limitent le travail.

## V3-006 — Deux scores ; Pertinence dépréciée

- **Statut** : VALIDÉE (référentiel § 9.1, § 6.7).
- **Décision** :
    - Favorabilité et Confiance seulement. La Pertinence n'est plus calculée, affichée, stockée comme score, ni utilisée pour filtrer ou classer, en BORD comme en BATEAU (branche de la phase 13 comprise).
    - Le réglage « boîte complète » disparaît. La boîte de l'utilisateur ne sert qu'à la sélection personnelle de leurres, dans la fiche spot.
    - Les champs V2 (`v2.pert`, `V2.pert`, `bar:boite-complete`, `bar:trajet-max`) sont gardés pour la migration seulement, et marqués dépréciés.
- **Vérification** : tests d'invariance du rang (§ 13.2). Remplir la boîte ne change ni la Favorabilité, ni la Confiance, ni la sécurité, ni le rang.

## V3-007 — Aucun secteur ; position dynamique ; 60 min en BORD

- **Statut** : VALIDÉE (référentiel § 0.2, règle 13, et § 8.1).
- **Décision** :
    - plus de départements, de guides ni de zones comme entrée, filtre ou classement ;
    - une position de référence (appareil ou saisie) ;
    - en BORD, seuls les spots à 60 min de route réelle ou moins, depuis cette position, jusqu'à l'accès du spot.

  Les données des guides (zones, ports, `distMin`, `isLocal`, `region`, `dept`) restent des données de contexte ou de provenance.
- **Conséquences** : V3-008, V3-009, V3-010 ; migration des liens `<guide>.html#…` (`docs/MIGRATION-V3.md`).

## V3-008 — Une application, deux modes, un catalogue

- **Statut** : VALIDÉE par le jeton de la phase 3 (20 nov. 2026, 4 h 25), qui validait les propositions listées dans le rapport de phase 2 (§ 12).
- **Problème** : la V2 publie sept pages (une par guide), chacune avec ses spots, sa météo et son classement. La V3 exige un classement depuis n'importe quelle position, sur tous les spots.
- **Options** :

| Option | Pour | Contre |
| --- | --- | --- |
| A. Garder les 7 pages et ajouter une couche de position | peu de changements | les secteurs restent ; un classement multi-guides impose de charger 7 pages de données |
| **B. Une seule page, deux modes, catalogue unique de spots ; mêmes outils (React 18, esbuild, Leaflet), hébergement statique** | supprime les secteurs à la racine ; réutilise les moteurs testés ; aucun coût | refonte du point d'entrée et de la navigation ; migration des liens |
| C. Changer de cadre (Next.js, Vite, TypeScript complet) | outils récents | coût élevé sans bénéfice démontré ; risque de régression sur 849 parcours testés |

- **Recommandation** : B. Le catalogue peut être découpé en interne (fichiers par tuile géographique, par exemple), pour ne charger que les spots proches. Ce découpage reste technique et invisible pour l'utilisateur, ce que le § 8.1 autorise.
- **Impacts** :
    - les moteurs `src/bord/engine` (v2) et `src/bateau` restent ;
    - `SITE_CONFIG` (une fiche par guide) devient un catalogue ;
    - la marée passe d'un port par guide à un catalogue de ports ;
    - les fournisseurs passent par des adaptateurs (`docs/ARCHITECTURE-V3.md`).
- **Sécurité** : surface inchangée (site statique, CSP stricte), plus les hôtes de la Géoplateforme.
- **Coûts** : 0 €. **Réversibilité** : moyenne ; anciennes pages redirigées pendant la migration.
- **Critères de vérification** :
    - classement identique à la V2 pour une position au pôle d'un guide (hors filtre des 60 min et hors Pertinence) ;
    - temps de chargement mesuré, sans régression (Phase 4).

## V3-009 — Temps de route BORD

- **Statut** : VALIDÉE par le jeton de la phase 3 (20 nov. 2026, 4 h 25), qui validait les propositions listées dans le rapport de phase 2 (§ 12).
- **Options** :

| Option | Pour | Contre |
| --- | --- | --- |
| **A. Géoplateforme IGN : un isochrone voiture de 60 min par position, puis l'itinéraire exact pour les spots montrés** | sans clé, gratuit, réseau BD TOPO, 5 requêtes par seconde (VÉRIFIÉ, fiches data.gouv.fr) | CORS non vérifié (INCONNU) ; France seulement |
| B. OpenRouteService | matrice de temps en un appel | clé obligatoire, impossible à cacher dans un site statique public (INFÉRÉ, non revérifié) |
| C. Serveur de démonstration OSRM | sans clé | usage intensif interdit, sans garantie (INFÉRÉ, non revérifié) |
| D. Estimation par la distance à vol d'oiseau | hors ligne | ce n'est pas un temps réel : interdit comme filtre vérifié (§ 8.1) |

- **Recommandation** : A, avec D comme estimation dégradée clairement marquée (hors ligne ou service en échec). Si CORS bloque en Phase 4, un relais gratuit (Cloudflare Worker) sans clé ni donnée stockée.
- **Vérification du 23 nov. 2026 (phase 4, 4.14)** : CORS ouvert (`Access-Control-Allow-Origin: *`) sur le géocodage, l'itinéraire et l'isochrone ; appels réussis dans Chromium depuis l'origine `https://felixmuzellec.github.io` (contrat IGN, passage 45210735483 du contrat IGN, 23 nov. 2026). **Le relais n'est pas nécessaire** ; l'option A tient telle quelle. Le contrat IGN le revérifie chaque jour.
- **Étalonnage** : reporté après la phase 5, avec l'adaptateur IGN (décision de Félix, 23 nov. 2026, 14 h 54).
- **Données gardées** : fournisseur, origine (arrondie à 100 m dans le cache), spot, durée, heure, validité (24 h).
- **Critères de vérification** :
    - un spot à 59 min est gardé et un spot à 61 min est écarté ;
    - le libellé « estimation » s'affiche hors ligne ;
    - aucune position précise n'est conservée au-delà du cache.

## V3-010 — Méthodes de position

- **Statut** : VALIDÉE par le jeton de la phase 3 (20 nov. 2026, 4 h 25), qui validait les propositions listées dans le rapport de phase 2 (§ 12).
- **Décision** : deux actions, « Me géolocaliser » (sur demande, avec la permission du système) et « Saisir une position » (recherche avec suggestions, puis épingle déplaçable). Pas de localisation par l'adresse IP : elle enverrait l'adresse IP à un tiers pour une précision à la ville, ce qui est inutile pour un petit groupe. Le § 8.1 la rend facultative (« uniquement si … réellement disponibles »).
- **Contrat de position** : `{lat, lon, precisionM, source: DEVICE|MANUAL, at, validUntil, permission, explicit}`. Aucun historique des positions.

## V3-011 — Vigilance Météo-France

- **Statut** : VALIDÉE par Félix le 20 nov. 2026 à 4 h 18 : option B, un petit relais gratuit.
- **Contexte** : la V2 ne lit pas la vigilance (défaut D10). L'API officielle exige un compte et une clé (VÉRIFIÉ). Or une clé ne peut pas être publiée dans un dépôt public.

| Option | Pour | Contre |
| --- | --- | --- |
| A. Chaque utilisateur saisit sa propre clé, gardée sur l'appareil (comme la clé Anthropic) | aucun serveur | chaque proche doit créer un compte Météo-France |
| B. Un petit relais gratuit (Cloudflare Worker) qui garde la clé de Félix et ne renvoie que la vigilance | transparent pour tous | un service à maintenir ; compte Cloudflare |
| C. Ne pas la lire : rappel et lien vers vigilance.meteofrance.fr (comportement V2) | rien à faire | la sécurité dépend du réflexe de l'utilisateur |

- **Décision** : B.
- **Ce que fait le relais** :
    - il garde la clé de Félix hors du dépôt, comme secret du service ;
    - il ne renvoie que la vigilance du département demandé ;
    - il ne stocke rien et ne journalise aucune position ;
    - il n'accepte que l'origine du site.
- **À fournir par Félix, au moment de la phase qui l'implante (Phase 9 ou 10)** : un compte Météo-France (portail API) et un compte Cloudflare. Claude préparera le code et la marche à suivre ; Félix saisira lui-même la clé.
- **En attendant**, et en cas de panne, comportement C (rappel et lien). Une vigilance inconnue ne vaut jamais « pas de vigilance ».

## V3-012 — Fond de carte

- **Statut** : VALIDÉE par le jeton de la phase 3 (20 nov. 2026, 4 h 25), qui validait les propositions listées dans le rapport de phase 2 (§ 12).
- **Décision** :
    - Plan IGN (WMTS de la Géoplateforme) en fond principal : sans clé, détaillé sur le littoral français ;
    - photos aériennes IGN en option, utiles pour lire l'estran ;
    - OpenStreetMap en secours ;
    - aucun préchargement de tuiles pour le hors ligne : OpenStreetMap l'interdit (VÉRIFIÉ), et c'est à vérifier pour l'IGN. Hors ligne, la carte dit qu'elle a besoin du réseau.

## V3-013 — Données de l'utilisateur sur l'appareil

- **Statut** : VALIDÉE par le jeton de la phase 3 (20 nov. 2026, 4 h 25), qui validait les propositions listées dans le rapport de phase 2 (§ 12).
- **Décision** :
    - le journal, les spots personnels, le profil et les préférences restent sur l'appareil (`localStorage`, IndexedDB), avec un schéma versionné et des migrations testées ;
    - pas de compte ;
    - la sauvegarde GitHub (facultative, jeton de l'utilisateur) et le transfert par fichier sont gardés.

  Les états hors ligne et de synchronisation sont ceux du § 8.5.
- **Raison** : V3-005. Un compte serait un serveur et des données personnelles à protéger, sans besoin pour un petit groupe.

## V3-014 — Branche BATEAU de la phase 13

- **Statut** : VALIDÉE par Félix le 20 nov. 2026 à 4 h 18 : option (a).
- **Contenu de la branche** : profil du bateau, « Sortir aujourd'hui ? », règles de sécurité SEC_* sur le pire moment du créneau, espèces avec réglementation, trois scores (dont une Pertinence), seuils de vent et de mer « à valider ». Tests verts ; rien n'est en ligne.
- **Options** :
    - (a) la garder en brouillon et la reprendre en V3 : retirer la Pertinence, faire valider les seuils, l'intégrer au mode BATEAU de la nouvelle navigation ;
    - (b) la fermer et repartir de la spécification BATEAU ;
    - (c) la fusionner telle quelle.
- **Décision** : (a). La proposition n° 15 reste en brouillon, sans fusion. Son contenu est repris dans le mode BATEAU de la V3 (Phases 9 et 10) :
    - Pertinence retirée ;
    - seuils de vent et de mer (questions 16 à 25) validés par Félix avant toute mise en ligne ;
    - intégration dans la nouvelle navigation.

## V3-015 — Ancienne note sur 10

- **Statut** : VALIDÉE par Félix le 20 nov. 2026 à 4 h 18.
- **Constat** : en BORD, la note v1 sur 10 est encore un réglage. En BATEAU, la seule note en ligne est sur 10 (modèle appris sur les sorties).
- **Décision** : l'option v1 disparaît en BORD ; la clé `bar:moteur` est ignorée après migration. En BATEAU, le modèle appris devient une information personnelle (« d'après tes sorties »), jamais une note concurrente de la Favorabilité. Le code v1 qui sert encore aux fenêtres et aux créneaux (`model.js`) reste, sans note affichée.

## V3-016 — Place réservée dans le Top 3

- **Statut** : VALIDÉE par Félix le 20 nov. 2026 à 4 h 18 : option (a), 15 min ou moins.
- **Constat** : la V2 réserve une place à un spot de la zone « local » du guide (un secteur). Le référentiel (§ 9.1.7) garde une place pour un spot à 15 min ou moins de la position, « si elle est toujours validée ». Cette place ne donne aucun bonus de Favorabilité.
- **Options** : (a) place réservée à un spot admissible à 15 min ou moins de ta position ; (b) aucune place réservée.
- **Élément connu** : pour le guide du Cotentin, Félix voulait toujours au moins un spot proche (25 min ou moins) dans le Top 3. Félix a choisi 15 min (et non 25) sous la forme V3 : depuis ta position, et non plus depuis la zone d'un guide.
- **Règle** :
    - si aucun spot à 15 min ou moins de route vérifiée n'est dans les trois premiers, le meilleur spot admissible à 15 min ou moins prend la 3ᵉ place, sans bonus de Favorabilité, avec la mention « le plus proche » ;
    - s'il n'y en a aucun d'admissible, rien n'est réservé ;
    - la place ne va jamais à un spot « à vérifier » ou bloqué.

## V3-017 — Navigation

- **Statut** : VALIDÉE (référentiel § 6.4).
- **Décision** :
    - cinq entrées : Décision, Carte, Journal, Profil, Matériel ;
    - Matériel n'est affiché que lorsque son contenu existe ;
    - le Profil remplace toute page de statistiques ;
    - la bascule BORD / BATEAU est commune, et ses règles restent séparées.

  La V2 a déjà Décision, Carte, Journal et Matériel. « Plus » (marée, météo, saison, règles, photos) sera redistribué en Phase 3.
- **Remplacée en partie** par V3-023 (jalon 1, 20 nov. 2026) : Home au lieu de Décision, onglet Météo, barre de 4 onglets modifiable. Restent en vigueur : Matériel affiché seulement quand son contenu existe ; le Profil remplace toute page de statistiques ; bascule commune, règles séparées.

## V3-018 — Identifiants de spot

- **Statut** : VALIDÉE par le jeton de la phase 3 (20 nov. 2026, 4 h 25), qui validait les propositions listées dans le rapport de phase 2 (§ 12).
- **Constat** : les 66 identifiants V2 sont uniques dans tout le catalogue (VÉRIFIÉ, par exemple `goury`, `moulinmer`). Le journal, les favoris et les spots personnels s'y réfèrent.
- **Décision** : les garder tels quels comme identifiants V3, et ajouter un champ de provenance `legacy: {guide}`. Un nouveau spot reçoit un identifiant qui n'entre jamais en collision.

## V3-019 — Point de retour et nettoyage des branches

- **Statut** : VALIDÉE par Félix le 23 nov. 2026 (19 h 07), sur la recommandation : **étiquette `v2-final` sur bb4f940** (la version publiée, OPS-02) ; **les branches sont gardées**. Les supprimer n'apporte rien dans un dépôt à une personne, et `CLAUDE.md` exclut tout nettoyage destructif.
- **Exécution** : **faite le 23 nov. 2026 à 20 h 00 par Félix**, depuis GitHub (Release « v2-final — V2 publiée (10.0) », cible `main`). Vérifiée par la session : `refs/tags/v2-final` → bb4f940. La session avait préparé l'étiquette, mais son envoi était refusé par le relais (HTTP 403, non contourné). Félix l'envoie (`git push origin v2-final` depuis une copie qui l'a, ou `git tag -a v2-final bb4f940 -m "v2-final" && git push origin v2-final`) ou la crée depuis GitHub (Releases → Draft a new release → tag `v2-final`, cible `main`).
- **Proposition d'origine** (pour mémoire) :
- **Proposition** :
    - étiquette `v2-final` sur `main` à bb4f940, la version publiée ;
    - puis suppression des 14 branches distantes déjà fusionnées.

  Leurs commits restent dans `main`, et chaque branche peut être recréée depuis son SHA (liste dans le rapport de phase 1, section 6). `claude/phase-13-bateau` est gardée (V3-014).

## V3-020 — Contrats typés

- **Statut** : VALIDÉE par le jeton de la phase 3 (20 nov. 2026, 4 h 25), qui validait les propositions listées dans le rapport de phase 2 (§ 12).
- **Décision** : contrats typés (position, spot, scores, sécurité, journal) en JSDoc, vérifiés par `tsc --checkJs` dans l'intégration continue, sans réécrire le code en TypeScript. Le § 10.2 demande des « types stricts selon la stack » ; c'est le moyen le moins coûteux pour une base JavaScript testée.

## V3-021 — Seuil du filtre « Favorables »

- **Statut** : VALIDÉE par Félix le 20 nov. 2026 (question 9) : **75**, option (C), contre la recommandation (A).
- **Contexte** : en V2, « favorable » commence à 65 (`src/core/scale.js`). Les six paliers du référentiel (§ 6.7.5.1) placent 65 au milieu du jaune (60–74) : deux pastilles de même couleur pourraient être l'une favorable, l'autre non.
- **Options** : (A) 60, début de « Bon », cohérent avec la couleur ; (B) 65, continuité avec la V2 ; (C) 75, début de « Très bon », plus strict. Dans tous les cas, le filtre exige aussi la sécurité et l'absence de statut « À vérifier » (§ 6.7.4).
- **Recommandation** : (A), révisable à la recalibration du moteur (Phase 8).
- **Décision** : un spot est « favorable » si sa Favorabilité affichée est de 75 ou plus (vert et bleu), si sa sécurité le permet et s'il n'est pas « à vérifier ». Le seuil V2 de 65 (`src/core/scale.js`) reste en vigueur dans l'application en ligne jusqu'à l'intégration ; la recalibration (Phase 8) pourra le revoir avec Félix.

## V3-022 — Design System V3

- **Statut** : VALIDÉE AVEC RÉSERVES au jalon 2 (Félix, 20 nov. 2026, 15 h 40 ; V3-027). Les pastilles à anneau double et à « ? » ont été remplacées par les pastilles-étiquettes de V3-025.
- **Décision** :
    - jetons dans une source unique typée (`src/design/v3/tokens.js`), CSS généré (`scripts/tokens-v3.mjs`), contrôle `tests/design-v3.mjs` ;
    - thèmes clair et sombre ;
    - orange d'accent en remplissage avec texte marine, jamais en texte sur fond clair ;
    - repère de valeur sur les jauges, anneau double sur les pastilles, « ? » des pastilles à vérifier dans une pastille marine.
- **Raisons** : les six teintes imposées ne peuvent pas toutes contraster avec une même piste ou un même fond (jaune sur piste claire 1,0:1). Le repère, l'anneau et le texte rendent la lecture indépendante de ce contraste, sans découper le remplissage.
- **Détails** : `docs/design/DESIGN-SYSTEM-V3.md`.

## V3-023 — Jalon 1 de la phase 3 : architecture et parcours

- **Statut** : VALIDÉE par Félix (20 nov. 2026, 13 h 46), en réponse aux wireframes du jalon 1. Elle remplace en partie V3-017.
- **Décisions** :
    - « Décision » s'appelle **Home** ;
    - un **onglet Météo** : carte de la force et de la direction du vent, heure par heure ; « par zone » est rendu par une grille de points de prévision, sans découpage géographique ;
    - **4 onglets visibles** dans la barre, ordre par défaut **Home, Carte, Météo, Profil**, puis Journal ; Météo plutôt que Journal ;
    - **l'ordre des onglets** se change dans Profil, comme la photo de fond de Home (précision du 20 nov., 14 h 02) ;
    - on change d'onglet en le **touchant** ; on **fait glisser la barre** pour faire apparaître d'autres onglets (précision du 20 nov., 14 h 02) ;
    - **position** par la puce en haut à droite, automatique (demande du téléphone) ou manuelle ; aucune grande action au centre de Home ;
    - au centre de Home, une **phrase** qui résume la pêche probable ;
    - dans la feuille de position, le champ montre le lieu actuel ; les propositions n'apparaissent que pendant la frappe ;
    - **horaires** des sessions bien visibles ;
    - fiche spot : **courbe de marée** avec les heures favorables coloriées, au lieu du bloc « fenêtre du jour » ; indicateurs du jour ;
    - comparaison : **force du vent** ;
    - BATEAU : **bateau enregistré** dans Profil, ou champs remplis pour la sortie.
- **Conséquences** : `docs/design/UX-V3.md` (version 2), wireframes (version 2), exigences MET-01 à MET-04, UX-05, UX-08, UX-09, PRO-03, SPOT-09, BAT-09.

## V3-024 — Carte marine en BATEAU

- **Statut** : BONUS À ÉTUDIER. Félix : « Ça ne serait qu'un bonus. Pas obligatoire aujourd'hui. »
- **Idée** : une couche montrant épaves, hauts-fonds et balisage sur la Carte BATEAU.
- **Avant toute promesse** :
    - vérifier les sources possibles (cartes du SHOM, OpenSeaMap, bathymétrie EMODnet), leurs licences et leurs conditions d'usage : rien n'est VÉRIFIÉ à ce jour ;
    - la couche ne remplace jamais une carte marine officielle à jour, et l'application doit le dire.
- **Exigence** : BAT-10 (expérimentale).

## V3-025 — Refonte visuelle après le jalon 2

- **Statut** : VALIDÉE AVEC RÉSERVES au jalon 2 (Félix, 20 nov. 2026, 15 h 40 ; V3-027), après les versions 3 à 5.2 du prototype. Origine : retour de Félix du 20 nov. 2026, 14 h 26 (jalon 2 non validé). Retour : « loin d'un graphisme top tier », pas assez de photos, photos de mauvaise qualité, interface lourde ; barre d'onglets impossible à faire défiler ; pastilles laides et incompréhensibles, sans score ; compteurs à faire correspondre ; Météo à mieux dessiner, différence BORD / Mer incomprise.
- **Décisions** :
    - **photos** en 1 600 px dans les grandes surfaces (héros, cartes, fiches, journal), une photo par carte de recommandation, une photo par espèce en BATEAU ;
    - **thème « nuit marine » par défaut** dans le prototype, comme la planche de référence ; « plein soleil » au choix dans Profil ;
    - **cartes allégées** : photo, horaires et nom sur la photo, un disque de score (chiffre de 20 px gras, encre marine ou blanc cassé selon le palier, 3:1 au moins, testé), la Confiance en une ligne ;
    - **pastilles-étiquettes** : couleur du palier et score écrit ; triangle pour « à vérifier », score barré pour « non recommandé » ; plus de carrés ni de pointillés ; aucun groupe fictif ; compteur égal aux pastilles ;
    - **barre** : glisser au doigt, à la souris et à la molette ; chevrons cliquables ;
    - **Météo** : flèches effilées d'une seule teinte, plus marquées quand le vent forcit, force Beaufort dans une pastille, ambre à partir de force 6 ; légende explicite ; spots et marques en points de même forme ; explication des couches Vent et Mer.
- **Inchangé** : seuils et teintes des paliers (le vert ne peut pas être assombri sans se confondre avec le rouge en deutéranopie : ΔE 4,7) ; aucun petit texte posé sur un palier.

## V3-026 — Pas de vraies photos de spots

- **Statut** : VALIDÉE par Félix (20 nov. 2026, 15 h 02) : « Oublie les vraies photos, ça serait trop lourd pour l'application. »
- **Décision** : l'application n'embarque que les photos d'ambiance du catalogue (`data/photos/catalogue.json`), toujours marquées « Illustration ». Aucune photo n'est présentée comme celle d'un spot réel. La règle V2 reste : jamais une image reconnaissable sur un spot nommé.
- **Conséquences** : le manque « photos réelles de spots » de `docs/design/REFERENCES.md` est clos ; la fiche spot garde une photo d'illustration choisie selon le type de lieu.

## V3-027 — Jalon 2 de la phase 3 : direction visuelle, Design System, prototypes

- **Statut** : VALIDÉE AVEC RÉSERVES par Félix (20 nov. 2026, 15 h 40 : « jalon 2 validé avec réserves »), sur le prototype version 5.2 (commit 28b3b85, artefact « Prototype SPUMY V3 », version 8).
- **Ce qui est validé, statut final** (ne change plus sans gestion des changements, référentiel § 5.3) :
    - identité : logo BRAND d'origine (écran de lancement, médaillon et mot SPUMY dans l'en-tête, icônes sur le fond crème) ;
    - palette, six paliers et leurs teintes, thème « nuit marine » par défaut et thème clair ;
    - typographie (Roboto, Roboto Condensed pour les chiffres, Montserrat pour la marque) ;
    - navigation : barre de 4 onglets déplaçable, puce de position, bascule BORD / BATEAU ;
    - grammaire des scores : disque, mot du palier, Confiance à part, pastilles-étiquettes avec score.
- **Ce qui est validé, statut provisoire** (révisable au jalon 3, après les phases 5, 8 et 9) : densité des écrans, contenus et textes, visualisations métier (courbe de marée, Météo), états détaillés, composition secondaire des cartes de recommandation.
- **Réserves** (suivies dans `docs/design/REVUES-V3.md`, transformées en critères de recette) :
    1. aucun essai par un vrai utilisateur (Félix ou un proche, sur téléphone, au bord de l'eau) ;
    2. fond de carte dessiné : la vraie carte (Plan IGN, V3-012) arrive à l'intégration ; recette cartographique à refaire sur les vraies tuiles ;
    3. photos générées, marquées « Illustration » (V3-026) ;
    4. taille de la mini-carte de la fenêtre position (180 px) à revoir à l'usage (question de Félix, 15 h 36) ;
    5. Météo : dessin des flèches et densité de la grille à affiner avec les vraies prévisions ;
    6. données de démonstration seulement (scores, fenêtres, marées) : rien n'est un résultat du moteur.
- **Félix (15 h 36)** : les retouches visuelles restent possibles après le jalon ; elles suivent la règle ci-dessus.

## V3-028 — Prototype version 6 d'après les maquettes de Félix

- **Statut** : VALIDÉE par Félix, 23 nov. 2026, de 5 h 58 à 6 h 22. Réalisation au feu vert de Félix, dans la phase 3, sans rien publier. Cahier des charges complet : `docs/design/PROTOTYPE-V6.md`. Maquettes : `docs/design/maquettes-v6/`.
- **Origine** : deux captures (Home, Carte) et une vidéo de 10 s (Météo), faites par Félix pour améliorer l'ergonomie, le design et les fonctions de chaque partie.
- **Ce qui modifie le référentiel ou une décision antérieure** :
    1. **Slogan** : « Read the sea. Fish the moment. » est autorisé en tête de Home, et c'est le seul. Il modifie le référentiel § 6.2.2 (« Aucun slogan ») et l'exigence UX-03 ; l'écart A05 de l'audit AVANT visait le slogan de la V2. Félix l'a inventé et le garde.
    2. **Noms des modes à l'écran** : Shore / Offshore au lieu de BORD / BATEAU, que les documents et le code gardent. Les logos Inshore et Offshore d'origine (jusqu'ici facultatifs) portent les deux cartes de mode de Home.
    3. **Home** : grandes cartes de mode, champ de lieu, jours, carte principale avec la bande de 24 h. Le champ de lieu remplace la puce de position en haut à droite (remarque du jalon 1, V3-023). La partie haute reste fixe et se resserre quand on fait défiler.
    4. **Carte, vue pêche** : pastilles à anneau avec le nom du spot ; bulle au toucher (distance, sorties, poissons, meilleur moment) ; pas de vent ; boutons réduits, légende dépliable. Elle remplace les pastilles-étiquettes et le panneau du bas de V3-025.
    5. **Météo, vue conditions** : vent animé en couleurs, que Félix garde malgré ma proposition contraire ; jours ; panneau à droite au toucher, avec la sécurité en tête. Elle remplace la grille de flèches à force Beaufort de MET-01.
    6. **Unités** : le vent en nœuds, au lieu de km/h et Beaufort ; la distance en « km · min » (la limite de 60 min de route ne change pas).
    7. **Profondeurs** : aucune courbe sans données réelles (EMODnet ou Shom, avec source, précision et « ne pas utiliser pour la navigation »).
    8. **Exigence de qualité** : finition exceptionnelle des cartes ; chaque chiffre affiché a sa source et son heure ; le même niveau partout dans l'application.
- **Corrections des maquettes acceptées par Félix** : 11 points, listés au § 6 du cahier des charges (spot touché, lignes en double, panneau qui masque, jaune pour 62, sécurité, vraies positions, onglet de la vidéo, « Meilleur moment », couleurs de la bande de 24 h, noms cachés au dézoom, « km · min »).
- **Ce qui ne change pas** : tout ce qui a été validé, listé au § 7 du cahier des charges. Félix ne veut pas y revenir.
- **Documents à mettre à jour à la réalisation** : Design System, UX-V3, PROTOTYPE-V3, revues, galerie AVANT/CIBLE, exigences MAP-02, MET-01, UX-05, UX-09.
- **Précision du 23 nov. 2026, 12 h 07** (Félix : « Tu ne respectes pas les modèles présentés. Tu dois être top tier. ») : les trois maquettes font foi pour la composition, les proportions et les couleurs, écran par écran. Conséquences appliquées dans la version 6 :
    1. Carte et Météo occupent tout l'écran ; l'en-tête, le champ et les puces sont posés sur la carte ; le bandeau « Prototype · données de démonstration » quitte le haut d'écran : la mention « démo » reste sur la photo de Home, en pied de carte, dans la bulle et dans le panneau.
    2. **Changement d'un point validé au jalon 2 (version 5 : regroupement des pastilles trop proches)** : en vue d'ensemble, les pastilles forment une colonne le long de la côte, noms à gauche, comme sur la maquette ; deux spots trop proches sont écartés verticalement, un trait pointillé les relie à leur vraie position. Le regroupement « +N » ne reste qu'en dernier recours, sur les écrans trop courts. Impact : tous les spots restent visibles et comptés ; aucune position n'est faussée (le vrai point reste marqué).
    3. Bulle sans croix (second toucher, Échap ou toucher du fond de carte) ; boutons en colonne en bas à droite ; panneau Météo en lignes « Libellé : valeur », les effets de chaque élément passant sous la carte (V3-029).
- **Précision du 23 nov. 2026, 12 h 45** (Félix, sur les quatre planches) : champ de lieu transparent et carte jusqu'en haut ; terre et mer distinctes sous le vent ; « il faut expliquer les raisons du score : pourquoi la marée impacte le score de tant, et cela pour les autres facteurs » ; plus de finesse sur Home ; Offshore n'est pas orange ; « le logo n'est pas bon ». Conséquences :
    1. **Logo** : sur les en-têtes sombres, le symbole est le disque et le poisson sans l'anneau crème du médaillon, comme sur les maquettes (`assets/brand/v3/spumy-symbole-*.png`, `scripts/logos-symbole-v6.py`). Seule l'opacité du fond crème d'origine change ; aucune valeur de couleur n'est modifiée (`tests/brand.py`, 35/35). Le médaillon reste l'export de référence sur fond clair.
    2. **La note est expliquée par le calcul réel du moteur v2** (spécification § 4, validée le 18 nov.) : Favorabilité = conditions × présence ; conditions = marée (fenêtre 25, coefficient 20), lumière 25, vent et mer 30 ; présence = la plus restrictive de la saison et de l'eau ; pression, rafales et clarté : 0 point. Le panneau dit les points de chaque critère et la formule ; sous la carte, chaque critère dit pourquoi il pèse autant, ses points du jour et pourquoi, son barème et sa règle sourcée. Cela **remplace la décomposition de démonstration** (base et points ajoutés), qui ne suivait pas le moteur (MET-05 : aucune décomposition inventée).
    3. **Conséquence sur les notes de démonstration** : elles sont désormais calculées par ce modèle sur les conditions de démonstration du jour ; elles changent (Granville 92, Carteret 79, Agon 75…). La fixture « 53 — À vérifier » de Portbail (référentiel § 6.7.2) laisse place à sa note calculée (79, sur 70 % des critères : houle non documentée) ; la Confiance 69 — Moyenne et le statut « à vérifier » sont gardés.

## V3-029 — Finalité scientifique des onglets Carte et Météo

- **Statut** : VALIDÉE par Félix, 23 nov. 2026, 6 h 59. Complète V3-028 et le cahier des charges `docs/design/PROTOTYPE-V6.md` (§ 0, 3 et 4), sans rien retirer de ce qui est validé.
- **Directive de Félix** :
    - « Le but de la section carte c'est d'avoir tous les renseignements concernant la typologie du terrain qui peuvent impacter scientifiquement en positif ou en négatif la pêche du bar. »
    - « Le but de la section météo est d'avoir et d'expliquer de façon scientifique pourquoi tel élément météo va impacter positivement ou négativement notre pêche. »
- **Ce que cela impose** :
    1. **Carte** : pour chaque spot, les rubriques de terrain déjà présentes dans les données (fond, terrain, structure, exposition, courant), chacune avec son effet favorable ou défavorable, l'explication, la source et le niveau de preuve (échelle 1 à 5 de `data/knowledge/bar-bord.json`). Une rubrique déduite (niveau 4) ou une règle générale (niveau 5) est marquée comme hypothèse. Les couches de terrain (natures de fonds, profondeurs, estran, courants) ne viennent que de données réelles, avec leur source.
    2. **Météo** : pour chaque élément, l'effet favorable ou défavorable, pourquoi en mots simples, la source et le niveau de preuve, tirés des connaissances sourcées : vent-exposition, rafales-penalite, houle-turbidite, pression, eau-chaude, seuils-thermiques, ciel-couvert, lumiere-basse, pluie-turbidite, maree-flot, coefficient-plage-utile, courant-coefficient, gros-coefficient-turbidite. Sans connaissance sourcée, la valeur s'affiche sans effet annoncé.
    3. Rien n'est inventé. Les effets et les explications viennent des données et des connaissances sourcées du dépôt. L'audit biologique et halieutique de la phase 5 les revalidera.
    4. **Toujours du général au spécifique** (Félix, 7 h 03 : « Mais toujours de façon générale pour aller vers le spécifique ») :
        - précision de Félix (7 h 47) : « Pour les 2 tu commences de la carte qui ont été définies ensemble, c'est le point de vue global et après on étudie tous les points spécifiques pour arriver à justifier ton approche terrain, pourquoi ce spot est bon aujourd'hui, et ton approche météo, comment tu as pris ces indications dans ta note » ;
        - le point de vue global, c'est la carte de chaque onglet telle que définie (Carte : les spots sur le terrain ; Météo : le vent sur la zone) ;
        - puis le spot touché, avec sa note ;
        - puis la justification : sur la Carte, pourquoi ce spot est bon aujourd'hui par son terrain (fond, structure, exposition, courant, croisés avec la marée et les conditions du jour) ; sur la Météo, comment chaque élément météo a pesé dans la note (dans quel sens et avec quel poids) ;
        - enfin, à déplier, la règle générale, la source et le niveau de preuve ;
        - précision de Félix (7 h 52) : « je ne veux pas toutes les informations au même niveau. La carte est le point de départ et ensuite on scrolle pour avoir plus de détails top tier et un design qui a au moins la même rigueur que ce que j'ai pu designer pour les 3 vues » : la carte occupe le premier écran ; la bulle et le panneau restent courts ; la justification et le détail sont dans des sections sous la carte, atteintes en faisant défiler, dessinées avec au moins la rigueur des trois vues ;
        - la justification doit rendre compte de la note affichée : jamais une décomposition inventée. Le poids exact vient du moteur ; dans le prototype, des valeurs de démonstration cohérentes avec la note, marquées comme telles.
- **Ce que cela modifie dans le référentiel** : il ne fixait pas cette finalité aux onglets ; elle devient la règle de conception de la Carte et de la Météo. Exigences ajoutées : MAP-09, MET-05.

## V3-030 — Les notes de SPUMY jugées sur le journal, et un modèle qui s'affine

- **Statut** : VALIDÉE par Félix, 23 nov. 2026, 8 h 11 : « Le mieux enfin serait de comparer les notes de Spumy aux résultats notés dans votre journal de sessions : les journées bien notées sont-elles vraiment les bonnes ? Et de pouvoir construire un modèle qui s'affine de lui-même. »
- **Ce que le référentiel prévoit déjà** (rien à modifier) :
    - architecture à deux moteurs : un moteur environnemental de comptage (ZINB/GAMM) et une adaptation par le journal de pêche ;
    - règle anti-biais des bredouilles : un zéro n'est compté que s'il est déclaré ;
    - boucle d'apprentissage contrôlée (§ 9.3.1) : collecte, qualification, validation hors échantillon, comparaison à la version de référence, approbation, version, retour arrière ;
    - calibration en phase 8.
- **Ce que la directive ajoute** : exigence JRN-06.
    - Chaque sortie garde la note affichée au moment de la sortie : Favorabilité, Confiance, version du modèle. La comparaison porte sur la note d'alors, jamais sur une note recalculée après coup.
    - Une vue compare les notes aux résultats.
- **Lecture de « s'affine de lui-même »**, d'après le référentiel validé :
    - le modèle calcule seul ses mises à jour ;
    - aucune n'est activée automatiquement après une prise ;
    - chacune est évaluée sur des sorties qu'elle n'a pas vues, puis proposée à Félix, qui l'approuve ; elle reste réversible.
    - Une activation sans approbation serait un changement du référentiel, à présenter avec son impact.
- **Prototype version 6** : le Journal montre, pour chaque sortie, la note d'alors face au résultat, et une synthèse « Les notes de SPUMY face à tes sorties », avec des données de démonstration marquées comme telles ; aucune conclusion sous le seuil de sorties.

## V3-031 — Moteur BORD : questions de conception de la phase 6

- **Date** : 24 nov. 2026. **Statut** : À DÉCIDER, après la revue contradictoire de la phase 8 et la consolidation de la phase 9 (référentiel, phase 6 : « les questions structurantes sont inscrites au registre de décisions pour arbitrage après la revue contradictoire de la Phase 8 et la consolidation de la Phase 9 »).
- **Dossier** : `docs/moteur-bord/` (00 audit, 01 contrat, 02 variables, 03 architectures, 04 probabiliste, 05 scénarios, 06 plan de validation) ; questions détaillées, options, choix provisoires, preuves et impacts : `docs/moteur-bord/06-PLAN-VALIDATION.md` § 4.
- **Questions** :
    - D6-01 rang d'un spot incomplet (pas de note : intervalle, « à vérifier ») ;
    - D6-02 seuils de publication et incertitude de modèle ;
    - D6-03 eau inconnue ;
    - D6-04 plafond ou veto hors plage utile ;
    - D6-05 lumière continue ;
    - D6-06 valeurs de présence et tables de points ;
    - D6-07 agrégation de la Confiance ;
    - D6-08 place réservée et égalité ;
    - D6-09 ordre INSUFFICIENT_DATA et CAUTION ;
    - D6-10 seuils de vent BORD (proposition : les garder) ;
    - D6-11 retrait du bonus du journal ;
    - D6-12 probabilité de capture non affichée ;
    - D6-13 saison dans le moteur 2 ;
    - D6-14 désaccord des modèles dans la sécurité ;
    - D6-15 données de sécurité INCONNUES dans la fiche (impact mesuré, avec D6-21 : aucune fiche sur 98 ne peut être SAFE avec les données actuelles ; changement du comportement V2) ;
    - D6-16 facteurs du § 9.5 non évalués ;
    - D6-17 valeurs des dimensions de Confiance inconnues ;
    - D6-18 règles de classement nouvelles ;
    - D6-19 prudences V2 : libellé « Prudence », sans changement d'état (comme en V2) ;
    - D6-20 vigilance Météo-France une fois lue ;
    - D6-21 contrainte de marée connue mais non située par rapport au créneau.
- **Effet** : aucun sur l'application. Rien n'est implémenté dans `src/` avant l'approbation explicite qui suit la phase 9. Les décisions validées (V3-006, V3-007, V3-016, V3-021, paliers gardés jusqu'à la phase 8) sont reprises telles quelles.
