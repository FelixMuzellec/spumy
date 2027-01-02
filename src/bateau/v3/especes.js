// MOTEUR BATEAU V3 — Favorabilité par espèce (docs/SPEC-MOTEUR-BATEAU.md § 4 et § 5, réglementation ; P12-E01, T-BAT-10,
// T-BAT-11, BAT-05). Favorabilité = conditions (0 à 100) × présence (0,3 à 1), comme au BORD. Un critère dont la donnée
// manque compte pour toute sa plage (de 0 à son maximum) : la note devient une fourchette, jamais renormalisée, et une donnée
// manquante ne la fait jamais monter (PT9-03). Moins de la moitié des maximums connus : pas de note, avec la raison. La saison
// n'agit que par la présence (PT9-10) : aucun critère « saison » ni « proies ». La sécurité est ailleurs (securite.js) et
// n'est jamais compensée par une note (SEC-01). Module pur : ni réseau, ni stockage, ni horloge.
//
// Poids : ceux de la spécification (HYPOTHÈSES de départ, niveau 4). Lectures des critères (bornes des fractions) :
// HYPOTHÈSES de la phase 12, écrites une à une dans LECTURES et soumises à Félix (docs/phases/PHASE-12-PERIMETRE.md, P12-E01).
import { REGLEMENTATION, regulationFor } from "../../core/rules.js";
import { forceSecurite, merRetenue } from "./securite.js";

/**
 * @typedef {"epave" | "roche" | "tombant" | "plateau" | "laminaires" | "sable" | "vase"} Fond
 * @typedef {"nuit" | "aube" | "jour" | "crepuscule"} Lumiere
 * @typedef {"etale" | "etabli" | "fort"} Courant
 * @typedef {{ id: string, fond?: Fond | null, profondeurM?: number | null, raz?: boolean, cotiere?: boolean, lat?: number | null }} Zone
 * @typedef {import("./securite.js").Creneau & { dateISO?: string | null, lumiere?: (Lumiere | null)[] | null, courant?: (Courant | null)[] | null,
 *   coefficient?: number | null, eauC?: number | null }} Conditions
 * @typedef {{ cle: string, nom: string, max: number, niveau: number, lire: (z: Zone, c: Conditions) => number | null }} Critere  `niveau` : niveau de preuve du critère (colonne « Preuve » de la spécification ; deux niveaux : le moins sûr)
 * `dateISO` des conditions : date locale (Europe/Paris) du début du créneau (donnees.js, `dateLocale`) ; inconnue : aucune espèce proposée.
 * @typedef {{ especesPrises?: string[], especesAjoutees?: string[] }} Contexte  espèces déjà prises dans tes sorties, ou ajoutées par toi
 */

/** Lectures des critères (HYPOTHÈSES de la phase 12, à valider par Félix ; aucune n'est dans une source). */
export const LECTURES = Object.freeze({
  /** Courant : établi 1 ; étale 0,5 ; au plus fort 0 (« courant établi, pas au plus fort », spécification). */
  courant: Object.freeze({ etabli: 1, etale: 0.5, fort: 0 }),
  /** Dérive praticable : force ≤ 3 → 1 ; force 4 → 0,5 ; force 5 et plus → 0 (au-delà, la sécurité dit déjà « non recommandé »). */
  derive: Object.freeze({ pleine: 3, moitie: 4 }),
  /** Mer praticable : Hs ≤ 0,5 m → 1 ; ≤ 1 m → 0,5 ; au-delà 0. */
  merPraticable: Object.freeze({ pleine: 0.5, moitie: 1 }),
  /** Mer formée sur les hauts-fonds (bar) : Hs de 0,5 à 1,25 m → 1 ; sinon 0 (la sécurité juge le danger à part). */
  merFormee: Object.freeze({ de: 0.5, a: 1.25 }),
  /** Vives-eaux : coefficient de 70 et plus. */
  vivesEaux: 70,
  /** Maquereau, profondeur de la zone hors de 15 à 30 m : 0,5 (il se pêche dans la couche de 15 à 30 m d'une zone plus profonde, INFÉRÉ ; moins sûr au-dessus). */
  maquereauHorsCouche: 0.5,
  /** Vieille, fond dur hors de 2 à 30 m : 0,5 (elle vit jusqu'à 50 m, habituellement 2 à 30 m : FishBase). */
  vieilleHorsPlage: 0.5,
  /** Présences (0,3 à 1) : maquereau d'avril à octobre, eau à 11 °C ou moins : 0,6 ; vieille en mars et octobre : 0,6 ; lieu noir de mars à octobre : 0,5, de novembre à février : 0,3 (« faible » en Finistère, INFÉRÉ). */
  presence: Object.freeze({ maquereauEauFroide: 0.6, vieilleIntersaison: 0.6, lieuNoirSaison: 0.5, lieuNoirHiver: 0.3 }),
});

