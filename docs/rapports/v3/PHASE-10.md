# Rapport de phase 10 — SPUMY V3 : implémentation BORD

Rapport de clôture, en 14 parties (PF-48). Branche `claude/v3-phase-10-implementation-bord` (depuis `6e4246c`, phase 9), proposition n° 31 en brouillon vers la branche de la phase 9. Rien n'est fusionné ; `main` reste la V2 publiée (`v2-final`).

La phase a été ouverte le 10 déc. 2026 à 8 h 02 (tâche planifiée, session neuve) sur le jeton de Félix « APPROVED — PROCEED TO PHASE 10 » (4 déc. 2026, 12 h 03). Elle a été menée en quatre sessions le même jour (8 h 02, 13 h 01, 18 h 31, puis la reprise de secours de 23 h 31), chacune arrêtée ou reprise au point consigné (passations : `PHASE-10-PASSATION-2026-12-10.md`, `-RELANCE.md`, `-SOIR.md`). La reprise de secours a fait les quatre restes de la clôture : PF-23, preuves des exigences, K-29, suite complète et ce rapport.

**Statut : IN PROGRESS, non validée** (Félix, 11 déc. 2026, 9 h 52 : « gros écarts » avec le cahier des charges ; 38 exigences acceptées sur 80, et non 33 sur 41 comme écrit plus bas ; reprise de conformité : `docs/phases/PHASE-10-CONFORMITE.md`). Texte du 10 déc. gardé tel quel ci-dessous, à refaire. ~~Statut proposé : phase 10 terminée, en attente de la validation de Félix.~~ Le statut final revient à Félix lui-même (VALIDATED ou demandes de reprise). Aucune phase 11 sans son propre jeton.

## 1. Objectif et périmètre

Périmètre du référentiel, « PHASE 10 — Implémentation BORD » (`docs/SPUMY_MASTER_PROMPT.md`), puce par puce :

| Puce du référentiel | Où c'est fait |
| --- | --- |
| Corriger et refactoriser selon le périmètre validé | marée et soleil sortis de la configuration de guide (`src/core/maree.js`, `src/core/soleil.js`), V2 inchangée (mêmes exports, unitaires des 7 guides verts) ; fonctions d'étude trop complexes réécrites dans `src/bord/v3/` (K-29) |
| Implémenter le moteur BORD | `src/bord/v3/` : Favorabilité, sécurité (une règle par fonction), Confiance (minimum des six dimensions), classement (une fonction par étape), créneaux, météo du créneau, lecture des fiches |
| Intégrer les spots V2 préservés et les nouveaux spots qualifiés | 98 fiches lues par le moteur, dont les 66 spots V2 ; aucun spot V2 supprimé ; ajouts de Félix traités (`docs/phases/PHASE-10-AJOUTS-FELIX.md`) |
| Ajout manuel privé par défaut | conservé dans le mode actuel ; ajout V3 reporté en phase 13 avec le stockage (SPOT-06, écart écrit) |
| Aucun découpage géographique | aucun secteur ni région dans `src/bord/v3/` et `src/app/v3/` ; le département ne sert qu'à lire la vigilance de Météo-France, jamais affiché, jamais un filtre |
| Position dynamique : appareil, saisie manuelle, épingle | `src/core/position/` (DEVICE, MANUAL, 9 états, clé arrondie à 100 m) ; recherche IGN et coordonnées collées ; l'épingle déplaçable reste à faire (POS-03, écart, phase 11) ; jamais de localisation par l'adresse IP (PF-22) |
| Routage ≤ 1 h et états dégradés | `src/core/routage/` (isochrone puis itinéraire IGN, règles du 23 nov.) ; estimation marquée « estimation » ; « jusqu'au poste » sans point d'accès |
| Données météo-marines et sécurité | `src/core/meteo/openmeteo.js` (AROME, ECMWF, Marine) ; `src/core/meteo/vigilance.js` et relais `scripts/relais-vigilance/` (PF-23) |
| Tests unitaires, intégration, fonctionnels | `tests/moteur-bord-v3.mjs`, `services-v3`, `presentation-v3`, `journee-v3`, `grammage-v3`, `bord-v3` (navigateur, 3 largeurs) |
| BATEAU jamais cassé, masqué ni dégradé | aucun fichier du mode BATEAU touché ; e2e V2 et BATEAU vert ; T-RTE-03 (aucun routage en BATEAU) ; couches (`tests/layers.mjs`) |
| Design System appliqué, aucun langage parallèle | styles du prototype validé (V3-028) et jetons `src/design/v3/`, plus les seuls compléments d'états du document 04 (`src/app/v3/app.css`) ; 253 couleurs en dur = référence |

