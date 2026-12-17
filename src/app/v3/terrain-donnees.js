// V3, phase 10 — le terrain du spot et ses leurres, en fonctions pures (MAP-09, AC-P4-04, AC-P4-05, T-MAP-02 ; SPOT-05,
// T-LEU-01 à 04). Chaque ligne croise une rubrique de la fiche avec le créneau retenu par le moteur : le sens vient des
// points du critère, jamais d'un calcul refait ici ; sans règle sourcée, aucun effet n'est annoncé. Une rubrique inconnue
// le dit avec sa raison ; aucune profondeur n'est dessinée.
import * as A from "../presentation/index.js";
import { conseilLeurres } from "../../bord/v3/leurres.js";
import { forceBeaufort } from "../../bord/v3/favorabilite.js";
import { fenetresFiche } from "./fiche-donnees.js";
import { REGLES, sens } from "./meteo-donnees.js";

/** @type {(x: unknown) => x is number} */
const fini = (x) => typeof x === "number" && Number.isFinite(x);
/** Niveau de preuve d'une rubrique : celui de sa meilleure source ; une déduction reste au mieux une hypothèse (4). @param {any} r @param {Record<string, any> | null} sources */
export function niveauRubrique(r, sources) {
  if (!r || r.statut === "INCONNU") return null;
  const n = (r.sources ?? []).map((/** @type {string} */ s) => sources?.[s]?.niveau).filter(fini);
  const meilleur = n.length ? Math.min(...n) : null;
  return r.statut === "INFÉRÉ" ? Math.max(4, meilleur ?? 4) : meilleur;
}
/** Rubrique prête à l'écran : texte et niveau, ou raison de l'inconnu. @param {any} r @param {Record<string, any> | null} sources */
const rubrique = (r, sources) => (r && r.statut !== "INCONNU" && r.texte ? { texte: A.texteFiche(r.texte), niveau: niveauRubrique(r, sources), raison: null } : { texte: null, niveau: null, raison: A.texteFiche(r?.raison ?? "non documenté") });

/**
 * Terrain du spot ce jour-là. @param {any} v vue du spot @param {any} fiche @param {Record<string, any> | null} K connaissances @param {Record<string, any> | null} sources
 * @param {{ houle: number | null } | null} c conditions de l'heure du créneau
 */
