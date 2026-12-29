# Phase 11 — périmètre écrit (stabilisation et validation BORD)

Ouvert le 28 déc. 2026 à 18 h 51 (session planifiée n° 1 sur 4). Jeton : « Approved - proceed to phase 11. » (Félix, 26 déc. 2026, 1 h 25, `docs/DECISIONS_LOG.md`). Branche `claude/v3-phase-11-stabilisation-bord`, partie de `claude/v3-phase-10-implementation-bord` (`c49a196`), qui reste telle quelle.

Sources de ce périmètre :
- le référentiel, [§ PHASE 11](../SPUMY_MASTER_PROMPT.md#phase-11-----stabilisation-et-validation-bord) (11 puces, verrou, livrables) ;
- les lignes du journal au statut « REPORTÉE EN PHASE 11 » ([journal](../DECISIONS_LOG.md)) ;
- les risques mineurs du [§ 10 du rapport de la phase 10](../rapports/v3/PHASE-10.md#10-red-team-et-risques) ;
- les pare-feux et indicateurs dus à la phase 11 (paquet `npm run -s contexte -- 11` : PF-45, PF-48, PF-52 ; K-04, K-06, K-08 à K-12) ;
- les questions déjà ouvertes, non reposées, du [§ 12 du rapport de la phase 10](../rapports/v3/PHASE-10.md#12-questions-utilisateur-et-décisions-attendues).

Registre des écarts : `node scripts/ecarts.mjs --phase 11` (`data/specifications-v3/perimetre-phase-11.json`). Méthode de clôture : celle de la phase 10 (`docs/phases/PHASE-10-CONFORMITE.md`) ; rien n'est annoncé « clos » avant la validation de Félix.

## Règles de la phase

- Sécurité d'abord ; jamais compensée ; une donnée de sécurité inconnue n'est jamais « au vert ».
- Aucun spot V2 supprimé ; le BORD reste le bar seul (PF-35).
- **Verrou** : la validation BORD ne masque aucune régression BATEAU. Rien du mode BATEAU n'est construit en phase 11 (reporté en phase 12 par Félix, 11 déc. 2026, 20 h 34), sauf ce qu'exige la non-régression.
- Chaque point a son test, qui échoue sans lui ; chaque écran du point est capturé au téléphone et à l'ordinateur, en clair et en foncé.
- Tests jamais dépendants de l'heure ou de la date du passage (`tests/heure-v3.mjs`).
- Qualité (CLAUDE.md) : construction (sessions 1 et 2), contrôle par une session séparée qui n'a rien produit (session 3, `docs/rapports/v3/PHASE-11-CONTROLE.md`), correction et envoi (session 4).
- **Audit final rigoureux** (attente de Félix, 26 déc. 2026, 0 h 40) : exigence de la session de contrôle. Le contrôle relit chaque point ci-dessous contre son test et son écran, rejoue les suites, tente de casser chaque règle de sécurité, et vérifie le verrou BATEAU ; aucun point n'est accepté sur déclaration.

## Points

Colonnes : identifiant du point ; ce qui est dû ; identifiants T- et AC- du cahier des charges ; test qui le prouve ; état au 28 déc. 2026 (session 1).

### Sécurité (d'abord)

| Point | Dû | T- et AC- | Test | État |
| --- | --- | --- | --- | --- |
| P11-SEC | Tests de sécurité (référentiel, puce 4) : signe « ! », vigilance inconnue jamais « aucune vigilance », inconnu jamais SAFE, désaccord des modèles lu au plus fort, vent BORD en rafales, âge de la prévision, sabotage de chaque règle | T-SEC-01, T-SEC-03, T-MOT-08, T-MOT-13, T-MOT-14, T-MOT-17, T-SRV-02, AC-P3-01, AC-P5-01 | `tests/moteur-bord-v3.mjs`, `tests/services-v3.mjs`, `tests/bord-v3.mjs`, `tests/pare-feux-sabotage.mjs` (rejoués au registre) | existants, à rejouer au registre (session 2) |
| P11-R4 | Risque mineur « danger du matin » (§ 10) : pour un spot sans créneau, un danger du matin compte jusqu'au soir (choix prudent, « la journée entière », Félix, 24 déc. 2026). À tenir : jamais assoupli | T-SEC-01, AC-P1-04 | `tests/journee-v3.mjs` (journée entière, anse du Loc'h) ; contrôle à ajouter s'il manque : retirer la règle fait échouer un test | **construit** (session 2) : essais de mutation M-R4-01 à M-R4-04 (`scripts/mutation-moteur.mjs`) : retirer la journée entière, la raccourcir à midi, taire un danger ou une prudence fait échouer `tests/moteur-bord-v3.mjs` ou `tests/journee-v3.mjs` ; règle inchangée |

### Demande reportée en phase 11

| Point | Dû | T- et AC- | Test | État |
| --- | --- | --- | --- | --- |
| P11-POS | **Position automatique à l'ouverture** (Félix, 26 déc. 2026, 12 h 00 ; journal) : mode Automatique, permission accordée pour toujours → position prise sans rien demander ; jamais demandée → demande du système à l'ouverture, une seule fois sur l'appareil ; accordée une fois → redemandée à chaque ouverture, mode Automatique (Félix, 29 déc. 2026, 11 h 03, CT-114 ; construit, `tests/position-v3.mjs` 72/72) ; refusée → feuille ouverte, avec la marche à suivre dans les réglages du téléphone ; indisponible → feuille ouverte ; mode Manuelle → la dernière position choisie à la main est reprise, aucune question. Seul le mode est gardé (`spumy:v3:mode-position`) ; position du téléphone jamais stockée ; aucune localisation par IP | T-POS-01, T-POS-02, T-POS-03, AC-P1-08, AC-P2-03, AC-P2-04, AC-P14-01, AC-P14-02 | `tests/position-v3.mjs` (68 contrôles : 5 cas × 2 thèmes × téléphone et ordinateur) ; captures `position-*` | **fusionné avec la version publiée** (session 2, 29 déc. 2026) : `main` (#36 à #38) intégrée ; comportement de #38 gardé (Félix, 29 déc. 2026, 2 h 00, « La version top tier », lu comme la recommandation) ; ajouts compatibles gardés (marche à suivre dans la feuille, mode Manuelle repris) ; question de l'application retirée. `tests/position-v3.mjs` réécrit (68 contrôles) |
| P11-BAT-POS | La même règle au mode BATEAU. INFÉRÉ : le mode BATEAU en ligne (V2, `src/bateau/`) n'a ni position de référence à l'ouverture ni feuille de position ; il ne demande la position qu'au toucher « ma position » d'un spot bateau. La règle s'y appliquera quand le mode BATEAU V3 sera construit, en phase 12 | T-BAT-07 | à écrire en phase 12 | rattaché à la phase 12 (écart BATEAU n° 1) ; confirmé par Félix (29 déc. 2026, 3 h 18, « Oui phase 12 ») |

Observations de la construction de P11-POS, à trancher en session 2 et à relire par le contrôle :
- **P11-POS-a** : sans aucun geste, les écrans (Carte, Météo…) ne sont lus d'avance qu'après 5 s de repos (`main.jsx`) ; la position étant désormais prise sans toucher, un réseau coupé dans ces 5 s laisserait ces écrans sans leur code. Piste : les lire dès que Home est affichée avec sa position, sans dégrader T-PERF-01 à T-PERF-05 ; test : `tests/bord-v3.mjs` (hors ligne sans geste). **Examiné** (session 2) : lire les écrans une seconde après la journée de Home a été construit, puis retiré : le premier écran de Home passait à 527 Ko (T-PERF-05, 500 Ko). La copie hors ligne (service worker) garde déjà tous les écrans ; une fois installée, sans aucun geste, réseau coupé, la Carte et la Météo s'ouvrent (contrôle de `tests/bord-v3.mjs`, téléphone et ordinateur, deux thèmes). Reste le tout premier passage, avant que la copie soit faite : comportement de la phase 10 inchangé (premier geste ou 5 s de repos). À relire par le contrôle.
- **P11-POS-b** : (la question de l'application est retirée, session 2) une ouverture directe sur un autre onglet (`#carte`, `#meteo`) montre l'aide « sans position » existante (AC-P14-02) et la puce. Tenu par le contrôle (session 3) : demande du système à l'ouverture, ou aide « sans position ».

La demande d'espèces du mode BATEAU (calamar, dorade, dorade royale ; Félix, 26 déc. 2026, 1 h 26) est rattachée à la phase 12 avec le mode BATEAU (journal, correction du 28 déc. 2026) : écart BATEAU n° 2.

### Vitesse avec la position prise à l'ouverture (P11-PERF-POS)

Trouvé le 28 déc. 2026 (session 1) par `tests/perf-v3.mjs` après P11-POS (laboratoire : téléphone moyen en 4G lente, médiane de 3 passages) : quand la permission est accordée pour toujours, la position est prise à l'ouverture et Home charge aussitôt le catalogue (`fiches.json`, 230 Ko) et les photos des spots ; Carte et Météo chargent aussitôt le fond de carte.

| Mesure | Sans position (question posée) | Position prise à l'ouverture | Objectif |
| --- | --- | --- | --- |
| Home, plus grand affichage (T-PERF-01) | tenu (phase 10) | 3,96 s (une photo) | ≤ 2,5 s |
| Home, poids du premier écran (T-PERF-05) | tenu (phase 10) | 948 Ko | ≤ 500 Ko |
| Carte, plus grand affichage | tenu (phase 10) | 4,36 s (tuile du fond de carte) | ≤ 2,5 s |
| Météo, plus grand affichage | tenu (phase 10) | 4,33 s (tuile du fond de carte) | ≤ 2,5 s |

Causes repérées (INFÉRÉ, à mesurer) : la photo du haut de Home change avec la position (`pickPhoto(…, cle: position)`), d'où une seconde grande photo ; les photos des cartes partent tout de suite ; le catalogue entier est lu pour Home. **Bloquant pour la clôture** (T-PERF-01, T-PERF-05) : question posée à Félix le 28 déc. 2026 (une seule) sur la façon d'appliquer les objectifs ; rien n'est changé dans les tests de vitesse sans sa réponse.

**Réponses de Félix et suite (28 déc. 2026)** :
- 21 h 28, « Fais ce qui est recommandé » : objectifs gardés, application allégée. Fait : photo du haut stable (celle de la coquille) ; photos des cartes demandées à l'approche de l'écran ; liste allégée pour Home (`bord-v3/fiches-moteur.json`, 62 Ko au lieu de 230 ; `src/app/v3/fiche-moteur.js`), avec contrôle que le moteur et le point d'accès lisent exactement la même chose sur chaque fiche (`tests/moteur-bord-v3.mjs`) ; fiches complètes et sources lues à part, pour l'écran qui les montre (fiche, comparaison, spot choisi de la Carte, Grammage), ou au repos ; liste demandée après la photo du haut. Mesure : Home 2,48 s, 487 Ko, blocage 76 ms (objectifs tenus).
- 21 h 47, « Objectif à 4 s » : Carte et Météo ouvertes avec la position prise, 4 s pour le plus grand affichage (mesuré 3,4 à 3,6 s) ; 2,5 s sans position (`tests/perf-v3.mjs`).
- **Session 2 (28-29 déc. 2026)** : blocage de la Météo ouverte avec la position ramené sous 200 ms sans rien changer aux règles (médiane de 5 passages : 495 ms avant, 79 ms au passage complet de `tests/perf-v3.mjs`, 51/51) : journée préparée spot par spot par tranches de 12 ms, hors de l'affichage, chaque spot gardé en mémoire pour les mêmes entrées exactes (`journee.js`, `evaluerSpot`) ; sécurité à l'heure affichée gardée de même (`meteo.jsx`) ; plus aucune mise en page forcée à chaque rendu de la carte (hauteur de l'en-tête lue par un ResizeObserver, `carte.jsx`, CT-87 gardé) ; temps de route reçus regroupés par paquets de 150 ms ; séries météo mises en forme par tranches ; rendu interruptible (startTransition). Pendant la préparation, l'écran garde la journée précédente du même jour, de la même position (jamais un autre jour ni une autre position). Marge de Home : à surveiller en CI. `perf-v3` 51/51 (Home 2,48 s et 486 Ko ; Météo avec position 3,69 s et 61 ms de blocage).

### Puces du référentiel (§ PHASE 11)

| Point | Puce | T- et AC- | Test | État |
| --- | --- | --- | --- | --- |
| P11-E2E | Tests E2E | T-NAV-01, T-NAV-02, T-NAV-03, AC-P1-01 à AC-P1-08, AC-P2-01, AC-P2-02, AC-P3-*, AC-P4-*, AC-P5-*, AC-P6-*, AC-P7-*, AC-P12-01, AC-P12-03, AC-P13-*, AC-UX-02 à AC-UX-11 | `tests/bord-v3.mjs`, `tests/recette-v3.mjs`, `tests/acces-v3.mjs`, `tests/e2e.mjs` | existants, à rejouer au registre (session 2) |
| P11-FIC | Validation des fiches et des données | T-FIC-01 à T-FIC-04, T-DON-01, T-DON-02, T-MAP-02 ; K-08 à K-12 (suivis, jamais au détriment des spots) | `tests/data.mjs`, `tests/spots-v3.mjs`, `tests/couverture-v3.mjs`, `tests/journee-v3.mjs` | existants, à rejouer (session 2) ; indicateurs mesurés par `npm run kpi` |
| P11-HAL | Tests halieutiques | T-MOT-11, T-MOT-15, T-MOT-18, T-MOT-20, T-MOT-21, T-LEU-02, T-LEU-04 | `tests/moteur-bord-v3.mjs`, `tests/knowledge.mjs` | existants, à rejouer (session 2) |
| P11-SEC | Tests de sécurité | voir ci-dessus | voir ci-dessus | voir ci-dessus |
| P11-MC | Sensibilité et Monte Carlo du moteur V3 (l'épreuve Monte Carlo de la phase 8 portait sur le moteur V2) : perturber les entrées dans leurs incertitudes (vent, houle, marée, heure) ; jamais une sécurité inconnue au vert ; part des rangs stables mesurée et écrite | T-MOT-09, T-MOT-20, T-SEC-03 | nouveau contrôle déterministe (graines fixes) dans `tests/moteur-bord-v3.mjs` ou suite dédiée | **construit** (session 2) : `tests/monte-carlo-v3.mjs` (graine fixe, 40 tirages, 123 fiches, jour fixé) ; part des rangs stables écrite dans `docs/rapports/v3/PHASE-11-MONTE-CARLO.json`, comparée au calcul |
| P11-V2 | Non-régression V2 : 66 spots V2 et leurs identifiants, migration sans perte, anciennes adresses | T-MIG-01, T-NAV-03 ; SPOT-01, BAT-01 | `scripts/inventaire-spots-v2.mjs --verifier`, `tests/v2.mjs`, `tests/unit.mjs`, `tests/upgrade.mjs`, `tests/e2e.mjs` | existants, à rejouer (session 2) |
| P11-INV | Invariance du classement (§ 9.3) : la Confiance seule ne change ni l'éligibilité ni l'ordre ; aucun ancien score de Pertinence actif ; boîte à leurres et ajustement sans effet sur la sécurité et le rang des « à vérifier » | T-MOT-01, T-MOT-10, T-AJ-03, T-AJ-04, T-LEU-01, AC-P8-04, AC-P9-01 | `tests/moteur-bord-v3.mjs`, `tests/journal-v3.mjs` | existants, à rejouer (session 2) |
| P11-FIX | Fixture UX « Favorabilité 53/100 — À vérifier » et « Confiance 69/100 — Moyenne », sans rang déduit sans les autres candidats | T-AFF-02, T-AFF-03, AC-UX-09 (CR-11) | `tests/design-v3.mjs`, `tests/recette-v3.mjs` ; à ajouter : la même fixture rendue par l'application V3 (fiche et pastille), sans aucun rang affiché | **construit** (session 2) : `tests/fixture-v3.mjs` (pastille et « Pourquoi ? » rendus par les composants de l'application, sans navigateur) ; échoue si un rang est écrit (essai fait) |
| P11-MEME | Liste, carte, filtre et fiche : mêmes statuts, scores, compteurs et règles de classement | T-AFF-01, T-AFF-06, AC-P1-01, AC-P4-01, AC-P4-02 | `tests/bord-v3.mjs`, `tests/journee-v3.mjs` | existants, à rejouer (session 2) |
| P11-RTE | Validation trajet et ajout manuel | T-RTE-01 à T-RTE-04, T-SPOT-01, AC-P3-06 | `tests/services-v3.mjs`, `tests/bord-v3.mjs` | existants, à rejouer (session 2) |
| P11-PERF | Performance et hors ligne | T-PERF-01 à T-PERF-07, T-OFF-01, T-OFF-02, AC-P13-01 à AC-P13-04 | `tests/perf-v3.mjs`, `tests/bord-v3.mjs` | existants, à rejouer (session 2) |
| P11-RT | Red-team et corrections : contrôle séparé, audit final rigoureux ; moteur éprouvé en profondeur (PF-45) : couverture des branches mesurée (K-04, ≥ 90 %, seuil de la norme dans `docs/regles/KPI.md`) et score de mutation (K-06, ≥ 80 %) | T-SEC-03, T-MOT-08, T-AJ-11 | couverture : `c8` sur `tests/moteur-bord-v3.mjs` ; mutation : script déterministe qui casse chaque règle du moteur et compte les cassures repérées ; rapport `PHASE-11-CONTROLE.md` | mesures **faites** (session 2) : couverture des branches du moteur V3 92,15 % (904/981, c8, `src/bord/v3`, suites moteur, journée, journal) ; K-04 se mesure sur l'étude (`scripts/etude-moteur-bord`) : 92,12 % (608/660), seuil atteint, écart retiré (CT-122) ; score de mutation : `scripts/mutation-moteur.mjs` (voir la continuité) ; contrôle séparé : session 3 |

### Risques mineurs du § 10 de la phase 10

| Point | Risque | T- et AC- | Test | État |
| --- | --- | --- | --- | --- |
| P11-R1 | Pastille déplacée à la main contre la barre d'onglets : peut y être coupée | AC-UX-10, T-VIS-01 | `tests/bord-v3.mjs` (CT-97 : aucune pastille sous la barre au cadrage automatique) ; contrôle « P11-R1, P11-R2 » : pastille amenée à la main, touchée, vue en entier | **construit** (session 2) : touchée, elle remonte au-dessus de la source du pied et de la barre (`carte.jsx`) ; 4/4 avec, 0/4 sans (essai fait) |
| P11-R2 | Nom posé dessous : peut passer sous la barre dans le même cas | AC-UX-10, T-VIS-01 | même suite, même cas | **construit** (session 2) : le nom compte dans la mesure ; même contrôle |
| P11-R3 | Export partagé : une coordonnée glissée dans un tableau loin de sa voisine, ou au format NMEA, passerait encore (formes forgées, jamais écrites par l'application) | T-EXP-01, AC-P9-02 | `tests/journal-v3.mjs` (formes forgées) ; à ajouter : ces deux formes | **construit** (session 2) : phrases NMEA (GGA, RMC, GLL) et coordonnée séparée de sa voisine dans un tableau ou un objet retirées (`src/app/v3/journal.js`) ; deux contrôles de `tests/journal-v3.mjs`, dont un qui échoue sans la correction (essai fait). Reste hors du point (à relire par le contrôle) : les deux nombres rangés dans deux objets imbriqués différents |
| P11-R4 | Danger du matin compté jusqu'au soir | voir « Sécurité » | — | voir « Sécurité » |

### Questions déjà ouvertes (§ 12 de la phase 10), une à la fois à Félix, non bloquantes pour la construction

| Point | Question | T- et AC- | État |
| --- | --- | --- | --- |
| P11-Q1 | La Carte l'après-midi avant un coup de vent (contrôle n° 4 de la phase 10) | T-AFF-09 | ouverte ; à reposer seule |
| P11-Q2 | Ouvrir la bulle d'un spot groupé en quatre touchers | AC-UX-10 | ouverte, après P11-Q1 |
| P11-Q3 | Déploiement du relais de la vigilance Météo-France | T-SEC-02 | ouverte, après P11-Q2 |

### Livrables du référentiel

| Point | Livrable | Fichier | État |
| --- | --- | --- | --- |
| P11-L1 | Rapport de validation BORD | `docs/rapports/v3/PHASE-11.md` (rapport en 14 parties, § 16 ; parties 4 et 10 selon PF-48) | session 4 |
| P11-L2 | Rapport de non-régression BATEAU | `docs/rapports/v3/PHASE-11-NON-REGRESSION-BATEAU.md` : parcours V2 du mode BATEAU (`tests/e2e.mjs`), couches (`tests/layers.mjs`, le bord et le bateau ne s'importent jamais), aucun appel IGN en BATEAU (T-RTE-03), bascule Shore / Offshore (T-NAV-02), BAT-01 | **écrit** (session 2, 29 déc. 2026) |
| P11-L3 | Liste des écarts BATEAU restant à traiter | `docs/rapports/v3/PHASE-11-ECARTS-BATEAU.md` : T-BAT-01 à T-BAT-12, AC-P11-01 à AC-P11-04, T-MET-01, BAT-06 à BAT-09, MET-02 (reportés en phase 12), P11-BAT-POS, espèces BATEAU | **écrit** (session 2) ; relu par le contrôle (session 3) |

## Hors périmètre (décisions datées de Félix, journal)

- Mode BATEAU : phase 12 (11 déc. 2026, 20 h 34).
- Synchronisation : phase 13 ; essai d'utilisation et réglages de l'hébergeur : fin de projet (16 déc. 2026, 12 h 07).
- Safari et Firefox (PF-44, version V3) : phase 12 au registre des pare-feux.

## Compte des sessions (28 déc. 2026, fin de la session 1)

Voir `SPUMY_AUDIT_CONTINUITY.md`, « Prochaine action ».
