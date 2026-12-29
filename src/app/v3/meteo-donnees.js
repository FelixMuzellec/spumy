// V3, phase 10 — onglet Météo (P5, MET-01, MET-03 à MET-05), en fonctions pures (testées par tests/presentation-v3.mjs) :
// grille de points du vent (jamais une zone nommée ni la position exacte de la personne), champ de vent interpolé entre
// les points reçus, couleur de la nappe (illustration, distincte des paliers), conditions d'une heure, et « Comment la
// météo a pesé » lu dans la sortie du moteur : aucun calcul refait ici, sauf la formule arrondi(P × somme) qui doit
// redonner la note (T-MET-03). Une valeur absente est « inconnue », jamais remplacée (PF-01, PF-02).
import { formateurDate } from "../../core/formateur.js";
import * as A from "../presentation/index.js";
import { forceBeaufort } from "../../bord/v3/favorabilite.js";
import { heuresSecurite } from "../../bord/v3/meteo.js";
import { EAU, FENETRE, LUMIERE, MAX, VENT_MER, VENT_SECURITE } from "../../bord/v3/parametres.js";

/** @type {(x: unknown) => x is number} */
const fini = (x) => typeof x === "number" && Number.isFinite(x);

// ——— Grille du vent ———

/** Pas de la grille, en degrés : le plus fin qui couvre la vue sans dépasser POINTS_MAX points. */
export const PAS = Object.freeze([0.2, 0.4, 0.8, 1.6, 3.2]);
export const POINTS_MAX = 100; // deux demandes de 50 points au plus (budget d'appels, 06 § 3)
/** @typedef {{ pas: number, lat0: number, lon0: number, nLat: number, nLon: number, points: { id: string, lat: number, lon: number }[] }} Grille */

/**
 * Grille couvrant une vue : nœuds aux multiples du pas, donc les mêmes pour tous ; la position de la personne n'est
 * jamais un point demandé (PRV-03). null si la vue est illisible.
 * @param {{ sud: number, nord: number, ouest: number, est: number }} b @returns {Grille | null}
 */
export function grille(b) {
  if (![b?.sud, b?.nord, b?.ouest, b?.est].every(fini) || b.nord <= b.sud || b.est <= b.ouest) return null;
  for (const pas of PAS) {
    const i0 = Math.floor(b.sud / pas + 1e-9), i1 = Math.ceil(b.nord / pas - 1e-9), j0 = Math.floor(b.ouest / pas + 1e-9), j1 = Math.ceil(b.est / pas - 1e-9);
    const nLat = i1 - i0 + 1, nLon = j1 - j0 + 1;
    if (nLat * nLon > POINTS_MAX && pas !== PAS[PAS.length - 1]) continue;
    const points = [];
    for (let i = 0; i < nLat; i++) for (let j = 0; j < nLon; j++) points.push({ id: `${i},${j}`, lat: Math.round((i0 + i) * pas * 100) / 100, lon: Math.round((j0 + j) * pas * 100) / 100 });
    return { pas, lat0: i0 * pas, lon0: j0 * pas, nLat, nLon, points: points.slice(0, POINTS_MAX * 2) };
  }
  return null;
}
/** Vrai si la grille couvre la vue. @param {Grille | null} g @param {{ sud: number, nord: number, ouest: number, est: number }} b */
export const couvre = (g, b) => !!g && b.sud >= g.lat0 - 1e-6 && b.nord <= g.lat0 + (g.nLat - 1) * g.pas + 1e-6 && b.ouest >= g.lon0 - 1e-6 && b.est <= g.lon0 + (g.nLon - 1) * g.pas + 1e-6;

/** Vent d'un point à une heure (s), AROME, sinon ECMWF quand AROME ne va pas jusque-là : vers où il souffle (u est, v nord), m/s.
 * @param {any} p réponse d'un point { t, vent, dir, rafales, modele } @param {number} sec */
export function ventPoint(p, sec) {
  if (!p) return null;
  const i = p.t.indexOf(Math.floor(sec / 3600) * 3600);
  if (i < 0) return null;
  const ms = p.vent[i], deg = p.dir[i];
  if (!fini(ms) || !fini(deg)) return null;
  const a = (deg * Math.PI) / 180;
  return { u: -ms * Math.sin(a), v: -ms * Math.cos(a) };
}

