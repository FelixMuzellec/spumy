# Phase 12 : registre des écarts (généré)

Généré par `node scripts/ecarts.mjs --phase 12` ; ne pas modifier à la main (contrôlé par `tests/pare-feux.mjs`). Méthode : `docs/phases/PHASE-10-CONFORMITE.md`. Sources : `data/specifications-v3/tracabilite.json`, `docs/REQUIREMENTS.md`, `tests/pare-feux/exigences.mjs`, `07-ACCEPTATION-ET-TESTS.md`, `01-PRODUIT-PARCOURS-ECRANS.md`, `data/specifications-v3/perimetre-phase-12.json`, `data/specifications-v3/ecarts-ecrans-phase-12.json`.

**Registre : 1 exigences acceptées sur 1, 0 reportées par Félix ; 185 critères verts sur 195, 10 reportés par Félix ; 3 écarts d'écran ouverts.**

Résultats des suites : exécutées le 2027-01-02 13:30 UTC sur l'arbre `012e55d17bb916b8` (« verte » = la suite entière sort avec le code 0 ; un critère ne compte que si un contrôle réussi de cette suite le nomme). Un état « accepte » ne compte que si chaque test cité existe, est lancé par la CI et passe. Hors BORD, un élément reste bloquant jusqu'au report décidé par Félix lui-même (ligne datée du journal qui le cite).

## Synthèse

| Mesure | Nombre |
| --- | --- |
| Exigences de la phase 12 (tracabilite.json) | 1 |
| … état `accepte` | 1 |
| … acceptées avec tests présents, lancés et verts | 1 |
| Critères T- et AC- | 195 |
| … nommés par aucun contrôle réussi | 10 |
| … présents et verts | 185 |
| … hors BORD (à présenter à Félix) | 27 |
| Écarts d'écran ouverts | 3 |

## Exigences

| Id | Cahier des charges | Périmètre | État | Tests cités (existe · lancé · suite) | Écart |
| --- | --- | --- | --- | --- | --- |
| QA-01 | Budgets de performance fixés après mesure (téléphone moyen, 4G et réseau dégradé) | BORD | accepte ✓ | `docs/socle/perf-avant.json` « lcpMs » ✓ · ✓ · document<br>`docs/regles/KPI.md` « K-21 » ✓ · ✓ · document | — |

## Critères d'acceptation et tests (07, 01)

