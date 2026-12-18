# Phase 10 : sessions de fin, à partir du mercredi 16 déc. 2026

Félix, 11 déc. 2026, 20 h 58 : « Assure toi que tout soit top tier jusqu'à la fin. Je t'ai dit à partir de jeudi 08h01. » Les sessions continuent donc jusqu'à ce que la phase soit soumise, sans s'arrêter à un nombre fixé. Finir vite ne justifie aucun raccourci : aucun critère allégé, aucun écart sans décision datée de Félix, aucune soumission sans les 13 critères prouvés.

Félix, 11 déc. 2026, 20 h 40 : « Pourquoi es tu perdu ? Sauvegarde tout ton travail et planifie l'ensemble des sessions pour terminer la phase 10 à partir de jeudi prochain 08h01. » Ce fichier remplace l'organisation en trois sessions de `PHASE-10-CONFORMITE.md` ; la méthode, la barre de sortie (13 critères) et les sections « Icône d'application » et « Couverture des spots » de ce fichier restent la référence.

## Calendrier (une session toutes les cinq heures, jusqu'à la fin)

| N° | Quand (heure de Paris) |
|---|---|
| — | mercredi 16 déc. : deux sessions de construction, une de contrôle (faites) |
| 1 | jeudi 17 déc., 8 h 01 |
| 2 | jeudi 17 déc., 13 h 01 |
| 3 | jeudi 17 déc., 18 h 01 |
| 4 | jeudi 17 déc., 23 h 01 |
| 5 | vendredi 18 déc., 4 h 01 |
| 6 | vendredi 18 déc., 9 h 01 |
| 7 | vendredi 18 déc., 14 h 01 (planifie la suite, point 6) |
| suite | une session toutes les cinq heures, planifiée par la précédente, jusqu'à la soumission (point 6) |

Horaires et nombre ajustés par Félix (16 déc. 2026, 23 h 46) : « Décale le reste des sessions d'aujourd'hui à demain 8h01 et ajusté le nombre en fonction de ce qu'il reste à faire. » Il avait auparavant avancé le départ au 16 déc. à 12 h 05 (16 déc., 12 h 02). L'ordre et le contenu ne changent pas : correction de CT-01 à CT-31, nouveau contrôle par une session qui n'a pas corrigé, correction de ce qu'il trouve, soumission.

Estimation (INFÉRÉE, d'après le rythme mesuré le 11 déc. : environ 8 exigences et l'outillage de clôture en une heure de session) : 5 à 6 sessions de construction, 1 de contrôle, 2 à 3 de correction. Les sessions sans travail restant ne font rien.

## Ce que fait chaque session

1. **Entrée.** `npm run -s environnement` d'abord (bibliothèques, pare-feux Git, navigateur relié et lancé, réseau IGN, machine au repos ; code 1 : réparer avant tout le reste). Puis suivre l'entrée de session de `CLAUDE.md`. Lancer `npm run -s contexte -- 10` et lire l'état Git réel. Lire la section « Conformité » et la « Prochaine action » de `SPUMY_AUDIT_CONTINUITY.md`.
2. **Garde.** Si le dernier commit de la branche a moins de 20 minutes, une autre session travaille : ne rien faire.
3. **Étape.** L'étape en cours est écrite dans la continuité (`Étape : construction`, `contrôle`, `correction` ou `soumise`). Sans mention, l'étape est `construction`.
   - **Construction.** Reprendre la liste de la « Prochaine action » sans rien refaire, la sécurité d'abord. Chaque élément a son test d'acceptation. À chaque lot : `node scripts/ecarts.mjs`, puis `--executer` (dans une copie de travail) avant la fin de la session. Quand le registre ne montre plus de manque de construction, écrire `Étape : contrôle` et s'arrêter. La session qui a construit ne fait jamais le contrôle (règle « Qualité de chaque phase », point 1).
   - **Contrôle.** Seulement dans une session qui n'a rien construit. C'est un audit indépendant qui ne corrige rien, sauf ce qui empêche de mesurer. Il comprend la suite complète, le registre exécuté, les captures de chaque écran (320 px, 390 px et ordinateur, en clair et en foncé), la confrontation de chaque critère de la barre, et une relecture par un agent séparé, contre-vérifiée. Il écrit `docs/rapports/v3/PHASE-10-CONTROLE.md`, avec les défauts classés et leurs preuves. Puis il écrit `Étape : correction` et s'arrête.
   - **Correction.** Corriger chaque défaut, bloquants d'abord, chacun avec un test, puis faire revérifier par un agent séparé. Prouver les 13 critères. Refaire `PHASE-10.md` d'après le registre. Envoyer à Félix les captures en clair et en foncé. Préparer la mise à jour de la V3 en ligne (`/spumy/bord-v3/`) en proposition vers `main`, en brouillon, CI verte, V2 inchangée. Ne jamais fusionner. Écrire `Étape : soumise` et envoyer à Félix un message court : le rapport, le lien de la proposition, ce qu'il a à décider.
   - **Soumise.** Ne rien faire.
