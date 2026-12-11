# Spécifications fonctionnelles et techniques finales — SPUMY V3 (phase 9)

1er déc. 2026. Statut d'ensemble : **PROPOSÉ, soumis à la validation de Félix** ; points d'approbation du moteur **décidés par Félix** du 2 au 3 déc. 2026 (AP-01 à AP-13, AE-01 à AE-06, D1 à D4 : journal des décisions et document 02 § 0 bis) ; reste la validation d'ensemble. Le jalon d'approbation de la phase 9 est le verrou obligatoire avant l'implémentation du moteur et des parcours (référentiel, phase 9). Rien n'est changé dans `src/` (PF-19).

## Documents

| N° | Document | Contenu |
| --- | --- | --- |
| 01 | [Architecture de l'information, parcours, écrans](01-PRODUIT-PARCOURS-ECRANS.md) | arbre, navigation, 14 parcours et leurs critères d'acceptation, 16 écrans, critères UX |
| 02 | [Contrat final du moteur BORD](02-CONTRAT-MOTEUR-BORD.md) | **13 points d'approbation (AP-01 à AP-13)**, fiches à revoir |
| 03 | [Moteur environnemental et journal](03-MOTEUR-ENVIRONNEMENTAL-ET-JOURNAL.md) | **6 points d'approbation (AE-01 à AE-06)**, soumis à part ; probabilité de capture ; note ajustée ; étude synthétique |
| 04 | [Affichage, libellés, Leurres conseillés](04-AFFICHAGE-LIBELLES-LEURRES.md) | rendu de chaque niveau de publication, états, rang, formats uniques, conseil de leurres |
| 05 | [Composants](05-COMPOSANTS.md) | 47 composants : variantes, états, interactions, responsive, accessibilité |
| 06 | [Données, services, stockage](06-DONNEES-SERVICES-STOCKAGE.md) | contrats typés, services, permissions, erreurs, repli, position, routage, BATEAU, journal, synchronisation |
| 07 | [Critères d'acceptation et tests](07-ACCEPTATION-ET-TESTS.md) | tests existants et tests à écrire avant le code |
| 08 | [Traçabilité](08-TRACABILITE.md) | exigence → spécification → critère → test ; design → composant → implémentation → test |

Contrôle automatique : `node tests/specifications-v3.mjs` (lancé par `npm test`).

## Points soumis à Félix

Explication de chaque point en langage simple (contexte, enjeu, recommandation, risques) : [GUIDE-DECISIONS.md](GUIDE-DECISIONS.md).

| Points | Où | Bloquant |
| --- | --- | --- |
| AP-09 — règle de sécurité stricte (Top vide tant que les fiches ne sont pas documentées) | 02 | **décidé** (Félix, 2 déc. 2026 : option (a), avec le signe « ! ») |
| AP-01 à AP-08, AP-10 à AP-13 — contrat, critères, seuils, paramètres | 02 | non : une réponse groupée suffit |
| AE-01 à AE-06 — moteur 1, probabilité de capture, réglages de la note ajustée, BATEAU | 03 | non |
| Libellés et unités (vent en nœuds, force Beaufort dans les raisons) | 04 § 7 | non |
| Validation d'ensemble des documents 01, 04 à 08 | — | non |
| Déjà ouvertes, non reposées : confirmation des phases 6 et 7 (validées par délégation) ; Q7-01 (poste de Mousterlin), Q7-02 (Penmarc'h), Q7-03 (marée des 23 spots), Q7-04 (repris en AP-12) ; niveaux d'engagement ; seuils BATEAU (questions 16 à 25) | registres des phases 6 à 8 | non : rappelées, pas reposées |

## Registre des contradictions (référentiel : « toute contradiction doit être résolue avant développement »)

| N° | Contradiction | Où | Résolution | Statut |
| --- | --- | --- | --- | --- |
| X-01 | Le référentiel (phase 9) cite une localisation « réseau/IP uniquement approximative » ; V3-010, PRV-03 et PF-22 interdisent la localisation par l'adresse IP | 06 § 4 | la décision V3-010 prévaut (le journal passe avant le référentiel hors sécurité) ; la localisation réseau reste couverte par la géolocalisation du navigateur | résolue (décision existante) |
| X-02 | Contrats JSDoc de la phase 4 (sécurité à 3 états, paliers 1 à 5, 3 niveaux de précision) contre contrat du moteur (5 états, 6 classes, 7 niveaux de publication) | 06 § 2 | contrats cibles écrits ; remplacement à la phase 10 | résolue (spécification) |
| X-03 | « La somme des poids égale la note » (prototype V6) alors que la note vaut P × somme | 01 AC-P5-02, 05 C-29 | afficher les points, leur somme, P et la formule ; le calcul redonne la note (décision du 24 nov. 2026) | résolue |
| X-04 | Vent : force Beaufort (Design System) contre nœuds (version 6) | 04 § 7 | nœuds partout ; force Beaufort dans les raisons de sécurité, avec son équivalent | **validée** (Félix, 2 déc. 2026, 9 h 50) |
| X-05 | Pastille : « score toujours écrit » (Design System) contre publication sans nombre (Confiance faible, fourchette) | 04 § 2.1, 05 C-20 | la règle de publication prévaut : mot court ou « ≥ N », anneau neutre sans valeur unique ; touche un rendu validé (V3-025) | **validée** (Félix, 2 déc. 2026, 9 h 50 : « couleur neutre ») |
| X-06 | Conflit de synchronisation : « garder la plus récente » (architecture) contre « garder l'une, l'autre ou les deux » (UX) | 06 § 7 | fusion sans perte, la personne choisit ce qui s'affiche | résolue |
| X-07 | Garde-fou de la phase 6 « aucun effet de θ sur la Favorabilité avant approbation » contre décision du 27 nov. (note ajustée seule) | 03 § 4 | la décision de Félix prévaut ; ses limites sont soumises ici (AE-03) | **résolue** (AE-03 validé, Félix, 2 déc. 2026, 9 h 50) |
| X-08 | Conseil de leurres V2 : le grammage part d'un leurre de la boîte de Félix | 04 § 9.1 | grammage générique tiré de la cible seule ; boîte réservée à la sélection personnelle | résolue (référentiel § 7.4.1) |
| X-09 | Cibles tactiles : 44 px (jetons, prototype) contre 48 px (MAP-03, D-11) | 05 | 48 px à l'intégration ; 44 px au prototype seulement | résolue (décision D-11) |
| X-10 | La vigilance est publiée par département ; aucun découpage géographique dans le produit | 06 § 3 | département lu comme unité technique de Météo-France, jamais affiché ni utilisé pour grouper des spots | résolue |
| X-11 | « Pas de test utilisateur » alors que le référentiel fonde la phase 9 sur Product Discovery | 01 § 1 | écart dit ; test T1 à T8 devenu critère d'acceptation (AC-UX-01) | écart écrit |

## Comportements dégradés explicites (inconnues non critiques)

| Inconnue | Comportement dégradé, réversible |
| --- | --- |
| Relais de vigilance pas encore construit | rappel et lien, jamais « aucune vigilance » |
| Temps de route IGN indisponible | « ~N min, estimation » |
| Seuils BATEAU validés en partie (vent le 2 déc., houle et faisabilité le 3 déc. 2026) ; reste la validation d'ensemble | verdict BATEAU non mis en ligne avant la phase 13 ; fonctionnement actuel gardé |
| Mode terrain et Aide non prototypés (CR-09) | rubriques existantes de Profil ; à prototyper avant intégration |
| Statistiques du Profil (PRO-02) | non affichées avant étude |
| Données de sécurité des fiches | « à vérifier » avec la raison (AP-09 (a), décidé le 2 déc. 2026) |
