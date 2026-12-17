// MOTEUR BORD V3 — lecture d'une fiche V3 (data/spots/fiches, schéma data/schema/spot-v3.schema.json) en entrées du
// moteur (contrat 06 § 2). Une rubrique INCONNUE reste inconnue (null) : rien n'est deviné, aucune valeur V2 n'est reprise
// en silence (AP-09 (a), SEC-02). Les champs V2 non repris (secteur, distance fixe, Pertinence) ne sont jamais lus.

/** @typedef {import("./types.js").Creneau} Creneau */
/** @typedef {import("./types.js").Regime} Regime */
/** @typedef {import("./types.js").StatutPlage} StatutPlage */
/** @typedef {{ statut?: string, valeur?: any, texte?: string, raison?: string }} Rubrique */

/**
 * Spot lu dans sa fiche : ce qui ne dépend pas du jour.
 * @typedef {object} SpotV3
 * @property {string} id
 * @property {string} nom
 * @property {number} lat
 * @property {number} lon
 * @property {Regime} regime
 * @property {boolean} regimeDeduit le régime vient du type de poste écrit dans la fiche (Confiance : domaine)
 * @property {{ texte: string, coefAuDela: number | null, coteBasseMer: boolean } | null} pleineMer `coteBasseMer` : créneaux raccourcis à la mi-marée (Félix, 17 déc. 2026, 21 h 13) ; poste recouvert à marée haute ou atteint à basse mer seulement ; `coefAuDela` : seulement au-dessus de ce coefficient, sourcé
 * @property {boolean} abriHoule abrité de la houle du large seulement (décision de Félix, 17 déc. 2026, 10 h 14) ; jamais lu par la sécurité
 * @property {boolean | null} rade inconnu en V3 (le secteur V2 n'est pas repris) : lu comme côte ouverte
 * @property {number[]} exposes
 * @property {number[]} abrites
 * @property {number | null} azimutCoteDeg D4 : renseigné seulement avec une source
 * @property {{ statut: StatutPlage, valeur: number[] | undefined }} plageCoef
 * @property {number | null} engagement
 * @property {number | null} houleMaxM
 * @property {number | null} coefMaxDur
 * @property {string[] | null} accesMaree contraintes de marée ; [] : aucune ; null : inconnu
 * @property {boolean} fenetreSecuriteConnue
 * @property {string[]} consignes
 * @property {boolean | null} fermetureOfficielle false seulement si la réglementation locale est lue et sans réserve
 * @property {{ statut: string, positionControlee: boolean }} fiche
 * @property {boolean} positionControlee
 * @property {boolean} accesConnu
 * @property {boolean} cotentin zone lue sur la position, jamais affichée (PF-09)
 * @property {{ id: string, reference: "BM" | "PM", debutH: number, finH: number, priorite: "prime" | "bon" }[]} fenetres
 * @property {{ du: string, au: string }[]} fermetures périodes « MM-JJ » où l'accès est fermé, sourcées (02 § 4, point 3) ; [] : aucune écrite
 * @property {"v2_preserved" | string} origine
 * @property {string | null} portMaree port de marée de la fiche (INFÉRÉ), sinon null
 * @property {string | null} guideV2 guide V2 d'origine (son port par défaut sert quand la fiche n'en a pas : règle V2)
 */

/** @param {Rubrique | undefined} r */
const connue = (r) => (r && r.statut && r.statut !== "INCONNU" ? r.valeur ?? null : null);
/** @type {(x: unknown) => x is number} */
const fini = (x) => typeof x === "number" && Number.isFinite(x);
/** @param {unknown} v @returns {number[]} */
const angles = (v) => (Array.isArray(v) ? v.filter(fini) : []);

/**
 * Régime du poste d'après son type écrit (règle de la V2, `regimeOf`) : abri, plage ou roche. Le type est ce qui précède le
 * tiret : le lieu qui le suit ne compte pas (« POINTE ROCHEUSE / FALAISE — Éperon entre deux plages » reste une roche). Mots
 * entiers (« Locmaria » n'est pas une ria) ; une plage citée après une roche la situe, elle ne change pas le poste.
 * @param {string} texte @returns {Regime}
 */
export function regimeDuType(texte) {
  const ty = String(texte || "").split(" — ")[0].replace(/\([^)]*\)/g, " ").toUpperCase(), mot = (/** @type {string} */ m) => ty.search(new RegExp(`(?<!\\p{L})(?:${m})(?!\\p{L})`, "u"));
  if (mot("HAVRE|RIA|ESTUAIRE|EMBOUCHURE") >= 0) return "abri";
  const plage = mot("PLAGES?|ESTRAN SABLEUX|POINTE SABLEUSE"), roche = mot("ROCH(?:E|ES|ER|ERS|EUX|EUSES?)");
  return plage >= 0 && (roche < 0 || plage < roche) ? "plage" : "roche";
}
/** Régime écrit dans la fiche (`environment.milieu.valeur`), qui l'emporte sur la lecture du type (comme `spot.regime` en V2). @param {any} milieu @returns {{ regime: Regime, regimeDeduit: boolean }} */
const regimeDe = (milieu) => (["roche", "plage", "abri"].includes(milieu?.valeur) ? { regime: milieu.valeur, regimeDeduit: milieu.statut !== "VÉRIFIÉ" } : { regime: regimeDuType(milieu?.texte), regimeDeduit: true });

