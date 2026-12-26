// MOTEUR BORD V3 — note ajustée d'un spot par les sorties de son pêcheur (moteur 2 ; docs/specifications-v3/
// 03-MOTEUR-ENVIRONNEMENTAL-ET-JOURNAL.md § 3 et § 4 ; décisions de Félix des 27 nov. et 2 déc. 2026). Pur.
// note ajustée = arrondi(note du modèle × θ borné) ; θ : posterior exact sur grille, a priori Gamma(b₀, b₀), vraisemblance
// ZINB des sorties (même calcul que l'étude de la phase 6, T-AJ-10). Rien n'est ajusté sous 5 sorties complètes dont 2
// avec prise, ni si un seul spot a été pêché (θ n'est pas identifiable). L'ajustement ne touche ni la sécurité, ni « à
// vérifier », ni la Confiance, ni le niveau de publication (§ 4.5).

/** Réglages décidés (AE-03 (B), 2 déc. 2026) ; ψ, k : hypothèses documentées (§ 4.2, point 4), non estimables aujourd'hui. */
export const AJUSTEMENT = Object.freeze({ b0: 10, bornes: Object.freeze([0.8, 1.25]), sorties: 5, avecPrise: 2, psi: 0.6, k: 2, max: 10, pas: 0.005, pratique: 0.9 });

/** @typedef {{ spotId: string, y: number, effortH: number, note: number, bilanConfirme: boolean, debut: string }} Sortie sortie exploitable : prises, effort (h), note du modèle figée au départ */

/** log Γ(x), approximation de Lanczos (g = 7, 9 termes), pour x ≥ 0,5. @param {number} x */
export function lgamma(x) {
  const c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  const z = x - 1, t = z + 7.5;
  let a = c[0];
  for (let i = 1; i < 9; i++) a += c[i] / (z + i);
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(a);
}
/** Probabilité d'une sortie vide faute de poisson présent et actif : π_zero = 1 − ψ (convention vérifiée, phase 6). @param {number} psi */
export const piZero = (psi) => 1 - psi;
/** log P(Y = y) du modèle ZINB de moyenne μ. @param {number} y @param {number} mu @param {number} psi @param {number} k */
export function logZINB(y, mu, psi, k) {
  const nb = Math.exp(lgamma(y + k) - lgamma(k) - lgamma(y + 1) + k * Math.log(k / (k + mu)) + (y ? y * Math.log(mu / (k + mu)) : 0));
  return Math.log(y === 0 ? piZero(psi) + psi * nb : psi * nb);
}

/** Une bredouille dont le bilan n'est pas confirmé arrête le calcul : jamais comptée par défaut (T-AJ-07). @param {Sortie[]} l */
function exigerBilans(l) {
  if (l.some((s) => s.y === 0 && s.bilanConfirme !== true)) throw new Error("bredouille sans bilan confirmé : aucun apprentissage");
}

/** λ₀, taux de base du pêcheur (bars par heure à note 100), maximum de vraisemblance sur toutes ses sorties ; null sans prise. @param {Sortie[]} l @param {{ psi: number, k: number }} o */
export function tauxBase(l, { psi, k }) {
  if (!l.some((s) => s.y > 0)) return null;
  const f = (/** @type {number} */ x) => l.reduce((a, s) => a + logZINB(s.y, (Math.exp(x) * s.effortH * s.note) / 100, psi, k), 0);
  let a = Math.log(1e-3), b = Math.log(50);
  const r = (Math.sqrt(5) - 1) / 2;
  for (let i = 0; i < 80; i++) { const c = b - r * (b - a), d = a + r * (b - a); if (f(c) < f(d)) a = c; else b = d; }
  return Math.exp((a + b) / 2);
}

/** Posterior de θ : moyenne et intervalle à 90 %. @param {{ y: number, base: number }[]} l base : Λ = λ₀ · E · note / 100 @param {{ b0: number, psi: number, k: number, max?: number, pas?: number }} o */
export function posterieur(l, { b0, psi, k, max = AJUSTEMENT.max, pas = AJUSTEMENT.pas }) {
  const n = Math.round(max / pas), lp = new Float64Array(n);
  for (let i = 0; i < n; i++) { const th = (i + 1) * pas; lp[i] = (b0 - 1) * Math.log(th) - b0 * th + l.reduce((a, s) => a + logZINB(s.y, th * s.base, psi, k), 0); }
  const m = lp.reduce((a, x) => Math.max(a, x), -Infinity);
  let z = 0, moy = 0;
  for (let i = 0; i < n; i++) { lp[i] = Math.exp(lp[i] - m); z += lp[i]; moy += (i + 1) * pas * lp[i]; }
  let c = 0, q05 = 0, q95 = 0;
  for (let i = 0; i < n; i++) { c += lp[i] / z; if (!q05 && c >= 0.05) q05 = (i + 1) * pas; if (!q95 && c >= 0.95) { q95 = (i + 1) * pas; break; } }
  return { theta: moy / z, q05, q95 };
}

/**
 * Ajustement d'un spot : { etat: "theorique", manquantes, raison } sous le seuil, sinon { etat: "mixte" | "pratique",
 * multiplicateur, theta, q05, q95, part, limiteParBorne, sorties, avecPrise }.
 * @param {string} spotId @param {Sortie[]} toutes sorties exploitables du pêcheur de l'appareil, tous spots
 * @param {{ depuis?: string | null }} [o] remise à zéro ou changement daté du poste : seules les sorties d'après comptent (historique gardé)
 */
export function ajuster(spotId, toutes, { depuis = null } = {}) {
  const P = AJUSTEMENT, ici = toutes.filter((s) => s.spotId === spotId && (!depuis || s.debut > depuis));
  const sorties = ici.length, avecPrise = ici.filter((s) => s.y > 0).length;
  const manquantes = { sorties: Math.max(0, P.sorties - sorties), avecPrise: Math.max(0, P.avecPrise - avecPrise) };
  const theorique = (/** @type {string | null} */ raison) => ({ etat: /** @type {const} */ ("theorique"), sorties, avecPrise, manquantes, raison });
  if (manquantes.sorties || manquantes.avecPrise) return theorique(null);
  if (new Set(toutes.map((s) => s.spotId)).size < 2) return theorique("un seul spot pêché : rien à quoi le comparer");
  exigerBilans(toutes);
  const l0 = tauxBase(toutes, P);
  if (l0 == null) return theorique("aucune prise au journal");
  const l = ici.map((s) => ({ y: s.y, base: (l0 * s.effortH * s.note) / 100 })), post = posterieur(l, P);
  const multiplicateur = Math.min(P.bornes[1], Math.max(P.bornes[0], post.theta)), limiteParBorne = multiplicateur !== post.theta;
  const somme = l.reduce((a, s) => a + s.base, 0), part = somme / (P.b0 + somme); // approximation, exacte pour un modèle de Poisson (§ 4.4)
  return { etat: /** @type {"mixte" | "pratique"} */ (part >= P.pratique && !limiteParBorne ? "pratique" : "mixte"), multiplicateur, ...post, part, limiteParBorne, sorties, avecPrise };
}

/** Note ajustée dans [0 ; 100] ; seule une note publiée en nombre s'ajuste. @param {number} note @param {number} multiplicateur */
export const noteAjustee = (note, multiplicateur) => Math.max(0, Math.min(100, Math.round(note * multiplicateur)));
