// V3, phase 10 — journée BORD prête pour les écrans (Home, Carte, fiche) : moteur (src/bord/v3) → classement → vues.
// Pur : les séries météo, les trajets et la vigilance arrivent des adaptateurs (contrat 06 § 1) ; rien n'est lu ici du réseau
// ni du stockage. Chaque texte passe par la présentation unique (src/app/presentation, 04 § 1) : la carte de Home, la
// pastille de la Carte, la liste « à vérifier » et la fiche lisent la même vue, donc le même texte et la même couleur.
import { classer, evaluerJournee } from "../../bord/v3/index.js";
import { noteAjustee } from "../../bord/v3/ajustement.js";
import { PROCHE_MIN, TRAJET_MAX_MIN } from "../../bord/v3/parametres.js";
import * as A from "../presentation/index.js";
import { vigilanceCreneau, vigilanceDe } from "../../core/meteo/vigilance.js";

/** @typedef {import("../../bord/v3/fiche.js").SpotV3} SpotV3 */
/** @typedef {import("../../bord/v3/meteo.js").Serie} Serie */
/** @typedef {import("../../bord/v3/types.js").CreneauEvalue} CreneauEvalue */
/** @typedef {import("../../bord/v3/types.js").Etat} Etat */
/** @typedef {import("../../core/routage/routage.js").Trajet} Trajet */

/**
 * Vue d'un spot, la même pour toutes les surfaces.
 * @typedef {object} VueSpot
 * @property {string} id
 * @property {string} nom
 * @property {number} lat
 * @property {number} lon
 * @property {Etat} etat
 * @property {A.RenduFavorabilite} fav
 * @property {ReturnType<typeof A.securite>} securite
 * @property {ReturnType<typeof A.confiance>} confiance
 * @property {string} fenetre « HH:MM–HH:MM » ou « Fenêtre non déterminable : … »
 * @property {string[]} raisons raisons « à vérifier » ou de non-recommandation, libellés uniques (04 § 5)
 * @property {string} trajet texte du temps de route (04 § 7)
 * @property {number | null} trajetMin
 * @property {number | null} km kilomètres de route donnés par l'IGN ; null : inconnus
 * @property {boolean} aVerifier
 * @property {boolean} favorable filtre « Favorables » (V3-021)
 * @property {"top" | "aVerifier" | "nonRecommande" | "exclu"} groupe
 * @property {any} ajustement part de tes sorties dans la note (03 § 4) ; null sans sortie
 * @property {CreneauEvalue[]} creneaux
 * @property {CreneauEvalue | null} retenu créneau qui sert au rang (AP-11)
 * @property {boolean} [sansMeteo] météo du spot pas encore arrivée (CT-99)
 */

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
/**
 * Raisons d'un spot « Non recommandé » : celles de ses créneaux à venir d'abord (celles des créneaux passés s'il n'en reste pas), une par règle,
 * la plus forte pour le vent : un coup de vent annoncé n'est pas caché par la raison d'un créneau déjà passé (CT-35).
 * @param {CreneauEvalue[]} creneaux @param {Etat} etat @param {number} ms @returns {string[]}
 */
function raisonsDuSpot(creneaux, etat, ms) {
  const tous = creneaux.filter((c) => c.ev.securite.etat === etat), venir = tous.filter((c) => (c.finMs ?? Infinity) > ms), par = /** @type {Map<string, string>} */ (new Map()), force = (/** @type {string} */ t) => Number(/^force (\d+)/.exec(t)?.[1] ?? 0);
  for (const c of venir.length ? venir : tous) for (const r of c.ev.securite.raisons) if (r.etat === etat && (!par.has(r.regle) || force(r.texte) > force(par.get(r.regle) ?? ""))) par.set(r.regle, r.texte);
  return [...par].sort(([a], [b]) => ORDRE_RAISONS.indexOf(a) - ORDRE_RAISONS.indexOf(b)).map(([, t]) => A.raisonAVerifier(t));
}
const ORDRE_RAISONS = ["fermeture", "vigilance", "vent", "houle", "courant", "isolement", "nuit"]; // les conditions du jour avant la nuit
/** Raisons d'un créneau « Non recommandé », au mot de l'écran ; [] sinon. @param {CreneauEvalue | null | undefined} c */
export const raisonsDanger = (c) => (c && enDanger(c) ? [...new Set(c.ev.securite.raisons.filter((x) => x.etat === c.ev.securite.etat).map((x) => A.raisonAVerifier(x.texte)))] : []);
/** Créneaux « Non recommandé » en cours ou à venir d'un spot qui ne l'est pas tout entier : jamais tus (SEC-04, CT-35). @param {VueSpot} v @param {number} ms */
export const dangersAVenir = (v, ms) => (v.etat === "DANGER" || v.etat === "BLOCKED" ? [] : v.creneaux.filter((c) => enDanger(c) && (c.finMs ?? Infinity) > ms));