/**
 * Champ de vent à une heure : (lat, lon) → { u, v, ms } interpolé entre les quatre points voisins de la grille ; null hors
 * de la grille ou si un des quatre points manque (rien n'est prolongé au-delà des données reçues).
 * @param {Grille} g @param {Record<string, any>} parId @param {number} ms
 */
export function champ(g, parId, ms) {
  const n = g.points.map((p) => ventPoint(parId[p.id], ms / 1000));
  return (/** @type {number} */ lat, /** @type {number} */ lon) => {
    const y = (lat - g.lat0) / g.pas, x = (lon - g.lon0) / g.pas;
    if (!(x >= 0 && y >= 0 && x <= g.nLon - 1 && y <= g.nLat - 1)) return null;
    const i = Math.min(Math.floor(y), g.nLat - 2), j = Math.min(Math.floor(x), g.nLon - 2);
    const a = n[i * g.nLon + j], b = n[i * g.nLon + j + 1], c = n[(i + 1) * g.nLon + j], d = n[(i + 1) * g.nLon + j + 1];
    if (!a || !b || !c || !d) return null;
    const fy = y - i, fx = x - j, m = (/** @type {"u" | "v"} */ k) => (a[k] * (1 - fx) + b[k] * fx) * (1 - fy) + (c[k] * (1 - fx) + d[k] * fx) * fy;
    const u = m("u"), v = m("v");
    return { u, v, ms: Math.hypot(u, v) };
  };
}

// ——— Couleur de la nappe (illustration seulement, jamais un texte ; prototype validé, V3-028) ———

/** Bornes en nœuds : violet, bleu, sarcelle, vert doux, puis ocre et rouge doux pour le vent fort. Aucune n'est un palier (MET-03). */
export const TEINTES = /** @type {[number, number[]][]} */ ([[0, [42, 37, 88]], [6, [59, 47, 120]], [10, [62, 69, 144]], [13, [59, 90, 146]], [16, [52, 110, 138]], [19, [52, 131, 138]], [22, [61, 146, 133]], [26, [75, 154, 110]], [31, [168, 154, 74]], [36, [184, 116, 62]], [42, [168, 70, 64]]]);
/** @param {number} kn @returns {number[]} rouge, vert, bleu */
export function couleurVent(kn) {
  for (let i = 1; i < TEINTES.length; i++) if (kn <= TEINTES[i][0]) {
    const [a, ca] = TEINTES[i - 1], [b, cb] = TEINTES[i], f = Math.max(0, kn - a) / (b - a);
    return ca.map((c, j) => Math.round(c + (cb[j] - c) * f));
  }
  return TEINTES[TEINTES.length - 1][1];
}
/** Dégradé de la légende : les mêmes teintes que la nappe, de 0 à 42 nœuds. */
export const DEGRADE = `linear-gradient(90deg, ${TEINTES.map(([k, c]) => `rgb(${c.join(",")}) ${Math.round((k / 42) * 100)}%`).join(", ")})`;

/**
 * Spots autour desquels l'avertissement de vent fort est lu : ceux que la carte montre d'office (1 h de route ou moins, « Non recommandés »
 * compris). Pendant la préparation de la journée (`journee` nul, position connue), tous les spots du catalogue : l'avertissement n'attend pas le
 * calcul, il peut en dire plus, jamais moins (CT-118). Sans position, aucun.
 * @param {any} journee @param {any} pos @param {{ spot: any }[]} spots @returns {{ lat: number, lon: number }[]}
 */
export function lieuxDuVent(journee, pos, spots) {
  if (journee) return [...journee.top, ...journee.documentes, ...journee.aVerifier, ...journee.nonRecommandes];
  return pos ? spots.map((s) => s.spot).filter((x) => typeof x?.lat === "number" && typeof x?.lon === "number") : [];
}
/** Séries des nœuds de la grille qui entourent chaque lieu (à un pas au plus, en latitude et en longitude), sans doublon.
 * @param {any} g @param {Record<string, any>} parId @param {{ lat: number, lon: number }[]} lieux */
export function autourDesSpots(g, parId, lieux) {
  if (!g || !lieux.length) return [];
  return g.points.filter((/** @type {{ id: string, lat: number, lon: number }} */ p) => parId[p.id] && lieux.some((l) => Math.abs(p.lat - l.lat) <= g.pas + 1e-9 && Math.abs(p.lon - l.lon) <= g.pas + 1e-9)).map((/** @type {{ id: string }} */ p) => parId[p.id]);
}
/** Avertissement écrit dès la force 6 (MET-03), sur le vent moyen ou les rafales, au point le plus venté autour des spots affichés ; sinon null.
 * @param {(number | null)[]} vents m/s @param {(number | null)[]} rafales m/s */
