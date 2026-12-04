# Concevoir et dessiner l'architecture d'une application : guide, avec SPUMY pour exemple

Demande de Félix (cadrage de la relance de la phase 9, point 7 de la clôture). Rédigé le 3 déc. 2026 (relance, passe 2). Statut : **PROPOSÉ**, relu en passe 3. Public : quelqu'un qui n'a jamais fait d'architecture. Chaque méthode est suivie de son application à SPUMY ; chaque schéma est en Mermaid, lisible sur GitHub.

Copie publiée en document Claude le 4 déc. 2026 (passe 4) : https://claude.ai/artifact/Y16dD5Jr18gtpkWgg3pfyw. Ce fichier fait foi.

Ce guide n'ajoute aucune décision : il explique celles qui existent (`docs/ARCHITECTURE-V3.md`, `docs/DECISIONS_LOG.md`).

## 0. L'architecture en une phrase

L'architecture, c'est l'ensemble des décisions **coûteuses à changer plus tard** : où vivent les données, qui calcule quoi, par où passent les échanges, ce qui peut tomber en panne et ce qui se passe alors. Tout le reste (une couleur, un libellé) se change en une heure.

Pour SPUMY, les décisions de ce genre sont par exemple : une application statique à deux modes, sans serveur à soi (V3-008), pour un usage privé, gratuit et non commercial (V3-005), un seul catalogue de spots pour BORD et BATEAU, la sécurité calculée avant et en dehors de la note, et les données personnelles qui restent sur l'appareil (V3-013).

## 1. Concevoir dans un projet agile

### 1.1 Le cadre : Scrum ou Kanban

- **Scrum** organise le travail en sprints, de durée fixe (un mois au plus), avec trois rôles (Product Owner, Scrum Master, développeurs), un **backlog produit** ordonné et une **définition du terminé** commune (Schwaber et Sutherland, *The Scrum Guide*, 2020).
- **Kanban** rend le flux visible (un tableau), limite le travail en cours et mesure le temps de passage, sans sprint imposé (*The Kanban Guide*, 2020).
- L'architecture n'est pas faite une fois au début : on décide **au dernier moment raisonnable**, juste assez pour ne pas bloquer, et on consigne chaque décision.

SPUMY fonctionne plutôt en Kanban à jalons : chaque phase est une colonne, avec un **arrêt obligatoire** et un jeton de Félix pour passer à la suivante (« APPROVED — PROCEED TO PHASE n »). Félix joue le rôle de Product Owner ; le backlog est le registre des exigences (`docs/REQUIREMENTS.md`, 98 exigences).

```mermaid
flowchart LR
  A["Backlog<br/>exigences REQUIREMENTS.md"] --> B["En cours<br/>une phase à la fois"]
  B --> C["Contrôle<br/>tests, pare-feux, relecture"]
  C --> D{"Jeton de Félix ?"}
  D -- oui --> E["Terminé<br/>VALIDATED"]
  D -- non --> F["En attente<br/>questions à Félix"]
  F --> B
```

### 1.2 La définition du terminé

Une liste courte, vérifiable, la même pour tout le monde. Dans SPUMY, elle est **automatisée** : `npm run -s verifier` lance toutes les suites ; les crochets Git refusent un commit sans ses lignes d'attribution et un envoi vers une branche interdite ; les pare-feux (`docs/regles/PARE-FEUX.md`, 50 règles) font échouer `npm test` et la CI dès qu'une règle est violée ; la CI de chaque proposition rejoue tout sur GitHub. Un livrable est terminé quand ces contrôles passent **et** que Félix l'a validé.

### 1.3 Consigner les décisions d'architecture (ADR)

Un ADR (*Architecture Decision Record*) tient en une page : contexte, décision, statut, conséquences (Nygard, 2011). On ne le réécrit jamais : une nouvelle décision en remplace une ancienne, et les deux restent lisibles.

Exemple réel, résumé :

| Champ | V3-008, avec V3-005 et V3-013 (SPUMY) |
|---|---|
| Contexte | Un pêcheur seul, aucun budget d'hébergement, des données personnelles (sorties, spots) |
| Décision | Une seule application statique à deux modes, catalogue unique, stack conservée ; données sur l'appareil, sans compte ; services externes gratuits par adaptateurs |
| Statut | Validée |
| Conséquences | Coût nul, rien à administrer ; mais aucune clé secrète possible dans l'application (d'où le petit relais pour la vigilance, V3-011), et aucun apprentissage partagé entre pêcheurs |

