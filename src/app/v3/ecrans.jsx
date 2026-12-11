// V3, phase 10 — onglets Météo (vue conditions, P5), Journal et Profil de l'application BORD. Classes du prototype validé
// (V3-028) ; chaque valeur passe par la présentation unique (unités, sources, âges : 04 § 7). La Météo dit les conditions
// de l'heure en cours aux spots proches, puis comment le vent a pesé sur la note (V3-029) ; aucune valeur inventée :
// une donnée absente est écrite « inconnue ». Le Journal du mode Shore n'existe pas encore : il le dit et mène au journal
// actuel, sans rien perdre. Profil : ordre des onglets (UX-05) et mode plein soleil (AC-UX-11).
import { useState } from "react";
import * as A from "../presentation/index.js";
import { SOURCE, TECHNIQUES, grammage } from "./grammage.js";
import { LIBELLE } from "./nav.jsx";
import { Icon } from "./icones.jsx";

/** Indice de l'heure en cours dans une série (t en secondes). @param {{ t: number[] }} s @param {number} ms */
export const indiceHeure = (s, ms) => { const t = Math.floor(ms / 1000); let k = -1; for (let i = 0; i < s.t.length; i++) if (s.t[i] <= t) k = i; return k; };

/** Conditions de l'heure en cours à un spot, en texte (04 § 7). @param {any} s @param {number} ms */
export function conditionsHeure(s, ms) {
  if (!s) return null;
  const i = indiceHeure(s, ms);
  if (i < 0) return null;
  const p = s.principal;
  return { vent: A.vent({ ms: p.vent[i], deg: p.dir[i], rafalesMs: p.rafales[i] }), houle: s.marineKm != null && s.marineKm <= 15 ? A.houle({ m: s.vague[i] }) : "houle inconnue (maille trop loin du poste)",
    eau: s.sstKm != null && s.sstKm <= 30 ? A.eau(s.sst[i]) : "température de l'eau inconnue", heure: A.heure(s.t[i] * 1000),
    ciel: typeof p.nuages?.[i] === "number" ? `${Math.round(p.nuages[i])} % du ciel couvert` : "couverture nuageuse inconnue" };
}

