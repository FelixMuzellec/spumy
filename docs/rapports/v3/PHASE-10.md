# Rapport de phase 10 — SPUMY V3 : implémentation BORD

Ce rapport de clôture est en 14 parties (PF-48), refait le 25 déc. 2026 d'après le registre exécuté. Il remplace le texte du 10 déc. 2026, que Félix avait jugé non conforme le 11 déc. (« gros écarts »). Ce texte reste lisible dans l'historique Git.

Branche `claude/v3-phase-10-implementation-bord`. Jeton : « APPROVED — PROCEED TO PHASE 10 » (Félix, 4 déc. 2026, 12 h 03). Méthode et barre de sortie en 13 critères : `docs/phases/PHASE-10-CONFORMITE.md`. Rien n'est fusionné dans `main` ; la V2 publiée reste en ligne.

**Registre : 76 exigences acceptées sur 82, 6 reportées par Félix ; 185 critères verts sur 195, 10 reportés par Félix ; 0 écarts d'écran ouverts.** (Registre refait le 1er janv. 2027, session 6 de la phase 12, machine au repos : 26 suites vertes, contrat IGN compris ; les critères du mode BATEAU, reportés à la validation, ont maintenant leur test vert. À la validation de Félix, le 26 déc. 2026 : 168 critères verts sur 195, 27 reportés.)

**Statut : VALIDATED par Félix** (26 déc. 2026, 0 h 40 : « Je valide la phase 10 mais j'espère que l'audit final sera rigoureux »). La publication de la V3 (proposition n° 35) reste sa décision, à part.

## 1. Objectif et périmètre

Le périmètre est celui du référentiel, « PHASE 10 — Implémentation BORD » :
- le moteur BORD dans le code ;
- les spots V2 préservés, plus les nouveaux spots qualifiés ;
- la position dynamique ;
- le routage d'une heure au plus ;
- les données météo-marines et la sécurité ;
- l'application BORD V3 (Home, Carte, Météo, fiche, Journal, Profil, Grammage) ;
- les tests ;
- le mode BATEAU jamais cassé, masqué ni dégradé ;
- le Design System appliqué tel qu'il a été validé.

Hors périmètre, sur décision datée de Félix (journal) :
- le mode BATEAU, reporté en phase 12 (Félix, 11 déc. 2026, 20 h 34 ; « phase 11 » écrit ici par erreur, corrigé le 28 déc. 2026) ;
- la synchronisation, reportée en phase 13 ;
- l'essai d'utilisation et les réglages de l'hébergeur, reportés le 16 déc. 2026, 12 h 07.

Le périmètre est gelé depuis le 18 déc. 2026, 23 h 14 : une nouvelle demande va en phase 11, sauf si elle touche la sécurité.

## 2. Synthèse exécutive