## 2. L'apport de Lean Six Sigma

Lean chasse le gaspillage ; Six Sigma réduit la variabilité. Pour une application, cela donne une discipline : **mesurer avant d'affirmer** (ASQ, « Six Sigma » et « DMAIC »).

### 2.1 DMAIC appliqué à SPUMY

| Étape | Question | Dans SPUMY |
|---|---|---|
| Define | Quel problème, pour qui ? | Trouver le bon spot de bar, en sécurité, pour un pêcheur du bord ou en bateau (`docs/VISION-V3.md`) |
| Measure | Comment le mesure-t-on ? | Indicateurs K-01 à K-03 (score de Brier, fiabilité, aire ROC) sur le journal des sorties (`docs/regles/KPI.md`) |
| Analyze | D'où viennent les écarts ? | Revue des facteurs et de leurs preuves (`docs/moteur-bord/FACTEURS-ET-POIDS.md`), étude des journées archivées |
| Improve | Que change-t-on ? | Note ajustée par les sorties du spot (AE-03), lumière revue (AP-06 bis) |
| Control | Comment garder le gain ? | Tests, pare-feux, versions du modèle et retour arrière (document 03 § 4.6) |

### 2.2 Voix du client et critères critiques pour la qualité (CTQ)

On part d'une phrase du client, on la traduit en exigence mesurable.

| Voix du client (Félix) | CTQ mesurable |
|---|---|
| « Je ne calcule pas la chance de prendre un bar mais la favorabilité que le poisson se trouve sur site » (AE-02) | aucune probabilité affichée ; deux scores seulement (V3-006) |
| Seuils de vent du 2 déc. 2026 | « à vérifier » dès la rafale force 5 au bord ; test automatique des bornes Beaufort |
| « Top tier » | WCAG 2.2 AA mesuré, cibles de 48 px, e2e vert à plusieurs dates |

### 2.3 SIPOC : le processus d'une recommandation

| Fournisseurs | Entrées | Processus | Sorties | Clients |
|---|---|---|---|---|
| Open-Meteo, IGN, Météo-France (relais), catalogue de ports | prévisions, marée calculée, position, temps de route, fiches de spots | position → spots atteignables → sécurité → Favorabilité → Confiance → rang | liste classée, fiche, raisons « à vérifier » | le pêcheur ; plus tard, le journal qui juge les notes |

### 2.4 Capabilité

Un processus est « capable » quand sa variabilité tient dans les limites voulues (indices Cp et Cpk). Pour SPUMY, l'équivalent pratique est la **calibration** : une note de 70 doit se traduire, en moyenne, par plus de prises qu'une note de 40. Tant qu'il y a moins de 40 sorties complètes, on ne conclut rien (document 03 § 5).

## 3. Dessiner l'architecture comme un architecte

Un bon schéma répond à **une** question, pour **un** public. On zoome du plus large au plus fin.

### 3.1 Le modèle C4

Quatre niveaux : contexte, conteneurs, composants, code (Simon Brown, c4model.com).

**Niveau 1 — contexte** : qui utilise le système, avec quoi il échange.

```mermaid
flowchart TB
  P(["Pêcheur<br/>bord ou bateau"])
  S["SPUMY<br/>application web installable"]
  OM["Open-Meteo<br/>météo et mer"]
  IGN["IGN Géoplateforme<br/>temps de route, fonds de carte"]
  MF["Relais vigilance<br/>Météo-France"]
  GH["GitHub<br/>sauvegarde choisie par l'utilisateur"]
  P -->|consulte, note ses sorties| S
  S -->|prévisions| OM
  S -->|isochrones, itinéraires| IGN
  S -->|vigilance| MF
  S -->|sauvegarde choisie| GH
```

**Niveau 2 — conteneurs** : les blocs qui tournent séparément.

