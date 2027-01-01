// V3, phase 11 — aides d'affichage d'une journée BORD déjà calculée (journee.js), sans le moteur : l'accueil les lit au premier écran sans
// charger le calcul des notes, demandé après la photo d'en-tête (T-PERF-01). journee.js les reprend telles quelles.
import * as A from "../presentation/index.js";

/** @typedef {import("./journee.js").VueSpot} VueSpot */
/** @typedef {import("../../bord/v3/types.js").CreneauEvalue} CreneauEvalue */

/**
 * Source et heure des temps de route affichés (PF-02, P12-B04) : itinéraires de la Géoplateforme IGN et heure du plus récent ; « estimation » :
 * calculée sur l'appareil depuis la distance à vol d'oiseau (RTE-02). Rien quand aucun temps n'est affiché.
 * @param {any} vues vues de spots (ou objets qui en contiennent, comme une journée) @returns {string | null}
 */
export function sourceTrajets(vues) {
  const l = (Array.isArray(vues) ? vues : Object.values(vues ?? {}).filter(Array.isArray).flat()).map((v) => v?.trajetInfo).filter(Boolean);
  const ign = l.filter((t) => t.statut === "verifie" && t.at).map((t) => t.at).sort().at(-1), est = l.some((t) => t.statut === "estimation"), p = [];
  if (ign) p.push(`itinéraires de la Géoplateforme IGN, reçus à ${A.heure(ign)}`);
  if (l.some((t) => t.statut === "verifie" && t.approximatif)) p.push("« approximatif » : itinéraire depuis une position connue à plus de 1 km près");
  if (est) p.push("« estimation » : calculée sur l'appareil, vol d'oiseau majoré d'un détour, à vitesse prudente");
  return p.length ? `Temps de route : ${p.join(" ; ")}.` : null;
}

/** Danger avéré (« ! ») : non recommandé, ou alerte due à une condition dangereuse (AP-09) ; jamais pour une donnée inconnue seule. @param {VueSpot} v */
export const dangerAvere = (v) => v.fav.pastille.barre === true || v.securite.alerte === true;
/**
 * Ligne de danger d'un spot dans la liste d'un groupe (CT-71) : sur la Météo, l'état de l'heure affichée d'abord (un spot « À vérifier » sur la
 * journée peut être « Non recommandé » à cette heure) ; sinon l'état du spot, comme dans sa bulle ; null sans danger avéré.
 * @param {VueSpot} v @param {{ ids: Set<string>, raisons?: Map<string, string>, heure: string } | null | undefined} heure
 */
export const ligneDangerGroupe = (v, heure) => (heure?.ids.has(v.id) ? `! Non recommandé à ${heure.heure}${heure.raisons?.get(v.id) ? ` · ${heure.raisons.get(v.id)}` : ""}`
  : dangerAvere(v) ? `! ${v.securite.libelle}${v.raisons[0] ? ` · ${v.raisons[0]}` : ""}` : null);
/** Un créneau « Non recommandé » ? @param {CreneauEvalue | null | undefined} c */
export const enDanger = (c) => c?.ev.securite.etat === "DANGER" || c?.ev.securite.etat === "BLOCKED";
/** Raisons d'un créneau « Non recommandé », au mot de l'écran ; [] sinon. @param {CreneauEvalue | null | undefined} c */
export const raisonsDanger = (c) => (c && enDanger(c) ? [...new Set(c.ev.securite.raisons.filter((x) => x.etat === c.ev.securite.etat).map((x) => A.raisonAVerifier(x.texte)))] : []);
/** Créneaux « Non recommandé » en cours ou à venir d'un spot qui ne l'est pas tout entier : jamais tus (SEC-04, CT-35). @param {VueSpot} v @param {number} ms */
export const dangersAVenir = (v, ms) => (v.etat === "DANGER" || v.etat === "BLOCKED" ? [] : v.creneaux.filter((c) => enDanger(c) && (c.finMs ?? Infinity) > ms));

/**
 * Prochain créneau d'une journée à venir, à 1 h de route ou moins : le premier à commencer. « Vérifié » se juge sur ce créneau, jamais sur le spot : un
 * spot vérifié le soir peut être « à vérifier » le matin. Un créneau vérifié passe d'abord ; un créneau non recommandé n'est jamais donné.
 * @param {{ top: VueSpot[], documentes: VueSpot[], aVerifier: VueSpot[] }} j @returns {{ v: VueSpot, creneau: string, debutMs: number, verifie: boolean } | null}
 */
export function prochainCreneau(j) {
  const l = [.../** @type {[VueSpot[], boolean][]} */ ([[j.top, true], [j.documentes, true], [j.aVerifier, false]])].flatMap(([vs, sur]) => vs.flatMap((v) => v.creneaux.map((c) => ({ v, creneau: c.creneau, debutMs: c.debutMs ?? Infinity, etat: c.ev.securite.etat, verifie: sur && c.ev.securite.etat === "SAFE" && c.ev.favorabilite.publication === "nombre" }))))
    .filter((x) => x.etat !== "DANGER" && x.etat !== "BLOCKED").sort((a, b) => Number(b.verifie) - Number(a.verifie) || a.debutMs - b.debutMs)[0];
  return l ? { v: l.v, creneau: l.creneau, debutMs: l.debutMs, verifie: l.verifie } : null;
}

/**
 * Raison du rang (04 § 6, une ligne par carte) : le critère qui distingue le plus ce spot des autres cartes, au mot du moteur ; la place
 * réservée est écrite. null sans créneau noté. @param {any} v @param {any[]} autres
 */
export function raisonRang(v, autres) {
  if (v.placeReservee) return `Le plus proche : ${v.trajet}`;
  const part = (/** @type {any} */ x, /** @type {string} */ k) => { const c = x.retenu?.ev.favorabilite.criteres.find((/** @type {any} */ q) => q.cle === k); return typeof c?.pts === "number" ? c.pts / c.max : null; };
  const l = (v.retenu?.ev.favorabilite.criteres ?? []).filter((/** @type {any} */ c) => typeof c.pts === "number" && c.pts > 0).map((/** @type {any} */ c) => {
    const a = autres.filter((x) => x.id !== v.id).map((x) => part(x, c.cle)).filter((x) => x != null), moy = a.length ? a.reduce((s, x) => s + /** @type {number} */ (x), 0) / a.length : 0, p = c.pts / c.max;
    return { texte: A.texteSource(c.raison), ecart: p - moy, p };
  }).sort((/** @type {any} */ a, /** @type {any} */ b) => b.ecart - a.ecart || b.p - a.p);
  // Rien ne le distingue si aucun critère ne dépasse la moyenne des autres : son critère le mieux rempli est alors dit tel quel.
  if (!l.length) return null;
  if (autres.some((x) => x.id !== v.id) && l[0].ecart > 1e-9) return `Ce qui le distingue : ${l[0].texte}`;
  return `Son point fort : ${[...l].sort((/** @type {any} */ a, /** @type {any} */ b) => b.p - a.p)[0].texte}`;
}
