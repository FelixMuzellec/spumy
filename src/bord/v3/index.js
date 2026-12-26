// MOTEUR BORD V3 — assemblage (contrat 02). Un créneau : sécurité, Favorabilité, Confiance, chacune à part ; un spot :
// la fenêtre qui sert au rang est la meilleure fenêtre SAFE à note complète du jour (AP-11), sinon la meilleure borne
// basse pour l'ordre d'affichage du groupe « à vérifier ». Le classement (classement.js) ne lit que ce résumé.
/** @typedef {import("./types.js").Creneau} Creneau */
/** @typedef {import("./types.js").Favorabilite} Favorabilite */
/** @typedef {import("./types.js").Evaluation} Evaluation */
/** @typedef {import("./types.js").CreneauEvalue} CreneauEvalue */
/** @typedef {import("./types.js").SpotClasse} SpotClasse */
/** @typedef {import("./types.js").Declencheurs} Declencheurs */
/** @typedef {{ id: string, positionControlee?: boolean, accesConnu?: boolean }} SpotFiche */
import { confiance, dimAccord, dimCouverture, dimDonnees, dimPreuvesPoste, dimPreuvesRegles, publier } from "./confiance.js";
import { creneauxGardes } from "./creneaux.js";
import { favorabilite, forceBeaufort } from "./favorabilite.js";
import { accesFermeLe, entreesFiche } from "./fiche.js";
import { meteoCreneau } from "./meteo.js";
import { EAU_CHAUDE_C } from "./parametres.js";
import { regleFermeture, regleHoule, reglePrevision, regleVent, regleVigilance, securite } from "./securite.js";
import { msAtLocal } from "../../core/maree.js";

export * from "./parametres.js";
export { securiteHeure } from "./heure.js";
export { classer } from "./classement.js";
export { confiance, publier } from "./confiance.js";
export { favorabilite, forceBeaufort, presence } from "./favorabilite.js";
export { lireFiche, entreesFiche } from "./fiche.js";
export { creneauxDuJour } from "./creneaux.js";
export { serieOpenMeteo, meteoCreneau } from "./meteo.js";
export { securite, ETATS, NON_EVALUES, REGLES } from "./securite.js";

/** @type {(x: unknown) => x is number} */
const fini = (x) => typeof x === "number" && Number.isFinite(x);

/** Âge de la donnée lue la plus ancienne : prévision ou mer, chacune a le sien (CT-34). @param {Creneau} c */
const agePire = (c) => { const a = c.prevision?.ageMin; return fini(a) && fini(c.ageMerMin) ? Math.max(a, c.ageMerMin) : a; };
/** Déclencheurs liés aux données (âge de la prévision, nombre de modèles). @param {Creneau} c */
const declencheursDonnees = (c) => {
  const age = agePire(c);
  return { prevision6a12h: fini(age) && age >= 360 && age <= 720, unSeulModele: !fini(c.accord?.ecartBeaufort) };
};
/** Déclencheurs liés à l'eau (eau chaude, maille lointaine, plancher de l'abri). @param {Creneau} c @param {Favorabilite} f */
const declencheursEau = (c, f) => ({
  eauChaude: fini(c.eauC) && c.eauC > EAU_CHAUDE_C,
  eauLointaine: fini(c.eauC) && !(fini(c.eauMailleKm) && c.eauMailleKm <= 15),
  plancherAbri: f.presence?.plancherAbri === true,
  regimeDeduit: c.regimeDeduit === true,
});
/** Ciel « sans nuages » pour la lune visible (AP-08) : moins de 20 % de ciel couvert (INFÉRÉ, seuil « Ciel clair » de l'écran) ; nuages inconnus : la lune compte. */
const CIEL_CLAIR_PCT = 20;
/** Déclencheurs liés aux règles (plage inférée, nuit d'hiver, lune, nuages, Cotentin au printemps). @param {Creneau} c @param {Favorabilite} f */
const declencheursRegles = (c, f) => ({
  plageCoefInferee: f.criteres.some((x) => x.cle === "coef" && x.plageInferee === true),
  bonusNuitHiver: f.criteres.some((x) => x.cle === "lumiere" && x.bonusNuitHiver === true),
  luneVisible: c.lumiere === "nuit" && c.luneVisible === true && !(fini(c.nebulositePct) && c.nebulositePct >= CIEL_CLAIR_PCT),
  cielCouvert: c.lumiere === "jour" && fini(c.nebulositePct) && c.nebulositePct > 80,
  cotentinPrintemps: c.cotentin === true && (c.mois === 3 || c.mois === 4 || c.mois === 5),
});