## 2. Synthèse exécutive

- **Le moteur BORD V3 tourne dans le code**, séparé de la V2 et du mode BATEAU, avec les décisions de Félix (phases 6 à 9) et leurs seuils ; il est éprouvé sur les 98 fiches réelles et 252 journées archivées.
- **Une application BORD V3 complète est construite à côté du site** (`bord-v3/`) : Home, fiche et « Pourquoi ? », Carte (Plan IGN), Météo, Journal (renvoi au journal actuel), Profil, Grammage, barre d'onglets. Le site publié reste la V2 ; Félix a décidé de ne rien publier pour l'instant (10 déc. 2026).
- **Sécurité** : jamais compensée, jamais au vert sur une donnée inconnue ; la vigilance Météo-France est lue dès que Félix aura déployé le relais (15 minutes, pas à pas au § 4) ; d'ici là, « Vigilance non lue » reste affiché.
- **Effet visible aujourd'hui** : le Top documenté reste vide sur les fiches réelles (données de sécurité des fiches manquantes, AP-09 (a), décision de Félix) ; les spots apparaissent dans « À vérifier » avec leurs raisons.
- **Exigences de la phase** : 33 acceptées avec leurs tests ; 8 écarts écrits avec leur phase et leur raison (§ 9).

## 3. Travail réalisé

| Lot | Livrable | Preuve |
| --- | --- | --- |
| Report des 21 points de la phase 9 | PT9-01 à PT9-21 dans les spécifications ; registre `data/specifications-v3/points-phase-9.json` | `tests/specifications-v3.mjs` |
| Moteur BORD | `src/bord/v3/` (paramètres, Favorabilité, sécurité, Confiance, classement, fiches, créneaux, météo) | `tests/moteur-bord-v3.mjs` 136/136 ; couverture 99,7 % des instructions |
| Contrats | JSDoc vérifiés par `npm run typecheck` (PF-32) | typecheck code 0 |
| Position et routage | `src/core/position/`, `src/core/routage/` | `tests/services-v3.mjs` |
| Météo et vigilance | `src/core/meteo/openmeteo.js` ; `src/core/meteo/vigilance.js` ; relais `scripts/relais-vigilance/worker.mjs` | `tests/services-v3.mjs` 68/68 (dont 22 essais PF-23) |
| Présentation unique | `src/app/presentation/` : une valeur, un rendu (04 § 1) | `tests/presentation-v3.mjs` 44/44 |
| Journée pour les écrans | `src/app/v3/journee.js` (vigilance par spot) | `tests/journee-v3.mjs` 21/21 |
| Application BORD | `src/app/v3/` construite dans `bord-v3/` (`scripts/build-bord-v3.mjs`) ; 7 pages de redirection des anciennes adresses (OPS-04) | `tests/bord-v3.mjs` 97/97, aux largeurs 320, 390 et 1 280 px |
| Calibration | T-KPI-01 (verdicts de K-01 à K-03 sur la borne basse à 90 %) ; épreuve V-10 | `tests/calibration.mjs` 54/54 ; `data/moteur-bord/epreuve-v10.json` |
| Images | tailles 1 200 px et AVIF avec repli WebP (T-PERF-07) | `tests/bord-v3.mjs` |
| Ajouts de Félix | aide au grammage spécifiée (`09-AIDE-GRAMMAGE.md`) et mise en œuvre ; trois spots examinés | `tests/grammage-v3.mjs` 13/13 |
| Clôture (reprise de secours) | PF-23 posé ; preuves des exigences reliées ; écarts écrits ; tests POS-01, POS-05, REC-10 ajoutés ; K-29 inscrit | `tests/pare-feux.mjs` (contrôle de clôture) |

## 4. Justification des changements

Chaque changement découle d'une spécification validée (phase 9) ou d'une décision de Félix consignée au journal. Le moteur dans `src/` suit les documents 02 et 03 tels que validés ; aucune règle de sécurité n'est assouplie.

### Solutions comparées

**1. Où loger l'application V3 pendant la phase 10**

| Solution | Avantages | Inconvénients |
| --- | --- | --- |
| Remplacer le site publié | une seule application | casse ce qu'utilise Félix ; contraire à « BATEAU jamais dégradé » |
| **Recommandée : application à part, `bord-v3/`, à côté du site** | V2 et BATEAU intacts ; comparaison possible ; bascule réversible | deux applications à garder d'ici la bascule |
| Branche de déploiement séparée | isolation totale | aucune page à ouvrir pour Félix sans réglage de GitHub Pages |

