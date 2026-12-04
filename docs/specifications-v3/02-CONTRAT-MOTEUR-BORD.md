# 02 — Contrat final du moteur BORD : soumis à l'approbation de Félix

Phase 9 V3, 1er déc. 2026 ; décisions de Félix des 2 déc. 2026 reportées au § 0 bis. Statut : **DÉCIDÉ EN GRANDE PARTIE par Félix** ; lumière décidée le 3 déc. 2026 (AP-06 bis : 15 points au départ). Rien n'est tranché à sa place (référentiel, phase 9 : « soumettre à l'utilisateur pour approbation explicite le contrat final du moteur, les critères, seuils et paramètres justifiés après les Phases 5 à 8 »). Rien n'est changé dans `src/` (PF-19).

Ce document part du contrat provisoire de la phase 6 (`docs/moteur-bord/01-CONTRAT.md`) et du registre D6-01 à D6-21 (`docs/moteur-bord/06-PLAN-VALIDATION.md`). Il y ajoute ce que les phases 7 et 8 ont mesuré, et regroupe les questions en **13 points d'approbation (AP-01 à AP-13)**. Le moteur environnemental probabiliste et l'adaptation par le journal sont soumis à part (document 03), comme le demande le référentiel.

## 0. Comment répondre

- Une réponse suffit pour tout : « J'approuve les recommandations du document 02 », ou point par point (« AP-05 : plafond plutôt que veto »).
- Un point non approuvé reste au comportement actuel : le moteur V2 en ligne ne change pas.
- **Exception de sécurité** : pour AP-09 et AP-10, aucun défaut permissif. Sans approbation d'AP-09 (a), le moteur V3 n'est pas implémenté (l'application en ligne garde son moteur actuel) ; l'option (b) n'est jamais le comportement par défaut de la V3, puisqu'elle ferait passer une donnée de sécurité inconnue en « Aucune alerte connue » (SEC-02).
- **AP-09** (règle de sécurité stricte) décidait si le Top 3 BORD peut afficher un spot avant que les fiches soient documentées ; c'était le point bloquant. **Décidé** : Félix a approuvé AP-09 le 2 déc. 2026 (« AP-09 d'accord, avec un signe « ! » quand les conditions sont jugées dangereuses », journal, réponse lue à 9 h 24) : l'option (a), stricte, s'applique (relevé par la relecture de la relance, passe 2, 3 déc. 2026).

## 0 bis. Décisions de Félix (2 déc. 2026, `docs/DECISIONS_LOG.md`)

Ce tableau fait foi ; les sections suivantes gardent les options et les chiffres qui ont servi à décider.

