// V3, phase 12 — écran BATEAU « Sortir aujourd'hui ? » (P12-D05, P12-D01 ; prototype validé HomeBateau et BoatChooser,
// src/prototype-v3/home.jsx ; Design System : classes du prototype). Bateau de la sortie (profil enregistré ou saisie), puis verdict,
// zones classées et espèces. Moteur : src/bateau/v3 (sécurité d'abord, jamais compensée ; deux scores). Tes spots bateau et tes
// sorties viennent du mode Offshore actuel, lus sans rien y écrire (migration.js). Tant que le verdict n'est pas publié
// (VERDICT_PUBLIE, AC-P11-02), cet écran n'est relié à aucun bouton : l'onglet Offshore garde le mode actuel.
import { useEffect, useMemo, useState } from "react";
import * as A from "../presentation/index.js";
import { Disque, Statut } from "./base.jsx";
import { Icon } from "./icones.jsx";
import { evaluerSortie } from "../../bateau/v3/index.js";
import { CATEGORIES, ARMEMENT_MILLES } from "../../bateau/v3/parametres.js";
import { creneauDe, dateLocale, instantLocal, soleilDuCreneau, url, SOURCES } from "../../bateau/v3/donnees.js";
import { reprendreV2 } from "../../bateau/v3/migration.js";
import { bateauValide } from "../../bateau/v3/sortie.js";
import { sanitizeBoatSpot, sanitizeTrip } from "../../bateau/offshore.js";

/** Profil du bateau gardé sur l'appareil (Profil, P12-D01). */
export const CLE_PROFIL = "spumy:v3:bateau:profil";
const ARMEMENTS = /** @type {const} */ ({ basique: "basique (moins de 2 milles d'un abri)", cotier: "côtier (jusqu'à 6 milles)", "semi-hauturier": "semi-hauturier (jusqu'à 60 milles)", hauturier: "hauturier" });

/** @param {string} k */
const lire = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
/** @returns {any} */
const lireProfil = () => { try { const p = JSON.parse(lire(CLE_PROFIL) ?? "null"); return bateauValide(p) ? p : null; } catch { return null; } };
/** @param {any} p */
const garderProfil = (p) => { try { localStorage.setItem(CLE_PROFIL, JSON.stringify(p)); return true; } catch { return false; } };
/** « 48,38, -4,49 » ou « 48.38 -4.49 » → point ; sinon null. @param {string} t */
export const lirePoint = (t) => {
  const x = String(t ?? "").trim(); let p = x.split(/\s*;\s*|,\s+|\s+/).filter(Boolean);
  if (p.length === 1 && /^-?\d+(\.\d+)?,-?\d+(\.\d+)?$/.test(x)) p = x.split(",");
  if (p.length !== 2 || !p.every((y) => /^-?\d+([.,]\d+)?$/.test(y))) return null;
  const [lat, lon] = p.map((y) => Number(y.replace(",", ".")));
  return Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? { lat, lon } : null;
};
/** « 07:30 » → 7,5 ; sinon null. @param {string} t */
const heureDe = (t) => { const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(String(t)); return m ? Number(m[1]) + Number(m[2]) / 60 : null; };
const hhmm = (/** @type {number} */ h) => `${String(Math.floor(h)).padStart(2, "0")}:${String(Math.round((h % 1) * 60)).padStart(2, "0")}`;

