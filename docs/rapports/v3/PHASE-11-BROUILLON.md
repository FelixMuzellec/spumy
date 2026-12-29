# Brouillon du rapport de phase 11 — SPUMY V3 : stabilisation et validation BORD

Rapport de clôture en 14 parties (§ 16 du référentiel, PF-48), écrit le 29 déc. 2026 (session de clôture, 18 h 51) d'après les registres exécutés. Il vaut **rapport de validation BORD** (livrable P11-L1). Les deux autres livrables du référentiel sont à part : [rapport de non-régression BATEAU](PHASE-11-NON-REGRESSION-BATEAU.md) (P11-L2) et [liste des écarts BATEAU restant à traiter](PHASE-11-ECARTS-BATEAU.md) (P11-L3).

Branche `claude/v3-phase-11-stabilisation-bord`. Jeton : « Approved - proceed to phase 11. » (Félix, 26 déc. 2026, 1 h 25). Périmètre écrit : [`docs/phases/PHASE-11-PERIMETRE.md`](../../phases/PHASE-11-PERIMETRE.md). Contrôle séparé : [`PHASE-11-CONTROLE.md`](PHASE-11-CONTROLE.md). Rien n'est fusionné dans `main`.

**{{CHIFFRES11}}**

Phase 10 (registre refait sur le même arbre, car la phase 11 touche les mêmes sources) : **{{CHIFFRES10}}**

**Brouillon** (29 déc. 2026, session de clôture) : à compléter quand les registres seront verts ; il deviendra `PHASE-11.md`. Les marques {{…}} attendent les chiffres du registre.

## 1. Objectif et périmètre

Le périmètre est celui du référentiel, « PHASE 11 — Stabilisation et validation BORD » : tests E2E ; validation des fiches et des données ; tests halieutiques ; tests de sécurité ; sensibilité et Monte Carlo ; non-régression V2 ; invariance du classement (§ 9.3) ; fixture « Favorabilité 53/100 — À vérifier », « Confiance 69/100 — Moyenne » ; mêmes statuts et compteurs dans la liste, la carte, le filtre et la fiche ; trajet et ajout manuel ; performance et hors ligne ; red-team et corrections.

S'y ajoutent, écrits au périmètre :
- la demande de Félix reportée en phase 11 : **position automatique à l'ouverture** (26 déc. 2026, 12 h 00 ; P11-POS) et sa vitesse (P11-PERF-POS) ;
- les quatre risques mineurs du § 10 de la phase 10 (P11-R1 à P11-R4) ;
- les pare-feux et indicateurs dus : PF-45 (moteur éprouvé : couverture K-04, mutation K-06), PF-48, PF-52 ; K-08 à K-12.

**Verrou du référentiel** : la validation BORD ne masque aucune régression BATEAU. Rien du mode BATEAU n'est construit en phase 11 (reporté en phase 12 par Félix, 11 déc. 2026, 20 h 34).

Hors périmètre (décisions datées de Félix) : mode BATEAU V3 (phase 12), synchronisation (phase 13), essai d'utilisation et réglages de l'hébergeur (fin de projet), Safari et Firefox (phase 12).

## 2. Synthèse exécutive

- **Ce qui est fait.** Tout le périmètre écrit est construit et prouvé par un test qui échoue sans lui. La position est prise à l'ouverture quand le téléphone l'a permise pour toujours ; Home reste rapide avec elle (CI : 2,43 s et 490 Ko, objectifs 2,5 s et 500 Ko).
- **Contrôle séparé.** Une session qui n'avait rien produit a trouvé 0 bloquant, 8 majeurs et 8 mineurs (29 déc. 2026, 4 h 51). Tous sont corrigés, chacun avec son test, ou tranchés par Félix (CT-114). Chaque lot de corrections a été relu par un agent qui ne l'avait pas écrit (quatre relectures, dont une dans cette session).
- **Sécurité.** Aucune règle n'est assouplie ; aucune donnée inconnue n'est au vert. Les 40 règles du moteur sont toutes repérées par la mutation (100 %).
- **Mode BATEAU.** Intact : fichiers identiques à la version en ligne, parcours V2 vert (`e2e`), mise à jour sans perte (`upgrade`).
- **Deux décisions de Félix construites pendant la phase** : redemander la position à chaque ouverture quand elle a été donnée « une seule fois » (29 déc. 2026, 11 h 03) ; garder la liste, grisée, avec « Mise à jour… », pendant un nouveau calcul où seule l'heure a avancé (29 déc. 2026, 15 h 10).
- **Ce que Félix a à faire.** Regarder les captures, puis valider la phase ou dire ce qu'il faut reprendre (§ 12). La publication est une décision à part.

