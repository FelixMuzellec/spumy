// MOTEUR BORD V3 — créneaux du jour d'un spot : fenêtres de marée de sa fiche placées sur la marée calculée de son port
// (src/core/maree.js, registre data/maree/ports.json), avec le coefficient de la marée et la bande de lumière au poste
// (src/core/soleil.js). Sans port ni fenêtre documentée : aucun créneau, « Fenêtre non déterminable » et sa raison
// (REC-09). Rien n'est deviné : le port par défaut d'un guide V2 ne sert qu'à un spot de ce guide (règle V2, INFÉRÉ).
import { localDecimal, tideDay } from "../../core/maree.js";
import { partBasseMer, pleineMerPendant } from "./fiche.js";
import { lune, hauteurLune } from "../../core/lune.js";
import { heuresSoleil, overlapH, windowLight } from "../../core/soleil.js";

/** @typedef {import("./fiche.js").SpotV3} SpotV3 */
/** @typedef {import("./types.js").Bande} Bande */
/** @typedef {{ ports: Record<string, any>, parDefaut: Record<string, string> }} RegistrePorts */
/**
 * @typedef {object} CreneauMaree
 * @property {string} id
 * @property {number} debutMs
 * @property {number} finMs
 * @property {number} debutDec heure de Paris, décimale
 * @property {number} finDec
 * @property {"prime" | "bon"} priorite
 * @property {number | null} coef
 * @property {Bande | null} lumiere
 * @property {boolean | null} nuit vrai dès qu'une partie du créneau est de nuit (CT-01), même si la bande principale est autre
 * @property {boolean} luneVisible lune levée et éclairée à plus de 75 % au milieu du créneau (AP-08) ; le ciel dégagé se lit dans la météo
 * @property {number} mois
 * @property {{ ms: number, coef: number | null, texte: string, proche?: boolean } | null} pleineMer pleine mer qui recouvre le poste pendant le créneau, ou null ; `proche` : hors du créneau, mais plus proche que la basse mer
 * @property {boolean} raccourci créneau de la fiche coupé à la mi-marée
 */

const H = 36e5;

/** Port de marée d'un spot : celui de sa fiche, sinon celui de son guide V2 ; null s'il n'y en a pas. @param {SpotV3} s @param {RegistrePorts} R */
export function portDe(s, R) {
  if (s.portMaree && R.ports[s.portMaree]) return { cle: s.portMaree, origine: "fiche" };
  const d = s.guideV2 ? R.parDefaut[s.guideV2] : null;
  return d && R.ports[d] ? { cle: d, origine: "guide V2" } : null;
}

/** @type {WeakMap<object, Map<string, any>>} */
const MAREES = new WeakMap();
/** Marée d'un port et d'un jour, calculée une fois : tous les spots du port la partagent (K-22). Même résultat que `tideDay`. @param {string} dateISO @param {string} cle @param {RegistrePorts} R */
export function mareeDuPort(dateISO, cle, R) {
  let m = MAREES.get(R); if (!m) { m = new Map(); MAREES.set(R, m); }
  const k = `${dateISO}|${cle}`; let v = m.get(k);
  if (!v) { if (m.size > 600) m.clear(); v = tideDay(dateISO, cle, undefined, R.ports); m.set(k, v); }
  return v;
}

/** @param {string} band @returns {Bande | null} */
const bande = (band) => (band === "aube" || band === "crepuscule" || band === "jour" || band === "nuit" ? band : null);

/** Une partie de [debut, fin] (heures décimales) est-elle de nuit, entre la fin du crépuscule civil et l'aube civile ? Un instant suffit : la
 * sécurité lit le pire moment du créneau, pas sa plus longue part (SEC-04, CT-01). null sans éphéméride. @param {number} debut @param {number} fin @param {any} soleil */
export function nuitPendant(debut, fin, soleil) {
  if (!soleil || soleil.dusk == null || soleil.dawn == null) return null;
  return [-24, 0, 24].some((d) => overlapH(debut, fin, soleil.dusk + d, soleil.dawn + 24 + d) > 0);
}
/** Part éclairée au-delà de laquelle la lune compte comme visible (AP-08). */
const LUNE_MIN = 0.75;

/**
 * Créneaux d'un jour (date ISO, heure de Paris) : { creneaux, port, raison }. Un créneau chevauche la journée (V2).
 * @param {SpotV3} s @param {string} dateISO @param {RegistrePorts} R
 * @returns {{ creneaux: CreneauMaree[], port: { cle: string, origine: string } | null, raison: string | null }}
 */
