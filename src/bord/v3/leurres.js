// MOTEUR BORD V3 — leurres conseillés, conseil générique (docs/specifications-v3/04 § 9.1 ; SPOT-05, T-LEU-01 à T-LEU-04).
// Pur. Le conseil part du spot et du créneau, jamais d'une boîte : aucune entrée ne décrit un leurre possédé (REC-10). Les
// règles viennent du moteur actuel (src/bord/engine/lures.js), reprises avec leur source et son niveau de preuve ; l'ordre
// des familles est une déduction (niveau 4). Un champ indéterminable est absent, avec sa raison. Aucun effet sur la note.

/** Sources citées ; `niveau` : échelle de 1 à 5 (data/knowledge/bar-bord.json, regles_leurres). Aucune de niveau 5 (T-LEU-04). */
export const SOURCES_LEURRES = Object.freeze({
  meteo: { texte: "L. Duclos, peche.com, 3 juin 2026", url: "https://www.peche.com/article/52017/peche-aux-leurres-quelle-couleur-choisir-selon-l-eau-et-la-meteo", niveau: 2 },
  coloris: { texte: "B. Le Provost, peche.com, 13 déc. 2024", url: "https://www.peche.com/article/47815/mes-coloris-favoris-de-leurres-souples-pour-la-peche-du-bar-en-mer", niveau: 2 },
  nuit: { texte: "Y. Nabusset, peche.com, 16 juin 2026", url: "https://www.peche.com/article/49585/5-leurres-souples-pour-pecher-le-bar-de-nuit-en-ete", niveau: 2 },
  stickbait: { texte: "G. Fourrier, peche.com, 21 août 2026", url: "https://www.peche.com/article/47337/stickbait-le-leurre-qui-fait-fondre-les-bars-en-surface", niveau: 2 },
  vagues: { texte: "peche.com, 11 juin 2021", url: "https://www.peche.com/article/37249/la-peche-du-bar-dans-les-vagues-des-conditions-difficiles-souvent-payantes", niveau: 2 },
  mer: { texte: "L. Duclos, peche.com, 29 juil. 2026", url: "https://www.peche.com/article/52087/peche-aux-leurres-en-mer-les-conseils-essentiels-pour-bien-debuter", niveau: 2 },
  automne: { texte: "B. Le Provost, peche.com, 16 sept. 2026", url: "https://www.peche.com/article/46921/comment-cibler-les-bars-du-bord-en-automne", niveau: 2 },
  ouverture: { texte: "Le Figaro Nautisme, 23 févr. 2026", url: "https://figaronautisme.meteoconsult.fr/actus-nautisme-loisirs/2026-02-23/85977-peche-au-bar-a-louverture-bien-choisir-ses-leurres-souples-pour-demarrer-la-saison", niveau: 2 },
  grammage: { texte: "T. Cendrier, peche.com, 6 juin 2024", url: "https://www.peche.com/article/34833/quel-grammage-de-tete-plombee-faut-il-utiliser-pour-la-peche-du-bar", niveau: 2 },
  grammageMer: { texte: "Les Bredouilleurs, non daté", url: "https://lesbredouilleurs.com/blogs/infos/comment-choisir-le-grammage-de-sa-tete-plombee-pour-la-peche-en-mer", niveau: 2 },
  fiche: { texte: "fiche du spot", url: null, niveau: 4 },
  deduit: { texte: "déduction de SPUMY", url: null, niveau: 4 },
});
/** @typedef {keyof typeof SOURCES_LEURRES} Source */
/** @typedef {{ t: string, s: Source }} Raison */
/** @typedef {"surface" | "nageur" | "texan" | "plombe" | "metal"} Famille */
export const FAMILLES = Object.freeze({
  surface: { nom: "Leurre de surface", couche: "en surface", densite: "flottant" },
  nageur: { nom: "Poisson nageur", couche: "juste sous la surface", densite: "flottant ou suspending ; coulant dans le courant" },
  texan: { nom: "Souple non plombé ou monté texan", couche: "juste sous la surface, au-dessus des algues", densite: null },
  plombe: { nom: "Souple plombé", couche: "entre deux eaux, jusqu'au fond s'il n'accroche pas", densite: "coulant" },
  metal: { nom: "Métal : jig ou cuiller", couche: "entre deux eaux", densite: "coulant" },
});
const ORDRE = /** @type {Famille[]} */ (["plombe", "texan", "surface", "nageur", "metal"]); // départage fixe
/** @type {(x: unknown) => x is number} */
const fini = (x) => typeof x === "number" && Number.isFinite(x);

