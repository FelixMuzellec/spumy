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
import { flushSync } from "react-dom";
import L from "leaflet";
import { TIERS } from "../../design/v3/tokens.js";
import { km } from "../../core/routage/routage.js";
import * as A from "../presentation/index.js";
import { Icon } from "./icones.jsx";
import { estPerso } from "./mes-spots.js";
import { caler, calerAuMieux, grouper, placerNoms, zoomDuGroupe } from "./disposition.js";
import { DEGRADE } from "./meteo-donnees.js";
import { cleDeVue, garderVue, vueGardee } from "./visite.js";
import { Nom, Pastille, dangerAvere } from "./pastille.jsx";
import { ligneDangerGroupe } from "./journee.js";

export { Pastille, dangerAvere }; // sans Leaflet, pour la fiche (pastille.jsx ; CT-74)

/** Plan IGN (WMTS de la Géoplateforme, licence ouverte) : seules les tuiles de la vue sont demandées (MAP-05, V3-012). */
export const TUILES_PLAN_IGN = "https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2"
  + "&STYLE=normal&TILEMATRIXSET=PM&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&FORMAT=image/png";
export const ATTRIBUTION = "Fond : Plan IGN © IGN – Géoplateforme";
const TOP_MIN = 120; // en-tête posé sur la carte (marque, champ de lieu, filtres), mesuré à l'écran : les pastilles restent dessous
const BW = 196; // largeur de la bulle (maquette Carte)
export const PW = 208; // largeur du panneau Météo (maquette vidéo ; 250 px au plus, C-28)

const REGLE = {
  tous: "Tous : les spots de la zone affichée ; au départ, ceux à 1 h de route ou moins. Dézoome pour voir plus loin.",
  favorables: `Favorables : Favorabilité affichée de 75 ou plus, sécurité vérifiée sans alerte ; jamais « sans danger ».`,
  mine: "Mes spots : ceux que tu as ajoutés, privés sur cet appareil.",
};

/** @typedef {import("./journee.js").VueSpot} VueSpot */

/** Spots montrés par un filtre (C-24) ; les compteurs comptent exactement ces pastilles (MAP-04). @param {VueSpot[]} vues @param {string} f */
export const filtrer = (vues, f) => vues.filter((v) => (f === "favorables" ? v.favorable : f === "mine" ? estPerso(v.id) : true));


/** Tuiles 256 px couvertes par la vue au zoom affiché, « z,xmin,xmax,ymin,ymax » (contrôle de MAP-05 : aucune tuile hors de la vue). @param {L.Map} m */
/** France métropolitaine, Corse comprise : la vue d'une carte sans position (aucune région privilégiée). */
export const FRANCE = /** @type {[[number, number], [number, number]]} */ ([[41.3, -5.2], [51.1, 9.6]]);
/** Centre de la France métropolitaine (petites cartes sans position, zoom 5). */
export const FRANCE_CENTRE = { lat: 46.5, lon: 1.9 };
const tuilesVue = (m) => { const b = m.getPixelBounds(), z = m.getZoom(); return [z, Math.floor(b.min.x / 256), Math.floor((b.max.x - 1) / 256), Math.floor(b.min.y / 256), Math.floor((b.max.y - 1) / 256)].join(","); };

/** Largeur d'un nom (16 px, police du texte), mesurée au canevas ; estimation sinon. @type {Map<string, number>} */
const LARGEURS = new Map();
/** @type {CanvasRenderingContext2D | null} */
let ctx2d = null;
/** @param {string} nom */
/** Taille des noms : celle réglée par la personne, une fois et demie au plus (même borne que la feuille de styles). */
/** Zone de groupement des pastilles : 48 px, plus large avec le texte agrandi (CT-97). */
const zoneTexte = () => Math.round(48 * grandNom());
const grandNom = () => Math.min(1.5, Math.max(1, parseFloat(getComputedStyle(document.documentElement).fontSize) / 16 || 1));
/** Texte agrandi par la personne (avant.js) : la mise en page passe à la ligne. */
const grandTexte = () => document.documentElement.hasAttribute("data-grand-texte");
/** Petit téléphone (hauteur de 640 px au plus) ou texte agrandi sur un téléphone ou une tablette : moins d'éléments à l'écran (Félix, 24 déc. 2026). */
/** Bas de la partie vue sous un élément dont le haut est `haut` : la barre d'onglets du bas (téléphone), sinon le bas de la fenêtre (ordinateur : onglets en haut). */
export const basVisible = (/** @type {number} */ haut) => { const n = [...document.querySelectorAll("nav")].map((e) => e.getBoundingClientRect().top).filter((t) => t > haut + 40); return Math.min(innerHeight, ...n); };
export const petitEcran = () => innerWidth < 1024 && (innerHeight <= 640 || grandTexte());
function largeurNom(nom) {
  const x = LARGEURS.get(nom); if (x) return x;
  const px = 16 * grandNom(); let w = (nom.length * 8.3 * px) / 16 + 6;
  try {
    ctx2d = ctx2d || document.createElement("canvas").getContext("2d");
    if (ctx2d) { ctx2d.font = `400 ${px}px ${getComputedStyle(document.documentElement).getPropertyValue("--font-text") || "sans-serif"}`; w = Math.ceil(ctx2d.measureText(nom).width) + 14; }
    if (document.fonts?.status === "loaded") LARGEURS.set(nom, w);
  } catch { /* estimation */ }
  return w;
}

/** Hauteur de la légende fermée et de l'attribution, selon la largeur de l'écran. @param {number} w @param {boolean} meteo */
const basFerme = (w, meteo) => (meteo ? (w < 375 ? 134 : 110) : w < 375 ? 134 : w <= 480 ? 116 : 84); // Carte : source de la météo au pied, sur deux ou trois lignes (CT-79)
/** Zones de la carte prises par l'en-tête, les boutons et la légende. @param {{ w: number, h: number }} t @param {HTMLElement | null} haut @param {number} basLegende @param {boolean} meteo @param {number} [sous] une pastille peut passer un peu sous le bord de l'en-tête quand on déplace la carte ; au cadrage, jamais (8) @returns {number[][]} */
// `hc` : bas des boutons et de la partie vue (CT-86). Dessous, rien n'est calé quand il reste au moins 200 px de carte vue (CT-97 : une pastille coupée par
// la barre d'onglets) ; en deçà (paysage d'un téléphone), la bande reste libre, sinon des spots ne tenaient plus (registre du 24 déc., CT-92).
// `bande` : seulement pour le cadrage ; le dessin garde les pastilles de la partie que la page fait défiler (relecture séparée : sinon un « ! » s'y perdait).
const zonesPrises = ({ w, h, hc = h }, haut, basLegende, meteo, sous = 18, bande = false) => { const bas = Math.max(TOP_MIN, haut ? haut.offsetTop + haut.offsetHeight + 8 : TOP_MIN);
  return [[0, 0, haut ? haut.offsetLeft + haut.offsetWidth : w, bas - sous], [w - 76, hc - (meteo ? 230 : 290), w, hc], [0, h - basLegende, 172, h], ...(bande && hc < h && hc - bas >= 200 ? [[0, hc, w, h]] : [])]; };

const xy = (/** @type {{ x: number, y: number }} */ p) => ({ x: p.x, y: p.y });