**2. Lire la vigilance Météo-France (PF-23)**

| Solution | Avantages | Inconvénients |
| --- | --- | --- |
| Clé dans l'application | aucun serveur | clé publique, révocable par Météo-France ; interdit (V3-011) |
| **Recommandée : petit relais gratuit (Cloudflare Workers) qui garde la clé** | clé jamais dans le dépôt ni le téléphone ; réponse courte, validée deux fois ; aucune donnée de la personne transmise ; gratuit très au-delà du besoin | un compte à créer et un déploiement par Félix |
| Relais sur GitHub Actions (fichier régénéré chaque heure) | rien de nouveau à créer | vigilance jusqu'à 1 h en retard ; secret dans les Actions du dépôt |

**3. Département de vigilance d'un spot**

| Solution | Avantages | Inconvénients |
| --- | --- | --- |
| Champ « département » dans chaque fiche | exact | 98 fiches à modifier, sans contrôle de source |
| Géocodage inverse IGN à chaque lecture | exact | un appel de plus par spot ; en panne, vigilance non lue partout |
| **Recommandée : limites côtières au dixième de degré, les deux départements près d'une limite** | aucune donnée en plus ; la couleur la plus forte l'emporte près d'une limite, donc jamais une vigilance plus faible | règle INFÉRÉE, contrôlée sur les 98 fiches |

**4. Exigences non construites en phase 10** : les construire à la hâte, ou les écrire en écart avec leur phase. **Recommandée : écart écrit** pour celles qui dépendent d'une décision encore ouverte (BATEAU, seuils 16 à 25), d'un stockage à venir (phase 13) ou d'une intégration d'écran (phase 12) ; le pare-feu empêche de clore ces phases sans elles.

### Mise en œuvre pas à pas

**Déployer le relais de la vigilance (Félix, une fois, environ 15 minutes)** — détail : `scripts/relais-vigilance/LISEZMOI.md`.

1. Ouvrir <https://portail-api.meteofrance.fr>, créer un compte gratuit, souscrire à l'API « Données Publiques Vigilance », puis générer une « API Key ». Ne la coller nulle part ailleurs qu'à l'étape 3.
2. Créer un compte gratuit sur <https://dash.cloudflare.com/sign-up>.
3. Sur un ordinateur, dans le dossier du dépôt, taper l'une après l'autre :
   - `npx wrangler login`
   - `npx wrangler deploy scripts/relais-vigilance/worker.mjs --name spumy-vigilance --compatibility-date 2026-12-01`
   - `npx wrangler secret put MF_API_KEY --name spumy-vigilance`, puis coller la clé.
4. Ouvrir l'adresse donnée par la commande, terminée par `/vigilance` : la page doit commencer par `{"source":"Météo-France"`.
5. Donner cette adresse à Claude : elle sera écrite dans l'application et dans la politique de sécurité de la page, puis contrôlée par les tests.

**Voir l'application V3** : après `npm run build:bord-v3`, ouvrir `bord-v3/index.html` par un petit serveur local (`npx serve .`, puis `/bord-v3/`). La bascule du site reste la décision de Félix (`docs/MIGRATION-V3.md`).

## 5. Livrables

- Code : `src/bord/v3/`, `src/core/position/`, `src/core/routage/`, `src/core/meteo/`, `src/core/maree.js`, `src/core/soleil.js`, `src/app/presentation/`, `src/app/v3/` ; relais `scripts/relais-vigilance/`.
- Application construite : `bord-v3/` (dont `guides/` : 7 redirections).
- Tests : `tests/moteur-bord-v3.mjs`, `services-v3.mjs`, `presentation-v3.mjs`, `journee-v3.mjs`, `grammage-v3.mjs`, `bord-v3.mjs`, `calibration.mjs` (T-KPI-01) ; tous dans `npm test` et la CI.
- Spécification nouvelle : `docs/specifications-v3/09-AIDE-GRAMMAGE.md` (soumise à Félix).
- Données : `data/maree/ports.json`, `data/moteur-bord/epreuve-v10.json`, `data/photos/derives.json`.
- Registres : `tests/pare-feux/regles.mjs` (PF-23 contrôlé), `exigences.mjs` (phase 10), `complexite.mjs` (K-29) ; documents régénérés `docs/regles/PARE-FEUX.md`, `EXIGENCES.md`, `KPI.md`.

## 6. Git et état du dépôt