/**
 * Situation du créneau, lue sur le spot et la prévision. Une entrée inconnue reste null.
 * @typedef {object} Situation
 * @property {number | null} mois
 * @property {"aube" | "crepuscule" | "jour" | "nuit" | null} lumiere
 * @property {number | null} nuagesPct
 * @property {number | null} houleM au poste
 * @property {"roche" | "plage" | "abri"} regime
 * @property {boolean} [abriHoule] abrité de la houle du large, sans être un abri pour le reste
 * @property {number | null} eauC
 * @property {number | null} coef
 * @property {number | null} forceVent
 * @property {"face" | "travers" | "dos" | null} expo
 * @property {"estran" | "peu" | "tombant" | null} profondeur classe écrite dans la fiche
 * @property {"oui" | "texan" | "non" | null} contactFond le fond supporte-t-il un leurre à son contact (fiche)
 * @property {boolean | null} courantFort la fiche décrit un courant fort à ce coefficient
 */

/** Le poste est-il à l'abri de la houle du large : type « abri », ou décision de Félix du 17 déc. 2026, 10 h 14. @param {Situation} s */
const abriteDe = (s) => s.regime === "abri" || s.abriHoule === true;
/** Mer du créneau : houle sur une côte ouverte ; en abri, la houle du large n'entre pas telle quelle. @param {Situation} s */
const merDe = (s) => (!fini(s.houleM) ? null : abriteDe(s) ? (s.houleM < 0.5 ? "calme" : null) : s.houleM < 0.5 ? "calme" : s.houleM < 1.2 ? "peu agitée" : "agitée");
/** Clarté : jamais mesurée ; « chargée » ou « teintée » seulement sur un signe, sinon inconnue. @param {Situation} s */
const clarteDe = (s) => (fini(s.houleM) && s.houleM >= 1.5 && !abriteDe(s) ? { v: "chargée", t: "houle d'au moins 1,5 m sur la côte ouverte" } : fini(s.coef) && s.coef >= 95 && s.regime !== "roche" ? { v: "teintée", t: "gros coefficient sur un fond meuble" } : null);

/** Une règle de famille : condition, poids (déduction, niveau 4), raison sourcée. @type {{ f: Famille, v: number, si: (s: Situation, m: string | null) => boolean, t: string, s: Source }[]} */
const REGLES = [
  { f: "surface", v: 2, si: (_, m) => m === "calme" || m === "peu agitée", t: "mer belle à peu agitée : la surface travaille bien", s: "stickbait" },
  { f: "surface", v: -2, si: (_, m) => m === "agitée", t: "mer agitée : la surface travaille mal", s: "stickbait" },
  { f: "surface", v: 1.5, si: (s) => s.lumiere === "aube" || s.lumiere === "crepuscule", t: "aube ou crépuscule : bon moment pour la surface", s: "mer" },
  { f: "plombe", v: 2, si: (_, m) => m === "agitée", t: "dans les vagues : un shad sur une tête qui tient, ramené droit", s: "vagues" },
  { f: "metal", v: 1, si: (_, m) => m === "agitée", t: "dans les vagues : le métal se lance loin", s: "mer" },
  { f: "plombe", v: 2, si: (s) => s.lumiere === "nuit", t: "de nuit, en zone peu profonde : petit souple sur tête légère", s: "nuit" },
  { f: "surface", v: -1, si: (s) => s.lumiere === "nuit", t: "de nuit, la source ne propose que des souples", s: "deduit" },
  { f: "nageur", v: 1, si: (s) => s.courantFort === true, t: "courant fort : un leurre coulant tient sa couche", s: "mer" },
  { f: "plombe", v: 1, si: (s) => s.courantFort === true, t: "courant fort : trop léger, le leurre dérive", s: "ouverture" },
  { f: "texan", v: -2, si: (s, m) => s.courantFort === true || m === "agitée", t: "courant ou vagues : trop léger, il dérive", s: "ouverture" },
  { f: "texan", v: -1, si: (s) => s.expo === "face" && fini(s.forceVent) && s.forceVent >= 4, t: "vent de face : un souple non plombé se lance mal", s: "deduit" },
  { f: "texan", v: 2, si: (s, m) => s.contactFond === "non" && s.courantFort !== true && m !== "agitée", t: "fond encombré : il passe au-dessus sans accrocher", s: "fiche" },
  { f: "texan", v: 1, si: (s) => s.contactFond === "texan", t: "fond mixte : monté texan, il accroche moins", s: "fiche" },
  { f: "plombe", v: -1, si: (s) => s.contactFond === "non", t: "fond encombré : à tenir au-dessus du fond", s: "fiche" },
  { f: "metal", v: -1, si: (s) => s.contactFond === "non", t: "fond encombré : à pêcher haut", s: "fiche" },
  { f: "plombe", v: 1, si: (s) => fini(s.eauC) && s.eauC < 11.5, t: "eau froide : un souple qui nage bien à faible vitesse", s: "ouverture" },
  { f: "texan", v: 1, si: (s) => fini(s.eauC) && s.eauC < 11.5, t: "eau froide : récupération très douce", s: "ouverture" },
];

