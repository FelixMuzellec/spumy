# Dossier de conception du moteur BORD (phase 6 V3, PROVISOIRE)

Le bar depuis le bord. Rien de ce dossier n'est implémenté dans l'application : aucun changement de moteur avant l'approbation explicite qui suit la phase 9.

| Document | Contenu |
| --- | --- |
| [00-AUDIT-MOTEUR-V2.md](00-AUDIT-MOTEUR-V2.md) | Audit du moteur en ligne : inventaire, ce qui reste, 18 constats prouvés |
| [01-CONTRAT.md](01-CONTRAT.md) | Favorabilité, Confiance, publication, sécurité en cinq états, classement, données manquantes, explicabilité |
| [02-VARIABLES-ET-FACTEURS.md](02-VARIABLES-ET-FACTEURS.md) | Variables du § 9.1.3 et facteurs du § 9.1.4 : retenus, candidats, écartés, non vérifiables |
| [03-ARCHITECTURES.md](03-ARCHITECTURES.md) | Architectures candidates contre deux baselines ; choix provisoire A1 |
| [04-PROBABILISTE.md](04-PROBABILISTE.md) | ZINB : vérifications, limites du ratio Gamma–Poisson, identifiabilité ; moteur 2 du journal |
| [05-SCENARIOS-SENSIBILITE.md](05-SCENARIOS-SENSIBILITE.md) | 24 scénarios, sensibilité, stabilité du classement, effets de seuil, monotonie |
| [06-PLAN-VALIDATION.md](06-PLAN-VALIDATION.md) | Hypothèses, inconnues, plan de validation, questions D6-01 à D6-21 |
| [FACTEURS-ET-POIDS.md](FACTEURS-ET-POIDS.md) | Facteurs retenus, poids théoriques, forme mathématique (régression sur le logarithme du taux de prise) et affinage par l'expérience (phase 9, demandé par Félix) |
| [08-LUMIERE-PHASE-9.md](08-LUMIERE-PHASE-9.md) | Phase 9 : recherche sur la lumière en milieu naturel ; proposition AP-06 bis (5 points recommandés ; **15 points décidés par Félix**, 3 déc. 2026) |
| [08-LUMIERE-REPONSE-FELIX.md](08-LUMIERE-REPONSE-FELIX.md) | Réponses de Félix sur la lumière (2 déc. 2026), texte tel quel |
| [09-PROPOSITION-GEMINI.md](09-PROPOSITION-GEMINI.md) | Proposition de modèle de Gemini, texte tel quel |
| [10-EXAMEN-PROPOSITION-GEMINI.md](10-EXAMEN-PROPOSITION-GEMINI.md) | Examen critique de cette proposition ; D1 à D4 tranchés par Félix le 3 déc. 2026 |
| [11-LUMIERE-VERIFICATION-RELANCE.md](11-LUMIERE-VERIFICATION-RELANCE.md) | Relance : réponses de Félix sur la lumière vérifiées une à une |
| [12-PARAMETRES-RELANCE.md](12-PARAMETRES-RELANCE.md) | Relance, passe 3 : autres paramètres remis en question ; propositions P-1 à P-3 soumises à Félix |
| [07-REVISION-PHASE-7.md](07-REVISION-PHASE-7.md) | Phase 7 : proposition chiffrée de révision de la saison par zone de validité, impact sur les 66 spots (non retenue : AP-03, « ne rien changer », 2 déc. 2026) |

Code de l'étude : `scripts/etude-moteur-bord/`. Résultats : `data/moteur-bord/resultats-etude.json` (régénérer : `node scripts/etude-moteur-bord/etude.mjs`). Fixtures : `data/moteur-bord/scenarios.json`. Tests : `npm run test:etude-moteur`.
