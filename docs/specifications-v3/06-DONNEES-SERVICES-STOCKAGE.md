# 06 — Contrats de données et d'interaction : interface, services, stockage

Phase 9 V3, 1er déc. 2026. Statut : **PROPOSÉ, soumis à la validation de Félix**. Base : `docs/ARCHITECTURE-V3.md` (phases 2 et 4), contrats JSDoc actuels (`src/core/contracts/index.js`, phase 4), décisions V3-009 à V3-013 et du 23 nov. 2026 à 19 h 07, documents 02 à 04 de cette phase.

Référentiel, phase 9 : « définir les contrats de données et d'interaction entre interface, services et stockage ; spécifier les données, API, permissions, erreurs et solutions de repli ; préciser la position dynamique commune ; spécifier séparément le routage automobile ≤ 60 minutes pour BORD et les règles d'accès nautique réellement présentes/validées pour BATEAU ; spécifier journal, offline et synchronisation ».

## 1. Frontières

```
Interface (src/app, phase 10)
   │  lit seulement des objets Ranked, Fiche, JournalVue (contrats § 2) ; formate par src/app/presentation (04 § 1)
   ▼
Moteurs (src/bord/v3, src/bateau) ── purs : entrées qualifiées → sorties typées ; aucun appel réseau, aucun stockage
   ▲
Services (src/core) : position, adaptateurs (Open-Meteo, IGN, fond de carte, vigilance, GitHub), marée, soleil
   ▲
Stockage (src/core : idb, storage, persist) : journal, profil, spots personnels, versions d'ajustement, caches
```

Règles : l'interface n'appelle jamais un service sans passer par son adaptateur ; un moteur ne lit jamais le stockage ; une erreur est une `SpumyError` (ARCHITECTURE-V3 § 11.4), jamais une valeur par défaut.

## 2. Contrats de données V3 (cibles de la phase 10)

Les contrats actuels de `src/core/contracts/index.js` datent de la phase 4 et précèdent le contrat du moteur. **Écart relevé** : ils décrivent une sécurité à trois états (`ok`, `verify`, `nr`), des paliers 1 à 5 et trois niveaux de précision, alors que le contrat a cinq états, six classes et sept niveaux de publication. Ils seront remplacés à la phase 10 par ceux-ci (PF-19 : rien n'est changé dans `src/` avant l'approbation). Types en JSDoc, contrôlés par `tsc --checkJs` (V3-020) ; heures en UTC ISO 8601 ; unités canoniques.