/** 1 à 3 familles, chacune avec au moins une raison. @param {Situation} s @param {string | null} m */
function familles(s, m) {
  const l = ORDRE.map((f) => { const r = REGLES.filter((x) => x.f === f && x.si(s, m)); return { f, score: r.reduce((a, x) => a + x.v, 0), raisons: r.filter((x) => x.v > 0).map((x) => /** @type {Raison} */ ({ t: x.t, s: x.s })) }; });
  return l.filter((x) => x.score > 0 && x.raisons.length).sort((a, b) => b.score - a.score || ORDRE.indexOf(a.f) - ORDRE.indexOf(b.f)).slice(0, 3);
}
/** @param {[number, number]} cm @param {string} t @param {Source} src @returns {{ cm: [number, number], raisons: { t: string, s: Source }[] }} */
const plageCm = (cm, t, src) => ({ cm, raisons: [{ t, s: src }] });
/** Automne (septembre à novembre). @param {boolean} souple @param {string} f */
const tailleAutomne = (souple, f) => (souple ? plageCm([12, 15], "automne : souple de 12 à 15 cm", "automne") : f === "surface" ? plageCm([13, 15], "automne : surface de 13 à 15 cm", "automne") : null);
/** @param {Situation} s @param {string | null} m @param {Famille} f */
function taille(s, m, f) {
  const souple = f === "plombe" || f === "texan", froid = fini(s.eauC) && s.eauC < 11.5, R = plageCm;
  if (m === "agitée" && f === "plombe") return R([12, 14], "dans les vagues : shad de 12 à 14 cm", "vagues");
  if (s.lumiere === "nuit" && souple && s.profondeur !== "tombant") return R([8.5, 10], "nuit en zone peu profonde : souple de 8,5 à 10 cm", "nuit");
  if (froid && souple) return f === "plombe" ? R([9, 12], "eau froide : shad de 9 à 12 cm", "ouverture") : R([10, 14], "eau froide : finesse de 10 à 14 cm", "ouverture");
  return fini(s.mois) && s.mois >= 9 && s.mois <= 11 ? tailleAutomne(souple, f) : null;
}
/** @param {Situation} s @param {ReturnType<typeof clarteDe>} c */
function couleurs(s, c) {
  const R = (/** @type {string[]} */ l, /** @type {string} */ t, /** @type {Source} */ src) => ({ familles: l, raisons: [{ t, s: src }] });
  if (s.lumiere === "nuit") return R(["clair (blanc)"], "de nuit, le blanc se distingue le mieux", "nuit");
  if (c) return R(["flashy", "clair (blanc)"], `eau probablement ${c.v} (${c.t}) : des coloris qui ressortent`, "meteo");
  if (s.lumiere === "aube" || s.lumiere === "crepuscule") return R(["clair (blanc)", "contrasté"], "aube ou crépuscule : des coloris contrastés restent visibles", "meteo");
  if (s.lumiere === "jour" && fini(s.nuagesPct)) return s.nuagesPct >= 75 ? R(["flashy", "sombre"], "ciel couvert : les teintes plus vives deviennent plus lisibles", "meteo") : R(["naturel"], "plein jour : un coloris proche des proies locales", "meteo");
  return null;
}
/** Plage de grammage d'un souple plombé, seulement si la fiche dit la profondeur. @param {Situation} s @param {string | null} m */
function grammage(s, m) {
  const R = (/** @type {[number, number]} */ g, /** @type {string} */ t, /** @type {Source} */ src) => ({ g, raisons: [{ t, s: src }] });
  if (m === "agitée") return R([18, 25], "dans les vagues : tête de 18 à 25 g", "vagues");
  if (!s.profondeur) return null;
  if (s.courantFort === true) return R([15, 25], "du bord, courant moyen à fort : 15 à 25 g", "grammageMer");
  if (s.profondeur === "tombant") return R([10, 20], "tombant, 5 à 15 m d'eau : tête de 10 à 20 g", "grammageMer");
  return s.lumiere === "nuit" ? R([5, 10], "nuit, zone peu profonde : tête de 5 à 10 g", "nuit") : R([3, 10], "du bord, 1 à 4 m d'eau : 5 g pour commencer, de 3 à 10 g selon la sortie", "grammage");
}
/** @type {Record<Famille, Raison>} */
const ANIMATION = {
  surface: { t: "Petits coups de scion réguliers, environ deux par seconde ; plus lent pour les gros poissons.", s: "stickbait" },
  nageur: { t: "Coups de scion secs, en variant la vitesse et les pauses.", s: "mer" },
  texan: { t: "Récupération très douce, légers relevés de scion, longues pauses.", s: "ouverture" },
  plombe: { t: "Droit ou en dents de scie, en variant la vitesse.", s: "mer" },
  metal: { t: "Laisser couler, puis récupérer vite.", s: "mer" },
};
/** @param {Situation} s @param {string | null} m @param {Famille} f @returns {Raison} */
const animation = (s, m, f) => (f !== "plombe" ? ANIMATION[f] : m === "agitée" ? { t: "Droit, canne basse, scion près de l'eau pour garder la ligne tendue.", s: "vagues" } : s.lumiere === "nuit" ? { t: "Récupération saccadée.", s: "nuit" }
  : fini(s.eauC) && s.eauC < 11.5 ? { t: "Laisser descendre, puis récupérer lentement en gardant le contact.", s: "ouverture" } : ANIMATION.plombe);

