// MOTEUR BATEAU V3 — données marines et météo d'une zone, mises en forme pour la sécurité et les espèces (docs/SPEC-MOTEUR-BATEAU.md
// § 2 « Données » ; P12-D02, T-MET-01, MET-02). Vent moyen et rafales (AROME, puis ECMWF), vagues (hauteur, période, période de pic ;
// MFWAM et ECMWF WAM), visibilité, code temps (orage), température de l'eau, aux mêmes points que le vent. Chaque valeur hors de ses
// bornes, ou absente, devient inconnue (null), jamais une valeur neutre (SEC-02). Une heure du créneau sans aucune valeur reste
// inconnue : la règle de sécurité dit alors « à vérifier ». Module pur : il construit les adresses et lit les réponses ; l'appel
// réseau est fait ailleurs (src/core/meteo/openmeteo.js, `appeler`). Le mode BORD n'est pas concerné (PF-20).
// Confidentialité : seules les coordonnées de la zone, arrondies à 0,01° (environ 1 km), partent vers Open-Meteo, comme pour les spots
// ajoutés du BORD (SPOT-06) ; ni son nom, ni la personne, ni ses sorties.

import { forceBeaufort } from "./securite.js";
import { heuresSoleil } from "../../core/soleil.js";
import { msAtLocal } from "../../core/maree.js";

export const HOTES = Object.freeze({ prevision: "https://api.open-meteo.com", marine: "https://marine-api.open-meteo.com" });
/** Modèles : AROME (Météo-France) puis ECMWF pour le vent ; MFWAM (Météo-France) puis ECMWF WAM pour les vagues. */
export const MODELES = Object.freeze({ vent: Object.freeze(["meteofrance_seamless", "ecmwf_ifs025"]), vagues: Object.freeze(["meteofrance_wave", "ecmwf_wam025"]) });
export const SOURCES = Object.freeze({ vent: "Open-Meteo (AROME, puis ECMWF)", vagues: "Open-Meteo Marine (MFWAM, puis ECMWF WAM)" });
export const VARIABLES = Object.freeze({
  prevision: Object.freeze(["wind_speed_10m", "wind_gusts_10m", "wind_direction_10m", "visibility", "weather_code", "cape"]),
  marine: Object.freeze(["wave_height", "wave_period", "wave_peak_period", "wave_direction", "sea_surface_temperature"]),
});
/** Bornes de validation (m/s, degrés, m, code WMO, s, °C) ; au-dehors : inconnue. */
export const BORNES = Object.freeze({
  wind_speed_10m: [0, 75], wind_gusts_10m: [0, 100], wind_direction_10m: [0, 360], visibility: [0, 100000], weather_code: [0, 99], cape: [0, 10000],
  wave_height: [0, 25], wave_period: [0.5, 30], wave_peak_period: [0.5, 30], wave_direction: [0, 360], sea_surface_temperature: [-3, 35],
});
/** Codes temps WMO de l'orage (95 : orage ; 96 et 99 : orage avec grêle), table d'Open-Meteo (VÉRIFIÉ). */
export const CODES_ORAGE = Object.freeze([95, 96, 99]);
export const PERIODE = "&past_days=1&forecast_days=8";

/** Date locale (Europe/Paris) d'un instant, AAAA-MM-JJ : c'est elle qui fixe la réglementation et la présence du créneau. @param {number} ms */
export const dateLocale = (ms) => (fini(ms) ? new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(ms) : null);
/** Écart de deux directions en secteurs de 22,5°, comme au BORD (src/bord/v3/meteo.js, `secteurs`). @param {number} a @param {number} b */
export const secteurs = (a, b) => { const d = Math.abs((((a - b) % 360) + 360) % 360); return Math.round((d > 180 ? 360 - d : d) / 22.5); };
/** Moyenne si toutes connues, sinon null (comme au BORD). @param {(number | null)[]} xs */
const moyenneConnue = (xs) => (xs.length && xs.every(fini) ? /** @type {number[]} */ (xs).reduce((a, b) => a + b, 0) / xs.length : null);
/** Direction moyenne pondérée par la vitesse ; null si une heure manque (comme au BORD). @param {(number | null)[]} v @param {(number | null)[]} d */
function directionMoyenne(v, d) {
  if (!v.length || !v.every(fini) || !d.every(fini)) return null;
  let x = 0, y = 0;
  v.forEach((s, i) => { const a = (/** @type {number} */ (d[i]) * Math.PI) / 180; x += /** @type {number} */ (s) * Math.sin(a); y += /** @type {number} */ (s) * Math.cos(a); });
  return x || y ? ((Math.atan2(x, y) * 180) / Math.PI + 360) % 360 : null;
}

