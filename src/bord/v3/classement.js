// MOTEUR BORD V3 — classement (contrat 02 § 4 ; § 9.1.6 et § 9.1.7 du référentiel ; V3-007, V3-016, REC-04, REC-05 ;
// AP-05, AP-11). Une fonction par étape (K-29). Aucun score composite ; la Confiance n'est lue ni pour l'éligibilité ni pour
// l'ordre (PF-08) ; la boîte à leurres et les champs V2 de Pertinence ne sont jamais lus (REC-02, REC-10).
/** @typedef {import("./types.js").SpotClasse} SpotClasse */
/** @typedef {import("./types.js").Classement} Classement */
import { AFFICHES, AFFICHES_MAX, PROCHE_MIN, TRAJET_MAX_MIN } from "./parametres.js";

/** @type {(x: unknown) => x is number} */
const minutes = (x) => typeof x === "number" && Number.isFinite(x) && x >= 0;
/** @param {SpotClasse} s @returns {number} */
const note = (s) => (typeof s.fav === "number" && Number.isFinite(s.fav) ? s.fav : -1);

/** Étape 1 : sécurité. DANGER et BLOCKED ne sont pas recommandés (liste à part, avec la raison). @param {SpotClasse} s */
export const estNonRecommande = (s) => s.securite === "DANGER" || s.securite === "BLOCKED";

/** Étape 3 : filtres opérationnels ; renvoie la raison d'exclusion ou null. @param {SpotClasse} s @param {number} [trajetMax] @returns {string | null} */
export function raisonExclusion(s, trajetMax = TRAJET_MAX_MIN) {
  if (s.accesFerme === true) return "accès fermé";
  if (!minutes(s.trajetMin)) return "temps de route inconnu";
  if (s.trajetMin > trajetMax) return `${s.trajetMin} min de route > ${trajetMax}`;
  if (s.horsPlage === true) return "coefficient hors de la plage utile du poste";
  return null;
}

/** Étape 2 : documenté seulement si chaque champ le dit (SAFE, rien à vérifier, accès ouvert, note complète). @param {SpotClasse} s */
export const estDocumente = (s) => s.securite === "SAFE" && s.aVerifier === false && s.accesFerme === false && s.favLargeur === 0 && note(s) >= 0;

/** Étape 4 : Favorabilité décroissante, puis temps de route, puis identifiant. @param {SpotClasse} a @param {SpotClasse} b */
export const ordre = (a, b) => note(b) - note(a) || (a.trajetMin ?? 0) - (b.trajetMin ?? 0) || String(a.id).localeCompare(String(b.id));

/** Étape 5 : 3 cartes ; égalité stricte au 3ᵉ rang : jusqu'à 5 ; au-delà, un accès aux autres. @param {SpotClasse[]} documentes @returns {{ top: SpotClasse[], autresAEgalite: string[] }} */
export function topAvecEgalites(documentes) {
  let top = documentes.slice(0, AFFICHES);
  if (top.length === AFFICHES) {
    const dernier = top[AFFICHES - 1].fav;
    top = [...top, ...documentes.slice(AFFICHES).filter((s) => s.fav === dernier).slice(0, AFFICHES_MAX - AFFICHES)];
  }
  const dernierFav = top.length ? top[top.length - 1].fav : null;
  const autres = top.length === AFFICHES_MAX ? documentes.filter((s) => !top.includes(s) && s.fav === dernierFav).map((s) => s.id) : [];
  return { top, autresAEgalite: autres };
}

/** Étape 6 : place réservée (V3-016, D6-08 (a)) à un spot documenté à 15 min ou moins de route vérifiée. @param {SpotClasse[]} top @param {SpotClasse[]} documentes @returns {{ top: SpotClasse[], deplaces: string[] } | null} */
export function placeReservee(top, documentes) {
  /** @param {SpotClasse} s */
  const proche = (s) => s.trajetVerifie === true && minutes(s.trajetMin) && s.trajetMin <= PROCHE_MIN;
  if (top.length < AFFICHES || top.some(proche)) return null;
  const p = documentes.find((s) => proche(s) && !top.includes(s));
  if (!p) return null;
  return { top: [...top.slice(0, AFFICHES - 1), { ...p, placeReservee: true }], deplaces: top.slice(AFFICHES - 1).map((s) => s.id) };
}

/**
 * spots : [{ id, securite, aVerifier, accesFerme, horsPlage, trajetMin, trajetVerifie, fav (note ou borne basse), favLargeur }].
 * Renvoie { documentes, aVerifier, nonRecommandes, exclus, top, autresAEgalite, deplacesParLaPlaceReservee }.
 * @param {SpotClasse[]} spots @param {{ trajetMax?: number }} [o] @returns {Classement}
 */
export function classer(spots, { trajetMax = TRAJET_MAX_MIN } = {}) {
  /** @type {{ id: string, raison: string }[]} */
  const nonRecommandes = [];
  /** @type {{ id: string, raison: string }[]} */
  const exclus = [];
  /** @type {SpotClasse[]} */
  const documentes = [];
  /** @type {SpotClasse[]} */
  const aVerifier = [];
  for (const s of spots) {
    if (estNonRecommande(s)) { nonRecommandes.push({ id: s.id, raison: `sécurité ${s.securite}` }); continue; }
    const r = raisonExclusion(s, trajetMax);
    if (r) { exclus.push({ id: s.id, raison: r }); continue; }
    (estDocumente(s) ? documentes : aVerifier).push(s);
  }
  documentes.sort(ordre); aVerifier.sort(ordre);
  const t = topAvecEgalites(documentes), p = placeReservee(t.top, documentes);
  return { documentes, aVerifier, nonRecommandes, exclus, top: p ? p.top : t.top, autresAEgalite: p ? [] : t.autresAEgalite, deplacesParLaPlaceReservee: p ? p.deplaces : [] };
}
