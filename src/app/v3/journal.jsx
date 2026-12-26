// V3, phase 10 — onglet Journal, « Mes données » et rubrique « D'après tes sorties » (P7, P8, P9, P12 ; JRN-01 à JRN-06 ;
// PRV-04). Mise en page du prototype validé (misc.jsx Journal, QuickAdd) : sortie en cours avec son chrono, saisie en trois
// gestes, notes de SPUMY face aux sorties, liste et export. Le bilan est demandé, jamais supposé ; une sortie sans bilan
// n'est jamais une bredouille. Chaque enregistrement réussi ou refusé est dit à l'écran.
import { formateurDate } from "../../core/formateur.js";
import { useEffect, useRef, useState } from "react";
import * as A from "../presentation/index.js";
import { Icon } from "./icones.jsx";
import * as J from "./journal.js";
import { oublierMeteo } from "./meteo-cache.js";
import { effacerPositions } from "./positions.js";
import { garderPhoto, lirePhoto, toutEffacer } from "./journal-stock.js";

const JOUR = formateurDate("fr-FR", { timeZone: "Europe/Paris", weekday: "short", day: "numeric", month: "short" });
const ANNEE = formateurDate("fr-FR", { timeZone: "Europe/Paris", day: "numeric", month: "short", year: "numeric" });
const date = (/** @type {string} */ iso, /** @type {number} */ ms) => (ms - Date.parse(iso) > 300 * 864e5 ? ANNEE : JOUR).format(new Date(iso));
const chrono = (/** @type {number} */ min) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(Math.floor(min % 60)).padStart(2, "0")}`;
const heures = (/** @type {number} */ min) => `${A.nombre(min / 60, 1)} h`;
const s_ = (/** @type {number} */ n, /** @type {string} */ mot) => `${n} ${mot}${n > 1 ? "s" : ""}`;

/** Bilan (au Stop, ou plus tard) : 0 à 5 en un geste, un autre nombre, ou « je ne sais pas ». Aucune valeur présélectionnée. */
function Bilan({ s, agir, fermer }) {
  const [autre, setAutre] = useState("");
  const notes = s.prises.filter((/** @type {J.Prise} */ p) => p.espece === "bar").length;
  const dire = (/** @type {number | null} */ n) => { agir((e, ms) => J.bilan(e, s.id, n, ms), n !== null && n < notes ? `${s_(notes, "bar")} déjà noté${notes > 1 ? "s" : ""} dans cette sortie : elle compte ${notes}. Retire une prise notée par erreur dans « Corriger ».` : n === null ? "Résultat inconnu : tu pourras le compléter plus tard." : n === 0 ? "Bredouille enregistrée." : `${s_(n, "bar")} enregistré${n > 1 ? "s" : ""}.`); fermer?.(); };
  return (
    <div className="bilan-v3" role="group" aria-labelledby={`bil-${s.id}`}>
      <b id={`bil-${s.id}`}>Combien de bars ?</b>
      <div className="row">{[0, 1, 2, 3, 4, 5].map((n) => <button key={n} className="btn num" aria-label={n === 0 ? "0, bredouille" : s_(n, "bar")} onClick={() => dire(n)}>{n}</button>)}</div>
      <form onSubmit={(e) => { e.preventDefault(); const n = Number(autre); if (autre !== "" && Number.isInteger(n) && n >= 0 && n <= 200) dire(n); }}>
        <label className="grow"><span className="vh">Autre nombre de bars</span><input className="champ-v3 num" inputMode="numeric" value={autre} placeholder="Autre nombre" onChange={(e) => setAutre(e.target.value.replace(/\D/g, ""))} /></label>
        <button className="btn" type="submit">Valider</button></form>
      <button className="btn ghost" onClick={() => dire(null)}>Je ne sais pas</button>
    </div>
  );
}

/** Choix d'un fichier : notre bouton en français, à la ligne si le texte est agrandi ; celui du navigateur suit sa langue et se coupait (CT-50). */
function Fichier({ dit, aide = "", bouton, accept, lire }) {
  return (
    <label className="fichier-v3"><span>{dit}{aide && <><br /><span className="meta">{aide}</span></>}</span><span className="btn">{bouton}</span>
      <input type="file" className="vh" accept={accept} aria-label={`${dit} : ${bouton.toLowerCase()}`} onChange={(e) => { lire(e.target.files?.[0]); e.target.value = ""; }} /></label>);
}
/** Prise : tout est facultatif ; l'espèce est le bar sauf mention contraire. */
function FormePrise({ s, agir, fermer }) {
  const [taille, setTaille] = useState(""), [leurre, setLeurre] = useState(""), [espece, setEspece] = useState("bar"), [photo, setPhoto] = useState(/** @type {File | null} */ (null)), [occupe, setOccupe] = useState(false);
  const garder = async () => {
    setOccupe(true); let id = null, dit = "Prise enregistrée sur cet appareil.";
    if (photo) { try { id = await garderPhoto(photo); } catch { dit = "Prise enregistrée sans sa photo : mémoire pleine ou image illisible."; } }
    const cm = Number(taille.replace(",", "."));
    agir((e, ms) => J.ajouterPrise(e, s?.id ?? null, { espece, tailleCm: taille && cm > 0 && cm < 150 ? cm : null, leurre: leurre.trim().slice(0, 80), photo: id }, ms), dit); fermer();
  };
  return (
    <form className="forme-v3" onSubmit={(e) => { e.preventDefault(); garder(); }}>
      <label>Espèce<select value={espece} onChange={(e) => setEspece(e.target.value)}><option value="bar">Bar</option><option value="autre">Autre espèce</option></select></label>
      <label>Taille (cm), facultatif<input className="champ-v3 num" inputMode="decimal" value={taille} onChange={(e) => setTaille(e.target.value)} /></label>
      <label>Leurre, facultatif<input className="champ-v3" value={leurre} maxLength={80} onChange={(e) => setLeurre(e.target.value)} /></label>
      <Fichier dit={photo ? `Photo choisie : ${photo.name}` : "Photo, facultative (elle reste sur l'appareil)"} bouton={photo ? "Changer la photo" : "Choisir une photo"} accept="image/*" lire={(f) => setPhoto(f ?? null)} />
      <div className="row"><button className="btn primary grow" type="submit" disabled={occupe}>Enregistrer la prise</button><button className="btn" type="button" onClick={fermer}>Annuler</button></div>
    </form>
  );
}

/** Choix du lieu : les spots proches d'abord, puis tous ; « Autre endroit » possible. */
function ChoixSpot({ spots, valeur, changer }) {
  return <label className="grow">Où ?<select className="sel-spot" value={valeur} onChange={(e) => changer(e.target.value)}>{spots.map((/** @type {any} */ x) => <option key={x.id} value={x.id}>{x.nom}</option>)}<option value="">Autre endroit</option></select></label>;
}

/** Sortie passée : date, heures de début et de fin, bilan ; la prévision archivée du jour est demandée (T-JRN-05). */
function FormePassee({ spots, spotDefaut, aujourdhui, passee, agir, fermer, enLigne }) {
  const [spot, setSpot] = useState(spotDefaut), [jour, setJour] = useState(""), [de, setDe] = useState(""), [a, setA] = useState(""), [n, setN] = useState(""), [sais, setSais] = useState(true), [err, setErr] = useState(""), [occupe, setOccupe] = useState(false);
  const garder = async () => {
    const d = J.instantParis(jour, de), f0 = J.instantParis(jour, a), f = d != null && f0 != null && f0 <= d ? f0 + 864e5 : f0;
    if (d == null || f == null) { setErr("Indique la date, l'heure de début et l'heure de fin."); return; }
    if (f > Date.now()) { setErr("La fin est dans le futur : vérifie la date et les heures."); return; }
    if (sais && n === "") { setErr("Indique le nombre de bars, 0 compris, ou coche « Je ne sais pas »."); return; }
    setOccupe(true);
    const x = spot ? await passee(spot, d) : null, zone = spots.find((/** @type {any} */ q) => q.id === spot)?.nom ?? "Autre endroit";
    agir((e, ms) => J.saisirPassee(e, { spotId: spot || null, zone, debut: new Date(d).toISOString(), fin: new Date(f).toISOString(), nombre: sais ? Number(n) : null, instantane: x?.instantane ?? null, prevues: x?.prevues ?? null }, ms),
      x?.prevues ? "Sortie enregistrée, avec la prévision archivée de ce jour-là." : "Sortie enregistrée ; sans prévision archivée, elle compte à part."); fermer();
  };
  return (
    <form className="forme-v3 card" aria-label="Noter une sortie passée" onSubmit={(e) => { e.preventDefault(); garder(); }}>
      <b>Sortie passée</b>
      <ChoixSpot spots={spots} valeur={spot} changer={setSpot} />
      <label>Date<input className="champ-v3" type="date" max={aujourdhui} value={jour} onChange={(e) => setJour(e.target.value)} /></label>
      <div className="row"><label className="grow">Début<input className="champ-v3" type="time" value={de} onChange={(e) => setDe(e.target.value)} /></label><label className="grow">Fin<input className="champ-v3" type="time" value={a} onChange={(e) => setA(e.target.value)} /></label></div>
      {sais && <label>Nombre de bars (0 : bredouille)<input className="champ-v3 num" inputMode="numeric" value={n} onChange={(e) => setN(e.target.value.replace(/\D/g, "").slice(0, 3))} /></label>}
      <label className="lrow"><span>Je ne sais pas</span><input type="checkbox" checked={!sais} onChange={(e) => setSais(!e.target.checked)} /></label>
      {err && <p role="alert" className="card zone-verify">{err}</p>}
      {!enLigne && <p className="meta">Hors ligne : la prévision archivée ne peut pas être lue ; la sortie sera gardée et comptera à part.</p>}
      <div className="row"><button className="btn primary grow" type="submit" disabled={occupe}>{occupe ? "Enregistrement…" : "Enregistrer sur cet appareil"}</button><button className="btn" type="button" onClick={fermer}>Annuler</button></div>
    </form>
  );
}

/** Carte de la sortie en cours (Journal) : chrono sans les pauses, prise, pause, fin. */
function EnCours({ s, agir, terminee }) {
  const [ms, setMs] = useState(() => Date.now()), [prise, setPrise] = useState(false), pause = J.enPause(s);
  useEffect(() => { const i = setInterval(() => setMs(Date.now()), 1000 * 10); return () => clearInterval(i); }, []);
  return (
    <section className="card encours-v3" aria-labelledby="enc">
      <div className="row between"><b id="enc">{pause ? "En pause" : "Sortie en cours"} · {s.zone || "Autre endroit"}</b><span className="num chrono-v3" aria-label={`Durée : ${chrono(J.dureeMin(s, ms))}, pauses exclues`}>{chrono(J.dureeMin(s, ms))}</span></div>
      <span className="meta">Depuis {A.heure(s.debut)}{s.prises.length ? ` · ${s_(s.prises.length, "prise")}` : ""}{s.instantane?.favorabiliteAffichee != null ? ` · note au départ : ${s.instantane.favorabiliteAffichee}/100` : ""}</span>
      {prise ? <FormePrise s={s} agir={agir} fermer={() => setPrise(false)} /> : <div className="row"><button className="btn primary grow" onClick={() => setPrise(true)}><Icon name="plus" size={18} />Ajouter une prise</button>
        <button className="btn" onClick={() => { agir((e, t) => J.arreter(e, s.id, t), "Sortie terminée : dis combien de bars."); terminee(s.id); }}>Terminer</button></div>}
      <button className="btn ghost" onClick={() => { agir((e, t) => J.basculerPause(e, s.id, t), pause ? "Reprise." : "En pause : le temps ne compte plus."); setMs(Date.now()); }}>{pause ? "Reprendre" : "Pause"}</button>
    </section>
  );
}

/** Les notes de SPUMY face aux sorties (JRN-06, AE-05) : des comptes ; aucune conclusion sous le seuil. */
function Face({ etat }) {
  const f = J.facesorties(etat);
  const manque = [f.manque.sorties && s_(f.manque.sorties, "sortie complète").replace("sortie complètes", "sorties complètes"), f.manque.avecPrise && `${f.manque.avecPrise} avec prise`, f.manque.bredouilles && s_(f.manque.bredouilles, "bredouille")].filter(Boolean);
  return (
    <section className="card face-v3" aria-labelledby="face"><h2 id="face" className="h3">Les notes de SPUMY face à tes sorties</h2>
      <p className="meta">Les journées bien notées étaient-elles vraiment les bonnes ? On compare la note du départ à ce que tu as pris par heure de pêche.</p>
      <p className="num">{s_(f.completes, "sortie")} qui compte{f.completes > 1 ? "nt" : ""} : {f.avecPrise} avec prise, {s_(f.bredouilles, "bredouille")}. Sans bilan : {f.sansBilan}. Autres, comptées à part : {Math.max(0, f.horsCompte - f.sansBilan)}.</p>
      {f.completes > 0 && <table className="cmp"><thead><tr><th scope="col">Note au départ</th><th scope="col">Sorties</th><th scope="col">Bars par heure</th></tr></thead>
        <tbody>{f.classes.map((c) => <tr key={c.de}><th scope="row" className="num">{c.de} à {c.a}</th><td className="num">{c.sorties}</td><td className="num">{c.parHeure == null ? "—" : A.nombre(c.parHeure, 1)}</td></tr>)}</tbody></table>}
      {f.roc ? <p>Verdict : <b>{f.roc.verdict}</b>. <span className="meta num">Une sortie avec prise était mieux notée qu'une bredouille {Math.round(100 * f.roc.aire)} fois sur 100 (entre {Math.round(100 * f.roc.bas)} et {Math.round(100 * f.roc.haut)}, marge à 90 %), durée comprise.</span></p>
        : <p className="meta"><Icon name="info" size={16} /> Pas encore de conclusion : il manque {manque.join(", ")}. Une sortie sans bilan ne compte pas, et une bredouille ne compte que si tu la déclares.</p>}
    </section>
  );
}

function Photo({ id }) {
  const [src, setSrc] = useState(""), [ko, setKo] = useState(false);
  useEffect(() => { let u = ""; lirePhoto(id).then((b) => { if (b) { u = URL.createObjectURL(b); setSrc(u); } else setKo(true); }).catch(() => setKo(true)); return () => { if (u) URL.revokeObjectURL(u); }; }, [id]);
  return ko ? <span className="meta">Photo absente de cet appareil.</span> : src ? <img className="photo-v3" src={src} alt="Photo de la prise" /> : null;
}

/** Une sortie de la liste : état en mots, effort, note du départ ; complétée ou corrigée sur place. */
function Ligne({ s, moi, agir, ouverte, ouvrir, ms, spots }) {
  const raison = s.importeDe ? null : J.horsApprentissage(s, moi), incertain = s.issue === "resultat_inconnu" || s.issue === "incomplete", court = s.effortMin != null && s.effortMin < J.EFFORT_COURT_MIN;
  const [notes, setNotes] = useState(s.notes), [prise, setPrise] = useState(false);
  return (
    <li className="card sortie-v3" data-issue={s.issue}>
      <div className="row between"><b>{date(s.debut, ms)} · {s.zone || "Autre endroit"}</b><span className={`badge ${s.issue === "capture" ? "dark" : incertain ? "verify" : "neutre"}`}>{J.LIBELLES[/** @type {J.Issue} */ (s.issue)]}</span></div>
      <span className="meta num">{[s.mode === "BATEAU" ? "En bateau" : null, s.nombre != null ? s_(s.nombre, s.mode === "BATEAU" ? "prise" : "bar") : s.prises.length ? s_(s.prises.length, "prise") : null, s.effortMin != null ? heures(s.effortMin) : "durée inconnue", s.nombre != null && s.effortMin ? `${A.nombre(s.nombre / (s.effortMin / 60), 1)} par heure` : null].filter(Boolean).join(" · ")}</span>
      {s.importeDe && <span className="meta">D'après les sorties de {s.importeDe}, sans effet sur tes notes</span>}
      {s.instantane?.favorabiliteAffichee != null && <span className="meta">Note de SPUMY {s.instantane.origine === "archive" ? "d'après la prévision archivée" : "au départ"} : <b className="num">{s.instantane.favorabiliteAffichee}/100</b></span>}
      {s.prises.length > 0 && <ul className="list meta">{s.prises.map((/** @type {J.Prise} */ p) => <li key={p.id}>{p.espece === "bar" ? "Bar" : "Autre espèce"}{p.tailleCm ? `, ${A.nombre(p.tailleCm, p.tailleCm % 1 ? 1 : 0)} cm` : ""}{p.leurre ? `, ${p.leurre}` : ""}{ouverte && p.photo && <Photo id={p.photo} />}{ouverte && !s.importeDe && s.mode === "BORD" && <> <button className="btn small" onClick={() => agir((e, t) => J.retirerPrise(e, s.id, p.id, t), "Prise retirée.")}>Retirer cette prise</button></>}</li>)}</ul>}
      {court && s.bilanConfirme && <span className="meta">Sortie de moins de 15 minutes : vérifie que la durée est juste.</span>}
      {s.aSauvegarder && !s.importeDe && <span className="meta">À sauvegarder : gardée sur cet appareil seulement</span>}
      {!s.importeDe && s.mode === "BORD" && (incertain && s.fin && !ouverte ? <Bilan s={s} agir={agir} /> : null)}
      {!s.importeDe && s.mode === "BORD" && <button className="btn small ghost" aria-expanded={ouverte} onClick={() => ouvrir(ouverte ? null : s.id)}>{ouverte ? "Fermer" : "Corriger"}</button>}
      {ouverte && (
        <div className="forme-v3">
          <Bilan s={s} agir={agir} />
          {prise ? <FormePrise s={s} agir={agir} fermer={() => setPrise(false)} /> : <button className="btn" onClick={() => setPrise(true)}>Ajouter une prise</button>}
          <ChoixSpot spots={s.spotId && !spots.some((/** @type {any} */ x) => x.id === s.spotId) ? [{ id: s.spotId, nom: s.zone || s.spotId }, ...spots] : spots} valeur={s.spotId ?? ""} changer={(/** @type {string} */ id) => agir((e, t) => J.corriger(e, s.id, { spotId: id || null, zone: spots.find((/** @type {any} */ x) => x.id === id)?.nom ?? "Autre endroit" }, t), "Lieu corrigé.")} />
          <label>Note<textarea className="champ-v3" rows={3} value={notes} maxLength={600} onChange={(e) => setNotes(e.target.value)} onBlur={() => { if (notes !== s.notes) agir((e, t) => J.corriger(e, s.id, { notes }, t), "Note enregistrée."); }} /></label>
          <label className="lrow"><span>Sortie dérangée (baigneurs, bateau, panne) : elle ne compte pas pour la note</span><input type="checkbox" checked={s.derangement} onChange={(e) => agir((x, t) => J.corriger(x, s.id, { derangement: e.target.checked }, t), "Enregistré.")} /></label>
          {s.issue !== "annulee" && <button className="btn" onClick={() => agir((e, t) => J.corriger(e, s.id, { issue: "annulee" }, t), "Sortie annulée : gardée, sans effet sur les notes.")}>Annuler cette sortie</button>}
          {raison && <p className="meta">Sans effet sur la note du spot : {raison}.</p>}
        </div>)}
    </li>
  );
}

/**
 * Export du journal : la même action dans le Journal et dans Profil (D-15, AC-P12-01). Deux fichiers, deux usages (CT-06) : la sauvegarde
 * est complète, positions de tes spots comprises ; le fichier à partager les retire, sauf choix contraire (06 § 7, PF-16).
 */
export function Exporter({ etat }) {
  const [sans, setSans] = useState(true), [dit, setDit] = useState("");
  const go = (/** @type {boolean} */ sansCoordonnees, /** @type {string} */ nom) => {
    const ms = Date.now(), u = URL.createObjectURL(new Blob([JSON.stringify(J.exporter(etat, { sansCoordonnees }, ms), null, 1)], { type: "application/json" })), a = document.createElement("a");
    a.href = u; a.download = `spumy-${nom}-${new Date(ms).toISOString().slice(0, 10)}.json`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 1e4);
    setDit(`${nom === "sauvegarde" ? "Sauvegarde prête" : "Fichier à partager prêt"} : ${s_(etat.sorties.length, "sortie")}${etat.spots.length ? `, ${s_(etat.spots.length, "spot")} ajouté${etat.spots.length > 1 ? "s" : ""}${sansCoordonnees ? " sans leur position" : ""}` : ""}. Les photos restent sur l'appareil.`);
  };
  return (
    <div className="export-v3">
      <button className="btn" onClick={() => go(false, "sauvegarde")}>Sauvegarder mon journal</button>
      <span className="meta">Fichier complet, pour toi : il contient la position de tes spots. Garde-le en lieu privé ; importe-le pour tout retrouver.</span>
      <label className="lrow"><span>Retirer les coordonnées de mes spots personnels</span><input type="checkbox" checked={sans} onChange={(e) => setSans(e.target.checked)} /></label>
      <button className="btn" onClick={() => go(sans, "journal")}>Exporter pour partager</button>
      {dit && <p className="meta" role="status">{dit}</p>}
    </div>
  );
}