- **Ce qui est fait.** L'application BORD V3 est complète et construite à côté du site (`bord-v3/`). Le moteur tourne avec les décisions de Félix des phases 6 à 9. Toutes les exigences et tous les critères du périmètre sont au vert dans le registre exécuté.
- **Contrôles.** Cinq contrôles indépendants ont eu lieu (16, 17, 18 déc. nuit, 18 déc. après-midi, 24 déc.). Chaque défaut trouvé est corrigé avec un test qui échoue sans la correction, ou décidé par Félix.
- **Sécurité.** Aucune règle n'est assouplie et aucune donnée inconnue n'est au vert. Dernière décision : un spot sans fenêtre de marée (anse du Loc'h) reçoit les règles communes sur la journée entière (Félix, 24 déc. 2026).
- **Ce qui reste hors de la phase.** Les six exigences reportées par Félix (BATEAU et synchronisation, § 9) et deux mineurs d'affichage acceptés (§ 10).
- **Ce que Félix a à faire.** Regarder les captures, valider ou demander une reprise, puis décider s'il publie (§ 12).

## 3. Travail réalisé

| Lot | Livrable | Preuve |
| --- | --- | --- |
| Moteur BORD | `src/bord/v3/` : Favorabilité, sécurité (une règle par fonction), Confiance, classement, créneaux, météo du créneau, fiches ; sécurité sur la journée entière pour un spot sans créneau | `tests/moteur-bord-v3.mjs` 216/216 |
| Services | position, routage IGN, météo Open-Meteo, vigilance Météo-France par relais | `tests/services-v3.mjs`, `tests/contrat-ign.mjs` |
| Présentation unique | `src/app/presentation/` : une valeur a un seul rendu partout | `tests/presentation-v3.mjs` 107/107 |
| Application BORD V3 | `src/app/v3/`, construite dans `bord-v3/` | `tests/bord-v3.mjs` (320, 390, 1 280 px, paysage, texte doublé, deux thèmes) |
| Journal et export | journal V3, export « sans coordonnées » avec une seule règle pour le texte, les tableaux et les objets | `tests/journal-v3.mjs` 75/75 |
| Accessibilité et rendu | axe-core sur 8 écrans, zones de toucher mesurées au doigt, texte à 200 % | `tests/acces-v3.mjs` 127/127 |
| Couverture des spots | fiches demandées par Félix ; zones à un seul éditeur | `node tests/couverture-v3.mjs --cloture` |
| Contrôle de clôture | registre `scripts/ecarts.mjs`, pare-feux et sabotage | `tests/pare-feux.mjs` 2 569/2 569 |

Corrections du contrôle n° 5 (24 et 25 déc.), une par défaut, avec leur test (rapport `PHASE-10-CONTROLE.md`) :

| N° | Correction |
| --- | --- |
| CT-91 | Liste d'un groupe : les « ! » qu'elle couvre sont masqués et nommés |
| CT-92 | Bulle : elle ne descend plus sous la barre d'onglets ; les dangers et « Fiche » restent visibles |
| CT-93 | Export : plus aucune position ne passe (JSON, adresse web, `|`, `&`, « puis », « vers », degrés-minutes, altitude, lien de carte encodé) |
| CT-98 | Export : des heures, des poids, ou une direction et une vitesse ne sont plus retirés à tort |
| CT-94 | Preuve positive : les tests comptent leurs cas |
| CT-95 | Météo : sur un petit écran, le bandeau passe sous la carte |
| CT-96 | Tous les tests d'écran tournent à une heure fixée |
| CT-97 | Texte agrandi : les « +N » ne couvrent plus la pastille voisine ; rien n'est calé sous la barre d'onglets |
| CT-99 | La bulle d'un spot sans météo le dit |
| CT-100 | « À vérifier » partout (Félix, 25 déc.) |
| CT-101 | Noms des spots sans équivoque ; l'en-tête sur ordinateur prend sa largeur réelle |
| CT-103 | Grammage : champs au style du Design System ; captures prises après le chargement des photos |
| CT-104 | Tests sans listes vides |
| CT-105 | Mise à jour : le rechargement attend la page et non toutes ses ressources |
| CT-106 | Panneau de la Météo au-dessus de la barre d'onglets |
| CT-107 | Le nom du spot choisi n'est plus coupé par sa bulle |
| CT-108 | Paysage : boutons de la carte sur une ligne |
| Félix, 25 déc. | Feuille de position refaite comme le prototype validé (Automatique ou Manuelle, champ seul, petite carte avec « Poser l'épingle ici », « Utiliser cette position ») ; entière à 360 px au texte de son téléphone ; l'épingle n'est jamais la position du téléphone sous un autre nom (PRV-01) |

CT-102 est conforme à MAP-04 : le compteur compte les pastilles dessinées dans la vue de l'onglet, et la Météo masque moins de carte que la Carte.

## 4. Justification des changements

Chaque changement découle d'une spécification validée (phase 9), d'une décision de Félix consignée au journal ou d'un défaut d'un contrôle. Aucune règle de sécurité n'est assouplie.

### Solutions comparées

**1. Spot sans fenêtre de marée documentée (décision de Félix, 24 déc. 2026)**

| Solution | Avantages | Inconvénients |
| --- | --- | --- |
| Ne rien évaluer : « à vérifier » seul | simple | un coup de vent n'y est jamais dit ; contraire à « sécurité jamais cachée » |
| Inventer un créneau (par exemple la journée de 8 h à 20 h) | montre une note | une note inventée, interdite (« aucune fabrication ») |
| **Recommandée et faite : règles communes (vent et rafales, houle, vigilance, âge de la prévision, fermeture) lues sur la journée entière** | un danger avéré donne « Non recommandé », avec sa raison ; la prudence (force 5, vigilance jaune) est dite ; aucune note inventée | un danger du matin compte encore le soir (choix prudent, conforme à « la journée entière ») |

**2. Export « sans coordonnées »**

| Solution | Avantages | Inconvénients |
| --- | --- | --- |
| Liste de formes connues, l'une après l'autre (avant le 24 déc.) | peu de retraits à tort | chaque contrôle trouvait une nouvelle fuite |
| Retirer tous les nombres décimaux | aucune fuite | notes et mesures abîmées |
| **Recommandée et faite : une seule règle de valeurs pour le texte, les tableaux et les objets** (deux nombres qui tiennent dans une latitude et une longitude, à la précision d'une position), plus le nom des champs, les degrés-minutes et les adresses décodées | les formes connues ne passent plus ; les heures et les mesures restent | une coordonnée isolée de sa voisine par plus de trois valeurs dans un tableau, ou au format NMEA, passerait encore (mineur, § 10) |

**3. Petit téléphone (Félix, 24 déc. 2026, 14 h 45 : « réduis le nombre d'éléments »)** : la bulle et le panneau sont bornés, avec moins de lignes ; le bandeau passe sous la carte ; « Couches » s'efface en paysage. Seule solution conforme à la consigne ; la sécurité reste sur le pied de la bulle.

### Mise en œuvre pas à pas

**Regarder la V3 sans rien publier (Félix, 5 minutes)**
1. Ouvrir la proposition en brouillon sur GitHub (lien dans le message de soumission).
2. Ouvrir les captures envoyées dans la conversation : chaque écran, sur téléphone et sur ordinateur, en clair et en foncé.

**Publier la V3, si Félix le décide (une fois, 2 minutes)**
1. Sur la page de la proposition, vérifier que la ligne des contrôles est verte (coche verte).
2. Cliquer sur « Ready for review », puis « Merge pull request », puis « Confirm merge ».
3. Attendre environ 2 minutes, puis ouvrir `https://felixmuzellec.github.io/spumy/bord-v3/`.

La V2 reste à l'adresse habituelle. Pour revenir en arrière, il faut annuler la fusion (« Revert » sur la même page).

**Déployer le relais de la vigilance** : `scripts/relais-vigilance/LISEZMOI.md`, inchangé depuis le 10 déc. (15 minutes, compte Météo-France et compte Cloudflare gratuits). D'ici là, l'application dit « Vigilance non lue ».

## 5. Livrables

- **Code** : `src/bord/v3/`, `src/core/` (position, routage, météo, marée, soleil), `src/app/presentation/`, `src/app/v3/`, relais `scripts/relais-vigilance/`.
- **Application construite** : `bord-v3/`.
- **Tests** : `tests/*-v3.mjs`, `tests/calibration.mjs`, `tests/couverture-v3.mjs`, `tests/upgrade.mjs`.
- **Registres** : `docs/rapports/v3/PHASE-10-ECARTS.md` (généré), `PHASE-10-RESULTATS.json`, `PHASE-10-CONTROLE.md` (cinq contrôles), `data/specifications-v3/decisions-testees.json`.
- **Captures** : `docs/rapports/v3/captures-phase-10/` (envoyées à Félix, téléphone et ordinateur, clair et foncé).

## 6. Git et état du dépôt

- **Branche et commits** : 243 commits devant `main` sur la branche de la phase (phases 2 à 10, empilées), tous poussés ; aucun commit dans `main`.
- **Proposition** : une proposition en brouillon vers `main` porte la mise à jour de la V3 en ligne. La proposition n° 31, vers la branche de la phase 9, reste ouverte.
- **V2** : seul le numéro de construction change, à cause des modules de marée et de soleil déplacés, qui gardent les mêmes exports. `test:upgrade` (mise à jour sans perte) est vert.
- **Secrets et données personnelles** : aucun secret ; aucun spot personnel ; rien du journal de Félix.

## 7. Preuves

Registre exécuté le 26 déc. 2026 à 01 h 01 UTC, sur le commit `3195f93` (après la validation de Félix ; dernière correction : un nom sur la carte, trouvé par la CI à la date du jour) (`node scripts/ecarts.mjs --executer`, code 0). Les 20 suites sortent avec le code 0.

Il a été repassé plusieurs fois : chaque changement de test périme le registre. Trois corrections ont été trouvées par la CI :
- le sabotage de la clôture ;
- le test CT-51 à la date du jour ;
- le rechargement de `test:upgrade`.

Un passage précédent a vu une fois `perf-v3` à 260 ms de blocage sur la Météo, au lieu de 200 ms au plus. Rejouée seule deux fois juste après, la mesure a donné 112 ms et 86 ms. Le passage final est vert.

| Suite | Durée | Code |
| --- | --- | --- |
| `bord-v3` | 1 371 s | 0 |
| `pare-feux-sabotage` | 166 s | 0 |
| `acces-v3` | 144 s | 0 |
| `perf-v3` | 102 s | 0 |
| `recette-v3` | 53 s | 0 |
| `calibration` | 40 s | 0 |
| `specifications-v3` | 21 s | 0 |
| `contrat-ign` | 13 s | 0 |
| `moteur-bord-v3`, `services-v3`, `upgrade` | 9 s, 8 s, 6 s | 0 |
| `design-v3`, `journal-v3`, `journee-v3`, `knowledge`, `layers`, `pare-feux`, `presentation-v3`, `socle`, `spots-v3` | 2 s au plus | 0 |

CI : les 8 contrôles sont verts sur `270d472` (`tests`, `parcours (fixe)`, `parcours (aujourdhui)`, `statique`, `ecrans`, `collecte`, `contrat`, `ign`). Le délai des parcours passe à 45 minutes : `bord-v3` seul dure environ 23 minutes.

Autres commandes exécutées le 25 déc. :
- `node scripts/kpi/mesurer.mjs --verifier` : code 0, 37 indicateurs, aucun recul ;
- `python3 -I tests/brand.py` : code 0, 50/50 ;
- `node tests/couverture-v3.mjs --cloture` : code 0, 6/6, 34 zones ;
- `node scripts/ecarts.mjs --cloture` : code 0.


## 8. Résultats fonctionnels et qualité

| Critère de la barre de sortie | Preuve | État |
| --- | --- | --- |
| 1. Exigences | registre : 76 acceptées, avec tests présents, lancés et verts ; 6 reportées par Félix | tenu |
| 2. Tests d'acceptation | 168 critères verts ; 27 hors BORD reportés par Félix | tenu |
| 3. Écrans | 0 écart d'écran ouvert ; captures à 320, 390 et 1 280 px, clair et foncé | tenu |
| 4. Accessibilité | `acces-v3` 127/127 (axe, clavier, texte à 200 %, plein soleil) | tenu |
| 5. Performance avec qualité | `perf-v3` (budgets) et T-PERF-07 (définition des images) verts | tenu |
| 6. Sécurité | `pare-feux` et `pare-feux-sabotage` verts ; tests SEC verts | tenu |
| 7. Indicateurs | `mesurer.mjs --verifier`, aucun recul | tenu |
| 8. Relecture indépendante | 0 bloquant, 0 majeur ouvert ; chaque constat a sa réponse (§ 3, § 10) | tenu |
| 9. Rapport | chiffres du registre, contrôlés par `ecarts.mjs --cloture` | tenu |
| 10. Remarques de Félix | toutes au journal, construites ou reportées par lui | tenu |
| 11. Icône d'application | `tests/brand.py` ; captures `icone-iphone.png`, `icone-android.png` | tenu |
| 12. Couverture des spots | `couverture-v3.mjs --cloture`, `spots-v3` | tenu |
| 13. Règle permanente de qualité | contrôle de clôture et son sabotage verts | tenu |

Ce qui reste incertain :
- le format de la réponse de Météo-France, tant que le relais n'est pas déployé (INFÉRÉ) ;
- aucun essai auprès d'utilisateurs (reporté par Félix).

## 9. Matrice des exigences

Le tableau complet est dans `docs/rapports/v3/PHASE-10-ECARTS.md`, généré et contrôlé.

Reportées par Félix (journal), avec leur phase :

| Exigence | Phase | Décision |
| --- | --- | --- |
| BAT-06, BAT-07, BAT-08, BAT-09, MET-02 | 11 | report du mode BATEAU |
| OFF-05 | 13 | report de la synchronisation (16 déc. 2026, 12 h 07) |

## 10. Red-team et risques

**Contrôles menés :**
- cinq contrôles indépendants ;
- une relecture par un agent qui n'a pas écrit le code après chaque lot de corrections, dont quatre les 24 et 25 déc. ;
- essais de sabotage des règles (PF-45) ;
- 50 variantes d'export forgées.

**Risques résiduels acceptés (mineurs) :**
- **Pastille déplacée à la main** : une pastille amenée par la personne contre la barre d'onglets peut y être coupée. La page défile pour la montrer, et le cadrage automatique ne la met jamais là.
- **Nom posé dessous** : il peut passer sous la barre dans le même cas.
- **Export** : une coordonnée glissée dans un tableau loin de sa voisine, ou au format NMEA, passerait encore. Ce sont des formes forgées : l'application n'écrit jamais ainsi.
- **Danger du matin** : il compte jusqu'au soir pour un spot sans créneau. C'est le choix prudent, conforme à « la journée entière ».

### Menaces actuelles et parades

Veille faite le 25 déc. 2026.

- **Vers npm de la famille Shai-Hulud.**
  - SANDWORM_MODE (Socket, 20 févr. 2026) : paquets typosquattés qui volent les jetons npm et GitHub et ajoutent de faux serveurs MCP dans les assistants de code.
  - ChainDrop (Unit 42, 6 août 2026) : plus de 400 paquets republiés avec un script `preinstall`.
  - Parade dans SPUMY : installation sans scripts (`npm ci --ignore-scripts`, `.npmrc`), verrou de version, délai de 7 jours sur les nouvelles versions (PF-47), aucun jeton de publication npm dans le dépôt.
- **Actions GitHub compromises et réactivées** (The Hacker News, 25 sept. 2026). Les étiquettes de version des actions `actions-cool` pointaient encore sur le code malveillant après leur réactivation.
  - Parade dans SPUMY : chaque action est épinglée par son empreinte complète, contrôlée par `tests/actions-epinglees.mjs` ; `persist-credentials: false` ; aucun secret dans les Actions.
  - Les mises à jour de Dependabot (proposition n° 33) restent à relire avant toute fusion.
- **Injection dans la page** : politique de sécurité stricte (`script-src 'self'`), contrôlée par les tests.

## 11. Qualité et conformité

- **Aucune fabrication** : chaque chiffre de ce rapport vient d'une commande exécutée ou d'un fichier du dépôt.
- **Décisions de Félix** : aucune décision validée n'est retirée. La décision du 11 déc. sur le libellé « Non vérifié » est changée par Félix lui-même (25 déc. 2026, journal).
- **Mode BATEAU** : intact (couches, e2e).
- **Spots V2** : aucun n'est supprimé.
- **Design System** : appliqué ; les seuls compléments sont les états du document 04.
- **Captures** : chaque écran, téléphone et ordinateur, clair et foncé, envoyé à Félix avant sa validation.

## 12. Questions utilisateur et décisions attendues

1. **Validation de la phase 10.**
   - Valider (« VALIDATED ») ou dire ce qu'il faut reprendre.
   - Recommandation : valider. Les 13 critères sont prouvés (§ 8).
2. **Publication de la V3 en ligne** : fusionner ou non la proposition en brouillon (§ 4, pas à pas). La V2 reste en ligne dans les deux cas.

Déjà ouvertes, non reposées :
- la Carte l'après-midi avant un coup de vent (contrôle n° 4) ;
- l'ouverture de la bulle d'un spot groupé en quatre touchers (AC-UX-10) ;
- le déploiement du relais de la vigilance.

## 13. Prochaine phase proposée

Phase 11, avec son propre jeton « APPROVED — PROCEED TO PHASE 11 ».

Premiers travaux :
- le mode BATEAU (reporté) ;
- les demandes consignées « REPORTÉE EN PHASE 11 » au journal ;
- les mineurs du § 10.

## 14. Arrêt

La phase 10 est soumise à Félix le 25 déc. 2026 et validée par lui le 26 déc. 2026 à 0 h 40. Statut : **VALIDATED**.

Aucune phase 11 ne démarre sans son jeton. Aucune fusion dans `main` n'est faite sans l'accord de Félix.

Sources de la veille :
- [Socket, SANDWORM_MODE, 20 févr. 2026](https://socket.dev/blog/sandworm-mode-npm-worm-ai-toolchain-poisoning)
- [Unit 42, ChainDrop, 6 août 2026](https://unit42.paloaltonetworks.com/chaindrop-npm-worm-analysis/)
- [The Hacker News, actions compromises réactivées, 25 sept. 2026](https://thehackernews.com/2026/09/compromised-github-actions-came-back.html)
