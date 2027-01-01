// V3, phase 10 — épingle sur la carte (POS-03, UX-V3 § 5, point 3 ; SPOT-06) : la carte glisse sous une épingle fixe, au doigt,
// à la souris ou au clavier ; la position rendue est celle du centre. Aucun fond hors ligne, mais l'épingle marche encore.
import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import * as A from "../presentation/index.js";
import { attributionDe, poserFond } from "./fond.js";
import { Icon } from "./icones.jsx";

/** `aPlacer` : le départ n'est qu'une vue d'ensemble ; l'épingle se valide seulement une fois placée (aucune position inventée, POS-02). @param {{ depart: { lat: number, lon: number }, zoom?: number, enLigne: boolean, action: string, aPlacer?: boolean, valider: (p: { lat: number, lon: number }) => void }} p */
export function Epingle({ depart, zoom = 13, enLigne, action, valider, aPlacer = false, compact = false, surBouge = null }) {
  const boite = useRef(/** @type {HTMLDivElement | null} */ (null)), carte = useRef(/** @type {L.Map | null} */ (null));
  const bougee = useRef(surBouge); bougee.current = surBouge; // carte déplacée : une épingle déjà posée ne vaut plus (feuille de position)
  const [c, setC] = useState(depart), [bouge, setBouge] = useState(false), [fond, setFond] = useState(/** @type {"ign" | "osm"} */ ("ign")), pret = !aPlacer || (bouge && (carte.current?.getZoom() ?? 0) >= 11);
  useEffect(() => {
    if (!boite.current) return undefined;
    const m = L.map(boite.current, { zoomControl: false, attributionControl: false, keyboard: true, minZoom: Math.min(6, zoom), maxZoom: 17 }).setView([depart.lat, depart.lon], zoom, { animate: false });
    carte.current = m;
    // Un geste de la personne (glisser, zoomer, touches), jamais un redimensionnement (rotation, clavier qui s'ouvre) : relecture séparée, 25 déc. 2026.
    const geste = () => { setBouge(true); bougee.current?.(); };
    m.on("move", () => { const x = m.getCenter(); setC({ lat: x.lat, lon: x.lng }); });
    m.on("dragstart zoomstart", geste); const touches = (/** @type {KeyboardEvent} */ e) => { if (/^Arrow|^[+-]$/.test(e.key)) geste(); }; boite.current.addEventListener("keydown", touches);
    const ro = new ResizeObserver(() => m.invalidateSize(false)); ro.observe(boite.current);
    const b = boite.current;
    return () => { ro.disconnect(); b.removeEventListener("keydown", touches); m.remove(); carte.current = null; };
  }, [depart.lat, depart.lon, zoom]);
  useEffect(() => {
    const m = carte.current; if (!m || !enLigne) return undefined;
    return poserFond(L, m, { maxZoom: 17, surEtat: (e) => setFond(e.source) });
  }, [enLigne, depart.lat, depart.lon, zoom]);
  return (
    <div className="epingle-v3">
      <div className="epingle-carte"><div className="leaflet-v3" ref={boite} role="application" aria-label="Déplace la carte sous l'épingle ; flèches du clavier, + et − pour zoomer" /><span className="epingle-pin" aria-hidden="true"><Icon name="pin" size={40} /></span>
        <div className="ctlg epingle-ctl"><button type="button" aria-label="Zoomer sur l'épingle" onClick={() => carte.current?.zoomIn()}><Icon name="plus" size={24} /></button><button type="button" aria-label="Dézoomer" onClick={() => carte.current?.zoomOut()}><Icon name="minus" size={24} /></button></div>
        {/* Petite carte de la feuille de position (prototype validé) : le bouton est posé sur la carte. */}
        {compact && <button type="button" className="btn small pinbtn" disabled={!pret} onClick={() => valider({ lat: c.lat, lon: c.lon })}><Icon name="pin" size={18} />{action}</button>}</div>
      <p className="meta num" aria-live="polite">{A.nombre(c.lat, 4)} ; {A.nombre(c.lon, 4)}. {enLigne ? attributionDe(fond) : "Fond de carte indisponible hors ligne"}</p>
      {!pret && <p className="meta">Zoome et place l'épingle à l'endroit exact.</p>}
      {!compact && <button type="button" className="btn primary" disabled={!pret} onClick={() => valider({ lat: c.lat, lon: c.lon })}>{action}</button>}
    </div>
  );
}