/** Choix du bateau de la sortie (prototype BoatChooser) : aucun verdict sans bateau (BAT-09). */
function ChoixBateau({ profil, valider }) {
  const [choix, setChoix] = useState(profil ? "profil" : "saisie");
  const [f, setF] = useState({ categorie: profil?.categorie ?? "", armement: profil?.armement ?? "", port: profil?.port ? `${profil.port.lat}, ${profil.port.lon}` : "", vitesse: profil?.vitesseNoeuds ? String(profil.vitesseNoeuds) : "", tempsMax: profil?.tempsMaxMin ? String(profil.tempsMaxMin) : "", depart: "07:00", retour: "12:00", enregistrer: false });
  const maj = (/** @type {string} */ k) => (/** @type {any} */ e) => setF((x) => ({ ...x, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));
  const saisie = { categorie: f.categorie, armement: f.armement, port: lirePoint(f.port), vitesseNoeuds: Number(f.vitesse.replace(",", ".")) || null, tempsMaxMin: Number(f.tempsMax) || null };
  const pret = choix === "profil" ? !!profil : bateauValide(saisie), creneau = heureDe(f.depart) != null && heureDe(f.retour) != null && /** @type {number} */ (heureDe(f.retour)) > /** @type {number} */ (heureDe(f.depart));
  return (
    <div className="screen">
      <h1 className="sect-h">Avec quel bateau ?</h1>
      <p className="meta">Aucun verdict de sortie sans bateau.</p>
      <div role="radiogroup" aria-label="Bateau de la sortie" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {profil && <button className="radio" role="radio" aria-checked={choix === "profil"} onClick={() => setChoix("profil")}><span className="dot" />
          <span><b>Mon bateau</b><br /><span className="meta">enregistré dans Profil · catégorie {profil.categorie} · armement {ARMEMENTS[/** @type {keyof typeof ARMEMENTS} */ (profil.armement)]?.split(" (")[0] ?? profil.armement}{profil.vitesseNoeuds ? ` · ${profil.vitesseNoeuds} nœuds` : ""}</span></span></button>}
        <button className="radio" role="radio" aria-checked={choix === "saisie"} onClick={() => setChoix("saisie")}><span className="dot" />
          <span><b>Saisir pour cette sortie</b><br /><span className="meta">le bateau d'un ami, une location…</span></span></button>
      </div>
      {choix === "saisie" && (
        <div className="card">
          <label className="field">Catégorie de conception (plaque du constructeur)<select value={f.categorie} onChange={maj("categorie")}><option value="">Choisir</option>{Object.keys(CATEGORIES).map((c) => <option key={c} value={c}>{c}</option>)}</select></label>
          <label className="field">Armement de sécurité<select value={f.armement} onChange={maj("armement")}><option value="">Choisir</option>{Object.keys(ARMEMENT_MILLES).map((a) => <option key={a} value={a}>{ARMEMENTS[/** @type {keyof typeof ARMEMENTS} */ (a)]}</option>)}</select></label>
          <label className="field">Port ou cale de départ (latitude, longitude)<input value={f.port} onChange={maj("port")} inputMode="decimal" placeholder="48.38, -4.49" /></label>
          <label className="field">Vitesse de croisière (nœuds)<input value={f.vitesse} onChange={maj("vitesse")} inputMode="decimal" /></label>
          <label className="field">Temps de route maximal (minutes)<input value={f.tempsMax} onChange={maj("tempsMax")} inputMode="numeric" /></label>
          <label className="row"><input type="checkbox" checked={f.enregistrer} onChange={maj("enregistrer")} /> Enregistrer ce bateau dans Profil</label>
        </div>
      )}
      <div className="card">
        <label className="field">Départ<input type="time" value={f.depart} onChange={maj("depart")} /></label>
        <label className="field">Retour<input type="time" value={f.retour} onChange={maj("retour")} /></label>
      </div>
      {!pret && <p className="meta" role="status">Catégorie et armement sont nécessaires pour juger la sortie.</p>}
      <button className="btn primary" disabled={!pret || !creneau} onClick={() => valider({ choix, saisie: choix === "saisie" ? { ...saisie, enregistrer: f.enregistrer } : null, debutH: heureDe(f.depart), finH: heureDe(f.retour) })}>Voir si je peux sortir</button>
    </div>
  );
}

/** Lit la météo et la mer de tes zones (Open-Meteo) ; panne : rien n'est inventé, la sécurité dit « à vérifier ». @param {{ lat: number, lon: number }[]} pts */
async function lireMeteo(pts) {
  if (!pts.length) return { prevision: [], marine: [], recueMs: null, erreur: null };
  const un = async (/** @type {string} */ u) => { const c = new AbortController(), t = setTimeout(() => c.abort(), 8000); try { const r = await fetch(u, { signal: c.signal }); if (!r.ok) throw new Error(String(r.status)); const j = await r.json(); return Array.isArray(j) ? j : [j]; } finally { clearTimeout(t); } };
  try { const [p, m] = await Promise.all([un(url.prevision(pts)), un(url.marine(pts))]); return { prevision: p, marine: m, recueMs: Date.now(), erreur: null }; }
  catch (e) { return { prevision: [], marine: [], recueMs: null, erreur: String(/** @type {any} */ (e)?.message ?? e) }; }
}

const VERDICTS = /** @type {const} */ ({ possible: "Sortie possible", "a-verifier": "À vérifier avant de sortir", "possible-plus-loin": "Sortie possible plus loin seulement", "non-recommandee": "Sortie non recommandée" });

/** Une espèce d'une zone (prototype : pastille et score compacts) : Favorabilité (nombre ou fourchette) et Confiance, limite nommée, réglementation. @param {{ e: any }} p */
function Espece({ e }) {
  const fav = A.favorabilite(e.min == null ? { niveau: "aucune", raison: e.raison } : e.nombre != null ? { niveau: "nombre", valeur: e.nombre } : { niveau: "fourchette", bas: e.min, haut: e.max });
  const c = A.confiance(e.confiance), lim = e.confiance?.limitante;
  return (
    <div className="sp sp-v3" data-espece={e.id} data-confiance={c.nombre ?? ""}>
      <Disque fav={fav} />
      <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 2 }}>
        <b>{e.nom[0].toUpperCase() + e.nom.slice(1)}</b>
        <span className="meta">Favorabilité {fav.texte}{fav.raison ? ` (${fav.raison})` : ""}</span>
        <span className="meta">{c.texte}{lim ? `, limitée par ${lim.nom}${lim.raisons.length ? ` : ${lim.raisons.join(", ")}` : ""}` : ""} · ne change pas le rang</span>
        <span className="rc-meta">{e.rappels.join(" · ")}</span>
      </div>
    </div>
  );
}

