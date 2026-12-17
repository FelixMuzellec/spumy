// MOTEUR BORD V3 — sécurité d'un spot à une heure choisie (onglet Météo, AC-P5-01, CT-02). Mêmes règles et mêmes données que les
// créneaux (securite.js), lues sur l'heure affichée : le panneau ne montre jamais la sécurité d'une autre heure. Rien n'est noté ici.
import { mareeDuPort, nuitPendant, pleinesMers, portDe } from "./creneaux.js";
import { forceBeaufort } from "./favorabilite.js";
import { accesFermeLe, entreesFiche, pleineMerPendant } from "./fiche.js";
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
  return securite({ ...entreesFiche(spot), ...(accesFermeLe(spot, o.dateISO) ? { fermetureOfficielle: true } : {}), ...meteo, coef: proche?.coef ?? null, pleineMer: port ? pleineMerPendant(spot, pleinesMers(o.dateISO, port.cle, o.registre), o.ms, fin) : null, nuit: nuitPendant(o.heure, o.heure + 1, soleil), consignesActives: spot.consignes, vigilance: o.vigilance });
}