| Point | Décision | Ce qui change dans ce contrat |
| --- | --- | --- |
| AP-01 | A1 approuvée ; à terme un moteur statistique ou mixte ; moteur « comme une régression linéaire », poids théoriques puis affinés par l'expérience ; facteurs et poids documentés ; note justifiée succinctement | forme mathématique : régression sur le logarithme du taux de prise, poids généraux affinés sur toutes les sorties, poids propres à un spot seulement pour les spots très pratiqués, rapprochés du général (`docs/moteur-bord/FACTEURS-ET-POIDS.md`) |
| AP-02 | approuvée | tables V2 gardées |
| AP-03 | « ne rien changer » | table de saison V2 partout ; la table nord reste une hypothèse non appliquée |
| AP-04 | approuvée ; « sécuriser les données des API » | exigence ajoutée : second fournisseur en secours, dernière valeur en mémoire avec son âge, contrôle quotidien des services (document 06 § 3) ; fourchette en dernier recours |
| AP-05 | pas de note seulement si c'est certain ; la sécurité se règle par la sécurité ; sinon explication dans la fiche ; Confiance baissée si incertain | veto seulement si la plage utile du poste est sourcée ; plage incertaine : note gardée et Confiance (preuves du poste) baissée |
| AP-06 | « fais plus de recherche » ; Confiance baissée si l'effet est incertain | recherche faite le 2 déc. (`docs/moteur-bord/08-LUMIERE-PHASE-9.md`) : aucun effet « lumière basse » démontré en milieu naturel ; **AP-06 bis décidé par Félix (3 déc. 2026, 14 h 22 : « Peut être 15 points au départ »)** : lumière ramenée de 25 à **15 points** au départ, 10 points rendus à la marée et au coefficient (répartition à éprouver en phase 10) ; règle au niveau N4 (Confiance limitée, mention à l'écran) ; forme (classes ou fonction continue de la hauteur du soleil) encore à proposer ; **D3 accepté** (3 déc. 2026, 17 h 58 : « Oui, avec un faible poids ») : dans ces 15 points, la nuit un peu mieux notée de décembre à février (départ proposé +3 points, HYPOTHÈSE, N4, à éprouver en phase 10) ; vérification des réponses de Félix : `docs/moteur-bord/11-LUMIERE-VERIFICATION-RELANCE.md` |
| AP-07 | approuvée | — |
| AP-08 | Confiance = toutes les données collectées et une interprétation certaine ; justifiée dans l'application | six dimensions inchangées ; dimension limitante écrite à l'écran |
| AP-09 | approuvée ; signe « ! » quand les conditions sont jugées dangereuses | « ! » sur la pastille et la carte quand une condition est jugée dangereuse (vent, houle, marée) : DANGER, ou CAUTION dû à cette condition ; jamais pour une seule donnée inconnue ; toujours avec un mot (document 04 § 4, aligné sur la citation de Félix : « quand les conditions sont jugées dangereuses ») ; règle à ajouter : orientation de la houle croisée avec l'exposition du poste (exemple de Félix : la pointe du Raz) |
| AP-10 | vent BORD « à vérifier » à force 5, « non recommandé » dès force 6 ; la limite se lit **sur les rafales** quand elles sont connues (converties en force Beaufort et comparées aux mêmes seuils : lecture de Claude, INFÉRÉE, confirmée par Félix le 2 déc. 2026, 11 h 38) ; rafales inconnues : force du vent moyen + 1 ; le reste approuvé | la règle de vent V3 lit la plus forte des rafales prévues sur le créneau (des deux modèles, AP-10) ; **effet mesuré** sur 252 journées-guides archivées (36 dates × 7 guides), de 6 h à 21 h (`data/moteur-bord/rafales-phase-9.json`) : au bord, 50,5 % des heures sans alerte de vent (90,2 % avec la règle du 13 nov.), 24,0 % « à vérifier », 25,6 % « non recommandé » ; 20 journées-guides sur 252 sans aucune heure libre (1 avant) ; février : 81,5 % des heures « non recommandé » |
| AP-11 | approuvée | — |
| AP-12 | deux phases de marée : refusé ; consigne propre au spot, ou départementale si son application au spot est vérifiée | qualification TOP_TIER inchangée ; K-08 compté selon la nouvelle règle |
| AP-13 | approuvée | — |
| D4 (Gemini) | accepté par Félix (3 déc. 2026, 17 h 59 : « Oui ») | critère « vent et mer » : la composante du vent perpendiculaire à la côte (vent de mer ou de terre) se calcule avec `Spot.azimutCoteDeg` (document 06), donnée de fiche sourcée, jamais devinée ; sans azimut, règle actuelle (exposition du poste) ; données renseignées en phase 10 |

## 1. Ce qui est déjà validé et repris tel quel

