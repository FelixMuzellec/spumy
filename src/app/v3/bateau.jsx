// V3, phase 12 — écran BATEAU « Sortir aujourd'hui ? » (P12-D05, P12-D01 ; prototype validé HomeBateau et BoatChooser,
// src/prototype-v3/home.jsx ; Design System : classes du prototype). Bateau de la sortie (profil enregistré ou saisie), puis verdict,
// zones classées et espèces. Moteur : src/bateau/v3 (sécurité d'abord, jamais compensée ; deux scores). Tes spots bateau et tes
// sorties viennent du mode Offshore actuel (migration.js) ; ajoutés ici, au même format (bateau-saisie.jsx). Tant que le verdict n'est pas publié
// (VERDICT_PUBLIE, AC-P11-02), cet écran n'était relié à aucun bouton ; publié (seuils validés par Félix, 31 déc. 2026), l'onglet
// Offshore y mène (P12-N01) et le mode actuel reste joignable (modèle, export) ; marques et sorties s'ajoutent aussi ici (P12-Q8, Félix, 2 janv. 2027, 11 h 00).
import { useEffect, useMemo, useState } from "react";
import * as A from "../presentation/index.js";
import { Disque, Statut } from "./base.jsx";
import { Icon } from "./icones.jsx";
import { evaluerSortie } from "../../bateau/v3/index.js";
import { CATEGORIES, ARMEMENT_MILLES } from "../../bateau/v3/parametres.js";
import { creneauDe, dateLocale, instantLocal, soleilDuCreneau, SOURCES } from "../../bateau/v3/donnees.js";
import { lireMeteo } from "./mer-lecture.js";
import { etatPrevision } from "../../bateau/v3/mer.js";
import { reprendreV2 } from "../../bateau/v3/migration.js";
import { CLE_RAZ, avecRaz, lireMarquesRaz } from "../../bateau/v3/raz.js";
import { absentsTexte, conseilLeurresBateau } from "../../bateau/v3/leurres.js";
import { bateauValide } from "../../bateau/v3/sortie.js";
import { ARMEMENTS, garderProfil, lirePoint, lireProfil } from "./bateau-profil.js";
import { sanitizeBoatSpot, sanitizeTrip } from "../../bateau/offshore.js";
import { HautOffshore } from "./home.jsx";
import { dateLongue, jourPlus } from "./jours.js";

export { CLE_PROFIL, lirePoint } from "./bateau-profil.js";

/** @param {string} k */
const lire = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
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
    <div className="screen choix-bateau-v3">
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
        <Leurres id={e.id} />
      </div>
    </div>
  );
}

/**
 * Leurres conseillés de l'espèce (P12-B08, § 9 de 04-AFFICHAGE-LIBELLES-LEURRES) : la règle sourcée seule, sa source et son niveau ; le reste
 * « non documenté ». Conseil générique : aucune boîte de leurres lue, aucune sélection personnelle (Matériel différé). @param {{ id: string }} p
 */
function Leurres({ id }) {
  const c = conseilLeurresBateau(id);
  if (!c.documente) return null; // dit une fois pour la zone, sous ses espèces (LeurresNonDocumentes)
  // Revue R1 : replié (le prototype validé n'a pas cette ligne ; la carte reste courte), chaque champ nommé, les absents avec leur raison.
  return (
    <details className="meta leurres-b6" data-leurres="source"><summary>Leurres conseillés : {c.champs[0]?.texte}</summary>
      <span>{c.champs.map((x) => `${x.nom[0].toUpperCase()}${x.nom.slice(1)} : ${x.texte}`).join(" ; ")}.{c.absents.length ? ` ${absentsTexte(c.absents)[0].toUpperCase()}${absentsTexte(c.absents).slice(1)} : la source ne les donne pas.` : ""}</span>
      <span className="src6"> Source : {c.source}, niveau {c.niveau} ({c.niveauTexte}) ; conseil générique, sans ta boîte de leurres.</span></details>
  );
}

