// V3, phase 10 — présentation unique (docs/specifications-v3/04-AFFICHAGE-LIBELLES-LEURRES.md § 1) : chaque valeur métier
// est rendue par UNE fonction d'ici, appelée par la carte de recommandation, la pastille, la liste, la comparaison, la fiche,
// la bande de 24 h et la courbe de marée. Aucun composant ne formate lui-même un score, une unité ou un statut (T-AFF-01).
// Fonctions pures : aucune lecture du réseau, du stockage ni de l'horloge (l'heure est toujours passée en argument).
import { formateurDate } from "../../core/formateur.js";
import { FAVORABLE_MIN, TIERS, displayValue, tierOf } from "../../design/v3/tokens.js";

/** @typedef {"SAFE" | "CAUTION" | "INSUFFICIENT_DATA" | "DANGER" | "BLOCKED"} Etat */
/** @typedef {"nombre" | "classe" | "fourchette" | "qualitatif" | "aucune" | "non_recommande" | "hors_plage"} Niveau */
/**
 * Rendu d'une Favorabilité, identique sur toutes les surfaces (04 § 2.1).
 * @typedef {object} RenduFavorabilite
 * @property {Niveau} niveau
 * @property {string} texte texte principal (« 72/100 — Bon », « Bon », « 60 à 75 », « au moins Moyen », « — », « Non recommandé »)
 * @property {string | null} mot mot du palier ou du statut
 * @property {number | null} nombre le seul chiffre publié, ou null
 * @property {{ id: number, word: string, hex: string } | null} palier couleur seulement quand une valeur unique est publiée
 * @property {{ forme: "remplie" | "bornes" | "borne" | "vide" | "aucune", valeur: number | null, bas: number | null, haut: number | null }} jauge
 * @property {{ texte: string, anneau: "palier" | "neutre" | "gris" | "vide", alerte: boolean, barre: boolean }} pastille
 * @property {"palier" | "hachure" | "neutre" | "grise"} bande
 * @property {{ meter: boolean, valuenow: number | null, valuetext: string | null, nom: string }} aria
 * @property {string | null} raison
 */

const MOT_INCONNU = "sans note";
/** @param {unknown} x @returns {x is number} */
const fini = (x) => typeof x === "number" && Number.isFinite(x);
/** @param {number} v */
const palierDe = (v) => { const t = tierOf(v); return t ? { id: t.id, word: t.word, hex: t.hex } : null; };

/**
 * Niveau de publication (04 § 2.1) depuis la sortie du moteur : `affichage` d'evaluerCreneau (« nombre », « classe »,
 * « fourchette », « qualitatif », « aucune », « non recommandé ») et le drapeau `horsPlage`.
 * @param {{ affichage?: string | null, horsPlage?: boolean, securite?: Etat | null }} e @returns {Niveau}
 */
export function niveauPublication(e) {
  if (e.securite === "DANGER" || e.securite === "BLOCKED" || e.affichage === "non recommandé") return "non_recommande";
  if (e.horsPlage === true) return "hors_plage";
  const a = e.affichage;
  return a === "nombre" || a === "classe" || a === "fourchette" || a === "qualitatif" ? a : "aucune";
}

/**
 * Favorabilité affichée (04 § 2.1 ; § 6.7.5.1 : la couleur, la longueur et le chiffre viennent toujours de la même valeur ;
 * sans valeur unique, aucune couleur de palier).
 * @param {{ niveau: Niveau, valeur?: number | null, bas?: number | null, haut?: number | null, raison?: string | null, coef?: number | null }} f
 * @returns {RenduFavorabilite}
 */
