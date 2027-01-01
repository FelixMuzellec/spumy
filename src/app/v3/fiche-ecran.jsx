// V3, phase 10 — écran de la fiche d'un spot (P3) : assemble les rubriques de fiche.jsx, les leurres et « D'après tes sorties ».
import * as A from "../presentation/index.js";
import { Jauge, JaugeConfiance, Photo, Statut, TAILLES_CARTE, Vigilance } from "./base.jsx";
import { CourbeMaree, Indicateurs, MareeFiche, Pourquoi, Reglementation, Sources, Terrain } from "./fiche.jsx";
import { Icon } from "./icones.jsx";
import { NON_EVALUES } from "../../bord/v3/securite.js";
import { dangersAVenir, enDanger, favorabiliteAffichee, raisonsDanger } from "./journee.js";
import { sourceTrajets } from "./journee-vue.js";
import { dateLongue, quandDe } from "./jours.js";
import { Leurres } from "./terrain.jsx";
export { Comparaison } from "./fiche.jsx";

/** Consignes de sécurité de la fiche (SEC-04) : toujours visibles, jamais dans une rubrique à ouvrir, même sans créneau (CT-09). */
function Consignes({ spot, v }) {
  const prudences = (v.retenu?.ev.securite.prudences ?? []).map((/** @type {any} */ x) => x.texte).filter((/** @type {string} */ x) => !x.startsWith("aujourd'hui : "));
  const l = [...new Set([...(spot?.consignes ?? []), ...prudences])];
  return l.length === 0 ? null : (
    <section className="card consignes-v3" aria-labelledby="t-cons"><h2 id="t-cons" className="h3"><Icon name="shield" size={18} /> Consignes de sécurité du poste</h2>
      <ul className="list">{l.map((x) => <li key={x}>{phrase(A.texteFiche(x))}</li>)}</ul></section>
  );
}
const phrase = (/** @type {string} */ x) => (x ? x[0].toUpperCase() + x.slice(1) : x);

/** @param {any} p `jour` : jour noté, le même que sur l'écran d'où l'on vient (CT-04) ; `introuvable` : l'identifiant n'est celui d'aucun spot. */
export function Fiche({ v, introuvable, fiche, spot, registre, maintenant, aujourdhui, sansPosition, ouvrirPosition, serie, info, jour, sources, alternatives, retour, apres, detail, photo, vigilance }) {
  // En attente de la météo : le nom, la vigilance et les consignes de la fiche sont déjà là ; ni note, ni statut, ni horaire (UX-07).
  if (!v && !introuvable) return (
    <div className="screen fiche-v3" aria-busy="true"><p className="vh" role="status">Chargement de la fiche…</p>
      {spot ? <>
        <div className="row between"><button className="btn ghost small" onClick={retour}><Icon name="left" size={18} />Retour</button></div>
        <h1>{spot.nom}</h1>
        <div className="skel skel-statut" />
        <p className="meta"><Vigilance v={vigilance} /></p>
        <Consignes spot={spot} v={{ retenu: null }} />
        <p className="meta">Non évalués : {A.texteSource(NON_EVALUES.join(", "))}</p></> : null}
      <div key={spot ? "suite" : "ecran"} className="skel skel-ecran" /></div>);
  if (!v) return <div className="screen"><p role="alert">Spot introuvable.</p><button className="btn" onClick={retour}>Retour</button></div>;
  return (
    <div className="screen fiche-v3">
      <div className="row between"><button className="btn ghost small" onClick={retour}><Icon name="left" size={18} />Retour</button>
        {alternatives.length > 0 && <a className="btn small" href={`#comparer=${encodeURIComponent(`${v.id},${alternatives[0].id}`)}`}>Comparer</a>}</div>
      <h1>{v.nom}</h1>
      <p className="meta jour-fiche">Pour {quandDe(jour, aujourdhui)}{jour === aujourdhui || quandDe(jour, aujourdhui) === "demain" ? `, ${dateLongue(jour)}` : ""}</p>
      <div className="row"><Statut s={v.securite} /><span className="meta">{v.securite.aide}</span></div>
      {dangersAVenir(v, maintenant).map((c) => <p key={c.creneau} className="danger-venir"><Icon name="stop" size={18} /><span><b className="num">{c.creneau}</b> <b>: non recommandé.</b> {raisonsDanger(c).join(" ; ")}.</span></p>)}
      {v.raisons.length > 0 && <ul className="list">{v.raisons.map((r) => <li key={r} className="meta"><Icon name="warn" size={14} /> {r}</li>)}</ul>}
      <p className="meta"><Vigilance v={vigilance} /></p>
      <Consignes spot={spot} v={v} />
      {v.retenu && <p className="meta">Non évalués : {A.texteSource(v.retenu.ev.securite.nonEvalues.join(", "))}</p>}
      <div className="card">
        <Jauge fav={v.fav} />
        <JaugeConfiance c={v.confiance} />
        <p><b>Fenêtre</b> : <span className="num">{v.fenetre.replace(/^Fenêtre (?=non)/, "")}</span></p>
        {v.creneaux.some((c) => c.raccourci) && <p className="meta raccourci-v3">Créneaux raccourcis à la mi-marée : l'accès au poste ne se fait qu'autour de la basse mer.</p>}
        <p><b>Route</b> : {sansPosition ? <>inconnue : <button className="lien-v3" onClick={ouvrirPosition}>choisis une position</button></> : <>{v.trajet}{sourceTrajets([v]) ? <span className="meta src-trajets-v3"> — {sourceTrajets([v]).replace(/^Temps de route : /, "")}</span> : null}</>}</p>
      </div>
      {photo && <figure className="photo-fiche"><Photo id={photo} sizes={TAILLES_CARTE} lazy /><figcaption className="rc-illus">Illustration</figcaption></figure>}
      <CourbeMaree v={v} spot={spot} registre={registre} jour={jour} maintenant={maintenant} aujourdhui={aujourdhui} serie={serie} info={info} />
      <Indicateurs v={v} serie={serie} info={info} jour={jour} detail={detail} aujourdhui={aujourdhui} />
      <MareeFiche fiche={fiche} />
      <details className="card"><summary className="row between"><b>Créneaux du jour ({v.creneaux.length})</b><Icon name="down" /></summary>
        <ul className="list">{v.creneaux.map((c) => {
          const n = A.niveauPublication({ affichage: c.ev.affichage, horsPlage: c.ev.favorabilite.horsPlage, securite: c.ev.securite.etat });
          const f = A.favorabilite({ niveau: n, valeur: favorabiliteAffichee(c.ev, v.ajustement).valeur ?? c.ev.favorabilite.bas, bas: c.ev.favorabilite.bas, haut: c.ev.favorabilite.haut });
          return <li key={c.creneau} className="lrow"><span className="num">{c.creneau}</span><span>{enDanger(c) ? `Non recommandé : ${raisonsDanger(c).join(" ; ")}` : `${f.texte} · ${c.ev.securite.libelle}`}{c.raccourci ? " · raccourci" : ""}</span></li>;
        })}</ul></details>
      <Terrain key={v.id} fiche={fiche} sources={sources} />
      <Leurres v={v} fiche={fiche} spot={spot} serie={serie} info={info} jour={jour} />
      {apres}
      <Pourquoi v={v} alternatives={alternatives} />
      <Reglementation fiche={fiche} sources={sources} />
      <Sources fiche={fiche} sources={sources} />
    </div>
  );
}