/**
 * Vigilance de la note figée au départ d'une sortie (JRN-06) : celle de chaque créneau, sur ses deux jours quand il passe minuit, comme à l'écran ;
 * pour une sortie notée après coup, jamais celle d'aujourd'hui (CT-63). @param {any} carte @param {"depart" | "archive"} origine @param {number} ms
 */
export const vigilanceFigee = (carte, origine, ms) => (/** @type {any} */ spot, /** @type {any} */ c) => (origine === "depart" && c ? vigilanceCreneau(carte, spot, ms, c) : vigilanceDe(origine === "depart" ? carte : null, spot, ms));

/** Créneau retenu par le moteur (celui du résumé), sinon le premier. @param {{ creneaux: CreneauEvalue[], resume: { fenetre: string | null } }} j */
const retenuDe = (j) => j.creneaux.find((c) => c.creneau === j.resume.fenetre) ?? null;

/**
 * Vue d'un spot depuis sa journée et son trajet.
 * @param {SpotV3} spot @param {ReturnType<typeof evaluerJournee>} j @param {Trajet | null} trajet
 * @param {"top" | "aVerifier" | "nonRecommande" | "exclu"} groupe @param {any} [ajustement] ajustement du spot par les sorties (bord/v3/ajustement.js) @param {number} [maintenantMs] @returns {VueSpot}
 */
export function vueSpot(spot, j, trajet, groupe, ajustement = null, maintenantMs = 0) {
  const r = retenuDe(j), ev = r?.ev ?? j.creneaux[0]?.ev ?? null;
  const etat = /** @type {Etat} */ (j.resume.securite);
  const criteres = ev ? A.criteresInconnus(ev.favorabilite.criteres) : [];
  const nonRec = etat === "DANGER" || etat === "BLOCKED" || groupe === "nonRecommande";
  // Spot sans créneau : ses raisons viennent de la journée entière (Félix, 24 déc. 2026), jamais d'un créneau inventé.
  const raisonsNR = nonRec ? raisonsDuSpot(j.creneaux.length || !j.journee ? j.creneaux : [j.journee], etat, maintenantMs) : [];
  const raisons = nonRec ? raisonsNR : j.resume.lacunes.map((l) => A.raisonAVerifier(l, { criteresInconnus: criteres }));
  const niveau = A.niveauPublication({ affichage: nonRec ? "non recommandé" : ev?.affichage ?? "aucune", horsPlage: j.resume.horsPlage, securite: etat });
  // Note ajustée par tes sorties (AE-04 : un seul chiffre, sans libellé) : seulement pour une note publiée en nombre ; la
  // sécurité, « à vérifier », la Confiance et la publication ne la voient jamais (03 § 4.5).
  const f0 = ev?.favorabilite, actif = niveau === "nombre" && ajustement && ajustement.etat !== "theorique" && typeof f0?.valeur === "number" ? ajustement : null;
  const f = actif && f0 ? { ...f0, valeur: noteAjustee(/** @type {number} */ (f0.valeur), actif.multiplicateur) } : f0;
  const fav = A.favorabilite({ niveau, valeur: f?.valeur ?? f?.bas ?? null, bas: f?.bas ?? null, haut: f?.haut ?? null, raison: raisons[0] ?? (j.creneaux.length ? null : j.raison) });
  const aVerifier = j.resume.aVerifier === true && !nonRec;
  // REC-07 : « à vérifier » visible partout, même quand une note est publiée (pastille ⚠, C-20).
  if (aVerifier) fav.pastille = { ...fav.pastille, alerte: true };
  return {
    id: spot.id, nom: spot.nom, lat: spot.lat, lon: spot.lon, etat, fav,
    securite: A.securite(etat, { prudences: ev?.securite.prudences.length ?? 0, alerte: (ev ?? j.journee?.ev)?.securite.signe === true }), // sans créneau : la journée entière (Félix, 24 déc. 2026)
    confiance: A.confiance({ score: ev?.confiance.score ?? null, niveau: ev?.confiance.niveau ?? null }),
    fenetre: A.fenetre(j.resume.fenetre, j.creneaux.length ? (nonRec ? "aucun créneau recommandé ce jour-là" : null) : j.raison), raisons, trajet: A.trajet(trajet), trajetMin: trajet?.minutes ?? null, km: trajet?.km ?? null,
    aVerifier, favorable: A.estFavorable({ niveau, valeur: fav.nombre ?? f?.valeur ?? null, securite: etat, aVerifier }), groupe,
    creneaux: j.creneaux, retenu: r, ajustement: ajustement ? { ...ajustement, noteModele: niveau === "nombre" ? f0?.valeur ?? null : null, applique: !!actif } : null,
  };
}