/** Raisons de sécurité d'une zone, la plus grave d'abord. @param {{ z: any }} p */
const Raisons = ({ z }) => { const l = [...z.securite.raisons].sort((a, b) => ["SAFE", "CAUTION", "INSUFFICIENT_DATA", "DANGER"].indexOf(b.etat) - ["SAFE", "CAUTION", "INSUFFICIENT_DATA", "DANGER"].indexOf(a.etat));
  return l.length ? <ul className="list">{l.slice(0, 4).map((r, i) => <li key={i} className="meta"><Icon name={r.etat === "DANGER" ? "stop" : "warn"} size={14} /> {r.texte}</li>)}</ul> : null; };

/** Carte d'une zone (prototype HomeBateau). @param {{ z: any, rang?: number }} p */
function Zone({ z, rang }) {
  return (
    <article className="rc rc-bateau" data-zone={z.id}>
      <div className="rc-body" style={{ paddingTop: 14 }}>
        <div className="row between"><span className="row">{rang != null && <span className="rank">{rang}</span>}<span className="rc-name">{z.nom}</span></span><Statut s={A.securite(z.etat ?? "INSUFFICIENT_DATA")} /></div>
        {z.tempsMin != null && <span className="rc-meta num">au moins {z.tempsMin} min de route à ta vitesse</span>}
        <Raisons z={z} />
        {z.especes.map((/** @type {any} */ e) => <Espece key={e.id} e={e} />)}
        {z.nonProposees.length > 0 && <p className="meta">Non proposées : {z.nonProposees.map((/** @type {any} */ x) => `${x.nom} (${x.raison})`).join(" ; ")}</p>}
      </div>
    </article>
  );
}

