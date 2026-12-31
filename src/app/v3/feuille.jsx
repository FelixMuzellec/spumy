// V3, phase 10 — feuille de position (C-21, POS-01 à POS-03, POS-07), comme le prototype validé (`src/prototype-v3/misc.jsx`, PositionSheet ;
// Félix, 25 déc. 2026 : « l'écran n'est vraiment pas bon ») : Automatique ou Manuelle, me géolocaliser, champ seul avec propositions pendant la
// frappe, petite carte avec « Poser l'épingle ici », positions récentes, « Utiliser cette position ».
import { useEffect, useRef, useState } from "react";
import { lireCoordonnees } from "../../core/position/position.js";
import * as A from "../presentation/index.js";
import { Epingle } from "./epingle.jsx";
import { Icon } from "./icones.jsx";
import { FRANCE_CENTRE } from "./carte.jsx";
import { effacerPositions, lirePositions } from "./positions.js";
import { chercherLieu } from "./services.js";

export function FeuillePosition({ fermer, choisir, demanderAppareil, enLigne, pos, permission, attente = false, mode = null }) {
  // Mode montré : « Manuelle » touché s'enfonce et donne le champ, mais rien ne change tant qu'aucun lieu n'est choisi (relecture séparée, 27 déc. 2026).
  const [modeVu, setModeVu] = useState(/** @type {"auto" | "manuel" | null} */ (mode));
  // Le champ montre le lieu actuel, ou ses coordonnées si le nom manque ; les propositions attendent la frappe (UX-V3 § 5, point 2).
  const [q, setQ] = useState(() => (!pos ? "" : /^Ma position|^Épingle$/.test(pos.label) ? `${A.nombre(pos.lat, 3)} ; ${A.nombre(pos.lon, 3)}` : pos.label)), [tape, setTape] = useState(false), [recentes, setRecentes] = useState(() => lirePositions()), champ = useRef(/** @type {HTMLInputElement | null} */ (null));
  const [lieux, setLieux] = useState(/** @type {{ label: string, detail: string, lat: number, lon: number, precis: boolean }[]} */ ([]));
  const [aConfirmer, setAConfirmer] = useState(/** @type {{ label: string, lat: number, lon: number } | null} */ (null)), [carte, setCarte] = useState(false), demande = useRef(0);
  // Épingle posée sur la petite carte : le champ montre ses coordonnées, « Utiliser cette position » la prend (prototype validé).
  const [epingle, setEpingle] = useState(/** @type {{ lat: number, lon: number } | null} */ (null)), auto = pos?.source === "DEVICE"; // position affichée venue du téléphone (le mode, lui, vient de `mode` : Félix, 27 déc. 2026)
  const initial = useRef(q);
  const utiliser = () => { if (epingle) { choisir({ ...epingle, label: "Épingle" }); return; } if (!q.trim() || (!tape && q === initial.current)) { fermer(); return; } chercher(false); };
  const [msg, setMsg] = useState("");
  const titre = useRef(/** @type {HTMLHeadingElement | null} */ (null));
  useEffect(() => { titre.current?.focus(); }, []); // à l'ouverture seulement : une météo reçue ensuite ne doit jamais retirer le clavier du champ
  useEffect(() => { const f = (/** @type {KeyboardEvent} */ e) => { if (e.key === "Escape") fermer(); }; addEventListener("keydown", f); return () => removeEventListener("keydown", f); }, [fermer]);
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
  useEffect(() => { if (!tape || q.trim().length < 3 || !enLigne) { setLieux([]); return undefined; } const i = setTimeout(() => chercher(true), 400); return () => clearTimeout(i); }, [q, tape, enLigne]); // eslint-disable-line react-hooks/exhaustive-deps
  // Commune ou rue entière : le point est son centre ; il se confirme tel quel ou se précise à l'épingle (POS-03).
  const toucher = (/** @type {typeof lieux[number]} */ l) => { if (l.precis) choisir(l); else { setAConfirmer(l); setCarte(false); } };
  return (
    <>
      <div className="scrim" onClick={fermer} />
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="t-pos">
        <span className="grip" aria-hidden="true" />
        <div className="row between" style={{ flexWrap: "nowrap" }}><h2 id="t-pos" tabIndex={-1} ref={titre}>Position</h2><button className="iconbtn" aria-label="Fermer" onClick={fermer}><Icon name="x" size={20} /></button></div>
        <div className="seg2" role="group" aria-label="Mode de la position"><button type="button" aria-pressed={modeVu === "auto"} onClick={() => { setModeVu("auto"); demanderAppareil(); }}>Automatique</button><button type="button" aria-pressed={modeVu === "manuel"} onClick={() => { setModeVu("manuel"); champ.current?.focus(); }}>Manuelle</button></div>
        <button className="optrow" onClick={demanderAppareil}>
          <span className="optic"><Icon name="locate" size={20} /></span>
          <span className="grow"><b>Me géolocaliser</b><br /><span className="meta">{auto ? `Position du téléphone${typeof pos?.precisionM === "number" ? ` · ±${A.nombre(Math.round(pos.precisionM), 0)} m` : ""}` : "Repasser en automatique"}</span></span><Icon name="right" size={18} />
        </button>
        {attente && <p className="meta" role="status">Lecture de la position du téléphone (jusqu'à 30 s à l'intérieur) : accepte sa demande s'il en affiche une, ou saisis un lieu ci-dessous.</p>}
        {!attente && permission === "unavailable" && <p className="meta" role="status">Position indisponible (pas de signal, ou fonction absente) : réessaie, ou saisis un lieu ci-dessous.</p>}
        {!attente && permission === "denied" && <div className="meta retablir-v3" role="status"><p>Position refusée par le téléphone : saisis un lieu ou pose l'épingle.</p>
          {/* Marche à suivre pour rétablir la permission (P11-POS ; Félix, 26 déc. 2026, 12 h 00), repliée : sur un petit écran, « Me géolocaliser » et la saisie
              restent visibles ensemble (POS-01, 320 × 568). */}
          <details><summary>Comment la rétablir</summary><p>Pour la rétablir : sur iPhone, Réglages › Confidentialité et sécurité › Service de localisation › Sites web Safari ; sur Android, Paramètres › Applications › Chrome › Autorisations › Position. Puis, dans le navigateur, autorise la position pour ce site et touche « Me géolocaliser ».</p></details></div>}
        <form onSubmit={(e) => { e.preventDefault(); chercher(false); }}>
          <label className="searchf"><Icon name="search" size={20} /><span className="vh">Ville, adresse, code postal ou coordonnées</span>
            <input ref={champ} value={q} enterKeyHint="search" onFocus={(e) => { if (!tape) e.target.select(); }} onChange={(e) => { setQ(e.target.value); setTape(true); setAConfirmer(null); setEpingle(null); }} placeholder="Ville, adresse, code postal…" autoComplete="off" />
            {q && <button type="button" className="iconbtn" aria-label="Effacer le lieu" onClick={() => { setQ(""); setTape(true); setAConfirmer(null); setEpingle(null); setMsg(""); champ.current?.focus(); }}><Icon name="x" size={16} /></button>}</label>
        </form>
        {msg && <p className="meta" role="status">{msg}</p>}
        {aConfirmer ? (
          <div className="card confirme-v3" role="group" aria-label="Confirmer la position"><b>{aConfirmer.label}</b><span className="meta">Le point est le centre du lieu : précise-le si tu pars d'ailleurs.</span>
            <div className="row"><button className="btn primary" onClick={() => choisir({ lat: aConfirmer.lat, lon: aConfirmer.lon, label: aConfirmer.label })}>Partir du centre</button><button className="btn" onClick={() => setCarte(true)}>Préciser à l'épingle</button></div></div>)
          : lieux.length > 0 && <div className="suggest" role="group" aria-label="Propositions">{lieux.map((l) => (
            <button key={`${l.label}|${l.detail}`} onClick={() => toucher(l)}><Icon name="pin" size={18} /><span><b>{l.label}</b>{l.detail && <><br /><span className="meta">{l.detail}</span></>}</span></button>))}</div>}
        {carte ? <Epingle depart={aConfirmer ?? pos ?? FRANCE_CENTRE} zoom={aConfirmer || pos ? 13 : 5} aPlacer={!aConfirmer && !pos} enLigne={enLigne} action="Partir d'ici" valider={(p) => choisir({ ...p, label: aConfirmer ? `${aConfirmer.label}, épingle` : "Épingle" })} />
          // Sans position (Félix, 26 déc. 2026) : la petite carte montre toute la France, aucune position devinée ; l'épingle ne se pose qu'après un geste, assez près (POS-02).
          : !aConfirmer && <div className="minimap minimap-v3"><Epingle depart={pos ?? FRANCE_CENTRE} zoom={pos ? 13 : 5} enLigne={enLigne} compact aPlacer surBouge={() => { if (epingle) { setEpingle(null); setQ(initial.current); setTape(false); } }} action={epingle ? "Épingle posée" : "Poser l'épingle ici"}
            valider={(p) => { if (auto && Math.hypot(p.lat - pos.lat, (p.lon - pos.lon) * Math.cos((pos.lat * Math.PI) / 180)) * 111e3 < 100) { setMsg("L'épingle est sur la position du téléphone : déplace la carte pour en choisir une autre."); return; } // PRV-01 : jamais la position du téléphone gardée sous un autre nom
              setEpingle(p); setQ(`${A.nombre(p.lat, 3)} ; ${A.nombre(p.lon, 3)}`); setTape(false); setLieux([]); setMsg(""); }} /></div>}
        {recentes.length > 0 && <div className="chips recentes-v3" role="group" aria-label="Positions récentes, sur cet appareil">
          {recentes.map((r) => <button type="button" key={r.label} className="chip" onClick={() => choisir(r)}>{r.label}</button>)}
          <button type="button" className="chip" aria-label="Effacer les positions récentes" onClick={() => { effacerPositions(); setRecentes([]); titre.current?.focus(); }}>Effacer</button></div>}
        {/* Grande carte ou lieu à confirmer ouverts : leurs propres boutons (« Partir d'ici », « Partir du centre ») décident ; « Utiliser » n'y perdrait rien. */}
        {!carte && !aConfirmer && <button type="button" className="btn primary" onClick={utiliser}>Utiliser cette position</button>}
        <p className="meta">Jamais de géolocalisation par adresse IP. La position reste sur ton appareil ; seule une position arrondie à 100 m sert au calcul des trajets et au nom de la commune.</p>
      </div>
    </>
  );
}