export function favorabilite(f) {
  const raison = f.raison ?? null;
  const v = displayValue(f.valeur), b = displayValue(f.bas), h = displayValue(f.haut);
  /** @type {RenduFavorabilite["jauge"]} */
  const sansJauge = { forme: "aucune", valeur: null, bas: null, haut: null };
  switch (f.niveau) {
    case "nombre": {
      if (v === null) return favorabilite({ niveau: "aucune", raison: raison ?? "note inconnue" });
      const p = palierDe(v);
      return { niveau: "nombre", texte: `${v}/100 — ${p?.word}`, mot: p?.word ?? null, nombre: v, palier: p,
        jauge: { forme: "remplie", valeur: v, bas: null, haut: null }, pastille: { texte: String(v), anneau: "palier", alerte: false, barre: false },
        bande: "palier", aria: { meter: true, valuenow: v, valuetext: `${v} sur 100, ${p?.word}`, nom: `${v}/100, ${p?.word}` }, raison };
    }
    case "classe": {
      if (v === null) return favorabilite({ niveau: "aucune", raison: raison ?? "note inconnue" });
      const p = palierDe(v);
      return { niveau: "classe", texte: p?.word ?? "", mot: p?.word ?? null, nombre: null, palier: p,
        jauge: { forme: "vide", valeur: null, bas: null, haut: null }, pastille: { texte: p?.word ?? "", anneau: "palier", alerte: false, barre: false },
        bande: "palier", aria: { meter: false, valuenow: null, valuetext: null, nom: `Favorabilité ${p?.word}, sans nombre` }, raison };
    }
    case "fourchette": {
      if (b === null || h === null) return favorabilite({ niveau: "aucune", raison: raison ?? "fourchette inconnue" });
      return { niveau: "fourchette", texte: `${b} à ${h}`, mot: null, nombre: null, palier: null,
        jauge: { forme: "bornes", valeur: null, bas: b, haut: h }, pastille: { texte: `≥ ${b}`, anneau: "neutre", alerte: true, barre: false },
        bande: "hachure", aria: { meter: true, valuenow: b, valuetext: `de ${b} à ${h}`, nom: `À vérifier, de ${b} à ${h}` }, raison };
    }
    case "qualitatif": {
      if (b === null) return favorabilite({ niveau: "aucune", raison: raison ?? "borne basse inconnue" });
      const mot = tierOf(b)?.word ?? MOT_INCONNU;
      return { niveau: "qualitatif", texte: `au moins ${mot}`, mot, nombre: null, palier: null,
        jauge: { forme: "borne", valeur: null, bas: b, haut: null }, pastille: { texte: `≥ ${b}`, anneau: "neutre", alerte: true, barre: false },
        bande: "hachure", aria: { meter: true, valuenow: b, valuetext: `au moins ${mot}`, nom: `À vérifier, au moins ${mot}` }, raison };
    }
    case "non_recommande":
      return { niveau: "non_recommande", texte: "Non recommandé", mot: "Non recommandé", nombre: null, palier: null, jauge: sansJauge,
        pastille: { texte: "–", anneau: "gris", alerte: true, barre: true }, bande: "grise",
        aria: { meter: false, valuenow: null, valuetext: null, nom: `Non recommandé${raison ? `, ${raison}` : ""}` }, raison };
    case "hors_plage": {
      const t = fini(f.coef) ? `Hors plage utile du poste (coef. ${Math.round(f.coef)})` : "Hors plage utile du poste";
      return { niveau: "hors_plage", texte: t, mot: null, nombre: null, palier: null, jauge: sansJauge,
        pastille: { texte: "–", anneau: "vide", alerte: false, barre: false }, bande: "neutre",
        aria: { meter: false, valuenow: null, valuetext: null, nom: t }, raison };
    }
    default:
      return { niveau: "aucune", texte: "—", mot: null, nombre: null, palier: null, jauge: { forme: "vide", valeur: null, bas: null, haut: null },
        pastille: { texte: "–", anneau: "vide", alerte: false, barre: false }, bande: "neutre",
        aria: { meter: false, valuenow: null, valuetext: null, nom: `Sans note${raison ? `, ${raison}` : ""}` }, raison };
  }
}

/** Seuil du filtre « Favorables » (MAP-08, V3-021). */
export const SEUIL_FAVORABLE = FAVORABLE_MIN;
/** Les six paliers et leurs bornes (légende de la carte, T-AFF-03). */
export const PALIERS = TIERS.map((t) => ({ id: t.id, min: t.min, max: t.max, word: t.word, hex: t.hex }));