/** Profil, Mes données (P12, T-EXP-02) : export, import, effacement confirmé dans la page, l'action prudente en premier. */
export function MesDonnees({ etat, agir, recharger }) {
  const [confirme, setConfirme] = useState(false), [dit, setDit] = useState(""), prudent = useRef(/** @type {HTMLButtonElement | null} */ (null));
  useEffect(() => { if (confirme) prudent.current?.focus(); }, [confirme]);
  const [fichier, setFichier] = useState(/** @type {ReturnType<typeof J.lireExport> | null} */ (null)), question = useRef(/** @type {HTMLElement | null} */ (null));
  useEffect(() => { if (fichier) question.current?.focus(); }, [fichier]);
  const lire = async (/** @type {File | undefined} */ f) => {
    if (!f) return;
    try { const d = J.lireExport(await f.text()); if (J.aDemander(etat, d)) { setDit(""); setFichier(d); } else await importer(d, "moi"); } catch (e) { setDit(/** @type {Error} */ (e).message); }
  };
  const importer = async (/** @type {ReturnType<typeof J.lireExport>} */ d, /** @type {"moi" | "autre"} */ qui) => {
    let r = /** @type {any} */ (null); setFichier(null);
    if (!(await agir((e) => { r = J.importer(e, d, qui); return r.etat; }, ""))) return;
    const p = r.ajoutees > 1 ? "s" : "", perdus = r.sansPosition;
    setDit([`${s_(r.ajoutees, "sortie")} ajoutée${p}${r.autre ? `, à part, au nom de ${d.pecheur.nom || "l'autre pêcheur"} : tes notes ne changent pas` : ""}.`,
      d.ecartees ? `${s_(d.ecartees, "entrée")} illisible${d.ecartees > 1 ? "s" : ""}, non importée${d.ecartees > 1 ? "s" : ""}.` : "",
      perdus.length ? `Sans position dans ce fichier, donc non repris : ${perdus.join(", ")}. Ajoute-les de nouveau, ou importe ta sauvegarde complète.` : ""].filter(Boolean).join(" "));
  };
  if (!etat) return null;
  return (
    <section className="card donnees-v3" aria-labelledby="don"><b id="don">Mes données</b>
      <span className="meta">{s_(etat.sorties.length, "sortie")}, sur cet appareil seulement. Sauvegarde-le régulièrement.</span>
      <Exporter etat={etat} />
      <Fichier dit="Importer un export SPUMY" aide="Le tien complète ton journal ; celui d'un autre pêcheur reste à part." bouton="Choisir un fichier" accept="application/json,.json" lire={lire} />
      {fichier && (
        <div className="card forme-v3 qui-v3" role="group" aria-labelledby="qui-t"><b id="qui-t" tabIndex={-1} ref={question}>Ce fichier est-il ta propre sauvegarde ?</b>
          <p className="meta">{s_(fichier.sorties.length, "sortie")}, au nom de {fichier.pecheur.nom || "« sans nom »"}. Ta sauvegarde complète ton journal et compte dans tes notes ; le journal d'un autre reste à part.</p>
          <div className="row"><button className="btn grow" onClick={() => importer(fichier, "moi")}>Oui, c'est la mienne</button><button className="btn grow" onClick={() => importer(fichier, "autre")}>Non, celle d'un autre</button></div>
          <button className="btn ghost" onClick={() => setFichier(null)}>Ne rien importer</button></div>)}
      {!confirme ? <button className="btn ghost" onClick={() => setConfirme(true)}>Effacer mon journal</button> : (
        <div className="zone-danger" role="alertdialog" aria-labelledby="eff-t" aria-describedby="eff-d">
          <b id="eff-t">Effacer tout le journal de cet appareil ?</b>
          <p id="eff-d">{s_(etat.sorties.length, "sortie")}, leurs photos, tes spots ajoutés, tes ajustements et tes positions récentes. C'est définitif : fais d'abord une sauvegarde si tu veux les garder. Le journal de l'application actuelle, bateau compris, n'est pas touché ; il s'efface là-bas.</p>
          <div className="row"><button className="btn primary" ref={prudent} onClick={() => setConfirme(false)}>Garder mon journal</button>
            <button className="btn danger-v3" onClick={async () => { let ok = false; try { ok = await toutEffacer(); effacerPositions(); await oublierMeteo(); } catch { /* dit ci-dessous */ } setConfirme(false); await recharger(); setDit(ok ? "Journal effacé de cet appareil." : "L'effacement n'a pas abouti : réessaie."); }}>Tout effacer</button></div>
        </div>)}
      {dit && <p className="meta" role="status">{dit}</p>}
    </section>
  );
}

