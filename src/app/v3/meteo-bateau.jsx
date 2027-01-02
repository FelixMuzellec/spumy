// V3, phase 12 — Météo BATEAU, couches Vent et Mer (P12-D05, P12-D02 ; UX-V3 § 8 points 2 à 7 ; maquette 15-meteo-bateau ; T-MET-01,
// MET-02). Du général au spécifique (V3-029) : la carte au premier écran, bascule « Vent | Mer » (BATEAU seulement) et curseur horaire
// sur 48 h ; tes marques en losanges, avec leur nom, pour situer la mer ; puis, sous la carte, les valeurs au point le plus proche de ta première
// marque et les courbes de la journée, chacune avec sa source et son heure. Mêmes points pour le vent et la mer (src/bateau/v3/mer.js),
// lus comme la sécurité les lit. Aucune valeur inventée : un point sans donnée n'a ni flèche ni étiquette ; panne, hors ligne et
// prévision ancienne sont dits. Les seuils de sortie restent ceux du moteur BATEAU, à valider (BAT-04) : cet écran ne juge rien.
// Fond Plan IGN de la Géoplateforme (PF-24), seules les tuiles de la vue ; aucun géocodage ni temps de route IGN (P12-D06).
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import * as A from "../presentation/index.js";
import { Icon } from "./icones.jsx";
import { attributionDe, poserFond } from "./fond.js";
import { SOURCES } from "../../bateau/v3/donnees.js";
import { courbes, etatPrevision, etiquette, grilleMer, heuresMer, kmEntre, valeursA } from "../../bateau/v3/mer.js";
import { reprendreV2 } from "../../bateau/v3/migration.js";
import { sanitizeBoatSpot, sanitizeTrip } from "../../bateau/offshore.js";
import { lireMeteo, recueA } from "./mer-lecture.js";
import { placerNoms } from "./noms-marques.js";

/** Écart d'écran minimal entre deux étiquettes (points CSS), pour qu'elles ne se chevauchent jamais. */
const ECART = Object.freeze({ x: 104, y: 56 });
const COUCHES = /** @type {const} */ ([["vent", "Vent"], ["mer", "Mer"]]);
const HEURE = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit" });
const JOUR = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", weekday: "short", day: "numeric" });
const fr = (/** @type {number} */ x, /** @type {number} */ d) => x.toFixed(d).replace(".", ",");
/** @param {string} k */
const lire = (k) => { try { return localStorage.getItem(k); } catch { return null; } };

