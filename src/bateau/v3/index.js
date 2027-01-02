// MOTEUR BATEAU V3 — entrée : une sortie (bateau, créneau) et tes zones → verdict de sortie, zones classées, espèces de chaque zone
// (docs/SPEC-MOTEUR-BATEAU.md § 1 et § 9). La sécurité d'abord et jamais compensée ; puis la Favorabilité de la meilleure espèce
// ouverte ; la Confiance à côté, sans effet sur le rang. Sans bateau : aucun verdict, rien n'est classé (AC-P11-01).
// Module pur : ni réseau, ni stockage, ni horloge.
import { RAPPELS, securite } from "./securite.js";
import { especesDeLaZone, ESPECE } from "./especes.js";
import { confianceEspece } from "./confiance.js";
import { bateauDeSortie, classerZones, distanceAbri, tempsDeRoute } from "./sortie.js";

export { VERDICT_PUBLIE } from "./parametres.js";

/**
 * @typedef {import("./especes.js").Zone & { lat: number, lon: number, nom?: string }} ZoneSortie
 * @typedef {import("./especes.js").Conditions & { accord?: { ecartRafalesMs?: number | null, ecartBeaufort?: number | null, ecartSecteurs?: number | null, force?: number | null, ecartVaguesM?: number | null } }} CreneauZone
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
    // Ce que la zone dit d'elle-même (raz, profondeur, côte) l'emporte : la sécurité et les espèces lisent la même zone (revue R2, bloquant 1).
    const brut = o.creneauDe(z), c = { ...brut, raz: z.raz === true || brut.raz === true, /* raz dit par la zone ou par le créneau : l'un suffit (revue de la session 10) */ profondeurM: z.profondeurM ?? brut.profondeurM, cotiere: z.cotiere ?? brut.cotiere, distanceAbriMilles: distanceAbri(z, profil) };
    const s = securite(c, choisi?.bateau ?? null), esp = especesDeLaZone(z, c, { contexte: o.contexte });
    const proposees = esp.proposees.map((f) => ({ ...f, confiance: confianceEspece(f, ESPECE[f.id], z, { ageMin: c.ageMin, joursAvant: o.joursAvant, ventAccord: { ecartBeaufort: c.accord?.ecartBeaufort, ecartSecteurs: c.accord?.ecartSecteurs, force: c.accord?.force }, ecartVaguesM: c.accord?.ecartVaguesM, eauC: c.eauC }) }));
    // Zone « non recommandée » : aucune note rendue (la sécurité ne se compense pas, rien à côté de « non recommandé »).
    const nr = s.etat === "DANGER", bmsNonLu = c.bmsEnCours == null;
    return { id: z.id, nom: z.nom ?? z.id, etat: s.etat, securite: s, note: nr ? null : esp.reponse?.note ?? null, noteMax: nr ? null : esp.reponse?.noteMax ?? null, fourchette: esp.reponse?.fourchette ?? false, especes: proposees, nonProposees: esp.nonProposees, tempsMin: tempsDeRoute(z, profil), bmsNonLu };
  });
  // Verdict de la sortie (on choisit sa zone), sur les zones à portée : « possible » s'il en existe une sans alerte ; sinon « à vérifier » ;
  // une zone sans alerte seulement « Plus loin » : « possible plus loin » ; sinon « non recommandée ». Sans bateau ni zone : aucun verdict.
  const rang = classerZones(zones, { tempsMaxMin: profil?.tempsMaxMin ?? null }), loin = new Set(rang.plusLoin.map((z) => z.id));
  const ici = zones.filter((z) => !loin.has(z.id)).map((z) => z.etat), la = zones.filter((z) => loin.has(z.id)).map((z) => z.etat);
  const verdict = !choisi || !zones.length ? null : ici.includes("SAFE") ? "possible" : ici.some((e) => e === "CAUTION" || e === "INSUFFICIENT_DATA") ? "a-verifier" : la.includes("SAFE") ? "possible-plus-loin" : "non-recommandee";
  // Rappels de la sortie (SEC_RAPPELS), toujours ; BMS non lu sur une zone au moins : rappel ajouté (le même texte que securite.js).
  const rappels = zones.some((z) => z.bmsNonLu) ? securite({ bmsEnCours: null }, { categorie: "A", armement: "hauturier" }).rappels : RAPPELS;
  return { bateau: choisi, verdict, ...rang, rappels };
}
