// V3, phase 10 — données de la fiche d'un spot, en fonctions pures (testées par tests/presentation-v3.mjs) : statut d'une
// information en clair (PF-01), fenêtres de marée lues dans tide_approaches.<phase>.valeur[] (06 § 2, T-FIC-02), champs
// d'une règle (T-FIC-03), début du créneau retenu (indicateurs du jour, AC-P3-02). Aucune valeur devinée.
import * as A from "../presentation/index.js";
import { tideDay } from "../../core/maree.js";
import { heuresSoleil } from "../../core/soleil.js";
import { favorabiliteAffichee } from "./journee.js";
import { portDe } from "../../bord/v3/creneaux.js";

export const PHASES = /** @type {const} */ ([["basse", "Basse mer"], ["montante", "Montante"], ["haute", "Pleine mer"], ["descendante", "Descendante"]]);
const MOIS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
/** « 23 nov. 2026 » depuis « 2026-11-23 ». @param {string | null | undefined} iso */
export const dateCourte = (iso) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? ""); return m ? `${Number(m[3])} ${MOIS[Number(m[2]) - 1]} ${m[1]}` : null; };
/** Statut d'une information de fiche, en clair (PF-01). @param {any} info */
export function statutInfo(info) {
  const d = dateCourte(info?.verifie_le);
  if (info?.statut === "VÉRIFIÉ") return d ? `vérifié le ${d}` : "vérifié";
  if (info?.statut === "INFÉRÉ") return d ? `déduit, relu le ${d}` : "déduit, à confirmer";
  return "non documenté";
}
/** Décalage de marée : « BM +0 h → BM +3 h ». @param {{ reference: string, debut_h: number, fin_h: number }} w */
export const decalage = (w) => { const s = (/** @type {number} */ h) => `${w.reference} ${h < 0 ? "−" : "+"}${A.nombre(Math.abs(h), h % 1 ? 1 : 0)} h`; return `${s(w.debut_h)} → ${s(w.fin_h)}`; };

/** Fenêtres de marée de la fiche, chacune avec le statut de sa phase ; [] si aucune n'est documentée. @param {any} fiche */
export function fenetresFiche(fiche) {
  const ta = fiche?.tide_approaches ?? {};
  return PHASES.flatMap(([k]) => (Array.isArray(ta[k]?.valeur) ? ta[k].valeur.map((/** @type {any} */ w) => ({ ...w, phase: k, statut: ta[k].statut, verifie_le: ta[k].verifie_le })) : []));
}

/** Champs lisibles d'une règle : espèce, zone, portée, taille, période, quota, application au poste. @param {any} x @returns {string[]} */
export function champsRegle(x) {
  const v = x?.valeur ?? {}, j = (/** @type {string} */ d) => d.split("-").reverse().join("/");
  return [v.espece && `espèce : ${v.espece}`, v.zone && `zone : ${v.zone}`, v.portee && `portée : ${v.portee}`, typeof v.taille_min_cm === "number" && `taille minimale : ${v.taille_min_cm} cm`,
    v.relacher_seul && `période : relâcher seulement du ${j(v.relacher_seul.du)} au ${j(v.relacher_seul.au)}`, typeof v.limite_jour === "number" && `quota : ${v.limite_jour} par pêcheur et par jour`,
    v.application_au_poste && `application au poste : ${v.application_au_poste}`].filter((/** @type {any} */ y) => typeof y === "string");
}

const JOUR_PARIS = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" });
/** Heure pleine du début du créneau « HH:MM–HH:MM », le jour `jour` (heure de Paris), en millisecondes ; sinon null.
 * @param {string} creneau @param {any} serie @param {string} jour */
export function debutCreneau(creneau, serie, jour) {
  const m = /^(\d{2}):\d{2}/.exec(creneau ?? ""); if (!m || !serie?.t?.length) return null;
  const t = serie.t.find((/** @type {number} */ x) => JOUR_PARIS.format(x * 1000) === jour && A.heure(x * 1000).slice(0, 2) === m[1]);
  return typeof t === "number" ? t * 1000 : null;
}


