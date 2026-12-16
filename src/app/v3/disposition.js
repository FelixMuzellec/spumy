// V3, phase 10 — disposition des pastilles de la Carte et de la Météo (C-20, C-22, MAP-02, MAP-03) : fonctions pures.
const ZONE = 48; // zone de toucher d'une pastille (D-11, AC-UX-03) ; deux zones qui se touchent sont écartées, sinon groupées

/**
 * Groupes de pastilles à l'écran (C-22) : dans l'ordre de la note, chaque pastille rejoint le premier groupe dont la
 * pastille de tête (la meilleure note) chevauche sa zone de toucher ; sinon elle ouvre un groupe, posé à sa propre place.
 * Deux têtes ne se chevauchent donc jamais : chaque zone de 48 px reste libre (D-11). Pur, testé avec des points d'écran.
 * @template {{ id: string }} T @param {(T & { x: number, y: number })[]} pts @returns {{ cle: string, x: number, y: number, items: (T & { x: number, y: number })[] }[]}
 */
export function grouper(pts) {
  /** @type {{ cle: string, x: number, y: number, items: (T & { x: number, y: number })[] }[]} */
  const g = [];
  for (const p of pts) {
    const G = g.find((q) => Math.abs(q.x - p.x) < ZONE && Math.abs(q.y - p.y) < ZONE);
    if (G) G.items.push(p); else g.push({ cle: p.id, x: p.x, y: p.y, items: [p] });
  }
  for (const G of g) G.cle = G.items.map((i) => i.id).join("+");
  return g;
}

const ECART = ZONE + 2, RAYONS = [50, 76, 102], MEMBRES_MAX = 4;
const ANGLES = [90, 270, 0, 180, 45, 135, 225, 315].map((a) => (a * Math.PI) / 180);
/**
 * Disposition des pastilles (prototype validé, geomap.jsx `arrange`) : deux pastilles qui se chevauchent sont d'abord
 * écartées, un trait les relie à leur vraie position ; le groupe (« +N ») ne sert qu'en dernier recours, quand plus de
 * quatre spots se serrent ou que la place manque. `x`, `y` : place dessinée ; `vx`, `vy` : vraie position. Pur, testé.
 * @template {{ id: string }} T @param {(T & { x: number, y: number })[]} pts du mieux noté au moins bien noté
 */
export function disposer(pts) {
  const groupes = grouper(pts), noeuds = groupes.map((G) => ({ ...G, vx: G.items[0].x, vy: G.items[0].y }));
  for (const G of groupes.filter((q) => q.items.length > 1 && q.items.length <= MEMBRES_MAX).sort((a, b) => a.items.length - b.items.length)) {
    /** @type {{ x: number, y: number, p: T & { x: number, y: number } }[]} */
    const places = [];
    const libre = (/** @type {number} */ x, /** @type {number} */ y) => ![...noeuds, ...places].some((n) => Math.abs(n.x - x) < ECART && Math.abs(n.y - y) < ECART);
    for (const p of G.items.slice(1)) {
      let ici = null;
      for (const R of RAYONS) { for (const a of ANGLES) { const x = p.x + Math.cos(a) * R, y = p.y + Math.sin(a) * R; if (libre(x, y)) { ici = { x, y, p }; break; } } if (ici) break; }
      if (!ici) break;
      places.push(ici);
    }
    if (places.length !== G.items.length - 1) continue;
    const n = noeuds.find((q) => q.cle === G.cle);
    if (n) { n.items = [G.items[0]]; n.cle = G.items[0].id; }
    for (const { x, y, p } of places) noeuds.push({ cle: p.id, x, y, vx: p.x, vy: p.y, items: [p] });
  }
  return noeuds;
}