4. **Questions à Félix.** Une à la fois, avec contexte, enjeu, recommandation, risques et lien. Elles ne bloquent pas le reste du travail. La question du 11 déc. (synchronisation, essai d'utilisation, réglages de l'hébergeur) est tranchée : reportés par Félix le 16 déc. 2026 à 12 h 07 (journal).
5. **Limite d'utilisation.** Appliquer le § 3.6 de `CLAUDE.md` : arrêt au premier point sûr, `STOP_REASON: CREDIT_LIMIT`, prochaine action précise. La session suivante reprend.
6. **Jusqu'à la fin.** La session 7, puis chaque session suivante, planifie elle-même la suivante cinq heures plus tard, avec le même texte, si la phase n'est pas soumise. Trois cas l'en empêchent :
   - une question bloquante attend la réponse de Félix : elle la lui pose, et la session suivante attend sa réponse ;
   - le registre n'a pas progressé sur les deux dernières sessions (même nombre d'exigences acceptées, de critères verts et d'écarts d'écran) : elle écrit à Félix ce qui bloque ;
   - la planification lui est refusée : elle n'essaie pas d'y échapper et écrit à Félix ce qui est fait, ce qui reste et le nombre de sessions encore nécessaires, en lui demandant quand reprendre.

   À chaque fin de session, la continuité dit ce qui est fait, ce qui reste (exigences, critères, écarts d'écran) et l'estimation du nombre de sessions restantes.

## Pourquoi le travail s'est perdu jusqu'ici (constat du 11 déc. 2026, pour ne pas recommencer)

- **Des sessions courtes, sans mémoire.** Chaque session planifiée travaille environ une heure avant la limite d'utilisation, et repart à neuf. L'état écrit dans le dépôt doit donc dire exactement où reprendre ; ce fichier et la continuité le font.
- **Un plan qui changeait dans la journée.** Le 11 déc., l'icône, la couverture des spots, les postes à un seul éditeur, la règle de qualité et le report du bateau se sont ajoutés en cours de route, et l'estimation est passée de 3 à 10 sessions. Désormais, le plan ne change plus en cours de route : une nouvelle demande s'ajoute à la liste de construction, et le calendrier est réévalué une seule fois, à la fin du contrôle.
- **Des présentations incomplètes.** Les captures montrées à Félix n'étaient qu'en thème clair. Désormais, chaque capture existe en clair et en foncé, et la carte en foncé a déjà un défaut ouvert au registre des écarts d'écran.

## Pourquoi l'environnement coûtait (constat du 18 déc. 2026, à la demande de Félix)

Félix, 18 déc. 2026, 9 h 38 : « Je veux tout de top tier. Tout cela c'est toi qui aurait dû l'analyser. » Mesuré pendant le contrôle n° 3 (18 déc., nuit) : environ une heure d'attente et de relances pour un contrôle qui en demandait la moitié.

| Cause | Effet mesuré | Parade |
| --- | --- | --- |
| Chaque session part d'une machine neuve, où Chromium n'est pas à la version qu'attend le Playwright du dépôt (1194 attendue, 1243 installée) | contournement à la main, refait à chaque session, fragile (lien vers le fichier de licence au lieu du programme) | `npm run -s environnement` relie la version attendue à l'installée, sans téléchargement, puis lance le navigateur pour de vrai ; `tests/environnement.mjs` (dans `npm test`) |
| Réseau de la session fermé à l'IGN | `tests/contrat-ign.mjs` toujours rouge ici | dit en une ligne par `environnement` ; jugé en CI ; l'ouverture de `data.geopf.fr` est un réglage de Félix (claude.ai, Paramètres, Capacités) |
| Suite complète lancée pendant que deux relecteurs utilisaient un navigateur | sabotage en échec une fois (63/63 seul), passage perdu | `environnement` et `npm run verifier` disent la machine chargée ; la suite complète attend la fin des relecteurs |
| Registre exécuté avant d'avoir commité les données qu'il compte | trois passages de 17 min au lieu d'un | ordre fixe : écrire le registre des écarts et la continuité, vérifier `node tests/pare-feux.mjs`, commiter, puis `--executer` une seule fois |
| Test MAP-03 qui dépend de l'heure ou de l'ordre des noms ; fiche à moins de 4 % de sa limite de temps en CI | rouge au hasard (CT-73, CT-74) | corrigés par le code dans l'étape de correction ; la limite validée ne change pas |