/**
 * Marée du jour au port du spot (SPOT-09) : courbe, basse et pleine mer avec coefficient, nuit, heures favorables au palier
 * de leur Favorabilité (créneaux SAFE seulement, comme la bande de 24 h). null si le port de marée du spot est inconnu.
 * @param {{ spot: any, registre: any, jour: string, creneaux: { creneau: string, ev: any }[], ajustement?: any }} o
 */
export function mareeDuJour(o) {
  const port = o.registre ? portDe(o.spot, o.registre) : null;
  if (!port) return null;
  const m = tideDay(o.jour, port.cle, undefined, o.registre.ports);
  const sol = heuresSoleil(o.jour, o.spot.lat, o.spot.lon);
  const favorables = [];
  for (const c of o.creneaux) {
    const ev = c.ev, f = favorabiliteAffichee(ev, o.ajustement), x = /^(\d{2}):(\d{2})–(\d{2}):(\d{2})$/.exec(c.creneau);
    const niveau = A.niveauPublication({ affichage: ev.affichage, horsPlage: f.horsPlage, securite: ev.securite.etat });
    if (!x || ev.securite.etat !== "SAFE" || ["non_recommande", "aucune", "hors_plage"].includes(niveau)) continue;
    const r = A.favorabilite({ niveau, valeur: f.valeur, bas: f.bas, haut: f.haut });
    const d = Number(x[1]) + Number(x[2]) / 60; let e = Number(x[3]) + Number(x[4]) / 60; if (e < d) e = 24;
    favorables.push({ debut: d, fin: e, creneau: c.creneau, texte: r.texte, palier: r.palier });
  }
  return { port: m.label, methode: m.method, courbe: m.curve, extremes: m.dayEvents.map((/** @type {any} */ e) => ({ type: e.type, dec: e.dec, h: e.h, coef: e.coef ?? null, heure: A.heure(e.ms) })),
    lever: sol.sunrise, coucher: sol.sunset, favorables };
}

/**
 * Comparaison de deux spots (P6, AC-P6-01 à 03, T-CMP-01, REC-09) : « +X min de route pour +Y points de Favorabilité »
 * seulement avec la même fenêtre, deux notes complètes et des données comparables (sécurité vérifiée des deux côtés, temps
 * de route de même nature) ; sinon « Avantage non établi » et la raison. Aucun verdict, aucun seuil de détour, aucun score
 * composite : la phrase dit l'écart, le pêcheur décide.
 * @param {any} a spot de référence (vue) @param {any} b alternative (vue)
 * @returns {{ etabli: boolean, texte: string, raisons: string[], fenetresDifferentes: boolean }}
 */
export function comparer(a, b) {
  const raisons = [];
  const fenetresDifferentes = a.fenetre !== b.fenetre;
  if (fenetresDifferentes) raisons.push(`fenêtres différentes : ${a.nom} ${a.fenetre}, ${b.nom} ${b.fenetre}`);
  for (const v of [a, b]) {
    if (v.fav.niveau !== "nombre") raisons.push(`${v.nom} : pas de note complète (${v.fav.texte})`);
    if (v.etat !== "SAFE" || v.aVerifier) raisons.push(`${v.nom} : sécurité ${v.securite.libelle.toLowerCase()}`);
    if (typeof v.trajetMin !== "number") raisons.push(`${v.nom} : temps de route inconnu`);
  }
  if (/estimation/.test(a.trajet) !== /estimation/.test(b.trajet)) raisons.push("temps de route de nature différente (un vérifié, un estimé)");
  if (raisons.length) return { etabli: false, texte: "Avantage non établi", raisons, fenetresDifferentes };
  const dm = b.trajetMin - a.trajetMin, dp = b.fav.nombre - a.fav.nombre, sg = (/** @type {number} */ x) => (x >= 0 ? "+" : "−");
  return { etabli: true, texte: `${sg(dm)}${Math.abs(dm)} min de route pour ${sg(dp)}${Math.abs(dp)} points de Favorabilité`, raisons: [], fenetresDifferentes: false };
}
