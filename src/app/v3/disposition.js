// V3, phase 10 — disposition des pastilles de la Carte et de la Météo (C-20, C-22, MAP-02, MAP-03 ; Félix, 17 déc. 2026, 10 h 02) : fonctions pures.
const ZONE = 48; // zone de toucher d'une pastille (D-11, AC-UX-03) ; deux zones qui se touchent sont groupées

/**
 * Chaque spot est dessiné à sa vraie position : rien n'est écarté. Dans l'ordre de la note, chaque pastille rejoint le premier groupe
 * (« +N ») dont la pastille de tête, la meilleure note, chevauche sa zone de toucher ; sinon elle ouvre un groupe, posé à sa propre place.
 * Deux têtes ne se chevauchent donc jamais : chaque zone de 48 px reste libre (D-11). Pur, testé avec des points d'écran.
 * `zone` : plus large quand le texte est agrandi, pour que le « +N » et le « ! », agrandis avec lui, ne couvrent pas la pastille voisine (contrôle n° 5, CT-97).
 * @template {{ id: string }} T @param {(T & { x: number, y: number })[]} pts du mieux noté au moins bien noté @param {number} [zone]
 * @returns {{ cle: string, x: number, y: number, items: (T & { x: number, y: number })[] }[]}
 */
export function grouper(pts, zone = ZONE) {
  /** @type {{ cle: string, x: number, y: number, items: (T & { x: number, y: number })[] }[]} */
  const g = [];
  for (const p of pts) {
    const G = g.find((q) => Math.abs(q.x - p.x) < zone && Math.abs(q.y - p.y) < zone);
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

const R = ZONE / 2, GLISSE = 12, NET = 6; // demi-pastille ; pas du glissement d'un nom le long de sa pastille
/** @typedef {number[]} Boite [gauche, haut, droite, bas], en points d'écran */
/** @typedef {{ cote: "left" | "right" | "bas" | "dessus", dx: number, lignes?: [string, string] }} Place côté du nom ; `dx` : glissement d'un nom posé dessous ou dessus ; `lignes` : nom coupé en deux lignes */
/**
 * Places possibles d'un nom, dans l'ordre : à gauche, à droite, dessous, dessus ; puis dessous et dessus en glissant le long de la pastille,
 * qui reste toujours sous ou sur son nom. @param {{ x: number, y: number, items: any[] }} G @param {number} w @param {number} k @param {number} largeur @returns {(Place & { b: Boite })[]}
 */
function placesDuNom(G, w, k, largeur, lignes = 1) {
  const plus = G.items.length > 1, l = w + (plus ? 12 : 0), demi = w / 2, sous = G.y + R + (plus ? 9 : 3), sur = G.y - R - 3, haut = 20 * k * lignes;
  /** @param {number} dx @returns {(Place & { b: Boite })[]} */
  const autour = (dx) => [{ cote: "bas", dx, b: [G.x + dx - demi, sous, G.x + dx + demi, sous + haut] }, { cote: "dessus", dx, b: [G.x + dx - demi, sur - haut, G.x + dx + demi, sur] }];
  const pas = Array.from({ length: Math.floor(Math.max(0, demi - 6) / GLISSE) }, (_, i) => (i + 1) * GLISSE).flatMap((d) => [d, -d]);
  /** @type {(Place & { b: Boite })[]} */
  const cotes = [{ cote: "left", dx: 0, b: [G.x - R - 9 - l, G.y - 11 * k, G.x - R - 8, G.y + 11 * k] }, { cote: "right", dx: 0, b: [G.x + R + 8, G.y - 11 * k, G.x + R + 9 + l, G.y + 11 * k] }];
  return [...(lignes === 1 ? cotes : []), ...[0, ...pas].flatMap(autour)].filter(({ cote, b }) => b[0] >= 4 && b[2] <= largeur - (cote === "right" ? 74 : 4));
}
/**
 * Noms des spots à côté de leur pastille (MAP-03 ; Félix, 17 déc. 2026, 10 h 02 : les mieux notés d'abord). Un nom ne couvre jamais une pastille,
 * un autre nom ni une zone prise (en-tête, boutons, légende, ta position) ; sans place sur une ligne, il passe sur deux, dessous ou dessus ; sans place du tout, il reste caché. Pur, testé avec des points d'écran.
 * @param {{ x: number, y: number, items: any[] }[]} groupes du plus au moins prioritaire @param {{ largeur: number, prises: Boite[], largeurNom: (nom: string) => number, k?: number, repere?: Boite | null }} o `k` : taille du texte choisie par la personne ; `repere` : ta position, que seul le nom du mieux noté peut couvrir, en dernier recours
 * @returns {Record<string, Place>} place du nom, par identifiant du spot de tête
 */
export function placerNoms(groupes, { largeur, prises, largeurNom, k = 1, repere = null }) {
  /** @type {Record<string, Place>} */
  const out = {}, boites = [...prises, ...(repere ? [repere] : []), ...groupes.map((G) => [G.x - R, G.y - R, G.x + R, G.y + R])];
  const libre = (/** @type {{ b: Boite }} */ { b }) => !boites.some((o) => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]);
  // Nom sans équivoque (contrôle n° 5, CT-101) : sa pastille est nettement la plus proche ; une autre pastille à moins de 6 px de plus le ferait
  // attribuer au mauvais spot (« Pointe du Bendy » posé entre deux « ! »). Faute de mieux, la première place libre, comme avant.
  const ecart = (/** @type {Boite} */ b, /** @type {{ x: number, y: number }} */ g) => Math.hypot(Math.max(b[0] - g.x, 0, g.x - b[2]), Math.max(b[1] - g.y, 0, g.y - b[3])) - R;
  const net = (/** @type {{ x: number, y: number }} */ G) => (/** @type {{ b: Boite }} */ { b }) => { const a = ecart(b, G); return groupes.every((o) => o === G || ecart(b, o) >= a + NET); };
  // Le mieux noté garde la place qu'il aurait seul (MAP-03 ; Félix, 17 déc. 2026, 10 h 02) : la règle vaut pour les suivants.
  const choisir = (/** @type {(Place & { b: Boite })[]} */ l, /** @type {{ x: number, y: number }} */ G) => (G === groupes[0] ? null : l.find((p) => libre(p) && net(G)(p))) ?? l.find(libre);
  for (const G of groupes) {
    const nom = G.items[0].nom, p = choisir(placesDuNom(G, largeurNom(nom), k, largeur), G);
    if (p) { out[G.items[0].id] = { cote: p.cote, dx: p.dx }; boites.push(p.b); continue; }
    // Sans place sur une ligne (petit écran, spots serrés), le nom coupé en deux lignes, dessous ou dessus (CT-73 : le mieux noté restait sans nom).
    const lignes = couper(nom); if (!lignes) continue;
    const q = choisir(placesDuNom(G, Math.max(...lignes.map(largeurNom)), k, largeur, 2), G);
    if (q) { out[G.items[0].id] = { cote: q.cote, dx: q.dx, lignes }; boites.push(q.b); continue; }
    // Dernier recours, pour le mieux noté seul (MAP-03 ; CI du 26 déc. 2026 : le 62 serré entre deux pastilles et ta position restait sans nom) :
    // son nom peut passer sur le repère de ta position, jamais sur une pastille, un autre nom ni une zone prise.
    if (G !== groupes[0] || !repere) continue;
    const sansRepere = (/** @type {{ b: Boite }} */ { b }) => !boites.some((o) => o !== repere && b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]);
    const r1 = placesDuNom(G, largeurNom(nom), k, largeur).find(sansRepere), r = r1 ?? placesDuNom(G, Math.max(...lignes.map(largeurNom)), k, largeur, 2).find(sansRepere);
    if (r) { out[G.items[0].id] = { cote: r.cote, dx: r.dx, ...(r1 ? {} : { lignes }) }; boites.push(r.b); }
  }
  return out;
}