/** Espèces de la zone sans règle de leurre sourcée, nommées une seule fois (aucune valeur inventée, aucune ligne répétée par espèce). @param {{ especes: any[] }} p */
function LeurresNonDocumentes({ especes }) {
  const l = especes.filter((e) => !conseilLeurresBateau(e.id).documente);
  return l.length ? <p className="meta leurres-nd-b6" data-especes={l.map((e) => e.id).join(" ")}>Leurres conseillés non documentés pour {l.map((e) => e.nom).join(", ")} : aucune source de technique retenue.</p> : null;
}

/** Raisons de sécurité d'une zone, la plus grave d'abord. @param {{ z: any }} p */
const Raisons = ({ z }) => { const l = [...z.securite.raisons].sort((a, b) => ["SAFE", "CAUTION", "INSUFFICIENT_DATA", "DANGER"].indexOf(b.etat) - ["SAFE", "CAUTION", "INSUFFICIENT_DATA", "DANGER"].indexOf(a.etat));
  return l.length ? <ul className="list">{l.slice(0, 4).map((r, i) => <li key={i} className="meta"><Icon name={r.etat === "DANGER" ? "stop" : "warn"} size={14} /> {r.texte}</li>)}</ul> : null; };

/** Carte d'une zone (prototype HomeBateau). @param {{ z: any, rang?: number }} p */
/** Espèces que tu ajoutes (lieu noir, P12-Q4 n° 20, Félix, 2 janv. 2027, 11 h 01), gardées sur cet appareil. */
export const CLE_ESPECES = "spumy:v3:bateau:especes-ajoutees";
/** @returns {string[]} */
const lireAjoutees = () => { try { const x = JSON.parse(lire(CLE_ESPECES) ?? "[]"); return Array.isArray(x) ? x.filter((v) => typeof v === "string" && /^[a-z-]{2,30}$/.test(v)) : []; } catch { return []; } };

/** @param {{ z: any, rang?: number }} p */
function Zone({ z, rang }) {
  return (
    <article className="rc rc-bateau" data-zone={z.id}>
      <div className="rc-body" style={{ paddingTop: 14 }}>
        <div className="row between"><span className="row">{rang != null && <span className="rank">{rang}</span>}<span className="rc-name">{z.nom}</span></span><Statut s={A.securite(z.etat ?? "INSUFFICIENT_DATA")} /></div>
        {z.tempsMin != null && <span className="rc-meta num">au moins {z.tempsMin} min de route à ta vitesse</span>}
        <Raisons z={z} />
        {z.especes.map((/** @type {any} */ e) => <Espece key={e.id} e={e} />)}
        <LeurresNonDocumentes especes={z.especes} />
        {z.nonProposees.length > 0 && <p className="meta">Non proposées : {z.nonProposees.map((/** @type {any} */ x) => `${x.nom} (${x.raison})`).join(" ; ")}</p>}
      </div>
    </article>
  );
}