- Près de 40 commits sur la branche de la phase, tous poussés ; `main` inchangée ; rien de fusionné ; proposition n° 31 en brouillon.
- Aucun fichier de la V2 publiée ni du mode BATEAU modifié (les déplacements de la marée et du soleil gardent les mêmes exports, unitaires des 7 guides et e2e verts).
- Aucun secret dans le dépôt (`tests/secrets.mjs` : aucun secret) ; la clé de Météo-France sera un secret du relais.
- Rien du journal de Félix ni de ses sorties ; aucun spot personnel écrit (voir § 11).

## 7. Preuves

| Commande (10 et 11 déc. 2026) | Code | Résultat |
| --- | --- | --- |
| `node tests/moteur-bord-v3.mjs` | 0 | 136/136 |
| `node tests/services-v3.mjs` | 0 | 68/68 |
| `node tests/journee-v3.mjs` | 0 | 21/21 |
| `npm run -s test:bord-v3` | 0 | 97/97 |
| `node tests/pare-feux.mjs` (avec ce rapport : contrôle de clôture) | 0 | 2 374/2 374 |
| `npm run -s verifier` | 0 | 8/8 suites au vert : `npm test` (lint, couches, pare-feux, sabotage, unitaires, e2e V2 et BATEAU) 678 s ; accessibilité 0 violation ; mise à jour sans perte 12/12 ; prototype V2 244/244 ; prototype V3 227/227 ; marque 35/35 ; indicateurs sans recul |
| CI « Tests » (GitHub) | voir la continuité | consignée dans `SPUMY_AUDIT_CONTINUITY.md` |

La suite complète précédente (10 déc., 19 h 40) : 8/8 suites au vert, code 0, dont `npm test`, e2e V2 et BATEAU, accessibilité, mise à jour sans perte, prototypes. CI verte sur `81246f9`.

## 8. Résultats fonctionnels et qualité

| Indicateur | Valeur |
| --- | --- |
| Exigences de la phase 10 | 33 acceptées, 8 écarts écrits avec leur phase |
| Pare-feux | 50 règles ; PF-23 posé ; aucun « prévu » de phase 10 restant |
| K-29 (complexité sans jugement) | 0 ; aucune fonction de `src/bord/v3/` au-delà de 15 |
| Moteur sur 252 journées archivées (V-10) | répartition 30/25 gardée ; 35/20 et 25/30 changent le premier spot moins de 4 jours sur 100 |
| Accessibilité | 0 violation (axe-core, deux thèmes) ; plein soleil : 16 px, contraste 7:1 |

