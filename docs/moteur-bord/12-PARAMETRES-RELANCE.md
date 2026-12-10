# Paramètres du moteur BORD remis en question (relance de la phase 9, passe 3)

3 déc. 2026. Demande de Félix (2 déc. 2026, 11 h 45) : remettre en question « comme tous les autres paramètres » chaque facteur, poids et seuil du moteur, avec ses sources ; poser une question quand une donnée de terrain manque. La lumière est traitée à part (`08-LUMIERE-PHASE-9.md`, `11-LUMIERE-VERIFICATION-RELANCE.md`).

**Méthode.** Relecture confiée à un agent séparé (lecture seule, sources primaires en ligne), puis contre-vérifiée par la session sur le dépôt (tables de `src/prototype-v3/modele.js`, copies de la V2) et sur le contrat (`docs/specifications-v3/02-CONTRAT-MOTEUR-BORD.md` § 0 bis). Pages non ouvertes par l'agent (refus du réseau) : liens doi.org de de Pontual 2023 et d'Edwards 2025, le 4 pages Bargip ; de Pontual 2023 a été lu dans Archimer, Edwards 2025 par son résumé seulement.

**Règle.** Les tables V2 sont gardées par décision de Félix (AP-02, AP-03 « ne rien changer », 2 déc. 2026). Toute valeur changée ci-dessous est donc une **proposition de changement**, présentée à Félix avec son impact, jamais appliquée d'office. Ce qui est corrigé tout de suite, ce sont les niveaux de preuve et les sources écrites dans les documents.

## 0. Décisions de Félix (4 déc. 2026, 19 h 00 ; `docs/phases/DECISIONS-2026-12-04-POINTS-PHASE-9.md`)

Les propositions ci-dessous sont tranchées ; ce tableau fait foi sur le § 1 et le § 2, gardés tels quels pour l'historique.

| Point | Décision | Valeur appliquée (phase 10) |
| --- | --- | --- |
| PT9-05 (P-1) | « Je suis d'accord » | novembre **0,85** (roche et plage), au lieu de 0,95 |
| PT9-06 (P-2) | « Je suis d'accord » | palier bas (0,3) **sous 9 °C** ; 9 à 9,5 °C : 0,5 ; autres paliers inchangés ; jamais nul |
| PT9-07 (P-3) | sources ajoutées, puis accord | présence **1** au-dessus de 19 °C ; Confiance (domaine) à 60 au plus au-dessus de 19 °C |
| PT9-08 | « Très bien, faisons cela. Cela reste expérimental » | fenêtre **30** (« bonne » 18), coefficient **25** (HYPOTHÈSE) ; épreuve V-10 : 30/25, 35/20, 25/30 |
| PT9-11 | « Je suis d'accord » | plage de coefficient **INCONNUE** : critère inconnu (fourchette), plus de plage par défaut ; plage INFÉRÉE : note gardée, Confiance baissée |

## 1. Constats et verdicts