/** Cotentin (règle de Confiance AP-08 seulement) : même borne que l'épreuve de la phase 8 (`zoneDe`). @param {number} lat @param {number} lon */
export const auCotentin = (lat, lon) => lon > -2 && lat >= 48.75;

/** @param {any} ta @returns {SpotV3["fenetres"]} */
function fenetresDe(ta) {
  /** @type {SpotV3["fenetres"]} */
  const out = [];
  for (const phase of ["basse", "montante", "haute", "descendante"]) {
    for (const w of Array.isArray(connue(ta?.[phase])) ? connue(ta[phase]) : []) {
      if (!fini(w?.debut_h) || !fini(w?.fin_h) || !["BM", "PM"].includes(w?.reference)) continue;
      out.push({ id: String(w.id), reference: w.reference, debutH: w.debut_h, finH: w.fin_h, priorite: w.priorite === "prime" ? "prime" : "bon" });
    }
  }
  return out;
}

/** Consignes de la fiche (texte) ; une consigne générale reste une consigne, pas une fenêtre de sécurité. @param {any} S */
const consignesDe = (S) => (Array.isArray(S?.consignes) ? S.consignes.filter((/** @type {Rubrique} */ c) => c && c.statut !== "INCONNU" && c.texte).map((/** @type {Rubrique} */ c) => String(c.texte)) : []);

/** @param {any} plage @returns {SpotV3["plageCoef"]} */
function plageDe(plage) {
  const statut = /** @type {StatutPlage} */ (plage?.statut === "VÉRIFIÉ" || plage?.statut === "INFÉRÉ" ? plage.statut : "INCONNU");
  return { statut, valeur: statut === "INCONNU" ? undefined : plage.valeur };
}
/** @param {unknown} v */
const nombreOuNul = (v) => (fini(v) ? v : null);

/** Codes d'accès qu'une pleine mer pendant le créneau rend impraticables (Félix, 17 déc. 2026, 10 h 30). */
const PLEINE_MER = /** @type {Record<string, string>} */ ({ submersible_a_pleine_mer: "poste recouvert à marée haute", praticable_a_basse_mer_seulement: "accès praticable seulement autour de la basse mer" });
/** @param {any} r rubrique acces_maree @param {any} codes @returns {{ texte: string, coefAuDela: number | null, coteBasseMer: boolean } | null} */
function pleineMerDe(r, codes) {
  const c = Array.isArray(codes) ? Object.keys(PLEINE_MER).find((k) => codes.includes(k)) : null;
  return c ? { texte: PLEINE_MER[c], coefAuDela: fini(r?.quand?.coefAbove) ? r.quand.coefAbove : null, coteBasseMer: r?.quand?.cote === "basse_mer" } : null;
}

/** Rubriques de sécurité de la fiche. @param {any} S @param {any} W */
function securiteDe(S, W) {
  const e = connue(S.engagement), acces = connue(S.acces_maree);
  return {
    engagement: e === 1 || e === 2 || e === 3 ? e : null,
    houleMaxM: nombreOuNul(connue(S.houle_max_m)),
    coefMaxDur: nombreOuNul(connue(S.coef_max)),
    accesMaree: Array.isArray(acces) ? acces.map(String) : null,
    fenetreSecuriteConnue: W?.securite?.statut != null && W.securite.statut !== "INCONNU",
    consignes: consignesDe(S),
    pleineMer: pleineMerDe(S.acces_maree, acces),
  };
}

/** Qualité et accès : preuves du poste, réglementation lue, stationnement. @param {any} f */
function qualiteDe(f) {
  const Q = f.quality?.criteres || {}, positionControlee = Q["QUAL-3"]?.ok === true;
  const st = f.access?.stationnement?.statut;
  return {
    fermetureOfficielle: Q["QUAL-6"]?.ok === true ? false : null,
    fiche: { statut: String(f.quality?.statut || "candidate"), positionControlee }, positionControlee,
    accesConnu: st != null && st !== "INCONNU",
  };
}