/** Déclencheurs de la Confiance actifs pour ce créneau (PT9-09). @param {Creneau} c @param {Favorabilite} f @returns {Declencheurs} */
export const declencheursActifs = (c, f) => ({ ...declencheursDonnees(c), ...declencheursEau(c, f), ...declencheursRegles(c, f) });

/**
 * Un créneau. c : entrées de la Favorabilité (favorabilite.js), de la sécurité (securite.js) et de la Confiance :
 * { prevision: { ageMin, couvreCreneau }, joursAvant, accord: { ecartBeaufort, ecartSecteurs }, fiche: { statut,
 * positionControlee }, luneVisible, nebulositePct, cotentin, eauMailleKm }.
 * @param {Creneau} c @returns {Evaluation}
 */
export function evaluerCreneau(c) {
  const s = securite(c), f = favorabilite(c);
  const couverture = f.criteres.reduce((a, x) => a + (fini(x.pts) ? x.max : 0), 0) / 100;
  const dims = {
    donnees: dimDonnees({ ageMin: agePire(c), joursAvant: c.joursAvant }),
    couverture: dimCouverture(couverture),
    accord: dimAccord(c.accord || {}),
    preuvesRegles: dimPreuvesRegles(f.criteres),
    preuvesPoste: dimPreuvesPoste(c.fiche || {}),
    domaine: 100,
  };
  const conf = confiance(dims, declencheursActifs(c, f));
  const affichage = s.etat === "DANGER" || s.etat === "BLOCKED" ? "non recommandé" : publier(f.publication, conf.niveau);
  return { securite: s, favorabilite: f, confiance: conf, affichage };
}

/** Lacunes qui mettent un spot « à vérifier » (AP-11, D6-18), jamais déduites du chiffre de la Confiance. */
/** @param {SpotFiche} spot @param {Evaluation} ev @returns {string[]} */
export function lacunes(spot, ev) {
  /** @type {string[]} */
  const l = [];
  if (ev.securite.etat === "CAUTION" || ev.securite.etat === "INSUFFICIENT_DATA") l.push(...ev.securite.raisons.filter((r) => r.etat === ev.securite.etat || r.etat === "CAUTION" || r.etat === "INSUFFICIENT_DATA").map((r) => r.texte));
  if (ev.favorabilite.publication !== "nombre" && !ev.favorabilite.horsPlage) l.push("note incomplète");
  if (spot.positionControlee !== true) l.push("position non contrôlée");
  if (spot.accesConnu !== true) l.push("accès inconnu");
  return [...new Set(l)];
}

/** @param {Evaluation} ev */
const nonRecommande = (ev) => ev.securite.etat === "DANGER" || ev.securite.etat === "BLOCKED";
/** @param {CreneauEvalue} a @param {CreneauEvalue} b */
const parBorneBasse = (a, b) => (b.ev.favorabilite.bas ?? -1) - (a.ev.favorabilite.bas ?? -1);

/** Créneau qui sert au spot : meilleure fenêtre SAFE à note complète (AP-11) ; sinon meilleure borne basse notable. */
/** @param {CreneauEvalue[]} evalues @returns {CreneauEvalue | null} */
export function meilleurCreneau(evalues) {
  const notables = evalues.filter(({ ev }) => !nonRecommande(ev));
  const completes = notables.filter(({ ev }) => ev.securite.etat === "SAFE" && ev.favorabilite.publication === "nombre");
  return [...(completes.length ? completes : notables)].sort(parBorneBasse)[0] || null;
}

