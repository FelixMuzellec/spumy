// MOTEUR BORD V3 — sécurité d'un spot à une heure choisie (onglet Météo, AC-P5-01, CT-02). Mêmes règles et mêmes données que les
// créneaux (securite.js), lues sur l'heure affichée : le panneau ne montre jamais la sécurité d'une autre heure. Rien n'est noté ici.
import { duCoteBasseMer, mareeDuPort, nuitPendant, portDe } from "./creneaux.js";
import { forceBeaufort } from "./favorabilite.js";
import { accesFermeLe, entreesFiche } from "./fiche.js";
import { meteoCreneau } from "./meteo.js";
import { securite } from "./securite.js";
import { heuresSoleil } from "../../core/soleil.js";

/**
 * Sécurité de l'heure [ms, ms + 1 h]. Le coefficient est celui de la pleine mer la plus proche du même jour ; inconnu, la règle de courant
 * le dit. Sans série météo : « à vérifier », jamais « aucune alerte ».
 * @param {import("./fiche.js").SpotV3} spot
 * @param {{ ms: number, dateISO: string, heure: number, registre: import("./creneaux.js").RegistrePorts, serie: import("./meteo.js").Serie | null, maintenantMs: number,
 *   vigilance?: import("./types.js").Creneau["vigilance"] }} o `heure` : heure décimale de Paris
 */
export function securiteHeure(spot, o) {
  const port = portDe(spot, o.registre), fin = o.ms + 36e5;
  const pm = port ? mareeDuPort(o.dateISO, port.cle, o.registre).events.filter((/** @type {any} */ e) => e.type === "PM" && Number.isFinite(e.coef)) : [];
  const proche = pm.reduce((/** @type {any} */ a, /** @type {any} */ e) => (!a || Math.abs(e.ms - o.ms) < Math.abs(a.ms - o.ms) ? e : a), null);
  const soleil = Number.isFinite(spot.lat) && Number.isFinite(spot.lon) ? heuresSoleil(o.dateISO, spot.lat, spot.lon) : null;
  const meteo = o.serie ? meteoCreneau(o.serie, o.ms, fin, o.maintenantMs, forceBeaufort) : { prevision: { ageMin: null, couvreCreneau: false } };
  // Poste atteint autour de la basse mer (Félix, 17 déc. 2026, 21 h 13) : une heure à cheval sur la mi-marée prend le côté le plus prudent.
  const eau = port ? [[o.ms, fin], [o.ms, o.ms + 6e4], [fin - 6e4, fin]].map(([a, b]) => duCoteBasseMer(spot, o.dateISO, port.cle, o.registre, a, b).pleineMer).find(Boolean) ?? null : null;
  return securite({ ...entreesFiche(spot), ...(accesFermeLe(spot, o.dateISO) ? { fermetureOfficielle: true } : {}), ...meteo, coef: proche?.coef ?? null, pleineMer: eau, nuit: nuitPendant(o.heure, o.heure + 1, soleil), consignesActives: spot.consignes, vigilance: o.vigilance });
}