| Règle | Décision |
| --- | --- |
| Deux indicateurs, Favorabilité et Confiance ; la Confiance ne change jamais le rang ; aucun composite | V3-006 |
| Aucun secteur ; position dynamique ; 60 min de route au plus | V3-007 |
| Place réservée à un spot admissible à 15 min ou moins | V3-016 |
| « Favorables » : 75 et plus, sécurité permise, pas « à vérifier » | V3-021 |
| Note sur 10 retirée | V3-015 |
| Seuils de vent BORD V3 : « à vérifier » à force 5, « non recommandé » dès force 6, lus sur les rafales quand elles sont connues, sinon sur le vent moyen + 1 force | Félix, 2 déc. 2026, 9 h 33, 10 h 23 et 10 h 53 (remplacent force 6 et 8 du 13 nov. pour la V3 ; l'application en ligne garde 6 et 8 jusqu'à la migration) |
| Le bar seul en BORD | PF-35 |
| Ordre des étapes du classement (§ 9.1.6) | verrouillé en phase 6 (phase validée par délégation, à confirmer par Félix : README) |
| Note d'un spot affinée par les sorties, mise à jour seule et réversible ; un seul chiffre affiché, sans libellé, dont la part des sorties croît avec leur nombre (la part n'apparaît que dans le détail de la fiche) | Félix, 27 nov. 2026, 5 h 46 à 5 h 55 ; 2 déc. 2026, 9 h 50 et 9 h 52 (spécifiée au document 03) |

## 2. Points d'approbation

Chaque point : options, chiffres qui les départagent, recommandation et raison. « Statu quo » veut dire : rien ne change par rapport à la règle actuelle.

### AP-01 — Architecture de la Favorabilité

| Option | Effet |
| --- | --- |
| (a) **A1** : les composantes du moteur V2 (présence × somme des points de marée, coefficient, lumière, vent), sans aucune valeur imputée | proche de B-V2 : corrélation de rang 0,903 avec sa borne basse (épreuve de la phase 8, § 3) |
| (b) B-simple : saison × fenêtre et lumière | même premier spot que B-V2 dans 41,9 % des journées seulement |
| (c) Modèle GAMM-ZINB du § 9.1.8 | non estimable : 3 sorties notées ; il en faut des dizaines à des centaines par groupe (document 04 de la phase 6, § 5) |

**Recommandée : (a) A1**, avec B-simple gardée comme baseline à battre sur le journal (phase 13). Aucune architecture n'est prouvée meilleure sans vérité terrain : A1 est retenue parce qu'elle garde ce que Félix a validé en V2, retire les imputations et se laisse éprouver.

Formule, inchangée depuis la phase 6 : `note = arrondi(P × Σ points)`, P la plus restrictive de la saison et de l'eau (de 0,3 à 1), points de la fenêtre de marée (25), du coefficient (20), de la lumière (25), du vent et de la mer (30). En V3, la lumière passe à **15 points au départ** (AP-06 bis, Félix, 3 déc. 2026) et les 10 points libérés vont à la fenêtre de marée et au coefficient, répartition à éprouver en phase 10 (`docs/moteur-bord/FACTEURS-ET-POIDS.md` § 1) : le total reste 100 (T-MOT-15) ; tant que cette répartition n'est pas fixée, le moteur V3 n'est pas codable (point présenté à Félix par l'optimisation du 4 déc. 2026). La note n'existe que si tout est connu (AP-04).

### AP-02 — Tables de points et valeurs de présence (D6-06)

- **Recommandée : garder les tables V2** (niveau de preuve 4), éprouvées sur le journal.
- Raison : la phase 7 n'a trouvé aucune source qui donne des valeurs ; la présence reste la première source de variance (étude E5) ; l'épreuve de la phase 8 ne montre aucune instabilité du Top 3 à 10 points près (100 % des journées).
- Corrections de texte, sans valeur : la phrase « l'essentiel des adultes a rejoint le large sous 7,5 °C » est mise en doute (6,5 °C enregistrés en Manche ouest) ; elle sera reformulée à l'intégration (document 07 de la phase 6, § 3).

### AP-03 — Saison du bar (proposition de la phase 7)

