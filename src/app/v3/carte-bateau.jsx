// V3, phase 12 — Carte BATEAU et fiche de zone (P12-D05, P12-D03 ; UX-V3 § 2 B2, B3, B6 et § 4 ; spécifications E04). Du général au
// spécifique (V3-029) : la carte de tes marques au premier écran (fond Plan IGN, PF-24), puis la bulle de la marque touchée, puis sa
// fiche : fond, profondeur, ce qu'en disent tes sorties (indicateurs agrégés, jamais une note : PF-26), et la mer et le vent sur 7 jours,
// chaque valeur avec sa source et son heure. Aucune note ni verdict ici : la sortie se juge dans « Sortir aujourd'hui ? », avec un
// bateau (AC-P11-01). Tes marques et tes sorties viennent du mode Offshore actuel (migration.js) ; ajoutées ici au même format (bateau-saisie.jsx).
// Ajouter une marque (B4) et noter une sortie (B5) : dans la V3 (Félix, 2 janv. 2027, 11 h 00, P12-Q8), au format V2 (bateau-saisie.jsx).
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import * as A from "../presentation/index.js";
import { Icon } from "./icones.jsx";
import { attributionDe, poserFond } from "./fond.js";
import { SOURCES, dateLocale, instantLocal } from "../../bateau/v3/donnees.js";
import { valeursA } from "../../bateau/v3/mer.js";
import { bilanZone, HEURES_TABLEAU } from "../../bateau/v3/zones.js";
import { reprendreV2 } from "../../bateau/v3/migration.js";
import { BOAT_TYPES, sanitizeBoatSpot, sanitizeTrip } from "../../bateau/offshore.js";
import { lireMeteo, recueA } from "./mer-lecture.js";
import { etatPrevision } from "../../bateau/v3/mer.js";
import { placerNoms } from "./noms-marques.js";
import { CLE_RAZ, ecrireMarquesRaz, lireMarquesRaz } from "../../bateau/v3/raz.js";
import { AjoutMarque, SaisieSortie } from "./bateau-saisie.jsx";

/** @param {string} k */
const lire = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const fr = (/** @type {number} */ x, /** @type {number} */ d) => x.toFixed(d).replace(".", ",");
const JOUR = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", weekday: "short", day: "numeric", month: "short" });
const DATE = new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" });
const kn = (/** @type {number | null} */ ms) => (ms == null ? null : Math.round(ms * 1.943844));
/** Jour ISO + n jours. @param {string} d @param {number} n */
const plus = (d, n) => { const [y, m, j] = d.split("-").map(Number); return new Date(Date.UTC(y, m - 1, j + n)).toISOString().slice(0, 10); };
/** Données BATEAU de la V2, lues une fois par écran. */
const useV2 = (/** @type {number} */ version = 0) => useMemo(() => reprendreV2(lire, { sanitizeBoatSpot, sanitizeTrip }), [version]); // relues après un ajout
/** Fond de la marque, en mots : le type gardé par la V2. @param {any} z */
const fondDe = (z) => BOAT_TYPES[/** @type {keyof typeof BOAT_TYPES} */ (z.v2?.type)] ?? "fond non renseigné";
/** Fond et profondeur, avec leur source : ce que tu as saisi dans le mode Offshore (revue R2). @param {any} z */
const decrire = (z) => `${fondDe(z)}${z.profondeurM != null ? ` · ${z.profondeurM} m` : " · profondeur non renseignée"} (saisis par toi)`;