/**
 * Année des textes de réglementation lus (data/knowledge/bateau.json : arrêtés 2026). Une autre année : réglementation non vérifiée,
 * dite comme telle ; les fermetures connues restent appliquées (prudence), jamais levées faute de texte.
 */
export const ANNEE_REGLEMENTATION = 2026;
/** Date ISO valide (AAAA-MM-JJ), sinon null. @param {unknown} d @returns {string | null} */
export const dateValide = (d) => (typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(`${d}T00:00:00Z`)) && new Date(`${d}T00:00:00Z`).toISOString().slice(0, 10) === d ? d : null);
const annee = (/** @type {string | null | undefined} */ d) => Number(String(d).slice(0, 4));
/** Rappels d'une réglementation lue pour 2026 ; une autre année : « non vérifiée ». @param {string | null | undefined} d @param {string[]} rappels */
const delAnnee = (d, rappels) => (annee(d) === ANNEE_REGLEMENTATION ? rappels : [`réglementation ${annee(d)} non vérifiée : relis-la avant de garder un poisson`]);

/** @param {unknown} x @returns {x is number} */
const fini = (x) => typeof x === "number" && Number.isFinite(x);
/** Part des heures du créneau dans `cibles` ; null si une heure est inconnue (jamais devinée). @param {unknown} l @param {readonly string[]} cibles */
const part = (l, cibles) => { const a = Array.isArray(l) ? Array.from(l) : [l]; if (!a.length || a.some((x) => x == null)) return null; return a.filter((x) => cibles.includes(/** @type {string} */ (x))).length / a.length; };
/** Moyenne du courant du créneau ; null si une heure est inconnue. @param {Conditions} c */
const courantEtabli = (c) => { const a = Array.isArray(c.courant) ? Array.from(c.courant) : [c.courant]; if (!a.length || a.some((x) => x == null || !(x in LECTURES.courant))) return null; return a.reduce((s, x) => s + LECTURES.courant[/** @type {Courant} */ (x)], 0) / a.length; };
/** @param {Zone} z */
const fondDur = (z) => (z.fond == null ? null : ["epave", "roche", "tombant", "plateau"].includes(z.fond) ? 1 : 0);
/** Profondeur : 1 dans la plage habituelle, 0,5 dans la plage connue de l'espèce, 0 au-dehors. @param {Zone} z @param {[number, number]} hab @param {[number, number]} [aire] */
const profondeur = (z, hab, aire) => (!fini(z.profondeurM) ? null : z.profondeurM >= hab[0] && z.profondeurM <= hab[1] ? 1 : aire && z.profondeurM >= aire[0] && z.profondeurM <= aire[1] ? 0.5 : 0);
/** @param {Conditions} c */
const derive = (c) => { const f = forceSecurite(c); if (!f || !f.complet) return null; return f.force <= LECTURES.derive.pleine ? 1 : f.force <= LECTURES.derive.moitie ? 0.5 : 0; };
/** @param {Conditions} c */
const merPraticable = (c) => { const m = merRetenue(c); if (m.hs == null || !m.complet) return null; return m.hs <= LECTURES.merPraticable.pleine ? 1 : m.hs <= LECTURES.merPraticable.moitie ? 0.5 : 0; };
/** Marée et lumière (lieu noir, saint-pierre) : moyenne du courant établi et de la lumière basse ; inconnue si l'une l'est. @param {Conditions} c */
const mareeLumiere = (c) => { const a = courantEtabli(c), b = part(c.lumiere, ["aube", "crepuscule"]); return a == null || b == null ? null : (a + b) / 2; };