export function Meteo({ journee, series, infoMeteo, maintenant, aller, Champ }) {
  const vues = journee ? [...journee.top, ...journee.documentes, ...journee.aVerifier].slice(0, 12) : [];
  return (
    <div className="screen">
      <h1>Météo</h1>
      {Champ}
      <p className="meta">Conditions de l'heure en cours aux spots proches (vent en nœuds ; d'où il vient). {infoMeteo ? `Source : ${infoMeteo}.` : ""} {A.vigilance(null)}.</p>
      {!journee && <p className="why" role="status"><Icon name="info" size={16} /> Choisis une position : la météo des spots à 1 h de route ou moins s'affiche ici.</p>}
      <ul className="list meteo-v3">
        {vues.map((v) => {
          const c = conditionsHeure(series?.[v.id], maintenant);
          const vent = v.retenu?.ev.favorabilite.criteres.find((/** @type {any} */ x) => x.cle === "vent");
          return (
            <li key={v.id} className="card">
              <div className="row between"><b>{v.nom}</b><a className="btn small" href={`#spot=${encodeURIComponent(v.id)}`} onClick={() => aller("spot", v.id)} aria-label={`Fiche de ${v.nom}`}>Fiche</a></div>
              {c ? <p className="num">{c.heure} · {c.vent} · {c.houle} · {c.eau}</p> : <p className="meta">Météo inconnue à ce spot : sécurité « à vérifier ».</p>}
              <p className="meta">Comment le vent a pesé : {vent ? (typeof vent.pts === "number" ? `${A.nombre(vent.pts, vent.pts % 1 ? 1 : 0)} / ${vent.max} points` : `inconnu (0 à ${vent.max} points)`) : "aucun créneau notable aujourd'hui"} · {v.securite.libelle}</p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function Journal() {
  return (
    <div className="screen">
      <h1>Journal</h1>
      <div className="card">
        <b>Le journal du mode Shore n'est pas encore là</b>
        <p className="meta">Tes sorties et tes prises restent dans le journal de l'application actuelle, sur cet appareil : rien n'est perdu ni déplacé.</p>
        <a className="btn" href="../index.html">Ouvrir le journal actuel</a>
      </div>
    </div>
  );
}

/** @param {{ ordre: string[], setOrdre: (o: string[]) => void, soleil: boolean, setSoleil: (b: boolean) => void }} p */
/**
 * Profil (PRO-01, PRO-03, T-PRO-01) : pêcheur (facultatif), Affichage (ordre des onglets, photo de fond de Home, thème,
 * mode plein soleil) ; chaque réglage est gardé sur l'appareil et rétabli au rechargement.
 */
export function Profil({ ordre, setOrdre, soleil, setSoleil, reglages, setReglage, photos }) {
  const bouger = (/** @type {number} */ i, /** @type {number} */ d) => { const o = [...ordre], j = i + d; if (j < 0 || j >= o.length) return; [o[i], o[j]] = [o[j], o[i]]; setOrdre(o); };
  return (
    <div className="screen">
      <h1>Profil</h1>
      <section className="card" aria-labelledby="pch"><b id="pch">Pêcheur</b>
        <label className="lrow"><span>Ton nom, facultatif (il signe tes sorties)</span>
          <input className="champ-v3" value={reglages.pecheur} maxLength={40} autoComplete="nickname" onChange={(e) => setReglage("pecheur", e.target.value)} /></label>
      </section>
      <a className="card lrow" href="#journal"><b>Journal</b><span className="meta">Sorties et prises <Icon name="right" size={16} /></span></a>
      <section className="card" aria-labelledby="aff"><b id="aff">Affichage</b>
        <span className="sec">Ordre des onglets : les 4 premiers sont visibles sans faire défiler la barre.</span>
        <ol className="list" aria-label="Ordre des onglets">{ordre.map((t, i) => (
          <li key={t} className="lrow">
            <span className="row"><span className="num muted">{i + 1}</span><b>{LIBELLE[/** @type {keyof typeof LIBELLE} */ (t)]}</b>{i >= 4 && <span className="tag">en faisant défiler</span>}</span>
            <span className="row"><button className="btn small" aria-label={`Monter ${LIBELLE[/** @type {keyof typeof LIBELLE} */ (t)]}`} disabled={i === 0} onClick={() => bouger(i, -1)}><Icon name="up" size={18} /></button>
              <button className="btn small" aria-label={`Descendre ${LIBELLE[/** @type {keyof typeof LIBELLE} */ (t)]}`} disabled={i === ordre.length - 1} onClick={() => bouger(i, 1)}><Icon name="down" size={18} /></button></span>
          </li>))}</ol>
        <label className="lrow"><span><b>Thème</b><br /><span className="meta">« Système » suit le réglage du téléphone.</span></span>
          <select className="sel-theme" value={reglages.theme} onChange={(e) => setReglage("theme", e.target.value)}><option value="systeme">Système</option><option value="sombre">Sombre (nuit marine)</option><option value="clair">Clair</option></select></label>
        <label className="lrow"><span><b>Photo de fond de Home</b><br /><span className="meta">Toujours marquée « Illustration » : ce n'est pas le lieu.</span></span>
          <select className="sel-photo" value={reglages.photo} onChange={(e) => setReglage("photo", e.target.value)}><option value="auto">Automatique, selon les conditions</option>
            {photos.map((/** @type {{ id: string, alt: string }} */ p) => <option key={p.id} value={p.id}>{p.alt}</option>)}</select></label>
        <label className="lrow soleil"><span><b>Mode plein soleil</b><br /><span className="meta">Texte plus grand et contraste renforcé, pour lire dehors.</span></span>
          <input type="checkbox" role="switch" checked={soleil} onChange={(e) => setSoleil(e.target.checked)} /></label>
      </section>
    </div>
  );
}

/**
 * Onglet « Grammage » (docs/specifications-v3/09-AIDE-GRAMMAGE.md) : profondeur et courant saisis ; la fiche du spot choisi
 * donne seulement son texte sourcé (profondeur, courant), jamais une courbe ni une valeur devinée (V3-028).
 * @param {{ vues: any[], fiches: Record<string, any> }} p
 */
export function Grammage({ vues, fiches }) {
  const [prof, setProf] = useState("");
  const [courant, setCourant] = useState("");
  const [tech, setTech] = useState(/** @type {keyof typeof TECHNIQUES} */ ("lineaire"));
  const [vent, setVent] = useState(/** @type {"calme" | "vent"} */ ("calme"));
  const [volume, setVolume] = useState(/** @type {"fin" | "moyen" | "gros"} */ ("moyen"));
  const [spot, setSpot] = useState("");
  const num = (/** @type {string} */ s) => (s.trim() === "" ? null : Number(s.replace(",", ".")));
  const r = grammage({ profondeurM: num(prof), courantKn: num(courant), technique: tech, vent, volume });
  const env = spot ? fiches[spot]?.environment : null;
  const lu = (/** @type {any} */ x) => (x && x.statut !== "INCONNU" && x.texte ? `${x.texte} (${x.statut.toLowerCase()})` : "non documenté dans la fiche");
  return (
    <div className="screen grammage-v3">
      <h1>Grammage</h1>
      <p className="meta">Aide au choix du poids de la tête plombée, du bord, selon la profondeur et le courant. Une aide seulement : elle ne change ni la note ni la sécurité.</p>
      <section className="card" aria-labelledby="g-entrees"><b id="g-entrees">Ta situation</b>
        {vues.length > 0 && <label className="champ-v3"><span>Spot (facultatif : la fiche donne son fond et son courant, à lire)</span>
          <select value={spot} onChange={(e) => setSpot(e.target.value)}><option value="">Aucun</option>{vues.map((v) => <option key={v.id} value={v.id}>{v.nom}</option>)}</select></label>}
        {env && <p className="meta">Fiche : profondeur, {lu(env.profondeur)} ; courant, {lu(env.courant)}.</p>}
        <label className="champ-v3"><span>Profondeur (m)</span><input inputMode="decimal" value={prof} onChange={(e) => setProf(e.target.value)} placeholder="par exemple 3" /></label>
        <label className="champ-v3"><span>Courant (nœuds)</span><input inputMode="decimal" value={courant} onChange={(e) => setCourant(e.target.value)} placeholder="par exemple 0,5" /></label>
        <fieldset className="champ-v3"><legend>Technique</legend><div className="chips" role="group">
          {Object.entries(TECHNIQUES).map(([k, l]) => <button key={k} type="button" className="chip" aria-pressed={tech === k} onClick={() => setTech(/** @type {any} */ (k))}>{l}</button>)}</div></fieldset>
        <fieldset className="champ-v3"><legend>Vent</legend><div className="chips" role="group">
          {[["calme", "Calme"], ["vent", "Du vent"]].map(([k, l]) => <button key={k} type="button" className="chip" aria-pressed={vent === k} onClick={() => setVent(/** @type {any} */ (k))}>{l}</button>)}</div></fieldset>
        <fieldset className="champ-v3"><legend>Volume du leurre</legend><div className="chips" role="group">
          {[["fin", "Petit, souple"], ["moyen", "Moyen"], ["gros", "Gros, paddle rigide"]].map(([k, l]) => <button key={k} type="button" className="chip" aria-pressed={volume === k} onClick={() => setVolume(/** @type {any} */ (k))}>{l}</button>)}</div></fieldset>
      </section>
      <section className="card" aria-live="polite" aria-labelledby="g-res"><b id="g-res">Repère</b>
        {r.etat === "incomplet" && <p>Indique {r.manque.join(" et ")} pour voir le repère.</p>}
        {r.etat === "aucun" && <p role="status">Aucun repère pour ce cas.</p>}
        {r.reperes.map((x) => (
          <div key={x.libelle} className="repere-v3">
            <p className="num"><b>{x.depart} g</b>{x.bas != null ? ` pour commencer · de ${x.bas} à ${x.haut} g au cours de la sortie` : " pour commencer"}</p>
            <p className="meta">{x.libelle}. {x.regle}</p>
          </div>
        ))}
        <ol className="list">{[...r.explication, ...r.remarques].map((x) => <li key={x}>{x}</li>)}</ol>
        <p className="meta">Source : <a href={SOURCE.url} rel="noopener noreferrer" target="_blank">{SOURCE.texte}</a>.</p>
      </section>
    </div>
  );
}