/**
 * « Favorables » (V3-021, 04 § 2.1) : note publiée en nombre ou en classe seule, de 75 et plus, sécurité SAFE, hors « à vérifier ».
 * @param {{ niveau: Niveau, valeur?: number | null, securite: Etat, aVerifier: boolean }} s
 */
export const estFavorable = (s) => (s.niveau === "nombre" || s.niveau === "classe") && (displayValue(s.valeur) ?? -1) >= FAVORABLE_MIN
  && s.securite === "SAFE" && s.aVerifier === false;

const MOTS_CONFIANCE = Object.freeze({ haute: "Haute", moyenne: "Moyenne", faible: "Faible" });
/** Confiance (04 § 3) : « 69/100 — Moyenne » ; le mot vient du niveau du moteur, jamais du palier. @param {{ score?: number | null, niveau?: "haute" | "moyenne" | "faible" | null }} c */
export function confiance(c) {
  const d = displayValue(c.score), mot = c.niveau ? MOTS_CONFIANCE[c.niveau] : null;
  return { texte: d === null || !mot ? "Confiance inconnue" : `${d}/100 — ${mot}`, nombre: d, mot,
    palier: d === null ? null : palierDe(d), aide: "qualité des données et des preuves · ne change pas le rang" };
}

/**
 * État de sécurité (04 § 4) : libellé, signe, ton. Jamais de vert ; « Aucune alerte connue » est neutre et suivi de « vérifie sur place ».
 * @param {Etat} etat @param {{ prudences?: number, alerte?: boolean }} [o]
 */
export function securite(etat, o = {}) {
  const prudence = (o.prudences ?? 0) > 0;
  if (etat === "DANGER" || etat === "BLOCKED") return { libelle: "Non recommandé", signe: "octogone", ton: "rouge", alerte: true, aide: "" };
  if (etat === "INSUFFICIENT_DATA") return { libelle: "À vérifier", signe: "question", ton: "ambre", alerte: o.alerte === true, aide: "vérifie sur place avant de pêcher" };
  if (etat === "CAUTION") return { libelle: "À vérifier", signe: "triangle", ton: "ambre", alerte: o.alerte === true, aide: "vérifie sur place avant de pêcher" };
  if (prudence) return { libelle: "Prudence", signe: "triangle-discret", ton: "ambre-clair", alerte: false, aide: "vérifie sur place" };
  return { libelle: "Aucune alerte connue", signe: null, ton: "neutre", alerte: false, aide: "vérifie sur place" };
}