/** D4 : direction du large vue du poste, seulement avec une source ; sinon null, jamais devinée. @param {any} r */
const azimutDe = (r) => { const a = connue(r); return fini(a) && a >= 0 && a < 360 && Array.isArray(r.sources) && r.sources.length > 0 ? a : null; };
const MMJJ = /^(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/;
/** Périodes de fermeture écrites et sourcées. @param {any} r @returns {{ du: string, au: string }[]} */
const fermeturesDe = (r) => { const p = connue(r)?.fermetures; return Array.isArray(p) ? p.filter((x) => MMJJ.test(x?.du) && MMJJ.test(x?.au)).map((x) => ({ du: x.du, au: x.au })) : []; };
/** L'accès du spot est-il fermé ce jour-là (bornes comprises ; une période peut passer le Nouvel An) ? @param {Pick<SpotV3, "fermetures">} s @param {string} dateISO */
export const accesFermeLe = (s, dateISO) => { const j = dateISO.slice(5); return (s.fermetures ?? []).some(({ du, au }) => (du <= au ? j >= du && j <= au : j >= du || j <= au)); };

/** Abri de la houle du large : seulement une décision écrite (Félix, 17 déc. 2026, 10 h 14). @param {any} r */
const abriHouleDe = (r) => r?.statut === "DÉCIDÉ" && r.valeur === true;
/** @param {unknown} v @returns {string | null} */
const texteOuNul = (v) => (typeof v === "string" ? v : null);

/** @param {any} f fiche V3 @returns {SpotV3} */
export function lireFiche(f) {
  const C = f.conditions || {}, lat = f.coordinates?.lat, lon = f.coordinates?.lon;
  return {
    id: f.id, nom: f.name, lat, lon,
    ...regimeDe(f.environment?.milieu), rade: null, abriHoule: abriHouleDe(f.environment?.abri_houle),
    exposes: angles(connue(C.defavorables)?.exposition_deg), abrites: angles(connue(C.favorables)?.abri_deg),
    azimutCoteDeg: azimutDe(f.environment?.azimut_cote_deg), fermetures: fermeturesDe(f.access?.restrictions),
    plageCoef: plageDe(f.tide_approaches?.coefficients),
    ...securiteDe(f.safety || {}, f.windows), ...qualiteDe(f),
    cotentin: auCotentin(lat, lon), fenetres: fenetresDe(f.tide_approaches), origine: f.origin,
    portMaree: texteOuNul(connue(f.tide_approaches?.port_maree)), guideV2: texteOuNul(f.legacy?.guide),
  };
}

/**
 * Isolement par la marée pour un créneau (D6-21) : aucune contrainte connue → false ; contrainte sans fenêtre de sécurité
 * documentée → null (rien ne situe le créneau) ; accès inconnu → null. Le calcul d'une fenêtre documentée viendra avec
 * elle : aujourd'hui une seule fiche en a une, et elle n'est pas encore lue (null, donc « à vérifier »).
 * @param {SpotV3} s @returns {boolean | null}
 */
export function isolementDe(s) {
  if (s.accesMaree == null) return null;
  if (!s.accesMaree.length) return false;
  return null;
}

/**
 * Pleine mer pendant le créneau, sur un poste qu'elle recouvre ou dont elle coupe l'accès (Félix, 17 déc. 2026, 10 h 30) : sa raison, sinon null.
 * Un coefficient inconnu ne lève jamais la contrainte.
 * @param {SpotV3} s @param {{ ms: number, coef?: number | null }[]} pleinesMers pleines mers calculées @param {number} debutMs @param {number} finMs
 * @returns {{ ms: number, coef: number | null, texte: string } | null}
 */
export function pleineMerPendant(s, pleinesMers, debutMs, finMs) {
  const r = s.pleineMer; if (!r) return null;
  const pm = pleinesMers.find((e) => e.ms >= debutMs && e.ms <= finMs && (r.coefAuDela == null || !fini(e.coef) || e.coef > r.coefAuDela));
  return pm ? { ms: pm.ms, coef: fini(pm.coef) ? pm.coef : null, texte: r.texte } : null;
}

/**
 * Partie de [debut, fin] plus proche de la basse mer que de la pleine mer : la plus longue, coupée à la mi-marée ; null s'il n'en reste rien
 * (Félix, 17 déc. 2026, 21 h 13). @param {{ ms: number, type: string }[]} etales pleines et basses mers, dans l'ordre @param {number} debutMs @param {number} finMs
 * @returns {{ debutMs: number, finMs: number } | null}
 */
export function partBasseMer(etales, debutMs, finMs) {
  let r = /** @type {{ debutMs: number, finMs: number } | null} */ (null);
  etales.forEach((e, i) => {
    const a = etales[i - 1], z = etales[i + 1]; if (e.type !== "BM" || !a || !z) return;
    const d = Math.max(debutMs, (a.ms + e.ms) / 2), f = Math.min(finMs, (e.ms + z.ms) / 2);
    if (f > d && (!r || f - d > r.finMs - r.debutMs)) r = { debutMs: d, finMs: f };
  });
  return r;
}

/**
 * Entrées statiques du créneau tirées de la fiche ; le créneau (marée, lumière, mois) et la météo s'y ajoutent.
 * @param {SpotV3} s @returns {Creneau}
 */
export function entreesFiche(s) {
  return {
    regime: s.regime, regimeDeduit: s.regimeDeduit, rade: s.rade, abriHoule: s.abriHoule, exposes: s.exposes, abrites: s.abrites, azimutCoteDeg: s.azimutCoteDeg, plageCoef: s.plageCoef,
    engagement: s.engagement, houleMaxM: s.houleMaxM, coefMaxDur: s.coefMaxDur, isolement: isolementDe(s), contrainteMaree: (s.accesMaree?.length ?? 0) > 0,
    fermetureOfficielle: s.fermetureOfficielle, fiche: s.fiche, cotentin: s.cotentin,
  };
}