/** Profil, Ajustement des notes (P8, point 3) : chaque spot pêché, ce qui manque ou la part des sorties, les versions, la remise à zéro. */
export function Ajustements({ etat, noms, agir }) {
  const [sur, setSur] = useState(/** @type {string | null} */ (null)); // remise à zéro confirmée dans la page, prudence d'abord (C-58, CT-24)
  if (!etat) return null;
  const l = Object.entries(J.ajustements(etat));
  return (
    <section className="card" aria-labelledby="ajn"><b id="ajn">Ajustement des notes</b>
      <span className="meta">Dès 5 sorties complètes dont 2 avec prise sur un spot, sa note s'affine d'après tes sorties. Jamais la sécurité.</span>
      {l.length === 0 ? <span className="meta">Aucun spot n'a encore de sortie qui compte.</span> : <ul className="list">{l.map(([id, a]) => {
        const vs = etat.versionsAjustement.filter((/** @type {any} */ v) => v.spotId === id);
        return <li key={id} className="ajust-v3"><b>{noms[id] ?? id}</b><span className="meta">{a.etat === "theorique" ? manque(a) : `${s_(a.sorties, "sortie")} · note × ${A.nombre(a.multiplicateur, 2)} · environ ${Math.round(100 * a.part)} % du chiffre vient de tes sorties${a.limiteParBorne ? " · limité par la borne de prudence" : ""}`}</span>
          {vs.length > 0 && <details><summary>Versions ({vs.length})</summary><ul className="list meta">{vs.map((/** @type {any} */ v) => <li key={v.version} className="num">n° {v.version}, {ANNEE.format(new Date(v.at))} : {v.remiseAZero ? "remise à zéro" : `${s_(v.sorties, "sortie")}, × ${A.nombre(Math.min(1.25, Math.max(0.8, v.theta)), 2)}`}</li>)}</ul></details>}
          {a.etat !== "theorique" && (sur !== id ? <button className="btn small" aria-label={`Remettre à zéro ${noms[id] ?? "ce spot"}`} onClick={() => setSur(id)}>Remettre à zéro ce spot</button>
            : <div className="zone-danger" role="alertdialog" aria-labelledby="raz-t" aria-describedby="raz-d"><b id="raz-t">Remettre {noms[id] ?? "ce spot"} à zéro ?</b><p id="raz-d">Sa note redevient la note théorique. Tes sorties sont gardées, mais celles d'avant ne comptent plus pour ce spot.</p>
              <div className="row"><button className="btn primary" autoFocus onClick={() => setSur(null)}>Annuler</button><button className="btn danger-v3" onClick={() => { setSur(null); agir((e, t) => J.remettreAZero(e, id, t), `${noms[id] ?? "Ce spot"} : note théorique rétablie ; tes sorties sont gardées.`); }}>Remettre à zéro</button></div></div>)}</li>; })}</ul>}
    </section>
  );
}
/** Profil, statistiques personnelles (PRO-01) : des comptes de ton journal, sans onglet à part ni score. */
export function Statistiques({ etat, noms }) {
  if (!etat) return null;
  const l = etat.sorties.filter((/** @type {J.Entree} */ s) => !s.importeDe && s.mode === "BORD" && s.issue !== "annulee" && s.issue !== "absence_saisie"), min = l.reduce((/** @type {number} */ a, /** @type {J.Entree} */ s) => a + (s.effortMin ?? 0), 0), bars = l.reduce((/** @type {number} */ a, /** @type {J.Entree} */ s) => a + Math.max(s.nombre ?? 0, s.prises.filter((p) => p.espece === "bar").length), 0);
  const tailles = l.flatMap((/** @type {J.Entree} */ s) => s.prises).filter((/** @type {J.Prise} */ p) => p.espece === "bar" && p.tailleCm).map((/** @type {J.Prise} */ p) => /** @type {number} */ (p.tailleCm)), vus = /** @type {Record<string, number>} */ ({});
  for (const s of l) if (s.spotId) vus[s.spotId] = (vus[s.spotId] ?? 0) + 1;
  const top = Object.entries(vus).sort((a, b) => b[1] - a[1])[0];
  return (
    <section className="card stats-v3" aria-labelledby="stt"><b id="stt">Tes sorties du bord</b>
      {l.length === 0 ? <span className="meta">Rien encore : note une sortie dans le Journal.</span> : <dl>{[["Sorties", l.length], ["Temps de pêche", min ? heures(min) : "inconnu"], ["Bars", bars], ["Plus grand bar", tailles.length ? `${A.nombre(Math.max(...tailles))} cm` : "non mesuré"], ["Spot le plus pêché", top ? noms[top[0]] ?? top[0] : "—"]].map(([k, v]) => <div key={k}><dt>{k}</dt><dd className="num">{v}</dd></div>)}</dl>}
    </section>
  );
}
const manque = (/** @type {any} */ a) => (a.raison ? `Note théorique : ${a.raison}.` : `Encore ${[a.manquantes.sorties && s_(a.manquantes.sorties, "sortie"), a.manquantes.avecPrise && `${s_(a.manquantes.avecPrise, "sortie")} avec prise`].filter(Boolean).join(" et ")} pour affiner la note.`);