/**
 * Conseil générique du créneau. Chaque champ a ses raisons (source et niveau) ; un champ indéterminable est absent et sa
 * raison est dans `absents`. `marque` : ce conseil ne lit aucune boîte.
 * @param {Situation} s
 */
export function conseilLeurres(s) {
  const m = merDe(s), c = clarteDe(s), F = familles(s, m);
  /** @type {{ champ: string, raison: string }[]} */
  const absents = [];
  if (!F.length) return { familles: [], premiere: null, couche: null, taille: null, couleurs: null, grammage: null, densite: null, animation: null, absents: [{ champ: "Familles", raison: !fini(s.houleM) ? "houle inconnue, rien d'assez établi dans la situation pour trancher" : "aucune règle sourcée ne départage les familles dans cette situation" }] };
  const f = F[0].f, T = taille(s, m, f), C = couleurs(s, c), G = f === "plombe" ? grammage(s, m) : null;
  if (!T) absents.push({ champ: "Taille", raison: "aucune source ne donne de taille pour cette saison et cette famille ; vise la taille des proies vues sur place" });
  if (!C) absents.push({ champ: "Couleurs", raison: "lumière ou ciel inconnus" });
  if (f === "plombe" && !G) absents.push({ champ: "Grammage", raison: "profondeur au poste inconnue" });
  if (!FAMILLES[f].densite) absents.push({ champ: "Densité", raison: "aucune source ne la donne pour cette famille ; elle dépend du souple choisi" });
  if (m === null) absents.push({ champ: "Mer", raison: abriteDe(s) ? "la houle du large n'entre pas telle quelle dans un abri : état de la mer au poste inconnu" : "houle inconnue" });
  return { familles: F.map((x) => ({ ...x, ...FAMILLES[x.f] })), premiere: f, couche: FAMILLES[f].couche, taille: T, couleurs: C, grammage: G, densite: FAMILLES[f].densite, animation: animation(s, m, f), absents };
}