export function terrain(v, fiche, K, sources, c) {
  const env = fiche?.environment ?? {}, f = v.retenu?.ev.favorabilite ?? null;
  const crit = (/** @type {string} */ k) => f?.criteres.find((/** @type {any} */ x) => x.cle === k) ?? null;
  const regle = (/** @type {keyof typeof REGLES} */ k) => K?.[REGLES[k]] ?? null;
  const ligne = (/** @type {string} */ cle, /** @type {string} */ titre, /** @type {any} */ x, /** @type {any[]} */ regles, /** @type {any} */ fi, /** @type {string} */ sinon) => ({ cle, titre, regles: regles.filter(Boolean), fiche: fi,
    effet: regles[0] && x ? sens(fini(x.pts) ? x.pts : null, x.max) : "inconnu", jour: x ? `${A.texteSource(x.raison)}${fini(x.pts) ? ` : ${A.nombre(x.pts, x.pts % 1 ? 1 : 0)} points sur ${x.max}` : ""}` : sinon });
  const fen = fenetresFiche(fiche), max = fiche?.safety?.houle_max_m, hMax = max?.statut !== "INCONNU" && fini(max?.valeur) ? max.valeur : null, houle = c?.houle ?? null;
  const sans = v.creneaux.length ? "aucun créneau notable ce jour-là" : v.fenetre;
  const lignes = [
    ligne("maree", "Marée et fenêtres du spot", crit("fenetre"), [regle("fenetre")], { texte: fen.length ? fen.map((/** @type {any} */ w) => A.texteFiche(w.libelle)).join(" ; ") : null, niveau: fen.length ? 4 : null, raison: "aucune fenêtre de marée documentée pour ce poste" }, sans),
    ligne("exposition", "Exposition au vent du jour", crit("vent"), [regle("vent")], rubrique(env.exposition, sources), sans),
    ligne("courant", "Courant et coefficient", crit("coef"), [regle("coef"), regle("courant")], rubrique(env.courant, sources), sans),
    { cle: "houle", titre: "Houle et limite du spot", regles: [regle("houle")].filter(Boolean), fiche: { texte: hMax != null ? `houle supportée par le poste : ${A.nombre(hMax, 1)} m` : null, niveau: hMax != null ? niveauRubrique(max, sources) : null, raison: "houle supportée par le poste non documentée" },
      effet: houle == null || hMax == null ? "inconnu" : houle > hMax ? "defav" : "neutre", jour: houle == null ? "houle inconnue au poste" : hMax == null ? `houle de ${A.nombre(houle, 1)} m, limite du poste inconnue` : houle > hMax ? `houle de ${A.nombre(houle, 1)} m, au-delà de la limite du poste (${A.nombre(hMax, 1)} m)` : `houle de ${A.nombre(houle, 1)} m, sous la limite du poste (${A.nombre(hMax, 1)} m)` },
  ];
  const nom = { maree: "la marée", exposition: "le vent", courant: "le coefficient", houle: "la houle" }, l = (/** @type {string} */ e) => lignes.filter((x) => x.effet === e).map((x) => nom[/** @type {keyof typeof nom} */ (x.cle)]);
  const et = (/** @type {string[]} */ x) => (x.length > 1 ? `${x.slice(0, -1).join(", ")} et ${x[x.length - 1]}` : x[0]), fav = l("fav"), def = l("defav"), inc = l("inconnu");
  const verdict = [fav.length && `Favorables : ${et(fav)}`, def.length && `défavorables : ${et(def)}`, inc.length && `inconnus : ${et(inc)}`].filter(Boolean).join(" ; ");
  const contexte = [["milieu", "Milieu"], ["fond", "Fond"], ["structures", "Structures"], ["profondeur", "Profondeur"]].map(([k, titre]) => ({ cle: k, titre, ...rubrique(env[k], sources) }));
  return { lignes, contexte, verdict: verdict ? `${verdict[0].toUpperCase()}${verdict.slice(1)}.` : "Aucun effet établi ce jour-là." };
}

/** Situation du créneau pour le conseil de leurres ; chaque inconnue reste null. @param {any} v @param {any} fiche @param {any} c conditions au début du créneau @param {number} mois @param {{ regime: any, abriHoule?: boolean } | null} spot @returns {import("../../bord/v3/leurres.js").Situation} */
export function situation(v, fiche, c, mois, spot) {
  const crit = v.retenu?.ev.favorabilite.criteres ?? [], g = (/** @type {string} */ k) => crit.find((/** @type {any} */ x) => x.cle === k), env = fiche?.environment ?? {}, val = (/** @type {any} */ r) => (r && r.statut !== "INCONNU" ? r.valeur ?? null : null);
  const L = /** @type {Record<string, any>} */ ({ aube: "aube", "crépuscule": "crepuscule", "plein jour": "jour", nuit: "nuit", "nuit d'hiver": "nuit" }), coef = Number((/^coefficient (\d+)/.exec(g("coef")?.raison ?? "") ?? [])[1]), cf = val(env.courant)?.courantFort, contact = val(env.fond)?.gratter, prof = val(env.profondeur)?.classe;
  return { mois, lumiere: L[g("lumiere")?.raison ?? ""] ?? null, nuagesPct: c?.nuages ?? null, houleM: c?.houle ?? null, regime: spot?.regime ?? "roche", abriHoule: spot?.abriHoule === true, eauC: c?.eau ?? null, coef: Number.isFinite(coef) ? coef : null, forceVent: forceBeaufort(c?.vent), expo: g("vent")?.expo ?? null,
    profondeur: ["estran", "peu", "tombant"].includes(prof) ? prof : null, contactFond: ["oui", "texan", "non"].includes(contact) ? contact : null, courantFort: cf && Number.isFinite(coef) ? coef >= cf.above : null };
}
export { conseilLeurres };
