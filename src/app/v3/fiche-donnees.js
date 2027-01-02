// V3, phase 10 — données de la fiche d'un spot, en fonctions pures (testées par tests/presentation-v3.mjs) : statut d'une
// information en clair (PF-01), fenêtres de marée lues dans tide_approaches.<phase>.valeur[] (06 § 2, T-FIC-02), champs
// d'une règle (T-FIC-03), début du créneau retenu (indicateurs du jour, AC-P3-02). Aucune valeur devinée.
import { formateurDate } from "../../core/formateur.js";
import * as A from "../presentation/index.js";
import { heuresSoleil } from "../../core/soleil.js";
import { favorabiliteAffichee } from "./journee.js";
import { mareeDuPort, portDe } from "../../bord/v3/creneaux.js";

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

/** Réglementation en une ligne, pour la comparaison (01 P6, CT-18) : règles lues, et ce qui reste à vérifier au poste. @param {any} fiche */
export function reglementationCourte(fiche) {
  const r = Array.isArray(fiche?.regulations) ? fiche.regulations : [], n = r.filter((/** @type {any} */ x) => x.statut !== "INCONNU").length;
  if (!n) return "réglementation locale non lue";
  const v = r.map((/** @type {any} */ x) => x.valeur ?? {}), taille = v.find((/** @type {any} */ x) => typeof x.taille_min_cm === "number")?.taille_min_cm, quota = v.find((/** @type {any} */ x) => typeof x.limite_jour === "number")?.limite_jour;
  const locale = fiche?.quality?.criteres?.["QUAL-6"]?.ok === true ? "règle locale lue" : "règle locale à vérifier";
  return [taille && `bar ${taille} cm`, quota && `${quota} par jour au plus`, locale].filter(Boolean).join(" · ");
}
/** Niveaux de lecture de l'approche et de la stratégie (C-43), choix gardé par spot sur l'appareil. */
export const NIVEAUX = /** @type {const} */ ([["rapide", "Vue rapide"], ["details", "Détails"], ["expert", "Expert"]]);
const CLE_NIVEAUX = "spumy:v3:niveaux";
/** @returns {Record<string, string>} */
const lireNiveaux = () => { try { const x = JSON.parse(localStorage.getItem(CLE_NIVEAUX) ?? "{}"); return x && typeof x === "object" && !Array.isArray(x) ? x : {}; } catch { return {}; } };
/** @param {string} id @returns {"rapide" | "details" | "expert"} */
export const niveauDe = (id) => { const n = lireNiveaux()[id]; return n === "details" || n === "expert" ? n : "rapide"; };
/** @param {string} id @param {string} n */
export const garderNiveau = (id, n) => { const { [id]: _, ...x } = lireNiveaux(); try { localStorage.setItem(CLE_NIVEAUX, JSON.stringify(Object.fromEntries([[id, n], ...Object.entries(x)].slice(0, 60)))); } catch { /* choix de la visite */ } };

const JOUR_PARIS = formateurDate("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" });
/** Heure pleine du début du créneau « HH:MM–HH:MM », le jour `jour` (heure de Paris), en millisecondes ; sinon null.
 * Avec `debutMs` (créneau du moteur), c'est cet instant qui compte : un créneau commencé la veille au soir garde sa vraie soirée (CT-25).
 * @param {string} creneau @param {any} serie @param {string} jour @param {number} [debutMs] */
export function debutCreneau(creneau, serie, jour, debutMs) {
  if (typeof debutMs === "number") { const s = Math.floor(debutMs / 36e5) * 3600; return serie?.t?.includes(s) ? s * 1000 : null; }
  const m = /^(\d{2}):\d{2}/.exec(creneau ?? ""); if (!m || !serie?.t?.length) return null;
  const t = serie.t.find((/** @type {number} */ x) => JOUR_PARIS.format(x * 1000) === jour && A.heure(x * 1000).slice(0, 2) === m[1]);
  return typeof t === "number" ? t * 1000 : null;
}


/**
 * Marée du jour au port du spot (SPOT-09) : courbe, basse et pleine mer avec coefficient, nuit, heures favorables au palier
 * de leur Favorabilité (créneaux SAFE seulement, comme la bande de 24 h). null si le port de marée du spot est inconnu.
 * @param {{ spot: any, registre: any, jour: string, creneaux: { creneau: string, ev: any, debutDec?: number, finDec?: number }[], ajustement?: any }} o
 */
export function mareeDuJour(o) {
  const port = o.registre ? portDe(o.spot, o.registre) : null;
  if (!port) return null;
  const m = mareeDuPort(o.jour, port.cle, o.registre);
  const sol = heuresSoleil(o.jour, o.spot.lat, o.spot.lon);
  const favorables = [];
  for (const c of o.creneaux) {
    const ev = c.ev, f = favorabiliteAffichee(ev, o.ajustement), x = /^(\d{2}):(\d{2})–(\d{2}):(\d{2})$/.exec(c.creneau);
    const niveau = A.niveauPublication({ affichage: ev.affichage, horsPlage: f.horsPlage, securite: ev.securite.etat });
    if (!x || ev.securite.etat !== "SAFE" || ["non_recommande", "aucune", "hors_plage"].includes(niveau)) continue;
    const r = A.favorabilite({ niveau, valeur: f.valeur, bas: f.bas, haut: f.haut });
    let d = Number(x[1]) + Number(x[2]) / 60, e = Number(x[3]) + Number(x[4]) / 60; if (e < d) e = 24;
    if (typeof c.debutDec === "number" && typeof c.finDec === "number") { d = Math.max(0, c.debutDec); e = Math.min(24, c.finDec); }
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
 * Supplément en kilomètres (§ 6.7.5.3 : « supplément en kilomètres/minutes ») : écrit à part quand les deux itinéraires sont connus, jamais
 * inventé ; la phrase validée reste « +X min de route pour +Y points ». Fraîcheur : une prévision de plus de 12 h rend la sécurité « à
 * vérifier » (PT9-01), donc « Avantage non établi ».
 * @returns {{ etabli: boolean, texte: string, raisons: string[], fenetresDifferentes: boolean, km?: string | null }}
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
  const dk = typeof a.km === "number" && typeof b.km === "number" ? b.km - a.km : null;
  return { etabli: true, texte: `${sg(dm)}${Math.abs(dm)} min de route pour ${sg(dp)}${Math.abs(dp)} points de Favorabilité`, raisons: [], fenetresDifferentes: false,
    km: dk == null ? null : `${sg(dk)}${A.nombre(Math.abs(dk), 1)} km de route` };
}