/** @type {WeakMap<SpotV3, Map<string, { serie: Serie | null, registre: any, vigilance: any, j: ReturnType<typeof evaluerJournee> }>>} */
const EVALUES = new WeakMap();
/**
 * Évaluation d'un spot pour la journée : le moteur, tel quel. Avec `o.garde` (l'objet de vigilance reçu, même s'il est nul), le résultat est gardé
 * pour les mêmes entrées exactes (même spot, même série, même registre, même vigilance, mêmes jour, heure, temps de route) : un temps de route reçu
 * pour un spot ne fait pas recalculer les autres, et les écrans peuvent préparer la journée par tranches (T-PERF-04). Aucune règle n'est changée.
 * @param {SpotV3} spot @param {Parameters<typeof journeeBord>[0]} o
 */
export function evaluerSpot(spot, o) {
  const t = o.trajets[spot.id] ?? null, serie = o.series[spot.id] ?? null, trajetMin = t?.minutes ?? null, trajetVerifie = t?.statut === "verifie" && !t.approximatif;
  const calculer = () => evaluerJournee(spot, o.dateISO, { registre: o.registre, serie, maintenantMs: o.maintenantMs, depuisMs: o.depuisMs ?? null,
    joursAvant: o.joursAvant ?? 0, vigilance: o.vigilance, ...(o.vigilanceDe ? { vigilanceDe: (/** @type {{ debutMs: number, finMs: number }} */ c) => o.vigilanceDe?.(spot, c) } : {}), trajetMin, trajetVerifie });
  if (!o.garde) return calculer();
  const cle = `${o.dateISO}|${o.maintenantMs}|${o.depuisMs ?? ""}|${o.joursAvant ?? 0}|${trajetMin}|${trajetVerifie}|${o.vigilance ? JSON.stringify(o.vigilance) : ""}`;
  let m = EVALUES.get(spot); if (!m) { m = new Map(); EVALUES.set(spot, m); }
  const g = m.get(cle);
  if (g && g.serie === serie && g.registre === o.registre && g.vigilance === o.garde.vigilance) return g.j;
  const j = calculer(); if (m.size >= 24) m.delete(/** @type {string} */ (m.keys().next().value)); m.set(cle, { serie, registre: o.registre, vigilance: o.garde.vigilance, j });
  return j;
}

/**
 * Journée BORD complète depuis une position : un résumé par spot, le classement (REC-04, REC-05, V3-016), les vues.
 * `series` et `trajets` sont indexés par identifiant de spot ; un spot sans trajet a un temps inconnu (exclu, jamais deviné).
 * @param {{ spots: SpotV3[], dateISO: string, registre: import("../../bord/v3/creneaux.js").RegistrePorts,
 *   series: Record<string, Serie | null>, trajets: Record<string, Trajet | null>, maintenantMs: number, joursAvant?: number,
 *   vigilance?: { lue?: boolean, couleur?: "verte" | "jaune" | "orange" | "rouge" | null },
 *   vigilanceDe?: (spot: SpotV3, c: { debutMs: number, finMs: number }) => { lue?: boolean, couleur?: "verte" | "jaune" | "orange" | "rouge" | null }, quand?: string,
 *   ajustements?: Record<string, any>, depuisMs?: number | null, garde?: { vigilance: any } }} o
 * `depuisMs` (Home, aujourd'hui) : seulement les créneaux en cours ou à venir (Félix, 17 déc. 2026, 13 h 47) ; un spot dont tout est passé va dans `termines`.
 * `vigilanceDe` (relais Météo-France, PF-23) donne la vigilance du département de chaque spot, pour les jours que touche le créneau ; sinon `vigilance` vaut pour tous.
 */