/** Fiche, rubrique « D'après tes sorties » (P8, point 4 ; AC-P8-01, AC-P8-02) et départ d'une sortie ici. */
export function ApresSorties({ etat, v, demarrer, enCours }) {
  if (!etat || !v) return null;
  const x = J.apresSorties(etat, v.id), a = v.ajustement, mots = (/** @type {Record<string, number>} */ c) => Object.entries(c).sort((p, q) => q[1] - p[1]).map(([k, n]) => `${k} (${n})`).join(", ") || "—";
  return (
    <section className="card apres-v3" aria-labelledby="aps"><h2 id="aps" className="h3">D'après tes sorties</h2>
      {x.lignes.length === 0 ? <p className="meta">{manque({ manquantes: x.manquantes })} Pour l'instant : {s_(x.sorties, "sortie")}, {x.avecPrise} avec prise.</p> : (
        <div style={{ overflowX: "auto" }}><table className="cmp"><thead><tr><th scope="col"><span className="vh">Condition</span></th><th scope="col">Avec prise ({x.avecPrise})</th><th scope="col">Bredouilles ({x.sorties - x.avecPrise})</th></tr></thead>
          <tbody>{x.lignes.map((l) => <tr key={l.nom}><th scope="row">{l.nom}</th><td>{mots(l.avec)}</td><td>{mots(l.sans)}</td></tr>)}</tbody></table><p className="meta">Des comptes, pas une règle : aucun effet sur la note ni sur la sécurité.</p></div>)}
      {a?.applique && <p className="meta">Note théorique : {a.noteModele}/100 ; environ {Math.round(100 * a.part)} % du chiffre affiché vient de tes {a.sorties} sorties ici (approximation){a.limiteParBorne ? " ; limité par la borne de prudence" : ""}.</p>}
      {enCours ? <a className="btn" href="#journal">Sortie en cours : ouvrir le journal</a> : <button className="btn" onClick={() => demarrer(v.id)}><Icon name="clock" size={18} />Démarrer une sortie ici</button>}
    </section>
  );
}