/** Écran « Sortir aujourd'hui ? » (#bateau). @param {{ maintenantMs?: number }} p */
export function Bateau({ maintenantMs }) {
  const [profil, setProfil] = useState(lireProfil), [sortie, setSortie] = useState(/** @type {any} */ (null)), [meteo, setMeteo] = useState(/** @type {any} */ (null));
  const v2 = useMemo(() => reprendreV2(lire, { sanitizeBoatSpot, sanitizeTrip }), []);
  // Zones de raz (Félix, 2 janv. 2027, 10 h 50) : tes marques marquées « raz » dans leur fiche ; la sécurité (SEC_RAZ) et les espèces les lisent.
  const zones = useMemo(() => avecRaz(v2.zones, lireMarquesRaz(lire(CLE_RAZ))), [v2.zones]);
  const [ajoutees, setAjoutees] = useState(lireAjoutees);
  const ajouter = (/** @type {string} */ id, /** @type {boolean} */ oui = true) => { const l = [...new Set([...ajoutees, id])].filter((x) => oui || x !== id).sort(); try { localStorage.setItem(CLE_ESPECES, JSON.stringify(l)); } catch { /* gardé pour cet écran seulement */ } setAjoutees(l); };
  // Écran laissé ouvert : relu toutes les cinq minutes et au retour sur l'onglet ; au-delà de 12 h, la prévision est dite ancienne et la
  // sécurité passe « à vérifier » (le moteur lit l'âge, PT9-01).
  const [, setTic] = useState(0);
  useEffect(() => { const f = () => setTic((n) => n + 1), t = setInterval(f, 5 * 6e4); document.addEventListener("visibilitychange", f); return () => { clearInterval(t); document.removeEventListener("visibilitychange", f); }; }, []);
  // Jour de la sortie (écart d'écran n° 3, prototype validé) : aujourd'hui, demain (échéance d'un jour : Confiance abaissée par le moteur) ou
  // les 7 jours (un verdict par jour, même créneau). La prévision lue couvre 8 jours (PERIODE) ; au-delà, rien n'est inventé.
  const [jour, setJour] = useState("aujourdhui");
  const maintenant = maintenantMs ?? Date.now(), aujourdhui = /** @type {string} */ (dateLocale(maintenant)), dateISO = jour === "demain" ? jourPlus(aujourdhui, 1) : aujourdhui;
  useEffect(() => { if (sortie && !meteo) lireMeteo(zones).then(setMeteo); }, [sortie, meteo, zones]);
  const valider = (/** @type {any} */ s) => {
    if (s.saisie?.enregistrer && bateauValide(s.saisie)) { const p = { categorie: s.saisie.categorie, armement: s.saisie.armement, port: s.saisie.port, vitesseNoeuds: s.saisie.vitesseNoeuds, tempsMaxMin: s.saisie.tempsMaxMin }; if (garderProfil(p)) setProfil(p); }
    setSortie(s); setMeteo(null);
  };
  // Revue R3 : sans bateau choisi aussi, le mode actuel (marques, sorties, modèle, export) reste à un toucher, jamais derrière la saisie.
  const prof = sortie ? (sortie.choix === "profil" ? profil : sortie.saisie) : null;
  const haut = <HautOffshore depart={prof?.port ? portTexte(prof.port) : null} changerDepart={sortie ? () => setSortie(null) : null} jour={jour} setJour={setJour} />;
  if (!sortie) return <div className="screen flush home-bateau-v3">{haut}<ChoixBateau profil={profil} valider={valider} />
    <p className="lien-v2-choix-b6"><a className="btn ghost lien-v2-b6" href="../index.html">Gérer tes marques et tes sorties, ton modèle, l'export (mode Offshore actuel)</a></p></div>;
  if (!meteo) return <div className="screen flush home-bateau-v3">{haut}<div className="screen" aria-busy="true"><p role="status">Lecture de la météo et de la mer…</p><div className="skel" style={{ height: 240 }} /></div></div>;
  /** Verdict d'un jour (n jours après aujourd'hui), même créneau, même bateau. @param {string} d @param {number} n */
  const evaluer = (d, n) => { const debutMs = instantLocal(d, sortie.debutH), finMs = instantLocal(d, sortie.finH);
    return evaluerSortie({ profil: prof, saisie: sortie.choix === "saisie" ? sortie.saisie : null, zones, joursAvant: n, contexte: { especesPrises: v2.especesPrises, especesAjoutees: ajoutees },
      creneauDe: (z) => { const i = zones.findIndex((x) => x.id === z.id), c = creneauDe({ prevision: meteo.prevision[i] ?? null, marine: meteo.marine[i] ?? null, debutMs, finMs, recueMs: meteo.recueMs, maintenantMs: maintenant, profondeurM: z.profondeurM });
        const sol = soleilDuCreneau(d, z.lat, z.lon, sortie.debutH, sortie.finH);
        // Courant, coefficient et BMS : non lus par l'application (aucune source sûre) : inconnus, jamais supposés favorables. Raz : celui de la zone
        // (ton marquage) ; dans un raz, courant et renverse inconnus → SEC_RAZ « à vérifier, passer à l'étale ».
        return { ...c, lumiere: sol.lumiere, retourApresCoucher: sol.retourApresCoucher, courant: null, coefficient: null, raz: /** @type {any} */ (z).raz === true, bmsEnCours: null }; } }); };
  const r = evaluer(dateISO, jour === "demain" ? 1 : 0);
  const titre = r.verdict ? `${VERDICTS[/** @type {keyof typeof VERDICTS} */ (r.verdict)]} : ${hhmm(sortie.debutH)}–${hhmm(sortie.finH)}` : "Aucun verdict sans bateau";
  // Raison du verdict, du même niveau que lui (jamais celle d'une zone écartée sous « Sortie possible ») : « à vérifier » → la première raison
  // des zones à vérifier ; « non recommandée » → la première raison de danger ; « possible » → aucune alerte connue sur la zone n° 1.
  const pire = r.verdict === "a-verifier" ? r.aVerifier.flatMap((z) => z.securite.raisons).find((x) => x.etat !== "SAFE")
    : r.verdict === "non-recommandee" ? r.nonRecommandees.flatMap((z) => z.securite.raisons).find((x) => x.etat === "DANGER")
      : r.verdict === "possible" ? { texte: `aucune alerte connue sur « ${r.sures[0]?.nom} » ; vérifie sur place` } : null;
  const semaine = jour === "semaine" ? Array.from({ length: 7 }, (_, n) => { const d = jourPlus(aujourdhui, n); return { d, n, r: evaluer(d, n) }; }) : null;
  return (
    <div className="screen flush home-bateau-v3" data-verdict={r.verdict ?? ""} data-jour={jour}>{haut}<div className="screen">
      <section className="card verdict-bateau-v3" aria-labelledby="t-verdict"><h1 id="t-verdict">{semaine ? `Aujourd'hui · ${titre}` : jour === "demain" ? `Demain · ${titre}` : titre}</h1>
        {pire && <p className="meta raison-verdict-v3">{pire.texte[0].toUpperCase() + pire.texte.slice(1)}</p>}
        {etatPrevision(meteo.recueMs, maintenant).etat === "ancienne" && <p className="rule6 alerte6 ancienne-v3" role="status"><Icon name="warn" size={16} /> Prévision ancienne (reçue à {A.heure(meteo.recueMs)}) : sécurité « à vérifier ». <button className="btn small" onClick={() => setMeteo(null)}>Actualiser</button></p>}
        <p className="meta">{meteo.recueMs ? `${SOURCES.vent} ; ${SOURCES.vagues}, reçues à ${A.heure(meteo.recueMs)}` : `Météo indisponible (${meteo.erreur ?? "aucune zone"}) : sécurité « à vérifier »`} · bateau {r.bateau?.origine === "saisie" ? "saisi pour cette sortie" : "de Profil"}</p>
      </section>
      {semaine && <SemaineBateau semaine={semaine} creneau={`${hhmm(sortie.debutH)}–${hhmm(sortie.finH)}`} source={meteo.recueMs ? `${SOURCES.vent} ; ${SOURCES.vagues}, reçues à ${A.heure(meteo.recueMs)}` : `Météo indisponible : sécurité « à vérifier »`} />}
      {v2.zones.length === 0 && <section className="card" role="status"><b>Aucun spot bateau</b><p className="meta"><a href="#bateau-carte">Ajoute ta première marque</a> : elle apparaîtra ici.</p></section>}
      {r.sures.length + r.aVerifier.length > 0 && <section className="sect" aria-labelledby="h-zones"><div><h2 className="sect-h" id="h-zones">{semaine ? "Aujourd'hui : où aller" : "Où aller"}</h2><p className="sect-sub">Tes marques, classées par la meilleure espèce ouverte</p></div>
        <div className="cards2">{r.sures.map((z, i) => <Zone key={z.id} z={z} rang={i + 1} />)}{r.aVerifier.map((z) => <Zone key={z.id} z={z} />)}</div></section>}
      <EspecesAjoutees zones={[...r.sures, ...r.aVerifier, ...r.plusLoin, ...r.tempsInconnu, ...r.sansNote]} ajoutees={ajoutees} ajouter={ajouter} />
      {r.plusLoin.length > 0 && <section className="sect" aria-labelledby="h-loin"><h2 className="sect-h" id="h-loin">Plus loin</h2><div className="cards2">{r.plusLoin.map((z) => <Zone key={z.id} z={z} />)}</div></section>}
      {r.tempsInconnu.length + r.sansNote.length > 0 && <section className="sect" aria-labelledby="h-autres"><h2 className="sect-h" id="h-autres">Sans note ou sans temps de route</h2><div className="cards2">{[...r.tempsInconnu, ...r.sansNote].map((z) => <Zone key={z.id} z={z} />)}</div></section>}
      {r.nonRecommandees.length > 0 && <section className="sect" aria-labelledby="h-nr"><h2 className="sect-h" id="h-nr">Non recommandées</h2><ul className="list">{r.nonRecommandees.map((z) => <li key={z.id} className="lrow" data-zone={z.id}><span><b>{z.nom}</b><br /><span className="meta">{z.securite.raisons.filter((/** @type {any} */ x) => x.etat === "DANGER").map((/** @type {any} */ x) => x.texte).join(" ; ")}</span></span></li>)}</ul></section>}
      <section className="sect" aria-labelledby="h-secu"><h2 className="sect-h" id="h-secu">Avant de larguer</h2><div className="card"><ul className="list">{r.rappels.map((x) => <li key={x} className="meta">{x[0].toUpperCase() + x.slice(1)}</li>)}</ul></div>
        <button className="btn" onClick={() => setSortie(null)}>Changer de bateau</button>
        <a className="btn ghost" href="#bateau-meteo">Voir la mer heure par heure</a>
        <a className="btn ghost" href="#bateau-carte">Tes marques sur la carte</a>
        {/* Ajouter une marque (B4) et noter une sortie (B5) : dans la V3 (Carte et fiche de zone, P12-Q8, Félix, 2 janv. 2027) ; le mode actuel garde son modèle et son export. */}
        <a className="btn ghost lien-v2-b6" href="../index.html">Gérer tes marques et tes sorties, ton modèle, l'export (mode Offshore actuel)</a></section>
    </div></div>
  );
}