| Option | Effet mesuré (phase 8) |
| --- | --- |
| (1) Table V2 partout (statu quo) | — |
| (2) **Table proposée pour la Bretagne nord et l'Iroise seulement** (creux en mars, avril abaissé), inchangée en Bretagne sud et au Cotentin | même premier spot 96,2 % des journées ; changements surtout en avril (73,7 % de même premier spot) ; 42 spots touchés, de février à mai seulement |
| (3) Aller plus loin (creux plus profond, table propre au Cotentin) | non recommandé : granularité que les sources ne donnent pas |

**Recommandée : (2).** C'est le seul changement soutenu par des sources régionales (sens et mois du creux, niveau 1) ; les valeurs restent des hypothèses de niveau 4, à éprouver sur le journal. La zone est lue sur la position du spot, jamais affichée comme un secteur (PF-09). Extrapolation dite : rade de Brest, goulet, abers et baie de Douarnenez reçoivent une table inférée des marquages d'Iroise et de Bretagne nord.

### AP-04 — Données manquantes et eau inconnue (D6-01, D6-03)

- **Recommandée : D6-01 (d)** — pas de note quand un critère ou l'eau manque : un intervalle est publié, le spot va dans « à vérifier ». Seule option conforme au § 9.1.5 (« jamais remplacée par zéro ou une valeur neutre »).
- **Recommandée : D6-03 (a)** — eau inconnue : P entre le plancher 0,3 et la saison, en attendant une climatologie sourcée.
- Effet mesuré : de novembre à avril, 63,3 % des créneaux en nombre, 8,5 % en fourchette, 28,2 % en qualitatif, aucun « — » sans raison (V-02). Le qualitatif vient presque tout de l'eau inconnue de l'archive ; l'application a presque toujours la prévision du jour (limite écrite de l'épreuve).

### AP-05 — Condition qui rend le poste non pêchable (D6-04)

Le cas : le coefficient du jour sort de la plage utile documentée du poste (audit A15 ; 609 créneaux à 65 ou plus en V2 avec un coefficient hors plage).

| Option | Effet |
| --- | --- |
| (a) Plafond de la note | demande une valeur de plafond, qu'aucune source ne donne : ce serait un nombre inventé |
| (b) **Veto** : pas de note pour ce poste ce jour-là ; raison écrite « coefficient hors de la plage utile du poste » ; liste à part, comme un filtre opérationnel | aucun nombre inventé ; moins de « favorables » hors plage utile |
| (c) Somme (V2) | la note reste haute alors que le poste ne pêche pas |

**Recommandée : (b).** Ce n'est pas une règle de sécurité : le poste n'est ni « non recommandé » ni « à vérifier », il est « hors plage utile », raison écrite. La plage utile n'est jamais inventée : sans plage documentée, le critère coefficient est inconnu (AP-04).

### AP-06 — Lumière (D6-05)

- **Recommandée : (b) classes V2** (aube, crépuscule, jour, nuit), déclarées au niveau 4.
- Raison : l'option (a), fonction continue de la hauteur du soleil, exigeait une source en milieu naturel qui en donne la forme. La phase 7 n'en a trouvé aucune : la règle « lumière basse » reste sans zone de validité (revue régionale).
- Coût connu : un saut de 15 points en moyenne (9 à 18) au passage de l'aube (étude A4). Il sera dit dans « Pourquoi ? ».

### AP-07 — Incertitude publiée et ordre du Top (D6-02 ; phase 8)

| Option | Effet |
| --- | --- |
| (a) **Intervalle des seules données manquantes** | nombre publié quand tout est connu (72,4 % des créneaux de mai à octobre) |
| (b) Ajouter l'incertitude des paramètres | fourchette presque partout (intervalle médian de 12 points, 28 au 95ᵉ centile) ; filtre « Favorables » à redéfinir |
| (c) Changement de l'écran : dire « équivalents » quand les notes du Top sont proches | touche la règle d'égalité stricte validée (REC-05) ; l'ordre exact du Top 3 ne revient que dans 65,4 % des journées sous perturbation modérée des tables |