export function avertissement(vents, rafales) {
  const max = (/** @type {(number | null)[]} */ l) => Math.max(-1, .../** @type {number[]} */ (l.filter(fini)));
  const v = max(vents), r = max(rafales), f = Math.max(forceBeaufort(v) ?? 0, forceBeaufort(r) ?? 0);
  if (f < VENT_SECURITE.nonRecommande) return null;
  return `Vent fort sur les spots affichés : force ${f}${r > v ? ` en rafales (${A.noeuds(r)} nœuds)` : ` (${A.noeuds(v)} nœuds)`}. Du bord, pêche non recommandée dès la force ${VENT_SECURITE.nonRecommande}.`;
}

// ——— Heures et jours ———

const PARIS = formateurDate("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" });
/** Jour « AAAA-MM-JJ » et heure de Paris d'un instant. @param {number} ms */
export function jourHeure(ms) { const p = Object.fromEntries(PARIS.formatToParts(new Date(ms)).map((x) => [x.type, x.value])); return { jour: `${p.year}-${p.month}-${p.day}`, h: Number(p.hour) }; }
/** Les instants des heures pleines d'un jour de Paris (23, 24 ou 25 heures). @param {string} jour @returns {number[]} */
export function heuresDuJour(jour) {
  const d = Date.parse(`${jour}T00:00:00Z`), l = [];
  for (let k = -3; k < 27; k++) { const ms = d + k * 36e5; if (jourHeure(ms).jour === jour) l.push(ms); }
  return l;
}

/** Source des heures où AROME s'arrête (06 § 3, point 1) : la valeur affichée est celle d'ECMWF, et son nom est écrit ; les deux noms si un vent ou
 * une rafale d'AROME, plus fort, est gardé (CT-32). */
export const SECOURS = "Open-Meteo (ECMWF)", MIXTE = "Open-Meteo (AROME et ECMWF)";

/**
 * Conditions d'une heure à un spot, chaque valeur avec sa source et son heure (AC-P5-01) ; null : inconnue.
 * @param {{ serie: any, detail: any, info: any, ms: number }} o
 */
export function conditions({ serie, detail, info, ms }) {
  const sec = Math.floor(ms / 36e5) * 3600, i = serie ? serie.t.indexOf(sec) : -1, j = detail ? detail.t.indexOf(sec) : -1;
  const p = serie?.principal, lu = (/** @type {any} */ c) => (i >= 0 && fini(c?.[i]) ? c[i] : null), ld = (/** @type {any} */ c, n = j) => (n >= 0 && fini(c?.[n]) ? c[n] : null);
  const avant = ld(detail?.pression, j - 3), press = ld(detail?.pression), ecart = avant != null && press != null ? press - avant : null;
  const source = info ? `${i >= 0 && serie.mixte?.[i] ? MIXTE : i >= 0 && serie.secours?.[i] ? SECOURS : info.source}, reçue à ${A.heure(info.recupereLe)}` : null;
  return {
    ms, heure: A.heure(sec * 1000), vent: lu(p?.vent), dir: lu(p?.dir), rafales: lu(p?.rafales), nuages: lu(p?.nuages),
    houle: serie?.marineKm != null && serie.marineKm <= 15 ? lu(serie.vague) : null, eau: serie?.sstKm != null && serie.sstKm <= 30 ? lu(serie.sst) : null,
    air: ld(detail?.air), pluie: ld(detail?.pluie), pression: press, tendance: /** @type {"hausse" | "baisse" | "stable" | null} */ (ecart == null ? null : ecart >= 1 ? "hausse" : ecart <= -1 ? "baisse" : "stable"),
    source, sourceMer: info ? `Open-Meteo Marine, reçue à ${A.heure(info.marineLe ?? info.recupereLe)}` : null,
  };
}
/**
 * Vent pendant un créneau (01 P6, CT-18) : du plus faible au plus fort vent moyen, et la plus forte rafale, sur les heures qui encadrent le
 * créneau (les mêmes que la sécurité). Une heure inconnue : « vent inconnu ». @param {any} serie @param {any} c créneau évalué
 */