/**
 * Onglet Journal. @param {{ etat: J.Etat | null, erreur: string, dit: string, agir: (f: (e: J.Etat, ms: number) => J.Etat, message: string) => Promise<boolean>, spots: { id: string, nom: string }[],
 *   demarrer: (spotId: string | null) => void, passee: (spotId: string, ms: number) => Promise<any>, enLigne: boolean, nommer: (nom: string) => void, reprises: number, illisibles: string[], ecartees?: number, recharger: () => void }} p
 */
export function Journal({ etat, erreur, dit, agir, spots, demarrer, passee, enLigne, nommer, reprises, illisibles, ecartees = 0, recharger }) {
  const [spot, setSpot] = useState(/** @type {string | null} */ (null)), [forme, setForme] = useState(""), [ouverte, setOuverte] = useState(/** @type {string | null} */ (null)), [aDire, setADire] = useState(/** @type {string | null} */ (null)), [nom, setNom] = useState(""), [combien, setCombien] = useState(20);
  const ms = Date.now(), choix = spot ?? spots[0]?.id ?? "";
  if (!etat) return <div className="screen"><h1>Journal</h1>{erreur ? <div className="card zone-verify" role="alert"><b>Journal illisible pour l'instant</b><p>{erreur} Rien n'a été effacé ni écrit.</p><button className="btn" onClick={recharger}>Réessayer</button></div> : <p className="meta" role="status">Lecture du journal…</p>}</div>;
  const c = J.enCours(etat), fini = aDire ? etat.sorties.find((s) => s.id === aDire && s.issue === "resultat_inconnu" && s.fin) : null;
  const liste = etat.sorties.filter((s) => s !== c && s !== fini).sort((a, b) => b.debut.localeCompare(a.debut)), sauver = etat.sorties.filter((s) => s.aSauvegarder && !s.importeDe).length;
  return (
    <div className="screen journal-v3">
      <h1>Journal</h1>
      {erreur && <p role="alert" className="card zone-verify">{erreur}</p>}
      {c ? <EnCours s={c} agir={agir} terminee={setADire} /> : fini ? <section className="card encours-v3" aria-label="Bilan de la sortie"><span>{fini.zone || "Autre endroit"} · {heures(fini.effortMin ?? 0)} de pêche</span><Bilan s={fini} agir={agir} fermer={() => setADire(null)} /></section> : (
        <section className="card encours-v3" aria-label="Démarrer une sortie"><ChoixSpot spots={spots} valeur={choix} changer={setSpot} /><button className="btn primary" onClick={() => demarrer(choix || null)}><Icon name="clock" size={18} />Démarrer</button></section>)}
      <p className="meta" role="status">{dit}</p>
      {!etat.pecheur.nom && etat.sorties.some((s) => !s.importeDe) && !etat.nomDemande && (
        <form className="card forme-v3" onSubmit={(e) => { e.preventDefault(); nommer(nom.trim()); }}><label>Ton nom, pour signer tes sorties (demandé une fois)<input className="champ-v3" value={nom} maxLength={40} autoComplete="nickname" onChange={(e) => setNom(e.target.value)} /></label>
          <div className="row"><button className="btn" type="submit" disabled={!nom.trim()}>Garder</button><button className="btn ghost" type="button" onClick={() => nommer("")}>Plus tard</button></div></form>)}
      {forme === "passee" ? <FormePassee spots={spots} spotDefaut={choix} aujourdhui={new Date(ms).toISOString().slice(0, 10)} passee={passee} agir={agir} fermer={() => setForme("")} enLigne={enLigne} />
        : forme === "prise" ? <div className="card"><b>Prise isolée</b><FormePrise s={null} agir={agir} fermer={() => setForme("")} /></div>
          : <div className="row"><button className="btn grow" onClick={() => setForme("passee")}>Noter une sortie passée</button><button className="btn" onClick={() => setForme("prise")}><Icon name="plus" size={18} />Prise</button></div>}
      {(sauver > 0 || !enLigne) && <p className="meta sauv-v3">{sauver ? `${s_(sauver, "sortie")} à sauvegarder : ${sauver > 1 ? "elles sont" : "elle est"} sur cet appareil ; exporte ton journal pour en garder une copie.` : "Hors ligne : le journal fonctionne sans réseau."}</p>}
      {reprises > 0 && <p className="card meta" role="status">{s_(reprises, "sortie")} de l'application actuelle reprise{reprises > 1 ? "s" : ""} ici, sans rien lui enlever.</p>}
      {illisibles.length > 0 && <p className="card zone-verify" role="alert">Un journal de l'application actuelle est illisible : il n'a pas été repris, et rien n'y a été changé.</p>}
      {ecartees > 0 && <p className="card zone-verify ecartees-v3" role="alert">{s_(ecartees, "sortie")} de l'application actuelle illisible{ecartees > 1 ? "s" : ""} : non reprise{ecartees > 1 ? "s" : ""} ici, et rien n'y a été changé.</p>}
      {(etat.illisibles?.length ?? 0) > 0 && <p className="card zone-verify illisibles-v3" role="alert">{s_(etat.illisibles?.length ?? 0, "entrée")} illisible{(etat.illisibles?.length ?? 0) > 1 ? "s" : ""}, mise{(etat.illisibles?.length ?? 0) > 1 ? "s" : ""} à part : rien n'est effacé, tout reste dans ta sauvegarde.</p>}
      <Face etat={etat} />
      {liste.length === 0 ? <p className="meta">Aucune sortie pour l'instant.</p> : <ul className="list sorties-v3">{liste.slice(0, combien).map((s) => <Ligne key={`${s.id}:${s.version}`} s={s} moi={etat.pecheur.id} agir={agir} ouverte={ouverte === s.id} ouvrir={setOuverte} ms={ms} spots={spots} />)}</ul>}
      {liste.length > combien && <button className="btn" onClick={() => setCombien((n) => n + 20)}>Voir plus ({liste.length - combien})</button>}
      <section className="card" aria-label="Export du journal"><Exporter etat={etat} /><span className="meta">La même action est dans Profil, Mes données.</span></section>
    </div>
  );
}