/** Carte BATEAU (#bateau-carte). */
export function CarteBateau() {
  const [version, setVersion] = useState(0), v2 = useV2(version), zones = v2.zones;
  const [enLigne, setEnLigne] = useState(() => navigator.onLine), [choisi, setChoisi] = useState(/** @type {string | null} */ (null)), [fondKo, setFondKo] = useState(false), [fond, setFond] = useState(/** @type {"ign" | "osm"} */ ("ign")), [, setTic] = useState(0);
  const boite = useRef(/** @type {HTMLDivElement | null} */ (null)), carte = useRef(/** @type {L.Map | null} */ (null));
  useEffect(() => { const on = () => setEnLigne(true), off = () => setEnLigne(false); addEventListener("online", on); addEventListener("offline", off); return () => { removeEventListener("online", on); removeEventListener("offline", off); }; }, []);
  const cadrer = (/** @type {L.Map} */ m) => { if (zones.length) m.fitBounds(zones.map((z) => /** @type {[number, number]} */ ([z.lat, z.lon])), { paddingTopLeft: [40, 150], paddingBottomRight: [200, 90], maxZoom: 12 }); };
  useLayoutEffect(() => {
    if (!boite.current || !zones.length) return undefined;
    const m = L.map(boite.current, { zoomControl: false, attributionControl: false, keyboard: true, minZoom: 6, maxZoom: 15, zoomSnap: 1 });
    carte.current = m; cadrer(m);
    const f = () => setTic((t) => t + 1);
    m.on("move zoom resize viewreset", f); m.on("click", () => setChoisi(null));
    const ro = new ResizeObserver(() => m.invalidateSize(false)); ro.observe(boite.current); f();
    return () => { ro.disconnect(); m.remove(); carte.current = null; };
  }, [zones]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const m = carte.current; if (!m || !enLigne) return undefined;
    const enlever = poserFond(L, m, { maxZoom: 15, surEtat: (e) => { setFondKo(e.ko); setFond(e.source); } });
    return () => { enlever(); setFondKo(false); setFond("ign"); };
  }, [enLigne, zones]);
  useEffect(() => { const f = (/** @type {KeyboardEvent} */ e) => { if (e.key === "Escape") setChoisi(null); }; addEventListener("keydown", f); return () => removeEventListener("keydown", f); }, []);

  // Nom de chaque marque posé du côté libre, dans la carte, sans croiser une autre marque (revue croisée, session 8). Après chaque rendu du calque.
  const calque = useRef(/** @type {HTMLDivElement | null} */ (null));
  useLayoutEffect(() => { placerNoms(calque.current, { marque: ".marque-b6" }); });
  if (!zones.length) return (
    <div className="screen carte-bateau-v3" data-etat="sans-marque"><h1 className="sect-h">Tes marques</h1>
      <section className="card" role="status"><b>Aucune marque bateau</b><p className="meta">Ajoute ta première marque ci-dessous : elle apparaîtra ici. Aucune position n'est inventée.</p></section>
      <section className="sec6" aria-labelledby="h-ajout"><h2 id="h-ajout" className="sect-h">Ajouter une marque</h2><AjoutMarque surAjout={() => setVersion((n) => n + 1)} /></section></div>);
  const m = carte.current, z = zones.find((x) => x.id === choisi) ?? null, b = z ? bilanZone(z, v2.sorties) : null, q = z && m ? m.latLngToContainerPoint([z.lat, z.lon]) : null;
  return (
    <div className="screen6 carte-v3 carte-bateau-v3" data-etat={enLigne ? "en-ligne" : "hors-ligne"}>
      <div className="mapwrap6">
        <h1 className="vh">Carte de tes marques bateau</h1>
        <div className="map6 leaflet-v3" ref={boite} role="application" aria-label="Carte : flèches pour déplacer, + et − pour zoomer" />
        <div className="mk6" ref={calque}>
          {m && zones.map((x) => { const p = m.latLngToContainerPoint([x.lat, x.lon]); return (
            <button key={x.id} className={`marque-b6${choisi === x.id ? " sel" : ""}`} data-zone={x.id} style={{ left: p.x, top: p.y }} aria-label={`Marque ${x.nom}`} aria-expanded={choisi === x.id} onClick={(e) => { e.stopPropagation(); setChoisi(choisi === x.id ? null : x.id); }}>
              <span className="carre" aria-hidden="true" /><span className="nm">{x.nom}</span></button>); })}
        </div>
        {z && b && q && (
          <div className="pop6 bulle-b6" role="dialog" aria-label={z.nom} style={/** @type {any} */ ((() => { const g = Math.max(12, Math.min(q.x - 110, (boite.current?.clientWidth ?? 360) - 232)); return { left: g, top: Math.max(96, q.y + 26), "--ax": `${Math.max(16, Math.min(204, q.x - g))}px` }; })())}>
            <b className="pop6-t">{z.nom}</b>
            <ul>
              <li><span>{decrire(z)}</span></li>
              <li><span>{b.sorties ? `D'après tes sorties : ${b.sorties} sortie${b.sorties > 1 ? "s" : ""}, ${Object.values(b.prises).reduce((s, n) => s + n, 0)} poisson${Object.values(b.prises).reduce((s, n) => s + n, 0) > 1 ? "s" : ""}` : "Aucune sortie notée ici"}</span></li>
            </ul>
            <a className="btn small" href={`#zone=${encodeURIComponent(z.id)}`}>Fiche de la zone</a>
          </div>)}
        <div className="ctl6"><div className="ctlg">
          <button aria-label="Zoomer" onClick={() => carte.current?.zoomIn()}><Icon name="plus" size={24} /></button>
          <button aria-label="Dézoomer" onClick={() => carte.current?.zoomOut()}><Icon name="minus" size={24} /></button>
          <button aria-label="Vue d'ensemble" onClick={() => { if (carte.current) cadrer(carte.current); }}><Icon name="fit" size={22} /></button>
        </div></div>
        <span className="attrib">{enLigne ? attributionDe(fond) : "Carte indisponible hors ligne"}</span>
        <div className="top6">
          <a className="chip6 retour-b6" href="#bateau">← Sortir aujourd'hui ?</a>
          <p className="rule6">Tes marques ({zones.length}) : touche-en une pour sa fiche. Aucune note ici : la sortie se juge avec ton bateau, dans « Sortir aujourd'hui ? ».</p>
          {!enLigne && <p className="rule6 hors-ligne" role="status"><Icon name="offline" size={16} /> Fond de carte indisponible hors ligne : tes marques restent à leur place.</p>}
          {enLigne && fondKo && <p className="rule6 hors-ligne" role="status"><Icon name="offline" size={16} /> Fond de carte indisponible pour l'instant.</p>}
        </div>
      </div>
      <section className="sec6 liste-b6" aria-labelledby="h-marques"><h2 id="h-marques" className="sect-h">Tes marques en liste</h2>
        <ul className="list">{zones.map((x) => <li key={x.id} className="lrow"><a href={`#zone=${encodeURIComponent(x.id)}`}><b>{x.nom}</b><br /><span className="meta">{fondDe(x)}{x.profondeurM != null ? ` · ${x.profondeurM} m` : ""}</span></a></li>)}</ul>
        <p className="meta src6">Fond et profondeur : saisis par toi, gardés sur cet appareil.</p>
        <details className="ajout-b6"><summary className="btn ghost">Ajouter une marque</summary><AjoutMarque surAjout={(x) => { setVersion((n) => n + 1); setChoisi(x.id); }} /></details>
        <a className="btn ghost lien-v2-b6" href="../index.html">Gérer tes marques et tes sorties, ton modèle, l'export (mode Offshore actuel)</a></section>
    </div>
  );
}

