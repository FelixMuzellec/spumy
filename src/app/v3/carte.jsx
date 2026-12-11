// V3, phase 10 — Carte BORD (P4, V3-028, V3-029) : fond Plan IGN de la Géoplateforme (Leaflet), pastilles à anneau du
// prototype validé (C-20, classes `.ring`), groupes dépliés au toucher (C-22, AC-UX-10), filtres et compteurs (C-24,
// MAP-04, MAP-08), bulle du spot (C-25), légende (C-23). Décision de Félix (11 déc. 2026) : au départ, la carte cadre les
// spots à 1 h de route ou moins ; en dézoomant, les spots plus loin apparaissent (leur météo est demandée à l'affichage) ;
// aucune mention « à vérifier » sur la carte ; un « ! » seulement pour un danger avéré (non recommandé, ou alerte due à une
// condition dangereuse, AP-09) ; la fiche dit ce qui n'a pas pu être vérifié. Un groupe se déplie en liste au toucher : un toucher de plus
// par spot, sans chevauchement, quel que soit le nombre de spots (AC-UX-10). Chaque pastille lit la même vue que Home et la fiche
// (src/app/v3/journee.js) : même texte, même couleur, même statut (REC-07). Aucune couche de terrain sans données
// réelles (MAP-09) : le bouton « Couches » le dit. Hors ligne : « carte indisponible hors ligne », aucune tuile demandée.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import { TIERS } from "../../design/v3/tokens.js";
import { km } from "../../core/routage/routage.js";
import * as A from "../presentation/index.js";
import { Icon } from "./icones.jsx";

/** Plan IGN (WMTS de la Géoplateforme, licence ouverte) : seules les tuiles de la vue sont demandées (MAP-05, V3-012). */
export const TUILES_PLAN_IGN = "https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2"
  + "&STYLE=normal&TILEMATRIXSET=PM&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&FORMAT=image/png";
export const ATTRIBUTION = "Fond : Plan IGN © IGN – Géoplateforme";
const ZONE = 48; // zone de toucher d'une pastille (D-11, AC-UX-03) ; deux zones qui se touchent forment un groupe
const TOP = 150; // en-tête de la carte (champ de lieu, filtres) : les pastilles restent dessous au cadrage
const BW = 196; // largeur de la bulle (maquette Carte)

const REGLE = {
  tous: "Tous : les spots de la zone affichée ; au départ, ceux à 1 h de route ou moins. Dézoome pour voir plus loin.",
  favorables: `Favorables : Favorabilité affichée de 75 ou plus, sécurité vérifiée sans alerte ; jamais « sans danger ».`,
  mine: "Mes spots : ceux que tu as ajoutés, privés sur cet appareil.",
};

/** @typedef {import("./journee.js").VueSpot} VueSpot */

/** Spots montrés par un filtre (C-24) ; les compteurs comptent exactement ces pastilles (MAP-04). @param {VueSpot[]} vues @param {string} f */
export const filtrer = (vues, f) => vues.filter((v) => (f === "favorables" ? v.favorable : f === "mine" ? false : true));

/** Danger avéré (« ! ») : non recommandé, ou alerte due à une condition dangereuse (AP-09) ; jamais pour une donnée inconnue seule. @param {VueSpot} v */
export const dangerAvere = (v) => v.fav.pastille.barre === true || v.securite.alerte === true;

/**
 * Groupes de pastilles à l'écran (C-22) : dans l'ordre de la note, chaque pastille rejoint le premier groupe dont la
 * pastille de tête (la meilleure note) chevauche sa zone de toucher ; sinon elle ouvre un groupe, posé à sa propre place.
 * Deux têtes ne se chevauchent donc jamais : chaque zone de 48 px reste libre (D-11). Pur, testé avec des points d'écran.
 * @template {{ id: string }} T @param {(T & { x: number, y: number })[]} pts @returns {{ cle: string, x: number, y: number, items: (T & { x: number, y: number })[] }[]}
 */