/** @param {string} cle @param {string} nom @param {number} max @param {number} niveau @param {Critere["lire"]} lire @returns {Critere} */
const cr = (cle, nom, max, niveau, lire) => ({ cle, nom, max, niveau, lire });

/** Mois (1 à 12) d'une date ISO. @param {string | null | undefined} d */
const mois = (d) => Number(String(d).slice(5, 7));
/** Jour de l'année sous forme MMJJ. @param {string | null | undefined} d */
const mmjj = (d) => Number(String(d).slice(5, 7)) * 100 + Number(String(d).slice(8, 10));

/**
 * Espèces du moteur, dans l'ordre de Félix (data/knowledge/bateau.json). `presence(z, c, ctx)` : 0,3 à 1, ou null (inconnue :
 * plage entière, fourchette) ; `reglementation(z, c)` : { ouverte, raison, rappels, source } ; `propose(ctx)` : faux si l'espèce
 * n'est proposée que sous condition (lieu noir).
 */
export const ESPECES = Object.freeze([
  Object.freeze({
    id: "lieu-jaune", nom: "lieu jaune", latin: "Pollachius pollachius", niveauPresence: 3, jeton: "ESP_LIEU_JAUNE",
    criteres: Object.freeze([
      cr("structure", "structure dure : épave, roche, tombant", 30, 2, fondDur),
      cr("profondeur", "profondeur de la zone (habituellement 40 à 100 m)", 20, 1, (z) => profondeur(z, [40, 100], [15, 200])),
      cr("maree", "courant établi, pas au plus fort", 20, 5, (_, c) => courantEtabli(c)),
      cr("lumiere", "aube et crépuscule", 15, 5, (_, c) => part(c.lumiere, ["aube", "crepuscule"])),
      cr("derive", "dérive praticable (vent modéré)", 15, 4, (_, c) => derive(c)),
    ]),
    // Adultes résidents des fonds durs et des épaves (FishBase, MarLIN) : présence pleine hors fermeture (INFÉRÉ).
    presence: () => 1,
    reglementation: (/** @type {Zone} */ _z, /** @type {Conditions} */ c) => {
      const v = mmjj(c.dateISO), src = "data/knowledge/bateau.json : lj-reglementation (niveau 1, 2026)";
      if (v >= 101 && v <= 430) return { ouverte: false, raison: "pêche du lieu jaune fermée du 1er janvier au 30 avril, relâcher compris", rappels: [], source: src };
      return { ouverte: true, raison: null, rappels: delAnnee(c.dateISO, ["2 lieux jaunes par pêcheur et par jour", "taille minimale 42 cm", "marquage", "déclaration RecFishing"]), source: src };
    },
  }),
  Object.freeze({
    id: "lieu-noir", nom: "lieu noir", latin: "Pollachius virens", niveauPresence: 3, jeton: "ESP_LIEU_NOIR",
    criteres: Object.freeze([
      cr("profondeur", "profondeur (37 à 364 m)", 47, 1, (z) => profondeur(z, [37, 364])),
      cr("structure", "structure dure", 27, 5, fondDur),
      cr("maree-lumiere", "marée et lumière : courant établi, aube et crépuscule", 26, 5, (_, c) => mareeLumiere(c)),
    ]),
    // Côtier du printemps à l'automne, au large en hiver (FishBase) ; en Finistère, limite sud de l'aire : présence faible (INFÉRÉ).
    presence: (/** @type {Zone} */ _z, /** @type {Conditions} */ c) => ([11, 12, 1, 2].includes(mois(c.dateISO)) ? LECTURES.presence.lieuNoirHiver : LECTURES.presence.lieuNoirSaison),
    reglementation: (/** @type {Zone} */ _z, /** @type {Conditions} */ c) => ({ ouverte: true, raison: null, rappels: delAnnee(c.dateISO, ["taille minimale 35 cm", "marquage"]), source: "data/knowledge/bateau.json : ln-reglementation (niveau 1)" }),
    // Proposé seulement si tes sorties en ont pris, ou si tu l'ajoutes (spécification § 4 ; décidé par Félix, 2 janv. 2027, 11 h 01, P12-Q4 n° 20).
    propose: (/** @type {Contexte} */ ctx) => !!(ctx.especesPrises?.includes("lieu-noir") || ctx.especesAjoutees?.includes("lieu-noir")),
  }),
  Object.freeze({
    id: "maquereau", nom: "maquereau", latin: "Scomber scombrus", niveauPresence: 4, jeton: "ESP_MAQUEREAU",
    criteres: Object.freeze([
      cr("lumiere", "le jour", 31, 1, (_, c) => part(c.lumiere, ["jour"])),
      cr("profondeur", "profondeur de pêche, souvent 15 à 30 m", 31, 2, (z) => (!fini(z.profondeurM) ? null : z.profondeurM >= 15 && z.profondeurM <= 30 ? 1 : LECTURES.maquereauHorsCouche)),
      cr("mer", "mer praticable", 23, 4, (_, c) => merPraticable(c)),
      cr("maree", "marée : courant établi", 15, 5, (_, c) => courantEtabli(c)),
    ]),
    // En côte d'avril à octobre, forte quand l'eau dépasse 11 °C ; faible en hiver (FishBase, peche.com ; HYPOTHÈSE de la spécification).
    presence: (/** @type {Zone} */ _z, /** @type {Conditions} */ c) => { const m = mois(c.dateISO); if (m <= 3 || m >= 11) return 0.3; if (!fini(c.eauC)) return null; return c.eauC > 11 ? 1 : LECTURES.presence.maquereauEauFroide; },
    reglementation: (/** @type {Zone} */ _z, /** @type {Conditions} */ c) => ({ ouverte: true, raison: null, rappels: delAnnee(c.dateISO, ["10 maquereaux par pêcheur et par jour", "taille minimale 20 cm", "marquage", "déclaration RecFishing"]), source: "data/knowledge/bateau.json : maq-reglementation (niveau 1)" }),
  }),
  Object.freeze({
    id: "bar", nom: "bar", latin: "Dicentrarchus labrax", niveauPresence: 5, jeton: "ESP_BAR_BATEAU",
    criteres: Object.freeze([
      cr("structure", "plateaux et roches dans le courant, raz", 30, 5, (z) => (z.raz === true ? 1 : z.fond == null ? null : ["roche", "plateau", "tombant"].includes(z.fond) ? 1 : 0)),
      cr("maree", "courant établi", 25, 5, (_, c) => courantEtabli(c)),
      cr("lumiere", "lumière basse : aube et crépuscule", 20, 5, (_, c) => part(c.lumiere, ["aube", "crepuscule"])),
      cr("mer", "mer formée sur les hauts-fonds, sans danger", 15, 5, (_, c) => { const m = merRetenue(c); return m.hs == null || !m.complet ? null : m.hs >= LECTURES.merFormee.de && m.hs <= LECTURES.merFormee.a ? 1 : 0; }),
      cr("profondeur", "profondeur de moins de 20 m", 10, 5, (z) => (!fini(z.profondeurM) ? null : z.profondeurM < 20 ? 1 : 0)),
    ]),
    // Présence du bar en bateau : à relier à sa biologie du BORD (bar-bord.json) ; inconnue d'ici là : plage entière (fourchette).
    presence: () => null,
    reglementation: (/** @type {Zone} */ z, /** @type {Conditions} */ c) => {
      const src = `src/core/rules.js (réglementation ${REGLEMENTATION.annee}, celle du BORD)`;
      // Latitude inconnue : le régime (nord ou sud du 48e parallèle) n'est pas deviné ; le relâcher seul du nord vaut par prudence.
      if (!fini(z.lat)) { const n = regulationFor(String(c.dateISO), 49); return { ouverte: true, raison: null, rappels: n.noKill ? ["relâcher seul du 1er février au 31 mars au nord du 48e parallèle : position de la zone inconnue, aucun bar conservé"] : delAnnee(c.dateISO, ["position de la zone inconnue : 3 bars par jour au nord du 48e parallèle, 2 au sud", `taille minimale ${n.maille} cm`, "marquage", "déclaration RecFishing"]), source: src }; }
      const r = regulationFor(String(c.dateISO), z.lat);
      return { ouverte: true, raison: null, rappels: r.noKill ? ["relâcher seul du 1er février au 31 mars : aucun bar conservé"] : delAnnee(c.dateISO, [`${r.quota} bars par pêcheur et par jour`, `taille minimale ${r.maille} cm`, "marquage", "déclaration RecFishing"]), source: src };
    },
  }),
  Object.freeze({
    id: "vieille", nom: "vieille", latin: "Labrus bergylta", niveauPresence: 1, jeton: "ESP_VIEILLE",
    criteres: Object.freeze([
      cr("roche", "roche et laminaires, 2 à 30 m", 44, 1, (z) => { if (z.fond == null || !fini(z.profondeurM)) return null; const dur = ["roche", "laminaires", "tombant", "plateau"].includes(z.fond); return !dur ? 0 : z.profondeurM >= 2 && z.profondeurM <= 30 ? 1 : LECTURES.vieilleHorsPlage; }),
      cr("lumiere", "le jour", 31, 1, (_, c) => part(c.lumiere, ["jour"])),
      cr("vives-eaux", "vives-eaux", 13, 1, (_, c) => (!fini(c.coefficient) ? null : c.coefficient >= LECTURES.vivesEaux ? 1 : 0)),
      cr("mer", "mer praticable sur la roche", 12, 4, (_, c) => merPraticable(c)),
    ]),
    // Plus active au printemps et en été ; les labres « hibernent » dans les failles en hiver (Morel et al. 2013 ; revue Devon and Severn IFCA).
    presence: (/** @type {Zone} */ _z, /** @type {Conditions} */ c) => { const m = mois(c.dateISO); return m >= 4 && m <= 9 ? 1 : m === 3 || m === 10 ? LECTURES.presence.vieilleIntersaison : 0.3; },
    reglementation: (/** @type {Zone} */ _z, /** @type {Conditions} */ c) => ({ ouverte: true, raison: null, rappels: delAnnee(c.dateISO, ["aucune taille minimale ni aucun quota trouvés dans les textes lus"]), source: "data/knowledge/bateau.json : vieille-reglementation (INCONNU)" }),
  }),
  Object.freeze({
    id: "saint-pierre", nom: "saint-pierre", latin: "Zeus faber", niveauPresence: 5, jeton: "ESP_SAINT_PIERRE",
    criteres: Object.freeze([
      cr("profondeur", "près du fond, 50 à 150 m (de 5 à 400 m)", 64, 1, (z) => profondeur(z, [50, 150], [5, 400])),
      cr("maree-lumiere", "marée et lumière : courant établi, aube et crépuscule", 36, 5, (_, c) => mareeLumiere(c)),
    ]),
    // Saison en côte inconnue (source à trouver) : présence inconnue, plage entière (spécification § 4).
    presence: () => null,
    reglementation: (/** @type {Zone} */ _z, /** @type {Conditions} */ c) => ({ ouverte: true, raison: null, rappels: delAnnee(c.dateISO, ["aucune taille minimale ni aucun quota trouvés dans les textes lus"]), source: "data/knowledge/bateau.json : sp-reglementation (INCONNU)" }),
  }),
]);
export const ESPECE = Object.freeze(Object.fromEntries(ESPECES.map((e) => [e.id, e])));
/** Présence inconnue : plage entière (spécification § 4). */
export const PRESENCE_PLAGE = Object.freeze([0.3, 1]);