/** Largeur de l'intervalle pour le classement : 0 seulement pour une note complète ; sinon null si elle n'existe pas. */
/** @param {Favorabilite} f @returns {number | null} */
const largeur = (f) => (f.publication === "nombre" ? 0 : f.haut != null && f.bas != null && f.haut > f.bas ? f.haut - f.bas : null);

/**
 * Résumé d'un spot pour le classement depuis ses créneaux évalués : [{ creneau, ev }]. La meilleure fenêtre SAFE à note
 * complète sert au rang ; sinon le spot va dans « à vérifier », ordonné par sa meilleure borne basse.
 * @param {SpotFiche} spot @param {CreneauEvalue[]} evalues
 * @param {{ trajetMin?: number | null, trajetVerifie?: boolean, accesFerme?: boolean }} [o]
 * @returns {SpotClasse & { fenetre: string | null, lacunes: string[] }}
 */
export function resumeSpot(spot, evalues, { trajetMin = null, trajetVerifie = false, accesFerme = false } = {}) {
  const m = meilleurCreneau(evalues);
  const base = { id: spot.id, trajetMin, trajetVerifie, accesFerme, confiance: m?.ev.confiance.score ?? null };
  if (!m) {
    return { ...base, securite: evalues[0]?.ev.securite.etat ?? "INSUFFICIENT_DATA", aVerifier: true, fav: null, favLargeur: null,
      horsPlage: evalues.some(({ ev }) => ev.favorabilite.horsPlage), fenetre: null, lacunes: ["aucun créneau notable"] };
  }
  const f = m.ev.favorabilite, l = lacunes(spot, m.ev);
  return { ...base, securite: m.ev.securite.etat, aVerifier: l.length > 0, fav: f.bas, favLargeur: largeur(f), horsPlage: f.horsPlage, fenetre: m.creneau, lacunes: l };
}

/**
 * Journée d'un spot (créneaux de sa fiche, météo de son point, sécurité, note, Confiance) : { creneaux, resume, raison }.
 * Sans créneau : le spot va dans « à vérifier » avec la raison (« Fenêtre non déterminable », REC-09).
 * @param {import("./fiche.js").SpotV3} spot @param {string} dateISO
 * @param {{ registre: import("./creneaux.js").RegistrePorts, serie: import("./meteo.js").Serie | null, maintenantMs: number, joursAvant?: number,
 *   vigilance?: Creneau["vigilance"], vigilanceDe?: (c: { debutMs: number, finMs: number }) => Creneau["vigilance"], trajetMin?: number | null, trajetVerifie?: boolean, accesFerme?: boolean, depuisMs?: number | null }} o
 * `vigilanceDe` : vigilance de chaque créneau, jour par jour (CT-42) ; sinon `vigilance` vaut pour tous. `depuisMs` : seulement les créneaux en cours ou à venir à cet instant (Home : Félix, 17 déc. 2026, 13 h 47) ; `termine` : il y en avait, tous passés.
 */
export function evaluerJournee(spot, dateISO, o) {
  const jour = creneauxGardes(spot, dateISO, o.registre), depuis = o.depuisMs ?? -Infinity;
  const creneaux = jour.creneaux.filter((c) => c.finMs > depuis), termine = creneaux.length === 0 && jour.creneaux.length > 0, raison = termine ? "plus aucun créneau aujourd'hui" : jour.raison;
  const fixes = entreesFiche(spot);
  const evalues = creneaux.map((c) => {
    const meteo = o.serie ? meteoCreneau(o.serie, c.debutMs, c.finMs, o.maintenantMs, forceBeaufort) : { prevision: { ageMin: null, couvreCreneau: false } };
    const entree = { ...fixes, ...meteo, mois: c.mois, fenetre: c.priorite, coef: c.coef, lumiere: c.lumiere, nuit: c.nuit, pleineMer: c.pleineMer, luneVisible: c.luneVisible,
      consignesActives: spot.consignes, vigilance: o.vigilanceDe ? o.vigilanceDe(c) : o.vigilance, joursAvant: o.joursAvant ?? 0 };
    return { creneau: `${fmt(c.debutDec)}–${fmt(c.finDec)}`, raccourci: c.raccourci, debutMs: c.debutMs, finMs: c.finMs, debutDec: c.debutDec, finDec: c.finDec, ev: evaluerCreneau(entree) };
  });
  const resume = resumeSpot(spot, evalues, { trajetMin: o.trajetMin ?? null, trajetVerifie: o.trajetVerifie === true, accesFerme: o.accesFerme === true || accesFermeLe(spot, dateISO) });
  // Sans fenêtre documentée (pas « toutes passées ») : la sécurité commune sur la journée entière (Félix, 24 déc. 2026).
  const journee = jour.creneaux.length ? null : dangerJournee(spot, dateISO, o);
  if (evalues.length) return { creneaux: evalues, resume, raison, termine, journee };
  const prudence = journee && journee.ev.securite.etat !== "DANGER" && journee.ev.securite.etat !== "BLOCKED" ? journee.ev.securite.raisons.filter((r) => r.etat === "CAUTION" && !r.inconnue).map((r) => r.texte) : [];
  return { creneaux: evalues, resume: { ...resume, ...(journee ? { securite: journee.ev.securite.etat } : {}), lacunes: [`Fenêtre non déterminable : ${raison}`, ...prudence] }, raison, termine, journee };
}