**Recommandée : (a)**, avec l'instabilité de l'ordre dite dans « Pourquoi ? » (« à 2 points près ») plutôt qu'un nouveau statut. (c) est présentée comme un changement, avec son impact ; elle n'est pas recommandée tant que le journal ne dit pas si l'ordre exact a un sens.

### AP-08 — Confiance (D6-07, D6-17)

- **Recommandée : D6-07 (a)** — la Confiance est la plus basse des six dimensions (données, couverture, accord des modèles, preuves des règles, preuves du poste, domaine de validité), et la dimension limitante est nommée.
- **Recommandée : D6-17 (a)** — âge de prévision inconnu : 0 ; un seul modèle : 40.
- Niveaux : haute ≥ 70, moyenne ≥ 40, faible < 40.
- Conséquence voulue : tant que la présence est au niveau 4, la Confiance BORD est « moyenne » au mieux.
- Ajout de la phase 7, soumis ici : au Cotentin, de mars à mai, une Confiance plus basse sur la saison (aucun marquage ; transition entre deux sous-populations). La phase 7 n'en donne pas la valeur. Tant que la présence est au niveau 4, « preuves des règles » vaut déjà 40 au plus partout : l'effet est nul aujourd'hui, et la règle ne prendra une valeur qu'avec une meilleure preuve ailleurs. Elle ne change jamais le rang (PF-08).

### AP-09 — Règle de sécurité stricte (D6-15, D6-21) : **décidé, option (a)** (Félix, 2 déc. 2026)

Le cas : une donnée de sécurité de la fiche est INCONNUE (engagement, accès selon la marée, houle maximale, réglementation locale), ou une contrainte de marée connue n'est située par aucune fenêtre de sécurité documentée.

| Option | Effet mesuré (phase 8) |
| --- | --- |
| (a) **Stricte** : INSUFFICIENT_DATA, donc « à vérifier », tant que la donnée manque | **Top documenté vide 234 jours sur 234** avec les fiches actuelles ; 0 fiche sur 98 peut être SAFE (accès selon la marée inconnu : 75 ; réglementation à vérifier : 35 ; engagement : 32 ; houle maximale : 32 ; fenêtre de sécurité : 22) |
| (b) Comportement V2 : l'absence de règle vaut « pas d'alerte » ; la lacune est écrite et la Confiance baissée | Top rempli dès maintenant ; contraire à « une donnée de sécurité inconnue n'est jamais au vert » (CLAUDE.md, SEC-02) |