/**
 * Espèces proposées seulement si tu les ajoutes (lieu noir, P12-Q4 n° 20) : un seul choix pour toutes tes marques, réversible. Bouton seulement pour
 * une espèce retenue pour ce motif (`motif: "a-ajouter"`), jamais pour une espèce fermée par la réglementation (revue de la session 10).
 * @param {{ zones: any[], ajoutees: string[], ajouter: (id: string, oui?: boolean) => void }} p
 */
function EspecesAjoutees({ zones, ajoutees, ajouter }) {
  const aAjouter = [...new Map(zones.flatMap((z) => z.nonProposees).filter((/** @type {any} */ x) => x.motif === "a-ajouter").map((/** @type {any} */ x) => [x.id, x.nom])).entries()];
  const noms = /** @type {Record<string, string>} */ ({ "lieu-noir": "lieu noir" });
  if (!aAjouter.length && !ajoutees.length) return null;
  return (
    <section className="sect especes-ajout-v3" aria-labelledby="h-esp-aj"><h2 className="sect-h" id="h-esp-aj">Espèces à ajouter</h2>
      <p className="meta">Proposées seulement si tes sorties en ont pris, ou si tu les ajoutes ; le choix vaut pour toutes tes marques.</p>
      {aAjouter.map(([id, nom]) => <button key={id} className="btn ghost ajout-espece-v3" data-ajout={id} onClick={() => ajouter(id)}>Ajouter : {nom}</button>)}
      {ajoutees.map((id) => <button key={id} className="btn ghost retrait-espece-v3" data-retrait={id} onClick={() => ajouter(id, false)}>Retirer : {noms[id] ?? id} (ajouté par toi)</button>)}
    </section>
  );
}