/** Fiche de zone (#zone=<id>). @param {{ id: string, maintenantMs?: number }} p */
export function ZoneBateau({ id, maintenantMs }) {
  const [version, setVersion] = useState(0), v2 = useV2(version), z = v2.zones.find((x) => x.id === id) ?? null;
  const [maintenant, setMaintenant] = useState(() => maintenantMs ?? Date.now()), [meteo, setMeteo] = useState(/** @type {any} */ (null)), [essai, setEssai] = useState(0);
  const [enLigne, setEnLigne] = useState(() => navigator.onLine);
  // Zone de raz (Félix, 2 janv. 2027, 10 h 50) : ton marquage, gardé à part sur cet appareil (CLE_RAZ) ; « Sortir aujourd'hui ? » le lit (SEC_RAZ).
  const [raz, setRaz] = useState(() => lireMarquesRaz(lire(CLE_RAZ))), [razKo, setRazKo] = useState(false);
  const marquer = (/** @type {boolean} */ oui) => { if (!z) return; const t = ecrireMarquesRaz(raz, z.id, oui); try { localStorage.setItem(CLE_RAZ, t); setRaz(lireMarquesRaz(t)); setRazKo(false); } catch { setRazKo(true); } };
  // Indice de défilement (écart d'écran n° 6, P12-X03) : écrit et visible seulement quand le tableau dépasse de l'écran ; bord estompé du côté caché.
  const tableau = useRef(/** @type {HTMLDivElement | null} */ (null)), [defile, setDefile] = useState(false);
  useLayoutEffect(() => { const el = tableau.current; if (!el) return undefined; const f = () => setDefile(el.scrollWidth > el.clientWidth + 1); f();
    const o = typeof ResizeObserver === "function" ? new ResizeObserver(f) : null; o?.observe(el); addEventListener("resize", f); return () => { o?.disconnect(); removeEventListener("resize", f); }; }, [meteo]); // le tableau n'existe qu'une fois la prévision reçue
  useEffect(() => { if (maintenantMs != null) return undefined; const f = () => setMaintenant(Date.now()), t = setInterval(f, 5 * 6e4); document.addEventListener("visibilitychange", f); return () => { clearInterval(t); document.removeEventListener("visibilitychange", f); }; }, [maintenantMs]);
  useEffect(() => { const on = () => setEnLigne(true), off = () => setEnLigne(false); addEventListener("online", on); addEventListener("offline", off); return () => { removeEventListener("online", on); removeEventListener("offline", off); }; }, []);
  useEffect(() => { if (!z || !enLigne) return undefined; let vivant = true; lireMeteo([z]).then((r) => { if (vivant) { setMeteo(r); if (maintenantMs == null) setMaintenant(Date.now()); } }); return () => { vivant = false; }; }, [z?.id, enLigne, essai]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!z) return <div className="screen zone-bateau-v3" data-etat="inconnue"><h1 className="sect-h">Zone introuvable</h1><p className="meta">Cette marque n'est pas sur cet appareil.</p><a className="btn" href="#bateau-carte">Tes marques</a></div>;
  const b = bilanZone(z, v2.sorties), recue = meteo && !meteo.erreur && meteo.recueMs != null, j0 = /** @type {string} */ (dateLocale(maintenant));
  const jours = Array.from({ length: 7 }, (_, k) => plus(j0, k));
  const cellule = (/** @type {string} */ d, /** @type {number} */ h) => {
    const ms = instantLocal(d, h); if (ms < Math.floor(maintenant / 3.6e6) * 3.6e6) return { passe: true, v: null };
    return { passe: false, v: valeursA({ prevision: meteo.prevision[0] ?? null, marine: meteo.marine[0] ?? null, heureMs: Math.floor(ms / 3.6e6) * 3.6e6, recueMs: meteo.recueMs, maintenantMs: maintenant }) };
  };
  const total = Object.values(b.prises).reduce((s, n) => s + n, 0);
  return (
    <div className="screen zone-bateau-v3" data-zone={z.id} data-etat={!enLigne ? "hors-ligne" : !meteo ? "lecture" : meteo.erreur ? "panne" : "recue"}>
      <a className="btn ghost small" href="#bateau-carte">← Tes marques</a>
      <h1 className="sect-h">{z.nom}</h1>
      <p className="meta">{decrire(z)} · marque privée, gardée sur cet appareil</p>
      <section className="sec6 raz-b6" aria-labelledby="h-z-raz"><h2 id="h-z-raz" className="sect-h">Raz</h2>
        <p className="meta">Dans un raz, le courant forme une mer dangereuse quand le vent ou la houle s'y opposent : on passe à l'étale (règle de sécurité SEC_RAZ).</p>
        <button className="btn" aria-pressed={raz.has(z.id)} onClick={() => marquer(!raz.has(z.id))}>{raz.has(z.id) ? "Marquée dans un raz : retirer" : "Cette marque est dans un raz"}</button>
        <p className="meta" role="status">{razKo ? "Marquage non gardé : le stockage de cet appareil est indisponible." : raz.has(z.id) ? "Marquée dans un raz : « Sortir aujourd'hui ? » la dit « à vérifier » tant que le courant et les heures de renverse ne sont pas connus ; passe à l'étale." : "Non marquée dans un raz : si elle l'est, marque-la, la sécurité en tiendra compte."}</p>
        <p className="src6">Règle : bateaux.com (passage d'un raz), validée par Félix le 31 déc. 2026. Marquage gardé sur cet appareil.</p></section>
      <section className="sec6" aria-labelledby="h-z-sorties"><h2 id="h-z-sorties" className="sect-h">D'après tes sorties</h2>
        {b.sorties ? <ul className="res6 num">
          <li><b>Sorties</b>{b.sorties}{b.capots ? `, dont ${b.capots} sans prise` : ""}</li>
          <li><b>Prises</b>{total ? Object.entries(b.prises).sort((x, y) => y[1] - x[1]).map(([sp, n]) => `${sp} ${n}`).join(", ") : "aucune"}</li>
          <li><b>Dernière</b>{b.derniere ? DATE.format(new Date(`${b.derniere}T00:00:00Z`)) : "date inconnue"}</li>
        </ul> : <p className="meta">Aucune sortie notée sur cette marque.</p>}
        <p className="src6">Indicateurs tirés de tes sorties, sur cet appareil ; ce n'est pas une note.</p>
        <details className="ajout-b6"><summary className="btn ghost">Noter une sortie ici</summary><SaisieSortie zoneId={z.id} aujourdhui={j0} surAjout={() => setVersion((n) => n + 1)} /></details></section>
      <section className="sec6" aria-labelledby="h-z-mer"><h2 id="h-z-mer" className="sect-h">Mer et vent sur 7 jours</h2>
        {!enLigne && <p className="meta" role="status">Hors ligne : la prévision a besoin du réseau.</p>}
        {enLigne && !meteo && <p className="meta" role="status" aria-busy="true">Lecture de la prévision…</p>}
        {enLigne && meteo?.erreur && <p className="meta" role="status">Prévision indisponible ({meteo.erreur}) : aucune valeur. <button className="btn small" onClick={() => setEssai((n) => n + 1)}>Réessayer</button></p>}
        {recue && etatPrevision(meteo.recueMs, maintenant).etat === "ancienne" && <p className="rule6 alerte6" role="status">Prévision ancienne (reçue {recueA(meteo.recueMs, maintenant)}) : à vérifier. <button className="btn small" onClick={() => setEssai((n) => n + 1)}>Actualiser</button></p>}
        {recue && defile && <p className="meta indice-b6" id="indice-b6">Le tableau défile de côté : fais-le glisser, ou utilise les flèches du clavier, pour voir les autres heures <span aria-hidden="true">→</span></p>}
        {recue && <div className={`tableau-b6${defile ? " defile" : ""}`} ref={tableau} tabIndex={0} role="region" aria-label="Tableau des 7 jours, défilable" aria-describedby={defile ? "indice-b6" : undefined}>
          <table className="num"><caption className="vh">Vagues (hauteur, période) et vent (moyen, rafales) aux heures du jour</caption>
            <thead><tr><th scope="col">Jour</th>{HEURES_TABLEAU.map((h) => <th key={h} scope="col">{String(h).padStart(2, "0")}:00</th>)}</tr></thead>
            <tbody>{jours.map((d) => <tr key={d}><th scope="row">{JOUR.format(instantLocal(d, 12))}</th>{HEURES_TABLEAU.map((h) => { const c = cellule(d, h); return (
              <td key={h}>{c.passe ? <span className="meta">passé</span> : <>
                <span>{c.v?.vaguesM == null ? "vagues ?" : `${fr(c.v.vaguesM, 1)} m`}{c.v?.periodeS == null ? "" : ` · ${Math.round(c.v.periodeS)} s`}</span><br />
                <span className="meta">{c.v?.ventMs == null ? "vent ?" : `${kn(c.v.ventMs)} nds`}{c.v?.rafalesMs == null ? "" : `, raf. ${kn(c.v.rafalesMs)}`}{c.v?.ventDe == null ? "" : ` de ${A.cardinal(c.v.ventDe)}`}</span></>}</td>); })}</tr>)}</tbody>
          </table></div>}
        <p className="src6">{recue ? `Vent : ${SOURCES.vent} ; vagues : ${SOURCES.vagues} ; reçues ${recueA(meteo.recueMs, maintenant)}. « ? » : valeur inconnue, jamais supposée calme.` : "Aucune prévision reçue."}</p>
        <a className="btn ghost" href="#bateau-meteo">Voir la mer heure par heure sur la carte</a></section>
    </div>
  );
}
