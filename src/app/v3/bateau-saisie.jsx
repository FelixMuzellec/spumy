// V3, phase 12 — ajouter une marque (UX-V3 § 2 B4) et noter une sortie (B5) dans le mode BATEAU (Félix, 2 janv. 2027, 11 h 00, P12-Q8 :
// dans la V3, écriture au format V2, rien perdu). Fiches faites par src/bateau/v3/ecriture.js avec les fonctions de la V2 ; gardées sous les
// clés du mode Offshore actuel, qui les relit, les sauvegarde sur GitHub et les exporte comme les siennes. Aucune note ici (PF-26).
import { useState } from "react";
import { ajouterMarque, ajouterSortie, lireCoordonnees } from "../../bateau/v3/ecriture.js";
import { OFF_SPOTS_KEY, OFF_TRIPS_KEY } from "../../bateau/v3/migration.js";
import { BOAT_TYPES, SPECIES, newId, sanitizeBoatSpot, sanitizeTrip } from "../../bateau/offshore.js";

/** @param {string} k */
const lire = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
/** @param {string} k @param {string} v @returns {boolean} */
const garder = (k, v) => { try { localStorage.setItem(k, v); return true; } catch { return false; } };
const STOCKAGE_KO = "Non gardé : le stockage de cet appareil est indisponible ou plein. Rien n'a changé.";