/** Légende (C-23) : les 6 paliers avec leurs bornes, puis les signes sans couleur. */
/** `cachee` : une bulle ou un panneau est ouvert : la légende se ferme, et l'ouvrir ferme la bulle (`surOuvrir`) ; l'une ne couvre jamais l'autre (CT-46). */
function Legende({ vent = false, cachee = false, surOuvrir = () => {}, hautMax = 400 }) {
  const [ouverte, setOuverte] = useState(false);
  useEffect(() => { if (cachee) setOuverte(false); }, [cachee]);
  return (
    <div className={`legend6${ouverte ? " open" : ""}`} onKeyDown={(e) => { if (e.key === "Escape" && ouverte) { setOuverte(false); /** @type {HTMLElement | null} */ (e.currentTarget.querySelector(".lg-btn"))?.focus(); } }}>
      {ouverte && (
        <div className="lg-body" id="lg-body" role="region" aria-label="Légende de la carte" tabIndex={0} style={{ maxHeight: hautMax }}>
          {!vent && <b>Favorabilité</b>}
          {vent && <><b>Vent, en nœuds</b><div className="wind-scale" style={{ background: DEGRADE }} aria-hidden="true" /><div className="wind-ticks num"><span>0</span><span>14</span><span>28</span><span>42</span></div>
            <p className="lg-note">Couleur : force ; traits : sens où il souffle. Sans couleur : aucune donnée reçue.</p><b>Favorabilité</b></>}
          <ul>{[...TIERS].reverse().map((t) => <li key={t.id}><i style={{ background: `var(--tier-${t.id})` }} /><span>{t.word}</span><span className="num">{t.min}–{t.max}</span></li>)}</ul>
          <p className="lg-note"><b className="bang-lg">!</b> danger avéré (vent, houle, marée, fermeture) · « ≥ 60 » fourchette, sans couleur · <s>–</s> non recommandé · – sans note ou hors plage utile</p>
          <p className="lg-note">Sans « ! » : aucun danger connu, ce qui ne veut pas dire sans risque ; la fiche dit ce qui n'a pas pu être vérifié.</p>
        </div>
      )}
      <button className="lg-btn" aria-expanded={ouverte} aria-controls="lg-body" onClick={() => { if (!ouverte) surOuvrir(); setOuverte((o) => !o); }}>
        <span className="dots" aria-hidden="true">{TIERS.map((t) => <i key={t.id} style={{ background: `var(--tier-${t.id})` }} />)}</span>
        <span>Légende</span><Icon name={ouverte ? "down" : "up"} size={16} />
      </button>
    </div>
  );
}