export function journeeBord(o) {
  /** @type {Record<string, { spot: SpotV3, j: ReturnType<typeof evaluerJournee>, trajet: Trajet | null }>} */
  const parId = {};
  /** @type {string[]} */
  const termines = [];
  const resumes = o.spots.flatMap((spot) => {
    const t = o.trajets[spot.id] ?? null;
    let j = evaluerSpot(spot, o);
    if (j.termine) { if (typeof t?.minutes === "number" && t.minutes <= TRAJET_MAX_MIN) termines.push(spot.id); return []; }
    // Rang par le chiffre affiché (03 § 4.4) : la note ajustée remplace la note du modèle, seulement si elle est complète. Copie : le
    // résultat du moteur, gardé en mémoire, n'est jamais modifié.
    const aj = o.ajustements?.[spot.id];
    if (aj && aj.etat !== "theorique" && j.resume.favLargeur === 0 && j.resume.fav != null) j = { ...j, resume: { ...j.resume, fav: noteAjustee(j.resume.fav, aj.multiplicateur) } };
    parId[spot.id] = { spot, j, trajet: t };
    return [j.resume];
  });
  const c = classer(resumes);
  // `sansMeteo` : la météo du spot n'est pas arrivée ; la bulle le dit, comme la fiche (CT-99).
  const vue = (/** @type {string} */ id, /** @type {VueSpot["groupe"]} */ g) => ({ ...vueSpot(parId[id].spot, parId[id].j, parId[id].trajet, g, o.ajustements?.[id] ?? null, o.maintenantMs), sansMeteo: !o.series[id] });
  const top = c.top.map((s, i, tous) => {
    const v = vue(s.id, "top");
    const exAequo = tous.some((x, k) => k !== i && x.fav === s.fav);
    return { ...v, rang: i + 1, exAequo, placeReservee: s.placeReservee === true };
  });
  const enTop = new Set(top.map((s) => s.id));
  const documentes = c.documentes.filter((s) => !enTop.has(s.id)).map((s) => vue(s.id, "top"));
  const aVerifier = c.aVerifier.map((s) => vue(s.id, "aVerifier"));
  // Le classement met la sécurité avant la distance (§ 9.1.6) ; les écrans ne montrent que les non-recommandés à 1 h de
  // route ou moins (RTE-01) : les autres rejoignent les spots non proposés, avec leur raison.
  const proche = (/** @type {string} */ id) => { const m = parId[id].trajet?.minutes; return typeof m === "number" && m <= TRAJET_MAX_MIN; };
  const nonRecommandes = c.nonRecommandes.filter((s) => proche(s.id)).map((s) => vue(s.id, "nonRecommande"));
  const exclus = [...c.exclus.map((s) => ({ ...vue(s.id, "exclu"), raisonExclusion: s.raison })),
    ...c.nonRecommandes.filter((s) => !proche(s.id)).map((s) => ({ ...vue(s.id, "exclu"), raisonExclusion: `${s.raison}, au-delà d'1 h de route ou temps inconnu` }))];
  // Home (Félix, 11 déc. 2026) : 5 cartes, dont une obligatoirement très proche (15 min ou moins, V3-016 étendue). Les
  // spots vérifiés d'abord ; s'il en manque, les mieux notés non vérifiés complètent, à part et nommés comme tels (jamais un
  // non recommandé). Si aucune carte n'est très proche, la dernière va au mieux noté des spots très proches (vérifié
  // d'abord). Le Top du moteur n'est pas changé (PF-27, REC-05) : un non vérifié n'y entre jamais.
  const { verifies, candidats } = cartesHome([...top, ...documentes], aVerifier);
  // Journée finie : des spots proches avaient des créneaux, il n'en reste aucun (les postes sans fenêtre documentée n'en ont jamais).
  // S'il ne reste que des créneaux non recommandés, Home donne aussi le prochain : ils restent listés, avec leur raison.
  const finie = termines.length > 0 && ![...top, ...documentes, ...aVerifier].some((v) => v.creneaux.length > 0), reste = nonRecommandes.some((v) => v.creneaux.length > 0);
  return { top, documentes, aVerifier, nonRecommandes, exclus, verifies, candidats, autresAEgalite: c.autresAEgalite, topVide: top.length === 0, termines, finie, finSuivanteMs: o.depuisMs == null ? null : Object.values(parId).filter((x) => proche(x.spot.id)).flatMap((x) => x.j.creneaux.map((k) => k.finMs ?? Infinity)).reduce((a, b) => Math.min(a, b), Infinity),
    phrase: finie ? `Plus aucun créneau ${reste ? "recommandé " : ""}aujourd'hui` : phrase(top, aVerifier.length, o.quand), bande: bande24h(top) };
}