export function ventPendant(serie, c) {
  if (!serie || typeof c?.debutMs !== "number") return "vent inconnu";
  const idx = heuresSecurite(serie, c.debutMs, c.debutMs + (c.finDec - c.debutDec) * 36e5), lire = (/** @type {any} */ col) => idx.map((i) => (i >= 0 ? col[i] : null));
  const v = lire(serie.principal.vent), r = lire(serie.principal.rafales), d = lire(serie.principal.dir), m = Math.floor(idx.length / 2);
  if (!v.every(fini)) return "vent inconnu";
  const a = A.noeuds(Math.min(...v)), b = A.noeuds(Math.max(...v));
  // Une rafale plus faible que le vent de la même heure est écartée et dite ; elle n'efface jamais la rafale forte lue à une autre heure (CT-60).
  // Une heure sans rafale lue ne fait pas disparaître la forte rafale d'une autre heure : elle est dite « au moins », avec l'heure manquante (CT-80).
  // Une rafale négative n'est pas une mesure : « sans rafale lue », comme pour le verdict de sécurité (securite.js, `valide`).
  const lue = (/** @type {any} */ x) => fini(x) && x >= 0;
  const ecartees = r.filter((x, k) => lue(x) && x < v[k]).length, inconnues = r.filter((x) => !lue(x)).length, valides = r.filter((x, k) => lue(x) && x >= v[k]);
  const notes = [...(inconnues ? [inconnues === 1 ? "une heure sans rafale lue" : `${inconnues} heures sans rafale lue`] : []), ...(ecartees && valides.length + inconnues ? [ecartees === 1 ? "une rafale lue plus faible que le vent écartée" : `${ecartees} rafales lues plus faibles que le vent écartées`] : [])];
  const rafales = (valides.length ? `rafales ${inconnues ? "au moins " : ""}${A.noeuds(Math.max(...valides))}` : inconnues ? "rafales inconnues" : "rafale lue plus faible que le vent, écartée") + (notes.length ? ` (${notes.join(", ")})` : "");
  return `${a === b ? a : `${a} à ${b}`} nœuds${fini(d[m]) ? ` de ${A.cardinal(d[m])}` : ""}, ${rafales}`; // CT-60
}
/** Ciel en mots, d'après la part de ciel couvert et la pluie de l'heure. @param {{ nuages: number | null, pluie: number | null }} c */
export function ciel(c) {
  if (fini(c.pluie) && c.pluie >= 0.1) return "Pluie";
  if (!fini(c.nuages)) return "Ciel inconnu";
  return c.nuages < 20 ? "Ciel clair" : c.nuages < 60 ? "Partiellement nuageux" : c.nuages < 90 ? "Nuageux" : "Couvert";
}

/** Sens et heure de la marée à un instant, depuis la marée du jour au port du spot (fiche-donnees.js). @param {any} m @param {number} h heure décimale */
export function mareeA(m, h) {
  if (!m?.courbe?.length) return null;
  const k = m.courbe.findIndex((/** @type {any} */ p) => p.hour >= h), a = m.courbe[Math.max(0, k - 1)], b = m.courbe[k < 0 ? m.courbe.length - 1 : Math.max(1, k)];
  if (!a || !b) return null;
  const suiv = m.extremes.find((/** @type {any} */ e) => e.dec > h);
  return { sens: b.height >= a.height ? "montante" : "descendante", suivante: suiv ? `${suiv.type} ${suiv.heure}` : null };
}

// ——— « Comment la météo a pesé » (MET-05, AC-P5-02) ———

export const NOMS = Object.freeze({ fenetre: "Marée", coef: "Coefficient", lumiere: "Lumière", vent: "Vent et mer" });
/** Règle générale de chaque critère (data/knowledge/bar-bord.json) ; un identifiant absent des connaissances ne donne aucun effet. */
export const REGLES = Object.freeze({ fenetre: "maree-flot", coef: "coefficient-plage-utile", lumiere: "lumiere-basse", vent: "vent-exposition", presence: "seuils-thermiques", saison: "migration-saisonniere",
  pression: "pression", pluie: "pluie-turbidite", ciel: "ciel-couvert", houle: "houle-turbidite", courant: "courant-coefficient" });
