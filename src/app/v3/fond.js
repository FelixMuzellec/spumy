// V3, phase 12 — fond de carte commun (PF-24, V3-012, P12-B12) : Plan IGN de la Géoplateforme, OpenStreetMap en secours quand aucune tuile
// IGN de la vue n'arrive ; seules les tuiles de la vue sont demandées, rien n'est préchargé ni gardé hors ligne (le service de l'application
// ne garde que sa propre origine). L'attribution suit le fond réellement affiché. Aucune donnée OpenStreetMap n'est stockée (PF-18).

/** Plan IGN (WMTS de la Géoplateforme, licence ouverte). */
export const TUILES_PLAN_IGN = "https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2"
  + "&STYLE=normal&TILEMATRIXSET=PM&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&FORMAT=image/png";
export const ATTRIBUTION = "Fond : Plan IGN © IGN – Géoplateforme";
/** Secours : tuiles standard d'OpenStreetMap (politique d'usage des tuiles : attribution visible, pas de préchargement). */
export const TUILES_OSM = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
export const ATTRIBUTION_OSM = "Fond : © les contributeurs d'OpenStreetMap";
/** Échecs IGN tolérés avant le secours (une tuile perdue ne fait pas changer de fond). */
export const ECHECS_AVANT_SECOURS = 2;

/** @param {"ign" | "osm"} source */
export const attributionDe = (source) => (source === "osm" ? ATTRIBUTION_OSM : ATTRIBUTION);

/**
 * Pose le fond sur une carte ; `surEtat` reçoit le fond affiché et `ko` vrai quand aucun des deux ne répond. Rend la fonction qui l'enlève.
 * Leaflet est passé par l'écran (ce module reste lisible par le contrôle des types, sans déclaration de Leaflet).
 * @param {any} L @param {any} m @param {{ maxZoom: number, surEtat: (e: { source: "ign" | "osm", ko: boolean }) => void }} o
 */
export function poserFond(L, m, { maxZoom, surEtat }) {
  /** @type {any} */
  let osm = null, echecs = 0;
  const vide = (/** @type {any} */ t) => !t.getContainer()?.querySelector(".leaflet-tile-loaded");
  const ign = L.tileLayer(TUILES_PLAN_IGN, { maxZoom, maxNativeZoom: Math.min(maxZoom, 17), keepBuffer: 0, tileSize: 256, className: "tuiles-ign" });
  ign.on("tileload", () => surEtat({ source: "ign", ko: false }));
  ign.on("tileerror", () => {
    if (osm || !vide(ign) || ++echecs < ECHECS_AVANT_SECOURS) return;
    ign.remove();
    const o = L.tileLayer(TUILES_OSM, { maxZoom, maxNativeZoom: Math.min(maxZoom, 19), keepBuffer: 0, tileSize: 256, className: "tuiles-osm" });
    osm = o;
    o.on("tileload", () => surEtat({ source: "osm", ko: false }));
    o.on("tileerror", () => { if (vide(o)) surEtat({ source: "osm", ko: true }); });
    o.addTo(m); surEtat({ source: "osm", ko: false });
  });
  ign.addTo(m);
  return () => { ign.remove(); osm?.remove(); };
}