```
Position        { lat, lon, precisionM|null, source: "DEVICE"|"MANUAL", at, validUntil,
                  permission: "granted"|"denied"|"prompt"|"unavailable", explicit, label }          (inchangé)
Qualified<T>    { value: T|null, unit, source, at|null, ageMin|null, resolution|null,
                  type: "mesurée"|"prévision"|"calculée"|"fournie_utilisateur"|"estimation"|"inconnue" } (inchangé)
Route           { spotId, minutes|null, km|null, source: "IGN"|"estimation", verified, at, validUntil, originRounded } (+ km)
SpotSecurite    { engagement: 1|2|3|null, accesMaree: "libre"|"contrainte"|null, contrainteMaree: string|null,
                  fenetreSecurite: {avantBM, apresBM}|null, houleMaxM: number|null, coefMaxCourant: number|null,
                  reglementation: {statut: "lue"|"a_verifier"|"non_lue", regles: Regle[]}, consignes: Consigne[] }
Regle           { zone, espece, taille|null, periode|null, quota|null, source, verifieLe }
Safety          { etat: "BLOCKED"|"DANGER"|"INSUFFICIENT_DATA"|"CAUTION"|"SAFE",
                  affichage: "non_recommande"|"a_verifier"|"prudence"|"aucune_alerte",
                  raisons: {regle, texte, source, at}[], prudences: string[], nonEvalues: string[], pireHeure|null, donneesA }
Critere         { k: "fenetre"|"coefficient"|"lumiere"|"vent_mer", points|null, max, connu, raison, source, niveau: 1..5 }
FavModele       { valeur|null, bas|null, haut|null,
                  publication: "nombre"|"classe"|"fourchette"|"qualitatif"|"aucune"|"non_recommande"|"hors_plage",
                  classe: 1..6|null, criteres: Critere[], presence: {P|null, Pbas, Phaut, limite: "saison"|"eau", niveau},
                  fenetre: {debut, fin}|null, raison|null, versionModele }
Ajustement      { valeur, multiplicateur, part (w de 03 § 4.4, 0 à 1), limiteParBorne: boolean, sorties, avecPrise, q05, q95, version, at, b0, bornes } | null
Favorability    { modele: FavModele, ajustement: Ajustement, affichee|null }   (affichee = ajustement?.valeur ?? modele.valeur)
Confidence      { valeur, niveau: "haute"|"moyenne"|"faible", dimensions: {id, valeur, raison}[6], limitante, sortiesAjustement|null }
Ranked          { spot, route, safety, favorability, confidence,
                  groupe: "documente"|"a_verifier"|"hors_plage"|"non_recommande"|"exclu",
                  rang|null, exAequo: string[], reserve: boolean, raisonRang|null, raisonsVerifier: string[], raisonExclusion|null }
JournalEntry    { id, mode, pecheur, spotId|zone, debut, fin|null, effortMin|null, pauses: {debut, fin}[],
                  issue: "capture"|"sans_capture"|"resultat_inconnu"|"incomplete"|"annulee"|"absence_saisie",
                  bilanConfirme: boolean, prises[], conditions {prevues, observees}, leurres[], notes,
                  derangement: boolean, importeDe: string|null, suivieEnDirect: boolean (Start avant la première prise ; information seulement, jamais un filtre : D1 refusé le 3 déc. 2026),
                  instantane: {favorabiliteAffichee, favorabiliteModele, publication, confiance, versionModele, versionAjustement|null} | null,
                  version, misAJour }
VersionAjustement { spotId, pecheur, version, at, sorties, theta, q05, q95, b0, bornes, versionModele, remiseAZero: boolean }
Profil          { schema: "spumy-profil", version, pecheur: {id, nom}, bateaux[], affichage {ordreOnglets, photoHome, theme, modeTerrain}, sauvegarde {depot, etat} }
Spot            { id, nom, origine: "v2_preserved"|"v3_researched", position: Qualified<{lat, lon}>, acces (fiche `access` : stationnement, approche, marche, difficulté, restrictions),
                  milieu (fiche `environment`), azimutCoteDeg: Qualified<number>|null, fenetres (fiche `tide_approaches.<montante|haute|descendante|basse>.valeur[]` : `{reference "BM"|"PM", debut_h, fin_h, priorite "prime"|"bon"}`, avec le statut de la phase ; `windows.habituelles`, INCONNU dans les 98 fiches au 4 déc. 2026, ne prime que s'il est renseigné et sourcé), coefficients (fiche `tide_approaches.coefficients`),
                  securite: SpotSecurite, especes[], qualite {statut, completude, criteres}, sources[] }   (lu depuis `data/spots/fiches/*.json`, schéma `spot-v3.schema.json`)
Fiche           { spot: Spot, ranked: Ranked|null, conseilLeurres: ConseilLeurres|null, apresSorties: ApresSorties|null, indicateursDuJour: Qualified<number>[] }
ConseilLeurres  { cible, grammage {min, max, raison}, couleurs[], animation, raisons[], source }   (04 § 9.1 ; jamais tiré de la boîte personnelle)
ApresSorties    { sorties, avecPrise, manquantes {sorties, avecPrise}, effets: {texte, etabli: boolean}[], part|null }   (03 § 6 ; rien sous le seuil)
JournalVue      { spotId, sorties, poissons, derniere|null, apresSorties: ApresSorties }   (bulle de la carte, AC-P4-03)
```

Correspondance fiche → `SpotSecurite` (lecture à la phase 10, sans valeur devinée) : `safety.engagement` → `engagement` ; `safety.acces_maree` : `{statut: "INCONNU"}` → `accesMaree: null` (75 fiches sur 98), liste de codes (`isolement_au_flot`, `praticable_a_basse_mer_seulement`, `submersible_a_pleine_mer`, `acces_selon_maree`) → `accesMaree: "contrainte"` avec `contrainteMaree` = les codes, en clair à l'écran ; `windows.securite` → `fenetreSecurite` (heures avant et après la basse mer) ; `safety.houle_max_m` → `houleMaxM` (mètres) ; `safety.coef_max` → `coefMaxCourant` ; `safety.consignes` et `regulations` → `consignes`, `reglementation`. Le champ de fiche de D4 s'écrira `environment.azimut_cote_deg` (snake_case des fiches, avec sa source), ajouté au schéma à la phase 10. `environment.abri_houle` (Félix, 17 déc. 2026, 10 h 14 ; six postes de rade) → `abriHoule` : lu par le critère vent et mer et le conseil de leurres, jamais par la sécurité.

Unités : minutes pour les durées, heures entières pour `fenetreSecurite`, mètres pour la houle, nœuds pour le vent à l'affichage (vent demandé et calculé en m/s, `wind_speed_unit=ms`, pour comparer aux bornes de Beaufort de l'OMM, 04 § 7 ; conversion à l'affichage seulement) ; journée, mois et saison lus en heure de Paris (`Europe/Paris`), instants stockés en UTC ; âge d'une prévision = maintenant − heure de sa récupération (`ageMin`), l'heure de calcul du modèle étant gardée à part si le service la donne ; `Confidence.valeur` et `FavModele.valeur` sur 0 à 100 ; `pireHeure` et `donneesA` en ISO 8601 avec fuseau.

Règles de contrat :
- `null` veut dire inconnu, jamais « au vert » ; aucune fonction ne remplace un `null` par une valeur (REC-08).
- `Ranked.rang` n'existe que pour le groupe `documente`.
- `Favorability.affichee` est la seule valeur lue par l'interface pour la couleur, le chiffre, le filtre et le rang.
- `JournalEntry.instantane` est écrit une fois, au départ de la sortie, et n'est jamais recalculé (JRN-06).
- Les champs V2 de Pertinence et de boîte complète sont lus une fois à la migration, puis ignorés (REC-02).
- `JournalEntry.conditions.prevues` est écrit au Start (valeurs prévues des variables du moteur sur le créneau, modèle et heure de la prévision) et n'est jamais réécrit ; que l'apprentissage le lise à la place de `observees` est validé par Félix (3 déc. 2026, 18 h 25) ; une sortie saisie après coup lit la prévision archivée de son créneau (document 03 § 3.2).
- `Spot.azimutCoteDeg` (nombre ou `null`, avec sa source) : orientation de la côte du spot, pour le vent rapporté à la côte (D4, accepté par Félix le 3 déc. 2026, 17 h 59) ; `null` = pas de terme, jamais une valeur devinée.

**Lecture des fiches V3 par le moteur (phase 10, `src/bord/v3/fiche.js`, testée sur les 98 fiches)** : une rubrique `INCONNU` reste `null`, jamais une valeur V2 reprise en silence.

| Rubrique de la fiche | Entrée du moteur |
| --- | --- |
| `environment.milieu.texte` | `regime` (abri : havre, ria, estuaire, embouchure ; plage ; sinon roche), `regimeDeduit` (Confiance, domaine 80) |
| `conditions.defavorables.valeur.exposition_deg`, `conditions.favorables.valeur.abri_deg` | angles exposés et abrités (critère « vent et mer » sans azimut) |
| `tide_approaches.coefficients` (statut, valeur) | `plageCoef` (PT9-11) ; phases de marée → fenêtres (référence BM ou PM, heures, priorité) |
| `safety.engagement`, `houle_max_m`, `coef_max` | `engagement`, `houleMaxM`, `coefMaxDur` |
| `safety.acces_maree` et `windows.securite` | `isolement` : aucune contrainte → non ; contrainte sans fenêtre de sécurité documentée, ou accès inconnu → inconnu (D6-21) ; poste recouvert à marée haute (`submersible_a_pleine_mer`) ou atteint à basse mer seulement (`praticable_a_basse_mer_seulement`) : « Non recommandé » quand l'heure de pleine mer tombe dans le créneau, avec cette heure (Félix, 17 déc. 2026, 10 h 30) ; `acces_maree.quand.coefAbove` : seulement au-dessus de ce coefficient, sourcé (Térénez : 85) ; `acces_maree.quand.cote` = `basse_mer` (Portbail, Régnéville) : créneau coupé à la mi-marée, seule la partie plus proche de la basse mer est gardée, « Non recommandé » s'il n'en reste rien (Félix, 17 déc. 2026, 21 h 13) |
| `quality.criteres.QUAL-6` | `fermetureOfficielle` : non seulement si la règle locale est lue et sans réserve ; sinon inconnue |
| `quality.statut`, `quality.criteres.QUAL-3` | « preuves du poste » (statut, position contrôlée) |
| `access.stationnement` | accès connu (lacune « accès inconnu » sinon) |
| position | `cotentin` (règle de Confiance AP-08 seulement, jamais affichée, PF-09) |
| `legacy.champs_non_repris` (secteur, distance fixe, Pertinence) | jamais lus |
| `tide_approaches.port_maree`, sinon le port par défaut du guide V2 d'origine (règle V2) | port de marée ; registre commun `data/maree/ports.json` (30 ports des sept guides, réunis sans changement par `scripts/ports-maree-v3.mjs`) ; créneaux du jour (`src/bord/v3/creneaux.js`) : mêmes fenêtres et mêmes coefficients que le moteur V2 (test sur 198 journées-spots), lumière calculée à la position du spot ; sans port ni fenêtre : « Fenêtre non déterminable » et sa raison (REC-09) |

## 3. Services, API, permissions, erreurs, repli

| Service | Hôte | Ce qui est envoyé (minimum, PRV-03) | Délai, essais | Cache | Erreur | Repli à l'écran |
| --- | --- | --- | --- | --- | --- | --- |
| Prévision Open-Meteo | `api.open-meteo.com` | coordonnées du spot (ou de la grille Météo) | 8 s ; un essai sur erreur réseau ou 5xx | appareil, 1 h | `SERVICE_*`, `RESEAU_*`, `SERVICE_QUOTA` (réponse 429 : aucun nouvel essai avant l'heure suivante) | valeurs « inconnues » ; sécurité « à vérifier » ; marée et lumière restent |
| Marine Open-Meteo | `marine-api.open-meteo.com` | idem | idem | 1 h | idem | houle inconnue : poste engagé non recommandé, autre « à vérifier » |
| Géocodage IGN | `data.geopf.fr` | texte saisi ; coordonnées (inverse) | 5 s ; règles IGN | aucun | `SERVICE_*`, `RESEAU_DELAI` | coordonnées collées et épingle |
| Isochrone IGN | `data.geopf.fr` | position arrondie à 100 m | 10 s | 24 h par position arrondie | idem | estimation dégradée (§ 5) |
| Itinéraire IGN | `data.geopf.fr` | position arrondie, accès du spot | 8 s ; 4 appels/s, file unique | 24 h | `SERVICE_QUOTA`, `SERVICE_REPONSE_INVALIDE` | « ~N min, estimation » |
| Fond de carte | IGN (Plan IGN), OpenStreetMap en secours | tuiles de la vue | navigateur | cache HTTP seulement, aucun préchargement (V3-012) | — | « carte indisponible hors ligne » ; attribution du fournisseur affiché toujours visible (MAP-05, AC-P4-06) |
| Vigilance Météo-France | relais de Félix (V3-011, à construire) | numéro du département du spot (unité de Météo-France, jamais affichée comme un découpage) | 5 s | 1 h | `SERVICE_*` | « Vigilance non lue » et lien ; jamais « aucune vigilance » |
| Sauvegarde GitHub | `api.github.com` | contenu du journal, vers le dépôt privé de la personne | 10 s ; un essai | — | `SERVICE_AUTH`, `SERVICE_CONFLIT` | « N sorties à sauvegarder » ; rien n'est perdu |
| Archive de prévisions (épreuves, et journal depuis la décision du 3 déc. 2026, 18 h 25) | `historical-forecast-api.open-meteo.com` | coordonnées, créneau de la sortie | — | — | — | jamais affichée comme une note ; une sortie saisie après coup lit la prévision archivée de son créneau, une seule fois, gardée dans `conditions.prevues` avec sa source ; service indisponible ou créneau non couvert : la sortie reste au journal et compte à part pour l'apprentissage (document 03 § 3.2) ; usage gratuit seulement non commercial (V3-005) |

Délais et essais d'Open-Meteo, de la vigilance et de GitHub : **proposés** ici, à éprouver à la phase 10 ; ceux de l'IGN sont validés. Règles IGN (décision du 23 nov. 2026, 19 h 07, reprises telles quelles) : délais 5, 8 et 10 s ; un seul nouvel essai après 1 s plus 0 à 0,5 s, sur erreur réseau ou 502, 503, 504 ; `Retry-After` suivi s'il est de 10 s au plus ; 4 appels par seconde au plus ; annulation au changement de position ; réponses validées par `src/core/ign/reponses.js`.

**Sécuriser les données (Félix, 2 déc. 2026, AP-04 : « il faut absolument sécuriser les données API »)** :
1. **Second fournisseur en secours** pour la prévision : si AROME manque, ECMWF (déjà lu pour l'accord des modèles) remplace la valeur, avec sa source écrite et la Confiance baissée (un seul modèle) ; pour la mer, la source de secours reste à trouver (licence et accès sans clé à vérifier en phase 10).
2. **Dernière valeur connue** gardée sur l'appareil avec son âge, utilisée tant qu'elle reste valable (1 h pour la prévision), puis marquée « ancienne ». **Âge maximal (PT9-01, Félix, 4 déc. 2026)** : au-delà de 12 h (`ageMin` > 720), ou si la prévision ne couvre pas tout le créneau, la sécurité passe en « données insuffisantes » (« à vérifier »), au BORD comme au BATEAU ; la note peut rester calculée, affichée avec son âge.
3. **Contrôle quotidien** des services réels (contrat Open-Meteo et contrat IGN, déjà en place) : une panne ou un changement de format est vu le jour même.
4. **Validation de chaque réponse** (valeurs bornées, unités, heures) avant usage ; une réponse invalide vaut « inconnue ».
5. En dernier recours seulement, la fourchette de note (AP-04).

**Permissions du navigateur**

| Permission | Quand | Refus |
| --- | --- | --- |
| Géolocalisation | au premier lancement, une seule fois, puis sur « Me géolocaliser » | saisie manuelle au même écran ; aucune insistance |
| Stockage persistant | à la première sortie enregistrée | rappel de sauvegarder (V2, `persist.js`) |
| Fichiers (photo d'une prise) | au choix de la photo | la sortie s'enregistre sans photo |
| Aucune autre | ni notifications, ni caméra en direct, ni contacts | — |

**Politique de sécurité de la page** : `default-src 'none'` ; `script-src 'self'` ; `style-src 'self'` ; `font-src 'self'` ; `img-src 'self' data: blob:` plus les hôtes de tuiles (IGN, fond OpenStreetMap) ; `connect-src` limité aux hôtes du tableau (le relais de vigilance s'y ajoute quand il existe) ; `worker-src 'self'` ; `manifest-src 'self'` ; `base-uri 'none'` ; `form-action 'none'` (PF-47). La liste exacte des hôtes de tuiles est figée à la phase 10 et contrôlée par un test.

**Hébergement et en-têtes (PT9-04, décidé par Félix le 4 déc. 2026 : « un hébergeur gratuit »)** : à terme, une origine dédiée chez un hébergeur gratuit qui permet les en-têtes de sécurité (par exemple Cloudflare Pages et son fichier `_headers`, à comparer au moment venu) : la politique ci-dessus servie en en-tête, avec `frame-ancestors 'none'`, HSTS, Permissions-Policy et Trusted Types ; service worker en liste blanche d'hôtes. Mise en place en fin de projet, après les essais de la carte et du hors-ligne ; le compte est créé par Félix à ce moment-là (test T-SEC-04). D'ici là, GitHub Pages et la politique en balise restent.

**Budget d'appels** (offre gratuite d'Open-Meteo : moins de 10 000 appels par jour, 5 000 par heure, 600 par minute, https://open-meteo.com/en/terms) : les spots sont regroupés par requête (plusieurs coordonnées par appel), une prévision par point et par heure au plus (cache d'une heure) ; l'archive n'est lue qu'une fois par sortie saisie après coup, puis gardée dans `conditions.prevues`. Le budget est mesuré à la phase 10 (98 spots, prévision et Marine) et doit rester sous 10 % du quota quotidien par appareil.

**Jeton GitHub** : « fine-grained », limité au seul dépôt de la personne, avec une date de fin ; sur l'appareil seulement ; jamais exporté (PRV-02).

## 4. Position dynamique commune (BORD et BATEAU)

- **Deux sources** : `DEVICE` (géolocalisation du navigateur, avec la précision qu'il donne, qu'elle vienne du GPS ou du réseau de l'appareil) et `MANUAL` (saisie, coordonnées collées, épingle).
- **Contradiction résolue** : le référentiel (phase 9) cite une « localisation réseau/IP uniquement approximative ». La décision V3-010 (« pas de localisation par l'adresse IP », validée le 20 nov. 2026), PRV-03 et PF-22 l'excluent, et le journal passe avant le référentiel hors sécurité. La localisation « réseau » du référentiel reste couverte par la géolocalisation du navigateur, qui peut utiliser le Wi-Fi ou le réseau mobile, avec sa précision annoncée. SPUMY n'appelle **aucun** service de localisation par l'adresse IP.
- **Précision** : au-delà de 1 km, les temps de route sont « approximatifs » et la puce dit « ±2 km ».
- **Validité** (proposée, sans source : à régler à l'usage) : une position `DEVICE` vaut 15 min, puis « il y a N min » ; une position `MANUAL` vaut jusqu'à ce que la personne la change.
- **Confidentialité** : la position précise n'est gardée qu'en mémoire ; seule la position arrondie à 100 m sert de clé de cache (PRV-01) ; les dernières positions manuelles sont sur l'appareil, effaçables.
- **États** : les 9 de UX-V3 § 5 (POS-07).

## 5. Routage automobile (BORD seulement, ≤ 60 min)

Repris tel quel des décisions du 23 nov. 2026 (V3-009 ; 14 h 54 et 19 h 07) :
1. isochrone IGN voiture, 60 min, depuis la position arrondie ;
2. un spot est admissible si son **point d'accès** (RTE-04) est dans le polygone ; à défaut d'accès, le point routier le plus proche du poste donné par l'itinéraire, et le temps affiché le dit : « jusqu'au poste » (document 04 § 7, AC-P3-06) ;
3. **marge** : un spot dont l'accès est à moins de 3 km du bord du polygone est tranché par l'itinéraire (≤ 60 min) ; 3 km est une HYPOTHÈSE fixée par l'étalonnage ;
4. temps exact par itinéraire pour chaque spot montré (Top, fiche ouverte) ;
5. **dégradé** : distance à vol d'oiseau × 1,4 sur 60 km/h (HYPOTHÈSE), marqué « estimation », jamais présenté comme « à 60 min » vérifié ;
6. **étalonnage** (préalable à la mise en ligne) : CI qui atteint l'IGN, départs depuis des centres-villes publics ; accord polygone–itinéraire attendu à 98 % au moins hors marge ; coefficient dégradé fixé sur les 98 spots du registre (`data/spots/registre.json`) ; une dizaine de trajets réels notés par Félix. Un écart moyen de plus de 15 % aux temps réels est une décision de Félix (À DÉCIDER), jamais une correction silencieuse.

Le filtre de 60 min est un filtre opérationnel (document 02 § 4), jamais un bonus.

## 6. Accès nautique (BATEAU) : ce qui est réellement validé

| Règle | Statut | Ce que la V3 fait |
| --- | --- | --- |
| Aucun seuil routier en BATEAU (RTE-03) | validé | aucun appel IGN en BATEAU |
| Distance à un abri choisi par la personne (Division 240, SEC_ARMEMENT) | spécifiée, **À VALIDER** (BAT-04, questions 16 à 25) | distance à vol d'oiseau aux abris choisis, en milles, écrite « à vol d'oiseau, ne tient compte ni des terres ni des dangers » ; aucune règle d'état tant que BAT-04 n'est pas validé |
| Temps de navigation | filtre Route **validé** (Félix, 3 déc. 2026, 17 h 46 ; `docs/SPEC-MOTEUR-BATEAU.md` § 5) | calculé seulement avec un profil complet (port, vitesse, temps maximal) : distance à vol d'oiseau sur ta vitesse, marquée « estimation, ne tient compte ni des terres ni des dangers » ; au-delà du temps maximal, zone rangée dans « Plus loin » avec ce temps ; jamais une note (BAT-07) |
| Itinéraire nautique, chenaux, dangers | aucune donnée validée | **non fait** ; la carte marine reste à étudier (V3-024, BAT-10) et ne remplacerait jamais une carte officielle |

## 7. Journal, hors ligne et synchronisation

**Stockage sur l'appareil** :
- IndexedDB pour le journal, les photos, les versions d'ajustement ; photos réduites à 1 600 px de côté et 1 Mo au plus avant l'enregistrement (photos du journal ; les images d'illustration servies suivent PT9-16 : `srcset` 720, 1 200, 1 600 et AVIF à qualité perçue égale, définition servie ≥ 2 fois la largeur affichée, comparaison d'images sans perte perceptible, T-PERF-07) (`JournalEntry.photos[]` : identifiants IndexedDB) ; **stockage plein** (`STOCKAGE_PLEIN`) : la sortie est toujours enregistrée sans sa photo, avec un message qui le dit et propose l'export ; jamais de perte silencieuse ; stockage local pour les préférences (V2 : `idb.js`, `storage.js`) ;
- schéma versionné ; chaque migration testée sur des états réels anonymisés (`tests/upgrade.mjs`, OFF-04) ; les clés V2 restent intactes après migration (`docs/MIGRATION-V3.md`) ;
- une sortie V2 sans prise renseignée devient `resultat_inconnu`, jamais `sans_capture`.

**Hors ligne** :
- l'application et le catalogue en cache par le service worker versionné (OFF-01) ;
- états : disponible hors ligne, obsolète, connexion requise, synchronisé, en attente, échec (OFF-02) ;
- marée et lumière calculées sur l'appareil ; la note n'est calculée qu'avec une prévision en cache, affichée avec son âge ; sans prévision, « — » et la raison ; prévision de plus de 12 h : sécurité « à vérifier » (PT9-01) ;
- signal « hors ligne » visible en permanence sur chaque écran, avec l'heure des dernières données (PT9-14, AC-P13-04) ;
- une sortie notée hors ligne est enregistrée sur l'appareil, puis sauvegardée au retour du réseau.

**Synchronisation GitHub** (V2 `ghsync.js`, `merge.js`, reprise) :
- facultative ; un dépôt privé par personne ;
- fusion sans perte : une sortie modifiée sur deux appareils garde les deux versions ; la plus récente est affichée, l'autre reste en historique ; le message de conflit propose « garder l'une, l'autre ou les deux » (OFF-05). Les deux textes de l'architecture (§ 6) et de UX-V3 (§ 12) se lisent ainsi ensemble : la fusion ne perd rien, la personne choisit ce qui s'affiche ;
- avant d'écrire, l'application lit les noms de pêcheur du dépôt ; un nom différent du sien déclenche l'avertissement (décision du 27 nov. 2026, 6 h 05) ;
- les versions d'ajustement sont sauvegardées avec le journal ; la remise à zéro d'un spot aussi. Après une fusion de journaux de deux appareils, les versions sont **recalculées** depuis le journal fusionné (jamais fusionnées entre elles) ; une remise à zéro faite sur un seul appareil l'emporte, datée. Le pêcheur est identifié par `pecheur.id` (stable), jamais par son nom.

**Export et import** :
- export du journal depuis le Journal et depuis Profil (D-15), au format V3 : JSON `{ schema: "spumy-journal", version, exporteLe, pecheur: {id, nom}, sorties: JournalEntry[], versionsAjustement: VersionAjustement[] }`, la version du schéma IndexedDB étant celle de `Profil.version` ;
- export partagé : coordonnées des spots personnels retirées si l'option est cochée (par défaut) ;
- import d'un autre pêcheur : sorties gardées avec `importeDe`, jamais mêlées au journal de la personne ni à sa note ajustée.

**Effacement** : tout le journal, un pêcheur importé, ou un spot personnel ; confirmation dans la page ; rien de stocké ailleurs que sur l'appareil et dans le dépôt de la personne (PRV-04).