/** Formulaire « Ajouter une marque ». @param {{ surAjout: (fiche: any) => void }} p */
export function AjoutMarque({ surAjout }) {
  const [f, setF] = useState({ nom: "", coord: "", type: "roche", profondeur: "" }), [err, setErr] = useState(""), [gps, setGps] = useState("");
  const maj = (/** @type {string} */ k) => (/** @type {any} */ e) => { setErr(""); setF((x) => ({ ...x, [k]: e.target.value })); };
  const position = () => {
    if (!navigator.geolocation) { setGps("Position indisponible sur cet appareil : saisis des coordonnées."); return; }
    setGps("Localisation…");
    navigator.geolocation.getCurrentPosition((p) => { setF((x) => ({ ...x, coord: `${p.coords.latitude.toFixed(5)}, ${p.coords.longitude.toFixed(5)}` })); setGps(`Ta position, à ±${Math.round(p.coords.accuracy)} m.`); },
      () => setGps("Position refusée ou indisponible : saisis des coordonnées."), { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
  };
  const envoyer = (/** @type {any} */ e) => {
    e.preventDefault(); const c = lireCoordonnees(f.coord);
    if (f.coord.trim() && !c) { setErr("Coordonnées illisibles : écris par exemple « 48.30, -4.80 »."); return; }
    const r = ajouterMarque(lire(OFF_SPOTS_KEY), { nom: f.nom, lat: c?.lat ?? null, lon: c?.lon ?? null, type: f.type, profondeur: f.profondeur }, { sanitizeBoatSpot, newId }, Date.now());
    if ("erreur" in r) { setErr(r.erreur); return; }
    if (!garder(OFF_SPOTS_KEY, r.texte)) { setErr(STOCKAGE_KO); return; }
    setErr(""); setF({ nom: "", coord: "", type: "roche", profondeur: "" }); setGps(""); surAjout(r.fiche);
  };
  return (
    <form className="card ajout-marque-v3" onSubmit={envoyer} aria-label="Ajouter une marque" noValidate>
      <label className="field">Nom de la marque<input value={f.nom} onChange={maj("nom")} maxLength={60} autoComplete="off" /></label>
      <label className="field">Position (latitude, longitude)<input value={f.coord} onChange={maj("coord")} inputMode="decimal" placeholder="48.30, -4.80" autoComplete="off" /></label>
      <button type="button" className="btn ghost" onClick={position}>Ma position</button>
      {gps && <p className="meta" role="status">{gps}</p>}
      <label className="field">Fond<select value={f.type} onChange={maj("type")}>{Object.entries(BOAT_TYPES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
      <label className="field">Profondeur en mètres (facultatif)<input value={f.profondeur} onChange={maj("profondeur")} inputMode="numeric" /></label>
      {err && <p className="meta erreur-v3" role="alert">{err}</p>}
      <button type="submit" className="btn primary">Ajouter cette marque</button>
      <p className="meta onglet-v2-v3">Le mode Offshore actuel est ouvert dans un autre onglet ? Recharge-le avant d'y changer quoi que ce soit : sinon il réécrirait sa liste sans ce que tu viens d'ajouter ici.</p>
      <p className="src6">Gardée sur cet appareil, avec tes marques du mode Offshore actuel (même format : sa sauvegarde GitHub et son export la reprennent).</p>
    </form>
  );
}

/** Formulaire « Noter une sortie » sur une marque. @param {{ zoneId: string, aujourdhui: string, surAjout: (fiche: any) => void }} p */
export function SaisieSortie({ zoneId, aujourdhui, surAjout }) {
  const [f, setF] = useState({ date: aujourdhui, debut: "", fin: "" }), [prises, setPrises] = useState(/** @type {{ sp: string, n: string }[]} */ ([])), [err, setErr] = useState(""), [ok, setOk] = useState("");
  const maj = (/** @type {string} */ k) => (/** @type {any} */ e) => { setErr(""); setF((x) => ({ ...x, [k]: e.target.value })); };
  const prise = (/** @type {number} */ i, /** @type {"sp" | "n"} */ k) => (/** @type {any} */ e) => setPrises((l) => l.map((x, j) => (j === i ? { ...x, [k]: e.target.value } : x)));
  const envoyer = (/** @type {any} */ e) => {
    e.preventDefault();
    const r = ajouterSortie(lire(OFF_TRIPS_KEY), { zoneId, date: f.date, debut: f.debut, fin: f.fin, prises }, { sanitizeTrip, newId }, Date.now(), aujourdhui);
    if ("erreur" in r) { setErr(r.erreur); setOk(""); return; }
    if (!garder(OFF_TRIPS_KEY, r.texte)) { setErr(STOCKAGE_KO); setOk(""); return; }
    setErr(""); setOk("Sortie notée. Ses conditions (vent, vagues, marée) seront relevées à la prochaine ouverture du mode Offshore actuel."); setF({ date: aujourdhui, debut: "", fin: "" }); setPrises([]); surAjout(r.fiche);
  };
  return (
    <form className="card saisie-sortie-v3" onSubmit={envoyer} aria-label="Noter une sortie" noValidate>
      <label className="field">Date<input type="date" max={aujourdhui} value={f.date} onChange={maj("date")} /></label>
      <label className="field">Début de pêche<input type="time" value={f.debut} onChange={maj("debut")} /></label>
      <label className="field">Fin de pêche<input type="time" value={f.fin} onChange={maj("fin")} /></label>
      {prises.map((p, i) => (
        <fieldset key={i} className="prise-v3"><legend>Prise {i + 1}</legend>
          <label className="field">Espèce<select value={p.sp} onChange={prise(i, "sp")}><option value="">Choisir</option>{SPECIES.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
          <label className="field">Nombre<input value={p.n} onChange={prise(i, "n")} inputMode="numeric" /></label>
          <button type="button" className="btn ghost small" onClick={() => setPrises((l) => l.filter((_, j) => j !== i))}>Retirer cette prise</button>
        </fieldset>))}
      <button type="button" className="btn ghost" onClick={() => setPrises((l) => [...l, { sp: "", n: "1" }])}>Ajouter une prise</button>
      <p className="meta">Sans prise, la sortie compte comme un capot : elle compte aussi.</p>
      {err && <p className="meta erreur-v3" role="alert">{err}</p>}
      {ok && <p className="meta" role="status">{ok}</p>}
      <button type="submit" className="btn primary">Noter cette sortie</button>
      <p className="meta onglet-v2-v3">Le mode Offshore actuel est ouvert dans un autre onglet ? Recharge-le avant d'y changer quoi que ce soit : sinon il réécrirait sa liste sans ce que tu viens d'ajouter ici.</p>
    </form>
  );
}