Fiches documentées (hypothèse optimiste de l'épreuve) : 82 % des créneaux SAFE, 2,8 spots documentés par journée en moyenne, et 81 journées sur 234 (35 %) sans aucun spot documenté.

**Recommandée : (a)**, avec la documentation des fiches comme priorité de la phase 10 (questions Q7-03 et retours de terrain de Félix, voie décidée le 27 nov. à 6 h 14).
- Ce que Félix voit en attendant : Home dit « Aucun spot documenté aujourd'hui » et ouvre « À vérifier », classé par borne basse puis temps de route, avec la raison de chaque spot (document 01, AC-P1-06).
- C'est la seule option conforme à la règle absolue. (b) est présentée parce qu'elle change ce que Félix verra pendant des semaines ; elle exigerait de lever une règle de sécurité, ce qui n'est jamais une décision technique.

Avec (a), les points liés :
- **D6-09 (a)** : INSUFFICIENT_DATA plus sévère que CAUTION (libellé seulement ; les deux vont dans « à vérifier ») ;
- **D6-16 (a)** : les facteurs non évalués (période et direction de houle, exposition, ressac, rochers glissants, mouvements de terrain, repli, visibilité, limite de courant non documentée) sont des limites déclarées, listées à côté de l'état. Écart déclaré à la lettre de SEC-02 pour la visibilité : elle n'est pas évaluée en BORD, aucun état n'est jamais vert ;
- **D6-19 (a)** : les prudences V2 (consigne active, poste engagé, nuit sur un poste de niveau 2) donnent le libellé « Prudence », sans changer l'état ni le rang ; l'autre option retirerait du Top les 16 spots engagés.

### AP-10 — Seuils de vent, désaccord des modèles, vigilance (D6-10, D6-14, D6-20)

- **Remplacée** (noté par l'optimisation du 4 déc. 2026) par la règle des rafales décidée par Félix le 2 déc. 2026 (§ 0 bis, T-MOT-14) ; recommandation d'origine gardée pour l'historique : **D6-10 (a)** — garder les seuils de vent de Félix (13 nov. 2026) : aucune preuve trouvée pour les changer ; la non-recommandation suit Météo-France ; la prudence fait passer 1 % des spots praticables en « à vérifier » sur l'année, 13 % en février (phase 8 V2).

- **Recommandée : D6-14 (a)** — la sécurité lit le plus fort des deux modèles (AROME, ECMWF), à la pire heure du créneau.
- **Recommandée : D6-20 (a)**, applicable seulement quand le relais de vigilance existe (V3-011) : orange ou rouge (vent, vagues-submersion) → DANGER ; jaune → CAUTION. Avant le relais : rappel toujours affiché, jamais « aucune vigilance » (SEC-03).

### AP-11 — Classement (D6-08, D6-18, D6-11)

- **Recommandée : D6-08 (a)** — le spot proche prend la 3ᵉ place ; les spots déplacés restent nommés.
- **Recommandée : D6-18** — les règles nouvelles de la phase 6 (01 § 7) :
  - lacunes critiques qui mettent « à vérifier » : sécurité CAUTION ou INSUFFICIENT_DATA ; note en intervalle ; position non contrôlée ; accès inconnu ; fenêtre non déterminable ; contradiction ;
  - temps de route inconnu : exclu, raison écrite ;
  - ordre du groupe « à vérifier » : borne basse, puis temps de route ;
  - au-delà de 5 ex æquo : temps de route, puis identifiant, et un accès aux autres ;
  - fenêtre servant au rang : la meilleure fenêtre SAFE à note complète du jour.
- **Recommandée : D6-11 (a)** — le bonus du journal (±10) est retiré ; il est **remplacé** par la note ajustée par les sorties (décision du 27 nov. 2026, 5 h 46), spécifiée au document 03.

### AP-12 — Critères de qualification des fiches (TOP_TIER ; Q7-04, QUAL-5)

| Proposition | Effet |
| --- | --- |
| Q7-04 : TOP_TIER seulement avec deux phases de marée documentées au moins | Mousterlin (une seule phase documentée, la montante) passerait « à vérifier » (audit de la phase 8) ; Penmarc'h (montante et jusant) reste TOP_TIER |
| QUAL-5 : une règle générale (dépliant départemental) ne suffit plus seule à documenter la sécurité d'une fiche | Surtainville : −1 fiche à K-08 ; Granville, Pirou et Portbail gardent leur consigne propre |

**Décision de Félix (2 déc. 2026, 9 h 57 et 10 h 01)** : le critère des deux phases de marée est refusé ; le second est approuvé, avec une précision : à défaut de consigne propre au spot, une consigne départementale compte si son application au spot est vérifiée.

**Recommandées à l'origine : les deux.** Elles rendent un critère plus strict, jamais un spot praticable à tort. La qualification de la phase 5 étant validée, ce sont des changements (PF-04) : ils attendent l'accord.

### AP-13 — Seuils de mesure du journal (K-02) et paliers

- **K-02, recommandée : (b)** — la pente de fiabilité est publiée avec son intervalle dès 40 sorties, sans verdict ; la barre « entre 0,8 et 1,2 » n'est jugée qu'à partir de 400 sorties ; d'ici là, le score de Brier relatif (BSS) et l'aire ROC jugent. Raison : à 40 sorties, un prévisionniste parfaitement calibré échoue 6 fois sur 10 à la barre (jeux synthétiques, phase 8).
- **Paliers** : à l'écran V3, les six classes du § 6.7.5.1 (0–19, 20–39, 40–59, 60–74, 75–89, 90–100) et « Favorables » à 75 (validés) ; l'application en ligne garde ses paliers 75 / 65 / 55 / 45 jusqu'à la migration. La phase 8 n'a trouvé aucune preuve pour les changer : **statu quo recommandé**.

## 3. Fiches à revoir avec Félix (données, pas moteur)

Proposées par la phase 8, non faites d'office parce qu'elles touchent des données de sécurité de fiches V2 (PF-04). Elles ne rendent aucun spot praticable : toutes restent « à vérifier » (AP-09).

| Fiche | Constat (source publique) | Proposition |
| --- | --- | --- |
| Pointe du Raz | le Grand Site demande de ne pas aller à l'extrême pointe escarpée (risque de chute) ; la fiche propose un poste en falaise | poste en falaise retiré de l'approche, consigne du Grand Site ajoutée, engagement à confirmer par Félix |
| Sainte-Marguerite | la position est celle du parking de départ de la balade municipale | position du poste à confirmer (retour de terrain), position actuelle gardée comme point d'accès (RTE-04) |
| Goury | courants du raz Blanchard jusqu'à 10 à 12 nœuds ; la fiche dit « plus de 6 nœuds » | chiffre complété avec sa source |
| Paluden | commune à préciser (Plouguerneau ou Lannilis) ; la règle citée est celle de Landéda | commune et règle à revoir |

## 4. Contrat de classement (rappel, pour la phase 10)

1. Sécurité : DANGER et BLOCKED ne sont pas recommandés (liste à part, avec la raison) ; INSUFFICIENT_DATA ne vaut jamais SAFE.
2. Séparer « à vérifier » (AP-11).
3. Filtres opérationnels : accès fermé ; plus de 60 min de route ; temps de route inconnu ; **hors plage utile (AP-05)**.
4. Favorabilité décroissante (note ajustée quand elle s'applique, document 03 § 4 ; note du modèle seul sinon), sur la meilleure fenêtre SAFE.
5. Égalité stricte : 3 par défaut, 4 ou 5 en cas d'égalité au 3ᵉ rang, au-delà de 5 les 5 premiers par temps de route puis identifiant, et un accès aux autres.
6. Place réservée (V3-016, D6-08).
7. La Confiance à côté, sans effet sur 1 à 6.

## 5. Contrat de sécurité (rappel)

États et ordre : BLOCKED, DANGER, INSUFFICIENT_DATA, CAUTION, SAFE (01-CONTRAT § 6, inchangé sauf décision contraire de Félix sur AP-09 et AP-10). Libellés : « Non recommandé » (DANGER, BLOCKED), « À vérifier » (INSUFFICIENT_DATA, CAUTION), « Prudence » (SAFE avec prudence), « Aucune alerte connue » (SAFE sans prudence). Jamais de vert, jamais le mot « sûr ». La note ajustée par les sorties n'y touche jamais.

## 6. Explicabilité (rappel)

« Pourquoi ? » donne, dans cet ordre : la règle générale ; la sécurité ; la fenêtre ; la disponibilité biologique ; chaque critère ; les critères manquants ; l'intervalle et le niveau publié ; la Confiance par dimension ; **l'ajustement par tes sorties, s'il s'applique** ; le rang ; les alternatives (01-CONTRAT § 9, une ligne ajoutée).

## 7. Après l'approbation

- Les points approuvés deviennent le contrat de la phase 10 (moteur V3 dans `src/`, avec ses tests et ses essais de sabotage).
- Les points refusés gardent le comportement actuel, consigné au journal, sauf les points de sécurité (AP-09, AP-10) : sans leur approbation, le moteur V3 n'est pas implémenté (§ 0).
- Les décisions sont consignées au journal (`docs/DECISIONS_LOG.md`), avec l'heure de la réponse de Félix, puis V3-031 passe de « À DÉCIDER » à « VALIDÉE » point par point.
