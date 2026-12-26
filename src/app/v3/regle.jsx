// V3, phase 10 — effet d'un élément, niveau de preuve et règle générale sourcée (MET-05, AC-P4-05), sans Leaflet : la Météo et la fiche les
// montrent ; la fiche ne charge pas la carte pour eux (CT-74).
import * as A from "../presentation/index.js";
import { motNiveau } from "./meteo-donnees.js";

/** Sens d'un élément : un signe et un mot, jamais la couleur seule. */
const SENS = { fav: ["+", "Favorable"], defav: ["−", "Défavorable"], neutre: ["=", "Neutre"], inconnu: ["?", "Inconnu"] };
export function Effet({ e }) { const [g, mot] = SENS[/** @type {keyof typeof SENS} */ (e)]; return <span className={`eff eff-${e}`}><b aria-hidden="true">{g}</b><span>{mot}</span></span>; }
export function Niveau({ n }) { return n == null ? null : <span className={`lvl lvl${n}`}>niveau {n} · {motNiveau(n)}</span>; }
/** Règle générale et ses sources (MET-05, AC-P4-05) ; sans source publiée, c'est écrit. */
export function Regle({ regle }) {
  if (!regle) return null;
  return (
    <>
      <p><b>Règle générale.</b> {A.texteFiche(regle.enonce)} <Niveau n={regle.niveau} /></p>
      {regle.sources.length ? <ul className="srcs6">{regle.sources.map((/** @type {any} */ x, /** @type {number} */ i) => <li key={i}>{x.url ? <a href={x.url} target="_blank" rel="noopener noreferrer">{A.texteFiche(x.ref)}</a> : A.texteFiche(x.ref)}</li>)}</ul>
        : <p className="src6">Source : hypothèse de pêcheur, sans source publiée.</p>}
    </>
  );
}