## 3. Travail réalisé

Sept sessions du 28 au 29 déc. 2026 (quatre prévues, trois ajoutées à la demande de Félix). Détail daté : [`docs/continuite/HISTORIQUE-V3.md`](../../continuite/HISTORIQUE-V3.md), sections « Phase 11 ».

| Point | Ce qui est fait | Preuve |
| --- | --- | --- |
| P11-POS | Position automatique à l'ouverture : version publiée (#38) gardée (Félix, 29 déc. 2026, 2 h 00) ; « accordée une fois » : redemandée à chaque ouverture (CT-114, Félix, 11 h 03) ; lieu choisi à la main pendant la demande gardé en mode Manuelle | `position-v3` |
| P11-PERF-POS | Photo du haut stable, photos des cartes à l'approche, liste allégée de Home (62 Ko au lieu de 230), journée préparée par tranches hors de l'affichage ; photo de la coquille gardée (CT-109) | `perf-v3` |
| P11-SEC, P11-R4 | Signe « ! », vigilance inconnue, désaccord des modèles, rafales, âge de la prévision ; danger du matin jamais assoupli | `moteur-bord-v3`, `journee-v3` |
| P11-RT | Mutation du moteur : 40 règles, 100 % repérées ; trois trous de tests comblés ; couverture des branches K-04 ≥ 90 % | `scripts/mutation-moteur.mjs`, `couverture` |
| P11-MC | Monte Carlo du moteur V3 (vent, houle, marée, heure) : jamais une sécurité inconnue au vert | `monte-carlo-v3` |
| P11-FIX | Fixture 53/100 « À vérifier » et 69/100 « Moyenne », sans rang déduit | `fixture-v3` |
| P11-R1, P11-R2 | Pastille ou nom amenés contre la barre d'onglets : la page les montre | `bord-v3` |
| P11-R3 | Export partagé sans coordonnées : formes forgées retirées (CT-113, CT-115, CT-117) | `journal-v3` |
| P11-E2E, P11-MEME, P11-RTE, P11-PERF, P11-V2, P11-INV, P11-FIC, P11-HAL | Suites rejouées par le registre | § 7 |
| P11-L2, P11-L3 | Rapport de non-régression BATEAU ; liste des écarts BATEAU (19 points, phase 12) | fichiers cités en tête |

Cette session (clôture) :
- **« Mise à jour… » sur la Carte et la Météo.** En CI, la mention placée dans la source au pied de la carte passait sur deux lignes et couvrait le bouton de la légende. Elle est maintenant sous l'en-tête de la carte, hors de son flux. La source reste entière (PF-02). Essai élargi à 320 px, texte doublé, Carte et Météo, deux thèmes : 4 sur 8 sans la correction, 8 sur 8 avec.
- **Relecture séparée de cette correction** (sous-agent) : 0 bloquant, 2 défauts moyens corrigés, chacun avec son essai. Le toucher passe aux pastilles des spots sous la mention ; en plein soleil, la mention fait au moins 16 px, sur Home comme sur la Carte (AC-UX-11). Résultat : 2 sur 10 sans la correction, 10 sur 10 avec.
- Registres des phases 10 et 11 exécutés une fois, machine au repos (§ 7).

### Défauts du contrôle, repassés un par un

