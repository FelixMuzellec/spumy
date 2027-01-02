// V3, phase 12 — place du nom d'une marque BATEAU sur la carte (écart d'écran n° 7, P12-X03 ; revue croisée de la session 8) : le nom se pose à
// droite du losange, sinon à gauche, au-dessus ou au-dessous, au premier côté où il reste dans la carte sans croiser une valeur de la mer ni une
// autre marque. Si aucun côté n'est libre, le nom prend celui qui croise le moins, et la grille s'éclaircit là : la valeur qu'il croise n'est pas
// dessinée (`data-cede`), comme la grille écarte déjà les points trop serrés (ECART) ; les valeurs au point de ta première marque restent écrites
// sous la carte. Aucune valeur n'est donc dessinée sous un nom, ni un nom sous une valeur.
export const COTES = /** @type {const} */ (["droite", "gauche", "dessus", "dessous"]);

/** @param {DOMRect} a @param {DOMRect} b */
const croise = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;

/**
 * Pose `data-cote` sur chaque marque du calque. DOM seulement (aucun état React) : rappelé après chaque rendu du calque.
 * @param {HTMLElement | null} calque @param {{ marque: string, obstacles?: string }} o sélecteurs de la marque et des valeurs à ne pas croiser
 */
export function placerNoms(calque, o) {
  if (!calque) return;
  const cadre = calque.getBoundingClientRect(), marques = /** @type {HTMLElement[]} */ ([...calque.querySelectorAll(o.marque)]);
  const elements = o.obstacles ? /** @type {HTMLElement[]} */ ([...calque.querySelectorAll(o.obstacles)]) : [];
  for (const x of elements) delete x.dataset.cede;
  const obstacles = elements.map((x) => x.getBoundingClientRect());
  /** @type {DOMRect[]} */
  const poses = [];
  for (const m of marques) {
    const nm = m.querySelector(".nm"), losange = m.querySelector(".carre");
    if (!nm) continue;
    let meilleur = /** @type {{ cote: string, cout: number, r: DOMRect } | null} */ (null);
    for (const cote of COTES) {
      m.dataset.cote = cote;
      const r = nm.getBoundingClientRect(), dehors = r.left < cadre.left || r.right > cadre.right || r.top < cadre.top || r.bottom > cadre.bottom;
      const cout = (dehors ? 100 : 0) + obstacles.filter((x) => croise(r, x)).length + poses.filter((x) => croise(r, x)).length * 10;
      if (!meilleur || cout < meilleur.cout) meilleur = { cote, cout, r };
      if (cout === 0) break;
    }
    if (meilleur) { m.dataset.cote = meilleur.cote; poses.push(meilleur.r); if (losange) poses.push(losange.getBoundingClientRect());
      const r = meilleur.r; elements.forEach((x, i) => { if (croise(r, obstacles[i])) x.dataset.cede = "1"; }); }
  }
}
