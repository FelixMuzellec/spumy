// V3, phase 10 — pastille d'un spot (C-20), sans Leaflet : la Carte, la Météo et la fiche la dessinent ; la fiche ne charge donc pas la
// bibliothèque de carte (52 Ko compressés) avant son premier affichage (T-PERF-01, CT-74).

/** @typedef {import("./journee.js").VueSpot} VueSpot */

/** Danger avéré (« ! ») : non recommandé, ou alerte due à une condition dangereuse (AP-09) ; jamais pour une donnée inconnue seule. @param {VueSpot} v */
export const dangerAvere = (v) => v.fav.pastille.barre === true || v.securite.alerte === true;

/** Nom d'un spot à la place calculée (`placerNoms`) ; rien sans place. @param {{ nom: string, place?: import("./disposition.js").Place | null }} p */
export const Nom = ({ nom, place }) => (place ? <span className={`nm ${place.cote}`} style={/** @type {any} */ ({ "--dx": `${place.dx}px` })} aria-hidden="true">{nom}</span> : null);

/** Pastille (C-20) : anneau du palier pour un nombre ; neutre pour « ≥ N », « – » ou un mot ; « ! » pour un danger avéré ; barrée si non recommandé. */
export function Pastille({ v, choisi, surChoix, cote = null, decor = false, heureKo = null }) {
  const f = v.fav, nr = f.pastille.barre, duJour = dangerAvere(v), danger = duJour || !!heureKo; // `heureKo` : Météo, heure affichée « non recommandé » à ce spot (CT-51)
  const palier = f.palier && f.pastille.anneau === "palier" && !nr ? f.palier : null;
  const mot = !/^[\d–≥ ]+$/.test(f.pastille.texte);
  // `decor` : pastille d'illustration (panneau, titre), sans rôle de bouton ; le texte voisin dit la note.
  const Balise = decor ? "span" : "button";
  const role = decor ? { "aria-hidden": true } : { "data-spot": v.id, "aria-label": `${v.nom}, ${f.aria.nom}${duJour ? `, danger : ${v.securite.libelle.toLowerCase()}` : ""}${heureKo ? `, danger à ${heureKo} : non recommandé` : ""}, ${v.trajet}`, "aria-pressed": choisi, onClick: () => surChoix(v.id) };
  return (
    <Balise className={`ring${choisi ? " sel" : ""}${nr ? " nr" : ""}${danger ? " danger" : ""}${!palier ? " empty" : ""}`}
      style={/** @type {any} */ ({ "--tier": palier ? `var(--tier-${palier.id})` : "var(--v6-ring-muted)" })}
      {...role}>
      <svg className="arc" viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="21" className="track" />
        <circle cx="24" cy="24" r="21" className="val" pathLength="100" strokeDasharray={`${palier && f.nombre != null ? f.nombre : 0} 100`} />
      </svg>
      <span className={`v num${mot ? " mot" : ""}`}>{f.pastille.texte}</span>
      {danger && <span className="badge-warn bang" aria-hidden="true">!</span>}
      <Nom nom={v.nom} place={cote} />
    </Balise>
  );
}