/** @param {{ lat: number, lon: number }[]} pts */
const coords = (pts) => `latitude=${pts.map((p) => p.lat.toFixed(2)).join(",")}&longitude=${pts.map((p) => p.lon.toFixed(2)).join(",")}`;
/** Adresses : coordonnées seulement (aucune donnée de la personne), vent en m/s, heures en secondes UTC. */
export const url = {
  prevision: (/** @type {{ lat: number, lon: number }[]} */ pts) => `${HOTES.prevision}/v1/forecast?${coords(pts)}&hourly=${VARIABLES.prevision.join(",")}&models=${MODELES.vent.join(",")}&wind_speed_unit=ms&timeformat=unixtime&timezone=GMT${PERIODE}`,
  marine: (/** @type {{ lat: number, lon: number }[]} */ pts) => `${HOTES.marine}/v1/marine?${coords(pts)}&hourly=${VARIABLES.marine.join(",")}&models=${MODELES.vagues.join(",")}&timeformat=unixtime&timezone=GMT${PERIODE}`,
};

/** @param {unknown} x @returns {x is number} */
const fini = (x) => typeof x === "number" && Number.isFinite(x);
/** Valeur d'une colonne à un indice, dans ses bornes, sinon null. @param {any} H @param {string} v @param {string} m @param {number} i */
const val = (H, v, m, i) => { const x = H?.[`${v}_${m}`]?.[i]; const b = /** @type {Record<string, number[]>} */ (BORNES)[v]; return fini(x) && x >= b[0] && x <= b[1] ? x : null; };

/**
 * Indices des heures du créneau [debutMs, finMs[ ; null si les heures de la réponse ne sont pas strictement croissantes.
 * @param {unknown} time secondes UTC @param {number} debutMs @param {number} finMs @returns {{ indices: number[], couvre: boolean } | null}
 */
export function heuresDuCreneau(time, debutMs, finMs) {
  if (!Array.isArray(time) || !time.every((t, i) => fini(t) && (i === 0 || t > time[i - 1]))) return null;
  const indices = time.map((t, i) => [t * 1000, i]).filter(([t]) => t >= debutMs && t < finMs).map(([, i]) => i);
  const voulues = Math.max(1, Math.ceil((finMs - debutMs) / 3.6e6));
  return { indices, couvre: indices.length >= voulues };
}

/**
 * Créneau d'une zone pour la sécurité (securite.js) et les espèces (especes.js), heure par heure. Le premier modèle sert ; le second
 * comble une heure inconnue du premier. Rafales et vent moyen : au plus fort des deux modèles quand les deux sont connus (lecture
 * prudente, D6-14 au BORD) ; vagues : la plus haute des deux. Visibilité : la plus basse. Orage : vrai dès qu'un modèle prévoit un
 * code d'orage ; faux seulement si toutes les heures ont un code connu sans orage. Écarts entre modèles rendus pour la Confiance.
 * @param {{ prevision: any, marine: any, debutMs: number, finMs: number, recueMs: number | null, maintenantMs: number, profondeurM?: number | null, cotiere?: boolean }} o
 */
