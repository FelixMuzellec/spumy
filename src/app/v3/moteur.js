// V3, phase 11 — calcul des notes et ce qui le sert (moteur BORD, marées, météo, trajets), chargé à part de l'application : sur Home, demandé
// après la photo d'en-tête avec la liste des spots ; ailleurs, lu d'avance avec l'écran (data-ecrans). Le premier écran ne l'attend pas, et
// rien de ce qui en dépend ne s'affiche sans lui : la liste des spots (donnees) n'existe qu'une fois ce module reçu (T-PERF-01, Félix,
// 30 déc. 2026 : « Maintenant, puis clôture »). Aucune règle n'est changée ici : chaque fonction est celle de son module, reprise telle quelle.
export { creneauxGardes, mareeDuPort, portDe } from "../../bord/v3/creneaux.js";
export { lireFiche, serieOpenMeteo } from "../../bord/v3/index.js";
export { journeeAffichable, journeeBord, preparerParTranches, vigilanceFigee } from "./journee.js";
export { accesDe, communeDe, meteoDesSpots, trajetsEstimes, trajetsIgn } from "./services.js";
export { jourHeure, prevuesAu } from "./meteo-donnees.js";
export { mareeDuJour } from "./fiche-donnees.js";