export function grouper(pts) {
  /** @type {{ cle: string, x: number, y: number, items: (T & { x: number, y: number })[] }[]} */
  const g = [];
  for (const p of pts) {
    const G = g.find((q) => Math.abs(q.x - p.x) < ZONE && Math.abs(q.y - p.y) < ZONE);
    if (G) G.items.push(p); else g.push({ cle: p.id, x: p.x, y: p.y, items: [p] });
  }
  for (const G of g) G.cle = G.items.map((i) => i.id).join("+");
  return g;
}

/** Tuiles 256 px couvertes par la vue au zoom affiché, « z,xmin,xmax,ymin,ymax » (contrôle de MAP-05 : aucune tuile hors de la vue). @param {L.Map} m */
const tuilesVue = (m) => { const b = m.getPixelBounds(), z = m.getZoom(); return [z, Math.floor(b.min.x / 256), Math.floor((b.max.x - 1) / 256), Math.floor(b.min.y / 256), Math.floor((b.max.y - 1) / 256)].join(","); };

/** Pastille (C-20) : anneau du palier pour un nombre ; neutre pour « ≥ N », « – » ou un mot ; « ! » pour un danger avéré ; barrée si non recommandé. */
/** Largeur d'un nom (16 px, police du texte), mesurée au canevas ; estimation sinon. @type {Map<string, number>} */
const LARGEURS = new Map();
/** @type {CanvasRenderingContext2D | null} */
let ctx2d = null;
/** @param {string} nom */
function largeurNom(nom) {
  const x = LARGEURS.get(nom); if (x) return x;
  let w = nom.length * 8.3 + 6;
  try {
    ctx2d = ctx2d || document.createElement("canvas").getContext("2d");
    if (ctx2d) { ctx2d.font = `400 16px ${getComputedStyle(document.documentElement).getPropertyValue("--font-text") || "sans-serif"}`; w = Math.ceil(ctx2d.measureText(nom).width) + 14; }
    if (document.fonts?.status === "loaded") LARGEURS.set(nom, w);
  } catch { /* estimation */ }
  return w;
}

function Pastille({ v, choisi, surChoix, cote = null }) {
  const f = v.fav, nr = f.pastille.barre, danger = dangerAvere(v);
  const palier = f.palier && f.pastille.anneau === "palier" && !nr ? f.palier : null;
  const mot = !/^[\d–≥ ]+$/.test(f.pastille.texte);
  return (
    <button className={`ring${choisi ? " sel" : ""}${nr ? " nr" : ""}${danger ? " danger" : ""}${!palier ? " empty" : ""}`} data-spot={v.id}
      style={/** @type {any} */ ({ "--tier": palier ? `var(--tier-${palier.id})` : "var(--v6-ring-muted)" })}
      aria-label={`${v.nom}, ${f.aria.nom}${danger ? `, danger : ${v.securite.libelle.toLowerCase()}` : ""}, ${v.trajet}`} aria-pressed={choisi} onClick={() => surChoix(v.id)}>
      <svg className="arc" viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="21" className="track" />
        <circle cx="24" cy="24" r="21" className="val" pathLength="100" strokeDasharray={`${palier && f.nombre != null ? f.nombre : 0} 100`} />
      </svg>
      <span className={`v num${mot ? " mot" : ""}`}>{f.pastille.texte}</span>
      {danger && <span className="badge-warn bang" aria-hidden="true">!</span>}
      {cote && <span className={`nm ${cote}`} aria-hidden="true">{v.nom}</span>}
    </button>
  );
}

/** Légende (C-23) : les 6 paliers avec leurs bornes, puis les signes sans couleur. */
function Legende() {
  const [ouverte, setOuverte] = useState(false);
  return (
    <div className={`legend6${ouverte ? " open" : ""}`}>
      {ouverte && (
        <div className="lg-body" id="lg-body">
          <b>Favorabilité</b>
          <ul>{[...TIERS].reverse().map((t) => <li key={t.id}><i style={{ background: `var(--tier-${t.id})` }} /><span>{t.word}</span><span className="num">{t.min}–{t.max}</span></li>)}</ul>
          <p className="lg-note"><b className="bang-lg">!</b> danger avéré (vent, houle, marée, fermeture) · « ≥ 60 » fourchette, sans couleur · <s>–</s> non recommandé · – sans note ou hors plage utile</p>
          <p className="lg-note">Sans « ! » : aucun danger connu, ce qui ne veut pas dire sans risque ; la fiche dit ce qui n'a pas pu être vérifié.</p>
        </div>
      )}
      <button className="lg-btn" aria-expanded={ouverte} aria-controls="lg-body" onClick={() => setOuverte((o) => !o)}>
        <span className="dots" aria-hidden="true">{TIERS.map((t) => <i key={t.id} style={{ background: `var(--tier-${t.id})` }} />)}</span>
        <span>Légende</span><Icon name={ouverte ? "down" : "up"} size={16} />
      </button>
    </div>
  );
}