export function creneauxDuJour(s, dateISO, R) {
  if (!s.fenetres.length) return { creneaux: [], port: null, raison: "aucune fenêtre de marée documentée dans la fiche" };
  const port = portDe(s, R);
  if (!port) return { creneaux: [], port: null, raison: "port de marée du spot inconnu" };
  const maree = mareeDuPort(dateISO, port.cle, R);
  const soleil = Number.isFinite(s.lat) && Number.isFinite(s.lon) ? heuresSoleil(dateISO, s.lat, s.lon) : null;
  const mois = Number(dateISO.slice(5, 7));
  /** @type {CreneauMaree[]} */
  const out = [];
  for (const w of s.fenetres) {
    for (const ev of maree.events.filter((/** @type {any} */ e) => e.type === w.reference)) {
      const theorique = ev.ms + w.debutH * H, c = duCoteBasseMer(s, dateISO, port.cle, R, theorique, ev.ms + w.finH * H), { debutMs, finMs } = c;
      const debutDec = localDecimal(debutMs, dateISO), finDec = localDecimal(finMs, dateISO);
      if (finDec <= 0 || debutDec >= 24) continue;   // fenêtre hors de la journée (même règle que la V2, computeWindows)
      const lum = soleil ? bande(windowLight({ startDecimal: debutDec, endDecimal: finDec, label: "" }, soleil).band) : null;
      const milieu = (debutMs + finMs) / 2;
      out.push({ id: `${w.id}@${Math.round(theorique / 6e4)}`, debutMs, finMs, debutDec, finDec, priorite: w.priorite, coef: Number.isFinite(ev.coef) ? ev.coef : null,
        lumiere: lum, nuit: nuitPendant(debutDec, finDec, soleil), luneVisible: lune(milieu).eclairee > LUNE_MIN && hauteurLune(milieu, s.lat, s.lon) > 0, mois,
        raccourci: c.raccourci, pleineMer: c.pleineMer });
    }
  }
  out.sort((a, b) => a.debutMs - b.debutMs);
  return { creneaux: out, port, raison: out.length ? null : "aucune fenêtre de la fiche ne commence ce jour-là" };
}

/**
 * Créneau d'un poste atteint autour de la basse mer, coupé à la mi-marée quand sa fiche le demande (Félix, 17 déc. 2026, 21 h 13 : « Raccourci la durée des
 * créneaux ») ; s'il n'en reste rien, il garde ses heures et sa raison « Non recommandé », jamais passé sous silence. Les autres postes ne changent pas.
 * @param {SpotV3} s @param {string} dateISO @param {string} cle @param {RegistrePorts} R @param {number} debutMs @param {number} finMs
 * @returns {{ debutMs: number, finMs: number, raccourci: boolean, pleineMer: CreneauMaree["pleineMer"] }}
 */
export function duCoteBasseMer(s, dateISO, cle, R, debutMs, finMs) {
  const pms = pleinesMers(dateISO, cle, R), tel = { debutMs, finMs, raccourci: false, pleineMer: pleineMerPendant(s, pms, debutMs, finMs) };
  if (!s.pleineMer?.coteBasseMer) return tel;
  const p = partBasseMer(etales(dateISO, cle, R), debutMs, finMs);
  if (p) return { ...p, raccourci: p.debutMs > debutMs || p.finMs < finMs, pleineMer: null };
  const milieu = (debutMs + finMs) / 2, pm = [...pms].sort((a, b) => Math.abs(a.ms - milieu) - Math.abs(b.ms - milieu))[0];
  return { ...tel, pleineMer: tel.pleineMer ?? { ms: pm.ms, coef: Number.isFinite(pm.coef) ? /** @type {number} */ (pm.coef) : null, texte: s.pleineMer.texte, proche: true } };
}

/** Pleines et basses mers de la veille, du jour et du lendemain, dans l'ordre. @param {string} dateISO @param {string} cle @param {RegistrePorts} R @returns {{ ms: number, type: string, coef?: number | null }[]} */
function etales(dateISO, cle, R) {
  const j = (/** @type {number} */ k) => new Date(Date.parse(`${dateISO}T12:00:00Z`) + k * 864e5).toISOString().slice(0, 10);
  const l = [-1, 0, 1].flatMap((k) => mareeDuPort(j(k), cle, R).events).sort((/** @type {any} */ a, /** @type {any} */ b) => a.ms - b.ms);
  return l.filter((/** @type {any} */ e, /** @type {number} */ i) => !i || e.type !== l[i - 1].type || e.ms - l[i - 1].ms > H); // le même étale, lu dans deux jours voisins, compte une fois
}

/** Pleines mers de la veille, du jour et du lendemain : un créneau passe souvent minuit. @param {string} dateISO @param {string} cle @param {RegistrePorts} R @returns {{ ms: number, coef?: number | null }[]} */
export function pleinesMers(dateISO, cle, R) {
  const j = (/** @type {number} */ k) => new Date(Date.parse(`${dateISO}T12:00:00Z`) + k * 864e5).toISOString().slice(0, 10);
  return [-1, 0, 1].flatMap((k) => mareeDuPort(j(k), cle, R).events.filter((/** @type {any} */ e) => e.type === "PM"));
}

/** @type {WeakMap<RegistrePorts, WeakMap<SpotV3, Map<string, ReturnType<typeof creneauxDuJour>>>>} */
const GARDES = new WeakMap();
/** Créneaux gardés en mémoire pour un même spot (même objet), un même jour et un même registre : la journée est rejouée à chaque temps de route
 * reçu, les créneaux n'en dépendent pas (K-22, T-PERF-04). @param {SpotV3} s @param {string} dateISO @param {RegistrePorts} R */
export function creneauxGardes(s, dateISO, R) {
  let parSpot = GARDES.get(R); if (!parSpot) GARDES.set(R, parSpot = new WeakMap());
  let parJour = parSpot.get(s); if (!parJour) parSpot.set(s, parJour = new Map());
  let r = parJour.get(dateISO);
  if (!r) { if (parJour.size >= 10) parJour.clear(); parJour.set(dateISO, r = creneauxDuJour(s, dateISO, R)); }
  return r;
}
