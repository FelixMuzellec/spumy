// MOTEUR BATEAU V3 — entrée : une sortie (bateau, créneau) et tes zones → verdict de sortie, zones classées, espèces de chaque zone
// (docs/SPEC-MOTEUR-BATEAU.md § 1 et § 9). La sécurité d'abord et jamais compensée ; puis la Favorabilité de la meilleure espèce
// ouverte ; la Confiance à côté, sans effet sur le rang. Sans bateau : aucun verdict, rien n'est classé (AC-P11-01).
// Module pur : ni réseau, ni stockage, ni horloge.
import { forceBeaufort, securite } from "./securite.js";
import { especesDeLaZone, ESPECE } from "./especes.js";
import { confianceEspece } from "./confiance.js";
import { bateauDeSortie, classerZones, distanceAbri, tempsDeRoute } from "./sortie.js";

export { VERDICT_PUBLIE } from "./parametres.js";

/**
 * @typedef {import("./especes.js").Zone & { lat: number, lon: number, nom?: string }} ZoneSortie
 * @typedef {import("./especes.js").Conditions & { accord?: { ecartRafalesMs?: number | null, ecartBeaufort?: number | null, ecartSecteurs?: number | null, ecartVaguesM?: number | null } }} CreneauZone
 */

/**
 * Évalue une sortie. `creneauDe(zone)` rend le créneau de la zone (données de donnees.js, complétées par ce que la personne a dit :
 * raz, retour après le coucher, BMS lu) ; la distance d'un abri vient du profil.
 * @param {{ profil?: any, saisie?: any, zones: ZoneSortie[], creneauDe: (z: ZoneSortie) => CreneauZone, joursAvant?: number, contexte?: import("./especes.js").Contexte }} o
 */
export function evaluerSortie(o) {
  const choisi = bateauDeSortie({ profil: o.profil, saisie: o.saisie });
  const profil = o.profil ?? null;
  const zones = o.zones.map((z) => {
    const c = { ...o.creneauDe(z), distanceAbriMilles: distanceAbri(z, profil) };
    const s = securite(c, choisi?.bateau ?? null), esp = especesDeLaZone(z, c, { contexte: o.contexte });
    const proposees = esp.proposees.map((f) => ({ ...f, confiance: confianceEspece(f, ESPECE[f.id], z, { ageMin: c.ageMin, joursAvant: o.joursAvant ?? 0, ventAccord: { ecartBeaufort: c.accord?.ecartBeaufort, ecartSecteurs: c.accord?.ecartSecteurs, force: (() => { const l = (Array.isArray(c.rafalesMs) ? c.rafalesMs : [c.rafalesMs]).filter((x) => typeof x === "number"); return l.length ? forceBeaufort(Math.max(...l)) : null; })() }, ecartVaguesM: c.accord?.ecartVaguesM, eauC: c.eauC }) }));
    return { id: z.id, nom: z.nom ?? z.id, etat: s.etat, securite: s, note: esp.reponse?.note ?? null, fourchette: esp.reponse?.fourchette ?? false, especes: proposees, nonProposees: esp.nonProposees, tempsMin: tempsDeRoute(z, profil) };
  });
  // Verdict de la sortie (on choisit sa zone) : « possible » s'il existe une zone sans alerte ; sinon « à vérifier » s'il en existe une
  // à vérifier ; sinon « non recommandée ». Sans bateau ni zone : aucun verdict.
  const rang = classerZones(zones, { tempsMaxMin: profil?.tempsMaxMin ?? null }), etats = zones.map((z) => z.etat);
  const verdict = !choisi || !zones.length ? null : etats.includes("SAFE") ? "possible" : etats.some((e) => e === "CAUTION" || e === "INSUFFICIENT_DATA") ? "a-verifier" : "non-recommandee";
  return { bateau: choisi, verdict, ...rang, rappels: zones[0]?.securite.rappels ?? [] };
}
