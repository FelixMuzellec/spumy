// V3, phase 10 — conditions d'une heure, onglets Profil et Grammage de l'application BORD (Météo : meteo.jsx ; Journal : journal.jsx). Classes du prototype validé
// (V3-028) ; chaque valeur passe par la présentation unique (unités, sources, âges : 04 § 7). La Météo dit les conditions
// de l'heure en cours aux spots proches, puis comment le vent a pesé sur la note (V3-029) ; aucune valeur inventée :
// une donnée absente est écrite « inconnue ». Profil : ordre des onglets (UX-05) et mode plein soleil (AC-UX-11).
import { useState } from "react";
import * as A from "../presentation/index.js";
import { Aide } from "./aide.jsx";
import { SOURCE, TECHNIQUES, grammage } from "./grammage.js";
import { LIBELLE } from "./nav.jsx";
import { Icon } from "./icones.jsx";
import { MesBateaux } from "./mes-bateaux.jsx";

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

/** @param {{ ordre: string[], setOrdre: (o: string[]) => void, soleil: boolean, setSoleil: (b: boolean) => void }} p */
/**
 * Profil (PRO-01, PRO-03, T-PRO-01) : pêcheur (facultatif), Affichage (ordre des onglets, photo de fond de Home, thème,
 * mode plein soleil) ; chaque réglage est gardé sur l'appareil et rétabli au rechargement.
 */
export function Profil({ ordre, setOrdre, soleil, setSoleil, reglages, setReglage, photos, statistiques = null, apres = null, mode = "bord" }) {
  // Ouvert en mode BATEAU (Profil commun, écart n° 4) : ni sorties, ni spots, ni données du bord (BAT-08 ; revue croisée de la session 9) ;
  // ils restent à un toucher, en mode Shore.
  const bateau = mode === "bateau";
  const bouger = (/** @type {number} */ i, /** @type {number} */ d) => { const o = [...ordre], j = i + d; if (j < 0 || j >= o.length) return; [o[i], o[j]] = [o[j], o[i]]; setOrdre(o); };
  return (
    <div className="screen">
      <h1>Profil</h1>
      {/* Ordre du prototype validé (écart d'écran n° 10, src/prototype-v3/misc.jsx Profil) : Journal, statistiques, spots, bateaux, Affichage,
          puis les données ; « Pêcheur » (ajout de la V3, il signe les sorties) rejoint les données, après Affichage. */}
      {bateau ? <section className="card profil-bateau-v3" aria-labelledby="pbt"><b id="pbt">Tes sorties</b><span className="meta">Celles du bord, tes spots et tes données sont dans Profil en mode Shore ; tes marques et tes sorties en bateau, dans le mode Offshore actuel.</span>
        <a className="btn ghost" href="#home">Passer en mode <span lang="en">Shore</span></a><a className="btn ghost lien-v2-b6" href="../index.html">Tes marques et tes sorties en bateau</a></section>
        : <><a className="card lrow" href="#journal"><b>Journal</b><span className="meta">Sorties et prises <Icon name="right" size={16} /></span></a>
          {statistiques}</>}
      <MesBateaux />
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
      <section className="card" aria-labelledby="pch"><b id="pch">Pêcheur</b>
        <label className="lrow"><span>Ton nom, facultatif (il signe tes sorties)</span>
          <input className="champ-v3" value={reglages.pecheur} maxLength={40} autoComplete="nickname" onChange={(e) => setReglage("pecheur", e.target.value)} /></label>
      </section>
      {!bateau && apres}
      <Aide />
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
