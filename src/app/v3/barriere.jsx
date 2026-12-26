// V3, phase 10 — barrière d'erreur (06 § 7, AC-P8-05 ; CT-33) : un écran qui échoue ne laisse jamais une page blanche. Il dit ce qui se
// passe, laisse sauvegarder le journal tel qu'il est sur l'appareil, et ramène à Home. Rien n'est effacé ni envoyé.
import { Component, useEffect, useRef, useState } from "react";
import { Icon } from "./icones.jsx";
import { lireBrut } from "./journal-stock.js";

/** Journal de l'appareil en fichier, sans aucun calcul dessus : il sort même si c'est lui qui fait échouer l'écran. */
async function sauvegarder() {
  const e = await lireBrut(); if (!e) return "Aucun journal sur cet appareil.";
  const u = URL.createObjectURL(new Blob([JSON.stringify({ ...e, exporteLe: new Date().toISOString(), spotsPersonnels: e.spots ?? [] }, null, 1)], { type: "application/json" })), a = document.createElement("a");
  a.href = u; a.download = `spumy-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 1e4);
  return "Sauvegarde prête : elle contient la position de tes spots, garde-la en lieu privé.";
}
function Echec({ revenir }) {
  const [dit, setDit] = useState(""), titre = useRef(/** @type {HTMLHeadingElement | null} */ (null));
  useEffect(() => { titre.current?.focus(); }, []);
  return (
    <div className="screen echec-v3"><h1 ref={titre} tabIndex={-1}>Cet écran n'a pas pu s'afficher</h1>
      <div className="card zone-verify" role="alert"><b><Icon name="warn" size={18} /> Une erreur l'a interrompu</b><p>Tes sorties, tes spots et tes réglages sont toujours sur cet appareil. Sauvegarde ton journal si tu veux une copie, puis reviens à Home.</p></div>
      <button className="btn primary" onClick={revenir}>Revenir à Home</button>
      <button className="btn" onClick={() => sauvegarder().then(setDit, () => setDit("Le journal n'a pas pu être lu : réessaie après avoir rechargé la page."))}>Sauvegarder mon journal</button>
      <p className="meta" role="status">{dit}</p>
    </div>
  );
}
/** `cle` : l'écran affiché ; en changer relance l'affichage. @extends {Component<{ cle: string, revenir: () => void, children?: any }, { erreur: boolean }>} */
export class Barriere extends Component {
  state = { erreur: false };
  static getDerivedStateFromError() { return { erreur: true }; }
  componentDidUpdate(/** @type {{ cle: string }} */ avant) { if (this.state.erreur && avant.cle !== this.props.cle) this.setState({ erreur: false }); }
  render() { return this.state.erreur ? <Echec revenir={this.props.revenir} /> : this.props.children; }
}