/**
 * Favorabilité d'une espèce sur une zone : { id, min, max, nombre, connue, raison, criteres }. `nombre` : la note quand la
 * fourchette est fermée (min = max), sinon null ; `connue` : part des maximums connus. Moins de la moitié connue : min, max et
 * nombre à null, raison dite.
 * @param {typeof ESPECES[number]} e @param {Zone} z @param {Conditions} c @param {Contexte} [ctx]
 */
export function favorabiliteEspece(e, z, c, ctx = {}) {
  const lus = e.criteres.map((k) => { const v = k.lire(z, c); return { cle: k.cle, nom: k.nom, max: k.max, niveau: k.niveau, valeur: v == null ? null : Math.max(0, Math.min(1, v)) }; });
  const connus = lus.filter((k) => k.valeur != null), connue = connus.reduce((s, k) => s + k.max, 0) / 100;
  const bas = connus.reduce((s, k) => s + k.max * /** @type {number} */ (k.valeur), 0), haut = bas + lus.filter((k) => k.valeur == null).reduce((s, k) => s + k.max, 0);
  const p = dateValide(c.dateISO) ? e.presence(z, c) : null, [pMin, pMax] = p == null ? PRESENCE_PLAGE : [p, p];
  if (connue < 0.5) return { id: e.id, nom: e.nom, min: null, max: null, nombre: null, connue, presence: p, raison: `moins de la moitié des critères connus (${lus.filter((k) => k.valeur == null).map((k) => k.nom).join(", ")})`, criteres: lus };
  const min = Math.round(bas * pMin), max = Math.round(haut * pMax);
  return { id: e.id, nom: e.nom, min, max, nombre: min === max ? min : null, connue, presence: p, raison: null, criteres: lus };
}

