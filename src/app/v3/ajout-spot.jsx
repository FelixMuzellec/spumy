// V3, phase 10 — ajouter un spot (SPOT-06, T-SPOT-01) et « Mes spots » dans Profil. Privé : il reste sur l'appareil ; seules ses
// coordonnées partent vers la météo et l'itinéraire, comme pour les autres spots.
import { useEffect, useRef, useState } from "react";
import { lireCoordonnees } from "../../core/position/position.js";
import { Epingle } from "./epingle.jsx";
import { Icon } from "./icones.jsx";
import { MOMENTS, TYPES, nouveau } from "./mes-spots.js";

const DEPART = { lat: 48.45, lon: -3.2 }; // littoral couvert, vue d'ensemble seulement : jamais pris pour une position (UX-V3 § 5)
export function AjoutSpot({ pos, enLigne, garder, retour }) {
  const [nom, setNom] = useState(""), [p, setP] = useState(/** @type {{ lat: number, lon: number } | null} */ (null)), [type, setType] = useState(""), [moments, setMoments] = useState(/** @type {string[]} */ ([])), [coord, setCoord] = useState(""), [err, setErr] = useState("");
  const alerte = useRef(/** @type {HTMLParagraphElement | null} */ (null)), [essais, setEssais] = useState(0);
  useEffect(() => { if (essais && err) { alerte.current?.focus(); alerte.current?.scrollIntoView({ block: "center" }); } }, [essais]); // eslint-disable-line react-hooks/exhaustive-deps -- refus : le clavier et l'écran vont au message (CT-50)
  const enregistrer = () => { const r = nouveau({ nom, lat: p?.lat ?? null, lon: p?.lon ?? null, type, moments }, Date.now()); if ("erreur" in r) setErr(p ? r.erreur : "Place d'abord l'épingle, puis touche « Le spot est ici »."); else garder(r.spot).then((/** @type {boolean} */ ok) => { if (!ok) setErr("Spot non enregistré : mémoire de l'appareil indisponible."); }); };
  return (
    <div className="screen ajout-v3">
      <div className="row"><button className="btn ghost small" onClick={retour}><Icon name="left" size={18} />Retour</button></div>
      <h1>Ajouter un spot</h1>
      <p className="meta">Privé : il reste sur cet appareil, n'est publié nulle part et n'est rattaché à aucun guide.</p>
      <label className="card forme-v3"><b>Nom</b><input className="champ-v3" value={nom} maxLength={60} onChange={(e) => setNom(e.target.value)} /></label>
      <section className="card forme-v3" aria-label="Position du spot"><b>Où ?</b>
        {p ? <div className="row between"><span className="num">{p.lat.toFixed(4).replace(".", ",")} ; {p.lon.toFixed(4).replace(".", ",")}</span><button className="btn" onClick={() => setP(null)}>Déplacer</button></div>
          : <><Epingle depart={pos ?? DEPART} zoom={pos ? 13 : 7} aPlacer={!pos} enLigne={enLigne} action="Le spot est ici" valider={setP} />
            <form onSubmit={(e) => { e.preventDefault(); const c = lireCoordonnees(coord); if (c) { setP(c); setErr(""); } else setErr("Coordonnées illisibles : par exemple 48.39, -4.49."); }}><label className="grow"><span className="vh">Ou colle des coordonnées</span><input className="champ-v3" value={coord} placeholder="Ou colle des coordonnées" onChange={(e) => setCoord(e.target.value)} /></label><button className="btn" type="submit">Utiliser</button></form></>}
      </section>
      <fieldset className="card forme-v3 groupe-v3"><legend>Type de côte</legend>{Object.entries(TYPES).map(([k, l]) => <label key={k} className="lrow"><span>{l}</span><input type="radio" name="type" checked={type === k} onChange={() => setType(k)} /></label>)}</fieldset>
      <fieldset className="card forme-v3 groupe-v3"><legend>Bons moments de marée, si tu les connais</legend>{Object.entries(MOMENTS).map(([k, [l]]) => <label key={k} className="lrow"><span>{l}</span><input type="checkbox" checked={moments.includes(k)} onChange={(e) => setMoments((x) => (e.target.checked ? [...x, k] : x.filter((y) => y !== k)))} /></label>)}
        <span className="meta">Sans eux, le spot est montré sans heure ni note. Sa sécurité reste « à vérifier » : elle n'est pas documentée.</span></fieldset>
      {err && <p role="alert" className="card zone-verify erreur-v3" tabIndex={-1} ref={alerte}><Icon name="warn" size={18} /> {err}</p>}
      <button className="btn primary" onClick={() => { enregistrer(); setEssais((n) => n + 1); }}>Enregistrer sur cet appareil</button>
    </div>
  );
}

/** Profil, Mes spots : liste, accès à la fiche, retrait confirmé dans la page. */
export function MesSpots({ spots, retirer }) {
  const [sur, setSur] = useState(/** @type {string | null} */ (null));
  return (
    <section className="card forme-v3" aria-labelledby="msp"><b id="msp">Mes spots</b><span className="meta">Privés, sur cet appareil seulement.</span>
      {spots.length > 0 && <ul className="list">{spots.map((/** @type {any} */ s) => <li key={s.id} className="lrow"><a href={`#spot=${encodeURIComponent(s.id)}`}><b>{s.nom}</b></a>
        {sur === s.id ? <span className="row"><button className="btn small" autoFocus onClick={() => setSur(null)}>Garder</button><button className="btn small danger-v3" onClick={() => { setSur(null); retirer(s.id); }}>Retirer</button></span> : <button className="btn small" aria-label={`Retirer ${s.nom}`} onClick={() => setSur(s.id)}>Retirer</button>}</li>)}</ul>}
      <a className="btn" href="#ajouter"><Icon name="plus" size={18} />Ajouter un spot</a>
    </section>
  );
}
