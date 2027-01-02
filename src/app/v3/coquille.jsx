// V3, phase 10 — coquilles du premier affichage, rendues à la construction (scripts/build-bord-v3.mjs) par les mêmes composants que
// l'application (T-PERF-01, T-PERF-02). Home sans position : la marque et la photo. Les autres écrans : la marque, la bascule et les onglets,
// avec un emplacement gris, sans photo à télécharger. Aucune ne contient ni spot, ni score, ni statut (UX-07). L'application les remplace.
import { renderToStaticMarkup } from "react-dom/server";
import { etatPosition } from "../../core/position/position.js";
import { brandSrc } from "./base.jsx";
import { HautOffshore, Home } from "./home.jsx";
import { Barre, EnTete, ONGLETS } from "./nav.jsx";
export { OFFSHORE_V3 } from "./nav.jsx"; // lu par la construction : avant.js ne rouvre le BATEAU que si l'onglet Offshore y mène (revue R4)

const rien = () => {};
export const coquille = () => renderToStaticMarkup(
  <div className="app page-v3-home">
    <main id="contenu"><Home etat="" pos={null} vigilance={null} posEtat={etatPosition({ position: null, permission: "prompt", maintenantMs: 0 })} journee={null} semaine={null} jour="aujourdhui" setJour={rien} chargement={false} infoMeteo={null} ouvrirPosition={rien} aller={rien} photoChoisie={null} sortie={null} majA="" /></main>
    <Barre ordre={[...ONGLETS]} page="home" />
  </div>);
export const coquilleAutre = () => renderToStaticMarkup(
  <div className="app">
    <EnTete brandSrc={brandSrc} />
    <main id="contenu"><div className="screen" aria-busy="true"><p className="vh" role="status">Chargement de l'écran…</p><div className="skel skel-ecran" /></div></main>
    <Barre ordre={[...ONGLETS]} page={/** @type {any} */ ("")} />
  </div>);
/** Home en mode Offshore (#bateau ; P12-L01, prototype HomeBateau) : le haut de Home avec Offshore choisi, le départ et les jours (écart n° 3), comme l'application le montre. */
export const coquilleOffshore = () => renderToStaticMarkup(
  <div className="app">
    <main id="contenu"><HautOffshore jour="aujourdhui" setJour={rien} /><div className="screen" aria-busy="true"><p className="vh" role="status">Chargement de l'écran…</p><div className="skel skel-ecran" /></div></main>
    <Barre ordre={[...ONGLETS]} page="bateau" mode="bateau" />
  </div>);
/** Écrans du mode BATEAU (P12-B15) : la marque, la bascule sur Offshore et la barre du BATEAU (écart n° 4), sans barre du BORD ni photo de Home, comme l'application les montre. */
export const coquilleBateau = () => renderToStaticMarkup(
  <div className="app">
    <EnTete brandSrc={brandSrc} mode="bateau" />
    <main id="contenu"><div className="screen" aria-busy="true"><p className="vh" role="status">Chargement de l'écran…</p><div className="skel skel-ecran" /></div></main>
    <Barre ordre={[...ONGLETS]} page={/** @type {any} */ ("")} mode="bateau" />
  </div>);
