// V3, phase 10 — feuille de position (C-21, POS-01 à POS-03, POS-07) : géolocalisation, recherche avec propositions, épingle.
import { useEffect, useRef, useState } from "react";
import { lireCoordonnees } from "../../core/position/position.js";
import * as A from "../presentation/index.js";
import { Epingle } from "./epingle.jsx";
import { Icon } from "./icones.jsx";
import { chercherLieu } from "./services.js";

export function FeuillePosition({ fermer, choisir, demanderAppareil, enLigne, pos, permission, attente = false }) {
  const [q, setQ] = useState("");
  const [lieux, setLieux] = useState(/** @type {{ label: string, detail: string, lat: number, lon: number, precis: boolean }[]} */ ([]));
  const [aConfirmer, setAConfirmer] = useState(/** @type {{ label: string, lat: number, lon: number } | null} */ (null)), [carte, setCarte] = useState(false), demande = useRef(0);
  const [msg, setMsg] = useState("");
  const titre = useRef(/** @type {HTMLHeadingElement | null} */ (null));
  useEffect(() => { titre.current?.focus(); const f = (/** @type {KeyboardEvent} */ e) => { if (e.key === "Escape") fermer(); }; addEventListener("keydown", f); return () => removeEventListener("keydown", f); }, [fermer]);
  const chercher = async (/** @type {boolean} */ frappe) => {
    const c = lireCoordonnees(q);
    if (c && frappe) return;
    if (c) { choisir({ ...c, label: `${A.nombre(c.lat, 3)} ; ${A.nombre(c.lon, 3)}` }); return; }
    if (!enLigne) { setMsg("Hors ligne : la recherche de lieu est indisponible ; colle des coordonnées (par exemple 48.39, -4.49)."); return; }
    const n = ++demande.current; setMsg("Recherche…");
    const r = await chercherLieu(q, { fetch: (u, i) => fetch(u, i) });
    if (n !== demande.current) return; // une frappe plus récente a sa propre réponse
    setLieux(r.lieux); setMsg(!r.ok ? "Aucun lieu trouvé (lieu inconnu, ou service injoignable) : reformule, colle des coordonnées ou pose l'épingle." : r.lieux.length > 1 ? `${r.lieux.length} lieux possibles : touche le bon.` : "Touche le lieu pour le confirmer.");
  };
  // Propositions pendant la frappe (UX-V3 § 5), après une pause de 400 ms et 3 caractères.
  useEffect(() => { if (q.trim().length < 3 || !enLigne) { setLieux([]); return undefined; } const i = setTimeout(() => chercher(true), 400); return () => clearTimeout(i); }, [q, enLigne]); // eslint-disable-line react-hooks/exhaustive-deps
  // Commune ou rue entière : le point est son centre ; il se confirme tel quel ou se précise à l'épingle (POS-03).
  const toucher = (/** @type {typeof lieux[number]} */ l) => { if (l.precis) choisir(l); else { setAConfirmer(l); setCarte(false); } };
  return (
    <>
      <div className="scrim" onClick={fermer} />
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="t-pos">
        <span className="grip" aria-hidden="true" />
        <div className="row between" style={{ flexWrap: "nowrap" }}><h2 id="t-pos" tabIndex={-1} ref={titre}>Position</h2><button className="iconbtn" aria-label="Fermer" onClick={fermer}><Icon name="x" size={20} /></button></div>
        <button className="optrow" onClick={demanderAppareil}>
          <span className="optic"><Icon name="locate" size={20} /></span>
          <span className="grow"><b>Me géolocaliser</b><br /><span className="meta">Position du téléphone, avec sa précision</span></span><Icon name="right" size={18} />
        </button>
        {attente && <p className="meta" role="status">Le téléphone te demande l'autorisation : accepte, ou saisis un lieu ci-dessous.</p>}
        {!attente && permission === "unavailable" && <p className="meta" role="status">Position indisponible (pas de signal, ou fonction absente) : réessaie, ou saisis un lieu ci-dessous.</p>}
        {!attente && permission === "denied" && <p className="meta">Position refusée par le téléphone : saisis un lieu ou pose l'épingle. Pour l'autoriser : réglages du navigateur, autorisations du site, Position.</p>}
        <form onSubmit={(e) => { e.preventDefault(); chercher(false); }}>
          <label className="searchf"><Icon name="search" size={20} /><span className="vh">Ville, adresse, code postal ou coordonnées</span>
            <input value={q} onChange={(e) => { setQ(e.target.value); setAConfirmer(null); }} placeholder="Ville, adresse, code postal ou coordonnées" autoComplete="off" /></label>
          <button className="btn" type="submit">Chercher</button>
        </form>
        {msg && <p className="meta" role="status">{msg}</p>}
        {aConfirmer ? (
          <div className="card confirme-v3" role="group" aria-label="Confirmer la position"><b>{aConfirmer.label}</b><span className="meta">Le point est le centre du lieu : précise-le si tu pars d'ailleurs.</span>
            <div className="row"><button className="btn primary" onClick={() => choisir({ lat: aConfirmer.lat, lon: aConfirmer.lon, label: aConfirmer.label })}>Partir du centre</button><button className="btn" onClick={() => setCarte(true)}>Préciser à l'épingle</button></div></div>)
          : lieux.length > 0 && <div className="suggest" role="group" aria-label="Propositions">{lieux.map((l) => (
            <button key={`${l.label}|${l.detail}`} onClick={() => toucher(l)}><Icon name="pin" size={18} /><span><b>{l.label}</b>{l.detail && <><br /><span className="meta">{l.detail}</span></>}</span></button>))}</div>}
        {carte ? <Epingle depart={aConfirmer ?? pos ?? { lat: 48.45, lon: -3.2 }} zoom={aConfirmer || pos ? 13 : 7} aPlacer={!aConfirmer && !pos} enLigne={enLigne} action="Partir d'ici" valider={(p) => choisir({ ...p, label: aConfirmer ? `${aConfirmer.label}, épingle` : "Épingle" })} />
          : !aConfirmer && <button className="optrow" onClick={() => setCarte(true)}><span className="optic"><Icon name="pin" size={20} /></span><span className="grow"><b>Poser l'épingle sur la carte</b><br /><span className="meta">Déplace la carte sous l'épingle</span></span><Icon name="right" size={18} /></button>}
        <p className="meta">La position reste sur ton appareil ; seule une position arrondie à 100 m sert au calcul des trajets.</p>
      </div>
    </>
  );
}