/** « Confiance 62/100 — moyenne » (le mot nommé : le nombre seul se confondrait avec la Favorabilité). @param {any} c */
const confianceTexte = (c) => { const t = A.confiance(c).texte; return t.startsWith("Confiance") ? t : `Confiance ${t}`; };
/** Port du bateau, lisible : « 48,38° N, 4,49° O ». @param {{ lat: number, lon: number }} p */
const portTexte = (p) => `${A.nombre(Math.abs(p.lat), 2)}° ${p.lat >= 0 ? "N" : "S"}, ${A.nombre(Math.abs(p.lon), 2)}° ${p.lon >= 0 ? "E" : "O"}`;

/**
 * Vue « 7 jours » du BATEAU (écart d'écran n° 3 ; comme la vue 7 jours du BORD, C-04) : pour chaque jour, le verdict de sécurité du même
 * créneau, sa raison quand il n'est pas « possible », et, s'il existe, la meilleure zone sûre avec sa Favorabilité et sa Confiance (qui baisse
 * avec l'échéance) ; la sécurité d'abord, jamais compensée ; sources et heure de réception en tête (PF-02). Revue croisée de la session 9.
 * @param {{ semaine: { d: string, n: number, r: any }[], creneau: string, source: string }} p
 */
function SemaineBateau({ semaine, creneau, source }) {
  return (
    <section className="sect semaine-b6" aria-labelledby="h-sem-b"><div><h2 className="sect-h" id="h-sem-b">7 jours</h2>
      <p className="sect-sub">Le verdict de chaque jour pour le créneau {creneau}, avec ce bateau ; la prévision s'affine en approchant du jour.</p>
      <p className="meta">{source}</p></div>
      <ul className="list semaine-v3">{semaine.map(({ d, n, r }) => {
        const z = r.sures[0] ?? null, best = z ? z.especes.find((/** @type {any} */ e) => e.min != null) ?? null : null;
        const raison = r.verdict === "a-verifier" ? r.aVerifier.flatMap((/** @type {any} */ x) => x.securite.raisons).find((/** @type {any} */ x) => x.etat !== "SAFE")
          : r.verdict === "non-recommandee" ? r.nonRecommandees.flatMap((/** @type {any} */ x) => x.securite.raisons).find((/** @type {any} */ x) => x.etat === "DANGER") : null;
        const fav = best ? A.favorabilite(best.nombre != null ? { niveau: "nombre", valeur: best.nombre } : { niveau: "fourchette", bas: best.min, haut: best.max }) : null;
        return (
          <li key={d} className="card jour-v3" data-jour-b={d} data-verdict={r.verdict ?? ""}><span className="jour-t"><b>{n === 0 ? "Aujourd'hui" : n === 1 ? "Demain" : dateLongue(d)[0].toUpperCase() + dateLongue(d).slice(1)}</b></span>
            <span>{r.verdict ? VERDICTS[/** @type {keyof typeof VERDICTS} */ (r.verdict)] : "Aucun verdict"}{raison ? ` : ${raison.texte}` : ""}{z ? <> · {z.nom}{best && fav ? ` · ${best.nom}, Favorabilité ${fav.texte}, ${confianceTexte(best.confiance)}` : ""}</> : ""}</span>
          </li>
        );
      })}</ul>
    </section>
  );
}
