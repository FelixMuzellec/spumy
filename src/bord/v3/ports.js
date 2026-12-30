// MOTEUR BORD V3 — port de marée d'un spot, à part du calcul des marées (creneaux.js, qui le reprend tel quel) : le journal et les spots
// ajoutés le lisent sans charger ce calcul au premier écran (T-PERF-01, phase 11).

/** @typedef {import("./fiche.js").SpotV3} SpotV3 */
/** @typedef {{ ports: Record<string, any>, parDefaut: Record<string, string> }} RegistrePorts */

/** Port de marée d'un spot : celui de sa fiche, sinon celui de son guide V2 ; null s'il n'y en a pas. @param {SpotV3} s @param {RegistrePorts} R */
export function portDe(s, R) {
  if (s.portMaree && R.ports[s.portMaree]) return { cle: s.portMaree, origine: "fiche" };
  const d = s.guideV2 ? R.parDefaut[s.guideV2] : null;
  return d && R.ports[d] ? { cle: d, origine: "guide V2" } : null;
}