const POIDS = {
  fenetre: "le bar chasse quand le courant de marée met la nourriture en mouvement, et chaque spot a ses moments, écrits dans sa fiche",
  coef: "il règle la force du courant et la part d'estran couverte : trop faible, l'eau ne travaille pas ; trop fort, le courant gêne la pêche du bord",
  lumiere: "en lumière basse, le bar vient chasser plus près du bord ; en plein jour par eau claire, il se tient plus loin",
  vent: "un vent de mer modéré lève du clapot et teinte l'eau d'un spot exposé ; vent de terre et mer plate donnent une eau claire et un poisson méfiant",
};
const EXPO = { face: "vent de mer", travers: "vent de travers", dos: "vent de terre" };
/** Sens d'un critère, dit par sa part des points (règle écrite à l'écran) : deux tiers et plus, favorable ; un tiers et moins, défavorable. @param {number | null} pts @param {number} max */
export const sens = (pts, max) => (!fini(pts) ? "inconnu" : pts >= (2 * max) / 3 ? "fav" : pts <= max / 3 ? "defav" : "neutre");

/**
 * Décomposition de la note du créneau retenu, lue dans la sortie du moteur. `formule` seulement pour une note publiée en
 * nombre, tous les critères connus : somme, présence P et arrondi(P × somme) ; sinon critères connus et inconnus, sans somme.
 * @param {any} v vue du spot (journee.js) @param {Record<string, any> | null} K connaissances
 */
export function explication(v, K) {
  const r = v?.retenu;
  if (!r) return null;
  const f = r.ev.favorabilite, regle = (/** @type {keyof typeof REGLES} */ k) => K?.[REGLES[k]] ?? null;
  const bareme = (/** @type {any} */ c) => (c.cle === "fenetre" ? `meilleure fenêtre de la fiche ${FENETRE.prime} · bonne fenêtre ${FENETRE.bon} · hors fenêtre : aucun créneau`
    : c.cle === "coef" ? `${MAX.coef} dans la plage utile du spot, puis de moins en moins jusqu'à 0 à ses limites`
      : c.cle === "lumiere" ? `aube ou crépuscule ${LUMIERE.aube} · nuit ${LUMIERE.nuit} (${LUMIERE.nuit + LUMIERE.bonusNuitHiver} de décembre à février) · plein jour ${LUMIERE.jour}`
        : c.expo ? `${EXPO[/** @type {keyof typeof EXPO} */ (c.expo)]}, force 0 à 7 : ${regimes(c).join(" ; ")}` : `jusqu'à ${MAX.vent}, selon la force et l'orientation du vent à la côte`);
  const criteres = f.criteres.map((/** @type {any} */ c) => {
    const k = /** @type {keyof typeof NOMS} */ (c.cle), connue = fini(c.pts), reg = regle(k);
    return { cle: k, nom: NOMS[k], pts: connue ? c.pts : null, max: c.max, sens: reg ? sens(connue ? c.pts : null, c.max) : "inconnu", poids: `${POIDS[k]} : ${c.max} points sur 100 au plus.`, jour: A.texteSource(c.raison), bareme: bareme(c), regle: reg };
  });
  const P = f.presence, inconnus = criteres.filter((/** @type {any} */ c) => c.pts == null);
  const somme = inconnus.length ? null : Math.round(criteres.reduce((/** @type {number} */ a, /** @type {any} */ c) => a + c.pts, 0) * 10) / 10;
  const classe = v.fav?.niveau === "classe"; // Confiance trop faible : seul le mot est publié, aucun chiffre n'est réécrit ici (CT-29)
  const formule = !classe && somme != null && P && P.bas === P.haut && fini(f.valeur) ? { somme, presence: P.bas, note: Math.round(P.bas * somme) } : null;
  return { creneau: r.creneau, criteres, inconnus, formule, classe, presence: P ? { bas: P.bas, haut: P.haut, par: P.par === "eau" ? "la température de l'eau" : "la saison", abri: P.plancherAbri === true, regle: regle("presence"), saison: regle("saison") } : null,
    bareme: `eau : ${EAU.map(([b, x], i) => (Number.isFinite(b) ? `${i ? `de ${A.nombre(EAU[i - 1][0], 1)} à ${A.nombre(b, 1)} °C` : `sous ${A.nombre(b, 1)} °C`} × ${A.nombre(x, 2)}` : `au-delà × ${A.nombre(x, 2)}`)).join(" · ")}` };
}
/** Barème du vent, par type de côte, pour l'orientation du jour. @param {any} c */
const regimes = (c) => [["côte rocheuse", "roche"], ["plage", "plage"], ["abri", "abri"]].map(([nom, k]) => `${nom} ${VENT_MER[/** @type {"roche" | "plage" | "abri"} */ (k)][/** @type {"face" | "travers" | "dos"} */ (c.expo)].join(" · ")}`);