/** Écran « Sortir aujourd'hui ? » (#bateau). @param {{ maintenantMs?: number }} p */
export function Bateau({ maintenantMs }) {
  const [profil, setProfil] = useState(lireProfil), [sortie, setSortie] = useState(/** @type {any} */ (null)), [meteo, setMeteo] = useState(/** @type {any} */ (null));
  const v2 = useMemo(() => reprendreV2(lire, { sanitizeBoatSpot, sanitizeTrip }), []);
  const maintenant = maintenantMs ?? Date.now(), dateISO = /** @type {string} */ (dateLocale(maintenant));
  useEffect(() => { if (sortie && !meteo) lireMeteo(v2.zones).then(setMeteo); }, [sortie, meteo, v2.zones]);
  const valider = (/** @type {any} */ s) => {
    if (s.saisie?.enregistrer && bateauValide(s.saisie)) { const p = { categorie: s.saisie.categorie, armement: s.saisie.armement, port: s.saisie.port, vitesseNoeuds: s.saisie.vitesseNoeuds, tempsMaxMin: s.saisie.tempsMaxMin }; if (garderProfil(p)) setProfil(p); }
    setSortie(s); setMeteo(null);
  };
  if (!sortie) return <div className="screen flush home-bateau-v3"><ChoixBateau profil={profil} valider={valider} /></div>;
  if (!meteo) return <div className="screen" aria-busy="true"><p role="status">Lecture de la météo et de la mer…</p><div className="skel" style={{ height: 240 }} /></div>;
  const debutMs = instantLocal(dateISO, sortie.debutH), finMs = instantLocal(dateISO, sortie.finH);
  const prof = sortie.choix === "profil" ? profil : sortie.saisie;
  const r = evaluerSortie({ profil: prof, saisie: sortie.choix === "saisie" ? sortie.saisie : null, zones: v2.zones, joursAvant: 0, contexte: { especesPrises: v2.especesPrises },
    creneauDe: (z) => { const i = v2.zones.indexOf(z), c = creneauDe({ prevision: meteo.prevision[i] ?? null, marine: meteo.marine[i] ?? null, debutMs, finMs, recueMs: meteo.recueMs, maintenantMs: maintenant, profondeurM: z.profondeurM });
      const sol = soleilDuCreneau(dateISO, z.lat, z.lon, sortie.debutH, sortie.finH);
      // Courant, coefficient, raz et BMS : non lus par l'application (aucune source sûre) : inconnus, jamais supposés favorables.
      return { ...c, lumiere: sol.lumiere, retourApresCoucher: sol.retourApresCoucher, courant: null, coefficient: null, raz: false, bmsEnCours: null }; } });
  const titre = r.verdict ? `${VERDICTS[/** @type {keyof typeof VERDICTS} */ (r.verdict)]} : ${hhmm(sortie.debutH)}–${hhmm(sortie.finH)}` : "Aucun verdict sans bateau";
  // Raison du verdict, du même niveau que lui (jamais celle d'une zone écartée sous « Sortie possible ») : « à vérifier » → la première raison
  // des zones à vérifier ; « non recommandée » → la première raison de danger ; « possible » → aucune alerte connue sur la zone n° 1.
  const pire = r.verdict === "a-verifier" ? r.aVerifier.flatMap((z) => z.securite.raisons).find((x) => x.etat !== "SAFE")
    : r.verdict === "non-recommandee" ? r.nonRecommandees.flatMap((z) => z.securite.raisons).find((x) => x.etat === "DANGER")
      : r.verdict === "possible" ? { texte: `aucune alerte connue sur « ${r.sures[0]?.nom} » ; vérifie sur place` } : null;
  return (
    <div className="screen home-bateau-v3" data-verdict={r.verdict ?? ""}>
      <section className="card verdict-bateau-v3" aria-labelledby="t-verdict"><h1 id="t-verdict">{titre}</h1>
        {pire && <p className="meta raison-verdict-v3">{pire.texte[0].toUpperCase() + pire.texte.slice(1)}</p>}
        <p className="meta">{meteo.recueMs ? `${SOURCES.vent} ; ${SOURCES.vagues}, reçues à ${A.heure(meteo.recueMs)}` : `Météo indisponible (${meteo.erreur ?? "aucune zone"}) : sécurité « à vérifier »`} · bateau {r.bateau?.origine === "saisie" ? "saisi pour cette sortie" : "de Profil"}</p>
      </section>
      {v2.zones.length === 0 && <section className="card" role="status"><b>Aucun spot bateau</b><p className="meta">Ajoute tes marques dans le mode Offshore actuel : elles apparaîtront ici.</p></section>}
      {r.sures.length + r.aVerifier.length > 0 && <section className="sect" aria-labelledby="h-zones"><div><h2 className="sect-h" id="h-zones">Où aller</h2><p className="sect-sub">Tes marques, classées par la meilleure espèce ouverte</p></div>
        <div className="cards2">{r.sures.map((z, i) => <Zone key={z.id} z={z} rang={i + 1} />)}{r.aVerifier.map((z) => <Zone key={z.id} z={z} />)}</div></section>}
      {r.plusLoin.length > 0 && <section className="sect" aria-labelledby="h-loin"><h2 className="sect-h" id="h-loin">Plus loin</h2><div className="cards2">{r.plusLoin.map((z) => <Zone key={z.id} z={z} />)}</div></section>}
      {r.tempsInconnu.length + r.sansNote.length > 0 && <section className="sect" aria-labelledby="h-autres"><h2 className="sect-h" id="h-autres">Sans note ou sans temps de route</h2><div className="cards2">{[...r.tempsInconnu, ...r.sansNote].map((z) => <Zone key={z.id} z={z} />)}</div></section>}
      {r.nonRecommandees.length > 0 && <section className="sect" aria-labelledby="h-nr"><h2 className="sect-h" id="h-nr">Non recommandées</h2><ul className="list">{r.nonRecommandees.map((z) => <li key={z.id} className="lrow" data-zone={z.id}><span><b>{z.nom}</b><br /><span className="meta">{z.securite.raisons.filter((/** @type {any} */ x) => x.etat === "DANGER").map((/** @type {any} */ x) => x.texte).join(" ; ")}</span></span></li>)}</ul></section>}
      <section className="sect" aria-labelledby="h-secu"><h2 className="sect-h" id="h-secu">Avant de larguer</h2><div className="card"><ul className="list">{r.rappels.map((x) => <li key={x} className="meta">{x[0].toUpperCase() + x.slice(1)}</li>)}</ul></div>
        <button className="btn" onClick={() => setSortie(null)}>Changer de bateau</button></section>
    </div>
  );
}