/** Avance de l'heure au plus, pendant laquelle une journée reste montrée « en mise à jour » (décision de Félix du 29 déc. 2026). */
export const MISE_A_JOUR_MAX_MS = 5 * 6e4;
const marquees = /** @type {WeakMap<object, any>} */ (new WeakMap());
/** Même journée, marquée `miseAJour` (une seule copie par journée : les écrans ne se refont pas pour rien). @template {object} T @param {T} j @returns {T & { miseAJour: true }} */
const marquee = (j) => { let m = marquees.get(j); if (!m) { m = { ...j, miseAJour: true }; marquees.set(j, m); } return m; };
/**
 * Journée que les écrans peuvent montrer pendant qu'une autre se prépare (CT-111, PF-07, PF-02). La journée préparée avec des entrées plus
 * anciennes ne reste à l'écran que si rien de ce qui touche la sécurité ou l'âge des chiffres n'a changé : même jour, même heure de calcul (l'âge
 * de la prévision, de la mer et de la vigilance en dépend : relecture de CT-111), même registre, même position, même vigilance reçue, et aucune
 * série météo remplacée (une série nouvelle, pour un spot qui n'en avait pas, est permise : ce spot était « météo non arrivée », jamais au vert).
 * Le temps de route et les ajustements peuvent changer : seul le rang en dépend, et la préparation le remet à jour. Sinon : `null`, l'écran dit
 * « calcul en cours ».
 * @param {{ e: Parameters<typeof journeeBord>[0], pos: any, j: ReturnType<typeof journeeBord> } | null} preparee
 * @param {Parameters<typeof journeeBord>[0] | null} entrees @param {any} pos
 */
export function journeeAffichable(preparee, entrees, pos) {
  if (!entrees || !preparee) return null;
  const a = preparee.e;
  if (a === entrees) return preparee.j;
  // Seule l'heure a avancé, de 5 min au plus (rafraîchissement, retour dans l'application), même prévision et même vigilance : la journée reste, marquée
  // « mise à jour » (Félix, 29 déc. 2026, vers 15 h 10 : « Ce que tu recommandes »). Une prévision ou une vigilance nouvelle la retire toujours.
  const avance = entrees.maintenantMs - a.maintenantMs;
  if (avance > 0 && avance <= MISE_A_JOUR_MAX_MS && a.series === entrees.series && preparee.pos === pos && a.dateISO === entrees.dateISO && a.joursAvant === entrees.joursAvant
    && (a.depuisMs == null) === (entrees.depuisMs == null) && a.registre === entrees.registre && a.garde && entrees.garde && a.garde.vigilance === entrees.garde.vigilance) return marquee(preparee.j);
  if (preparee.pos !== pos || a.maintenantMs !== entrees.maintenantMs || a.dateISO !== entrees.dateISO || a.joursAvant !== entrees.joursAvant || (a.depuisMs == null) !== (entrees.depuisMs == null) || a.registre !== entrees.registre) return null;
  if (!a.garde || !entrees.garde || a.garde.vigilance !== entrees.garde.vigilance) return null;
  if (a.series !== entrees.series) for (const id of Object.keys(a.series ?? {})) if ((a.series[id] ?? null) !== (entrees.series?.[id] ?? null)) return null;
  return preparee.j;
}