| Défaut | Gravité | Correction | Preuve rejouée dans cette session |
| --- | --- | --- | --- |
| CT-107 bis | mineur | CT-107 indépendant de la date (`16614b2`) | `bord-v3` au registre ; CI `parcours (aujourdhui)` |
| CT-109 | majeur | photo de Home demandée une seule fois (`d423cc8`, `fa8b833`) | `perf-v3` au registre ; CI `parcours (fixe, ecrans-v3)` |
| CT-110 | majeur | `perf-v3` et captures à l'heure fixée | `perf-v3` au registre ; captures de cette session |
| CT-111, CT-112 | majeurs | ancienne journée gardée seulement si tout est identique ; erreur du moteur rendue à la barrière | `journee-v3` au registre |
| CT-113, CT-115, CT-117 | majeur, mineurs | export : formes en texte libre, noms, formes imbriquées et codes retirés | `journal-v3` au registre |
| CT-114 | majeur | décision de Félix (11 h 03) construite | `position-v3` au registre |
| CT-116 | mineur | contrôle P11-POS-a avec la position accordée d'avance | `bord-v3` au registre |
| CT-118, CT-119 | mineurs | Météo : avertissement pendant la préparation ; vigilance dans le danger à l'heure | `bord-v3` au registre |
| CT-120 | mineur | « Tous » compte chaque spot à 1 h ou moins ; pas de recadrage au nouveau calcul | `bord-v3` au registre |
| CT-121 | mineur | périmètre à jour | `PHASE-11-PERIMETRE.md` |
| CT-122 | majeur | sabotages des pare-feux à jour | `pare-feux-sabotage` au registre |
| CT-123 | majeur | suites d'écran sur leur propre machine en CI (60 min) | CI du dernier commit (§ 7) |

## 4. Justification des changements

Chaque changement vient d'une demande ou d'une décision de Félix consignée au journal, d'un point du référentiel ou d'un défaut d'un contrôle. Aucune règle de sécurité n'est assouplie.

### Solutions comparées

**1. Vitesse avec la position prise à l'ouverture (P11-PERF-POS)**

| Solution | Avantages | Inconvénients |
| --- | --- | --- |
| Relâcher les objectifs (4 s, 1 Mo) | rien à construire | contraire aux objectifs écrits (T-PERF-01, T-PERF-05) |
| Ne plus prendre la position à l'ouverture | rapide | contraire à la demande de Félix (26 déc. 2026) |
| **Recommandée et faite (Félix, 28 déc. 2026, 21 h 28 et 21 h 47) : objectifs de Home gardés, application allégée ; Carte et Météo ouvertes avec la position à 4 s au plus** | Home à 2,43 s et 490 Ko en CI ; même moteur, contrôlé | marges faibles (70 ms, 10 Ko) : chaque ajout sur Home se paie |

**2. Position donnée « une seule fois » (CT-114)**

| Solution | Avantages | Inconvénients |
| --- | --- | --- |
| **Recommandée et faite (Félix, 29 déc. 2026, 11 h 03) : redemander à chaque ouverture** | la personne garde la main ; rien n'est supposé | une question à chaque ouverture tant que la permission n'est pas « toujours » |
| Ne rien redemander (version en ligne) | aucune question | la position reste celle d'une autre fois |

**3. Liste pendant un nouveau calcul (décision du 29 déc. 2026, 15 h 10)**

| Solution | Avantages | Inconvénients |
| --- | --- | --- |
| Retirer la liste pendant le calcul (environ 5 s) | rien d'ancien n'est montré | Home vide toutes les 5 min |
| **Recommandée et faite : garder la liste, grisée, avec « Mise à jour… », si seule l'heure a avancé de 5 min au plus** | rien de faux : vigilance, prévision, jour, position et registre identiques, sinon la liste est retirée | la note peut dater de 5 min pendant le calcul |

**4. Place de « Mise à jour… » sur la Carte (cette session)**

| Solution | Avantages | Inconvénients |
| --- | --- | --- |
| Dans la source du pied (avant) | discret | passe sur deux lignes et couvre la légende (CI, texte agrandi) |
| Dans l'en-tête, en flux | lisible | la hauteur de l'en-tête change : sur la Météo, les pastilles disparaissaient un instant (essai) |
| **Recommandée et faite : sous l'en-tête, hors de son flux, sans capter le toucher** | lisible en tête ; rien ne bouge ; source entière | peut passer quelques secondes sur une pastille, que l'on touche quand même |

### Mise en œuvre pas à pas

**Regarder la phase 11 sans rien publier (Félix, 10 minutes)**
1. Ouvrir les captures envoyées dans la conversation : Home, Carte, Météo, fiche, Journal et Profil, au téléphone et à l'ordinateur, en clair et en foncé.
2. Ouvrir la proposition en brouillon sur GitHub (lien dans le message de soumission), onglet « Files changed » si besoin.
3. Répondre : « Je valide la phase 11 », ou dire ce qu'il faut reprendre.