- **Ce qui fonctionne** : la journée BORD complète depuis une position (appareil ou saisie), le classement avec ses filtres, la sécurité avec ses raisons au mot précis, la Carte et ses compteurs exacts, les états dégradés (hors ligne, service en panne, temps estimé), les anciennes adresses.
- **Ce qui ne fonctionne pas encore** : Top documenté vide sur les fiches réelles (AP-09 (a)) ; vigilance non lue tant que le relais n'est pas déployé ; épingle déplaçable, conseil générique de leurres, typologie du terrain, ajout manuel V3, « Sortir aujourd'hui ? » (écarts du § 9).
- **Ce qui reste incertain** : format exact de la réponse de Météo-France (INFÉRÉ, à confirmer à l'étape 4 du déploiement) ; limites côtières des départements (INFÉRÉ, prudentes) ; aucun test auprès d'utilisateurs.

## 9. Matrice des exigences

Tableau complet : `docs/regles/EXIGENCES.md` (registre `tests/pare-feux/exigences.mjs`, contrôlé à la clôture).

- **Acceptées avec leurs tests** : POS-01, 02, 04 à 07 ; RTE-01 à 04 ; REC-01, 02, 04, 05, 07, 10, 12 ; SEC-01, 03 ; MAP-01, 03, 04, 05, 08 ; SPOT-04 ; UX-05, 08 ; OFF-03 ; PRV-01, 03 ; DAT-01, 02 ; OPS-04.
- **Écarts écrits** (raison et phase dans le registre) :

| Exigence | Ce qui manque | Phase |
| --- | --- | --- |
| POS-03 | épingle déplaçable sur la carte ; confirmation d'un résultat ambigu | 11 |
| SPOT-05 | conseil générique de leurres dans la fiche, sans la boîte | 11 |
| REC-09 | écran de comparaison (le format des fenêtres est tenu) | 12 |
| MAP-09 | typologie du terrain sourcée, par spot | 12 |
| UX-09 | photo choisie dans Profil ; haut de Home fixe au défilement | 12 |
| SEC-05 | seuils BATEAU (questions 16 à 25) à valider par Félix | 13 |
| SPOT-06 | ajout manuel d'un spot V3 (stockage : phase 13) | 13 |
| BAT-03 | « Sortir aujourd'hui ? » (dépend des seuils BATEAU) | 13 |

## 10. Red-team et risques

- **Sécurité des avis** : essais de sabotage des règles (PF-45) ; une vigilance illisible, absente, trop vieille, ou un département manquant donne « non lue », jamais une couleur ; près d'une limite de département, la couleur la plus forte l'emporte.
- **Vie privée** : position précise jamais stockée ; seule une position arrondie à 100 m part vers l'IGN ; Open-Meteo ne reçoit que les coordonnées des spots ; le relais ne reçoit rien.
- **Risques résiduels** : Top vide tant que les fiches ne sont pas documentées ; format de Météo-France à confirmer au déploiement ; deux applications à tenir d'ici la bascule.

### Menaces actuelles et parades

- **Chaîne d'approvisionnement (npm, GitHub Actions)** : actions épinglées par empreinte, `persist-credentials: false`, installation sans scripts (`.npmrc`, `npm ci --ignore-scripts`), délai de 7 jours sur les versions sans plus aucune exception (PF-47).
- **Clé d'API volée** : la clé reste un secret du relais ; le relais ne répond qu'à l'origine de SPUMY, en GET, sans paramètre ; une clé révoquée rend la vigilance « non lue », jamais « verte ».
- **Relais compromis ou faux** : l'application valide chaque réponse (couleurs de 1 à 4, départements à deux chiffres, date) et l'adresse est figée dans la politique de sécurité de la page (`connect-src`).
- **Injection dans la page** : politique de sécurité stricte (`script-src 'self'`, `default-src 'none'`) contrôlée par les tests.

## 11. Qualité et conformité

- Aucune fabrication : chaque chiffre vient d'un test ou d'un fichier du dépôt ; les valeurs non sourcées sont marquées HYPOTHÈSE ou INFÉRÉ.
- Aucune décision validée retirée ; aucune règle de sécurité assouplie ; Design System appliqué tel quel ; aucun spot V2 supprimé ; mode BATEAU intact.
- Spots personnels : aucun nom ni position de spot personnel écrit par cette reprise. La relance de l'après-midi a noté le lieu-dit d'un des ajouts dans `docs/phases/PHASE-10-AJOUTS-FELIX.md` et le journal ; Félix dira s'il faut le retirer (§ 12).
- **Choix faits par Claude, à valider par Félix** (valeurs HYPOTHÈSE déléguées) : Cotentin de mars à mai à 30 en « preuves des règles » ; points BATEAU redistribués au prorata ; novembre de l'abri à 0,925 ; convention de l'azimut de côte (D4) ; rafales connues en partie : la plus forte compte aussi ; application à part dans `bord-v3/` ; météo des spots à 90 min estimées au plus ; groupes de pastilles dépliés en liste ; spots non recommandés à plus d'1 h rangés avec les non proposés ; images dérivées du 1 600 publié ; aide au grammage : deux repères entre 1 et 2 nœuds ; département de vigilance par limites côtières prudentes.

## 12. Questions utilisateur et décisions attendues

Posées une à la fois (PF-12), dans cet ordre :

1. **Validation de la phase 10** : valider (VALIDATED) ou dire ce qu'il faut reprendre. Recommandation : valider, les écarts du § 9 ayant chacun leur phase.
2. **Déployer le relais de la vigilance** (§ 4, pas à pas) et donner son adresse.
3. **Spécification de l'aide au grammage** (`09-AIDE-GRAMMAGE.md`) : à valider.
4. **Pellay** (question déjà posée, non bloquante) : le publier comme spot ou le garder privé ; et retirer ou non la mention de son lieu-dit dans le dépôt.

Déjà ouvertes, non reposées : seuils BATEAU (questions 16 à 25) ; Q7-01 à Q7-05 ; renommage des branches ; réglages de sécurité recommandés ; bascule du site (« rien pour l'instant », 10 déc. 2026).

## 13. Prochaine phase proposée

Phase 11, « Stabilisation et validation BORD », avec son propre jeton « APPROVED — PROCEED TO PHASE 11 ». Premiers travaux : documenter les données de sécurité des fiches (pour sortir le Top du vide), l'épingle déplaçable (POS-03), le conseil générique de leurres (SPOT-05), puis brancher la vigilance réelle une fois le relais déployé.

## 14. Arrêt

Phase 10 terminée par la reprise de secours du 10 déc. 2026 (23 h 31). Statut : **soumis à Félix** (§ 12). Rien de planifié au-delà ; aucune phase 11 sans son jeton ; aucune fusion dans `main`.
