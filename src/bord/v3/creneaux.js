// MOTEUR BORD V3 — créneaux du jour d'un spot : fenêtres de marée de sa fiche placées sur la marée calculée de son port
// (src/core/maree.js, registre data/maree/ports.json), avec le coefficient de la marée et la bande de lumière au poste
// (src/core/soleil.js). Sans port ni fenêtre documentée : aucun créneau, « Fenêtre non déterminable » et sa raison
// (REC-09). Rien n'est deviné : le port par défaut d'un guide V2 ne sert qu'à un spot de ce guide (règle V2, INFÉRÉ).
import { localDecimal, tideDay } from "../../core/maree.js";
import { heuresSoleil, windowLight } from "../../core/soleil.js";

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
 * @property {boolean | null} nuit
 * @property {number} mois
 */

const H = 36e5;

/** Port de marée d'un spot : celui de sa fiche, sinon celui de son guide V2 ; null s'il n'y en a pas. @param {SpotV3} s @param {RegistrePorts} R */
export function portDe(s, R) {
  if (s.portMaree && R.ports[s.portMaree]) return { cle: s.portMaree, origine: "fiche" };
  const d = s.guideV2 ? R.parDefaut[s.guideV2] : null;
  return d && R.ports[d] ? { cle: d, origine: "guide V2" } : null;
}

/** @param {string} band @returns {Bande | null} */
const bande = (band) => (band === "aube" || band === "crepuscule" || band === "jour" || band === "nuit" ? band : null);

/**
 * Créneaux d'un jour (date ISO, heure de Paris) : { creneaux, port, raison }. Un créneau chevauche la journée (V2).
 * @param {SpotV3} s @param {string} dateISO @param {RegistrePorts} R
 * @returns {{ creneaux: CreneauMaree[], port: { cle: string, origine: string } | null, raison: string | null }}
 */
export function creneauxDuJour(s, dateISO, R) {
  if (!s.fenetres.length) return { creneaux: [], port: null, raison: "aucune fenêtre de marée documentée dans la fiche" };
  const port = portDe(s, R);
  if (!port) return { creneaux: [], port: null, raison: "port de marée du spot inconnu" };
  const maree = tideDay(dateISO, port.cle, undefined, R.ports);
  const soleil = Number.isFinite(s.lat) && Number.isFinite(s.lon) ? heuresSoleil(dateISO, s.lat, s.lon) : null;
  const mois = Number(dateISO.slice(5, 7));
  /** @type {CreneauMaree[]} */
  const out = [];
  for (const w of s.fenetres) {
    for (const ev of maree.events.filter((/** @type {any} */ e) => e.type === w.reference)) {
      const debutMs = ev.ms + w.debutH * H, finMs = ev.ms + w.finH * H;
      const debutDec = localDecimal(debutMs, dateISO), finDec = localDecimal(finMs, dateISO);
      if (finDec <= 0 || debutDec >= 24) continue;   // fenêtre hors de la journée (même règle que la V2, computeWindows)
      const lum = soleil ? bande(windowLight({ startDecimal: debutDec, endDecimal: finDec, label: "" }, soleil).band) : null;
      out.push({ id: `${w.id}@${Math.round(debutMs / 6e4)}`, debutMs, finMs, debutDec, finDec, priorite: w.priorite, coef: Number.isFinite(ev.coef) ? ev.coef : null,
        lumiere: lum, nuit: lum == null ? null : lum === "nuit", mois });
    }
  }
  out.sort((a, b) => a.debutMs - b.debutMs);
  return { creneaux: out, port, raison: out.length ? null : "aucune fenêtre de la fiche ne commence ce jour-là" };
}
