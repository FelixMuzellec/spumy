// V3, phase 10 — disposition des pastilles de la Carte et de la Météo (C-20, C-22, MAP-02, MAP-03 ; Félix, 17 déc. 2026, 10 h 02) : fonctions pures.
const ZONE = 48; // zone de toucher d'une pastille (D-11, AC-UX-03) ; deux zones qui se touchent sont groupées

/**
 * Chaque spot est dessiné à sa vraie position : rien n'est écarté. Dans l'ordre de la note, chaque pastille rejoint le premier groupe
 * (« +N ») dont la pastille de tête, la meilleure note, chevauche sa zone de toucher ; sinon elle ouvre un groupe, posé à sa propre place.
 * Deux têtes ne se chevauchent donc jamais : chaque zone de 48 px reste libre (D-11). Pur, testé avec des points d'écran.
 * @template {{ id: string }} T @param {(T & { x: number, y: number })[]} pts du mieux noté au moins bien noté
 * @returns {{ cle: string, x: number, y: number, items: (T & { x: number, y: number })[] }[]}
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

/**
 * Zoom qui ouvre un groupe : le plus proche qui sépare tous ses spots, sans dépasser celui où ils tiennent tous à l'écran (`tient`), mais
 * toujours assez pour en détacher au moins un. null : encore groupés au zoom maximal, la liste s'ouvre.
 * @param {{ id: string }[]} items @param {number} zoom @param {number} tient @param {number} max
 * @param {(item: any, zoom: number) => { x: number, y: number }} projeter @returns {number | null}
 */
export function zoomDuGroupe(items, zoom, tient, max, projeter) {
  const groupes = (/** @type {number} */ z) => grouper(items.map((v) => ({ ...v, ...projeter(v, z) }))).length;
  for (let z = zoom + 1; z <= max; z++) { const n = groupes(z); if (n === items.length || (n > 1 && z >= tient)) return z; }
  return null;
}