| Id | Niveau | Cahier des charges | Exigences | Périmètre | Tests | État |
| --- | --- | --- | --- | --- | --- | --- |
| AC-P1-01 | AC | Les cartes montrent exactement les spots et l'ordre de la règle de classement, pour une même entrée (test de contrat sur fixtures) |  | BORD | `tests/bord-v3.mjs` (verte)<br>`tests/journee-v3.mjs` (verte) | vert |
| AC-P1-02 | AC | Les horaires de chaque carte sont ceux de la fenêtre qui sert au rang ; sinon « Fenêtre non déterminable » et sa raison (REC-09) |  | BORD | `tests/journee-v3.mjs` (verte) | vert |
| AC-P1-03 | AC | La bande de 24 h, la phrase et les cartes donnent les mêmes horaires (Design System, frise du jour) |  | BORD | `tests/journee-v3.mjs` (verte) | vert |
| AC-P1-04 | AC | Aucun spot « à vérifier », non recommandé ou sans note complète parmi les cartes (REC-05, V-04) |  | BORD | `tests/journee-v3.mjs` (verte) | vert |
| AC-P1-05 | AC | Moins de 3 spots admissibles : seulement ceux-là, et une phrase qui dit pourquoi ; aucun emplacement vide décoré |  | BORD | `tests/journee-v3.mjs` (verte) | vert |
| AC-P1-06 | AC | **Top vide** (cas mesuré tous les jours avec les fiches actuelles, phase 8) : Home dit « Aucun spot documenté aujourd'hui · N spots à vérifier » et ouvre la zone « À vérifier », sans phrase qui promette une pêche (docume |  | BORD | `tests/journee-v3.mjs` (verte) | vert |
| AC-P1-07 | AC | Phrase de synthèse : jamais de promesse, jamais « sûr », vigilance citée si elle est connue ; « Vigilance non lue » sinon, avec le lien (SEC-03, document 04 § 4) |  | BORD | `tests/journee-v3.mjs` (verte)<br>`tests/recette-v3.mjs` (verte) | vert |
| AC-P1-08 | AC | **Éléments de base d'abord (PT9-14, version de Félix, 4 déc. 2026, 19 h 00)** : tant que la position ou le mode (BORD ou BATEAU) ne sont pas connus, Home les demande (service commun de position, 06 § 4 : appareil, dont l |  | BORD | `tests/bord-v3.mjs` (verte)<br>`tests/recette-v3.mjs` (verte) | vert |
| AC-P2-01 | AC | Les 9 états du tableau UX-V3 § 5 sont rendus, chacun avec quoi, pourquoi, que faire (POS-07) |  | BORD | `tests/bord-v3.mjs` (verte)<br>`tests/recette-v3.mjs` (verte) | vert |
| AC-P2-02 | AC | Changer de position recalcule liste, carte, temps de route et recommandations, avec l'heure de mise à jour (POS-06) |  | BORD | `tests/bord-v3.mjs` (verte) | vert |
| AC-P2-03 | AC | Aucune position par l'adresse IP, aucune région par défaut (V3-010, PRV-03) |  | BORD | `tests/position-v3.mjs` (verte)<br>`tests/recette-v3.mjs` (verte) | vert |
| AC-P2-04 | AC | Un refus de permission laisse la saisie manuelle disponible au même écran (POS-02) |  | BORD | `tests/position-v3.mjs` (verte)<br>`tests/recette-v3.mjs` (verte) | vert |
| AC-P3-01 | AC | La sécurité et ses raisons sont au premier écran de la fiche, jamais repliées si elles changent la décision (SEC-04) |  | BORD | `tests/bord-v3.mjs` (verte)<br>`tests/journee-v3.mjs` (verte) | vert |
| AC-P3-02 | AC | Chaque valeur des indicateurs du jour porte sa source et son heure (PF-02) |  | BORD | `tests/bord-v3.mjs` (verte)<br>`tests/journee-v3.mjs` (verte)<br>`tests/presentation-v3.mjs` (verte) | vert |
| AC-P3-03 | AC | La réglementation porte zone, espèce, taille, période, quota, source et date de vérification ; à défaut, « réglementation locale non lue » et l'état de sécurité qui en découle (SPOT-04, D6-15) |  | BORD | `tests/bord-v3.mjs` (verte)<br>`tests/presentation-v3.mjs` (verte) | vert |
| AC-P3-04 | AC | « Leurres conseillés » s'affiche sans inventaire, complet (document 04 § 9) |  | BORD | `tests/recette-v3.mjs` (verte) | vert |
| AC-P3-05 | AC | « Pourquoi ? » suit l'ordre du contrat (document 02 § 6) ; aucune décomposition inventée |  | BORD | `tests/bord-v3.mjs` (verte) | vert |
| AC-P3-06 | AC | Point d'accès (RTE-04) : sans point d'accès dans la fiche, le temps de route va jusqu'à la position du poste et le dit, « jusqu'au poste » (document 04 § 7), sur la carte de Home, la bulle et la fiche ; avec un point d'a |  | BORD | `tests/journee-v3.mjs` (verte) | vert |
| AC-P4-01 | AC | Compteurs des filtres égaux au nombre de pastilles affichées (MAP-04) |  | BORD | `tests/bord-v3.mjs` (verte) | vert |
| AC-P4-02 | AC | « Favorables » = note complète de 75 ou plus, sécurité SAFE (avec ou sans prudence), pas « à vérifier » (MAP-08, V3-021) |  | BORD | `tests/journee-v3.mjs` (verte) | vert |
| AC-P4-03 | AC | La bulle ne contient que : distance « km · min », sorties et poissons du journal de l'appareil, meilleur moment, note |  | BORD | `tests/bord-v3.mjs` (verte)<br>`tests/journal-v3.mjs` (verte) | vert |
| AC-P4-04 | AC | Aucune courbe de profondeur sans donnée réelle sourcée (CR-15) |  | BORD | `tests/presentation-v3.mjs` (verte) | vert |
| AC-P4-05 | AC | Chaque effet du terrain renvoie à une règle sourcée et à son niveau de preuve ; sans source, aucun effet annoncé (MAP-09) |  | BORD | `tests/bord-v3.mjs` (verte)<br>`tests/presentation-v3.mjs` (verte) | vert |
| AC-P4-06 | AC | Fond de carte attribué (MAP-05, V3-012) : le nom du fournisseur affiché (Plan IGN, ou OpenStreetMap en secours) reste visible et lisible sur la carte, dans les deux thèmes et à 320 px ; le texte exact suit les conditions |  | BORD | `tests/recette-v3.mjs` (verte) | vert |
| AC-P5-01 | AC | Le panneau commence par la sécurité ; chaque valeur a sa source et son heure ; aucune ligne en double |  | BORD | `tests/bord-v3.mjs` (verte)<br>`tests/moteur-bord-v3.mjs` (verte) | vert |
| AC-P5-02 | AC | « Comment la météo a pesé dans la note » : les points de chaque critère sur leur maximum, leur somme, le facteur de présence P et la formule ; `arrondi(P × somme)` redonne exactement la note théorique (modèle seul) (MET- |  | BORD | `tests/bord-v3.mjs` (verte)<br>`tests/moteur-bord-v3.mjs` (verte)<br>`tests/presentation-v3.mjs` (verte) | vert |
| AC-P5-03 | AC | Aucune zone nommée ; la couleur du vent ne reprend jamais celle des paliers (MET-03) |  | BORD | `tests/presentation-v3.mjs` (verte) | vert |
| AC-P5-04 | AC | Mouvement réduit : image fixe ; animation en pause quand l'écran est caché (CR-16) |  | BORD | `tests/bord-v3.mjs` (verte)<br>`tests/recette-v3.mjs` (verte) | vert |
| AC-P6-01 | AC | « +X min de route pour +Y points de Favorabilité » seulement si même fenêtre de comparaison, deux notes complètes et données comparables ; sinon « avantage non établi » et la raison |  | BORD | `tests/bord-v3.mjs` (verte)<br>`tests/presentation-v3.mjs` (verte) | vert |
| AC-P6-02 | AC | Aucun verdict automatique, aucun seuil de détour, aucun score composite |  | BORD | `tests/bord-v3.mjs` (verte)<br>`tests/journee-v3.mjs` (verte)<br>`tests/presentation-v3.mjs` (verte) | vert |
| AC-P6-03 | AC | Les fenêtres différentes sont signalées (REC-09) |  | BORD | `tests/presentation-v3.mjs` (verte) | vert |
| AC-P7-01 | AC | Une sortie sans bilan reste `resultat_inconnu` ; jamais comptée comme bredouille (JRN-01) |  | BORD | `tests/bord-v3.mjs` (verte)<br>`tests/journal-v3.mjs` (verte) | vert |
| AC-P7-02 | AC | Une bredouille se note en 3 gestes (Start, Stop, « 0 ») (UX-V3 S7) |  | BORD | `tests/bord-v3.mjs` (verte) | vert |
| AC-P7-03 | AC | L'effort compté est la durée du chrono, pauses exclues (document 03 § 3) |  | BORD | `tests/journal-v3.mjs` (verte) | vert |
| AC-P7-04 | AC | L'instantané de la note est figé au départ et n'est jamais recalculé après coup (JRN-06) |  | BORD | `tests/journal-v3.mjs` (verte) | vert |
| AC-P7-05 | AC | Une sortie porte toujours un pêcheur ; sans nom saisi, la sortie est enregistrée et le nom est demandé une fois, sans bloquer |  | BORD | `tests/bord-v3.mjs` (verte)<br>`tests/journal-v3.mjs` (verte) | vert |
| AC-P8-01 | AC | Sous 5 sorties complètes dont 2 avec prise sur le spot, aucune note ajustée ni rubrique : seul ce qui manque est dit : max(0, 5 − sorties) sorties et max(0, 2 − sorties avec prise) sorties avec prise (« encore 1 sortie a |  | BORD | `tests/bord-v3.mjs` (verte)<br>`tests/journal-v3.mjs` (verte) | vert |
| AC-P8-02 | AC | Un seul chiffre par spot à l'écran, sans libellé ; le détail de la fiche donne la part de tes sorties (calculée sur le spot) et le chiffre théorique |  | BORD | `tests/bord-v3.mjs` (verte)<br>`tests/journal-v3.mjs` (verte) | vert |
| AC-P8-03 | AC | Remettre un spot à zéro rend exactement la note théorique ; les versions précédentes restent consultables |  | BORD | `tests/bord-v3.mjs` (verte)<br>`tests/journal-v3.mjs` (verte) | vert |
| AC-P8-04 | AC | L'ajustement ne touche jamais la sécurité, l'état « à vérifier », la Confiance ni la publication (document 03 § 4.5) |  | BORD | `tests/journal-v3.mjs` (verte) | vert |
| AC-P8-05 | AC | Seules les sorties du pêcheur de l'appareil entrent dans sa note ajustée |  | BORD | `tests/bord-v3.mjs` (verte)<br>`tests/journal-v3.mjs` (verte) | vert |
| AC-P9-01 | AC | Importer les sorties d'un autre ne change aucune note ajustée (test d'invariance) |  | BORD | `tests/journal-v3.mjs` (verte) | vert |
| AC-P9-02 | AC | L'export partagé ne contient aucune coordonnée de spot personnel si l'option est cochée |  | BORD | `tests/journal-v3.mjs` (verte) | vert |
| AC-P9-03 | AC | Deux noms de pêcheur différents dans un même dépôt de sauvegarde déclenchent l'avertissement avant écriture |  | STOCKAGE-13 | absent | reporté par Félix |
| AC-P11-01 | AC | Aucun verdict sans bateau enregistré ou saisi (BAT-09) |  | BATEAU | `tests/bateau-ecran-v3.mjs` (verte)<br>`tests/bateau-v3.mjs` (verte) | vert |
| AC-P11-02 | AC | Tant que Félix n'a pas validé les seuils BATEAU (questions 16 à 25, BAT-04), le verdict BATEAU n'est pas mis en ligne ; l'onglet garde le fonctionnement actuel (BAT-01) |  | BATEAU | `tests/bateau-ecran-v3.mjs` (verte)<br>`tests/bateau-v3.mjs` (verte) | vert |
| AC-P11-03 | AC | Aucune Pertinence, aucune note sur 10 ; modèle présenté « d'après tes sorties » (BAT-06, REC-12) |  | BATEAU | `tests/bateau-v3.mjs` (verte) | vert |
| AC-P11-04 | AC | Aucun temps de navigation sans profil et abri choisis (BAT-07) |  | BATEAU | `tests/bateau-v3.mjs` (verte) | vert |
| AC-P12-01 | AC | Export depuis le Journal et depuis Profil, même action (D-15) |  | BORD | `tests/bord-v3.mjs` (verte) | vert |
| AC-P12-02 | AC | Conflit de synchronisation : jamais d'écrasement silencieux ; choix « garder l'une, l'autre ou les deux » (OFF-05) |  | STOCKAGE-13 | absent | reporté par Félix |
| AC-P12-03 | AC | Effacement : confirmation dans la page, focus sur l'action prudente ; aucune boîte du navigateur |  | BORD | `tests/bord-v3.mjs` (verte) | vert |
| AC-P13-01 | AC | Bandeau « Hors ligne : données de HH:MM » ; chaque valeur en cache affiche son âge (OFF-03) |  | BORD | `tests/bord-v3.mjs` (verte) | vert |
| AC-P13-02 | AC | Marée et lumière calculées sur place ; temps de route « estimation » ; carte et météo disent qu'elles ont besoin du réseau |  | BORD | `tests/bord-v3.mjs` (verte)<br>`tests/recette-v3.mjs` (verte) | vert |
| AC-P13-03 | AC | Une sortie notée hors ligne est enregistrée sur l'appareil et marquée « à sauvegarder » |  | BORD | `tests/bord-v3.mjs` (verte) | vert |
| AC-P13-04 | AC | **Hors ligne signalé en permanence (PT9-14)** : un signal visible sur chaque écran tant que l'appareil est hors ligne, avec l'heure des dernières données ; au-delà de 12 h, la sécurité passe « à vérifier » (PT9-01) (test |  | BORD | `tests/bord-v3.mjs` (verte) | vert |
| AC-P14-01 | AC | Demande d'autorisation du système une seule fois ; refus sans insistance (UX-V3 § 5) |  | BORD | `tests/bord-v3.mjs` (verte)<br>`tests/position-v3.mjs` (verte)<br>`tests/recette-v3.mjs` (verte)<br>`tests/services-v3.mjs` (verte) | vert |
| AC-P14-02 | AC | Sans position : phrase d'aide, aucune recommandation, aucune position inventée |  | BORD | `tests/bateau-ecran-v3.mjs` (verte)<br>`tests/bord-v3.mjs` (verte)<br>`tests/journee-v3.mjs` (verte)<br>`tests/recette-v3.mjs` (verte) | vert |
| AC-UX-01 | AC | Test d'utilisabilité T1 à T8 (REVUES § 9) sur l'application intégrée, avec Félix et des proches volontaires ; réussite attendue écrite pour chaque tâche ; T7 obligatoire (fixture 53 / 69) ; **nombre de personnes (PT9-17, |  | HUMAIN | absent | reporté par Félix |
| AC-UX-02 | AC | WCAG 2.2 AA mesuré (axe) dans les deux thèmes, à 320, 375, 390 px et sur bureau (UX-06) \| tests automatiques |  | BORD | `tests/acces-v3.mjs` (verte)<br>`tests/bord-v3.mjs` (verte) | vert |
| AC-UX-03 | AC | Cibles tactiles de 48 px au moins à l'intégration (MAP-03, D-11) ; 44 px tolérés dans le prototype \| test |  | BORD | `tests/acces-v3.mjs` (verte)<br>`tests/bateau-ecran-v3.mjs` (verte) | vert |
| AC-UX-04 | AC | Texte de 12 px au moins ; chiffres tabulaires pour les scores \| test |  | BORD | `tests/acces-v3.mjs` (verte) | vert |
| AC-UX-05 | AC | Aucun « V2 », « phase », « /10 », « sur 10 », Pertinence, « Sans doute », « % de chances », ni aucun terme interdit de 04 § 7 (« sûr », « sans danger », « Sécurité OK »…) à l'écran (UX-03, REC-12) \| test de contenu |  | BORD | `tests/bord-v3.mjs` (verte)<br>`tests/journee-v3.mjs` (verte)<br>`tests/presentation-v3.mjs` (verte) | vert |
| AC-UX-06 | AC | Un seul slogan, en tête de Home (UX-03) \| test de contenu |  | BORD | `tests/bord-v3.mjs` (verte) | vert |
| AC-UX-07 | AC | Chargement : squelettes sans statut provisoire (UX-07) \| test |  | BORD | `tests/acces-v3.mjs` (verte) | vert |
| AC-UX-08 | AC | Toutes les photos marquées « Illustration » (CR-10) \| test |  | BORD | `tests/bord-v3.mjs` (verte) | vert |
| AC-UX-09 | AC | Critères CR-01 à CR-16 (REVUES § 13), pris tels quels (PF-40) \| recette |  | BORD | `tests/fixture-v3.mjs` (verte)<br>`tests/recette-v3.mjs` (verte) | vert |
| AC-UX-10 | AC | Carte : à chaque niveau de zoom, chaque spot est atteignable en un toucher, ou en touchant son groupe : la carte zoome et sépare ses spots, trois touchers au plus depuis le cadrage de départ ; sa liste s'ouvre quand il n |  | BORD | `tests/bord-v3.mjs` (verte) | vert |
| AC-UX-11 | AC | **Accessibilité retenue (PT9-15, Félix, 5 déc. 2026, 10 h 29 : « OK sauf le point 1 »)** : mode plein soleil dans Profil, Affichage (texte de 16 px au moins, contraste de 7:1 au moins) ; application utilisable avec le te |  | BORD | `tests/acces-v3.mjs` (verte)<br>`tests/bord-v3.mjs` (verte) | vert |
| T-ACC-01 | A | axe sur toutes les routes, Journal compris, aux 4 largeurs et dans les 2 thèmes (le test du prototype ne tourne aujourd'hui qu'à 390 px, sans le Journal) |  | BORD | `tests/acces-v3.mjs` (verte) | vert |
| T-ACC-02 | E | tour de tabulation de chaque écran : ordre égal à l'ordre visuel, aucun piège, focus visible, aucun élément focalisé caché par la bande ou la barre fixes (`elementFromPoint` au centre) |  | BORD | `tests/acces-v3.mjs` (verte) | vert |
| T-ACC-03 | E | espacement du texte (feuille 1.4.12) et texte à 200 % : aucune perte de contenu ni de fonction |  | BORD | `tests/acces-v3.mjs` (verte)<br>`tests/bord-v3.mjs` (verte) | vert |
| T-ACC-04 | E | « réduire les animations » : image du vent fixe sur 500 ms ; page cachée (`document.hidden`) : animation en pause |  | BORD | `tests/bord-v3.mjs` (verte) | vert |
| T-ACC-05 | E | nom accessible des pastilles et des jauges selon le cas : nombre, « non recommandé » (sans note ni palier), « à vérifier » (raison et borne basse), « sans note » (raison) ; aucun palier lu quand la note n'est pas affiché |  | BORD | `tests/bateau-ecran-v3.mjs` (verte)<br>`tests/presentation-v3.mjs` (verte) | vert |
| T-ACC-06 | E | annonces `role=status` après un changement de position, de date ou de filtre ; texte anglais connu (slogan, noms de mode) balisé `lang="en"` |  | BORD | `tests/acces-v3.mjs` (verte) | vert |
| T-ACC-07 | E | jauge en fourchette (C-10) : `aria-valuetext` annonce la fourchette entière (« de 60 à 75 ») ; `aria-valuenow` = borne basse |  | BORD | `tests/presentation-v3.mjs` (verte) | vert |
| T-ACC-08 | E | mode plein soleil (Profil, Affichage) : texte de 16 px au moins, contraste de 7:1 au moins sur toutes les routes ; texte du téléphone agrandi (200 %) sans perte ; chaque action atteinte au clavier ; le bilan de fin de so |  | BORD | `tests/acces-v3.mjs` (verte)<br>`tests/bord-v3.mjs` (verte) | vert |
| T-AFF-01 | C | pour une même entrée, carte, pastille, liste, comparaison, fiche, bande de 24 h et courbe de marée donnent le même texte et la même couleur |  | BORD | `tests/journee-v3.mjs` (verte) | vert |
| T-AFF-02 | U | les 7 niveaux de publication × chaque composant : rendu du tableau 04 § 2.1 |  | BORD | `tests/fixture-v3.mjs` (verte)<br>`tests/presentation-v3.mjs` (verte) | vert |
| T-AFF-03 | U | bornes 0, 19, 20, 39, 40, 59, 60, 74, 75, 89, 90, 100 ; 19,5 → 20 |  | BORD | `tests/fixture-v3.mjs` (verte)<br>`tests/presentation-v3.mjs` (verte) | vert |
| T-AFF-04 | E | termes interdits absents de tous les écrans (AC-UX-05) |  | BORD | `tests/bord-v3.mjs` (verte) | vert |
| T-AFF-05 | U | formats et unités du document 04 § 7 (nœuds, `HH:MM–HH:MM`, virgule décimale, « estimation ») |  | BORD | `tests/presentation-v3.mjs` (verte) | vert |
| T-AFF-06 | C | un seul chiffre par spot, sans libellé sur la carte, la pastille et la liste ; la part de tes sorties et le chiffre théorique dans le détail de la fiche seulement |  | BORD | `tests/journee-v3.mjs` (verte) | vert |
| T-AFF-07 | E | Top vide : phrase, zone « À vérifier » ouverte, bande de 24 h neutre |  | BORD | `tests/bord-v3.mjs` (verte)<br>`tests/journee-v3.mjs` (verte) | vert |
| T-AFF-08 | U | raisons « à vérifier » : libellés uniques du document 04 § 5 |  | BORD | `tests/journee-v3.mjs` (verte)<br>`tests/presentation-v3.mjs` (verte) | vert |
| T-AFF-09 | E | carte, tous les spots, à plusieurs dates (au moins trois, dont un jour de recouvrement connu) et à chaque niveau de zoom de 9 à 15 : pour chaque spot, un point où `document.elementFromPoint` renvoie sa zone de toucher ou |  | BORD | `tests/bord-v3.mjs` (verte) | vert |
| T-AFF-10 | E | toute photo affichée (Home, fiche) porte « Illustration », sauf si le lieu et la provenance sont vérifiés |  | BORD | `tests/acces-v3.mjs` (verte) | vert |
| T-AFF-11 | E | Home : sans position ou sans mode, les éléments de base sont demandés (position de l'appareil, dont la position réseau approximative du navigateur signalée, jamais par l'adresse IP ; saisie ; épingle ; BORD ou BATEAU), s |  | BORD | `tests/bord-v3.mjs` (verte) | vert |
| T-AJ-01 | U | 4 sorties, ou 5 dont 1 avec prise : aucun ajustement |  | BORD | `tests/journal-v3.mjs` (verte) | vert |
| T-AJ-02 | U | multiplicateur borné de 0,8 à 1,25 (AE-03 (B), validé le 2 déc. 2026) ; note dans [0 ; 100] |  | BORD | `tests/journal-v3.mjs` (verte) | vert |
| T-AJ-03 | I | l'ajustement ne change ni l'état de sécurité, ni le groupe « à vérifier », ni la Confiance, ni le niveau de publication |  | BORD | `tests/bord-v3.mjs` (verte)<br>`tests/journal-v3.mjs` (verte) | vert |
| T-AJ-04 | I | importer les sorties d'un autre pêcheur ne change aucune note ajustée |  | BORD | `tests/journal-v3.mjs` (verte) | vert |
| T-AJ-05 | U | remise à zéro : note ajustée = note du modèle ; versions conservées |  | BORD | `tests/journal-v3.mjs` (verte) | vert |
| T-AJ-06 | U | résultat inconnu, prise isolée, dérangement, note figée absente : sans effet sur θ_x |  | BORD | `tests/journal-v3.mjs` (verte) | vert |
| T-AJ-07 | U | une bredouille sans bilan confirmé arrête le calcul (jamais comptée active par défaut) |  | BORD | `tests/journal-v3.mjs` (verte) | vert |
| T-AJ-08 | U | correction d'une saisie : jamais comptée deux fois |  | BORD | `tests/journal-v3.mjs` (verte) | vert |
| T-AJ-09 | U | un seul spot pêché : pas d'ajustement (θ = 1) |  | BORD | `tests/journal-v3.mjs` (verte) | vert |
| T-AJ-10 | U | le posterior de l'application égale `thetaPosterieur` de la phase 6 sur les mêmes sorties |  | BORD | `tests/journal-v3.mjs` (verte) | vert |
| T-AJ-11 | S | inverser ψ et π_zero fait échouer un test |  | BORD | `tests/journal-v3.mjs` (verte) | vert |
| T-AJ-12 | U | changement daté du poste : ajustement remis à zéro, historique gardé |  | BORD | `tests/journal-v3.mjs` (verte) | vert |
| T-AJ-13 | U | l'instantané de la note d'une sortie n'est jamais recalculé |  | BORD | `tests/journal-v3.mjs` (verte) | vert |
| T-BAT-01 | U | vent BATEAU : « à vérifier » à force 4, « non recommandé » dès force 5, sur les rafales (sinon vent moyen + 1) ; jamais au-delà de la catégorie |  | BATEAU | `tests/bateau-v3.mjs` (verte) | vert |
| T-BAT-02 | U | houle BATEAU : seuils B, C, D, facteur 1,25 sur Hm0 à la côte, cambrure (0,035 et 0,05), « T < 5 s et Hs ≥ 0,8 m », Hs doublée en raz par vent contre le courant ; Hs ou période inconnues : jamais au vert |  | BATEAU | `tests/bateau-v3.mjs` (verte) | vert |
| T-BAT-03 | C | zone au-delà du temps de route maximal : gardée, rangée dans « Plus loin » avec son temps, jamais classée avec les autres ; aucun troisième score |  | BATEAU | `tests/bateau-v3.mjs` (verte) | vert |
| T-BAT-04 | C | scénarios B1 à B16 de `SPEC-MOTEUR-BATEAU.md` rejoués un à un, chacun avec son verdict attendu (règles SEC_ARMEMENT, SEC_CATEGORIE, BMS, SEC_VISIBILITE, SEC_NUIT, SEC_RAZ, SEC_SEUL comprises) |  | BATEAU | `tests/bateau-v3.mjs` (verte) | vert |
| T-BAT-05 | U | SEC_ORAGE : orage prévu sur le créneau → au moins « à vérifier » ; donnée d'orage inconnue → jamais au vert |  | BATEAU | `tests/bateau-v3.mjs` (verte) | vert |
| T-BAT-06 | U | SEC_DONNEES : prévision de plus de 12 h (`ageMin` > 720) ou qui ne couvre pas le créneau → « à vérifier » ; 12 h tout juste : pas d'alerte de cette règle (même borne qu'au BORD, PT9-01, T-MOT-17) |  | BATEAU | `tests/bateau-v3.mjs` (verte) | vert |
| T-BAT-07 | E | parcours BATEAU de la V2 repris sur l'application V3 : spot bateau personnel (coordonnées ou carte), conditions heure par heure sur 7 jours, sortie et prises enregistrées, note du modèle appris une fois ajusté. Base : la |  | BATEAU | `tests/bateau-ecran-v3.mjs` (verte) | vert |
| T-BAT-08 | E | bateau de la sortie : profil enregistré, ou saisie pour cette sortie (avec enregistrement possible) ; les deux chemins mènent au verdict ; sans l'un ni l'autre, aucun verdict |  | BATEAU | `tests/bateau-ecran-v3.mjs` (verte)<br>`tests/bateau-v3.mjs` (verte) | vert |
| T-BAT-09 | U | BATEAU, même hauteur et même vent partout : SEC_MER et SEC_CATEGORIE lisent la Hs de SEC_HOULE (1,25 × Hm0 à la côte) ; la catégorie se compare aux rafales (sinon vent moyen + 1) ; période de pic, sinon période moyenne ; |  | BATEAU | `tests/bateau-v3.mjs` (verte) | vert |
| T-BAT-10 | U | BATEAU, donnée inconnue : critère inconnu = plage entière (fourchette), jamais retiré du calcul ; aucune donnée manquante ne fait monter la note ; **avantage du multi-espèces** : la réponse d'une zone suit la meilleure e |  | BATEAU | `tests/bateau-v3.mjs` (verte) | vert |
| T-BAT-11 | U | BATEAU, critères des espèces : aucun critère « proies » ni « saison » ; la saison n'agit que par la présence ; total de chaque espèce = 100 |  | BATEAU | `tests/bateau-v3.mjs` (verte) | vert |
| T-BAT-12 | U | BATEAU, Confiance : les six dimensions du BORD et leur minimum, dimension limitante nommée ; une prévision inconnue donne 0 à « données » (jamais 60) |  | BATEAU | `tests/bateau-v3.mjs` (verte) | vert |
| T-CMP-01 | C | comparaison : « +X min de route pour +Y points » seulement avec la même fenêtre, deux notes complètes et des données comparables ; sinon « avantage non établi » et la raison ; aucun verdict, aucun seuil de détour, aucun  |  | BORD | `tests/bord-v3.mjs` (verte)<br>`tests/presentation-v3.mjs` (verte) | vert |
| T-DON-01 | U | âge d'une prévision = maintenant − heure de récupération (`ageMin`, 06 § 2) ; âge inconnu → Confiance 0 ; journée et mois lus en heure de Paris (bascule à minuit à Paris, pas en UTC) ; vent comparé en m/s aux bornes de B |  | BORD | `tests/journee-v3.mjs` (verte)<br>`tests/services-v3.mjs` (verte) | vert |
| T-DON-02 | U | adaptateurs : un simulateur au même contrat remplace un fournisseur sans changer une ligne des moteurs, et les mêmes valeurs donnent les mêmes notes ; chaque adaptateur donne le nom de son fournisseur pour l'attribution |  | BORD | `tests/services-v3.mjs` (verte) | vert |
| T-EXP-01 | U | export partagé sans coordonnées des spots personnels (option cochée) |  | BORD | `tests/journal-v3.mjs` (verte) | vert |
| T-EXP-02 | E | Mes données : export complet du journal (format 06 § 7) ; effacement avec confirmation dans la page, focus sur l'action prudente, aucune boîte du navigateur ; après effacement, plus rien de ce qui a été effacé sur l'appa |  | BORD | `tests/bord-v3.mjs` (verte) | vert |
| T-FIC-01 | C | fiche : approche de chaque phase de marée et fenêtres de la fiche affichées, ou « non documentée » |  | BORD | `tests/bord-v3.mjs` (verte) | vert |
| T-FIC-02 | C | fenêtres de marée lues dans `tide_approaches.<phase>.valeur[]` (06 § 2) : les 66 fiches qui en ont donnent au moins une fenêtre avec son statut ; les autres donnent « Fenêtre non déterminable » et sa raison, jamais une f |  | BORD | `tests/bord-v3.mjs` (verte)<br>`tests/presentation-v3.mjs` (verte) | vert |
| T-FIC-03 | C | réglementation : chaque règle porte zone, espèce, taille, période, quota, source et date de vérification ; sans règle lue, « réglementation locale non lue » et l'état de sécurité qui en découle |  | BORD | `tests/bord-v3.mjs` (verte)<br>`tests/presentation-v3.mjs` (verte) | vert |
| T-FIC-04 | C | « Pourquoi ? » suit l'ordre des étapes du contrat (02 § 6) ; aucune part de la note attribuée à un critère que le moteur n'a pas calculée |  | BORD | `tests/bord-v3.mjs` (verte) | vert |
| T-H-01 | H | test d'utilisabilité T1 à T8 (AC-UX-01) |  | HUMAIN | absent | reporté par Félix |
| T-H-02 | H | essai au bord de l'eau, plein soleil, main mouillée (CR-05) |  | HUMAIN | cité sans contrôle réussi : `tests/recette-v3.mjs` | reporté par Félix |
| T-H-03 | H | iPhone et Android réels (CR-06) |  | HUMAIN | cité sans contrôle réussi : `tests/recette-v3.mjs` | reporté par Félix |
| T-H-04 | H | une dizaine de trajets réels notés par Félix (étalonnage du routage) |  | HUMAIN | absent | reporté par Félix |
| T-JRN-01 | U | Stop sans bilan : `resultat_inconnu` |  | BORD | `tests/journal-v3.mjs` (verte) | vert |
| T-JRN-02 | E | bredouille notée en 3 gestes |  | BORD | `tests/bord-v3.mjs` (verte) | vert |
| T-JRN-03 | U | effort = chrono moins les pauses ; sortie saisie après coup : durée déclarée (D1 refusé, 3 déc. 2026) |  | BORD | `tests/journal-v3.mjs` (verte) | vert |
| T-JRN-04 | U | toute sortie complète compte pour l'apprentissage, suivie en direct ou non ; `suivieEnDirect` ne filtre jamais, il ne sert qu'à l'indicateur de biais |  | BORD | `tests/bord-v3.mjs` (verte)<br>`tests/journal-v3.mjs` (verte) | vert |
| T-JRN-05 | U | l'apprentissage lit `conditions.prevues`, jamais réécrites ; une sortie saisie après coup lit la prévision archivée de son créneau ; sans prévision, elle compte à part |  | BORD | `tests/bord-v3.mjs` (verte)<br>`tests/journal-v3.mjs` (verte) | vert |
| T-JRN-06 | U | sortie sans nom de pêcheur : enregistrée, nom demandé une fois, sans bloquer |  | BORD | `tests/bord-v3.mjs` (verte)<br>`tests/journal-v3.mjs` (verte) | vert |
| T-KPI-01 | U | K-01 à K-03 : dès 40 sorties, verdict sur la borne basse de l'intervalle à 90 % ; barre de l'aire ROC à 0,7 seulement à partir de 50 prises et 50 bredouilles ; aire ROC calculée sur Favorabilité × durée |  | BORD | `tests/calibration.mjs` (verte) | vert |
| T-LEU-01 | I | changer la boîte (vide, celle de Félix, une autre) ne change pas le conseil générique |  | BORD | `tests/bateau-v3.mjs` (verte)<br>`tests/presentation-v3.mjs` (verte) | vert |
| T-LEU-02 | U | chaque champ du conseil a une raison, une source et un niveau ; un champ indéterminable est absent avec sa raison |  | BORD | `tests/bateau-ecran-v3.mjs` (verte)<br>`tests/bateau-v3.mjs` (verte)<br>`tests/presentation-v3.mjs` (verte) | vert |
| T-LEU-03 | E | sans Matériel : aucune place vide, aucun appel à saisir sa boîte |  | BORD | `tests/bateau-ecran-v3.mjs` (verte)<br>`tests/bateau-v3.mjs` (verte)<br>`tests/bord-v3.mjs` (verte) | vert |
| T-LEU-04 | U | aucune règle générique fondée seulement sur une source de niveau 5 |  | BORD | `tests/bateau-ecran-v3.mjs` (verte)<br>`tests/bateau-v3.mjs` (verte)<br>`tests/presentation-v3.mjs` (verte) | vert |
| T-MAP-01 | E | fond de carte : attribution du fournisseur affiché, visible et lisible (Plan IGN, ou OpenStreetMap en secours) ; hors ligne, « carte indisponible hors ligne » ; aucune requête de tuile hors de la vue (liste des requêtes) |  | BORD | `tests/bord-v3.mjs` (verte) | vert |
| T-MAP-02 | C | chaque effet du terrain renvoie à une règle sourcée, avec son niveau de preuve ; sans source, aucun effet ; aucune courbe de profondeur sans donnée réelle sourcée |  | BORD | `tests/presentation-v3.mjs` (verte) | vert |
| T-MAP-03 | C | bulle de spot : seulement la distance « km · min », les sorties et poissons du journal de l'appareil, le meilleur moment et la note |  | BORD | `tests/bord-v3.mjs` (verte) | vert |
| T-MET-01 | E | couche Mer (hauteur, période, direction) en BATEAU seulement, aux mêmes points que le vent |  | BATEAU | `tests/bateau-ecran-v3.mjs` (verte)<br>`tests/bateau-v3.mjs` (verte) | vert |
| T-MET-02 | U | couche de vent : aucune zone nommée ; aucune couleur des paliers de Favorabilité ; avertissement écrit à partir de force 6 |  | BORD | `tests/presentation-v3.mjs` (verte) | vert |
| T-MET-03 | C | « Comment la météo a pesé » : points de chaque critère sur leur maximum, leur somme, le facteur P et la formule ; `arrondi(P × somme)` égale la note théorique ; en fourchette, critères connus et inconnus listés, sans som |  | BORD | `tests/bord-v3.mjs` (verte)<br>`tests/presentation-v3.mjs` (verte) | vert |
| T-MIG-01 | U | migration V2 → V3 sans perte, clés V2 intactes |  | BORD | `tests/bateau-v3.mjs` (verte)<br>`tests/journal-v3.mjs` (verte) | vert |
| T-MOT-01 | I | changer toutes les Confiances ne change ni l'éligibilité ni l'ordre |  | BORD | `tests/moteur-bord-v3.mjs` (verte) | vert |
| T-MOT-02 | U | aucune note publiée en nombre avec un critère ou l'eau inconnus |  | BORD | `tests/moteur-bord-v3.mjs` (verte) | vert |
| T-MOT-03 | C | coefficient hors plage utile : pas de note, groupe `hors_plage`, raison écrite, seulement si la plage utile du poste est sourcée ; plage INFÉRÉE : note gardée, « preuves du poste » à 50 au plus ; plage INCONNUE : critère |  | BORD | `tests/moteur-bord-v3.mjs` (verte) | vert |
| T-MOT-04 | C | fenêtre servant au rang = meilleure fenêtre SAFE à note complète |  | BORD | `tests/moteur-bord-v3.mjs` (verte) | vert |
| T-MOT-05 | C | 3, 4, 5 cartes et « + N autres » selon l'égalité stricte ; départage par temps puis identifiant au-delà de 5 |  | BORD | `tests/moteur-bord-v3.mjs` (verte) | vert |
| T-MOT-06 | C | place réservée : jamais un spot « à vérifier », bloqué ou hors plage ; spots déplacés nommés |  | BORD | `tests/moteur-bord-v3.mjs` (verte) | vert |
| T-MOT-07 | C | Top vide quand toutes les fiches ont une donnée de sécurité inconnue (AP-09 (a)) |  | BORD | `tests/moteur-bord-v3.mjs` (verte) | vert |
| T-MOT-08 | S | supprimer la règle « inconnu ≠ SAFE » fait échouer un test |  | BORD | `tests/moteur-bord-v3.mjs` (verte) | vert |
| T-MOT-09 | C | 24 scénarios de la phase 6 rejoués sur le moteur intégré |  | BORD | `tests/moteur-bord-v3.mjs` (verte) | vert |
| T-MOT-10 | I | la boîte à leurres et les champs V2 de Pertinence ne changent rien |  | BORD | `tests/moteur-bord-v3.mjs` (verte) | vert |
| T-MOT-11 | C | saison : la table V2 s'applique partout ; la table nord n'est jamais appliquée (AP-03 : « ne rien changer », 2 déc. 2026 ; le test de zone de validité est sans objet) |  | BORD | `tests/moteur-bord-v3.mjs` (verte) | vert |
| T-MOT-12 | U | Confiance = minimum des six dimensions, dimension limitante nommée |  | BORD | `tests/moteur-bord-v3.mjs` (verte) | vert |
| T-MOT-13 | C | désaccord des modèles : la sécurité lit le plus fort, à la pire heure |  | BORD | `tests/moteur-bord-v3.mjs` (verte) | vert |
| T-MOT-14 | U | vent BORD : rafales connues converties en Beaufort ; « à vérifier » à force 5, « non recommandé » dès force 6 ; rafales inconnues : force du vent moyen + 1 ; bornes de chaque force testées de part et d'autre, d'après l'é |  | BORD | `tests/moteur-bord-v3.mjs` (verte) | vert |
| T-MOT-15 | U | lumière : 15 points au plus (aube et crépuscule 15, nuit 9, jour 3) ; fenêtre 30 (« bonne » 18), coefficient 25, vent et mer 30 : total des critères = 100 (PT9-08) ; la nuit de décembre à février prend le bonus D3 (12),  |  | BORD | `tests/moteur-bord-v3.mjs` (verte) | vert |
| T-MOT-16 | U | vent rapporté à la côte : avec `Spot.azimutCoteDeg`, la composante perpendiculaire change le critère « vent et mer » ; sans azimut, note identique à la règle actuelle ; azimut sans source refusé par le schéma |  | BORD | `tests/moteur-bord-v3.mjs` (verte) | vert |
| T-MOT-17 | U | âge de la prévision au BORD : `ageMin` 720 → pas d'alerte de cette règle ; 721, âge inconnu ou créneau non couvert → INSUFFICIENT_DATA (« à vérifier », raison écrite) ; jamais compensé par la Favorabilité ; sabotage : la |  | BORD | `tests/bord-v3.mjs` (verte)<br>`tests/moteur-bord-v3.mjs` (verte) | vert |
| T-MOT-18 | U | présence : novembre 0,85 (roche et plage) ; eau 8,9 °C → 0,3, 9,0 °C → 0,5, 9,5 °C → 0,75 ; 19,1 °C et 23 °C → 1 ; jamais nulle ; les autres mois et paliers égaux aux tables V2 |  | BORD | `tests/moteur-bord-v3.mjs` (verte) | vert |
| T-MOT-19 | U | Confiance : chaque déclencheur de la table de 02 (AP-08) plafonne sa dimension à sa valeur ; deux déclencheurs sur une dimension → la plus basse ; la dimension limitante et la deuxième sont rendues ; invariance : aucun d |  | BORD | `tests/moteur-bord-v3.mjs` (verte) | vert |
| T-MOT-20 | C | épreuve V-10 : les trois répartitions (30/25, 35/20, 25/30) rejouées sur les journées archivées, résultat écrit (même premier spot, rang) ; cas d'épreuve : juillet, 13 h, plein soleil, poste roche → lumière 3 sur 15 et n |  | BORD | `tests/moteur-bord-v3.mjs` (verte) | vert |
| T-MOT-21 | U | concordance : le niveau de preuve des entrées `maree-flot`, `lumiere-basse`, `courant-coefficient` et `filtre-vent` de `data/knowledge/bar-bord.json` est celui de `FACTEURS-ET-POIDS.md` ; `filtre-vent` porte les seuils V |  | BORD | `tests/specifications-v3.mjs` (verte) | vert |
| T-NAV-01 | E | barre : 4 onglets visibles, glisser fait apparaître les autres, onglet actif toujours visible, ordre réglé dans Profil gardé |  | BORD | `tests/acces-v3.mjs` (verte)<br>`tests/navigateurs-v3.mjs` (verte) | vert |
| T-NAV-02 | E | bascule BORD / BATEAU : position, date et cadrage gardés ; aucune donnée ni règle d'un mode dans l'autre |  | BORD | `tests/bord-v3.mjs` (verte)<br>`tests/navigateurs-v3.mjs` (verte) | vert |
| T-NAV-03 | E | anciennes adresses `<guide>.html#…` : chacune mène à l'écran V3 attendu, sans erreur ni perte de contexte (7 adresses, OPS-04) |  | BORD | `tests/bord-v3.mjs` (verte)<br>`tests/navigateurs-v3.mjs` (verte) | vert |
| T-OFF-01 | E | hors ligne : bandeau, âges, marée et lumière calculées |  | BORD | `tests/bord-v3.mjs` (verte) | vert |
| T-OFF-02 | E | sortie notée hors ligne : enregistrée sur l'appareil, marquée « à sauvegarder », sauvegardée au retour du réseau |  | BORD | `tests/bord-v3.mjs` (verte) | vert |
| T-PERF-01 | P | plus grand affichage (LCP) ≤ 2,5 s | QA-01 | BORD | `tests/bord-v3.mjs` (verte)<br>`tests/perf-v3.mjs` (verte) | vert |
| T-PERF-02 | P | premier affichage ≤ 1,5 s | QA-01 | BORD | `tests/perf-v3.mjs` (verte) | vert |
| T-PERF-03 | P | décalage de mise en page (CLS de laboratoire) ≤ 0,1 ; images et carte avec dimensions réservées | QA-01 | BORD | `tests/perf-v3.mjs` (verte) | vert |
| T-PERF-04 | P | temps de blocage (TBT, indicateur de laboratoire de l'INP) ≤ 200 ms (seuil « bon » de Lighthouse ; PT9-20) | QA-01 | BORD | `tests/moteur-bord-v3.mjs` (verte)<br>`tests/perf-v3.mjs` (verte) | vert |
| T-PERF-05 | P | transfert du premier écran ≤ 500 Ko compressés, polices comprises (CR-14) ; tuiles du fond de carte comptées à part, ≤ 16 tuiles et ≤ 800 Ko (PT9-20 ; relevé de 400 à 800 par Félix, 17 déc. 2026, 17 h 29) au premier affi | QA-01 | BORD | `tests/moteur-bord-v3.mjs` (verte)<br>`tests/perf-v3.mjs` (verte) | vert |
| T-PERF-06 | P | photo d'en-tête : taille servie choisie par `srcset` selon l'écran (au moins 2 fois la largeur affichée), dimensions écrites, priorité haute pour l'image principale seule | QA-01 | BORD | `tests/perf-v3.mjs` (verte) | vert |
| T-PERF-07 | V | images : `srcset` 720, 1 200 et 1 600, AVIF avec repli ; définition servie ≥ 2 fois la largeur affichée ; comparaison d'images à la référence 1 600 px sans perte perceptible (écart mesuré sous le seuil écrit dans le test | QA-01 | BORD | `tests/bord-v3.mjs` (verte)<br>`tests/photos-v3.mjs` (verte) | vert |
| T-POS-01 | E | les 9 états de position, avec quoi, pourquoi, que faire |  | BORD | `tests/position-v3.mjs` (verte)<br>`tests/services-v3.mjs` (verte) | vert |
| T-POS-02 | U | aucune requête vers un service de localisation par IP (liste des hôtes appelés) |  | BORD | `tests/position-v3.mjs` (verte)<br>`tests/services-v3.mjs` (verte) | vert |
| T-POS-03 | U | clé de cache = position arrondie à 100 m ; position précise jamais stockée |  | BORD | `tests/position-v3.mjs` (verte)<br>`tests/services-v3.mjs` (verte) | vert |
| T-PRO-01 | E | Profil : pêcheur, ordre des onglets, photo de fond, thème, mode terrain gardés après rechargement |  | BORD | `tests/bord-v3.mjs` (verte)<br>`tests/specifications-v3.mjs` (verte) | vert |
| T-RTE-01 | C | marge de 3 km tranchée par l'itinéraire ; 60 gardé, 61 exclu |  | BORD | `tests/services-v3.mjs` (verte) | vert |
| T-RTE-02 | C | service en panne : « ~N min, estimation », jamais « vérifié » |  | BORD | `tests/services-v3.mjs` (verte) | vert |
| T-RTE-03 | U | aucun appel IGN en BATEAU |  | BORD | `tests/bateau-ecran-v3.mjs` (verte)<br>`tests/position-v3.mjs` (verte)<br>`tests/services-v3.mjs` (verte) | vert |
| T-RTE-04 | C | fiche sans point d'accès : temps calculé jusqu'à la position du poste, écrit « jusqu'au poste » sur la carte de Home, la bulle et la fiche ; fiche avec point d'accès : temps jusqu'à l'accès, sans cette mention |  | BORD | `tests/bord-v3.mjs` (verte)<br>`tests/services-v3.mjs` (verte) | vert |
| T-SEC-01 | C | signe « ! » : présent avec son mot quand « Non recommandé » ou « À vérifier » vient du vent, de la houle ou de la marée ; absent quand seule une donnée manque ; jamais seul ni couleur seule |  | BORD | `tests/bord-v3.mjs` (verte)<br>`tests/journee-v3.mjs` (verte)<br>`tests/moteur-bord-v3.mjs` (verte) | vert |
| T-SEC-02 | C | vigilance Météo-France, une fois le relais en place et si D6-20 (a) est retenue : orange ou rouge → DANGER, jaune → CAUTION ; avant le relais, rappel toujours affiché, jamais « aucune vigilance » |  | BORD | `tests/moteur-bord-v3.mjs` (verte)<br>`tests/services-v3.mjs` (verte) | vert |
| T-SEC-03 | S | sabotage de chaque règle de sécurité (BORD et SEC_* du BATEAU) : la règle retirée fait échouer au moins un test |  | BORD | `tests/bateau-v3.mjs` (verte)<br>`tests/journee-v3.mjs` (verte)<br>`tests/moteur-bord-v3.mjs` (verte) | vert |
| T-SEC-04 | C | hébergement en fin de projet (après les essais de la carte et du hors-ligne) : en-têtes de sécurité servis (CSP avec `frame-ancestors 'none'`, HSTS, Permissions-Policy, Trusted Types) par le fichier d'en-têtes de l'héber |  | HEBERGEMENT | absent | reporté par Félix |
| T-SPOT-01 | E | ajout manuel d'un spot : privé par défaut, rattaché à aucun guide, classé depuis la position active comme les autres (temps de route, filtre de 60 min, rang) |  | BORD | `tests/bord-v3.mjs` (verte) | vert |
| T-SRV-01 | C | chaque erreur de service donne l'état d'écran du tableau 06 § 3, jamais un écran bloqué |  | BORD | `tests/bord-v3.mjs` (verte) | vert |
| T-SRV-02 | U | vigilance inconnue : jamais « aucune vigilance » |  | BORD | `tests/services-v3.mjs` (verte) | vert |
| T-SYNC-01 | U | conflit : les deux versions gardées, aucune perte |  | STOCKAGE-13 | absent | reporté par Félix |
| T-SYNC-02 | U | deux noms de pêcheur dans un dépôt : avertissement avant écriture |  | STOCKAGE-13 | absent | reporté par Félix |
| T-VIS-01 | V | captures de la Carte à 320, 375, 390 et 1 280 px, dans les deux thèmes : carte, pastilles et boutons visibles, aucun défilement horizontal |  | BORD | `tests/acces-v3.mjs` (verte) | vert |
| T-VIS-02 | V | capture au chargement de chaque écran : squelettes sans chiffre ni statut ; aucun « à vérifier » provisoire |  | BORD | `tests/acces-v3.mjs` (verte) | vert |

## Écrans

Captures : `docs/rapports/v3/captures-phase-12`.

| Écran | Largeur | Référence | Écart observé | Captures | État |
| --- | --- | --- | --- | --- | --- |
| Fiche de zone BATEAU | 390, 1 280 | Design System (hiérarchie des titres) ; fiche BORD (« Retour » à gauche) | titres de section plus grands que le nom de la marque ; « ← Tes marques » centré | `docs/rapports/v3/captures-phase-12/v3-bateau-zone-390-clair.jpg` `docs/rapports/v3/captures-phase-12/v3-bateau-zone-1280-fonce.jpg` | corrige (`tests/bateau-ecran-v3.mjs`) |
| Carte et Météo BATEAU | 320 (texte à 200 %) | WCAG 1.4.4, T-ACC-03 | lien « ← Sortir aujourd'hui ? » hors de l'écran en texte doublé | `docs/rapports/v3/captures-phase-12/v3-bateau-carte-390-clair.jpg` | corrige (`tests/acces-v3.mjs`) |
| Home | 320 | P12-Q9, SEC-01 | ligne regroupée du danger du n° 1 sous la barre d'onglets avec une police de repli large (appareil sans Roboto) | `docs/rapports/v3/captures-phase-12/v3-home-390-clair.jpg` | corrige (`tests/bord-v3.mjs`) |
| Home Offshore | 390, 1 280 | prototype HomeBateau ; maquette 15 | ni lieu ni jour choisis sur l'écran (le prototype les montre) ; corrigé en session 9 (2 janv. 2027) : le départ de la sortie (port du bateau choisi, jamais la position du BORD ; sans bateau, « port du bateau choisi ci-dessous » ; un toucher ramène au choix du bateau) et les jours Aujourd'hui, Demain, 7 jours (un verdict de sécurité par jour, même créneau ; Demain : échéance d'un jour, Confiance abaissée par le moteur), comme le prototype validé | `docs/rapports/v3/captures-phase-12/v3-bateau-390-clair.jpg` `docs/rapports/v3/captures-phase-12/v3-bateau-1280-fonce.jpg` | corrige (`tests/bateau-ecran-v3.mjs`) |
| Écrans BATEAU | 390, 1 280 | prototype (barre d'onglets) ; P12-D05 | pas de barre d'onglets en BATEAU : écrans non reliés tant que le verdict n'est pas publié (VERDICT_PUBLIE faux) ; corrigé en session 9 (2 janv. 2027), le verdict étant publié : barre du prototype validé en BATEAU (Home, Carte, Météo, Profil ; onglet de l'écran marqué ; fiche de zone sans barre, comme la fiche BORD ; Profil, commun, garde le mode), dès la coquille du premier affichage ; Journal et Grammage du BORD n'y sont pas (aucune donnée du bord en BATEAU, BAT-08) : à montrer à Félix | `docs/rapports/v3/captures-phase-12/v3-bateau-meteo-390-fonce.jpg` `docs/rapports/v3/captures-phase-12/v3-bateau-zone-390-fonce.jpg` | corrige (`tests/bateau-ecran-v3.mjs`) |
| « Sortir aujourd'hui ? », bateau enregistré | 390, 1 280 | application en français | heures de départ et de retour au format de la langue du navigateur (« 07:00 AM » dans le navigateur de capture, en anglais) ; formulaire pleine largeur sur ordinateur ; session 8 (2 janv. 2027) : formulaire ramené à 560 px sur ordinateur (contrôle « formulaire « Avec quel bateau ? » large de 560 px au plus », tests/bateau-ecran-v3.mjs) ; reste ouvert : le champ natif suit la langue du navigateur (essai en fr-FR : inchangé dans le navigateur de capture), à montrer à Félix avec une piste (liste d'heures en 24 h) | `docs/rapports/v3/captures-phase-12/v3-bateau-avec-bateau-390-fonce.jpg` `docs/rapports/v3/captures-phase-12/v3-bateau-avec-bateau-1280-clair.jpg` | ouvert |
| Fiche de zone BATEAU | 390 | Design System (défilement visible) | tableau « Mer et vent sur 7 jours » qui défile à l'horizontale sans indice visuel ; corrigé en session 8 (2 janv. 2027) : phrase « Le tableau défile de côté… » au-dessus du tableau, reliée à lui, et ombre du côté caché, seulement quand il dépasse | `docs/rapports/v3/captures-phase-12/v3-bateau-zone-390-clair.jpg` | corrige (`tests/bateau-ecran-v3.mjs`) |
| Météo et Carte BATEAU | 390, 1 280 | Design System (pictogramme avec libellé) | marques en petits carrés, lisibles comme des cases à cocher ; sans libellé sur Météo BATEAU à 1 280 px ; corrigé en session 8 (2 janv. 2027) : marques en losange (encre, sans couleur de note) avec leur nom sur la Carte et sur la Météo BATEAU, à toutes les largeurs ; les valeurs de la mer passent devant un nom qu'elles croisent | `docs/rapports/v3/captures-phase-12/v3-bateau-meteo-1280-clair.jpg` `docs/rapports/v3/captures-phase-12/v3-bateau-carte-390-clair.jpg` | corrige (`tests/bateau-ecran-v3.mjs`) |
| Home | 390, 1 280 | P12-P01, lot 5 (photos) | photo reconnaissable sous un nom de spot (Pointe de l'Armorique) ; photos du bord faibles en cadre large sur ordinateur ; photos supplémentaires à demander à Félix | `docs/rapports/v3/captures-phase-12/v3-home-390-clair.jpg` `docs/rapports/v3/captures-phase-12/v3-home-1280-clair.jpg` | ouvert |
| Fiche BORD | 390, 1 280 | prototype 04-fiche-spot ; règle du général au spécifique | au téléphone, « À vérifier », les manques, la vigilance et « Non évalués » précèdent la note, repoussée en bas du premier écran (la sécurité reste visible) ; photo de fiche sans le type de lieu, changée sur ordinateur ; « Fenêtre » sans source à côté (la source est sur la ligne « Route » et dans « Pourquoi ? ») : à montrer à Félix | `docs/rapports/v3/captures-phase-12/v3-fiche-390-clair.jpg` `docs/rapports/v3/captures-phase-12/v3-fiche-1280-clair.jpg` | ouvert |
| Profil | 390, 1 280 | prototype profil | ordre des blocs différent du prototype (Pêcheur, Bateaux, Journal, Sorties du bord, Spots) ; « Affichage » hors du premier écran ; corrigé en session 9 (2 janv. 2027) : ordre du prototype validé (Journal, statistiques, spots, bateaux, Affichage), « Pêcheur » (ajout de la V3) après Affichage, avec les données ; « Affichage » au premier écran | `docs/rapports/v3/captures-phase-12/v3-profil-390-fonce.jpg` `docs/rapports/v3/captures-phase-12/proto-profil-390-fonce.jpg` | corrige (`tests/bateau-ecran-v3.mjs`) |