/** Flèche d'un point, dans le sens où vont le vent ou la vague ; sans direction connue, aucune flèche. @param {{ sens: number | null }} p */
const Fleche = ({ sens }) => (sens == null ? null : (
  <svg className="fl-mer" viewBox="0 0 40 16" width="40" height="16" aria-hidden="true" style={{ rotate: `${sens - 90}deg` }}>
    <path d="M2 8h30M26 3l7 5-7 5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>));

/** Courbe d'une journée (deux séries, en trait plein et en pointillé), trous là où la donnée manque. */
function Courbe({ titre, unite, a, b, heures, ici, etiquettes }) {
  const W = 340, H = 120, connus = [...a, ...b].filter((x) => x != null);
  if (connus.length < 2) return <p className="meta">{titre} : aucune prévision pour ces heures.</p>;
  const pas = unite === "m" ? 1 : unite === "s" ? 5 : 10, max = Math.max(pas, Math.ceil(Math.max(.../** @type {number[]} */ (connus)) / pas) * pas);
  const x = (/** @type {number} */ i) => 30 + (i / Math.max(1, heures.length - 1)) * (W - 38), y = (/** @type {number} */ k) => 90 - (k / max) * 78;
  const trace = (/** @type {(number | null)[]} */ l) => { let d = ""; l.forEach((k, i) => { if (k != null) d += `${d && l[i - 1] != null ? "L" : "M"}${x(i).toFixed(1)},${y(k).toFixed(1)} `; }); return d; };
  const bornes = (/** @type {(number | null)[]} */ l) => { const c = /** @type {number[]} */ (l.filter((k) => k != null)); return c.length ? `de ${fr(Math.min(...c), unite === "m" ? 1 : 0)} à ${fr(Math.max(...c), unite === "m" ? 1 : 0)}` : "inconnu"; };
  return (
    <figure className="fig6"><figcaption>{titre}</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${etiquettes[0]} ${bornes(a)} ${unite}${b.length ? ` ; ${etiquettes[1]} ${bornes(b)} ${unite}` : ""}.`}>
        {[0, max / 2, max].map((k) => <g key={k}><line x1="30" x2={W - 8} y1={y(k)} y2={y(k)} stroke="var(--v6-line-2)" /><text x="26" y={y(k) + 4} fontSize="12" textAnchor="end" fill="var(--v6-ink-2)">{fr(k, k % 1 ? 1 : 0)}</text></g>)}
        {b.length > 0 && <path d={trace(b)} fill="none" stroke="var(--v6-ink-3)" strokeWidth="2" strokeDasharray="4 3" />}<path d={trace(a)} fill="none" stroke="var(--v6-ink)" strokeWidth="2.5" />
        {ici >= 0 && <line x1={x(ici)} x2={x(ici)} y1="8" y2="90" stroke="var(--v6-orange)" strokeWidth="2" />}
        {[0, Math.round((heures.length - 1) / 2), heures.length - 1].map((k) => <text key={k} x={x(k)} y="108" fontSize="12" textAnchor={k === heures.length - 1 ? "end" : k === 0 ? "start" : "middle"} fill="var(--v6-ink-2)">{`${JOUR.format(heures[k])} ${HEURE.format(heures[k])}`}</text>)}
      </svg>
      <p className="src6">Trait plein : {etiquettes[0]}{b.length ? ` ; pointillé : ${etiquettes[1]}` : ""} ; trait orange : heure choisie.</p>
    </figure>
  );
}

/** Météo BATEAU (#bateau-meteo). @param {{ maintenantMs?: number }} p */
export function MeteoBateau({ maintenantMs }) {
  const v2 = useMemo(() => reprendreV2(lire, { sanitizeBoatSpot, sanitizeTrip }), []);
  const g = useMemo(() => grilleMer(v2.zones), [v2.zones]);
  // Horloge de l'écran : relue à chaque prévision reçue et toutes les cinq minutes (une prévision devient « ancienne » écran ouvert).
  const [maintenant, setMaintenant] = useState(() => maintenantMs ?? Date.now());
  useEffect(() => { if (maintenantMs != null) return undefined; const f = () => setMaintenant(Date.now()), t = setInterval(f, 5 * 6e4); document.addEventListener("visibilitychange", f); return () => { clearInterval(t); document.removeEventListener("visibilitychange", f); }; }, [maintenantMs]);
  const heures = useMemo(() => heuresMer(maintenant), [maintenant]);
  const [couche, setCouche] = useState(/** @type {"vent" | "mer"} */ ("mer")), [i, setI] = useState(0);
  const [enLigne, setEnLigne] = useState(() => navigator.onLine), [meteo, setMeteo] = useState(/** @type {any} */ (null)), [essai, setEssai] = useState(0);
  const [fondKo, setFondKo] = useState(false), [fond, setFond] = useState(/** @type {"ign" | "osm"} */ ("ign")), [, setTic] = useState(0);
  const boite = useRef(/** @type {HTMLDivElement | null} */ (null)), carte = useRef(/** @type {L.Map | null} */ (null));

  useEffect(() => { const on = () => setEnLigne(true), off = () => setEnLigne(false); addEventListener("online", on); addEventListener("offline", off); return () => { removeEventListener("online", on); removeEventListener("offline", off); }; }, []);
  useEffect(() => { if (!g || !enLigne) return; let vivant = true; setMeteo(null); lireMeteo(g.points).then((r) => { if (vivant) { setMeteo(r); if (maintenantMs == null) setMaintenant(Date.now()); } }); return () => { vivant = false; }; }, [g, enLigne, essai]);

  // Carte Leaflet créée une fois, cadrée sur la grille ; fond Plan IGN seulement en ligne (aucune tuile demandée hors ligne).
  useLayoutEffect(() => {
    if (!boite.current || !g) return undefined;
    const m = L.map(boite.current, { zoomControl: false, attributionControl: false, keyboard: true, minZoom: 6, maxZoom: 13, zoomSnap: 1 });
    carte.current = m;
    m.fitBounds([[g.cadre.sud, g.cadre.ouest], [g.cadre.nord, g.cadre.est]], { paddingTopLeft: [24, 150], paddingBottomRight: [24, 72] });
    const f = () => setTic((t) => t + 1);
    m.on("move zoom resize viewreset", f);
    const ro = new ResizeObserver(() => m.invalidateSize(false)); ro.observe(boite.current);
    f();
    return () => { ro.disconnect(); m.remove(); carte.current = null; };
  }, [g]);
  useEffect(() => {
    const m = carte.current; if (!m || !enLigne) return undefined;
    const enlever = poserFond(L, m, { maxZoom: 13, surEtat: (e) => { setFondKo(e.ko); setFond(e.source); } });
    return () => { enlever(); setFondKo(false); setFond("ign"); };
  }, [enLigne, g]);

  const heureMs = heures[i], prev = etatPrevision(meteo?.recueMs ?? null, maintenant);
  const recue = meteo && !meteo.erreur && meteo.recueMs != null;
  const valeurs = useMemo(() => (g && recue ? g.points.map((p, k) => ({ p, v: valeursA({ prevision: meteo.prevision[k] ?? null, marine: meteo.marine[k] ?? null, heureMs, recueMs: meteo.recueMs, maintenantMs: maintenant }) })) : []), [g, recue, meteo, heureMs, maintenant]);
  // Point de référence : celui de la grille le plus proche de ta première marque (aucun lieu nommé, aucun découpage).
  const ref = useMemo(() => { if (!g || !v2.zones.length) return -1; const z = v2.zones[0]; let b = -1, d = Infinity; g.points.forEach((p, k) => { const e = (p.lat - z.lat) ** 2 + ((p.lon - z.lon) * Math.cos((z.lat * Math.PI) / 180)) ** 2; if (e < d) { d = e; b = k; } }); return b; }, [g, v2.zones]);
  const jour = useMemo(() => (recue && ref >= 0 ? courbes({ prevision: meteo.prevision[ref] ?? null, marine: meteo.marine[ref] ?? null, heures, recueMs: meteo.recueMs, maintenantMs: maintenant }) : []), [recue, ref, meteo, heures, maintenant]);
  const m = carte.current, ici = (/** @type {{ lat: number, lon: number }} */ p) => (m ? m.latLngToContainerPoint([p.lat, p.lon]) : null);
  // Points montrés : ceux qui gardent leur étiquette lisible à ce zoom (écart d'écran suffisant) ; les autres restent dans la liste en texte.
  // Aucune valeur n'est fusionnée ni moyennée : chaque étiquette est celle de son point.
  const montres = /** @type {{ p: any, e: { texte: string, sens: number | null }, q: L.Point }[]} */ ([]);
  if (m) for (const { p, v } of valeurs) { const e = etiquette(v, couche), q = ici(p); if (e && q && montres.every((x) => Math.abs(x.q.x - q.x) >= ECART.x || Math.abs(x.q.y - q.y) >= ECART.y)) montres.push({ p, e, q }); }
  const source = couche === "mer" ? SOURCES.vagues : SOURCES.vent;
  const vr = ref >= 0 ? valeurs[ref]?.v ?? null : null;
  const kn = (/** @type {number | null} */ ms) => (ms == null ? null : Math.round(ms * 1.943844));
  // Nom de chaque marque posé du côté libre : dans la carte, sans croiser une valeur de la mer (revue croisée, session 8). Après chaque rendu du calque.
  const calque = useRef(/** @type {HTMLDivElement | null} */ (null));
  useLayoutEffect(() => { placerNoms(calque.current, { marque: ".marque-mer", obstacles: ".pt-mer" }); });

  if (!g) return (
    <div className="screen meteo-bateau-v3" data-etat="sans-marque">
      <h1 className="sect-h">Météo en mer</h1>
      <section className="card" role="status"><b>Aucune marque bateau</b><p className="meta">La mer se lit autour de tes marques : ajoute-les dans le <a className="lien-v2-b6" href="../index.html">mode Offshore actuel</a>, elles apparaîtront ici. Aucune position n'est inventée.</p></section>
    </div>);

  return (
    <div className="screen6 carte-v3 meteo-bateau-v3" data-couche={couche} data-etat={!enLigne ? (recue ? "hors-ligne-cache" : "hors-ligne") : !meteo ? "lecture" : meteo.erreur ? "panne" : prev.etat}>
      <div className="mapwrap6">
        <h1 className="vh">Météo en mer : vent et vagues autour de tes marques</h1>
        <div className="map6 leaflet-v3" ref={boite} role="application" aria-label="Carte : flèches pour déplacer, + et − pour zoomer" />
        <div className="mk6 mer6" aria-hidden="true" ref={calque}>
          {m && v2.zones.map((z) => { const q = ici(z); return q && <span key={z.id} className="marque-mer" data-zone={z.id} style={{ left: q.x, top: q.y }}><span className="carre" /><span className="nm">{z.nom}</span></span>; })}
          {m && montres.map(({ p, e, q }) => <span key={p.id} className="pt-mer" data-point={p.id} style={{ left: q.x, top: q.y }}><Fleche sens={e.sens} /><b className="num">{e.texte}</b></span>)}
        </div>
        <div className="ctl6">
          <div className="ctlg">
            <button aria-label="Zoomer" onClick={() => carte.current?.zoomIn()}><Icon name="plus" size={24} /></button>
            <button aria-label="Dézoomer" onClick={() => carte.current?.zoomOut()}><Icon name="minus" size={24} /></button>
            <button aria-label="Vue d'ensemble" onClick={() => carte.current?.fitBounds([[g.cadre.sud, g.cadre.ouest], [g.cadre.nord, g.cadre.est]], { paddingTopLeft: [24, 150], paddingBottomRight: [24, 72] })}><Icon name="fit" size={22} /></button>
          </div>
        </div>
        <span className="attrib">{recue ? `${source}, reçue ${recueA(meteo.recueMs, maintenant)} · ` : ""}{enLigne ? attributionDe(fond) : "Carte indisponible hors ligne"}</span>
        <div className="top6">
          <a className="chip6 retour-b6" href="#bateau">← Sortir aujourd'hui ?</a>
          <div className="mode6 couche6" role="radiogroup" aria-label="Couche">
            {COUCHES.map(([k, l]) => <button key={k} role="radio" aria-checked={couche === k} onClick={() => setCouche(k)}>{l}</button>)}
          </div>
          <div className="heure6"><label htmlFor="h-mer"><span className="vh">Heure affichée : </span><b className="num">{i === 0 ? "Maintenant" : `${JOUR.format(heureMs)}, ${HEURE.format(heureMs)}`}</b></label>
            <input id="h-mer" type="range" min="0" max={heures.length - 1} step="1" value={i} style={/** @type {any} */ ({ "--lu": `${(i / (heures.length - 1)) * 100}%` })} aria-valuetext={`${JOUR.format(heureMs)}, ${HEURE.format(heureMs)}`} onChange={(e) => setI(Number(e.target.value))} />
            {i > 0 && <button className="heure6-now" onClick={() => setI(0)}>Maintenant</button>}</div>
          {!enLigne && (recue
            ? <p className="rule6 hors-ligne" role="status"><Icon name="offline" size={16} /> Hors ligne : dernière prévision, reçue {recueA(meteo.recueMs, maintenant)} ; le fond de carte a besoin du réseau.</p>
            : <p className="rule6 hors-ligne" role="status"><Icon name="offline" size={16} /> La carte de la mer a besoin du réseau : rien n'est affiché sans prévision.</p>)}
          {enLigne && !meteo && <p className="rule6" role="status" aria-busy="true">Lecture du vent et de la mer…</p>}
          {enLigne && meteo?.erreur && <p className="rule6 alerte6" role="status"><Icon name="warn" size={16} /> Prévision indisponible ({meteo.erreur}) : aucune valeur n'est affichée ; la sécurité reste « à vérifier ». <button className="btn small" onClick={() => setEssai((n) => n + 1)}>Réessayer</button></p>}
          {recue && prev.etat === "ancienne" && <p className="rule6 alerte6" role="status"><Icon name="warn" size={16} /> Prévision ancienne (reçue {recueA(meteo.recueMs, maintenant)}) : à vérifier. <button className="btn small" onClick={() => setEssai((n) => n + 1)}>Actualiser</button></p>}
          {enLigne && fondKo && <p className="rule6 hors-ligne" role="status"><Icon name="offline" size={16} /> Fond de carte indisponible pour l'instant : les valeurs restent justes.</p>}
        </div>
      </div>
      <section className="sec6 resume6 resume-mer" aria-labelledby="h-mer-ici">
        <div className="sec6-head"><span className="eyebrow6">Autour de ta première marque</span><h2 id="h-mer-ici">Conditions à {HEURE.format(heureMs)}, {JOUR.format(heureMs)}</h2>
          <p className="intro6">Au point de prévision le plus proche de « {v2.zones[0]?.nom} »{ref >= 0 && v2.zones[0] ? `, à ${A.nombre(kmEntre(g.points[ref], v2.zones[0]), 1)} km (distance calculée sur l'appareil)` : ""}. Les seuils de sortie restent ceux du moteur BATEAU, à valider : cet écran ne juge pas la sortie.</p></div>
        {recue ? (
          <ul className="res6 num">
            <li><b>Vagues</b>{vr?.vaguesM == null ? "hauteur inconnue" : `${fr(vr.vaguesM, 1)} m`}{vr?.periodeS == null ? ", période inconnue" : `, période ${Math.round(vr.periodeS)} s`}{vr?.vaguesDe == null ? "" : `, de ${A.cardinal(vr.vaguesDe)}`}</li>
            <li><b>Vent</b>{vr?.ventMs == null ? "inconnu" : `${kn(vr.ventMs)} nœuds`}{vr?.rafalesMs == null ? ", rafales inconnues" : `, rafales ${kn(vr.rafalesMs)} nœuds`}{vr?.ventDe == null ? "" : `, de ${A.cardinal(vr.ventDe)}`}</li>
          </ul>) : <p className="meta">{!enLigne ? "Hors ligne : aucune prévision reçue, aucune valeur." : meteo?.erreur ? "Prévision indisponible : aucune valeur." : "Lecture en cours."}</p>}
        {jour.length > 0 && <>
          <Courbe titre="Hauteur des vagues sur 48 h, en mètres" unite="m" a={jour.map((x) => x.vaguesM)} b={[]} heures={heures} ici={i} etiquettes={["hauteur significative"]} />
          <Courbe titre="Période des vagues sur 48 h, en secondes" unite="s" a={jour.map((x) => x.periodeS)} b={[]} heures={heures} ici={i} etiquettes={["période moyenne"]} />
          <Courbe titre="Vent et rafales sur 48 h, en nœuds" unite="nœuds" a={jour.map((x) => kn(x.ventMs))} b={jour.map((x) => kn(x.rafalesMs))} heures={heures} ici={i} etiquettes={["vent moyen", "rafales"]} />
        </>}
        <p className="src6">{recue ? `Vent : ${SOURCES.vent} ; vagues : ${SOURCES.vagues} ; reçues ${recueA(meteo.recueMs, maintenant)}. Hauteur significative (la plus haute des deux modèles), période moyenne (la plus courte des deux), vent et rafales (au plus fort des deux), comme la sécurité les lit ; une rafale plus faible que le vent est écartée.` : "Aucune prévision reçue."}</p>
      </section>
      {recue && <details className="sec6 valeurs-mer"><summary>Toutes les valeurs à {HEURE.format(heureMs)}, en texte</summary>
        <ul className="list">{valeurs.map(({ p, v }) => { const e = etiquette(v, couche); return <li key={p.id} className="meta num">{fr(p.lat, 2)}, {fr(p.lon, 2)} : {e ? e.texte : "inconnu"}{e?.sens != null ? `, vers ${A.cardinal(e.sens)}` : ""}</li>; })}</ul></details>}
    </div>
  );
}
