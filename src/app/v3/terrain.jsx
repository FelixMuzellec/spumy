// V3, phase 10 — sous la Carte, pourquoi ce spot ce jour-là par son terrain (C-26, MAP-09, V3-029) ; dans la fiche, les
// leurres conseillés (SPOT-05, 04 § 9.1). Mise en page du prototype validé (carte6.jsx TerrainSections).
import { SOURCES_LEURRES } from "../../bord/v3/leurres.js";
import * as A from "../presentation/index.js";
import { Pastille } from "./pastille.jsx";
import { debutCreneau } from "./fiche-donnees.js";
import { conditions } from "./meteo-donnees.js";
import { Effet, Niveau, Regle } from "./regle.jsx";
import { conseilLeurres, situation, terrain } from "./terrain-donnees.js";

/** Conditions de l'heure où commence le créneau retenu ; null sans créneau ni série. @param {any} v @param {any} serie @param {any} info @param {string} jour */
function auCreneau(v, serie, info, jour) {
  const ms = v?.retenu && serie ? debutCreneau(v.retenu.creneau, serie, jour, v.retenu.debutMs) : null;
  return ms == null ? null : conditions({ serie, detail: null, info, ms });
}
const maj = (/** @type {string} */ s) => (s ? s[0].toUpperCase() + s.slice(1) : s);

/** @param {{ v: any, fiche: any, K: any, sources: any, serie: any, info: any, jour: string }} p */
export function Terrain6({ v, fiche, K, sources, serie, info, jour }) {
  const T = terrain(v, fiche, K, sources, auCreneau(v, serie, info, jour));
  return (
    <section className="sec6 terrain6" aria-labelledby="h-terrain">
      <div className="sec6-head"><span className="eyebrow6">Le terrain · {v.nom}</span><h2 id="h-terrain">{v.favorable ? `Pourquoi ${v.nom} est bon ce jour-là` : `Le terrain : ${v.nom}`}</h2>
        <p className="intro6">Règle générale : un même poste change avec la marée, le vent et le coefficient. Voici ce que son terrain donne au meilleur créneau du jour.</p>
        <div className="verdict6"><Pastille v={v} choisi={false} surChoix={() => {}} decor /><p><b>{v.fav.texte}</b><br />{T.verdict}</p></div></div>
      <ol className="facts6">{T.lignes.map((r) => (
        <li key={r.cle} className="fact6" data-terrain={r.cle}>
          <div className="fact6-top"><Effet e={r.effet} /><h3>{r.titre}</h3></div>
          <p className="today6">{maj(r.jour)}.</p>
          <p className="fiche6"><span>La fiche :</span> {r.fiche.texte ? <>{r.fiche.texte} <Niveau n={r.fiche.niveau} /></> : `non documenté (${r.fiche.raison}).`}</p>
          <details className="why6"><summary>Pourquoi, et d'où ça vient</summary>{r.regles.length ? r.regles.map((x) => <Regle key={x.enonce} regle={x} />) : <p>Aucune règle sourcée : aucun effet annoncé.</p>}</details>
        </li>))}</ol>
      <div className="ctx6"><h3>Ce que dit la fiche du spot</h3>
        {T.contexte.map((c) => <p key={c.cle}><b>{c.titre}.</b> {c.texte ? <>{c.texte} <Niveau n={c.niveau} /></> : `Non documenté : ${c.raison}`}</p>)}
        <a className="btn" href={`#spot=${encodeURIComponent(v.id)}`}>Ouvrir la fiche</a></div>
      <p className="demo6">Niveaux de preuve : 1 (scientifique) à 5 (règle de pêcheur). Aucune profondeur n'est dessinée : aucune donnée de fond réelle n'est disponible.</p>
    </section>
  );
}

const LIB = /** @type {const} */ (["taille", "couleurs", "grammage"]);
/** Leurres conseillés (SPOT-05) : familles classées, puis taille, couleurs, grammage, animation ; chaque champ avec sa raison et sa source. */
export function Leurres({ v, fiche, spot, serie, info, jour }) {
  const S = situation(v, fiche, auCreneau(v, serie, info, jour), Number(jour.slice(5, 7)), spot), c = conseilLeurres(S);
  const Src = (/** @type {{ s: keyof typeof SOURCES_LEURRES }} */ { s }) => { const x = SOURCES_LEURRES[s]; return <span className="meta"> ({x.url ? <a href={x.url} target="_blank" rel="noopener noreferrer">{x.texte}</a> : x.texte}) <Niveau n={x.niveau} /></span>; };
  const Raisons = (/** @type {{ l: any[] }} */ { l }) => <>{l.map((r, i) => <span key={i} className="raison-v3">{i ? " " : ""}{maj(r.t)}.<Src s={r.s} /></span>)}</>;
  const valeur = { taille: c.taille && `${A.nombre(c.taille.cm[0], c.taille.cm[0] % 1 ? 1 : 0)} à ${A.nombre(c.taille.cm[1])} cm`, couleurs: c.couleurs && c.couleurs.familles.join(", "), grammage: c.grammage && `${c.grammage.g[0]} à ${c.grammage.g[1]} g` }, noms = { taille: "Taille", couleurs: "Couleurs", grammage: "Grammage de la tête" };
  return (
    <section className="card leurres-v3" aria-labelledby="t-leu"><h2 id="t-leu" className="h3">Leurres conseillés</h2>
      <p className="meta">Pour le créneau {v.retenu ? v.retenu.creneau : "du jour"}. Conseil général d'après le spot et la prévision ; il ne change ni la note ni la sécurité.</p>
      {c.familles.length > 0 && <><ol className="list familles-v3">{c.familles.map((f) => <li key={f.f}><b>{f.nom}</b>, {f.couche}. <Raisons l={f.raisons} /></li>)}</ol>
        <p className="meta">L'ordre entre familles est une déduction <Niveau n={4} />. La suite vaut pour la première.</p>
        <ul className="list">{LIB.filter((k) => c[k]).map((k) => <li key={k} data-champ={k}><b>{noms[k]}</b> : <span className="num">{valeur[k]}</span>. <Raisons l={/** @type {any} */ (c[k]).raisons} /></li>)}
          {c.densite && <li><b>Densité</b> : {c.densite}.</li>}{c.animation && <li data-champ="animation"><b>Animation</b> : <Raisons l={[{ ...c.animation, t: c.animation.t.replace(/\.$/, "") }]} /></li>}</ul></>}
      {c.absents.length > 0 && <ul className="list meta">{c.absents.map((a) => <li key={a.champ}>{a.champ} : non conseillé, {a.raison}.</li>)}</ul>}
    </section>
  );
}
