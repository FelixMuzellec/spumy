// V3, phase 10 — onglets Météo (vue conditions, P5), Journal et Profil de l'application BORD. Classes du prototype validé
// (V3-028) ; chaque valeur passe par la présentation unique (unités, sources, âges : 04 § 7). La Météo dit les conditions
// de l'heure en cours aux spots proches, puis comment le vent a pesé sur la note (V3-029) ; aucune valeur inventée :
// une donnée absente est écrite « inconnue ». Le Journal du mode Shore n'existe pas encore : il le dit et mène au journal
// actuel, sans rien perdre. Profil : ordre des onglets (UX-05) et mode plein soleil (AC-UX-11).
import * as A from "../presentation/index.js";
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
    eau: s.sstKm != null && s.sstKm <= 30 ? A.eau(s.sst[i]) : "température de l'eau inconnue", heure: A.heure(s.t[i] * 1000) };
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
export function Profil({ ordre, setOrdre, soleil, setSoleil }) {
  const bouger = (/** @type {number} */ i, /** @type {number} */ d) => { const o = [...ordre], j = i + d; if (j < 0 || j >= o.length) return; [o[i], o[j]] = [o[j], o[i]]; setOrdre(o); };
  return (
    <div className="screen">
      <h1>Profil</h1>
      <a className="card lrow" href="#journal"><b>Journal</b><span className="meta">Sorties et prises <Icon name="right" size={16} /></span></a>
      <section className="card" aria-labelledby="aff"><b id="aff">Affichage</b>
        <span className="sec">Ordre des onglets : les 4 premiers sont visibles sans faire défiler la barre.</span>
        <ol className="list" aria-label="Ordre des onglets">{ordre.map((t, i) => (
          <li key={t} className="lrow">
            <span className="row"><span className="num muted">{i + 1}</span><b>{LIBELLE[/** @type {keyof typeof LIBELLE} */ (t)]}</b>{i >= 4 && <span className="tag">en faisant défiler</span>}</span>
            <span className="row"><button className="btn small" aria-label={`Monter ${LIBELLE[/** @type {keyof typeof LIBELLE} */ (t)]}`} disabled={i === 0} onClick={() => bouger(i, -1)}><Icon name="up" size={18} /></button>
              <button className="btn small" aria-label={`Descendre ${LIBELLE[/** @type {keyof typeof LIBELLE} */ (t)]}`} disabled={i === ordre.length - 1} onClick={() => bouger(i, 1)}><Icon name="down" size={18} /></button></span>
          </li>))}</ol>
        <label className="lrow soleil"><span><b>Mode plein soleil</b><br /><span className="meta">Texte plus grand et contraste renforcé, pour lire dehors.</span></span>
          <input type="checkbox" role="switch" checked={soleil} onChange={(e) => setSoleil(e.target.checked)} /></label>
      </section>
    </div>
  );
}