/** Bulle du spot (C-25) : temps de route (« jusqu'au poste » si l'accès manque), distance à vol d'oiseau dite en clair, meilleur moment, note. */
function Bulle({ v, p, w, h, TOP, depart, cibleDe, aller, fermer, journal, caches = [] }) {
  // Texte agrandi : la bulle prend la largeur de la carte, défile dans son cadre, et « Fiche » reste en vue (AC-UX-11, CT-38).
  // Paysage d'un téléphone (480 px de haut au plus) : bulle de bord à bord, comme en texte agrandi ; la bulle étroite n'y tenait pas (CT-92, CI).
  const grand = grandTexte() || (innerWidth < 1024 && innerHeight <= 480), droite = p.x + 30 + BW <= w - 12, left = droite ? p.x + 30 : Math.max(12, p.x - 30 - BW);
  // Ni à droite ni à gauche (carte glissée par la personne) : dessous ou dessus, du côté le plus libre, jamais sur le spot choisi (C-25) ; elle défile si elle est plus haute.
  const pile = !grand && !droite && p.x - 30 - BW < 12, sous = h - p.y - 46, sur = p.y - 34 - TOP, enBas = sous >= sur;
  // Jamais au-dessus de l'en-tête ni sous la barre d'onglets : la bulle s'arrête au bas de la carte et défile dans son cadre, « Fiche » en vue (contrôle n° 5, CT-92).
  // Quand la bulle ne tient pas dans la partie vue de la carte (petit téléphone, paysage, texte agrandi ; Félix, 24 déc. 2026 : « réduis le nombre
  // d'éléments ») : moins de lignes (la distance et le journal restent dans la fiche), bornée entre l'en-tête et la barre d'onglets, ou le bas de la carte.
  const moi = useRef(/** @type {HTMLDivElement | null} */ (null)), [deborde, setDeborde] = useState(false), [basVu, setBasVu] = useState(h);
  const court = petitEcran() || deborde;
  useLayoutEffect(() => {
    const e = moi.current, cadre = /** @type {HTMLElement | null} */ (e?.offsetParent ?? null); if (!e || !cadre) return;
    const c = cadre.getBoundingClientRect(), nav = basVisible(c.top);
    const bas = Math.min(h, Math.min(nav, innerHeight) - c.top), r = e.getBoundingClientRect();
    if (Math.abs(bas - basVu) > 1) setBasVu(bas);
    if (!court && r.bottom - c.top > bas + 0.5) setDeborde(true);
  });
  // Fenêtre agrandie ou tournée : la bulle se remesure depuis sa forme complète.
  useEffect(() => { const f = () => setDeborde(false); addEventListener("resize", f); return () => removeEventListener("resize", f); }, []);
  const top = pile ? (enBas ? p.y + 34 : TOP) : court ? Math.max(TOP, Math.min(p.y - 40, basVu - 350)) : Math.min(Math.max(TOP, p.y - 40), h - 350);
  const c = cibleDe(v.id), d = c && depart && !court ? km(depart, c) : null;
  const j = journal?.(v.id) ?? { sorties: 0, poissons: 0 };
  // Bulle bornée : les dangers sous le nom (bulle étroite) ou sur le pied opaque avec « Fiche » (bulle de bord à bord, texte agrandi), toujours à
  // l'écran même quand la bulle n'a la place que de quelques lignes (contrôle n° 5, CT-92) ; le reste défile.
  const pied = grand || (court && !pile);
  const dangers = <>
    {dangerAvere(v) && <p className="pop6-src">! {v.securite.libelle}{v.raisons[0] ? ` · ${v.raisons[0]}` : ""}</p>}
    {caches.length > 0 && <p className="pop6-src pop6-caches">! Danger avéré aussi sous cette bulle : {caches.length > 3 ? `${caches.slice(0, 3).join(", ")} et ${caches.length - 3} autre${caches.length > 4 ? "s" : ""}` : caches.join(", ")}.</p>}
  </>;
  return (
    <div className={`pop6 ${grand ? "grande" : pile ? "pile" : droite ? "r" : "l"}${court && !grand && !pile ? " courte" : ""}`} style={/** @type {any} */ (grand ? { left: 12, right: 12, top: TOP, maxHeight: Math.max(120, Math.min(basVu, innerHeight - 92) - TOP - 12) } : pile ? { left, width: BW, maxHeight: Math.max(120, enBas ? sous : sur), ...(enBas ? { top } : { bottom: h - p.y + 34 }) } : { left, top, width: BW, ...(court ? { maxHeight: Math.max(120, basVu - top - 8) } : {}), "--ay": `${p.y - top}px` })} role="dialog" aria-label={v.nom} tabIndex={-1} ref={moi}
      onKeyDown={(e) => e.key === "Escape" && fermer()}>
      <b className="pop6-t">{v.nom}</b>
      {court && !grand && dangers}
      <ul>
        <li><Icon name="pin" size={20} /><span className="num">{v.trajet}{d != null ? <><br /><span className="meta">{A.nombre(d, 1)} km à vol d'oiseau</span></> : null}</span></li>
        {!court && <li><span className="cnt num" aria-hidden="true">{j.sorties}</span><span>sortie{j.sorties > 1 ? "s" : ""} · {j.poissons} poisson{j.poissons > 1 ? "s" : ""}</span></li>}
        <li className="best6"><Icon name="clock" size={20} /><span>{/^\d/.test(v.fenetre) ? <>Meilleur moment<br /><b className="num">{v.fenetre}</b></> : v.fenetre}</span></li>
        <li><Icon name="fish" size={20} /><span>{v.fav.texte}{v.sansMeteo && v.etat !== "DANGER" && v.etat !== "BLOCKED" ? <><br /><span className="meta">Météo inconnue : sécurité « à vérifier »</span></> : null}</span></li>
      </ul>
      {!court && !grand && dangers}
      {pied ? <div className="pop6-pied">{grand && (dangerAvere(v) || caches.length > 0) && <div className="pop6-pied-d">{dangers}</div>}<a className="btn small" href={`#spot=${encodeURIComponent(v.id)}`} onClick={() => aller("spot", v.id)}>Fiche</a></div>
        : <a className="btn small" href={`#spot=${encodeURIComponent(v.id)}`} onClick={() => aller("spot", v.id)}>Fiche</a>}
    </div>
  );
}

/**
 * @param {{ journee: any, pos: any, enLigne: boolean, choisi: string | null, setChoisi: (id: string | null) => void,
 *   aller: (p: string, a: string | null) => void, ouvrirPosition: () => void, cibleDe: (id: string) => { lat: number, lon: number } | null, Champ: any, surVue?: any, meteo?: any, dessous?: any, jourDit?: string | null, vise?: string | null }} p
 * `meteo` : la même carte en vue conditions (onglet Météo) : `danger` (spots « non recommandé » à l'heure affichée), `couche` (vent) sous les pastilles, `entete` (jours et heure) à
 * la place des filtres, `panneau` à la place de la bulle, `surCadre` prévenu de la zone affichée. `dessous` : sections sous la carte, ou fonction du spot choisi (à défaut, du mieux noté). `journal` : sorties et poissons d'un spot (AC-P4-03).
 */
export function Carte({ journee, pos, enLigne, choisi, setChoisi, aller, ouvrirPosition, cibleDe, Champ, surVue, meteo = null, dessous = null, journal = null, jourDit = null, vise = null, sourceNotes = null }) {
  const boite = useRef(/** @type {HTMLDivElement | null} */ (null)), carte = useRef(/** @type {L.Map | null} */ (null));
  const [, setTic] = useState(0);
  const [taille, setTaille] = useState({ w: 0, h: 0 });
  // Carte plus haute que l'écran (téléphone, texte doublé : la page défile pour montrer les spots) : la partie sous la barre d'onglets n'est pas vue
  // au premier écran. Les boutons (position, zoom, vue d'ensemble) se posent au bas de la partie vue, et la zone qu'ils prennent aussi (CT-86). La légende et
  // le pied restent au bas de la carte : montés eux aussi, ils ne laissaient qu'une pastille sur quatre au premier écran (mesuré, Météo à 320 × 568).
  const cacheBas = useRef(0), H = (/** @type {number} */ h) => h - cacheBas.current;
  const cacher = (/** @type {DOMRect} */ r) => {
    const nav = document.querySelector(".navwrap")?.getBoundingClientRect().height ?? 0, cb = innerWidth < 1024 ? Math.max(0, Math.round(r.height - (innerHeight - nav - (r.top + scrollY)))) : 0;
    cacheBas.current = cb; boite.current?.parentElement?.style.setProperty("--cache-bas", `${cb}px`);
  };
  const haut = useRef(/** @type {HTMLDivElement | null} */ (null));
  // L'en-tête change de hauteur (alerte de vent fort, bandeau) : sa nouvelle hauteur est lue par un ResizeObserver, après la mise en page et avant
  // l'affichage, et la carte est rendue de nouveau tout de suite (flushSync) : jamais une image où un groupe en danger reste sous l'alerte (CT-87).
  // Aucune mise en page forcée à chaque rendu (T-PERF-04 : 60 ms sur un téléphone moyen à l'arrivée des pastilles).
  const [TOP, setTOP] = useState(TOP_MIN);
  useLayoutEffect(() => {
    const e = haut.current; if (!e) return undefined;
    const ro = new ResizeObserver(() => { const t = Math.max(TOP_MIN, e.offsetTop + e.offsetHeight + 8); flushSync(() => setTOP(t)); });
    ro.observe(e); return () => ro.disconnect();
  }, []);
  const [filtre, setFiltre] = useState("tous");
  const [deplie, setDeplie] = useState(/** @type {string | null} */ (null));
  const [message, setMessage] = useState(""), [voix, setVoix] = useState(""); // `voix` : dit aux lecteurs d'écran seulement
  const [fondKo, setFondKo] = useState(false);
  /** @type {VueSpot[]} */
  const proches = useMemo(() => (journee ? [...journee.top, ...journee.documentes, ...journee.aVerifier, ...journee.nonRecommandes] : []), [journee]);
  // Tous les spots : les proches, puis ceux au-delà d'1 h (montrés seulement quand la vue les atteint, en dézoomant).
  // Au départ, seulement ceux à 1 h de route ou moins, même sur un grand écran (Félix, 11 déc. 2026, 1 h 08 ; CT-28).
  const [loin, setLoin] = useState(false), vues = useMemo(() => (journee ? [...proches, ...(loin ? journee.exclus : journee.exclus.filter((/** @type {VueSpot} */ v) => v.id === vise))] : []), [journee, proches, loin, vise]);
  const note = (/** @type {VueSpot} */ v) => v.fav.nombre ?? v.fav.jauge.bas ?? -1;
  const montres = useMemo(() => filtrer(vues, filtre).sort((a, b) => note(b) - note(a)), [vues, filtre]);
  const cadres = useMemo(() => filtrer(proches, filtre), [proches, filtre]);

  // Carte Leaflet créée une fois ; fond Plan IGN seulement en ligne (aucune tuile demandée hors ligne).
  useLayoutEffect(() => {
    if (!boite.current) return;
    const m = L.map(boite.current, { zoomControl: false, attributionControl: false, keyboard: true, minZoom: 6, maxZoom: 17, zoomSnap: 1 }); // sans position : toute la France, jamais une région par défaut (POS-02)
    carte.current = m;
    const f = () => setTic((t) => t + 1);
    m.on("move zoom resize viewreset", f);
    m.on("click", () => { setChoisi(null); setDeplie(null); });
    m.on("zoomstart", () => setDeplie(null));
    const ro = new ResizeObserver(() => { m.invalidateSize(false); const r = boite.current?.getBoundingClientRect(); if (r) { cacher(r); setTaille({ w: r.width, h: r.height }); } });
    ro.observe(boite.current);
    return () => { ro.disconnect(); m.remove(); carte.current = null; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const m = carte.current; if (!m || !enLigne) return;
    const t = L.tileLayer(TUILES_PLAN_IGN, { maxZoom: 17, maxNativeZoom: 17, keepBuffer: 0, tileSize: 256, className: "tuiles-ign" });
    // Fond indisponible (CR-04) : dit seulement si aucune tuile de la vue n'arrive ; une tuile reçue efface le message.
    t.on("tileerror", () => { if (!t.getContainer()?.querySelector(".leaflet-tile-loaded")) setFondKo(true); });
    t.on("tileload", () => setFondKo(false));
    t.addTo(m);
    return () => { t.remove(); setFondKo(false); };
  }, [enLigne]);

  // Cadrage (MAP-01) : position active et spots montrés, sous l'en-tête et au-dessus des boutons.
  const bornes = useCallback((/** @type {L.Map} */ m) => {
    const pts = [[pos.lat, pos.lon], ...cadres.map((v) => [v.lat, v.lon])], zone = L.latLngBounds(/** @type {any} */ (pts));
    const hg = L.point(28, (haut.current ? haut.current.offsetTop + haut.current.offsetHeight : TOP_MIN) + 40), bd = L.point(104, meteo ? 136 : 110);
    const zoom = pts.length === 1 ? 11 : Math.min(13, m.getBoundsZoom(zone, false, hg.add(bd))), t = m.getSize();
    // Plus près, si chaque pastille y tient en entier dans la partie libre de la carte (petit téléphone : un cran de plus, moins de groupes).
    for (let q = Math.min(13, zoom + 2); pts.length > 1 && q > zoom; q--) {
      const d = caler(pts.map((p) => m.project(/** @type {any} */ (p), q)), { w: t.x, h: t.y }, zonesPrises({ w: t.x, h: t.y, hc: H(t.y) }, haut.current, basFerme(t.x, !!meteo), !!meteo, 8, true));
      if (d) return { zone, hg, bd, zoom: q, centre: m.unproject([t.x / 2 - d.x, t.y / 2 - d.y], q) };
    }
    // En-tête haut (alerte de vent fort, hors ligne) sur un petit téléphone : tout ne tient pas à ce zoom. Un peu plus loin, les spots se regroupent :
    // le premier zoom où chaque groupe tient les montre tous, « +N » compris (MAP-01, CT-37). Sinon, les mieux notés d'abord : jamais une carte vide.
    const z = Math.max(m.getMinZoom(), Number.isFinite(zoom) ? zoom : 0), libres = zonesPrises({ w: t.x, h: t.y, hc: H(t.y) }, haut.current, basFerme(t.x, !!meteo), !!meteo, 8, true);
    const aZ = pts.map((p) => m.project(/** @type {any} */ (p), z)), ici = cadres.length ? caler(aZ, { w: t.x, h: t.y }, libres) : null;
    if (ici && zoom === z) {
      // Tout tient à ce zoom. Le cadrage de Leaflet (marges fixes) peut pourtant poser un spot sous la légende ou les boutons quand l'en-tête est haut
      // (hors ligne en tempête, 320 px : 32 spots sur 37 cachés, CT-55) : on garde alors le décalage calculé, qui laisse chaque pastille dans la partie libre.
      const c = m.project(zone.getSouthWest(), z).add(m.project(zone.getNorthEast(), z)).divideBy(2).add(bd.subtract(hg).divideBy(2)), d = L.point(t.x / 2 - c.x, t.y / 2 - c.y);
      const Z = libres.map((q) => [q[0] - 26, q[1] - 26, q[2] + 26, q[3] + 26]);
      if (aZ.some((p) => p.x + d.x < 26 || p.x + d.x > t.x - 26 || p.y + d.y < 26 || p.y + d.y > t.y - 26 || Z.some((q) => p.x + d.x > q[0] && p.x + d.x < q[2] && p.y + d.y > q[1] && p.y + d.y < q[3]))) return { zone, hg, bd, zoom: z, centre: m.unproject([t.x / 2 - ici.x, t.y / 2 - ici.y], z) };
    }
    if (cadres.length && !ici) {
      const tri = [...cadres].sort((a, b) => note(b) - note(a));
      for (let q = z; q >= m.getMinZoom(); q--) { const d = caler(grouper(tri.map((v) => ({ ...v, ...xy(m.project([v.lat, v.lon], q)) })), zoneTexte()), { w: t.x, h: t.y }, libres); if (d) return { zone, hg, bd, zoom: q, centre: m.unproject([t.x / 2 - d.x, t.y / 2 - d.y], q) }; }
      const d = calerAuMieux(grouper(tri.map((v) => ({ ...v, ...xy(m.project([v.lat, v.lon], z)) })), zoneTexte()), { w: t.x, h: t.y }, libres);
      if (d) return { zone, hg, bd, zoom: z, centre: m.unproject([t.x / 2 - d.x, t.y / 2 - d.y], z) };
    }
    return { zone, hg, bd, zoom, centre: null };
  }, [pos, cadres]); // eslint-disable-line react-hooks/exhaustive-deps
  // Sans position (Félix, 26 déc. 2026 : la carte s'affiche sans géolocalisation) : toute la France métropolitaine, aucun spot noté ni aucune
  // position devinée (AC-P14-02) ; recadrée quand la carte change de taille tant que la personne n'y a pas touché ; la position choisie
  // remplace cette vue par le cadrage de ses spots.
  const france = useRef({ touchee: false, pose: false });
  useEffect(() => {
    const m = carte.current; if (!m) return undefined;
    const f = () => { if (!france.current.pose) france.current.touchee = true; };
    m.on("dragstart zoomstart", f); return () => { m.off("dragstart zoomstart", f); };
  }, []);
  useEffect(() => {
    const m = carte.current; if (!m) return;
    // Zoom ramené à 6 sans animation : une animation en cours finirait après le cadrage sur les spots et le défairait.
    if (pos) { france.current.pose = true; if (/** @type {any} */ (m)._loaded && m.getZoom() < 6) m.setZoom(6, { animate: false }); m.setMinZoom(6); france.current = { touchee: false, pose: false }; return; }
    if (!taille.w || france.current.touchee) return;
    france.current.pose = true; m.setMinZoom(5);
    m.setView([FRANCE_CENTRE.lat, FRANCE_CENTRE.lon], Math.max(5, Math.min(7, m.getBoundsZoom(FRANCE, false, L.point(32, 32)))), { animate: false });
    france.current.pose = false;
  }, [pos, taille.w, taille.h]);
  const cadrant = useRef(false); // vue posée par l'application, pas par la personne
  const cadrer = useCallback(() => {
    const m = carte.current; if (!m || !pos) return;
    const b = bornes(m); zoomCadre.current = { zoom: b.zoom, auto: true }; setLoin(false); cadrant.current = true;
    if (cadres.length === 0) m.setView([pos.lat, pos.lon], 11, { animate: false });
    else if (b.centre) m.setView(b.centre, b.zoom, { animate: false });
    else m.fitBounds(b.zone, { paddingTopLeft: b.hg, paddingBottomRight: b.bd, maxZoom: 13, animate: false });
    cadrant.current = false;
  }, [pos, cadres, bornes]);
  // Plus loin qu'1 h : dès qu'on dézoome sous le cadrage de départ, ou qu'on déplace la carte de plus de la moitié de l'écran.
  const zoomCadre = useRef(/** @type {{ zoom: number, centre?: L.LatLng, auto?: boolean } | null} */ (null)); // `auto` : cadrage de départ, pas une vue retrouvée
  useEffect(() => { const mm = carte.current; if (!mm) return undefined; const f = () => { const z = zoomCadre.current; if (!z) return; if (!z.centre) { z.centre = mm.getCenter(); return; } const t = mm.getSize(); if (mm.getZoom() < z.zoom || mm.project(mm.getCenter(), z.zoom).distanceTo(mm.project(z.centre, z.zoom)) > Math.min(t.x, t.y) * 0.6) setLoin(true); }; mm.on("moveend", f); return () => { mm.off("moveend", f); }; }, []);
  const cadre = useRef(""), cleGardee = useRef({ cle: "", appareil: false }), nom = meteo ? "meteo" : "carte";
  useEffect(() => {
    // Recadrage à un changement de position ou de filtre, et à l'arrivée des spots ; jamais pendant qu'on regarde la carte.
    // Aucune vue (donc aucune tuile) avant que la journée soit calculée : un seul cadrage, sur les spots retenus.
    const lieu = pos ? cleDeVue(pos) : "", cle = `${pos?.lat},${pos?.lon},${filtre},${cadres.length > 0}`, garde = `${lieu},${filtre},${cadres.length > 0}`;
    if (!taille.w || !journee || cle === cadre.current) return;
    const g = cadre.current ? null : vueGardee(nom, garde); cadre.current = cle; cleGardee.current = { cle: garde, appareil: !!pos && pos.source !== "MANUAL" };
    if (g && carte.current) { zoomCadre.current = { zoom: bornes(carte.current).zoom }; carte.current.setView([g.lat, g.lon], g.zoom, { animate: false }); } else cadrer();
  }, [taille.w, pos, filtre, cadres.length, cadrer, bornes, journee, nom]);
  // L'en-tête ou la carte changent de hauteur (alerte de vent fort, bandeau « hors ligne », téléphone tourné) : tant que la personne n'a pas touché à la
  // vue, la carte se recadre ; sans cela, sur un petit écran, l'en-tête couvrait tous les spots (CT-37).
  const tops = useRef(""), place = `${TOP}:${taille.w}:${taille.h}`;
  useEffect(() => {
    if (tops.current === place) return; const premier = !tops.current; tops.current = place;
    if (!premier && carte.current && cadre.current && zoomCadre.current?.auto && !choisi && !deplie) cadrer();
  }, [place, cadrer, choisi, deplie]);
  // Spots arrivés après le cadrage de départ (journée préparée par tranches, temps de route reçus ensuite) : tant que la personne n'a pas touché à la
  // vue, elle se recadre sur tous, pour que « Tous » compte au départ chaque spot à 1 h de route ou moins (CT-120 ; CT-28).
  const ids = useMemo(() => cadres.map((v) => v.id).sort().join(","), [cadres]), idsVus = useRef("");
  useEffect(() => {
    // Journée en cours de calcul (CT-111 : retirée à chaque nouveau calcul) : rien n'est recadré ni retenu ; la vue reste celle d'avant (relecture).
    if (!journee || !ids || idsVus.current === ids) return; const avant = idsVus.current; idsVus.current = ids;
    if (avant && carte.current && cadre.current && zoomCadre.current?.auto && !choisi && !deplie) cadrer();
  }, [ids, cadrer, choisi, deplie, journee]);
  useEffect(() => { const mm = carte.current; if (!mm) return undefined; const f = () => { if (zoomCadre.current && !cadrant.current) zoomCadre.current.auto = false; }; mm.on("dragstart zoomstart keydown", f); return () => { mm.off("dragstart zoomstart keydown", f); }; }, []);
  // Cadrage gardé d'un onglet à l'autre, au rechargement et au retour du mode Offshore (01 § 3).
  useEffect(() => {
    const mm = carte.current; if (!mm) return undefined;
    const f = () => { if (cadre.current) { const c = mm.getCenter(); garderVue(nom, { cle: cleGardee.current.cle, lat: c.lat, lon: c.lng, zoom: mm.getZoom() }, cleGardee.current.appareil); } };
    mm.on("moveend", f); return () => { mm.off("moveend", f); };
  }, [nom]);

  // Vue déplacée ou dézoomée : la page demande la météo des spots de la vue qui n'en ont pas encore (coordonnées des spots seules).
  const surCadre = meteo?.surCadre ?? null;
  useEffect(() => {
    const mm = carte.current; if (!mm || (!surVue && !surCadre)) return;
    const f = () => { const b = mm.getBounds(), z = { sud: b.getSouth(), nord: b.getNorth(), ouest: b.getWest(), est: b.getEast() }; surVue?.(z); surCadre?.(z); };
    mm.on("moveend", f);
    if (surCadre && /** @type {any} */ (mm)._loaded) f();
    return () => { mm.off("moveend", f); };
  }, [surVue, surCadre]);

  // Le spot de l'adresse (#carte=<id>) : sa bulle s'ouvre s'il est sur la carte.
  const m = carte.current && /** @type {any} */ (carte.current)._loaded ? carte.current : null;
  // Disposition calculée en points du monde au zoom affiché : elle ne change pas quand on déplace la carte, seulement au zoom.
  const z = m ? m.getZoom() : 0;
  const monde = useCallback((/** @type {{ lat: number, lon: number }} */ v) => { const p = /** @type {L.Map} */ (carte.current).project([v.lat, v.lon], z); return { x: p.x, y: p.y }; }, [z]);
  const zone = zoneTexte();
  const places = useMemo(() => {
    const f = (/** @type {string} */ k) => (z ? grouper(filtrer(vues, k).sort((a, b) => note(b) - note(a)).map((v) => ({ ...v, ...monde(v) })), zone) : []);
    return { tous: f("tous"), favorables: f("favorables"), mine: f("mine") };
  }, [vues, z, monde, zone]);
  const origine = m && z ? (() => { const a = m.project(m.containerPointToLatLng([0, 0]), z); return { x: a.x, y: a.y }; })() : { x: 0, y: 0 };
  const ecran = (/** @type {{ lat: number, lon: number }} */ v) => { if (!m) return { x: -1e4, y: -1e4 }; const p = monde(v); return { x: p.x - origine.x, y: p.y - origine.y }; };
  const aEcran = (/** @type {any} */ G) => ({ ...G, x: G.x - origine.x, y: G.y - origine.y });
  // Une pastille (ou un groupe) est dessinée si son centre est dans la vue : en dézoomant, les spots plus loin entrent.
  // Sous l'en-tête, les boutons ou la légende, elle serait hors d'atteinte : elle n'est ni dessinée ni comptée, déplacer la carte la montre.
  const lg = /** @type {HTMLElement | null} */ (boite.current?.parentElement?.querySelector(".lg-btn") ?? null), lgHaut = lg ? taille.h - (lg.getBoundingClientRect().top - (boite.current?.getBoundingClientRect().top ?? 0)) : 0;
  const basLegende = lgHaut > 150 ? lgHaut : basFerme(taille.w, !!meteo);
  const couverts = taille.w ? zonesPrises({ w: taille.w, h: taille.h, hc: H(taille.h) }, haut.current, basLegende, !!meteo) : [];
  const dansVue = (/** @type {{ x: number, y: number }} */ p) => p.x >= 0 && p.y >= 0 && p.x <= taille.w && p.y <= taille.h && !couverts.some((z) => p.x > z[0] - 14 && p.x < z[2] + 14 && p.y > z[1] - 14 && p.y < z[3] + 14);
  const dessinees = (/** @type {"tous" | "favorables" | "mine"} */ k) => (taille.w && m ? places[k].map(aEcran).filter(dansVue) : []);
  const visibles = dessinees(/** @type {any} */ (filtre));
  // Compteurs = spots dessinés dans la vue, membres des groupes compris (MAP-04), pour chaque filtre.
  const compter = (/** @type {"tous" | "favorables" | "mine"} */ k) => dessinees(k).reduce((x, G) => x + G.items.length, 0);
  const n = { tous: compter("tous"), favorables: compter("favorables"), mine: compter("mine") };
  // Liste d'un groupe ouverte : prise parmi tous les groupes du filtre, pas seulement parmi ceux dessinés. Sans cela, quand la tête du groupe change
  // (météo arrivée) et que le groupe glisse au bord de l'en-tête, il n'était plus dessiné : la liste se refermait et ses spots devenaient
  // inaccessibles (CT-75 : Météo à 320 × 568, alerte de vent fort, groupe de 36 spots).
  const gDeplie = deplie ? (taille.w && m ? places[/** @type {"tous" | "favorables" | "mine"} */ (filtre)].map(aEcran) : []).find((G) => G.items.length > 1 && G.items.some((/** @type {any} */ i) => i.id === deplie)) ?? null : null;

  /** @type {Record<string, { x: number, y: number }>} */
  const ou = {};
  for (const G of visibles) if (G.items.length === 1) ou[G.items[0].id] = { x: G.x, y: G.y };
  if (gDeplie) for (const it of gDeplie.items) ou[it.id] = { x: gDeplie.x, y: gDeplie.y };
  const vChoisi = choisi ? montres.find((v) => v.id === choisi) ?? null : null;
  const pChoisi = vChoisi ? ou[vChoisi.id] ?? null : null;
  const [posee, setPosee] = useState(0); // carte recentrée sur le spot de l'adresse : la bulle se replace
  const ref = pos && m ? ecran(pos) : null;
  // Panneau Météo : le spot choisi reste visible à gauche du panneau (C-28).
  // Il ne passe pas non plus sous la légende (bas gauche de l'écran étroit), où il ne serait plus dessiné.
  const posees = useRef(""); // la carte glisse une fois par choix ou par zoom, jamais quand le spot rentre dans la vue sous le doigt (CT-46)
  useEffect(() => {
    if (!choisi) posees.current = "";
    if (!pChoisi || !m) return;
    const cle = `${choisi}:${z}:${posee}`; if (posees.current === cle) return; posees.current = cle;
    // Pastille amenée à la main contre la barre d'onglets, ou son nom posé dessous (P11-R1, P11-R2) : touchée, elle remonte au-dessus de la source du pied
    // et de la barre, en entier, nom compris ; la carte glisse juste ce qu'il faut. Mesure faite une fois par choix, jamais à chaque rendu.
    const cadreC = boite.current?.parentElement, anneau = cadreC?.querySelector(`.ring[data-spot="${CSS.escape(choisi ?? "")}"]`), boiteR = boite.current?.getBoundingClientRect();
    let coupe = 0;
    if (anneau && boiteR) { const r = anneau.getBoundingClientRect(), nm = anneau.querySelector(".nm")?.getBoundingClientRect(), pied = cadreC?.querySelector(".attrib")?.getBoundingClientRect().height ?? 24;
      // Jamais plus haut que sous l'en-tête : sur un écran bas (paysage, texte agrandi), la pastille ne passe pas d'un bord à l'autre (CT-92).
      coupe = Math.max(0, Math.min(Math.ceil(Math.max(r.bottom, nm?.bottom ?? 0) - boiteR.top - (H(taille.h) - pied - 6)), Math.floor(r.top - boiteR.top - TOP))); }
    // Bulle de la Carte : sans place d'un côté ni de l'autre, la carte glisse ; la bulle ne couvre jamais le spot choisi (C-25, CT-46).
    if (!meteo && pChoisi && m && !grandTexte()) {
      const aDroite = taille.w - 12 - 30 - BW, x = pChoisi.x;
      if (x <= aDroite || x - 30 - BW >= 12) { if (coupe) { if (zoomCadre.current) zoomCadre.current.auto = false; m.panBy([0, coupe], { animate: false }); } return; }
      if (zoomCadre.current) zoomCadre.current.auto = false;
      const dx = Math.ceil(x - aDroite) + 1, dy = Math.max(coupe, aDroite < 200 ? Math.max(0, pChoisi.y - (taille.h - basLegende - 40)) : 0); m.panBy([dx, dy], { animate: false }); return;
    }
    if (!meteo && coupe && m) { if (zoomCadre.current) zoomCadre.current.auto = false; m.panBy([0, coupe], { animate: false }); return; }
    if (!meteo || !pChoisi || !m) return;
    const dx = Math.max(0, pChoisi.x - (taille.w - PW - 44)), dy = Math.max(coupe, pChoisi.x - dx < 200 ? Math.max(0, pChoisi.y - (taille.h - basLegende - 40)) : 0);
    if (dx || dy) { if (zoomCadre.current) zoomCadre.current.auto = false; m.panBy([dx, dy], { animate: false }); }
  }, [choisi, !!pChoisi, z, posee]); // eslint-disable-line react-hooks/exhaustive-deps
  // Adresse « #carte=<spot> » (« Sur la carte ») : la carte se cadre sur le spot, et son groupe se déplie s'il n'est pas seul ; un
  // identifiant inconnu corrige l'adresse (01 § 3, CT-27).
  const visee = useRef(/** @type {string | null} */ (null));
  useEffect(() => {
    if (!vise || !journee || !taille.w || visee.current === vise || !cadre.current) return;
    visee.current = vise; const v = [...proches, ...journee.exclus].find((x) => x.id === vise);
    if (!v) { setChoisi(null); return; }
    // Assez près pour que le spot soit seul ; jamais séparé, même au zoom maximal : son groupe reste ouvert sur lui.
    const mm = carte.current; let q = 13; if (mm) { const tousL = [...montres]; if (!tousL.some((x) => x.id === vise)) tousL.push(v); while (q < mm.getMaxZoom() && !grouper(tousL.map((x) => ({ ...x, ...mm.project([x.lat, x.lon], q) }))).some((G) => G.items.length === 1 && G.items[0].id === vise)) q++; mm.setView([v.lat, v.lon], q, { animate: false }); }
    setFiltre("tous"); setChoisi(vise); setDeplie(vise); setPosee((k) => k + 1);
  }, [vise, journee, taille.w, proches, setChoisi]);
  // Toucher un groupe (Félix, 17 déc. 2026, 10 h 02) : la carte zoome jusqu'à séparer ses spots ; encore groupés au zoom maximal, leur liste s'ouvre.
  const enchaine = useRef(/** @type {{ zoom: number, centre: L.LatLng, n: number } | null} */ (null)); // zooms de suite par un groupe, sans autre geste
  const ouvrirGroupe = (/** @type {{ items: any[] }} */ G) => {
    const mm = carte.current; if (!mm) return; setChoisi(null);
    // Partie de la carte où une pastille est dessinée en entier : ni sous l'en-tête, ni sous la légende, ni sous les boutons.
    const max = mm.getMaxZoom(), t = mm.getSize(), zones = zonesPrises({ w: t.x, h: t.y, hc: H(t.y) }, haut.current, basLegende, !!meteo, 8), z0 = mm.getZoom();
    // À ce zoom, un spot du groupe peut rejoindre un voisin mieux noté : c'est la pastille où il sera dessiné qui doit tenir, sinon il disparaîtrait avec elle.
    const dans = new Set(G.items.map((v) => v.id)), tetes = (/** @type {number} */ q) => grouper(montres.map((v) => ({ ...v, ...xy(mm.project([v.lat, v.lon], q)) }))).filter((g) => g.items.some((v) => dans.has(v.id)));
    const place = (/** @type {number} */ q) => caler(tetes(q), { w: t.x, h: t.y }, zones);
    let tient = z0; while (tient < max && place(tient + 1)) tient++;
    const cible = zoomDuGroupe(G.items, z0, tient, max, (v, q) => mm.project([v.lat, v.lon], q));
    // Une seule règle sur tous les écrans (délégué par Félix, 17 déc. 2026, 18 h 58) : le groupe zoome si toutes ses pastilles tiennent ensuite dans la
    // partie libre ; sinon, ou encore groupé au zoom maximal, sa liste s'ouvre : aucun spot ne sort de l'écran.
    // Trois touchers au plus (T-AFF-09) : au troisième de suite, un zoom qui ne séparerait pas tout le groupe laisse la place à la liste.
    const c0 = mm.getCenter(), e0 = enchaine.current, deSuite = e0 && e0.zoom === z0 && e0.centre.equals(c0, 1e-4) ? e0.n : 0;
    const d = cible === null ? null : place(cible), entier = cible !== null && tetes(cible).every((g) => g.items.length === 1);
    if (cible === null || !d || (deSuite >= 2 && !entier)) { setDeplie(G.items[0].id); setVoix(`${G.items.length} spots ici, en liste`); return; }
    setDeplie(null); setVoix(`Carte rapprochée sur ${G.items.length} spots : ${G.items.map((v) => v.nom).join(", ")}`);
    // Au clavier, le groupe disparaît : le focus passe à son spot le mieux noté.
    const tete = G.items[0].id, clavier = boite.current?.parentElement?.querySelector(".cluster:focus-visible") != null;
    if (clavier) mm.once("moveend", () => setTimeout(() => { const e = [...(boite.current?.parentElement?.querySelectorAll(".mk6 .ring") ?? [])].find((x) => /** @type {HTMLElement} */ (x).dataset.spot === tete || (/** @type {HTMLElement} */ (x).dataset.groupe ?? "").split("+").includes(tete)); /** @type {HTMLElement | undefined} */ (e)?.focus(); }, 60));
    const centre = L.point(t.x / 2 - d.x, t.y / 2 - d.y);
    const vers = mm.unproject(centre, cible); enchaine.current = { zoom: cible, centre: vers, n: deSuite + 1 };
    mm.setView(vers, cible, { animate: !matchMedia("(prefers-reduced-motion: reduce)").matches });
  };
  const enMal = (/** @type {VueSpot} */ v) => dangerAvere(v) || meteo?.danger?.ids.has(v.id) === true; // sur la Météo, aussi un danger à l'heure affichée
  const choisir = (/** @type {string} */ id) => setChoisi(choisi === id ? null : id);
  // Au clavier : choisir un spot mène à sa bulle ou à son panneau ; la fermer ramène à sa pastille, ou à son groupe (WCAG 2.4.3).
  const avantChoix = useRef(/** @type {string | null} */ (null));
  useEffect(() => {
    const cadreC = boite.current?.parentElement, avant = avantChoix.current, actif = /** @type {HTMLElement | null} */ (document.activeElement); avantChoix.current = vChoisi?.id ?? null; if (!cadreC || avant === avantChoix.current) return;
    if (vChoisi) { if (actif?.closest(".mk6, .liste-v3") && actif.matches(":focus-visible") || (actif === document.body && clavier.current)) /** @type {HTMLElement | null} */ (cadreC.querySelector(".pop6:not(.liste-v3), .panel6"))?.focus({ preventScroll: true }); }
    else if (avant && (!actif || actif === document.body) && clavier.current) /** @type {HTMLElement | undefined} */ ([...cadreC.querySelectorAll(".mk6 .ring")].find((e) => { const d = /** @type {HTMLElement} */ (e).dataset; return d.spot === avant || (d.groupe ?? "").split("+").includes(avant); }))?.focus({ preventScroll: true });
  }, [vChoisi?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  // Bulle ou liste d'un groupe ouverte : les boutons et la légende qu'elle couvrirait sont masqués le temps qu'elle reste ouverte, comme sous le panneau de la Météo ; jamais à moitié
  // couverts (CT-66). Ils reviennent à sa fermeture. Sous la bulle de la Carte, les pastilles et les noms voisins aussi (CT-85).
  // Bulle ou panneau Météo : un danger avéré (« ! ») qu'ils couvrent est écrit dedans, avec son nom ; la sécurité n'est jamais cachée (CT-78, CT-85).
  const [sousPanneau, setSousPanneau] = useState(/** @type {string[]} */ ([]));
  useLayoutEffect(() => {
    const cadreC = boite.current?.parentElement; if (!cadreC) return;
    // Rien d'ouvert (ni bulle, ni panneau, ni liste d'un groupe) : rien n'est couvert ; aucune mesure, donc aucune mise en page forcée (T-PERF-04).
    if (!vChoisi && !gDeplie) { for (const e of cadreC.querySelectorAll("[data-sous-bulle]")) e.removeAttribute("data-sous-bulle"); if (sousPanneau.length) setSousPanneau([]); return; }
    // Place de la bulle ou du panneau sans leur animation d'entrée (glissement, CT-78) : celle où ils se posent.
    const c = cadreC.getBoundingClientRect(), pose = (/** @type {HTMLElement | null} */ x) => (x ? /** @type {DOMRect} */ (/** @type {unknown} */ ({ left: c.left + x.offsetLeft, top: c.top + x.offsetTop, right: c.left + x.offsetLeft + x.offsetWidth, bottom: c.top + x.offsetTop + x.offsetHeight, width: x.offsetWidth })) : undefined);
    const b = pose(cadreC.querySelector(".pop6")); // bulle ou liste d'un groupe (CT-71)
    const touche = (/** @type {DOMRect} */ r, /** @type {DOMRect | undefined} */ q) => !!q && r.width > 0 && q.left < r.right && q.right > r.left && q.top < r.bottom && q.bottom > r.top;
    for (const e of /** @type {HTMLElement[]} */ ([...cadreC.querySelectorAll(".ctl6 > *, .legend6")])) {
      const sous = touche(e.getBoundingClientRect(), b);
      if (sous !== e.hasAttribute("data-sous-bulle")) e.toggleAttribute("data-sous-bulle", sous);
    }
    const bulle = !meteo && vChoisi ? pose(cadreC.querySelector(".pop6:not(.liste-v3)")) : undefined, panneau = meteo && vChoisi ? pose(cadreC.querySelector(".panel6")) : undefined;
    // Liste d'un groupe ouverte (Carte et Météo) : comme la bulle, elle masque ce qu'elle couvre et nomme les dangers d'autres spots qu'elle couvre (contrôle n° 5, CT-91).
    const liste = gDeplie && !vChoisi ? pose(cadreC.querySelector(".liste-v3")) : undefined, duGroupe = new Set((gDeplie?.items ?? []).map((/** @type {any} */ v) => v.id)), dessus = bulle ?? liste;
    const parCle = new Map(visibles.map((G) => [G.items.length === 1 ? G.items[0].id : G.cle, G])), noms = /** @type {string[]} */ ([]);
    for (const e of /** @type {HTMLElement[]} */ ([...cadreC.querySelectorAll(".mk6 .ring")])) {
      // Mesures faites masqué ou non : `visibility` ne change pas la place d'un élément.
      const moi = !!vChoisi && e.dataset.spot === vChoisi.id, r = e.getBoundingClientRect(), nm = /** @type {HTMLElement | null} */ (e.querySelector(".nm"));
      const sousRond = !moi && touche(r, dessus ?? panneau), cache = !moi && touche(r, dessus), sousNom = !moi && !!nm && touche(nm.getBoundingClientRect(), dessus);
      if (cache !== e.hasAttribute("data-sous-bulle")) e.toggleAttribute("data-sous-bulle", cache);
      if (nm && sousNom !== nm.hasAttribute("data-sous-bulle")) nm.toggleAttribute("data-sous-bulle", sousNom);
      if (sousRond) { const G = parCle.get(e.dataset.spot ?? e.dataset.groupe ?? ""); if (G) noms.push(...G.items.filter((v) => enMal(v) && v.id !== vChoisi?.id && !duGroupe.has(v.id)).map((v) => v.nom)); }
    }
    if (noms.join("|") !== sousPanneau.join("|")) setSousPanneau(noms);
  });
  const clavier = useRef(false); // dernier geste : clavier ou doigt
  useEffect(() => { const k = () => { clavier.current = true; }, d = () => { clavier.current = false; }; addEventListener("keydown", k, true); addEventListener("pointerdown", d, true); return () => { removeEventListener("keydown", k, true); removeEventListener("pointerdown", d, true); }; }, []);
  useEffect(() => { const f = (/** @type {KeyboardEvent} */ e) => { if (e.key === "Escape") { setChoisi(null); setDeplie(null); } }; addEventListener("keydown", f); return () => removeEventListener("keydown", f); }, [setChoisi]);
  // Noms des spots (prototype validé, geomap.jsx ; disposition.js) : le spot choisi d'abord, puis les meilleures notes (MAP-03).
  const rang = (/** @type {any} */ G) => (G.items[0].id === choisi ? 1000 : note(G.items[0]));
  // En-tête : sa largeur réelle (480 px au plus sur un ordinateur) ; à droite de lui, les noms ont leur place (contrôle n° 5, CT-101 : Baie du Kernic sans nom sur la Météo).
  const prises = [[0, 0, haut.current && taille.w >= 1024 ? haut.current.offsetLeft + haut.current.offsetWidth : taille.w, TOP - 8], [taille.w - 70, H(taille.h) - 290, taille.w, H(taille.h)], [0, taille.h - basLegende, 168, taille.h]]; // en-tête, boutons, légende ; ta position à part (repere)
  const cotes = taille.w ? placerNoms([...visibles].sort((a, b) => rang(b) - rang(a)), { largeur: taille.w, prises, largeurNom, k: grandNom(), repere: ref ? [ref.x - 10, ref.y - 10, ref.x + 10, ref.y + 10] : null }) : {};
  const chips = /** @type {const} */ ([["tous", "Tous", n.tous], ["favorables", "Favorables", n.favorables], ["mine", "Mes spots", n.mine]]);

  return (
    <div className="screen6 carte-v3">
      <div className="mapwrap6">
        <h1 className="vh">{meteo ? "Météo : le vent et les conditions de chaque spot" : "Carte des spots autour de ta position"}</h1>
        <div className="map6 leaflet-v3" ref={boite} data-zoom={m ? m.getZoom() : ""} data-tuiles={m ? tuilesVue(m) : ""} role="application" aria-label="Carte : flèches pour déplacer, + et − pour zoomer" />
        {meteo && m && taille.w > 0 && meteo.couche({ m, w: taille.w, h: taille.h, vue: String(z), ox: origine.x, oy: origine.y })}
        {ref && <span className="ref6" style={{ left: ref.x, top: ref.y }} aria-hidden="true" />}
        <div className="mk6">
          {visibles.map((G) => { const mal = G.items.filter(enMal).length, unMal = mal > 0; /* un danger avéré dans le groupe se voit toujours, quelle que soit la tête (légende : sans « ! », aucun danger connu ; CT-11, CT-53, CT-54) */ return G.items.length === 1 ? null : (
            <div key={G.cle} className="mk6-at" style={{ left: G.x, top: G.y }}>
              <button className={`ring cluster${unMal ? " danger" : ""}`} data-groupe={G.cle} style={/** @type {any} */ ({ "--tier": G.items[0].fav.palier && G.items[0].fav.pastille.anneau === "palier" ? `var(--tier-${G.items[0].fav.palier.id})` : "var(--v6-ring-muted)" })}
                aria-label={`Groupe de ${G.items.length} spots, meilleur ${G.items[0].fav.aria.nom}${mal ? `, danger avéré sur ${mal === G.items.length ? "tous" : mal}` : ""} : ${G.items.map((i) => i.nom).join(", ")} ; zoomer pour les séparer`}
                onClick={() => ouvrirGroupe(G)}>
                <svg className="arc" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21" className="track" /><circle cx="24" cy="24" r="21" className="val" pathLength="100" strokeDasharray={`${G.items[0].fav.nombre ?? 0} 100`} /></svg>
                <span className={`v num${/^[\d–≥ ]+$/.test(G.items[0].fav.pastille.texte) ? "" : " mot"}`}>{G.items[0].fav.pastille.texte}</span><span className="more6 num" aria-hidden="true">+{G.items.length - 1}</span>
                {unMal && <span className="badge-warn bang" aria-hidden="true">!</span>}
                <Nom nom={G.items[0].nom} place={cotes[G.items[0].id]} />
              </button>
            </div>
          ); })}
          {visibles.filter((G) => G.items.length === 1).map((G) => (
            <div key={G.cle} className="mk6-at" style={{ left: G.x, top: G.y }}><Pastille v={G.items[0]} choisi={choisi === G.items[0].id} surChoix={choisir} cote={cotes[G.items[0].id] ?? null} heureKo={meteo?.danger?.ids.has(G.items[0].id) ? meteo.danger.heure : null} /></div>
          ))}
        </div>
        {gDeplie && !vChoisi && (
          <div className="pop6 liste-v3" role="dialog" aria-label={`Groupe de ${gDeplie.items.length} spots`} style={/** @type {any} */ ({ left: 12, right: 12, top: TOP, maxHeight: Math.max(120, taille.h - TOP - 16 - (/* au-dessus de l'attribution du fond (CT-71) */ boite.current?.parentElement?.querySelector(".attrib")?.getBoundingClientRect().height ?? 24)) })}>
            <div className="row between"><b className="pop6-t">{gDeplie.items.length} spots ici</b><button className="btn small" onClick={() => setDeplie(null)}>Fermer</button></div>
            {sousPanneau.length > 0 && <p className="pop6-src pop6-caches">! Danger avéré aussi sous cette liste : {sousPanneau.length > 3 ? `${sousPanneau.slice(0, 3).join(", ")} et ${sousPanneau.length - 3} autre${sousPanneau.length > 4 ? "s" : ""}` : sousPanneau.join(", ")}.</p>}
            <ul className="list">{gDeplie.items.map((it) => (
              <li key={it.id} className="lrow"><span className="mk6-at statique"><Pastille v={it} choisi={false} surChoix={(id) => setChoisi(id)} heureKo={meteo?.danger?.ids.has(it.id) ? meteo.danger.heure : null} /></span>
                <span className="grow"><b>{it.nom}</b><br /><span className="meta">{dangerAvere(it) || meteo?.danger?.ids.has(it.id) ? it.trajet : <>{it.fav.texte}{it.fav.pastille.alerte && it.fav.raison ? <span className="liste-raison"> ({it.fav.raison})</span> : null} · {it.trajet}</>}</span>
                  {/* Un spot en danger dit son état et sa raison dans la liste du groupe, comme dans sa bulle (CT-71). */}
                  {ligneDangerGroupe(it, meteo?.danger) && <><br /><span className="liste-danger">{ligneDangerGroupe(it, meteo?.danger)}</span></>}</span></li>))}</ul>
          </div>
        )}
        {meteo && vChoisi && meteo.panneau(vChoisi, () => setChoisi(null), TOP, sousPanneau)}
        {!meteo && vChoisi && pChoisi && <Bulle key={vChoisi.id} caches={sousPanneau} v={vChoisi} p={pChoisi} w={taille.w} h={taille.h} TOP={TOP} depart={pos} cibleDe={cibleDe} aller={aller} journal={journal} fermer={() => setChoisi(null)} />}
        <div className="ctl6">
          <button className="ctlb" aria-label="Position : me géolocaliser ou saisir" onClick={ouvrirPosition}><Icon name="locate" size={24} /></button>
          {!meteo && <button className="ctlb" aria-label="Couches de terrain" onClick={() => setMessage("Couches de terrain (fonds, profondeurs, estran, courants) : aucune donnée réelle disponible pour l'instant ; rien n'est dessiné sans source.")}><Icon name="layers" size={24} /></button>}
          <div className="ctlg">
            <button aria-label="Zoomer" onClick={() => carte.current?.zoomIn()}><Icon name="plus" size={24} /></button>
            <button aria-label="Dézoomer" onClick={() => carte.current?.zoomOut()}><Icon name="minus" size={24} /></button>
            <button aria-label="Vue d'ensemble" onClick={cadrer}><Icon name="fit" size={22} /></button>
          </div>
        </div>
        <Legende vent={!!meteo} cachee={!!vChoisi || !!gDeplie} surOuvrir={() => { setChoisi(null); setDeplie(null); }} hautMax={Math.max(120, Math.min(taille.h, innerHeight - 92) - TOP - basFerme(taille.w, !!meteo) - 8)} />
        {/* Carte : la source et l'âge de la météo des notes, au pied comme sur la Météo (CLAUDE.md : chaque chiffre a sa source et son heure ; CT-79). */}
        <span className="attrib">{meteo?.attribution ? `${meteo.attribution} · ` : sourceNotes ? `Notes : météo ${sourceNotes} · ` : ""}{enLigne ? ATTRIBUTION : "Carte indisponible hors ligne"}</span>
        <div className="top6" ref={haut}>
          {Champ}
          {meteo ? meteo.entete : <div className="chips6" role="group" aria-label="Filtres">
            {chips.map(([k, l, c]) => (
              <button key={k} className="chip6" aria-pressed={filtre === k} aria-description={REGLE[k]} onClick={() => { setFiltre(k); setChoisi(null); setDeplie(null); }}>
                {k === "favorables" && <i className="dot6" aria-hidden="true" />}
                {l}<b className="num">{c}</b></button>
            ))}
          </div>}
          {/* Météo : le bandeau et l'attribution le disent déjà ; un message de plus ne laissait aucune place aux spots à 320 px (CT-37). */}
          {!enLigne && !meteo && <p className="rule6 hors-ligne" role="status"><Icon name="offline" size={16} /> Carte indisponible hors ligne : les spots restent dans la liste de Home.</p>}
          {enLigne && fondKo && <p className="rule6 hors-ligne" role="status"><Icon name="offline" size={16} /> Fond de carte indisponible pour l'instant : les spots et leurs notes restent justes. Déplace la carte pour réessayer.</p>}
          {/* Nouveau calcul où seule l'heure avance (Félix, 29 déc. 2026, 15 h 10) : la mention en tête, sous les filtres, jamais dans la source du pied, qu'elle
              faisait passer sur deux lignes jusque sur la légende et la barre (fin de phase 11) ; Carte et Météo. */}
          {journee?.miseAJour && <p className="maj-pill-v3" role="status">Mise à jour…</p>}
          {jourDit && <p className="rule6 jour6" role="status">{jourDit}</p>}
          {filtre !== "tous" && <p className="rule6" role="status">{REGLE[filtre]}</p>}
          {filtre === "mine" && <p className="rule6 empty">{vues.some((v) => estPerso(v.id)) ? "" : "Aucun spot ajouté sur cet appareil pour l'instant. "}<a href="#ajouter">Ajouter un spot</a></p>}
          {!pos && <p className="rule6" role="status">Choisis une position : la carte se centre dessus et montre les spots à 1 h de route ou moins.</p>}
          {message && <p className="rule6" role="status">{message}</p>}
          <p className="vh" role="status">{voix}</p>
        </div>
      </div>
      {journee && !meteo && <p className="meta carte-pied">{proches.length} spots à 1 h de route ou moins · {journee.exclus.length} plus loin (ou sans temps de route connu) : dézoome pour les voir.</p>}
      {typeof dessous === "function" ? dessous(vChoisi ?? (proches.find((v) => v.groupe !== "nonRecommande") ?? proches[0] ?? null)) : dessous}
    </div>
  );
}
