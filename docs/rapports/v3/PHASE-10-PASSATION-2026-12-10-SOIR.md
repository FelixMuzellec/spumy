# Phase 10 — rapport de passation de la relance du 10 déc. 2026 au soir

**ARRÊT AUTOMATIQUE — LIMITE DE CRÉDITS** · **PHASE NON TERMINÉE — REPRISE NÉCESSAIRE**

Relance planifiée du 10 déc. 2026, ouverte à 18 h 31 (heure de Paris), en session neuve, au point consigné par la passation de l'après-midi (`PHASE-10-PASSATION-2026-12-10-RELANCE.md`). Les restes 1 à 3 et les ajouts de Félix sont faits. En préparant le rapport de clôture, un contrôle à blanc des pare-feux (rapport `PHASE-10.md` posé puis retiré) a montré ce que la clôture exige encore : 45 contrôles, listés plus bas. Ils ne tiennent pas dans cette session ; arrêt au premier point sûr, sans contrôle sauté. Tout est commité et envoyé sur `claude/v3-phase-10-implementation-bord` (proposition n° 31, en brouillon). Reprise de secours planifiée par Félix : 10 déc. 2026 à 23 h 31.

## Fait dans cette relance

| Travail | Livrable | Preuve |
| --- | --- | --- |
| Reste 1 : Carte | `src/app/v3/carte.jsx` : fond Plan IGN attribué, aucune tuile hors de la vue ni hors ligne ; pastilles de 48 px (C-20) ; groupes dépliés en liste (C-22, AC-UX-10) ; filtres et compteurs (C-24, MAP-04, MAP-08) ; bulle avec « jusqu'au poste » (C-25, T-RTE-04) ; légende (C-23) ; aucune couche de terrain sans données | `tests/bord-v3.mjs` : T-AFF-09 (zooms 9 à 13), T-MAP-01, MAP-01, MAP-04, D-11, REC-07, aux 3 largeurs |
| Reste 1 : barre, en-tête, autres onglets | `nav.jsx` (UX-05, UX-08, ordre enregistré) ; `ecrans.jsx` (Météo de l'heure et poids du vent ; Journal : renvoi au journal actuel, rien de perdu ; Profil : ordre, plein soleil) | UX-05, UX-08 (clavier, défilement, rechargement) |
| Reste 1 : anciennes adresses (OPS-04) | 7 pages de redirection dans `bord-v3/guides/`, prêtes pour la bascule ; la V2 publiée n'est pas touchée ; position au pôle du guide, « à confirmer » | T-NAV-03 (7 adresses) ; pôles contrôlés contre `data/sites/*.config.js` |
| Reste 2 : T-KPI-01 | `scripts/calibration/verification.mjs` : intervalles à 90 % (rééchantillonnage, graine fixe), verdict sur la borne basse, aire ROC sur Favorabilité × durée jugée dès 50 prises et 50 bredouilles, pente sans verdict avant 400 sorties | `tests/calibration.mjs` 54/54 |
| Reste 2 : V-10 et T-MOT-20 | `scripts/epreuve-v3/v10.mjs` : vrai moteur construit avec 30/25, 35/20, 25/30, sur 252 journées archivées ; même premier spot 96,5 % (35/20) et 96,1 % (25/30) des jours ; écart de rang moyen 0,15 et 0,17 ; `data/moteur-bord/epreuve-v10.json` ; `src/` inchangé | `tests/moteur-bord-v3.mjs` 135/135 |
| Reste 3 : T-ACC-08, T-PERF-07 | mode plein soleil (16 px, 7:1, six onglets) ; images 1 200 px et AVIF dérivées des fichiers publiés (`scripts/photos-derives.py`, SSIM ≥ 0,97, AVIF gardé seulement s'il est plus léger : 23 sur 105) | `tests/bord-v3.mjs` |
| Ajout A : aide au grammage | spécification `docs/specifications-v3/09-AIDE-GRAMMAGE.md` (soumise à Félix) ; `src/app/v3/grammage.js` et onglet « Grammage » ; source primaire retrouvée (Thierry Cendrier, Peche.com, 6 juin 2024) | `tests/grammage-v3.mjs` 13/13 ; `tests/bord-v3.mjs` 89/89 |
| Ajout B : trois spots | Porte du Homet non intégré (une seule mention, accès non établi) ; Pointe du Millier = même poste que `trenaouret` ; Pellay hors du dépôt, question à Félix | `docs/phases/PHASE-10-AJOUTS-FELIX.md`, « Résultats » |

Contrôles de la relance (codes de sortie 0) : lint, typecheck, couches (0 écart, couleurs en dur 253 = référence), pare-feux 2 255/2 255, spécifications 543/543, journée 21/21, présentation 44/44. Suite complète (`npm run -s verifier`) : résultat consigné dans la continuité. Le mode BATEAU n'est pas touché ; aucun spot V2 supprimé ; aucune règle de sécurité assouplie ; aucun fichier de la V2 publiée modifié.

## Reste à faire pour clore la phase (contrôle à blanc des pare-feux)

1. **PF-23 (v3)** : relais de la vigilance Météo-France (clé hors du dépôt) et sa lecture dans l'application (SEC-03) ; le déploiement du relais demandera une action de Félix.
2. **Exigences de la phase 10 sans preuve inscrite** (`tests/pare-feux/exigences.mjs`, PF-46) : POS-01 à 07, RTE-01 à 04, REC-01, 02, 04, 05, 07, 09, 10, 12, SEC-01, 03, 05, MAP-01, 03, 04, 05, 08, 09, SPOT-04, 05, 06, BAT-03, UX-05, 08, 09, OFF-03, PRV-01, 03, DAT-01, 02, OPS-04. La plupart ont déjà leur test (moteur, services, présentation, journée, `bord-v3`) : il faut les relier. Restent à construire ou à écrire en écart : MAP-09 (typologie du terrain sourcée), SPOT-05 (leurres conseillés dans la fiche), SPOT-06 (ajout manuel d'un spot), UX-09 (photo choisie dans Profil, haut fixe), BAT-03 (« Sortir aujourd'hui ? », 16 scénarios BATEAU, sans toucher au mode BATEAU en ligne).
3. **K-29** : inscrire que `etatSecurite`, `classer` et `a1` sont réécrits dans `src/bord/v3/` (une règle par fonction, une fonction par étape).
4. Puis : `npm run -s verifier`, CI, rapport `docs/rapports/v3/PHASE-10.md` en 14 parties (PF-48), statut soumis à Félix.

## Choix faits par Claude, à dire à Félix (aucune règle de sécurité touchée)

- Carte : un groupe de pastilles se déplie en liste (un toucher par spot, sans chevauchement) plutôt qu'en cercle, illisible au-delà de quelques spots.
- Les spots « non recommandés » à plus d'1 h de route ne sont plus montrés sur Home et la Carte (le moteur les classait avant la distance) : ils rejoignent les spots non proposés.
- Images : sans les originaux, les tailles 1 200 et AVIF partent du 1 600 publié ; un AVIF plus lourd que le WebP n'est pas gardé. Avec les originaux, `scripts/photos.py` fera mieux.
- V-10 : la répartition de départ 30/25 est gardée ; les deux autres changent le premier spot moins de 4 jours sur 100.
- Aide au grammage : entre 1 et 2 nœuds, les deux repères sont montrés sans valeur entre eux ; en courant soutenu, le repère bateau (10 m) est montré au bord, dit comme tel.