**Publier, si Félix le décide (une fois, 2 minutes)**
1. Sur la page de la proposition, vérifier que la ligne des contrôles est verte (coche verte).
2. Cliquer sur « Ready for review », puis « Merge pull request », puis « Confirm merge ».
3. Attendre environ 2 minutes, puis ouvrir `https://felixmuzellec.github.io/spumy/bord-v3/` sur le téléphone. Une fois ouverte, l'application propose sa mise à jour d'elle-même.

La V2 et le mode BATEAU restent à leur adresse. Pour revenir en arrière : bouton « Revert » sur la même page, puis « Merge » de la proposition qu'il crée.

**Déployer le relais de la vigilance (P11-Q3, facultatif)** : `scripts/relais-vigilance/LISEZMOI.md` (15 minutes, comptes Météo-France et Cloudflare gratuits). D'ici là, l'application dit « Vigilance non lue » et ne met jamais une vigilance inconnue au vert.

## 5. Livrables

- **Rapport de validation BORD** : ce fichier (P11-L1).
- **Rapport de non-régression BATEAU** : [`PHASE-11-NON-REGRESSION-BATEAU.md`](PHASE-11-NON-REGRESSION-BATEAU.md) (P11-L2).
- **Liste des écarts BATEAU restant à traiter** : [`PHASE-11-ECARTS-BATEAU.md`](PHASE-11-ECARTS-BATEAU.md) (P11-L3), 19 points, tous rattachés à la phase 12 sauf la carte marine (à décider).
- **Code** : `src/app/v3/` (position, vitesse, journée par tranches, export, carte), `src/core/` inchangé pour le BATEAU.
- **Tests ajoutés** : `tests/position-v3.mjs`, `tests/monte-carlo-v3.mjs`, `tests/fixture-v3.mjs`, `scripts/mutation-moteur.mjs` ; blocs ajoutés à `bord-v3`, `journal-v3`, `journee-v3`, `perf-v3`.
- **Registres** : `PHASE-11-ECARTS.md`, `PHASE-11-RESULTATS.json`, `PHASE-11-MONTE-CARLO.json`, `PHASE-11-CONTROLE.md` ; ceux de la phase 10, refaits.
- **Captures** : `docs/rapports/v3/captures-phase-10/` (refaites à l'heure fixée dans cette session, clair et foncé).

## 6. Git et état du dépôt

- **Branche** : `claude/v3-phase-11-stabilisation-bord`, {{AVANCE}} commits devant `main`, tous poussés ; aucun commit dans `main`.
- **Proposition** : {{PR}}, en brouillon vers `main`, jamais fusionnée sans l'accord de Félix.
- **Mode BATEAU** : `git diff origin/main --stat -- index.html src/bateau src/engine.js src/core` vide.
- **Secrets et données personnelles** : aucun secret ; aucun spot personnel ; rien du journal ni des sorties de Félix.

## 7. Preuves

{{PREUVES}}

## 8. Résultats fonctionnels et qualité

| Critère de la barre de sortie | Preuve | État |
| --- | --- | --- |
| 1. Exigences de la phase | registre de la phase 11 | {{E1}} |
| 2. Critères T- et AC- | registre de la phase 11 : critères verts ; hors BORD reportés par Félix | {{E2}} |
| 3. Écrans | 0 écart d'écran ouvert ; captures à heure fixée, téléphone et ordinateur, clair et foncé | tenu ; comparaison par Félix |
| 4. Accessibilité | `acces-v3` (axe, clavier, texte à 200 %, plein soleil) | tenu |
| 5. Vitesse | `perf-v3` au registre et en CI | tenu |
| 6. Sécurité | tests SEC, mutation 100 %, Monte Carlo, pare-feux et sabotage | tenu |
| 7. Relecture indépendante | contrôle séparé et quatre relectures : 0 bloquant ouvert, 0 majeur ouvert | tenu |
| 8. Décisions de Félix | testées partout où elles s'appliquent (`decisions-testees.json`) | tenu |
| 9. Verrou BATEAU | non-régression BATEAU (P11-L2) | tenu |
| 10. Rapport | chiffres du registre, `ecarts.mjs --cloture` | {{E10}} |

Ce qui reste incertain :
- le format de la réponse de Météo-France tant que le relais n'est pas déployé (INFÉRÉ) ;
- aucun essai auprès d'utilisateurs (reporté par Félix) ;
- Safari et Firefox : non éprouvés (phase 12).

## 9. Matrice des exigences

Tableau complet, généré et contrôlé : [`PHASE-11-ECARTS.md`](PHASE-11-ECARTS.md) (et [`PHASE-10-ECARTS.md`](PHASE-10-ECARTS.md)).

Reportées par Félix (journal), avec leur phase : BAT-06 à BAT-09 et MET-02 (mode BATEAU, phase 12) ; OFF-05 (synchronisation, phase 13). Les critères hors BORD (T-BAT-, AC-P11-, T-MET-01) suivent le même report.

## 10. Red-team et risques

**Contrôles menés :**
- contrôle séparé (session 3) : suites rejouées, chaque règle de sécurité tentée, verrou BATEAU vérifié ;
- quatre relectures par un agent qui n'avait pas écrit le code (sessions 4, 6 deux fois, et cette session) ;
- mutation du moteur (40 règles, 100 %), Monte Carlo, essais de sabotage des pare-feux.

**Risques résiduels (mineurs), non corrigés, écrits ici :**
- **« Mise à jour… » en paysage, texte doublé** : avec plusieurs messages en tête de la Carte, la mention pourrait approcher le bouton de la légende (HYPOTHÈSE de la relecture, non essayée). Elle ne capte pas le toucher et ne dure que le temps du calcul. Phase de rattachement proposée : 12.
- **La note peut dater de 5 min** pendant un nouveau calcul ; elle est grisée et dite « Mise à jour… » (décision du 29 déc. 2026, 15 h 10).
- **Marges de vitesse de Home faibles** (70 ms, 10 Ko en CI) : tout ajout sur Home doit être mesuré.

### Menaces actuelles et parades

Veille faite le 29 déc. 2026.

- **Ver « AI Hulud » visant les assistants de code** (CSO Online, 22 déc. 2026). Avec des jetons GitHub volés, il dépose dans les dépôts des fichiers de configuration d'assistants (Claude Code, Gemini, Cursor). Le voleur se lance dès que le dossier est ouvert dans l'assistant. Plus de 400 dépôts touchés, sur environ 50 comptes. « A stolen token keeps working after the files are deleted ».
  - Parade dans SPUMY : les règles de `CLAUDE.md` sont comparées aux tests à chaque passage (`tests/pare-feux.mjs`), un ajout s'y voit ; aucun jeton dans le dépôt ni dans les Actions (`tests/secrets.mjs`) ; crochets locaux qui refusent le push sur `main`.
  - Pour Félix : révoquer tout jeton GitHub ancien ou inutilisé (réglages GitHub, « Developer settings »).
- **Propositions malveillantes venues de copies du dépôt** (CSO Online, 22 déc. 2026, recherche SafeDep ; attaque des 18 et 19 déc.). Un compte a ouvert puis refermé des propositions dans 9 projets. Les CI et les aperçus ont lancé son code, ce qui a fait fuir une clé d'API.
  - Parade dans SPUMY : aucune Action ne lit de secret ; `persist-credentials: false` ; aucune Action déclenchée par `pull_request_target` ; Actions en lecture seule (`contents: read`).
  - Pour Félix : garder l'approbation obligatoire des contributions extérieures (réglage GitHub par défaut).
- **Comptes de robots de CI détournés chez HashiCorp** (StepSecurity, 7 déc. 2026). Des jetons de longue durée ont servi à pousser des Actions voleuses de secrets dans 12 dépôts. L'attaquant a changé six fois de technique en 80 minutes.
  - Parade dans SPUMY : actions épinglées par empreinte complète (`tests/actions-epinglees.mjs`) ; les cinq Actions du dépôt n'ont que la lecture (`permissions: contents: read`).
- **Incident des systèmes de développement de Redis** (redis.io, 16 déc. 2026, mis à jour le 22 déc.). Des jetons GitHub compromis ont servi à ajouter des Actions malveillantes dans 9 dépôts publics. Aucun logiciel n'a été modifié.
  - Même parade dans SPUMY : aucun secret à lire dans les journaux de CI.
- **Bilan de l'année** (Matthews Wong, 25 déc. 2026). Environ 17 attaques de la chaîne d'approvisionnement : Trivy (76 étiquettes d'action déplacées), TanStack, keyv. Conseil : installer depuis le fichier de verrouillage et attendre quelques jours avant une nouvelle version.
  - Parade dans SPUMY : `npm ci --ignore-scripts` ; délai de 7 jours sur les nouvelles versions (PF-47, plus long que les 3 jours conseillés) ; Dependabot (proposition n° 33) à relire avant toute fusion.

Sources de la veille :
- [CSO Online, « Shai-Hulud-like worm targeting AI agents via GitHub », 22 déc. 2026](https://www.csoonline.com/article/4264509/shai-hulud-like-worm-targeting-ai-agents-via-github.html)
- [CSO Online, « Malicious GitHub pull requests expose secrets without a single code merge », 22 déc. 2026](https://www.csoonline.com/article/4264380/malicious-github-pull-requests-expose-secrets-without-a-single-code-merge.html)
- [StepSecurity, « HashiCorp CI bot compromise timeline », 7 déc. 2026](https://www.stepsecurity.io/blog/hashicorp-ci-bot-compromise-timeline)
- [Redis, « Security incident: Redis development systems », 16 déc. 2026](https://redis.io/blog/security-incident-redis-development-systems-122026/)
- [Matthews Wong, « Software supply chain attacks of 2026: year in review », 25 déc. 2026](https://www.matthewswong.com/en/blog/software-supply-chain-attacks-2026/)

## 11. Qualité et conformité

- **Aucune fabrication** : chaque chiffre vient d'une commande exécutée (§ 7) ou d'un fichier du dépôt.
- **Trois temps** : construction (sessions 1 et 2), contrôle séparé (session 3, `PHASE-11-CONTROLE.md`), corrections (sessions 4 à 7), chacune relue par un agent qui ne l'avait pas écrite.
- **Critères tirés du cahier des charges** : chaque T- et AC- du périmètre a un test qui existe et passe, ou un report daté de Félix (registre).
- **Tests sans dépendance à l'heure** : écrans, vitesse et captures à l'heure fixée (`tests/heure-v3.mjs`) ; la date du jour est essayée à part, exprès, en CI.
- **Décisions de Félix** : aucune décision validée n'est retirée ; les deux décisions du 29 déc. sont construites et testées en clair et en foncé.
- **Mode BATEAU** : intact (P11-L2). **Spots V2** : aucun supprimé (66). **BORD** : le bar seul (PF-35).
- **Reste à faire** : chaque point ouvert a sa phase (§ 10, § 12, liste BATEAU).

## 12. Questions utilisateur et décisions attendues

1. **Validation de la phase 11.** Valider, ou dire ce qu'il faut reprendre. Recommandation : valider ; tout le périmètre est prouvé (§ 7, § 8).
2. **Publication** : fusionner ou non la proposition en brouillon (§ 4, pas à pas). La V2 et le mode BATEAU restent en ligne dans les deux cas.

Questions déjà ouvertes, non bloquantes, à poser une à la fois après la validation :
- P11-Q1 : la Carte l'après-midi avant un coup de vent ;
- P11-Q2 : la bulle d'un spot groupé, ouverte en quatre touchers ;
- P11-Q3 : le déploiement du relais de la vigilance.

## 13. Prochaine phase proposée

Phase 12, avec son propre jeton : le mode BATEAU V3, d'après la liste des écarts BATEAU (19 points, dont la position automatique au mode BATEAU et les espèces calamar, dorade grise et dorade royale), puis Safari et Firefox. Le spot bateau personnel transmis par Félix le 10 déc. y est repris, hors du dépôt.

## 14. Arrêt

La phase 11 est soumise à Félix le 29 déc. 2026. Statut : **en attente de sa validation** ; rien n'est annoncé « clos ».

Aucune phase 12 ne démarre sans son jeton. Aucune fusion dans `main` sans l'accord de Félix.
