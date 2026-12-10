// MOTEUR BORD V3 — assemblage (contrat 02). Un créneau : sécurité, Favorabilité, Confiance, chacune à part ; un spot :
// la fenêtre qui sert au rang est la meilleure fenêtre SAFE à note complète du jour (AP-11), sinon la meilleure borne
// basse pour l'ordre d'affichage du groupe « à vérifier ». Le classement (classement.js) ne lit que ce résumé.
import { confiance, dimAccord, dimCouverture, dimDonnees, dimPreuvesPoste, dimPreuvesRegles, publier } from "./confiance.js";
import { favorabilite } from "./favorabilite.js";
import { EAU_CHAUDE_C } from "./parametres.js";
import { securite } from "./securite.js";

export * from "./parametres.js";
export { classer } from "./classement.js";
export { confiance, publier } from "./confiance.js";
export { favorabilite, forceBeaufort, presence } from "./favorabilite.js";
export { securite, ETATS, NON_EVALUES, REGLES } from "./securite.js";

const fini = (x) => typeof x === "number" && Number.isFinite(x);

/** Déclencheurs de la Confiance actifs pour ce créneau (PT9-09), lus sur la Favorabilité calculée et les entrées. */
export function declencheursActifs(c, f) {
  const age = c.prevision?.ageMin, coef = f.criteres.find((x) => x.cle === "coef"), lum = f.criteres.find((x) => x.cle === "lumiere");
  return {
    prevision6a12h: fini(age) && age >= 360 && age <= 720,
    unSeulModele: !fini(c.accord?.ecartBeaufort),
    plageCoefInferee: coef?.plageInferee === true,
    eauChaude: fini(c.eauC) && c.eauC > EAU_CHAUDE_C,
    bonusNuitHiver: lum?.bonusNuitHiver === true,
    luneVisible: c.lumiere === "nuit" && c.luneVisible === true,
    cielCouvert: c.lumiere === "jour" && fini(c.nebulositePct) && c.nebulositePct > 80,
    cotentinPrintemps: c.cotentin === true && [3, 4, 5].includes(c.mois),
    plancherAbri: f.presence?.plancherAbri === true,
    eauLointaine: fini(c.eauC) && !(fini(c.eauMailleKm) && c.eauMailleKm <= 15),
  };
}

/**
 * Un créneau. c : entrées de la Favorabilité (favorabilite.js), de la sécurité (securite.js) et de la Confiance :
 * { prevision: { ageMin, couvreCreneau }, joursAvant, accord: { ecartBeaufort, ecartSecteurs }, fiche: { statut,
 * positionControlee }, luneVisible, nebulositePct, cotentin, eauMailleKm }.
 */
export function evaluerCreneau(c) {
  const s = securite(c), f = favorabilite(c);
  const couverture = f.criteres.reduce((a, x) => a + (fini(x.pts) ? x.max : 0), 0) / 100;
  const dims = {
    donnees: dimDonnees({ ageMin: c.prevision?.ageMin, joursAvant: c.joursAvant }),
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
export function lacunes(spot, ev) {
  const l = [];
  if (ev.securite.etat === "CAUTION" || ev.securite.etat === "INSUFFICIENT_DATA") l.push(...ev.securite.raisons.filter((r) => r.etat === ev.securite.etat || r.etat === "CAUTION" || r.etat === "INSUFFICIENT_DATA").map((r) => r.texte));
  if (ev.favorabilite.publication !== "nombre" && !ev.favorabilite.horsPlage) l.push("note incomplète");
  if (spot.positionControlee !== true) l.push("position non contrôlée");
  if (spot.accesConnu !== true) l.push("accès inconnu");
  return [...new Set(l)];
}

const nonRecommande = (ev) => ev.securite.etat === "DANGER" || ev.securite.etat === "BLOCKED";
const parBorneBasse = (a, b) => (b.ev.favorabilite.bas ?? -1) - (a.ev.favorabilite.bas ?? -1);

/** Créneau qui sert au spot : meilleure fenêtre SAFE à note complète (AP-11) ; sinon meilleure borne basse notable. */
export function meilleurCreneau(evalues) {
  const notables = evalues.filter(({ ev }) => !nonRecommande(ev));
  const completes = notables.filter(({ ev }) => ev.securite.etat === "SAFE" && ev.favorabilite.publication === "nombre");
  return [...(completes.length ? completes : notables)].sort(parBorneBasse)[0] || null;
}

/** Largeur de l'intervalle pour le classement : 0 seulement pour une note complète ; sinon null si elle n'existe pas. */
const largeur = (f) => (f.publication === "nombre" ? 0 : f.haut != null && f.bas != null && f.haut > f.bas ? f.haut - f.bas : null);

/**
 * Résumé d'un spot pour le classement depuis ses créneaux évalués : [{ creneau, ev }]. La meilleure fenêtre SAFE à note
 * complète sert au rang ; sinon le spot va dans « à vérifier », ordonné par sa meilleure borne basse.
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