```mermaid
flowchart LR
  subgraph App["Navigateur du pêcheur"]
    UI["Interface<br/>React"]
    ENG["Moteurs BORD et BATEAU<br/>JavaScript pur, sans réseau"]
    ADP["Adaptateurs de services<br/>cache, délais, repli"]
    ST[("Stockage local<br/>localStorage, IndexedDB")]
    SW["Service worker<br/>hors ligne"]
  end
  UI --> ENG
  UI --> ADP
  ENG --> ST
  ADP --> ST
  SW --> UI
  ADP -->|HTTPS| EXT["Services externes"]
```

Les niveaux 3 et 4 sont dans `docs/ARCHITECTURE-V3.md` (§ 2 et § 11.1) et dans le code.

### 3.2 arc42 : le plan du document d'architecture

arc42 (Starke et Hruschka, arc42.org) donne douze rubriques : objectifs, contraintes, contexte, stratégie, vues (blocs, exécution, déploiement), concepts transverses, décisions, qualité, risques, glossaire. Correspondance dans SPUMY :

| Rubrique arc42 | Où dans SPUMY |
|---|---|
| 1. Objectifs, 10. Qualité | `docs/VISION-V3.md`, `docs/REQUIREMENTS.md` |
| 2. Contraintes | `CLAUDE.md`, V3-005 (usage privé, gratuit), V3-008 (hébergement statique) |
| 3. Contexte, 5. Blocs | `docs/ARCHITECTURE-V3.md` § 1 et 2 ; ce guide § 3.1 |
| 6. Exécution | § 11.3 (flux d'une recommandation) ; ce guide § 3.3 |
| 8. Concepts transverses | contrats de données (`docs/specifications-v3/06-DONNEES-SERVICES-STOCKAGE.md`), modèle d'erreurs (§ 11.4) |
| 9. Décisions | `docs/DECISIONS_LOG.md` |
| 11. Risques | `docs/security/THREAT_MODEL.md` |

### 3.3 Diagramme de séquence : qui parle à qui, dans quel ordre

```mermaid
sequenceDiagram
  actor P as Pêcheur
  participant UI as Interface
  participant POS as Position
  participant ADP as Adaptateurs
  participant ENG as Moteur BORD
  P->>UI: ouvre Décision
  UI->>POS: position de référence
  POS-->>UI: appareil ou saisie manuelle
  UI->>ADP: temps de route (IGN), prévisions (Open-Meteo)
  ADP-->>UI: valeurs qualifiées (source, heure, âge) ou inconnues
  UI->>ENG: spots atteignables et conditions
  ENG->>ENG: sécurité d'abord, puis Favorabilité, puis Confiance
  ENG-->>UI: liste classée et raisons
  UI-->>P: meilleurs spots, puis les « à vérifier » à part
```

Règle lisible sur ce schéma : une valeur inconnue reste inconnue jusqu'au bout ; elle ne devient jamais « au vert » (REC-08).

### 3.4 Flux de données : d'où vient chaque donnée, où elle va

```mermaid
flowchart LR
  OM["Open-Meteo"] -->|vent, rafales, houle, eau| Q["Valeurs qualifiées"]
  PORTS["Catalogue de ports"] -->|marée calculée| Q
  FICHES["Fiches de spots"] -->|fenêtres de marée, sécurité du poste| Q
  Q --> M["Moteur"]
  M --> N["Note et Confiance"]
  J["Journal des sorties<br/>sur l'appareil"] -->|sorties suivies en direct| A["Ajustement du spot"]
  A --> N
  N --> E["Écrans"]
  J -.->|sauvegarde choisie| GH["Dépôt GitHub de l'utilisateur"]
```

Le trait pointillé marque la seule sortie de données personnelles, et elle est choisie par l'utilisateur.

### 3.5 Couloirs BPMN : qui fait quoi dans un processus

BPMN 2.0 (Object Management Group) range les étapes dans des **couloirs**, un par acteur. Mermaid n'a pas de BPMN natif ; on l'approche avec des sous-graphes.

```mermaid
flowchart LR
  subgraph Pecheur["Couloir : pêcheur"]
    a1["Choisit un spot"] --> a2["Start"] --> a3["Note ses prises"] --> a4["Stop et bilan"]
  end
  subgraph App["Couloir : application"]
    b1["Garde la prévision du créneau"] --> b2["Chronomètre l'effort"] --> b3["Range la sortie : apprentissage ou à part"]
  end
  subgraph Modele["Couloir : modèle"]
    c1["Ajuste la note du spot<br/>dès qu'assez de sorties"]
  end
  a2 --> b1
  a3 --> b2
  a4 --> b3
  b3 --> c1
```

## 4. Dessiner comme un RevOps

RevOps (*Revenue Operations*) aligne marketing, ventes et service client autour des mêmes données et processus. Ses schémas posent trois questions : quels systèmes, quel parcours de bout en bout, et **quel système fait foi pour chaque donnée**.

### 4.1 Paysage des systèmes

```mermaid
flowchart TB
  subgraph Acquisition
    W["Site public<br/>GitHub Pages"]
  end
  subgraph Produit
    APP["Application SPUMY"]
  end
  subgraph Donnees["Données"]
    LOC[("Appareil")]
    GH[("GitHub de l'utilisateur")]
  end
  subgraph Fournisseurs
    OM["Open-Meteo"]
    IGN["IGN"]
  end
  W --> APP
  APP --> LOC
  APP -. choix .-> GH
  APP --> OM
  APP --> IGN
```

### 4.2 Du prospect à l'encaissement (*lead-to-cash*)

Le parcours classique : prospect, prospect qualifié, essai, client, renouvellement. SPUMY est aujourd'hui gratuit et sans compte : le parcours s'arrête à l'usage. Il sert pourtant à repérer une contrainte : si un jour l'application devient payante (abonnement ou publicité), la licence gratuite d'Open-Meteo ne couvre plus l'usage, qui devient commercial (vérifié le 3 déc. 2026, `docs/moteur-bord/10-EXAMEN-PROPOSITION-GEMINI.md` § 7).

```mermaid
flowchart LR
  L["Découvre SPUMY"] --> Q["Installe l'application"]
  Q --> U["Première recommandation utile"]
  U --> R["Revient avant chaque sortie"]
  R --> J["Tient son journal"]
  J --> F["Notes ajustées à ses spots<br/>(valeur qui fidélise)"]
  F -.->|si payant un jour| C["Abonnement<br/>licence Open-Meteo commerciale"]
```

### 4.3 Système de référence par donnée

| Donnée | Système qui fait foi | Copies |
|---|---|---|
| Fiches de spots | dépôt SPUMY (`data/`) | cache de l'application |
| Sorties, spots personnels | appareil de l'utilisateur | sauvegarde GitHub choisie |
| Prévisions | Open-Meteo, au moment du Start | `conditions.prevues` de la sortie, jamais réécrit |
| Temps de route | IGN | cache avec date d'expiration |
| Seuils de sécurité | décisions de Félix (`docs/DECISIONS_LOG.md`) | code des moteurs, tests |

Une donnée a un seul maître. Quand deux copies divergent, c'est le maître qui gagne.

## 5. En pratique : la marche à suivre

1. Écrire la vision et les contraintes en une page.
2. Lister les exigences, chacune mesurable.
3. Dessiner le contexte (C4, niveau 1), puis les conteneurs.
4. Pour chaque décision coûteuse à changer : un ADR.
5. Dessiner le flux principal (séquence) et le flux des données.
6. Désigner le système de référence de chaque donnée.
7. Définir les tests qui prouvent chaque exigence avant de coder.
8. Mesurer après la mise en service (DMAIC), corriger, garder le gain par les tests.

## Sources

- Schwaber K., Sutherland J., *The Scrum Guide*, novembre 2020 : https://scrumguides.org/scrum-guide.html
- Vacanti D., Coleman J., *The Kanban Guide*, 2020 : https://kanbanguides.org/english/
- Nygard M., « Documenting Architecture Decisions », 2011 : https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions
- ASQ, « What is Six Sigma? » et « DMAIC » : https://asq.org/quality-resources/six-sigma ; https://asq.org/quality-resources/dmaic
- ASQ, « SIPOC » : https://asq.org/quality-resources/sipoc
- Brown S., *The C4 model for visualising software architecture* : https://c4model.com
- Starke G., Hruschka P., arc42 : https://arc42.org/overview
- Object Management Group, *BPMN 2.0* : https://www.omg.org/spec/BPMN/2.0/
- Mermaid, documentation : https://mermaid.js.org
- RevOps : Gartner, « Revenue Operations » (glossaire) ; les définitions varient selon les auteurs, celle de ce guide est volontairement simple.

Vérification des sources et des schémas : relecture de la passe 3.