/** Nom coupé à l'espace le plus proche de son milieu ; null sans espace. @param {string} nom @returns {[string, string] | null} */
function couper(nom) {
  let m = -1; for (let i = 0; i < nom.length; i++) if (nom[i] === " " && (m < 0 || Math.abs(i - nom.length / 2) < Math.abs(m - nom.length / 2))) m = i;
  return m > 0 ? [nom.slice(0, m), nom.slice(m + 1)] : null;
}
const MARGE = R + 2, PAS = 8; // une pastille entière reste libre ; pas de la recherche
/**
 * Décalage qui montre tous les points (déjà projetés à un zoom) dans la partie libre de la carte : jamais sous l'en-tête, les boutons ou la légende.
 * Le plus proche du milieu de la partie libre ; null quand ce zoom est trop près. Pur, testé avec des points d'écran.
 * @param {{ x: number, y: number }[]} pts @param {{ w: number, h: number }} taille @param {Boite[]} zones @returns {{ x: number, y: number } | null} à ajouter à chaque point
 */
export function caler(pts, { w, h }, zones) {
  const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y), x0 = MARGE - Math.min(...xs), x1 = w - MARGE - Math.max(...xs), y0 = MARGE - Math.min(...ys), y1 = h - MARGE - Math.max(...ys);
  const Z = zones.map((z) => [z[0] - MARGE, z[1] - MARGE, z[2] + MARGE, z[3] + MARGE]), libre = (/** @type {number} */ x, /** @type {number} */ y) => pts.every((p) => !Z.some((z) => p.x + x > z[0] && p.x + x < z[2] && p.y + y > z[1] && p.y + y < z[3]));
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; let mieux = null, d0 = Infinity;
  for (let y = y0; y <= y1; y += PAS) for (let x = x0; x <= x1; x += PAS) { const d = Math.hypot(x - cx, y - cy); if (d < d0 && libre(x, y)) { mieux = { x, y }; d0 = d; } }
  return mieux;
}
/** Quand tous les points ne tiennent pas : le premier, puis chacun de ceux qui tiennent avec les précédents. null : pas même un. @param {{ x: number, y: number }[]} pts du plus au moins prioritaire @param {{ w: number, h: number }} taille @param {Boite[]} zones */
export function calerAuMieux(pts, taille, zones) {
  /** @type {{ x: number, y: number }[]} */
  let la = [], d = /** @type {{ x: number, y: number } | null} */ (null);
  for (const p of pts) { const avec = [...la, p], e = caler(avec, taille, zones); if (e) { la = avec; d = e; } }
  return d;
}
