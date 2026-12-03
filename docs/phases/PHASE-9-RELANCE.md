# Cadrage de la relance complète de la phase 9 — spécifications fonctionnelles et techniques finales

Demande de Félix (2 déc. 2026, 11 h 38, `docs/DECISIONS_LOG.md`) : « Je veux que tu relances la phase 9 complètement le 6 décembre sans ignorer mes réponses préalables pour être certain que tout fonctionne et tout est top tier. » Puis (3 déc. 2026, 8 h 20) : « Je veux qu'une première passe soit faite maintenant et une autre samedi pour s'assurer que tout fonctionne sur github. » Deux passes, chacune en session neuve : **passe 1** le jeudi 3 déc. 2026, lancée aussitôt ; **passe 2** le samedi 6 déc. 2026 à 19 h 01. Deux reprises de secours suivent : samedi à 23 h 01 et dimanche 7 déc. à 5 h 01. Le message des tâches planifiées reste court : ce cadrage fait foi.

## Démarrage

- Jeton de la phase 9 : « APPROVED — PROCEED TO PHASE 9 » (Félix, 28 nov. 2026, 12 h 33). Ne pas le redemander. La relance reste dans la phase 9.
- Branche `claude/v3-phase-09-specifications-finales`, proposition en brouillon n° 30 vers `claude/v3-phase-08-validation-calibration` : ne pas en créer d'autre.
- Entrée : `git fetch --prune` ; `git config core.hooksPath .githooks` ; `npm ci --ignore-scripts` ; `npm run -s contexte -- 9`. Puis lire au journal toutes les lignes du 1er et du 2 déc. 2026, et `docs/rapports/v3/PHASE-9.md` (parties 12 et 13, complément du 2 déc.).
- **Reprises seulement** : si le dernier commit de la branche a moins de 20 minutes, une autre session travaille, et la reprise ne fait rien. Cette règle ne s'applique pas au lancement d'une passe : les derniers commits peuvent venir de la session qui l'a préparée.
- Dans une passe, si le travail est arrêté sur une question à Félix, ne rien faire de plus dans cette passe. Sinon, reprendre au point consigné dans `SPUMY_AUDIT_CONTINUITY.md` (section « Relance — passe N »), sans rien refaire.
- À l'ouverture de chaque passe : une ligne au journal, et une section « Relance — passe N » dans la continuité.

## Deux passes