/** Raisons « à vérifier » : libellés uniques (04 § 5), depuis les textes du moteur (src/bord/v3/securite.js, index.js#lacunes). */
/** @type {ReadonlyArray<[RegExp, string | null]>} */
const RAISONS = Object.freeze([
  [/^accès selon la marée inconnu/, "Accès selon la marée non documenté"],
  [/^contrainte de marée que rien ne situe/, "Contrainte de marée : heure de retour non documentée"],
  [/^niveau d'engagement du poste inconnu/, "Engagement du poste non documenté"],
  [/^houle maximale du poste inconnue/, "Houle supportée par le poste non documentée"],
  [/^réglementation locale non lue/, "Réglementation locale non lue"],
  [/^position non contrôlée/, "Position du poste à confirmer"],
  [/^accès inconnu/, "Point d'accès non documenté"],
  [/^Fenêtre non déterminable/, null],
  [/^Informations contradictoires/, null],
]);
const majuscule = (/** @type {string} */ s) => (s ? s[0].toUpperCase() + s.slice(1) : s);

/**
 * Libellé unique d'une raison « à vérifier » (04 § 5, T-AFF-08). `criteresInconnus` sert à « note incomplète ».
 * @param {string} texte @param {{ criteresInconnus?: string[] }} [o]
 */
export function raisonAVerifier(texte, o = {}) {
  if (texte === "note incomplète") {
    const c = o.criteresInconnus ?? [];
    return c.length ? `Données incomplètes : ${c.join(", ")} inconnu${c.length > 1 ? "s" : ""}` : "Données incomplètes";
  }
  const vent = /^force (\d+) \((.+?)\)(?: \[(\d+\.\d) m\/s(?:, (\d{2}:\d{2}))?\])?$/.exec(texte);
  const kn = vent?.[3] ? `${noeuds(Number(vent[3]))} nœuds` : null;
  if (vent?.[2] === "heures connues") return `Vent ou rafales de force ${vent[1]}${kn ? ` (${kn})` : ""}${vent[4] ? ` à ${vent[4]}` : ""} ; d'autres heures manquent`;
  if (vent) return `${vent[2] === "rafales" ? `Rafales de force ${vent[1]}${kn ? ` (${kn})` : ""}` : `Vent de force ${vent[1]} (vent moyen + 1${kn ? `, ${kn}` : ""}, ${/contredite/.test(vent[2]) ? "rafale lue plus faible que le vent" : "rafales inconnues"})`}${vent[4] ? ` à ${vent[4]}` : ""}`;
  for (const [re, libelle] of RAISONS) if (re.test(texte)) return libelle ?? texte;
  return majuscule(texte);
}

const NOMS_CRITERES = Object.freeze({ fenetre: "fenêtre de marée", coef: "coefficient", lumiere: "lumière", vent: "vent" });
/** Critères inconnus d'une Favorabilité, en clair. @param {{ cle: string, pts: number | null }[]} criteres */
export const criteresInconnus = (criteres) => criteres.filter((c) => !fini(c.pts)).map((c) => NOMS_CRITERES[/** @type {keyof typeof NOMS_CRITERES} */ (c.cle)] ?? c.cle);

// ——— Formats et unités (04 § 7) ———

const HEURE = formateurDate("fr-FR", { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const NOMBRES = /** @type {Record<number, Intl.NumberFormat>} */ ({});
const NF = (/** @type {number} */ dec) => (NOMBRES[dec] ??= new Intl.NumberFormat("fr-FR", { minimumFractionDigits: dec, maximumFractionDigits: dec }));
/** Nombre en français (virgule décimale). @param {number} x @param {number} [dec] */
export const nombre = (x, dec = 0) => NF(dec).format(x);

/** Fenêtre « HH:MM–HH:MM », ou « Fenêtre non déterminable : raison » (REC-09). @param {string | null | undefined} f @param {string | null} [raison] */
export function fenetre(f, raison = null) {
  if (typeof f === "string" && /^\d{2}:\d{2}–\d{2}:\d{2}$/.test(f)) return f;
  return `Fenêtre non déterminable${raison ? ` : ${raison.replace(/^Fenêtre non déterminable : /, "")}` : ""}`;
}

export const NOEUDS_PAR_MS = 1.943844;
/** m/s → nœuds arrondis. @param {number} ms */
export const noeuds = (ms) => Math.round(ms * NOEUDS_PAR_MS);
const POINTS = ["N", "NE", "E", "SE", "S", "SO", "O", "NO"];
/** Direction d'où vient le vent, en 8 points cardinaux. @param {number} deg */
export const cardinal = (deg) => POINTS[Math.round((((deg % 360) + 360) % 360) / 45) % 8];

/** Vent (nœuds partout, V6 ; X-04) : « 14 nœuds de NO, rafales 22 ». @param {{ ms?: number | null, deg?: number | null, rafalesMs?: number | null }} v */
export function vent(v) {
  if (!fini(v.ms)) return "vent inconnu";
  const dir = fini(v.deg) ? ` de ${cardinal(v.deg)}` : ", direction inconnue";
  // Rafale plus faible que le vent de la même heure (deux modèles mêlés) : contredite, jamais montrée comme la valeur sûre (CT-60).
  const raf = fini(v.rafalesMs) && !(v.rafalesMs < v.ms) ? `, rafales ${noeuds(v.rafalesMs)}` : fini(v.rafalesMs) ? `, rafale lue plus faible que le vent (${noeuds(v.rafalesMs)}), écartée` : ", rafales inconnues";
  return `${noeuds(v.ms)} nœuds${dir}${raf}`;
}

/** Houle : « 1,4 m · 9 s · O ». @param {{ m?: number | null, s?: number | null, deg?: number | null }} h */
export function houle(h) {
  if (!fini(h.m)) return "houle inconnue";
  return [`${nombre(h.m, 1)} m`, fini(h.s) ? `${Math.round(h.s)} s` : null, fini(h.deg) ? cardinal(h.deg) : null].filter(Boolean).join(" · ");
}
/** Eau : « 12,5 °C ». @param {number | null | undefined} c */
export const eau = (c) => (fini(c) ? `${nombre(c, 1)} °C` : "température de l'eau inconnue");
/** Pression : « 1 018 hPa, en baisse ». @param {number | null | undefined} hpa @param {"hausse" | "baisse" | "stable" | null} [tendance] */
export const pression = (hpa, tendance = null) => (fini(hpa) ? `${nombre(Math.round(hpa))} hPa${tendance ? (tendance === "stable" ? ", stable" : `, en ${tendance}`) : ""}` : "pression inconnue");
/** Coefficient : « coef. 92 ». @param {number | null | undefined} c */
export const coefficient = (c) => (fini(c) ? `coef. ${Math.round(c)}` : "coefficient inconnu");

/** Heure de Paris « HH:MM » d'un instant ISO ou de millisecondes. @param {string | number} t */
export function heure(t) {
  const d = new Date(typeof t === "number" ? t : Date.parse(t));
  return HEURE.format(d);
}
/** Source et heure : « Open-Meteo (AROME), 06:00 ». @param {string} source @param {string | number} t */
export const sourceHeure = (source, t) => `${source}, ${heure(t)}`;
/** Âge : « il y a N min » ou « il y a N h » (OFF-03 : une donnée en cache n'est jamais « en direct »). @param {number} minutes */
export const age = (minutes) => (minutes < 60 ? `il y a ${Math.max(0, Math.round(minutes))} min` : `il y a ${Math.floor(minutes / 60)} h`);

/**
 * Temps de route (04 § 7, RTE-02, RTE-04) : « 24 min », « ~25 min, estimation », « 24 min jusqu'au poste »,
 * « ~25 min jusqu'au poste, estimation ». Jamais « vérifié » sans réponse du service.
 * @param {{ minutes: number | null, statut: "verifie" | "estimation" | "inconnu", jusquAuPoste: boolean, approximatif?: boolean, traversee?: string } | null} t
 */
export function trajet(t) {
  if (t?.traversee) return `pas de route : traversée vers ou depuis ${t.traversee}, non comptée`;
  if (!t || !fini(t.minutes)) return "temps de route inconnu";
  const poste = t.jusquAuPoste ? " jusqu'au poste" : "";
  if (t.statut === "verifie" && !t.approximatif) return `${t.minutes} min${poste}`;
  return `~${t.minutes} min${poste}, ${t.statut === "estimation" ? "estimation" : "approximatif"}`;
}
/** Distance et temps (bulle) : « 3,4 km · 8 min » ; sans temps de route, « 3,4 km à vol d'oiseau ». @param {number} km @param {Parameters<typeof trajet>[0]} t */
export const distanceTemps = (km, t) => (t && fini(t.minutes) ? `${nombre(km, 1)} km · ${trajet(t)}` : `${nombre(km, 1)} km à vol d'oiseau`);

/**
 * Source d'une règle ou d'une valeur, à l'écran : le numéro de version de l'application n'apparaît jamais (PF-11,
 * AC-UX-05) ; « règle V2 (validée) » devient « règle validée des guides », « prudence du guide (V2) » « prudence du guide ».
 * @param {string} s
 */
export const texteSource = (s) => String(s).replace(/règle V2 \(validée\)/g, "règle validée des guides").replace(/règle V2/g, "règle des guides")
  .replace(/\s*\(V2\)/g, "").replace(/\bconstruction V2\b/g, "construction des guides").replace(/(^|[^\p{L}\d])V2(?![\p{L}\d])/gu, "$1des guides");

const MOIS_COURTS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
/** Mots de sécurité interdits à l'écran (04 § 7) dans les consignes de prudence des fiches : même sens, sans promesse. */
const PRUDENCE = /** @type {[RegExp, string][]} */ ([[/si c['’]est sûr\b/g, "si les conditions le permettent"], [/\b(haut|rocher) et sûr\b/g, "$1 et stable"],
  [/\brocher sûr\b/g, "rocher stable"], [/horaires d['’]accès sécurisés/g, "horaires d'accès"]]);
/**
 * Texte d'une fiche de spot, à l'écran (AC-UX-05, PF-11) : mêmes remplacements que les sources, renvois internes au
 * référentiel retirés (« (§ 7.5) »), « phase » de marée dit « moment de la marée », nom de champ interne traduit.
 * Le sens n'est jamais changé : seuls les mots internes au projet sont remplacés.
 * @param {string} s
 */
export const texteFiche = (s) => texteSource(PRUDENCE.reduce((t, [re, x]) => t.replace(re, x), String(s ?? ""))
  .replace(/\b(\d{1,2})\/(\d{2})\/(\d{4})\b/g, (/** @type {string} */ _, /** @type {string} */ j, /** @type {string} */ m, /** @type {string} */ a) => `${Number(j)} ${MOIS_COURTS[Number(m) - 1] ?? m} ${a}`).replace(/\bguides V2 d['’]origine\b/g, "guides d'origine")
  .replace(/\ben V2\b/g, "dans les guides").replace(/\bde la V2\b/g, "des guides")
  .replace(/la phase n['’]est ni bonne ni mauvaise, elle n['’]est pas documentée/g, "ce moment de la marée n’est ni bon ni mauvais : il n’est pas documenté")).replace(/\s*\((?:référentiel )?§ ?[\d.]+(?:\s*[\d.]+)?\)/g, "").replace(/\s*§ ?[\d.]+/g, "")
  .replace(/\bla phase\b/giu, "ce moment de la marée").replace(/\b(une|cette|chaque) phase\b/giu, "$1 heure de la marée").replace(/\bphases?\b/giu, "moment de la marée")
  .replace(/\bdans safety\b/g, "dans la sécurité");

/** Vigilance (04 § 4) : jamais « aucune vigilance » sans lecture. @param {{ lue?: boolean, couleur?: string | null, at?: string | null } | null | undefined} v */
export function vigilance(v) {
  if (!v || v.lue !== true || !v.couleur) return "Vigilance non lue : consulte vigilance.meteofrance.fr";
  return `Vigilance ${v.couleur} (Météo-France${v.at ? `, ${heure(v.at)}` : ""})`;
}

/** Termes interdits à l'écran (04 § 7, AC-UX-05). « OK » n'est interdit que comme statut de sécurité : contrôlé à part. */
export const TERMES_INTERDITS = Object.freeze(["V2", "phase", "/10", "sur 10", "Pertinence", "Sans doute", "% de chances", "sans danger", "sécurisé", "Sécurité OK"]);
/** « sûr » interdit comme mot entier (« sûrement » ou « assurer » ne le sont pas). */
const SUR = /(^|[^\p{L}])sûr(e|s|es)?(?![\p{L}])/iu;
/** Termes interdits trouvés dans un texte d'écran. @param {string} texte @returns {string[]} */
export function termesInterdits(texte) {
  // « V2 » et « phase » en mots entiers ; « /10 » et « sur 10 » jamais suivis d'un chiffre (« 72/100 » est permis).
  const t = TERMES_INTERDITS.filter((m) => (m === "V2" || m === "phase" ? new RegExp(`(^|[^\\p{L}\\d])${m}(?![\\p{L}\\d])`, "iu").test(texte)
    : m === "/10" || m === "sur 10" ? new RegExp(`${m}(?!\\d)`, "u").test(texte) : texte.includes(m)));
  return SUR.test(texte) ? [...t, "sûr"] : t;
}