/** Règles de sécurité communes à tous les spots, lisibles sans créneau : fermeture, vent et rafales, âge de la prévision, houle, vigilance. */
const REGLES_JOURNEE = [regleFermeture, regleVent, reglePrevision, regleHoule, regleVigilance];

/**
 * Spot sans créneau (aucune fenêtre de marée documentée) : les règles de sécurité communes lues sur la journée entière, de minuit à minuit à
 * Paris (Félix, 24 déc. 2026, vers 10 h 40). Un danger avéré rend le spot « Non recommandé », avec sa raison ; une condition de prudence (force 5,
 * vigilance jaune) est dite parmi ses raisons « à vérifier ». Sa Favorabilité reste « Fenêtre non déterminable » ; aucune règle n'est assouplie.
 * null : pas de météo, ou rien de connu contre lui sur la journée.
 * @param {import("./fiche.js").SpotV3} spot @param {string} dateISO
 * @param {{ serie: import("./meteo.js").Serie | null, maintenantMs: number, vigilance?: Creneau["vigilance"], vigilanceDe?: (c: { debutMs: number, finMs: number }) => Creneau["vigilance"] }} o
 * @returns {CreneauEvalue | null}
 */
export function dangerJournee(spot, dateISO, o) {
  if (!o.serie) return null;
  const debutMs = msAtLocal(dateISO, 0), finMs = msAtLocal(dateISO, 24), jour = { debutMs, finMs };
  const s = securite({ ...entreesFiche(spot), ...meteoCreneau(o.serie, debutMs, finMs, o.maintenantMs, forceBeaufort), vigilance: o.vigilanceDe ? o.vigilanceDe(jour) : o.vigilance }, REGLES_JOURNEE);
  // Un danger avéré, ou une condition qui appelle la prudence (force 5, vigilance jaune : relecture séparée) : dite, jamais tue. Une donnée inconnue seule ne change rien.
  const dit = s.etat === "DANGER" || s.etat === "BLOCKED" || s.raisons.some((r) => r.etat === "CAUTION" && !r.inconnue);
  if (!dit) return null;
  const etat = s.etat; // le pire l'emporte : une inconnue (INSUFFICIENT_DATA) reste au-dessus de la prudence (relecture séparée)
  return /** @type {CreneauEvalue} */ (/** @type {unknown} */ ({ creneau: "journée", journee: true, debutMs, finMs, debutDec: 0, finDec: 24, raccourci: false,
    ev: { securite: { ...s, etat }, favorabilite: null, confiance: null, affichage: etat === "DANGER" || etat === "BLOCKED" ? "non recommandé" : "aucune" } }));
}

/** Heure décimale en « HH:MM » (heure de Paris, au-delà de 24 h ramenée sur le jour suivant). @param {number} dec */
export function fmt(dec) {
  const m = Math.round((((dec % 24) + 24) % 24) * 60);
  return `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}
