// V3, phase 10 — écran de la fiche d'un spot (P3) : assemble les rubriques de fiche.jsx, les leurres et « D'après tes sorties ».
import * as A from "../presentation/index.js";
import { Jauge, Photo, Statut, TAILLES_CARTE, Vigilance } from "./base.jsx";
import { CourbeMaree, Indicateurs, MareeFiche, Pourquoi, Reglementation, Sources, Terrain } from "./fiche.jsx";
import { Icon } from "./icones.jsx";
import { favorabiliteAffichee } from "./journee.js";
import { Leurres } from "./terrain.jsx";
export { Comparaison } from "./fiche.jsx";

export function Fiche({ v, fiche, spot, registre, maintenant, serie, info, jour, sources, alternatives, retour, apres, detail, photo, vigilance }) {
  if (!v) return <div className="screen"><p role="alert">Spot introuvable.</p><button className="btn" onClick={retour}>Retour</button></div>;
  return (
    <div className="screen fiche-v3">
      <div className="row between"><button className="btn ghost small" onClick={retour}><Icon name="left" size={18} />Retour</button>
        {alternatives.length > 0 && <a className="btn small" href={`#comparer=${encodeURIComponent(`${v.id},${alternatives[0].id}`)}`}>Comparer</a>}</div>
      <h1>{v.nom}</h1>
      <div className="row"><Statut s={v.securite} /><span className="meta">{v.securite.aide}</span></div>
      {v.raisons.length > 0 && <ul className="list">{v.raisons.map((r) => <li key={r} className="meta"><Icon name="warn" size={14} /> {r}</li>)}</ul>}
      <p className="meta"><Vigilance v={vigilance} />{v.retenu && <> · Non évalués : {A.texteSource(v.retenu.ev.securite.nonEvalues.join(", "))}</>}</p>
      <div className="card">
        <Jauge fav={v.fav} />
        <div className="gauge thin"><div className="lbl"><span>Confiance</span><span className="val">{v.confiance.texte}</span></div><p className="meta">{v.confiance.aide}</p></div>
        <p><b>Fenêtre</b> : <span className="num">{v.fenetre}</span></p>
        <p><b>Route</b> : {v.trajet}</p>
      </div>
      {photo && <figure className="photo-fiche"><Photo id={photo} sizes={TAILLES_CARTE} lazy /><figcaption className="rc-illus">Illustration</figcaption></figure>}
      <CourbeMaree v={v} spot={spot} registre={registre} jour={jour} maintenant={maintenant} />
      <Indicateurs v={v} serie={serie} info={info} jour={jour} detail={detail} />
      <MareeFiche fiche={fiche} />
      <details className="card"><summary className="row between"><b>Créneaux du jour ({v.creneaux.length})</b><Icon name="down" /></summary>
        <ul className="list">{v.creneaux.map((c) => {
          const n = A.niveauPublication({ affichage: c.ev.affichage, horsPlage: c.ev.favorabilite.horsPlage, securite: c.ev.securite.etat });
          const f = A.favorabilite({ niveau: n, valeur: favorabiliteAffichee(c.ev, v.ajustement).valeur ?? c.ev.favorabilite.bas, bas: c.ev.favorabilite.bas, haut: c.ev.favorabilite.haut });
          return <li key={c.creneau} className="lrow"><span className="num">{c.creneau}</span><span>{f.texte} · {c.ev.securite.libelle}</span></li>;
        })}</ul></details>
      <Terrain fiche={fiche} />
      <Leurres v={v} fiche={fiche} spot={spot} serie={serie} info={info} jour={jour} />
      {apres}
      <Pourquoi v={v} alternatives={alternatives} />
      <Reglementation fiche={fiche} sources={sources} />
      <Sources fiche={fiche} sources={sources} />
    </div>
  );
}