/**
 * Espèces d'une zone : proposées (ouvertes et proposées), triées par favorabilité ; non proposées, avec leur raison.
 * La réponse de la zone suit la meilleure espèce proposée (sa note, ou sa borne basse quand une donnée manque) : ajouter une
 * espèce ne la fait jamais baisser (avantage du multi-espèces, remarque de Félix, PT9-03, T-BAT-10).
 * @param {Zone} z @param {Conditions} c @param {{ especes?: string[], contexte?: Contexte }} [o]
 */
export function especesDeLaZone(z, c, o = {}) {
  const ctx = o.contexte ?? {}, liste = (o.especes ?? ESPECES.map((e) => e.id)).map((id) => ESPECE[id]).filter(Boolean);
  const proposees = [], nonProposees = [];
  // Date inconnue ou illisible : réglementation et présence invérifiables, aucune espèce proposée (jamais « ouverte » par défaut).
  if (!dateValide(c.dateISO)) return { proposees: [], nonProposees: liste.map((e) => ({ id: e.id, nom: e.nom, raison: "date inconnue : réglementation non vérifiable", source: "SPEC-MOTEUR-BATEAU.md § 5" })), reponse: null };
  for (const e of liste) {
    const r = e.reglementation(z, c);
    if (!r.ouverte) { nonProposees.push({ id: e.id, nom: e.nom, raison: r.raison, source: r.source }); continue; }
    if ("propose" in e && typeof e.propose === "function" && !e.propose(ctx)) { nonProposees.push({ id: e.id, nom: e.nom, raison: "proposé seulement si tes sorties en ont pris, ou si tu l'ajoutes", motif: "a-ajouter", source: "SPEC-MOTEUR-BATEAU.md § 4 ; Félix, 2 janv. 2027, 11 h 01 (P12-Q4 n° 20)" }); continue; }
    proposees.push({ ...favorabiliteEspece(e, z, c, ctx), rappels: r.rappels, sourceReglementation: r.source });
  }
  const cleTri = (/** @type {{ min: number | null }} */ x) => x.min ?? -1;
  proposees.sort((a, b) => cleTri(b) - cleTri(a) || (b.max ?? -1) - (a.max ?? -1));
  const meilleure = proposees.find((x) => x.min != null) ?? null;
  return { proposees, nonProposees, reponse: meilleure ? { espece: meilleure.id, note: meilleure.min, noteMax: meilleure.max, fourchette: meilleure.nombre == null } : null };
}
