# 03 — Moteur environnemental probabiliste et adaptation par le journal : soumis à part à Félix

Phase 9 V3, 1er déc. 2026. Statut : **DÉCIDÉ par Félix** (2 déc. 2026 : AE-01 à AE-06, voir le tableau ci-dessous), après avoir été soumis séparément du contrat du moteur (document 02), comme le demande le référentiel (phase 9 : « soumettre séparément les spécifications du moteur environnemental probabiliste et du moteur d'adaptation par journal, avec leurs hypothèses, domaines de validité, méthodes d'estimation, incertitudes et critères d'activation »).

Points d'approbation : **AE-01 à AE-06**. Bases : `docs/moteur-bord/04-PROBABILISTE.md` (phase 6), `docs/validation/CALIBRATION-PHASE-8.md` (phase 8), décisions de Félix du 27 nov. 2026 (5 h 46 à 6 h 14), et l'étude synthétique de cette phase (`scripts/specifications-v3/ajustement-note.mjs`, résultats dans `data/moteur-bord/ajustement-phase-9.json`, contrôlés par `tests/specifications-v3.mjs`).

| Point | Décision de Félix (2 déc. 2026) |
| --- | --- |
| AE-01 | approuvée : moteur 1 inactif tant que ses conditions ne sont pas réunies ; but : trouver le poids de chaque facteur et arbitrer entre théorie et pratique (`docs/moteur-bord/FACTEURS-ET-POIDS.md`) |
| AE-02 | approuvée (a) ; Félix : « je ne calcule pas la chance de prendre un bar mais la favorabilité que le poisson se trouve sur site » (définition, § 2) |
| AE-03 | (B) approuvée |
| AE-04 | un seul chiffre, sans libellé à l'écran (10 h 53) ; part pratique fixée par Claude sur délégation (§ 4.4), visible dans le détail de la fiche seulement |
| AE-05 | approuvée |
| AE-06 | approuvée, avec une note sur 100 en BATEAU : la Favorabilité BATEAU ajustée par les sorties, un seul chiffre sans libellé (confirmé le 2 déc., 10 h 53) |

## 1. Moteur 1 — modèle environnemental probabiliste (§ 9.1.8)

| Élément | Spécification |
| --- | --- |
| Hypothèse de modèle | nombre de bars d'une sortie : ZINB ; état actif avec probabilité ψ ; comptage NB2 de moyenne Λ = θ_x · λ_env(conditions) · E · e^{a_p} et de taille k ; π_zero = 1 − ψ (convention vérifiée, phase 6) |
| Méthode d'estimation cible | GAMM-ZINB : effets lisses des variables environnementales, effet aléatoire de poste, offset d'effort ; modèle le plus parcimonieux qui tient hors échantillon (Poisson, ZIP, NB, puis ZINB) |
| Domaine de validité | le bar (*Dicentrarchus labrax*), depuis le bord, de la Bretagne au Cotentin jusqu'à Cherbourg (PF-33) ; températures de l'eau de 7 à 21,5 °C (au-delà : hors domaine, dit dans la Confiance) ; un seul pêcheur à la fois (a_p = 0, usage individuel) |
| Données nécessaires | des dizaines à des centaines de sorties complètes par groupe homogène (mode, espèce, saison, postes semblables) : ψ estimé 8 fois sur 10 entre 40 et 120 sorties selon le taux de prise, davantage quand θ est aussi à estimer (phase 6, E3) |
| Données disponibles | 3 sorties notées (phase 8) : **rien n'est estimable** |
| Incertitudes | ψ et θ se confondent (corrélation −0,45 à −0,72) ; k est presque invisible sous 40 sorties ; les bredouilles non notées font paraître un poste 60 % meilleur (phase 8) |

### AE-01 — Statut du moteur 1 et critères d'activation

**Recommandée : moteur 1 inactif dans l'application**, gardé comme objet d'étude hors application. La Favorabilité reste l'échelle A1 (document 02, AP-01).

Il ne pourra s'activer que si **toutes** ces conditions sont réunies, dans cet ordre :
1. au moins 40 sorties complètes par groupe homogène, avec la note figée avant la sortie et la bredouille déclarée ; au moins 10 avec prise et 10 bredouilles (garde-fous de l'outil de la phase 8) ;
2. le modèle bat la baseline B-simple et A1 hors échantillon, par le temps (sorties les plus récentes mises de côté) et par poste ;
3. la calibration est mesurée (K-01 à K-03), avec la règle d'AP-13 pour K-02 ;
4. Félix approuve la version, qui est gardée et réversible (boucle du § 9.3.1, inchangée pour le modèle général : décision du 27 nov. 2026, 5 h 55).

## 2. Probabilité de capture

### AE-02 — Interne seulement, ou affichable ?

| Option | Effet |
| --- | --- |
| (a) **Ni calculée en production, ni affichée** tant que AE-01 n'est pas activé ; elle reste un objet d'étude | rien à l'écran ne ressemble à une chance de prise |
| (b) Calculée en interne seulement (pour la mesure K-01) | aucune utilité sans données ; risque de fuite à l'écran |
| (c) Affichée comme métrique distincte (« chance d'au moins un bar ») | interdit tant qu'elle n'est pas calibrée (§ 9.1.8) |

**Recommandée : (a)** (D6-12 de la phase 6), et, **dans tous les cas, confirmé ici** :
- la probabilité de capture ne remplace jamais la Favorabilité /100 et n'est jamais convertie en Favorabilité ;
- si un jour elle est affichée (option c, après AE-01 et une nouvelle approbation), ce sera une **troisième ligne distincte**, nommée « chance d'au moins un bar », avec son intervalle, sans couleur de palier et sans effet sur le rang ;
- aucun écran n'écrit « % de chances » à propos de la Favorabilité ou de la Confiance (AC-UX-05).

## 3. Moteur 2 — journal factuel (§ 9.1.9)

### 3.1 Ce qu'une sortie apporte

Repris de la phase 6 (04 § 6.1), sans assouplissement :

| Enregistrement | Apprentissage du spot (θ_x) |
| --- | --- |
| Sortie complète, effort mesuré, prises ≥ 1 | oui |
| Sortie complète, 0 déclaré explicitement | oui (bredouille vraie) |
| Résultat inconnu, sortie interrompue, effort inexploitable | non ; compté à part |
| Prise isolée ajoutée après coup | non (pas d'effort) ; seulement descriptive |
| Sortie marquée « dérangement manifeste » | non ; comptée à part |
| Autre espèce | non pour le bar |
| Note du modèle absente au départ (fourchette, qualitatif, « — ») ou nulle | non ; comptée à part (le rapport à la note n'existe pas) |
| Sortie d'un autre pêcheur (importée) | jamais pour la note ajustée (décision du 27 nov., 6 h 05) |

- **Effort** : durée du chrono, de Start à Stop, pauses exclues ; pour une sortie saisie après coup (D1 refusé, Félix, 3 déc. 2026, 17 h 53 : « tout compte »), durée déclarée par la personne, avec ses heures de début et de fin. Un effort de moins de 15 min (cas limite de la phase 6) ou qui passe minuit demande une confirmation, sans valeur corrigée d'office.
- **Bilan** : demandé au Stop ; jamais de 0 par défaut (JRN-01).
- **Correction d'une saisie** : la version corrigée remplace l'ancienne, jamais comptée deux fois.

### 3.2 Apports retenus de la proposition de Gemini (relance, 3 déc. 2026)

Examen : `docs/moteur-bord/10-EXAMEN-PROPOSITION-GEMINI.md` (§ 2, et § 7 pour les références vérifiées). Les points D1 à D4 sont **tranchés par Félix le 3 déc. 2026** (D1 refusé, D2 sans objet, D3 accepté avec un faible poids, D4 accepté ; journal des décisions). Aucun point validé ne change (deux scores, note théorique dès le départ, aucune probabilité affichée, sécurité hors modèle).

| Apport | Spécification proposée | Décision | État actuel |
| --- | --- | --- | --- |
| Sorties suivies en direct | Proposé : seule une sortie démarrée par Start avant sa première prise entre dans l'apprentissage. **Refusé par Félix** (3 déc. 2026, 17 h 53 : « Non, tout compte ») : toute sortie complète, durée et bilan déclarés, compte, même saisie après coup ; `JournalEntry.suivieEnDirect` est gardé comme information, pour mesurer la part des sorties saisies après coup (indicateur de biais, AE-05), jamais comme filtre | D1 : DÉCIDÉ (refusé) | tableau 3.1 inchangé |
| Prévisions archivées | Au Start, la sortie garde les **valeurs prévues** des variables du moteur pour son créneau (`conditions.prevues`, avec le modèle et l'heure de la prévision), jamais réécrites ; l'apprentissage lit ces valeurs, pas la météo constatée après coup. Les épreuves sur l'archive peuvent relire l'API Historical Forecast d'Open-Meteo, disponible depuis 2021 ou 2022 selon le modèle (AROME France, hors HD, depuis janvier 2024 seulement : une sortie plus ancienne lit le modèle disponible, nommé dans `conditions.prevues`) | l'enregistrement au Start s'ajoute sans rien changer ; la lecture des valeurs prévues à la place des valeurs observées est **décidée** (Félix, 3 déc. 2026, 18 h 25 : « La prévision ») ; une sortie saisie après coup lit la prévision archivée de son créneau (Historical Forecast), sinon elle compte à part | `JournalEntry.instantane` garde déjà les scores au départ |
| Fenêtre de marée propre à chaque spot | La phase favorable vient de la fiche du spot (fenêtres « prime » et « bonne »), jamais d'un terme commun à tous les spots ; l'ajustement par les sorties l'affine spot par spot | déjà spécifié | C1 de la V2, reprise par AP-02 (`02-CONTRAT-MOTEUR-BORD.md`) : conforme |
| Vent rapporté à la côte | Composante du vent perpendiculaire à la côte (vent de mer ou de terre), calculée avec l'azimut de la côte du spot (`Spot.azimutCoteDeg`, document 06), donnée de fiche sourcée, jamais devinée ; sans azimut, pas de terme (règle actuelle) | D4 : **accepté par Félix** (3 déc. 2026, 17 h 59) | aucune donnée d'azimut aujourd'hui |
| Lumière × saison | Dans les 15 points de lumière, la nuit un peu mieux notée en hiver ; faible poids (départ proposé : +3 points de décembre à février, HYPOTHÈSE), Confiance basse | D3 : **accepté par Félix** (3 déc. 2026, 17 h 58 : « Oui, avec un faible poids ») | `docs/moteur-bord/11-LUMIERE-VERIFICATION-RELANCE.md` |
| Probabilité de capture | Ni calculée en production, ni affichée, tant qu'AE-01 n'est pas activé ; objet d'étude seulement | déjà décidé : AE-02 (a), approuvée le 2 déc. 2026 ; D2 sans objet (correction de la passe 2 : « interne seulement » aurait été l'option (b), écartée) | AE-02 |

**Validation (K-01 à K-03).** Les mesures se font sur des **blocs chronologiques** (par saison : on apprend sur les saisons passées, on mesure sur la suivante), jamais sur un découpage aléatoire des sorties, qui mélangerait des jours voisins et flatterait le modèle. K-01 (score de Brier rapporté à une référence naïve) et K-02 (pente de fiabilité, avec la règle d'AP-13) se calculent dans l'étude, hors production, sur la probabilité du moteur 1 (AE-02 (a)) ; K-03 (aire ROC) sur la note. **Règles de verdict décidées le 4 déc. 2026 (PT9-12)** : dès 40 sorties, le verdict de K-01 à K-03 porte sur la borne basse de l'intervalle à 90 % (jamais sur la valeur seule) ; la barre de l'aire ROC à 0,7 ne s'applique qu'à partir de 50 prises et 50 bredouilles ; l'aire ROC se calcule sur Favorabilité × durée de la sortie (la durée compte) ; règle de la pente de K-02 inchangée (AP-13) (`docs/regles/KPI.md`, test T-KPI-01).

## 4. Note ajustée d'un spot (décisions du 27 nov. 2026, 5 h 46 à 5 h 55)

### 4.1 Ce qui est décidé (rappel)

- (Remplacé le 2 déc. 2026 par un seul chiffre, § 4.4.) La Favorabilité affichée est la note ajustée par les sorties du spot ; la note du modèle seul était affichée à côté (« Favorabilité 72 · modèle seul : 66 ») ; le classement suit la note ajustée.
- Les deux sont égales, et seul le modèle s'affiche, tant que le spot n'a pas 5 sorties dont 2 avec prise.
- Mise à jour seule après chaque sortie notée, sans approbation, réversible ; chaque version est gardée ; un spot peut être remis à zéro.
- Jamais en sécurité.
- Apprentissage spot par spot (multiplicateur θ_x), à partir des sorties de son pêcheur ; rapprochement vers le modèle général tant que les sorties sont peu nombreuses.

### 4.2 Calcul proposé

1. Pour chaque sortie complète i du pêcheur sur le spot x : `Λᵢ = λ₀ · Eᵢ · Fᵢ / 100`, où Fᵢ est la note du modèle seul **figée au départ** (JRN-06) et Eᵢ l'effort en heures.
   - **Hypothèse H9-01 (niveau 4)** : à effort égal, le nombre de bars attendu est proportionnel à la note du modèle. Elle est la plus simple qui relie une échelle /100 à un comptage ; le journal la mettra à l'épreuve (K-01 à K-03).
   - La saison et les conditions sont déjà dans Fᵢ : θ_x ne peut pas les apprendre une seconde fois (D6-13 ; phase 8 : θ vaut 1,77 au lieu de 1,01 si la saison est oubliée).
2. **λ₀**, taux de base du pêcheur, estimé sur toutes ses sorties complètes, tous spots confondus (maximum de vraisemblance ZINB à ψ et k fixés). Limite dite : θ_x mesure un spot **par rapport aux autres spots du même pêcheur** ; un pêcheur qui ne pêche qu'un spot n'a pas d'ajustement possible (θ = 1 par construction).
3. **θ_x** : posterior exact sur une grille (de 0,005 à 10, pas de 0,005), a priori Gamma(b₀, b₀), vraisemblance ZINB de chaque sortie (`thetaPosterieur`, phase 6). La moyenne a posteriori est le multiplicateur. Contrôle de troncature au bord de la grille (moins de 10⁻⁵ de la densité maximale dans toute l'étude).
4. **ψ et k** fixés par hypothèse documentée tant qu'ils ne sont pas identifiables : ψ par un a priori Beta de moyenne inférieure à 1, jamais tiré de la présence P ; k par hypothèse, avec analyse de sensibilité (k de 0,5 à l'infini).
5. **Note ajustée** = `arrondi(F_modèle × min(max(θ_x, borne basse), borne haute))`, dans [0 ; 100], calculée seulement quand la note du modèle est publiée en nombre ; sinon, aucun ajustement (une fourchette n'est pas ajustée).
6. **Poids des sorties** : tous égaux à 1 au départ (aucune demi-vie : trop peu de sorties pour l'estimer). Un **changement daté du poste** (aménagement, ensablement), saisi dans la fiche, remet son ajustement à zéro, l'historique gardé.

### 4.3 AE-03 — Réglages : ce que montre l'étude synthétique

Journaux tirés d'un modèle connu (ψ = 0,6 ; k = 2 ; 0,45 bar par heure ; effort de 1 à 4 h ; valeurs d'essai de la phase 6), 120 journaux par case, note du modèle 70. « Écart » = |note ajustée − 70|. Le seuil validé (5 sorties dont 2 avec prise) est appliqué.

**Spot sans vrai effet (θ vrai = 1) : ce qui bouge est du bruit.**

| Sorties sur le spot | (A) b₀ = 2, sans borne : écart médian ; part ≥ 10 points | (B) b₀ = 10, bornes 0,8–1,25 | (C) b₀ = 5, bornes 0,67–1,5 |
| --- | --- | --- | --- |
| 5 | 14 points ; 65 % | **5 points ; 18 %** | 8 points ; 42 % |
| 10 | 14 ; 63 % | **6 ; 24 %** | 9 ; 45 % |
| 40 | 12 ; 57 % | **8 ; 37 %** | 9 ; 49 % |
| 80 | 8 ; 43 % | **6 ; 32 %** | 7 ; 41 % |

**Spot vraiment meilleur (θ vrai = 1,5) ou moins bon (θ vrai = 0,6) : ce que chaque réglage retrouve** (multiplicateur médian).

| Sorties | θ vrai 1,5 : (A) ; (B) ; (C) | θ vrai 0,6 : (A) ; (B) ; (C) |
| --- | --- | --- |
| 5 | 1,36 ; 1,11 ; 1,19 | 0,99 ; 0,98 ; 0,98 |
| 10 | 1,33 ; 1,12 ; 1,20 | 0,79 ; 0,91 ; 0,86 |
| 40 | 1,40 ; 1,25 (borne) ; 1,33 | 0,64 ; 0,80 (borne) ; 0,69 |
| 80 | 1,51 ; 1,25 (borne) ; 1,46 | 0,62 ; 0,80 (borne) ; 0,67 |

**Lecture.**
- Sous quelques dizaines de sorties par spot, le réglage réactif (A) déplace la note de 14 points en médiane **sur un spot qui n'a rien de particulier** : il ferait monter ou descendre des spots au hasard.
- (B) suit la consigne « rapprochement vers le modèle général tant que les sorties sont peu nombreuses » : le bruit tombe à 5 à 8 points selon le nombre de sorties (8 à 20 et à 40 sorties), et un vrai écart apparaît quand même, plafonné (la note bouge de −20 % à +25 % au plus).
- **Biais d'activation, à connaître** : exiger 2 sorties avec prise sélectionne, sur un spot moins bon, les journaux chanceux. À 5 sorties, un spot à θ = 0,6 n'est activé que 43 fois sur 100, et alors avec un multiplicateur proche de 1. Un spot moins bon met donc plus longtemps à descendre qu'un meilleur à monter.
- Limites de l'étude : λ₀ est connu et la note du modèle fixée à 70 ; l'étude n'éprouve donc ni H9-01 ni l'estimation de λ₀ sur les mêmes sorties. Sa grille (jusqu'à 10, pas de 0,005) est plus grossière que celle de la phase 6 (jusqu'à 12, pas de 0,001) ; l'écart de moyenne est contrôlé (moins de 0,01, test).
- Ce sont des chiffres sur du bruit connu : ils ne disent pas que la note ajustée prédit mieux. Le journal le dira (K-01 à K-03, phase 13).

**Décidée par Félix (2 déc. 2026) : (B), b₀ = 10 et bornes 0,8 à 1,25**, avec revue des réglages à 40 sorties complètes au total (première mesure de K-01 à K-03), présentée à Félix comme un changement.

### 4.4 AE-04 — Un seul chiffre, sans libellé (Félix, 2 déc. 2026, 9 h 50, 9 h 52 et 10 h 53)

Félix veut **un seul chiffre** sur la carte, dont la part « pratique » est arbitrée par la loi des grands nombres, et il a laissé Claude fixer le partage « en fonction de ce que tu penses être juste ». Cela remplace l'affichage côte à côte décidé le 27 nov. à 5 h 52.

- **Le chiffre affiché** est la note ajustée de 4.2 : il est déjà un mélange. Avec l'a priori Gamma(b₀, b₀), la moyenne a posteriori de θ vaut, dans le cas sans excès de zéros, `w × (Σy / ΣΛ) + (1 − w) × 1`, avec **`w = ΣΛ / (b₀ + ΣΛ)`** : w est la **part pratique**, c'est-à-dire le poids des sorties du spot face au modèle. Elle croît avec le nombre de sorties et l'effort, de façon continue au-delà du seuil d'activation.
- **Compté sur le spot** (choix de Claude) : chaque spot a sa part pratique, calculée sur ses propres sorties. Un total tous spots confondus ferait reposer un spot sur 2 ou 3 sorties.
- **Aucun libellé à l'écran** (Félix, 2 déc. 2026, 10 h 53 : « je ne veux pas de libellé, que ce soit au bord ou en bateau ») : la carte, la pastille et la liste montrent le chiffre seul. Le classement interne ci-dessous ne sert que dans le détail de la fiche et de « Pourquoi ? », pour justifier la note (AP-08).
- **Classement interne de la part pratique** (détail de la fiche seulement) :
  - **« théorique »** sous le seuil d'activation validé (5 sorties complètes dont 2 avec prise) : w n'est pas appliqué ;
  - **« mixte · N % tes sorties »** ensuite, N = arrondi(100 × w) ;
  - **« pratique »** à partir de w ≥ 0,9, sauf si le multiplicateur touche une borne (0,8 ou 1,25) : le libellé reste alors « mixte » et la fiche dit « limité par la borne de prudence ».
- **Ce que vaut le pourcentage** : w est exact pour un modèle de Poisson ; avec le modèle ZINB utilisé (beaucoup de bredouilles), c'est une approximation, dite comme telle dans la fiche.
- **Au passage du seuil d'activation**, le libellé passe de « théorique » à « mixte » avec la part déjà acquise (environ 35 % après 5 sorties, d'après les valeurs d'essai) : c'est la seule marche, voulue, puisque rien n'est appliqué sous le seuil validé.
- **Ordre de grandeur** (valeurs d'essai de 4.3, b₀ = 10, environ 1,1 bar attendu par sortie) : part pratique de 50 % vers 9 sorties sur le spot, de 90 % vers 80. Ce sont des estimations : les vraies valeurs dépendront de tes sorties.
- **Bornes** 0,8 à 1,25 (AE-03) : gardées jusqu'à la revue des réglages à 40 sorties complètes au total ; à cette revue, Claude proposera de les élargir quand la part pratique dépasse 90 %, pour qu'un chiffre « pratique » le soit vraiment.
- **Où on le voit** : la carte, la pastille, la liste et la bande de 24 h montrent ce seul chiffre. La fiche et « Pourquoi ? » donnent le détail : chiffre théorique, part pratique, nombre de sorties, intervalle, version.
- **Confiance** : sa valeur ne change pas ; son détail dit « le chiffre repose à N % sur tes sorties ».
- **Rang et filtre « Favorables »** : le chiffre affiché.
- **Comparaison** : un seul chiffre par spot, sans libellé.

### 4.5 Ce que l'ajustement ne touche jamais

État de sécurité et ses raisons ; groupe « à vérifier » ; filtres opérationnels ; Confiance (valeur) ; niveau de publication ; place réservée (elle reste réservée à un spot documenté à 15 min ou moins, sans bonus) ; toute fiche commune (PF-17). Un test d'invariance le vérifiera à la phase 10 (document 07, T-AJ-03).

### 4.6 Versions et retour arrière

- Chaque mise à jour crée une version : `{ spotId, pecheur, version, at, sorties, theta, q05, q95, b0, bornes, versionModele }`, gardée sur l'appareil, exportée avec le journal.
- « Remettre à zéro ce spot » : la note ajustée redevient la note du modèle seul ; les versions restent consultables ; une nouvelle sortie relance l'apprentissage depuis zéro (historique conservé, non compté).
- Un changement du moteur (nouvelle version de la note du modèle) ne réécrit pas les notes figées des sorties passées : θ_x se recalcule sur les notes figées.

## 5. AE-05 — Les notes de SPUMY face à tes sorties (indicateurs agrégés)

Écran E11 (JRN-06), sur l'appareil seulement :
- nombre de sorties complètes, avec prise, bredouilles déclarées ; résultats inconnus **à part** ;
- prises par heure par classe de note du modèle (0–39, 40–59, 60–74, 75–100), avec le nombre de sorties de chaque classe ;
- sous 40 sorties complètes (dont 10 avec prise et 10 bredouilles) : aucune conclusion, seulement le nombre de sorties qui manquent ;
- à partir de 40 : BSS, aire ROC (sur Favorabilité × durée) et pente de fiabilité avec leurs intervalles à 90 % ; verdict sur la borne basse ; aire ROC jugée à 0,7 seulement à partir de 50 prises et 50 bredouilles ; aucun verdict sur la pente avant 400 sorties (AP-13, PT9-12) ;
- la part des sorties sans bilan est affichée : elle mesure le biais de sélection.

Rien de ces chiffres n'entre dans le dépôt, sauf des agrégats que Félix choisit de transmettre (PF-17).

## 6. Rubrique « D'après tes sorties » de la fiche (décision du 27 nov., 6 h 14)

- Contenu : pour les sorties avec prise sur ce spot, la répartition des conditions enregistrées : phase de marée (montante, haute, descendante, basse), coefficient (par tranche de 20), lumière (aube, jour, crépuscule, nuit), vent (force et secteur par rapport à la côte du spot) ; et les mêmes pour les bredouilles déclarées, à côté.
- Rien avant 5 sorties complètes dont 2 avec prise sur ce spot ; ensuite, des comptes, jamais un pourcentage sur moins de 10 sorties.
- Descriptif seulement : aucune règle, aucun effet sur la note, la sécurité ou la fiche commune.
- Sur l'appareil seulement, avec les sorties du pêcheur de l'appareil.

## 7. Plusieurs pêcheurs (décision du 27 nov., 6 h 05)

1. Chaque sortie porte le nom de son pêcheur (saisi une fois dans Profil).
2. La note ajustée d'un spot n'apprend que des sorties du pêcheur de l'appareil.
3. Les sorties importées restent à part, affichées « d'après les sorties de … », sans toucher la note ajustée.
4. Plus tard, en option seulement : les compter spot par spot avec un poids plus faible, si le pêcheur le choisit. **Non spécifié ici** : demandera sa propre décision (poids, consentement de l'autre pêcheur).
5. Une sauvegarde GitHub par personne ; avertissement si deux pêcheurs visent le même dépôt.
6. L'export partagé propose de retirer les coordonnées des spots personnels (PF-16).

## 8. AE-06 — BATEAU : modèle « d'après tes sorties »

Le modèle V2 (régression de Poisson pénalisée, `src/bateau/offshore.js`) est gelé. Il donne des notes de 0,1 à 9,9 sur du bruit à 8 sorties (phase 8).

**Recommandée** : en V3, ne montrer un effet « d'après tes sorties » que lorsque son intervalle exclut zéro ; aucune note sur 10 (V3-015) ; « pas encore d'effet établi » sinon. Le modèle BATEAU n'entre ni dans la Favorabilité par espèce, ni dans la sécurité.

**Décision de Félix (2 déc. 2026)** : d'accord, « mais je veux aussi une note sur 100 ». **Lecture confirmée par Félix le 2 déc. à 10 h 53, sans libellé** pour rester dans la règle des deux scores (V3-006) : cette note est la **Favorabilité BATEAU** de chaque espèce sur une zone (sur 100, déjà prévue par `docs/SPEC-MOTEUR-BATEAU.md` § 4), ajustée par tes sorties exactement comme en BORD (un seul chiffre, sans libellé, § 4.4). Ce n'est pas un troisième score. Les effets « d'après tes sorties » (« le vent te réussit moins ») restent des phrases, montrées seulement quand ils sont établis. Rien n'est mis en ligne en BATEAU avant la validation de ses seuils (BAT-04).

## 9. Tests à écrire avant l'implémentation (phase 10 et 13)

Repris de la phase 6 (04 § 8) : prise isolée ; zéro explicite ; résultat inconnu ; pauses ; efforts très courts et très longs ; dérangement ; changement d'habitat daté ; correction d'une saisie ; inversion ψ et π_zero ; k très faible ; poids nuls ; sortie sans conditions reconstructibles. Ajoutés en phase 9 : seuil d'activation (4 sorties, ou 5 dont 1 avec prise : aucun ajustement) ; bornes ; remise à zéro ; sortie importée sans effet ; invariance de la sécurité, du groupe « à vérifier » et de la Confiance ; note figée jamais recalculée ; λ₀ avec un seul spot (pas d'ajustement). Liste et identifiants : document 07.