export function creneauDe(o) {
  const P = o.prevision?.hourly, M = o.marine?.hourly, hp = heuresDuCreneau(P?.time, o.debutMs, o.finMs), hm = heuresDuCreneau(M?.time, o.debutMs, o.finMs);
  const [a, b] = MODELES.vent, [wa, wb] = MODELES.vagues;
  const deux = (/** @type {any} */ H, /** @type {string} */ v, /** @type {string} */ m1, /** @type {string} */ m2, /** @type {number} */ i, /** @type {(x: number, y: number) => number} */ f) => { const x = val(H, v, m1, i), y = val(H, v, m2, i); return x != null && y != null ? f(x, y) : x ?? y; };
  const ip = hp?.indices ?? [], im = hm?.indices ?? [];
  const ecartsF = ip.map((i) => { const x = val(P, "wind_gusts_10m", a, i), y = val(P, "wind_gusts_10m", b, i); return x != null && y != null ? Math.abs(x - y) : null; });
  // Accord du vent, comme au BORD (src/bord/v3/meteo.js, `secondModele`) : force du vent moyen de chaque modèle sur le créneau, direction
  // moyenne pondérée par la vitesse, écart en secteurs de 22,5° ; `force` : celle du modèle principal.
  const vent1 = ip.map((i) => val(P, "wind_speed_10m", a, i)), vent2 = ip.map((i) => val(P, "wind_speed_10m", b, i));
  const f1 = forceBeaufort(moyenneConnue(vent1)), f2 = forceBeaufort(moyenneConnue(vent2));
  const d1 = directionMoyenne(vent1, ip.map((i) => val(P, "wind_direction_10m", a, i))), d2 = directionMoyenne(vent2, ip.map((i) => val(P, "wind_direction_10m", b, i)));
  const ecartsV = im.map((i) => { const x = val(M, "wave_height", wa, i), y = val(M, "wave_height", wb, i); return x != null && y != null ? Math.abs(x - y) : null; });
  const codes = ip.map((i) => [val(P, "weather_code", a, i), val(P, "weather_code", b, i)]);
  const orage = codes.map(([x, y]) => (CODES_ORAGE.includes(/** @type {number} */ (x)) || CODES_ORAGE.includes(/** @type {number} */ (y)) ? true : x != null || y != null ? false : null));
  const maxi = (/** @type {(number | null)[]} */ l) => (l.length && l.every((x) => x != null) ? Math.max(.../** @type {number[]} */ (l)) : null);
  return {
    rafalesMs: ip.map((i) => deux(P, "wind_gusts_10m", a, b, i, Math.max)),
    ventMs: ip.map((i) => deux(P, "wind_speed_10m", a, b, i, Math.max)),
    visibiliteM: ip.map((i) => deux(P, "visibility", a, b, i, Math.min)),
    orage: ip.length ? orage : null,
    hm0M: im.map((i) => deux(M, "wave_height", wa, wb, i, Math.max)),
    periodePicS: im.map((i) => deux(M, "wave_peak_period", wa, wb, i, Math.min)),
    periodeMoyS: im.map((i) => deux(M, "wave_period", wa, wb, i, Math.min)),
    eauC: (() => { const l = im.map((i) => deux(M, "sea_surface_temperature", wa, wb, i, Math.min)).filter(fini); return l.length ? Math.min(...l) : null; })(),
    profondeurM: o.profondeurM ?? null, cotiere: o.cotiere,
    ageMin: fini(o.recueMs) && o.recueMs <= o.maintenantMs ? Math.round((o.maintenantMs - o.recueMs) / 6e4) : null,
    couvreCreneau: !!hp?.couvre && !!hm?.couvre,
    accord: { ecartRafalesMs: maxi(ecartsF), ecartBeaufort: f1 != null && f2 != null ? Math.abs(f1 - f2) : null, ecartSecteurs: d1 != null && d2 != null ? secteurs(d1, d2) : null, force: f1, ecartVaguesM: maxi(ecartsV) },
    ventDirDeg: ip.map((i) => val(P, "wind_direction_10m", a, i) ?? val(P, "wind_direction_10m", b, i)),
    vaguesDirDeg: im.map((i) => val(M, "wave_direction", wa, i) ?? val(M, "wave_direction", wb, i)),
    // Énergie convective (J/kg) : information seulement, aucune règle ne la lit (aucun seuil sourcé) ; l'orage vient du code temps.
    capeJkg: ip.map((i) => deux(P, "cape", a, b, i, Math.max)),
    dateISO: dateLocale(o.debutMs),
    sources: { vent: SOURCES.vent, vagues: SOURCES.vagues },
  };
}

/**
 * Lumière du créneau, heure par heure, et retour après le coucher du soleil (SEC_NUIT, critères « lumière » des espèces), depuis les
 * heures du soleil calculées sur l'appareil (src/core/soleil.js). Aube : de l'aube civile à une heure après le lever ; crépuscule : d'une
 * heure avant le coucher au crépuscule civil (HYPOTHÈSE de la phase 12 : la durée d'une heure n'est dans aucune source) ; nuit hors de
 * l'aube et du crépuscule civils. Position ou date inconnues : tout inconnu (null), jamais « jour ».
 * @param {string | null} dateISO @param {number} lat @param {number} lon @param {number} debutH heure locale décimale du départ @param {number} finH heure du retour
 */
export function soleilDuCreneau(dateISO, lat, lon, debutH, finH) {
  if (!dateISO || !fini(lat) || !fini(lon) || !fini(debutH) || !fini(finH) || finH <= debutH) return { lumiere: null, retourApresCoucher: null, soleil: null };
  const s = heuresSoleil(dateISO, lat, lon), H = LUMIERE.heureDoreeH;
  if ([s.dawn, s.sunrise, s.sunset, s.dusk].some((x) => !fini(x))) return { lumiere: null, retourApresCoucher: null, soleil: null };
  const aube = /** @type {number} */ (s.dawn), lever = /** @type {number} */ (s.sunrise), coucher = /** @type {number} */ (s.sunset), nuit = /** @type {number} */ (s.dusk);
  /** @type {("nuit" | "aube" | "jour" | "crepuscule")[]} */
  const lumiere = [];
  for (let h = debutH; h < finH; h += 1) { const m = h + 0.5; lumiere.push(m < aube || m > nuit ? "nuit" : m < lever + H ? "aube" : m > coucher - H ? "crepuscule" : "jour"); }
  return { lumiere, retourApresCoucher: finH > coucher, soleil: s };
}
/** Durée de « l'aube » et du « crépuscule » autour du lever et du coucher (HYPOTHÈSE). */
export const LUMIERE = Object.freeze({ heureDoreeH: 1 });
/** Instant (ms) d'une heure locale de Paris (heures décimales) à une date ISO (src/core/maree.js). */
export const instantLocal = (/** @type {string} */ dateISO, /** @type {number} */ h) => msAtLocal(dateISO, h);