| Paramètre | Valeur actuelle | Ce que disent les sources | Verdict | Effet |
|---|---|---|---|---|
| Fenêtre de marée du poste | 25 (« prime ») ou 15 (« bonne ») | De Pontual 2023 (Archimer, lu) : le signal de marée vu sur environ 35 % des bars marqués sert à repérer un **état de faible activité** du poisson posé sur le fond, sans lien établi avec l'alimentation ni avec le flot ou le jusant ; de Pontual 2019 (Iroise) : motif de marée seulement « probable » (https://archimer.ifremer.fr/doc/00451/56230/57790.pdf) | Points **tenus** (aucun contre-chiffre) ; **niveau de preuve corrigé** : savoir de pêcheur (N4), pas N2 ; la Confiance (preuves du poste) le dit | corrigé dans `FACTEURS-ET-POIDS.md` |
| Coefficient | 20, plage utile en trapèze ; plage par défaut 30-45-75-105 quand la fiche n'en a pas | Le lien courant–coefficient est physique ; source primaire : atlas de courants du SHOM, Licence Ouverte 2.0 (https://www.data.gouv.fr/datasets/atlas-de-courants-de-maree-2d-au-format-netcdf-manche) ; aucune source ne relie un coefficient à l'activité du bar | Principe **tenu** (source SHOM à la place d'un article de presse) ; forme et bornes **sans source** ; la plage par défaut reste conforme à AP-05 (« plage incertaine : note gardée, Confiance baissée ») **à condition** que la Confiance baisse quand la plage vient du défaut : exigence ajoutée au test T-MOT-03 | corrigé (source, test) |
| Vent et mer | 30 ; table VENT_MER (roche, vent de mer, force 0 à 7 : 15, 18, 24, 30, 26, 18, 10, 5) | Avis de pêcheurs seulement ; Watson et al. 2022 (petits bateaux professionnels, hors bord) : prises plus faibles quand les vagues sont plus hautes (https://ueaeprints.uea.ac.uk/id/eprint/84474), indice faible | Valeurs **sans source** (N4) ; les forces 6 et 7 ne classent plus jamais (« non recommandé » dès force 6) ; à éprouver sur les journées archivées et les sorties | aucun changement de valeur |
| Présence, saison | roche et plage : janv. 0,6 ; févr. 0,5 ; mars 0,55 ; avr. 0,75 ; mai 0,95 ; juin à oct. 1 ; nov. 0,95 ; déc. 0,75 | Cycle tenu (migration partielle, frai au large en hiver : de Pontual 2023). Pawson et al. 2007 (Cefas, 4 959 marques) : de mai à octobre, recaptures surtout à moins de 16 km ; **dès novembre**, une part croissante reprise à 80 km ou plus au sud-ouest (https://www.cefas.co.uk/data-and-publications/publications/list/publication-abstract/?id=15170) ; Doyle 2017 (Cork) : départ moyen mi-octobre | **Proposition P-1** : novembre de 0,95 à environ **0,85** (valeur déduite, N4) ; à défaut, garder 0,95 et baisser la Confiance en novembre | à décider par Félix (AP-03 : « ne rien changer ») |
| Présence, abri en hiver | bonus de saison +0,025 à +0,075 ; table `abri` | Aucune source ne vise une rade bretonne ou un aber (connaissance `abri-hiver`, N4) | **Gardé** comme HYPOTHÈSE (N4), Confiance basse, à juger par les sorties d'hiver ; pas de retrait proposé | aucun changement |
| Température de l'eau, palier bas | sous 7,5 °C : 0,3 ; 7,5 à 9,5 : 0,5 ; 9,5 à 11,5 : 0,75 ; 11,5 à 13,5 : 0,92 ; 13,5 à 19 : 1 | Minimum vécu par les bars marqués environ 6,5 °C (de Pontual 2023) ; en Iroise, 41 jours sur 12 409 (0,33 %) sous 9 °C (de Pontual 2019) ; maturation des femelles au-dessus de 10 °C (Pawson, Pickett et Witthames 1999, https://www.cefas.co.uk/data-and-publications/publications/list/publication-abstract/?id=12682) | **Proposition P-2** : palier bas (0,3) sous **9 °C** au lieu de 7,5 °C (déduction N4 ; les sources disent que l'eau sous 9 °C est quittée, pas ce que vaut la présence) | à décider par Félix |
| Eau chaude | 19 à 21,5 °C : 0,9 ; au-dessus : 0,72 | Aucune source (`eau-chaude`, N5) ; bars vécus jusqu'à 21,87 °C en Iroise (de Pontual 2019) | **Proposition P-3** : présence 1 au-dessus de 19 °C, et Confiance baissée (un effet incertain ne fait pas bouger la note) | à décider par Félix |
| Répartition des 10 points libérés par la lumière | marée et coefficient, à éprouver en phase 10 | aucune source ne la tranche | inchangé : épreuve sur les journées archivées (phase 10) | — |

## 2. Questions à Félix

Posées une à la fois (PF-12), dans cet ordre, à la validation d'ensemble (passe 4) : P-2 (palier bas à 9 °C), P-1 (novembre), P-3 (eau chaude). Pour chacune : la valeur actuelle reste tant qu'il n'a pas répondu.

Données de terrain utiles (sans urgence, pour la phase 10) : à quelles heures de la marée il prend ses bars sur ses postes ; sous et au-dessus de quels coefficients un poste ne se pêche plus ; avec quel vent (force, de mer ou de terre) il a le mieux pris.

## 3. Ce qui ne change pas

L'architecture (deux scores, Favorabilité = présence × somme des points, sécurité hors note) ; les poids de départ ; les tables V2 tant que Félix n'a pas tranché ; rien dans `src/` (PF-19).