/** Éléments affichés sans effet sur la note : la valeur, pourquoi elle ne compte pas, la règle sourcée (niveau écrit). @param {ReturnType<typeof conditions>} c @param {Record<string, any> | null} K */
export function sansEffet(c, K) {
  const l = [
    { cle: "rafales", nom: "Rafales", valeur: fini(c.rafales) && !(fini(c.vent) && c.rafales < c.vent) ? `${A.noeuds(c.rafales)} nœuds (force ${forceBeaufort(c.rafales)})` : fini(c.rafales) ? `lue plus faible que le vent (${A.noeuds(c.rafales)} nœuds), écartée : la sécurité lit le vent moyen + 1` : "inconnues", pourquoi: `Elles jouent sur la sécurité, jamais sur la note : à vérifier à force ${VENT_SECURITE.aVerifier}, non recommandé dès la force ${VENT_SECURITE.nonRecommande}.`, regle: null },
    { cle: "houle", nom: "Houle", valeur: fini(c.houle) ? A.houle({ m: c.houle }) : "inconnue", pourquoi: "Elle compte d'abord pour la sécurité, selon la houle que le poste supporte ; inconnue en côte ouverte, le critère « Vent et mer » reste inconnu.", regle: K?.[REGLES.houle] ?? null },
    { cle: "pression", nom: "Pression", valeur: A.pression(c.pression, c.tendance), pourquoi: "Son effet sur le bar n'est pas démontré : elle est affichée, elle ne compte pas.", regle: K?.[REGLES.pression] ?? null },
    { cle: "pluie", nom: "Pluie", valeur: fini(c.pluie) ? `${A.nombre(c.pluie, 1)} mm dans l'heure` : "inconnue", pourquoi: "Une eau teintée change le choix du leurre, pas la note.", regle: K?.[REGLES.pluie] ?? null },
    { cle: "ciel", nom: "Ciel", valeur: fini(c.nuages) ? `${Math.round(c.nuages)} % du ciel couvert` : "inconnu", pourquoi: "Un ciel couvert fait baisser la Confiance, pas la note : son effet n'est pas établi.", regle: K?.[REGLES.ciel] ?? null },
    { cle: "courant", nom: "Courant", valeur: "non mesuré", pourquoi: "Aucune mesure au poste ; il croît avec le coefficient, qui compte déjà.", regle: K?.[REGLES.courant] ?? null },
  ];
  return l;
}
/** Niveau de preuve en mots (échelle de 1 à 5). @param {number} n */
export const motNiveau = (n) => (n <= 2 ? "fait sourcé" : n === 3 ? "retour local" : "hypothèse");
/** Connaissances utiles à l'écran (publiées par scripts/build-bord-v3.mjs). */
export const CONNAISSANCES_UTILES = Object.freeze([...new Set(Object.values(REGLES))]);

/**
 * Valeurs prévues au départ d'une sortie (JournalEntry.conditions.prevues, 03 § 3.2) : celles de l'heure, avec le modèle et
 * l'heure de la prévision ; écrites une fois. null sans prévision pour cette heure.
 * @param {{ serie: any, info: { source: string, recupereLe: number } | null, maree: any, ms: number }} o maree : mareeDuJour du spot
 */
export function prevuesAu({ serie, info, maree, ms }) {
  const c = conditions({ serie, detail: null, info, ms });
  if (!info || c.vent == null) return null;
  const { h } = jourHeure(ms), m = mareeA(maree, h + new Date(ms).getUTCMinutes() / 60), pm = (maree?.extremes ?? []).filter((/** @type {any} */ e) => e.coef);
  const proche = pm.length ? pm.reduce((/** @type {any} */ a, /** @type {any} */ e) => (Math.abs(e.dec - h) < Math.abs(a.dec - h) ? e : a)) : null;
  const lever = maree?.lever ?? null, coucher = maree?.coucher ?? null;
  const lumiere = lever == null || coucher == null ? null : Math.abs(h - lever) <= 1 ? "aube" : Math.abs(h - coucher) <= 1 ? "crépuscule" : h > lever && h < coucher ? "jour" : "nuit";
  return { modele: info.source, previsionDe: new Date(info.recupereLe).toISOString(), heure: new Date(Math.floor(ms / 36e5) * 36e5).toISOString(), ventMs: c.vent, directionDeg: c.dir, rafalesMs: c.rafales, nuagesPct: c.nuages, houleM: c.houle, eauC: c.eau,
    coef: proche?.coef ?? null, maree: m?.sens ?? null, lumiere };
}
