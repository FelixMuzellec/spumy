// V3, phase 10 — coquille du premier écran, rendue à la construction (scripts/build-bord-v3.mjs) : Home sans position, par le
// même composant que l'application. La marque et la photo s'affichent avant l'arrivée du script (T-PERF-01, T-PERF-02) ; elle
// ne contient ni spot, ni score, ni statut (UX-07). L'application la remplace à l'identique.
import { renderToStaticMarkup } from "react-dom/server";
import { etatPosition } from "../../core/position/position.js";
import { Home } from "./home.jsx";
import { Barre, ONGLETS } from "./nav.jsx";

const rien = () => {};
export const coquille = () => renderToStaticMarkup(
  <div className="app page-v3-home">
    <main id="contenu"><Home etat="" pos={null} vigilance={null} posEtat={etatPosition({ position: null, permission: "prompt", maintenantMs: 0 })} journee={null} semaine={null} jour="aujourdhui" setJour={rien} chargement={false} infoMeteo={null} ouvrirPosition={rien} aller={rien} photoChoisie={null} sortie={null} majA="" /></main>
    <Barre ordre={[...ONGLETS]} page="home" />
  </div>);