/** Bulle du spot (C-25) : temps de route (« jusqu'au poste » si l'accès manque), distance à vol d'oiseau dite en clair, meilleur moment, note. */
function Bulle({ v, p, w, h, depart, cibleDe, aller, fermer }) {
  const droite = p.x + 30 + BW <= w - 12, left = droite ? p.x + 30 : Math.max(12, p.x - 30 - BW);
  const top = Math.min(Math.max(TOP - 8, p.y - 40), h - 260);
  const c = cibleDe(v.id), d = c && depart ? km(depart, c) : null;
  return (
    <div className={`pop6 ${droite ? "r" : "l"}`} style={/** @type {any} */ ({ left, top, width: BW, "--ay": `${p.y - top}px` })} role="dialog" aria-label={v.nom}
      onKeyDown={(e) => e.key === "Escape" && fermer()}>
      <b className="pop6-t">{v.nom}</b>
      <ul>
        <li><Icon name="pin" size={20} /><span className="num">{v.trajet}{d != null ? <><br /><span className="meta">{A.nombre(d, 1)} km à vol d'oiseau</span></> : null}</span></li>
        <li className="best6"><Icon name="clock" size={20} /><span>{/^\d/.test(v.fenetre) ? <>Meilleur moment<br /><b className="num">{v.fenetre}</b></> : v.fenetre}</span></li>
        <li><Icon name="fish" size={20} /><span>{v.fav.texte}</span></li>
      </ul>
      {dangerAvere(v) && <p className="pop6-src">! {v.securite.libelle}{v.raisons[0] ? ` · ${v.raisons[0]}` : ""}</p>}
      <a className="btn small" href={`#spot=${encodeURIComponent(v.id)}`} onClick={() => aller("spot", v.id)}>Fiche</a>
    </div>
  );
}

/**
 * @param {{ journee: any, pos: any, enLigne: boolean, choisi: string | null, setChoisi: (id: string | null) => void,
 *   aller: (p: string, a: string | null) => void, ouvrirPosition: () => void, cibleDe: (id: string) => { lat: number, lon: number } | null, Champ: any }} p
 */
export function Carte({ journee, pos, enLigne, choisi, setChoisi, aller, ouvrirPosition, cibleDe, Champ, surVue }) {
  const boite = useRef(/** @type {HTMLDivElement | null} */ (null)), carte = useRef(/** @type {L.Map | null} */ (null));
  const [, setTic] = useState(0);
  const [taille, setTaille] = useState({ w: 0, h: 0 });
  const [filtre, setFiltre] = useState("tous");
  const [deplie, setDeplie] = useState(/** @type {string | null} */ (null));
  const [message, setMessage] = useState("");
  /** @type {VueSpot[]} */
  const proches = useMemo(() => (journee ? [...journee.top, ...journee.documentes, ...journee.aVerifier, ...journee.nonRecommandes] : []), [journee]);
  // Tous les spots : les proches, puis ceux au-delà d'1 h (montrés seulement quand la vue les atteint, en dézoomant).
  const vues = useMemo(() => (journee ? [...proches, ...journee.exclus] : []), [journee, proches]);
  const note = (/** @type {VueSpot} */ v) => v.fav.nombre ?? v.fav.jauge.bas ?? -1;
  const montres = useMemo(() => filtrer(vues, filtre).sort((a, b) => note(b) - note(a)), [vues, filtre]);
  const cadres = useMemo(() => filtrer(proches, filtre), [proches, filtre]);

  // Carte Leaflet créée une fois ; fond Plan IGN seulement en ligne (aucune tuile demandée hors ligne).
  useLayoutEffect(() => {
    if (!boite.current) return;
    const m = L.map(boite.current, { zoomControl: false, attributionControl: false, keyboard: true, minZoom: 6, maxZoom: 17, zoomSnap: 1 }); // aucune vue avant la position : jamais de région par défaut (POS-02)
    carte.current = m;
    const f = () => setTic((t) => t + 1);
    m.on("move zoom resize viewreset", f);
    m.on("click", () => { setChoisi(null); setDeplie(null); });
    m.on("zoomstart", () => setDeplie(null));
    const ro = new ResizeObserver(() => { m.invalidateSize(false); const r = boite.current?.getBoundingClientRect(); if (r) setTaille({ w: r.width, h: r.height }); });
    ro.observe(boite.current);
    return () => { ro.disconnect(); m.remove(); carte.current = null; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const m = carte.current; if (!m || !enLigne) return;
    const t = L.tileLayer(TUILES_PLAN_IGN, { maxZoom: 17, maxNativeZoom: 17, keepBuffer: 0, tileSize: 256, className: "tuiles-ign" }).addTo(m);
    return () => { t.remove(); };
  }, [enLigne]);

  // Cadrage (MAP-01) : position active et spots montrés, sous l'en-tête et au-dessus des boutons.
  const cadrer = useCallback(() => {
    const m = carte.current; if (!m || !pos) return;
    const pts = [[pos.lat, pos.lon], ...cadres.map((v) => [v.lat, v.lon])];
    if (pts.length === 1) m.setView([pos.lat, pos.lon], 11, { animate: false });
    else m.fitBounds(L.latLngBounds(/** @type {any} */ (pts)), { paddingTopLeft: [28, TOP], paddingBottomRight: [84, 72], maxZoom: 13, animate: false });
  }, [pos, cadres]);
  const cadre = useRef("");
  useEffect(() => {
    // Recadrage à un changement de position ou de filtre, et à l'arrivée des spots ; jamais pendant qu'on regarde la carte.
    // Aucune vue (donc aucune tuile) avant que la journée soit calculée : un seul cadrage, sur les spots retenus.
    const cle = `${pos?.lat},${pos?.lon},${filtre},${cadres.length > 0}`;
    if (taille.w && journee && cle !== cadre.current) { cadre.current = cle; cadrer(); }
  }, [taille.w, pos, filtre, cadres.length, cadrer, journee]);

  // Vue déplacée ou dézoomée : la page demande la météo des spots de la vue qui n'en ont pas encore (coordonnées des spots seules).
  useEffect(() => {
    const mm = carte.current; if (!mm || !surVue) return;
    const f = () => { const b = mm.getBounds(); surVue({ sud: b.getSouth(), nord: b.getNorth(), ouest: b.getWest(), est: b.getEast() }); };
    mm.on("moveend", f);
    return () => { mm.off("moveend", f); };
  }, [surVue]);

  // Le spot de l'adresse (#carte=<id>) : sa bulle s'ouvre s'il est sur la carte.
  const m = carte.current && /** @type {any} */ (carte.current)._loaded ? carte.current : null;
  const ecran = (/** @type {{ lat: number, lon: number }} */ v) => { const p = m ? m.latLngToContainerPoint([v.lat, v.lon]) : { x: -1e4, y: -1e4 }; return { x: p.x, y: p.y }; };
  const pts = taille.w && m ? montres.map((v) => ({ ...v, ...ecran(v) })) : [];
  const groupes = grouper(pts);
  // Une pastille (ou un groupe) est dessinée si son centre est dans la vue : en dézoomant, les spots plus loin entrent.
  const dansVue = (/** @type {{ x: number, y: number }} */ p) => p.x >= 0 && p.y >= 0 && p.x <= taille.w && p.y <= taille.h;
  const visibles = groupes.filter(dansVue);
  // Compteurs = spots dessinés dans la vue, membres des groupes compris (MAP-04), pour chaque filtre.
  const compter = (/** @type {string} */ f) => (taille.w && m ? grouper(filtrer(vues, f).sort((a, b) => note(b) - note(a)).map((v) => ({ ...v, ...ecran(v) })))
    .filter(dansVue).reduce((x, G) => x + G.items.length, 0) : 0);
  const n = { tous: compter("tous"), favorables: compter("favorables") };
  const gDeplie = deplie ? visibles.find((G) => G.cle === deplie) ?? null : null;

  /** @type {Record<string, { x: number, y: number }>} */
  const ou = {};
  for (const G of visibles) if (G.items.length === 1) ou[G.items[0].id] = { x: G.x, y: G.y };
  if (gDeplie) for (const it of gDeplie.items) ou[it.id] = { x: gDeplie.x, y: gDeplie.y };
  const vChoisi = choisi ? montres.find((v) => v.id === choisi) ?? null : null;
  const pChoisi = vChoisi ? ou[vChoisi.id] ?? null : null;
  const ref = pos && m ? ecran(pos) : null;
  const choisir = (/** @type {string} */ id) => setChoisi(choisi === id ? null : id);
  useEffect(() => { const f = (/** @type {KeyboardEvent} */ e) => { if (e.key === "Escape") { setChoisi(null); setDeplie(null); } }; addEventListener("keydown", f); return () => removeEventListener("keydown", f); }, [setChoisi]);
  // Noms des spots (prototype validé, geomap.jsx) : à gauche, sinon à droite, sinon cachés ; jamais sur une pastille, un autre
  // nom, l'en-tête, les boutons ou la légende (MAP-03 : aucun chevauchement illisible). Le spot choisi d'abord, puis les meilleures notes.
  /** @type {Record<string, "left" | "right">} */
  const cotes = {};
  if (taille.w) {
    const R = 24, boites = visibles.map((G) => [G.x - R, G.y - R, G.x + R, G.y + R]);
    boites.push([0, 0, taille.w, TOP], [taille.w - 70, taille.h - 290, taille.w, taille.h], [0, taille.h - 84, 168, taille.h]);
    const touche = (/** @type {number[]} */ b) => boites.some((o) => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]);
    const rang = (/** @type {any} */ G) => (G.items[0].id === choisi ? 1000 : note(G.items[0]));
    for (const G of visibles.filter((q) => q.items.length === 1).sort((a, b) => rang(b) - rang(a))) {
      const w = largeurNom(G.items[0].nom), g = [G.x - R - 9 - w, G.y - 11, G.x - R - 8, G.y + 11], d = [G.x + R + 8, G.y - 11, G.x + R + 9 + w, G.y + 11];
      const cote = g[0] >= 4 && !touche(g) ? "left" : d[2] < taille.w - 74 && !touche(d) ? "right" : null;
      if (cote) { cotes[G.items[0].id] = cote; boites.push(cote === "left" ? g : d); }
    }
  }
  const chips = /** @type {const} */ ([["tous", "Tous", n.tous], ["favorables", "Favorables", n.favorables], ["mine", "Mes spots", 0]]);

  return (
    <div className="screen6 carte-v3">
      <div className="mapwrap6">
        <h1 className="vh">Carte des spots autour de ta position</h1>
        <div className="map6 leaflet-v3" ref={boite} data-zoom={m ? m.getZoom() : ""} data-tuiles={m ? tuilesVue(m) : ""} role="application" aria-label="Carte : flèches pour déplacer, + et − pour zoomer" />
        {!enLigne && <p className="rule6 hors-ligne" role="status"><Icon name="offline" size={16} /> Carte indisponible hors ligne : les spots restent dans la liste de Home.</p>}
        {ref && <span className="ref6" style={{ left: ref.x, top: ref.y }} aria-hidden="true" />}
        <div className="mk6">
          {visibles.map((G) => G.items.length === 1 ? null : (
            <div key={G.cle} className="mk6-at" style={{ left: G.x, top: G.y }}>
              <button className="ring cluster" data-groupe={G.cle} style={/** @type {any} */ ({ "--tier": G.items[0].fav.palier && G.items[0].fav.pastille.anneau === "palier" ? `var(--tier-${G.items[0].fav.palier.id})` : "var(--v6-ring-muted)" })}
                aria-label={`Groupe de ${G.items.length} spots, meilleur ${G.items[0].fav.aria.nom} : ${G.items.map((i) => i.nom).join(", ")} ; déplier`} aria-expanded={G === gDeplie}
                onClick={() => { setDeplie(G.cle); setChoisi(null); }}>
                <svg className="arc" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21" className="track" /><circle cx="24" cy="24" r="21" className="val" pathLength="100" strokeDasharray={`${G.items[0].fav.nombre ?? 0} 100`} /></svg>
                <span className={`v num${/^[\d–≥ ]+$/.test(G.items[0].fav.pastille.texte) ? "" : " mot"}`}>{G.items[0].fav.pastille.texte}</span><span className="more6 num" aria-hidden="true">+{G.items.length - 1}</span>
              </button>
            </div>
          ))}
          {visibles.filter((G) => G.items.length === 1).map((G) => (
            <div key={G.cle} className="mk6-at" style={{ left: G.x, top: G.y }}><Pastille v={G.items[0]} choisi={choisi === G.items[0].id} surChoix={choisir} cote={cotes[G.items[0].id] ?? null} /></div>
          ))}
        </div>
        {gDeplie && !vChoisi && (
          <div className="pop6 liste-v3" role="dialog" aria-label={`Groupe de ${gDeplie.items.length} spots`} style={/** @type {any} */ ({ left: 12, right: 12, top: TOP - 8 })}>
            <div className="row between"><b className="pop6-t">{gDeplie.items.length} spots ici</b><button className="btn small" onClick={() => setDeplie(null)}>Fermer</button></div>
            <ul className="list">{gDeplie.items.map((it) => (
              <li key={it.id} className="lrow"><span className="mk6-at statique"><Pastille v={it} choisi={false} surChoix={(id) => setChoisi(id)} /></span>
                <span className="grow"><b>{it.nom}</b><br /><span className="meta">{it.fav.texte} · {it.trajet}</span></span></li>))}</ul>
          </div>
        )}
        {vChoisi && pChoisi && <Bulle v={vChoisi} p={pChoisi} w={taille.w} h={taille.h} depart={pos} cibleDe={cibleDe} aller={aller} fermer={() => setChoisi(null)} />}
        <div className="ctl6">
          <button className="ctlb" aria-label="Position : me géolocaliser ou saisir" onClick={ouvrirPosition}><Icon name="locate" size={24} /></button>
          <button className="ctlb" aria-label="Couches de terrain" onClick={() => setMessage("Couches de terrain (fonds, profondeurs, estran, courants) : aucune donnée réelle disponible pour l'instant ; rien n'est dessiné sans source.")}><Icon name="layers" size={24} /></button>
          <div className="ctlg">
            <button aria-label="Zoomer" onClick={() => carte.current?.zoomIn()}><Icon name="plus" size={24} /></button>
            <button aria-label="Dézoomer" onClick={() => carte.current?.zoomOut()}><Icon name="minus" size={24} /></button>
            <button aria-label="Vue d'ensemble" onClick={cadrer}><Icon name="fit" size={22} /></button>
          </div>
        </div>
        <Legende />
        <span className="attrib">{enLigne ? ATTRIBUTION : "Carte indisponible hors ligne"}</span>
        <div className="top6">
          {Champ}
          <div className="chips6" role="group" aria-label="Filtres">
            {chips.map(([k, l, c]) => (
              <button key={k} className="chip6" aria-pressed={filtre === k} aria-description={REGLE[k]} onClick={() => { setFiltre(k); setChoisi(null); setDeplie(null); }}>
                {k === "favorables" && <i className="dot6" aria-hidden="true" />}
                {l}<b className="num">{c}</b></button>
            ))}
          </div>
          {filtre !== "tous" && <p className="rule6" role="status">{REGLE[filtre]}</p>}
          {filtre === "mine" && <p className="rule6 empty">Aucun spot ajouté sur cet appareil pour l'instant.</p>}
          {!pos && <p className="rule6" role="status">Choisis une position : la carte se centre dessus et montre les spots à 1 h de route ou moins.</p>}
          {message && <p className="rule6" role="status">{message}</p>}
        </div>
      </div>
      {journee && <p className="meta carte-pied">{vues.length} spots à 1 h de route ou moins · {journee.exclus.length} au-delà (ou sans temps de route connu), non montrés.</p>}
    </div>
  );
}
