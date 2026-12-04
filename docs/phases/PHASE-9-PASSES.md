# Relance de la phase 9 : organisation en quatre passes

Décision de Félix (3 déc. 2026, 8 h 44), en réponse à la question de Claude sur une reprise de la passe 1 le jour même. Il a choisi une reprise à 13 h 31 (option 2), et ajouté : « je veux bien que de toute façon si cette session n'est pas utile pour continuer le travail qu'elle le soit pour faire une 2ème passe. Une 3ème passe doit aussi être organisée ce soir. »

Ce fichier **remplace la section « Deux passes »** de `PHASE-9-RELANCE.md`. Le reste du cadrage s'applique tel quel. Il a été écrit dans un fichier séparé pour ne pas entrer en conflit avec la passe 1, qui tournait alors. La passe 2 reporte cette organisation dans le cadrage, la continuité et le journal (voir plus bas).

## Les passes

| Passe | Quand | Contenu |
|---|---|---|
| 1 | jeudi 3 déc., 8 h 24 | Tout le cadrage, sauf `cross-spawn` |
| 2 | jeudi 3 déc., 13 h 31 | D'abord finir la passe 1 si elle a été coupée. Sinon, **relecture indépendante n° 1** : faits et sources (biologie, lumière, houle, vent, examen de Gemini et ses références), chiffres recalculés, spécifications confrontées une à une au journal des décisions |
| 3 | jeudi 3 déc., 19 h 01 | D'abord finir la passe précédente si elle a été coupée. Sinon, **relecture indépendante n° 2** : produit et technique (écrans, parcours, critères d'acceptation, contrats de données, pare-feux, exigences, indicateurs), suite complète, contrôle de cohérence, relecture du guide d'architecture |
| 4 (finale) | **avancée au vendredi 4 déc., 11 h 01** (Félix, 4 déc. 2026, 10 h 35 : « avance la session de samedi à aujourd'hui ») ; secours à 15 h 01 et 21 h 01 le même jour ; prévue d'abord le samedi 6 déc. à 19 h 01 | D'abord finir la passe précédente si elle a été coupée. Puis mise à jour de `cross-spawn`, gate sur clone neuf, CI verte sur GitHub (un seul appel d'attente), contrôle de cohérence final, rapport final, demandes à Félix |

Dans les tâches planifiées de samedi, « passe 2 » désigne cette passe 4.

## Règles communes

- **Indépendance.** Chaque passe de relecture traite le travail précédent comme si un autre l'avait produit. Au moins une relecture est confiée à un agent séparé (lecture seule, contexte minimal : le diff et la grille), puis contre-vérifiée. Les défauts trouvés sont corrigés et commités, ou présentés à Félix.
- **Une passe en cours n'est pas interrompue.** Si le dernier commit de la branche a moins de 20 minutes au lancement d'une passe ou d'une reprise, la passe précédente travaille encore : ne rien faire et le consigner dans la continuité.
- **Réponses de Félix.** Une passe qui attend une réponse de Félix ne bloque pas la suivante : la passe suivante fait sa relecture et intègre les réponses arrivées entre-temps.
- **Continuité.** Une section « Relance — passe N » dans `SPUMY_AUDIT_CONTINUITY.md` : fait, en cours, prochaine action, `STOP_REASON` éventuel.
- **Limite de crédits** (§ 3.6) : s'arrêter au premier point sûr, et la passe suivante reprend.

## À faire par la passe 2, en premier

1. Ajouter au journal des décisions la ligne de cette décision : Félix, 3 déc. 2026, 8 h 44, avec la citation ci-dessus et l'organisation en quatre passes. Ajouter la date aux sources de PF-14 dans `tests/pare-feux/regles.mjs`, puis lancer `node tests/pare-feux.mjs --ecrire` et le test.
2. Remplacer la section « Deux passes » de `PHASE-9-RELANCE.md` par un renvoi à ce fichier, et mettre la continuité à jour.