/**
 * Préparation de la journée par tranches (T-PERF-04), une seule à la fois. `cible()` donne les entrées voulues à l'instant ; si elles changent,
 * la préparation reprend au début (les spots déjà évalués avec les mêmes entrées viennent de la mémoire d'`evaluerSpot`). Une erreur du moteur
 * n'est jamais perdue dans un minuteur (CT-112) : `echouer` la reçoit, `publier` n'est plus appelé, et l'écran la rend à sa barrière d'erreur.
 * @template C @param {{ cible: () => (C & { e: Parameters<typeof journeeBord>[0] }) | null, evaluer?: typeof evaluerSpot, faire?: typeof journeeBord,
 *   planifier?: (f: () => void) => void, horloge?: () => number, publier: (c: C, j: ReturnType<typeof journeeBord>) => void, finir: () => void, echouer: (e: unknown) => void }} o
 */
export function preparerParTranches(o) {
  const evaluer = o.evaluer ?? evaluerSpot, faire = o.faire ?? journeeBord, planifier = o.planifier ?? ((f) => { setTimeout(f, 0); }), horloge = o.horloge ?? (() => performance.now());
  let c = o.cible(), i = 0;
  if (!c) { o.finir(); return; }
  const garde = (/** @type {() => void} */ f) => () => { try { f(); } catch (e) { o.finir(); o.echouer(e); } };
  const tranche = garde(() => {
    const n = o.cible();
    if (n !== c) { if (!n) { o.finir(); return; } c = n; i = 0; }
    const cc = /** @type {NonNullable<typeof c>} */ (c), fin = horloge() + 12;
    while (i < cc.e.spots.length && horloge() < fin) { evaluer(cc.e.spots[i], cc.e); i++; }
    if (i < cc.e.spots.length) { planifier(tranche); return; }
    planifier(garde(() => { // la journée, puis son affichage, chacun dans sa tâche
      if (o.cible() !== cc) { tranche(); return; }
      const j = faire(cc.e);
      planifier(garde(() => { o.publier(cc, j); if (o.cible() === cc) o.finir(); else tranche(); }));
    }));
  });
  planifier(tranche);
}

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

/** Cartes de Home (Félix, 11 déc. 2026 : 5, dont une très proche). */
export const CARTES_HOME = 5;
/** Très proche : temps de route connu de 15 min ou moins (V3-016). @param {{ trajetMin: number | null }} v */
export const tresProche = (v) => typeof v.trajetMin === "number" && v.trajetMin <= PROCHE_MIN;

/**
 * Cartes de Home : vérifiés (dans l'ordre du classement) puis non vérifiés ; une place très proche garantie s'il en existe.
 * @template {{ id: string, trajetMin: number | null }} V
 * @param {V[]} verifiesOrdonnes @param {V[]} nonVerifies
 * @returns {{ verifies: (V & { rang: number, placeReservee?: boolean })[], candidats: (V & { placeReservee?: boolean })[] }}
 */