- **Passe 1 (3 déc.)** : tout ce cadrage, sauf la mise à jour de `cross-spawn`, impossible avant le 6 déc. à 4 h 57 à cause du délai de 7 jours. La CI reste rouge pour cette seule raison, à dire tel quel. En fin de passe : rapport à jour, guide d'architecture rédigé, demandes envoyées à Félix (AP-09 d'abord), sans attendre la passe 2.
- **Passe 2 (6 déc., 19 h 01)** :
  - elle démarre même si la passe 1 attend une réponse de Félix, ou n'est pas finie (dans ce cas, elle reprend ce qui reste) ;
  - elle relit tout le travail de la passe 1 comme si un autre l'avait produit, avec au moins une passe faite par un relecteur séparé ;
  - elle intègre les réponses de Félix arrivées entre-temps ;
  - elle met à jour `cross-spawn`, fait le gate sur clone neuf, attend une CI verte sur GitHub (un seul appel d'attente), puis fait le contrôle de cohérence complet, la relecture du guide et le rapport final.
- **Reprises** (samedi 23 h 01, dimanche 5 h 01) : elles continuent la passe 2 au point consigné. Si la passe 2 n'a pas commencé, elles la démarrent.

## Principe

Refaire chaque livrable de la phase 9 (`docs/specifications-v3/`, `docs/moteur-bord/08-LUMIERE-PHASE-9.md`, rapport) à partir du référentiel (section PHASE 9, lue par sections), comme si un autre les avait produits : relire, recalculer, revérifier chaque source et chaque chiffre. Toutes les décisions consignées de Félix restent acquises, y compris celles du 1er et du 2 déc. Un écart avec une décision validée est présenté comme un changement, avec son impact, jamais appliqué d'office. Aucun changement de moteur dans `src/`.

## Points demandés par Félix le 2 déc. 2026 (11 h 38)

1. **Deux scores par spot.** Vérifier que toutes les spécifications, BORD et BATEAU, donnent à chaque spot une Favorabilité et une Confiance, et rien d'autre. La Favorabilité est le « score de probabilité » de Félix (INFÉRÉ d'après AE-02 : « je ne calcule pas la chance de prendre un bar mais la favorabilité que le poisson se trouve sur site »). Elle est affichée en un seul chiffre, mélange du modèle théorique et des sorties du spot selon leur nombre (AE-03, AE-04, 9 h 52 et 10 h 53 : aucun libellé théorique, mixte ou pratique à l'écran ; la part des sorties dans le détail de la fiche). En BATEAU aussi, une note sur 100 (AE-06).
2. **Vent.** « À vérifier » dès la rafale force 5 au bord et force 4 en bateau ; « non recommandé » dès force 6 au bord et force 5 en bateau ; rafales inconnues : force du vent moyen + 1. La règle des rafales est gardée.
3. **Houle en bateau.** Établir la hauteur et la période critiques de la houle, et la cambrure si elle est pertinente, à partir de sources primaires (Météo-France, Shom, normes de catégorie de conception des bateaux, études publiées), selon la catégorie du bateau du profil (`docs/SPEC-MOTEUR-BATEAU.md`). Proposer à Félix des seuils « à vérifier » et « non recommandé », chacun sourcé. Une donnée de houle inconnue n'est jamais au vert.
4. **Lumière (AP-06 bis) et tous les autres paramètres.** Félix (11 h 45) : « que tu devras challenger comme tous les autres paramètres ; si tu as besoin d'input, fais-moi signe ». Vérifier chaque affirmation de ses deux réponses (`docs/moteur-bord/08-LUMIERE-REPONSE-FELIX.md`, 11 h 38 et complément de 11 h 45) contre des sources primaires : études sur *Dicentrarchus labrax*, organismes publics, et textes officiels pour l'interdiction d'une source lumineuse en pêche de loisir. Les blogs, vidéos et pages de vendeurs ne suffisent pas seuls. Marquer chaque affirmation `VÉRIFIÉ`, `INFÉRÉ` ou `HYPOTHÈSE`, puis revoir le poids de la lumière et ses interactions annoncées (turbidité, houle et écume, marée). Un effet incertain baisse la Confiance, il ne fait pas monter la Favorabilité. Remettre en question de la même façon chaque autre paramètre du moteur (facteurs, poids, seuils), avec ses sources ; quand une donnée de terrain manque, poser la question à Félix.
5. **`cross-spawn`** (passe 2). Accord de Félix (2 déc. 2026, 9 h 50). La version 7.1.2 passe le délai de 7 jours le 6 déc. à 4 h 57 (heure de Paris). Mettre à jour le fichier de verrouillage, puis `npm audit`, la suite complète et la CI verte.
6. **Test de Trévignon** (e2e du site V2 gelé). Accord de Félix (2 déc. 2026, 11 h 57) : « Je t'autorise à adopter une solution top tier pour que l'application reste top tier et réponde au cahier des charges. » Cause : le test clique au centre de la pastille de Trévignon, que celle de l'Aven et du Bélon recouvre certains jours. Solution, détaillée au journal :
   - **Site V2 gelé.** Aucun fichier du site n'est modifié. Le test, à une date fixée, touche un point de la pastille réellement visible, vérifié avec `document.elementFromPoint`. Si elle est entièrement recouverte, il zoome d'abord, comme le ferait un utilisateur. La limite est consignée.
   - **V3.** Une exigence est ajoutée aux spécifications (écrans et acceptation), avec son test : à chaque zoom, chaque spot est atteignable en un toucher de plus au plus. Les pastilles qui se recouvrent sont regroupées, puis dépliées au toucher. Les zones de toucher font 48 px, sans chevauchement (D-11). Le test couvre tous les spots, sur plusieurs dates.
   - Vérifier avant et après : l'e2e passe plusieurs fois de suite, à plusieurs dates, et aucun autre test n'est affaibli.
7. **Proposition de modèle de Gemini** (Félix, 2 déc., 18 h 41, et 3 déc. 2026, 8 h 13 : « que tu devras challenger de façon top tier et qui te permettra in fine de construire tes moteurs »). Partir de l'examen `docs/moteur-bord/10-EXAMEN-PROPOSITION-GEMINI.md` (texte : `09-PROPOSITION-GEMINI.md`) :
   - vérifier chaque référence et chaque chiffre de son § 4 et de son § 6 ;
   - intégrer aux spécifications les apports retenus, entre autres les sorties suivies en direct, les prévisions archivées pour l'apprentissage, la fenêtre de marée propre à chaque spot et le vent rapporté à la côte ;
   - aligner la validation de K-01 à K-03 : blocs chronologiques, Brier, calibration ;
   - présenter D1 à D4 à Félix.
   Aucun point validé n'est changé d'office (deux scores, note théorique dès le départ, aucune probabilité affichée, sécurité hors modèle).

## Clôture

- **Contrôle de cohérence complet** entre le journal des décisions, le référentiel, les spécifications, les tests (`tests/specifications-v3.mjs`), les pare-feux, les exigences et les indicateurs. Au moins une passe faite par un relecteur séparé (agent en lecture seule, contexte minimal), puis contre-vérifiée. Chaque écart est corrigé, ou présenté à Félix.
- **Gate** : clone neuf, `npm run -s verifier`, CI verte, codes de sortie consignés.
- **Rapport** `docs/rapports/v3/PHASE-9.md` refait en 14 parties, avec les sections PF-48 : solutions comparées, mise en œuvre pas à pas, menaces actuelles et parades.
- **Guide d'architecture** (demande de Félix, point 7) : `docs/architecture/GUIDE-ARCHITECTURE.md`. Un document technique de haut niveau, écrit pour quelqu'un qui n'y connaît rien, avec SPUMY comme exemple suivi d'un bout à l'autre. Il couvre :
  - comment concevoir l'architecture d'une application de haut niveau dans un projet agile (Scrum ou Kanban, backlog, définition du terminé, décisions d'architecture consignées) ;
  - l'apport de Lean Six Sigma (DMAIC, voix du client, critères critiques pour la qualité, SIPOC, mesure de capabilité) ;
  - comment schématiser une architecture comme un architecte de haut niveau (modèle C4, arc42, diagrammes de séquence, flux de données, couloirs BPMN) et comme un RevOps (paysage des systèmes, flux du prospect à l'encaissement, système de référence par donnée).
  - Chaque méthode est sourcée, chaque schéma est dessiné en Mermaid.
  - Le guide est aussi publié en document Claude si l'outil est disponible, et le lien est envoyé à Félix.

## Demandes à Félix

AP-09 d'abord, puis les points encore ouverts, une question bloquante à la fois. Chaque demande donne le contexte, l'enjeu, la recommandation et les risques, avec un lien cliquable vers le passage concerné sur GitHub (branche de la phase). La validation d'ensemble revient à Félix lui-même : jamais `VALIDATED` sans sa réponse.

## Arrêts

- Limite de crédits : § 3.6 de CLAUDE.md. La passe 1 qui ne finit pas consigne son état, et la passe 2 reprend. Deux reprises de secours suivent la passe 2. À la dernière, s'arrêter au premier point sûr (`IN PROGRESS`, `STOP_REASON: CREDIT_LIMIT`) et le dire à Félix.
- Fin de la relance : arrêt. Rien de planifié, jamais de phase 10 sans « APPROVED — PROCEED TO PHASE 10 ».
- Messages à Félix (SendUserMessage) : courts, simples, sans jargon, en disant ce qu'il a à faire.