export function cartesHome(verifiesOrdonnes, nonVerifies) {
  /** @type {(V & { placeReservee?: boolean, nv: boolean })[]} */
  const l = [...verifiesOrdonnes.slice(0, CARTES_HOME).map((v) => ({ ...v, nv: false })),
    ...nonVerifies.slice(0, Math.max(0, CARTES_HOME - verifiesOrdonnes.length)).map((v) => ({ ...v, nv: true }))];
  if (!l.some(tresProche)) {
    const pris = new Set(l.map((v) => v.id));
    const pv = verifiesOrdonnes.find((v) => tresProche(v) && !pris.has(v.id)), pn = nonVerifies.find((v) => tresProche(v) && !pris.has(v.id));
    const p = pv ? { ...pv, nv: false, placeReservee: true } : pn ? { ...pn, nv: true, placeReservee: true } : null;
    if (p) { if (l.length >= CARTES_HOME) l.pop(); l.push(p); }
  }
  const sans = (/** @type {any} */ { nv, ...v }) => v;
  return { verifies: l.filter((v) => !v.nv).map((v, i) => ({ ...sans(v), rang: i + 1 })), candidats: l.filter((v) => v.nv).map(sans) };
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

/** Phrase de synthèse (C-16, 04 § 6) : ne promet rien ; Top vide : aucune heure d'un spot non vérifié. @param {{ nom: string, fenetre: string, fav: A.RenduFavorabilite }[]} top @param {number} nAVerifier */
export function phrase(top, nAVerifier, quand = "aujourd'hui") {
  // Phrase courte : elle doit tenir sans défiler à 320 px (T-AFF-11) ; les cartes « Sécurité à vérifier » disent la suite.
  if (!top.length) return `Aucun spot vérifié ${quand}`;
  const s = top[0];
  return `Meilleur créneau vérifié : ${s.nom}, ${s.fenetre} (${s.fav.texte})`;
}

/** Heures « HH:MM–HH:MM » couvertes (heures pleines de Paris). @param {string} f @returns {number[]} */
export function heuresCouvertes(f) {
  const m = /^(\d{2}):(\d{2})–(\d{2}):(\d{2})$/.exec(f);
  if (!m) return [];
  const d = Number(m[1]) + Number(m[2]) / 60, fin = Number(m[3]) + Number(m[4]) / 60;
  const f2 = fin <= d ? fin + 24 : fin, h = [];
  for (let x = Math.floor(d); x < f2; x++) h.push(x % 24);
  return h;
}

/** Heures pleines d'un créneau dans le jour noté : ce qui déborde sur la veille ou le lendemain n'est pas dessiné (CT-25). @param {CreneauEvalue} c @returns {number[]} */
export function heuresDuCreneau(c) {
  if (typeof c.debutDec !== "number" || typeof c.finDec !== "number") return heuresCouvertes(c.creneau);
  const h = []; for (let x = Math.floor(Math.max(0, c.debutDec)); x < Math.min(24, c.finDec); x++) h.push(x);
  return h;
}

/**
 * Bande de 24 h (C-17) : chaque heure prend le rendu le plus haut des spots du Top dont un créneau notable la couvre ;
 * Top vide : neutre partout (04 § 6). Une heure en fourchette est hachurée, jamais coloriée.
 * @param {{ ajustement?: any, creneaux: CreneauEvalue[] }[]} top
 * @returns {{ h: number, bande: A.RenduFavorabilite["bande"], palier: A.RenduFavorabilite["palier"], texte: string }[]}
 */
export function bande24h(top) {
  /** @type {{ h: number, bande: A.RenduFavorabilite["bande"], palier: A.RenduFavorabilite["palier"], texte: string, v: number }[]} */
  const b = Array.from({ length: 24 }, (_, h) => ({ h, bande: "neutre", palier: null, texte: "", v: -1 }));
  for (const s of top) for (const c of s.creneaux) {
    const ev = c.ev, f = favorabiliteAffichee(ev, s.ajustement);
    const niveau = A.niveauPublication({ affichage: ev.affichage, horsPlage: f.horsPlage, securite: ev.securite.etat });
    if (niveau === "non_recommande" || niveau === "aucune" || niveau === "hors_plage" || ev.securite.etat !== "SAFE") continue;
    const r = A.favorabilite({ niveau, valeur: f.valeur, bas: f.bas, haut: f.haut });
    const v = r.palier ? (f.valeur ?? -1) : -0.5;
    for (const h of heuresDuCreneau(c)) if (v > b[h].v) b[h] = { h, bande: r.bande, palier: r.palier, texte: r.texte, v };
  }
  return b.map(({ h, bande, palier, texte }) => ({ h, bande, palier, texte }));
}

/** Favorabilité d'un créneau telle qu'elle s'affiche : note ajustée si l'ajustement du spot s'applique (une note complète seulement). @param {import("../../bord/v3/types.js").Evaluation} ev @param {any} [aj] */
export function favorabiliteAffichee(ev, aj) {
  const f = ev.favorabilite;
  return aj && aj.etat !== "theorique" && f.publication === "nombre" && typeof f.valeur === "number" ? { ...f, valeur: noteAjustee(f.valeur, aj.multiplicateur) } : f;
}

/** Compteurs des filtres de la Carte (C-24, MAP-04) : chacun égal au nombre de pastilles qu'il montre. @param {VueSpot[]} vues */
export function compteurs(vues) {
  return { tous: vues.length, favorables: vues.filter((v) => v.favorable).length, aVerifier: vues.filter((v) => v.aVerifier).length };
}
