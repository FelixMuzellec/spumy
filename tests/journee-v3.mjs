// Phase 10 V3 — journée BORD pour les écrans (src/app/v3/journee.js) sur les 123 fiches réelles, sans réseau : météo
// simulée au format Open-Meteo, temps de route estimés depuis deux positions publiques (centres de Brest et de Cherbourg).
// Tests : MAP-04 (liste, groupes et compteurs concordent), REC-05 et REC-07, T-AFF-01 (même rendu sur toutes les
// surfaces), T-AFF-06 (un seul chiffre), T-AFF-07 (Top vide), POS-06 (la position change la liste), AC-UX-05.
// Usage : node tests/journee-v3.mjs
import { noter } from "./controles.mjs";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { lireFiche, serieOpenMeteo } from "../src/bord/v3/index.js";
import { trajet as trajetDe } from "../src/core/routage/routage.js";
import * as A from "../src/app/presentation/index.js";
import { bande24h, cartesHome, compteurs, heuresCouvertes, heuresDuCreneau, journeeAffichable, journeeBord, phrase, preparerParTranches, ligneDangerGroupe, prochainCreneau, raisonRang, vigilanceFigee } from "../src/app/v3/journee.js";
import { raisonAVerifier } from "../src/app/presentation/index.js";
import { debutCreneau } from "../src/app/v3/fiche-donnees.js";
import { lieuxDuVent } from "../src/app/v3/meteo-donnees.js";
import { jourParis, jourPlus, quandDe } from "../src/app/v3/jours.js";
import { entreesFiche } from "../src/bord/v3/fiche.js";
import { securite } from "../src/bord/v3/securite.js";

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
let pass = 0, fail = 0;
const t = (nom, ok, detail = "") => { noter(nom, ok); if (ok) pass++; else { fail++; console.log(`✗ ${nom}${detail ? ` — ${detail}` : ""}`); } };

const dossier = path.join(racine, "data/spots/fiches");
const spots = fs.readdirSync(dossier).filter((f) => f.endsWith(".json")).sort().map((f) => lireFiche(JSON.parse(fs.readFileSync(path.join(dossier, f), "utf8"))));
const registre = JSON.parse(fs.readFileSync(path.join(racine, "data/maree/ports.json"), "utf8"));
const DATE = "2026-12-10", N = Date.UTC(2026, 11, 10, 6);
const heures = Array.from({ length: 48 }, (_, i) => Date.UTC(2026, 11, 10, 0) / 1000 + i * 3600);
const plat = (/** @type {number} */ v) => heures.map(() => v);
/** Série calme et complète au point du spot (vent 4 m/s, rafales 6, houle 0,5 m, eau 11 °C). */
const serieCalme = (/** @type {{ lat: number, lon: number }} */ p, vent = 4, rafales = 6, houle = 0.5) => serieOpenMeteo({
  principal: { latitude: p.lat, longitude: p.lon, hourly: { time: heures, wind_speed_10m: plat(vent), wind_gusts_10m: plat(rafales), wind_direction_10m: plat(315), cloud_cover: plat(30) } },
  second: { latitude: p.lat, longitude: p.lon, hourly: { time: heures, wind_speed_10m: plat(vent), wind_gusts_10m: plat(rafales), wind_direction_10m: plat(320) } },
  marine: { latitude: p.lat, longitude: p.lon, hourly: { time: heures, wave_height: plat(houle), sea_surface_temperature: plat(11) } },
  poste: p, recupereLe: N - 30 * 6e4,
});
const depuis = (/** @type {{ lat: number, lon: number }} */ d, series = Object.fromEntries(spots.map((s) => [s.id, serieCalme(s)])), joursAvant = 0) => journeeBord({
  spots, joursAvant, dateISO: DATE, registre, series, maintenantMs: N, vigilance: { lue: false },
  trajets: Object.fromEntries(spots.map((s) => [s.id, trajetDe({ id: s.id, poste: { lat: s.lat, lon: s.lon } }, d)])),
});
const BREST = { lat: 48.3904, lon: -4.4861 }, CHERBOURG = { lat: 49.6386, lon: -1.6163 };

t("123 fiches lues", spots.length === 123, String(spots.length));
const J = depuis(BREST);
const groupes = [...J.top, ...J.documentes, ...J.aVerifier, ...J.nonRecommandes, ...J.exclus];
const ids = groupes.map((v) => v.id);

// ——— MAP-04 et REC-05 ———
t("MAP-04 : chaque spot dans un seul groupe, aucun perdu", ids.length === 123 && new Set(ids).size === 123, `${ids.length}/${new Set(ids).size}`);
t("REC-05 : Top de 5 au plus, jamais un spot « à vérifier » ni non recommandé", J.top.length <= 5 && J.top.every((v) => !v.aVerifier && v.etat === "SAFE"));
t("RTE-01 : aucun spot à plus de 60 min dans le Top ni dans « à vérifier »", [...J.top, ...J.aVerifier].every((v) => v.trajetMin != null && v.trajetMin <= 60));
t("RTE-01 : les exclus le sont avec leur raison", J.exclus.length > 0 && J.exclus.every((v) => typeof v.raisonExclusion === "string" && v.raisonExclusion.length > 0));
const visibles = [...J.top, ...J.documentes, ...J.aVerifier];
const cpt = compteurs(visibles);
t("MAP-04 : compteurs = pastilles (tous, favorables, à vérifier)", cpt.tous === visibles.length && cpt.favorables === visibles.filter((v) => v.favorable).length && cpt.aVerifier === J.aVerifier.length);
t("MAP-08 : un spot « Favorable » n'est jamais « à vérifier » et a 75 ou plus", visibles.filter((v) => v.favorable).every((v) => !v.aVerifier && (v.fav.nombre ?? 0) >= 75 || (v.fav.niveau === "classe" && !v.aVerifier)));

// ——— REC-07 et T-AFF-01 : même statut, même texte, même couleur partout ———
{
  const ko = J.aVerifier.filter((v) => !(v.aVerifier && v.fav.pastille.alerte && v.raisons.length > 0));
  t("REC-07 : chaque spot « à vérifier » porte ⚠ et au moins une raison écrite", ko.length === 0, ko.map((v) => v.id).join());
  const coherents = groupes.filter((v) => {
    const f = v.fav;
    if (f.niveau === "nombre") return f.pastille.texte === String(f.nombre) && f.texte.startsWith(`${f.nombre}/100`) && f.palier && f.aria.valuenow === f.nombre;
    if (f.niveau === "fourchette" || f.niveau === "qualitatif") return f.palier === null && f.pastille.anneau === "neutre";
    return f.nombre === null;
  });
  t("T-AFF-01 : la pastille, le texte, la jauge et le nom accessible viennent de la même valeur", coherents.length === groupes.length, `${groupes.length - coherents.length} écarts`);
  const deux = depuis(BREST);
  t("T-AFF-01 : même entrée, même vue (déterministe)", JSON.stringify(deux.top.map((v) => [v.id, v.fav, v.securite])) === JSON.stringify(J.top.map((v) => [v.id, v.fav, v.securite])));
  t("T-AFF-06 : un seul chiffre sur la pastille (sans libellé)", groupes.every((v) => !/\d.*\d.*[^\d]\d/.test(v.fav.pastille.texte)));
}

// ——— Textes : aucun terme interdit ———
{
  const textes = groupes.flatMap((v) => [v.nom, v.fav.texte, v.fav.pastille.texte, v.fav.aria.nom, v.securite.libelle, v.securite.aide, v.fenetre, v.trajet, ...v.raisons]);
  const ko = textes.filter((x) => A.termesInterdits(x).length);
  t("AC-UX-05 : aucun terme interdit dans les vues des 123 spots", ko.length === 0, ko.slice(0, 3).join(" | "));
  t("SEC : aucun « Non recommandé » ne remonte dans le Top ni dans « à vérifier »", ![...J.top, ...J.aVerifier].some((v) => v.securite.libelle === "Non recommandé"));
}

// ——— T-AFF-07 : Top vide ———
{
  const p = phrase([], 12);
  t("T-AFF-07 : Top vide : « Aucun spot vérifié aujourd'hui », sans heure ni nom", p === "Aucun spot vérifié aujourd'hui" && phrase([], 0) === p);
  // Décision de Félix (11 déc. 2026) : Home a 5 cartes, dont une très proche (15 min ou moins) s'il en existe ; les vérifiés
  // d'abord, puis les mieux notés non vérifiés ; jamais un non recommandé ; le Top du moteur n'est pas changé.
  const cartes = [...J.verifies, ...J.candidats];
  const ok5 = cartes.length === Math.min(5, J.top.length + J.documentes.length + J.aVerifier.length);
  t("Home : 5 cartes, les vérifiés d'abord puis les non vérifiés, jamais un non recommandé ni plus loin qu'1 h", ok5
    && J.candidats.every((v) => v.aVerifier && v.securite.libelle !== "Non recommandé" && v.trajetMin != null && v.trajetMin <= 60) && J.verifies.every((v) => !v.aVerifier) && J.top.every((v) => !v.aVerifier), `${J.verifies.length}+${J.candidats.length}`);
  const S = (id, trajetMin, x = {}) => ({ id, trajetMin, ...x });
  const loin = [S("a", 40), S("b", 35), S("c", 50), S("d", 30), S("e", 45), S("f", 55)];
  const h1 = cartesHome([], [...loin, S("p", 12)]);
  t("Home : aucune carte très proche → la 5ᵉ va au mieux noté des spots à 15 min ou moins, nommé « Le plus proche »", h1.candidats.length === 5 && h1.candidats[4].id === "p" && h1.candidats[4].placeReservee === true && h1.candidats.slice(0, 4).map((v) => v.id).join() === "a,b,c,d");
  const h2 = cartesHome([S("v1", 30), S("v2", 25), S("v3", 10)], loin);
  t("Home : un spot très proche déjà parmi les 5 → rien n'est remplacé ; vérifiés d'abord", h2.verifies.map((v) => v.id).join() === "v1,v2,v3" && h2.candidats.map((v) => v.id).join() === "a,b" && !h2.candidats.some((v) => v.placeReservee));
  const h3 = cartesHome([S("v1", 30), S("v2", 25), S("v3", 40), S("v4", 20), S("v5", 50), S("v6", 9)], [S("n", 5)]);
  t("Home : 5 vérifiés sans spot très proche → le vérifié très proche passe avant un non vérifié très proche", h3.verifies.length === 5 && h3.verifies[4].id === "v6" && h3.verifies[4].placeReservee === true && h3.candidats.length === 0);
  t("Home : aucun spot très proche nulle part → 5 cartes dans l'ordre, sans place réservée", cartesHome([], loin).candidats.map((v) => v.id).join() === "a,b,c,d,e");
  t("T-AFF-07 : Top vide : bande de 24 h neutre", bande24h([]).every((h) => h.bande === "neutre" && h.palier === null));
  if (J.topVide) t("T-AFF-07 : journée réelle à Top vide : phrase sans heure", !/\d{2}:\d{2}/.test(J.phrase));
  else t("phrase : le spot n° 1 et sa fenêtre, sans promesse", J.phrase.includes(J.top[0].nom) && !/garanti|sûr/.test(J.phrase));
}

// ——— Bande de 24 h ———
{
  t("heures couvertes : 07:30–11:00 → 7, 8, 9, 10 ; 23:00–01:30 → 23, 0, 1", heuresCouvertes("07:30–11:00").join() === "7,8,9,10" && heuresCouvertes("23:00–01:30").join() === "23,0,1");
  const b = bande24h(J.top);
  t("bande : 24 heures ; une heure coloriée porte un palier, une heure hachurée n'en porte pas", b.length === 24 && b.every((h) => (h.bande === "palier") === (h.palier !== null)));
}

// ——— Sécurité : vent fort ———
{
  const fort = depuis(BREST, Object.fromEntries(spots.map((s) => [s.id, serieCalme(s, 12, 16)])));
  t("SEC-01 : rafales de force 7 partout : Top vide, aucun spot recommandé, raisons écrites", fort.top.length === 0 && fort.nonRecommandes.length > 0 && fort.nonRecommandes.every((v) => v.fav.texte === "Non recommandé" && v.raisons.length > 0 && v.fav.nombre === null));
  t("SEC-01 : raison au mot précis : « Rafales de force 6 (21 nœuds) à 10:00 » (04 § 5, CT-30)", fort.nonRecommandes.some((v) => v.raisons.some((r) => /^Rafales de force [67] \(\d+ nœuds\) à \d{2}:\d{2}$/.test(r))), fort.nonRecommandes[0]?.raisons.join());
}

// ——— POS-06 : la position change la liste ———
{
  const C = depuis(CHERBOURG);
  const proches = (/** @type {typeof J} */ x) => new Set([...x.top, ...x.documentes, ...x.aVerifier].map((v) => v.id));
  const b = proches(J), c = proches(C);
  t("POS-06 : depuis Cherbourg, d'autres spots ; aucun spot à moins d'1 h des deux villes", [...c].some((id) => !b.has(id)) && [...c].every((id) => !b.has(id)), `${b.size} / ${c.size}`);
}

// ——— Jour suivant (C-04, 02 AP-08) : l'échéance de la prévision compte dans la Confiance ———
{
  const main = fs.readFileSync(path.join(racine, "src/app/v3/main.jsx"), "utf8"), score = (/** @type {any} */ x) => Object.fromEntries([...x.top, ...x.documentes, ...x.aVerifier].map((v) => [v.id, v.retenu?.ev.confiance]));
  const j0 = score(J), j3 = score(depuis(BREST, undefined, 3)), l = Object.keys(j0).filter((id) => j0[id] && j3[id]);
  t("C-04 : à trois jours, la dimension « données » de la Confiance baisse, jamais ne monte ; la note ne change pas", l.length > 0 && l.every((id) => j3[id].dims.donnees < j0[id].dims.donnees && j3[id].score <= j0[id].score));
  t("C-04 : Demain et 7 jours : l'application donne au moteur le nombre de jours d'avance", /joursAvant: decal/.test(main) && /joursAvant: k,/.test(main));
}

// ——— Fiches complétées (fixtures) : AC-P1-01 à AC-P1-06, AC-P4-01, AC-P4-02, AC-P3-06, AC-P14-02 ———
// Aucune fiche réelle n'est encore documentée au point d'entrer dans le Top (phase 8) : ces essais complètent des fiches
// réelles en mémoire (position, accès, consignes), sans rien écrire sur disque, pour éprouver Home avec un Top rempli.
{
  const complete = (/** @type {any} */ s, i) => ({ ...s, consignes: [], engagement: 1, houleMaxM: 1.5, coefMaxDur: null, accesMaree: [], fenetreSecuriteConnue: true, fermetureOfficielle: false,
    fiche: { statut: "TOP_TIER", positionControlee: true }, positionControlee: true, accesConnu: true, regimeDeduit: false, exposes: [(i % 2 ? 315 : 90)], abrites: [(i % 2 ? 135 : 270)], plageCoef: { statut: "INFÉRÉ", valeur: [20, 30, 110, 120] } });
  const route = (/** @type {number} */ m, x = {}) => ({ spotId: "x", minutes: m, statut: /** @type {const} */ ("verifie"), fournisseur: /** @type {const} */ ("IGN"), at: new Date(N).toISOString(), jusquAuPoste: true, approximatif: false, ...x });
  const journee = (/** @type {any[]} */ l, min = (/** @type {number} */ i) => 20 + i, vent = 4) => journeeBord({ spots: l, dateISO: DATE, registre, maintenantMs: N, vigilance: { lue: false },
    series: Object.fromEntries(l.map((s) => [s.id, serieCalme(s, vent, vent + 2)])), trajets: Object.fromEntries(l.map((s, i) => [s.id, route(min(i))])) });
  const base = spots.filter((s) => J.aVerifier.some((v) => v.id === s.id && v.creneaux.length > 0)).slice(0, 12);
  const pleins = base.map(complete), P = journee(pleins);
  t("fixture : au moins 5 spots documentés, notes différentes", P.top.length >= 3 && P.top.length + P.documentes.length >= 5 && new Set([...P.top, ...P.documentes].map((v) => v.fav.nombre)).size >= 2, `${P.top.length}+${P.documentes.length}`);

  // Ordre recalculé ici, sans le classement de l'application : note décroissante, puis route, puis nom d'identifiant.
  const brut = pleins.map((s, i) => {
    const c = [...P.top, ...P.documentes, ...P.aVerifier].find((v) => v.id === s.id);
    const notes = (c?.creneaux ?? []).filter((k) => k.ev.securite.etat === "SAFE" && k.ev.favorabilite.publication === "nombre").map((k) => ({ h: k.creneau, n: /** @type {number} */ (k.ev.favorabilite.valeur) }));
    const m = notes.reduce((a, b) => (!a || b.n > a.n ? b : a), /** @type {{ h: string, n: number } | null} */ (null));
    return { id: s.id, min: 20 + i, m };
  }).filter((x) => x.m);
  const attendu = [...brut].sort((a, b) => /** @type {any} */ (b.m).n - /** @type {any} */ (a.m).n || a.min - b.min || a.id.localeCompare(b.id));
  t("AC-P1-01 : les cartes de Home montrent les spots et l'ordre de la règle (note, puis route), recalculés à part", P.verifies.map((v) => v.id).join() === attendu.slice(0, 5).map((x) => x.id).join() && P.verifies.length > 0, `${P.verifies.map((v) => v.id)} / ${attendu.map((x) => x.id)}`);
  t("AC-P1-02 : l'horaire de chaque carte est celui du créneau qui donne la note du rang", P.verifies.every((v) => { const a = attendu.find((x) => x.id === v.id)?.m; return a && v.fenetre === a.h && v.fav.nombre === a.n; }));
  const sans = journee([{ ...pleins[0], fenetres: [] }]), vs = [...sans.top, ...sans.aVerifier, ...sans.exclus, ...sans.nonRecommandes][0];
  t("AC-P1-02 : sans créneau déterminable : « Fenêtre non déterminable » et sa raison, jamais une heure", /^Fenêtre non déterminable : \S/.test(vs.fenetre) && !/\d{2}:\d{2}/.test(vs.fenetre) && sans.top.length === 0, vs.fenetre);
  const colorees = P.bande.filter((h) => h.bande === "palier").map((h) => h.h), n1 = P.top[0];
  t("AC-P1-03 : la phrase, la carte n° 1 et la bande de 24 h donnent les mêmes horaires", P.phrase.includes(`${n1.nom}, ${n1.fenetre} (${n1.fav.texte})`) && P.verifies[0].id === n1.id && P.verifies[0].fenetre === n1.fenetre
    && heuresCouvertes(n1.fenetre).length > 0 && heuresCouvertes(n1.fenetre).every((h) => colorees.includes(h))
    && colorees.every((h) => P.top.some((v) => v.creneaux.some((c) => heuresCouvertes(c.creneau).includes(h)))), P.phrase);
  const melange = [...pleins.slice(0, 6), ...base.slice(6)], Q = journee(melange), incomplets = new Set(base.slice(6).map((s) => s.id));
  t("AC-P1-04 : ni spot « à vérifier », ni non recommandé, ni note incomplète parmi les cartes vérifiées", Q.verifies.length > 0 && Q.verifies.every((v) => !incomplets.has(v.id) && !v.aVerifier && v.etat === "SAFE" && v.fav.niveau === "nombre") && Q.candidats.every((v) => v.aVerifier));
  const deux = journee([...pleins.slice(0, 2), ...base.slice(2, 4)]);
  t("AC-P1-05 : deux spots admissibles : ces deux-là seulement, puis les non vérifiés nommés comme tels, aucune place vide", deux.verifies.length === 2 && deux.candidats.length === 2 && deux.candidats.every((v) => v.aVerifier && v.raisons.length > 0));
  t("AC-P1-06 : aucun spot documenté : la phrase ne promet rien, les spots à vérifier sont montrés avec leur raison", J.topVide && J.phrase === "Aucun spot vérifié aujourd'hui" && J.verifies.length === 0 && J.candidats.length > 0 && J.candidats.every((v) => v.raisons.length > 0));
  t("AC-P1-07 : la phrase ne promet jamais et ne dit jamais « sûr »", [P, Q, deux, J].every((x) => A.termesInterdits(x.phrase).length === 0 && !/garanti|assuré|certain/i.test(x.phrase)), P.phrase);

  // C-24, AC-P4-02 : les trois filtres de la Carte, recomptés depuis l'évaluation du moteur.
  const tousV = [...Q.top, ...Q.documentes, ...Q.aVerifier], k = compteurs(tousV);
  const favorables = tousV.filter((v) => v.retenu?.ev.securite.etat === "SAFE" && v.retenu.ev.favorabilite.publication === "nombre" && /** @type {number} */ (v.retenu.ev.favorabilite.valeur) >= 75 && !v.aVerifier);
  t("C-24 : compteurs de la journée : même compte que les vues qu'ils gardent (la preuve à l'écran est dans bord-v3, CT-40)", k.tous === tousV.length && k.favorables === tousV.filter((v) => v.favorable).length && k.aVerifier === tousV.filter((v) => v.aVerifier).length && k.aVerifier === Q.aVerifier.length);
  const bords = [74, 75].map((n) => A.estFavorable({ niveau: "nombre", valeur: n, securite: "SAFE", aVerifier: false }));
  t("AC-P4-02 : « Favorables » : 75 ou plus, sans alerte, jamais « à vérifier » (74 : non ; 75 : oui ; 90 à vérifier : non)", bords.join() === "false,true" && !A.estFavorable({ niveau: "nombre", valeur: 90, securite: "SAFE", aVerifier: true }) && !A.estFavorable({ niveau: "nombre", valeur: 90, securite: "CAUTION", aVerifier: false })
    && favorables.map((v) => v.id).sort().join() === tousV.filter((v) => v.favorable).map((v) => v.id).sort().join());

  // AC-P3-06 (RTE-04) : « jusqu'au poste » quand la fiche n'a pas de point d'accès ; sans mention avec un accès.
  const dep = { lat: pleins[0].lat + 0.1, lon: pleins[0].lon }, poste = { lat: pleins[0].lat, lon: pleins[0].lon };
  const tp = trajetDe({ id: "x", poste }, dep), ta = trajetDe({ id: "x", poste, acces: { lat: poste.lat + 0.01, lon: poste.lon } }, dep);
  t("AC-P3-06 : sans point d'accès : « jusqu'au poste » ; avec un point d'accès : temps jusqu'à l'accès, sans mention", /jusqu'au poste/.test(A.trajet(tp)) && tp.jusquAuPoste && !/poste/.test(A.trajet(ta)) && /** @type {number} */ (ta.minutes) < /** @type {number} */ (tp.minutes) && P.verifies.every((v) => /jusqu'au poste/.test(v.trajet)), `${A.trajet(tp)} / ${A.trajet(ta)}`);
  t("AC-P3-06 : la carte de Home, la bulle et la fiche lisent le même texte de route", ["home.jsx", "carte.jsx", "fiche-ecran.jsx"].every((f) => /\.trajet\b|distanceTemps/.test(fs.readFileSync(path.join(racine, "src/app/v3", f), "utf8"))));
  const nul = journeeBord({ spots: pleins, dateISO: DATE, registre, maintenantMs: N, series: {}, trajets: {} });
  t("AC-P14-02 : sans position (aucun temps de route) : aucune recommandation", nul.top.length === 0 && nul.verifies.length === 0 && nul.candidats.length === 0 && nul.phrase === "Aucun spot vérifié aujourd'hui");
  // QA-02 : le rang ne dépend ni de la Confiance, ni de l'ordre de lecture des fiches, ni des leurres (fixture du § 13.2).
  const inverse = journee([...pleins].reverse(), (i) => 20 + (pleins.length - 1 - i)), faible = journeeBord({ spots: pleins.map((s) => ({ ...s, fiche: { statut: "a_verifier", positionControlee: true } })), dateISO: DATE, registre, maintenantMs: N, vigilance: { lue: false }, series: Object.fromEntries(pleins.map((s) => [s.id, serieCalme(s)])), trajets: Object.fromEntries(pleins.map((s, i) => [s.id, route(20 + i)])) });
  const rang = (/** @type {typeof P} */ x) => [...x.top, ...x.documentes].map((v) => v.id).join();
  t("QA-02 : rang invariant : fiches lues à l'envers, même ordre", rang(inverse) === rang(P) && P.top.length > 0, `${rang(inverse)} / ${rang(P)}`);
  t("QA-02, PF-08 : rang invariant : Confiance plus basse, même ordre", faible.top.every((v, i) => (v.retenu?.ev.confiance.score ?? 0) <= (P.top[i].retenu?.ev.confiance.score ?? 0)) && rang(faible) === rang(P), `${rang(faible)} / ${rang(P)}`);
}

// ——— Contrôle n° 2 et sa relecture (17 déc. 2026) : raison en tête, vigilance du créneau jusqu'à l'écran ———
{
  const dossier = "data/spots/fiches/", un = lireFiche(JSON.parse(fs.readFileSync(new URL(`../${dossier}carteret.json`, import.meta.url), "utf8"))), registre = JSON.parse(fs.readFileSync(new URL("../data/maree/ports.json", import.meta.url), "utf8"));
  const J0 = "2026-12-18", m12 = Date.parse(`${J0}T11:00:00Z`), hs = Array.from({ length: 96 }, (_, i) => Date.parse("2026-12-17T00:00:00Z") / 1000 + i * 3600), col = (a, b) => hs.map((x) => (x * 1000 >= Date.parse(`${J0}T13:00:00Z`) && x * 1000 <= Date.parse(`${J0}T23:00:00Z`) ? b : a));
  const r = { latitude: un.lat, longitude: un.lon, hourly: { time: hs, wind_speed_10m: col(4, 16), wind_gusts_10m: col(6, 24), wind_direction_10m: col(315, 315), cloud_cover: col(30, 30) } }, serie = serieOpenMeteo({ principal: r, second: r, marine: { latitude: un.lat, longitude: un.lon, hourly: { time: hs, wave_height: col(0.3, 0.3), sea_surface_temperature: col(11, 11) } }, poste: un, recupereLe: m12 });
  const route = (/** @type {number} */ m) => ({ spotId: "x", minutes: m, statut: /** @type {const} */ ("verifie"), fournisseur: /** @type {const} */ ("IGN"), at: new Date(m12).toISOString(), jusquAuPoste: true, approximatif: false });
  const jour = (/** @type {any} */ o) => { const j = journeeBord({ spots: [un], dateISO: J0, registre, maintenantMs: m12, series: { [un.id]: serie }, trajets: { [un.id]: route(20) }, ...o }); return [...j.top, ...j.aVerifier, ...j.nonRecommandes, ...j.exclus][0]; }, v = jour({ vigilance: { lue: false } });
  t("SEC-04, AC-P3-01 : Carteret, midi, coup de vent à venir : la raison en tête est le vent, pas la nuit d'un créneau déjà passé (CT-35)", v.groupe === "nonRecommande" && /^Rafales de force 9/.test(v.raisons[0]), JSON.stringify(v.raisons));
  const calme = serieOpenMeteo({ principal: { ...r, hourly: { ...r.hourly, wind_speed_10m: col(4, 4), wind_gusts_10m: col(6, 6) } }, poste: un, recupereLe: m12 }), vus = /** @type {any[]} */ ([]);
  const w = jour({ series: { [un.id]: calme }, vigilanceDe: (/** @type {any} */ s, /** @type {any} */ c) => { vus.push([s.id, c.debutMs, c.finMs]); return c.debutMs < Date.parse(`${J0}T00:00:00Z`) ? { lue: true, couleur: "orange" } : { lue: false, couleur: null }; } });
  t("SEC-03 : la vigilance est demandée pour chaque créneau, avec ses heures, et compte dans celui-là seulement (CT-42)", vus.length === w.creneaux.length && vus.every(([, a, b]) => b > a) && w.creneaux.every((c) => c.ev.securite.raisons.some((x) => x.regle === "vigilance" && x.etat === "DANGER") === /** @type {number} */ (c.debutMs) < Date.parse(`${J0}T00:00:00Z`)), JSON.stringify(vus));
}
// ——— Contrôle n° 3 (18 déc. 2026) : note figée au départ d'une sortie, créneau qui passe minuit (CT-63) ———
{
  const carte = { jour: "2026-12-18", produiteLe: "2026-12-18T05:00:00Z", departements: { 29: { vent: 1, vagues: 1 } } }, spot = { id: "x", lat: 48.39, lon: -4.49, departement: "29" }, ms = Date.parse("2026-12-18T20:00:00Z");
  const nuit = { debutMs: Date.parse("2026-12-18T22:30:00Z"), finMs: Date.parse("2026-12-19T01:30:00Z") }, soir = { debutMs: Date.parse("2026-12-18T19:00:00Z"), finMs: Date.parse("2026-12-18T21:00:00Z") }, f = vigilanceFigee(carte, "depart", ms);
  t("SEC-03, JRN-06 : note figée au départ : un créneau qui passe minuit n'a pas la vigilance du seul premier jour ; un créneau du soir garde la sienne ; après coup, jamais celle d'aujourd'hui (CT-63)", f(spot, nuit).lue !== true && f(spot, soir).lue === true && vigilanceFigee(carte, "archive", ms)(spot, soir).lue !== true, JSON.stringify([f(spot, nuit), f(spot, soir)]));
}
// ——— Corrections du contrôle du 16 déc. 2026 : contrainte de marée (CT-14), jours et minuit (CT-25) ———
{
  const dossier = "data/spots/fiches/", fiches = fs.readdirSync(new URL(`../${dossier}`, import.meta.url)).map((f) => JSON.parse(fs.readFileSync(new URL(`../${dossier}${f}`, import.meta.url), "utf8")));
  const raison = (f) => securite({ ...entreesFiche(lireFiche(f)) }).raisons.filter((r) => r.regle === "isolement").map((r) => raisonAVerifier(r.texte)).join(), contrainte = fiches.filter((f) => Array.isArray(f.safety.acces_maree?.valeur) && f.safety.acces_maree.valeur.length), inconnues = fiches.filter((f) => f.safety.acces_maree?.statut === "INCONNU");
  t("T-AFF-08, REC-07 : contrainte de marée connue : « heure de retour non documentée » ; inconnue : « accès non documenté », sur les 123 fiches (CT-14)", contrainte.length >= 20 && contrainte.every((f) => raison(f) === "Contrainte de marée : heure de retour non documentée") && inconnues.length > 50 && inconnues.every((f) => raison(f) === "Accès selon la marée non documenté"), `${contrainte.length} ${inconnues.length}`);
  t("C-04, T-DON-01 : « Demain » juste la nuit d'un changement d'heure, à 23 h 30 comme à 0 h 30 (CT-25)", jourPlus(jourParis(Date.parse("2026-10-24T22:30:00Z")), 1) === "2026-10-26" && jourPlus(jourParis(Date.parse("2026-03-28T22:30:00Z")), 1) === "2026-03-29" && jourPlus("2026-12-31", 1) === "2027-01-01" && quandDe("2026-10-26", "2026-10-25") === "demain");
  t("AC-P1-03 : un créneau qui passe minuit n'est dessiné que pour sa part du jour noté (CT-25)", heuresDuCreneau({ creneau: "22:40–01:40", debutDec: -1.33, finDec: 1.67 }).join() === "0,1" && heuresDuCreneau({ creneau: "22:40–01:40", debutDec: 22.67, finDec: 25.67 }).join() === "22,23");
  const t0 = Date.parse("2026-12-16T12:00:00Z") / 1000, serie = { t: Array.from({ length: 48 }, (_, i) => t0 + i * 3600) }, d = Date.parse("2026-12-16T21:40:00Z");
  t("AC-P3-02 : indicateurs d'un créneau commencé la veille au soir : lus ce soir-là, pas le lendemain (CT-25)", debutCreneau("22:40–01:40", serie, "2026-12-17", d) === Date.parse("2026-12-16T21:00:00Z"));
}

// Relecture du 17 déc. 2026 : la bande de 24 h ne dessine que le jour noté (usage réel, CT-25) ; raison du rang jamais flatteuse (CT-16, CT-18).
{
  const s = J.documentes.concat(J.aVerifier, J.top).find((v) => v.retenu) ?? J.candidats[0], ev = { ...s.retenu.ev, affichage: "nombre", securite: { ...s.retenu.ev.securite, etat: "SAFE" } };
  const b = bande24h([/** @type {any} */ ({ creneaux: [{ creneau: "22:40–01:40", debutMs: 0, debutDec: -1.33, finDec: 1.67, ev }] })]);
  t("AC-P1-03 : bande de 24 h : un créneau commencé la veille ne colore pas 22 h et 23 h du jour noté (CT-25)", b[0].bande !== "neutre" && b[1].bande !== "neutre" && b[22].bande === "neutre" && b[23].bande === "neutre", JSON.stringify(b.filter((h) => h.bande !== "neutre")));
  const v = (/** @type {string} */ id, /** @type {number} */ p) => /** @type {any} */ ({ id, retenu: { ev: { favorabilite: { criteres: [{ cle: "coef", pts: p, max: 10, raison: "coefficient 60" }, { cle: "vent", pts: p / 2, max: 10, raison: "vent léger" }] } } } });
  t("AC-P6-02 : deux spots identiques : rien ne les distingue, le point fort est dit comme tel", !/distingue/.test(raisonRang(v("a", 8), [v("b", 8)]) ?? "") && /^Son point fort : /.test(raisonRang(v("a", 8), [v("b", 8)]) ?? ""));
  t("AC-P6-02 : spot inférieur partout : jamais « ce qui le distingue » ; supérieur : le critère qui dépasse", !/distingue/.test(raisonRang(v("a", 3), [v("b", 8)]) ?? "") && /^Ce qui le distingue : /.test(raisonRang(v("b", 8), [v("a", 3)]) ?? ""));
}

// Poste recouvert à marée haute (Félix, 17 déc. 2026, 10 h 30) : le créneau retenu ne contient jamais la pleine mer quand la fiche en a un autre.
{
  const tous = [...J.top, ...J.documentes, ...J.aVerifier, ...J.nonRecommandes, ...J.exclus].filter((v) => ["granville", "capcoz"].includes(v.id)), pm = (/** @type {any} */ c) => c.ev.securite.raisons.some((/** @type {any} */ r) => /^pleine mer à/.test(r.texte));
  t("SEC-04 : Granville et Cap-Coz : le créneau de pleine mer est écarté, un autre est retenu", tous.length === 2 && tous.every((v) => v.creneaux.some(pm) && v.creneaux.filter(pm).every((/** @type {any} */ c) => c.ev.securite.etat === "DANGER") && v.retenu && !pm(v.retenu)), JSON.stringify(tous.map((v) => [v.id, v.creneaux.length, v.retenu?.creneau])));
}

// Home n'affiche que les créneaux en cours ou à venir (Félix, 17 déc. 2026, 13 h 47).
{
  const trajets = Object.fromEntries(spots.map((s) => [s.id, trajetDe({ id: s.id, poste: { lat: s.lat, lon: s.lon } }, BREST)])), series = Object.fromEntries(spots.map((s) => [s.id, serieCalme(s)]));
  const a = (/** @type {number} */ ms, /** @type {any} */ o = {}) => journeeBord({ spots, dateISO: DATE, registre, series, maintenantMs: ms, depuisMs: ms, vigilance: { lue: false }, trajets, ...o }), tous = (/** @type {any} */ j) => [...j.top, ...j.documentes, ...j.aVerifier, ...j.nonRecommandes, ...j.exclus];
  let perdus = 0, passes = 0, retenus = 0; const entier = new Map(groupes.map((v) => [v.id, v]));
  for (const h of [6, 9, 12, 15, 18, 21, 22.5]) { const ms = Date.UTC(2026, 11, 10) + h * 36e5, j = a(ms), vus = new Map(tous(j).map((v) => [v.id, v]));
    for (const v of vus.values()) { if (v.creneaux.some((/** @type {any} */ c) => c.finMs <= ms)) passes++; if (v.retenu) { retenus++; if (v.retenu.finMs <= ms) passes++; } }
    for (const [id, v] of entier) { const reste = v.creneaux.filter((c) => (c.finMs ?? 0) > ms).length; if (reste !== (vus.get(id)?.creneaux.length ?? 0) || (v.creneaux.length > 0 && reste === 0) !== !vus.has(id)) perdus++; } }
  t("C-04, AC-P1-01 : Home : à sept heures de la journée, aucun créneau terminé ; tous les créneaux en cours ou à venir restent", passes === 0 && perdus === 0 && retenus > 100, `${passes} passés, ${perdus} perdus, ${retenus} retenus`);
  const avec = spots.filter((s) => (entier.get(s.id)?.creneaux.length ?? 0) > 0 && (trajets[s.id]?.minutes ?? 99) <= 60), fin = Math.max(...avec.flatMap((s) => entier.get(s.id)?.creneaux.map((c) => c.finMs ?? 0) ?? []));
  const f = a(fin + 1), avant = a(fin - 1);
  t("C-04 : plus aucun créneau à 1 h de route : la journée est dite finie, phrase comprise ; une minute avant, elle ne l'est pas", f.finie && /^Plus aucun créneau aujourd'hui$/.test(f.phrase) && f.termines.length >= avec.length && !avant.finie && avant.finSuivanteMs === fin, `${f.finie} ${f.phrase} ${avant.finie}`);
  t("C-04 : sans heure de départ (Carte, Météo, fiche), la journée reste entière et jamais « finie »", !J.finie && J.termines.length === 0 && J.finSuivanteMs === null);
  const loin = spots.filter((s) => (trajets[s.id]?.minutes ?? 99) > 60).map((s) => s.id); t("C-04 : un spot au-delà d'1 h de route ne compte pas dans la journée finie", loin.length > 0 && !f.termines.some((x) => loin.includes(x)));
  // Prochain créneau : jugé créneau par créneau (relecture du 17 déc. 2026).
  const c = (/** @type {number} */ d, etat = "SAFE", publication = "nombre") => ({ creneau: `c${d}`, debutMs: d, ev: { securite: { etat }, favorabilite: { publication } } }), v = (/** @type {string} */ id, /** @type {any[]} */ ...creneaux) => /** @type {any} */ ({ id, creneaux }), pc = (/** @type {any} */ o) => { const x = prochainCreneau({ top: [], documentes: [], aVerifier: [], ...o }); return x && `${x.v.id} ${x.creneau} ${x.verifie}`; };
  t("SEC-04, C-04 : prochain créneau : « vérifié » seulement si ce créneau l'est ; celui « à vérifier » d'un spot vérifié ne passe jamais pour sûr", pc({ top: [v("a", c(1, "CAUTION"), c(2, "INSUFFICIENT_DATA"), c(9))] }) === "a c9 true" && pc({ top: [v("a", c(1, "CAUTION"))] }) === "a c1 false" && pc({ top: [v("a", c(1, "SAFE", "fourchette"))] }) === "a c1 false" && pc({ aVerifier: [v("b", c(3))] }) === "b c3 false");
  t("SEC-04, C-04 : prochain créneau : jamais un créneau non recommandé ; le vérifié d'abord, puis le premier à commencer", pc({ aVerifier: [v("b", c(1, "DANGER"), c(2, "BLOCKED"), c(5)), v("d", c(4))] }) === "d c4 false" && pc({ top: [v("a", c(8))], aVerifier: [v("b", c(1))] }) === "a c8 true" && pc({ aVerifier: [v("b", c(1, "DANGER"))] }) === null);
  // Il ne reste que du non recommandé : Home le dit et passe au prochain ; tempête, juste avant la fin du dernier créneau.
  const tard = fin - 1, tempete = Object.fromEntries(spots.map((s) => [s.id, serieCalme(s, 22, 32)])), ts = a(tard, { series: tempete });
  t("C-04, SEC-04 : seuls des créneaux non recommandés restent : « Plus aucun créneau recommandé », journée finie, ils restent listés", ts.finie && ts.phrase === "Plus aucun créneau recommandé aujourd'hui" && ts.nonRecommandes.some((x) => x.creneaux.length > 0), `${ts.finie} ${ts.phrase}`);
}

// Liste d'un groupe (CT-71, relecture de la session de fin n° 6) : sur la Météo, un spot « À vérifier » sur la journée mais « Non recommandé » à
// l'heure affichée dit l'état de l'heure, pas celui de la journée ; sur la Carte, l'état du spot ; aucun texte sans danger avéré.
{
  const vue = (/** @type {any} */ o) => /** @type {any} */ ({ id: "x", fav: { pastille: { barre: false } }, securite: { alerte: false, libelle: "Aucune alerte connue" }, raisons: [], ...o });
  const aVerifier = vue({ securite: { alerte: true, libelle: "À vérifier" }, raisons: ["Houle de 2,5 m"] }), non = vue({ fav: { pastille: { barre: true } }, securite: { alerte: true, libelle: "Non recommandé" }, raisons: ["Vent de force 8"] }), calme = vue({});
  const heure = { ids: new Set(["x"]), raisons: new Map([["x", "Rafales de force 9"]]), heure: "15:00" }, rien = { ids: new Set(), raisons: new Map(), heure: "15:00" };
  t("T-SEC-01 : liste d'un groupe sur la Météo : l'état de l'heure affichée passe avant celui de la journée (CT-71)", ligneDangerGroupe(aVerifier, heure) === "! Non recommandé à 15:00 · Rafales de force 9" && ligneDangerGroupe(non, heure) === "! Non recommandé à 15:00 · Rafales de force 9", ligneDangerGroupe(aVerifier, heure) ?? "null");
  t("T-SEC-01 : liste d'un groupe sur la Carte : l'état du spot et sa raison ; rien sans danger avéré (CT-71)", ligneDangerGroupe(aVerifier, null) === "! À vérifier · Houle de 2,5 m" && ligneDangerGroupe(non, rien) === "! Non recommandé · Vent de force 8" && ligneDangerGroupe(calme, rien) === null);
}

// CT-111 (contrôle de la phase 11) : pendant la préparation d'une nouvelle journée, l'ancienne ne reste à l'écran que si sa sécurité ne peut pas
// avoir changé. Preuve sur les 123 fiches : chaque fois que l'ancienne journée est gardée, l'état de sécurité de chaque spot qu'elle montre est
// celui que donnerait le calcul neuf ; une vigilance reçue ou une prévision remplacée (coup de vent) la retire toujours.
{
  const trajets = Object.fromEntries(spots.map((s) => [s.id, trajetDe({ id: s.id, poste: { lat: s.lat, lon: s.lon } }, BREST)]));
  const calme = Object.fromEntries(spots.map((s) => [s.id, serieCalme(s)])), vigVerte = { lue: true, couleur: "verte" };
  const ent = (/** @type {any} */ o = {}) => { const v = o.vig ?? vigVerte; return /** @type {any} */ ({ spots, dateISO: DATE, joursAvant: 0, registre, series: calme, trajets, maintenantMs: N, vigilance: v, depuisMs: null, garde: { vigilance: v }, ...o }); };
  const etats = (/** @type {any} */ j) => new Map([...j.top, ...j.documentes, ...j.aVerifier, ...j.nonRecommandes, ...j.exclus].map((v) => [v.id, JSON.stringify([v.groupe, v.securite, v.raisons, v.rappelVigilance ?? null, v.creneaux.map((/** @type {any} */ c) => [c.ev.securite.etat, c.ev.securite.raisons])])]));
  const POS = { lat: BREST.lat, lon: BREST.lon }, e0 = ent(), prep = { e: e0, pos: POS, j: journeeBord(e0) };
  const tempete = { ...calme }; for (const s of spots.slice(0, 40)) tempete[s.id] = serieCalme(s, 18, 26, 3.5);
  const sans = { ...calme }; for (const s of spots.slice(0, 10)) delete sans[s.id];
  const e1 = ent({ series: sans }), prepSans = { e: e1, pos: POS, j: journeeBord(e1) };
  const cas = /** @type {[string, any, any, boolean][]} */ ([
    ["mêmes entrées", prep, e0, true],
    ["temps de route reçu (nouvel objet), rien d'autre", prep, ent({ trajets: { ...trajets } }), true],
    ["météo d'un spot qui n'en avait pas", prepSans, ent({ series: { ...sans, [spots[0].id]: calme[spots[0].id] } }), true],
    ["vigilance orange reçue", prep, ent({ vig: { lue: true, couleur: "orange" } }), false],
    ["vigilance relue (nouvel objet, même couleur)", prep, ent({ vig: { lue: true, couleur: "verte" } }), false],
    ["nouvelle prévision : coup de vent sur 40 spots", prep, ent({ series: tempete }), false],
    ["une seule série remplacée", prep, ent({ series: { ...calme, [spots[5].id]: serieCalme(spots[5], 4, 6) } }), false],
    ["série retirée", prep, ent({ series: sans }), false],
    ["autre jour", prep, ent({ dateISO: "2026-12-11", joursAvant: 1 }), false],
    ["autre registre", prep, ent({ registre: { ...registre } }), false],
  ]);
  let faux = [];
  for (const [nom, p, e, garde] of cas) {
    const r = journeeAffichable(p, e, POS); if ((r !== null) !== garde) faux.push(`${nom} : ${r !== null ? "gardée" : "retirée"}`);
    if (r) { const neuf = etats(journeeBord(e)), vieux = etats(r), nouveaux = new Set(Object.keys(e.series).filter((id) => !(id in p.e.series)));
      for (const [id, x] of vieux) if (!nouveaux.has(id) && neuf.get(id) !== x) faux.push(`${nom} : ${id} ${x} ≠ ${neuf.get(id)}`); }
  }
  t("CT-111, PF-07, T-SEC-01 : pendant la préparation, l'ancienne journée n'est gardée que si la sécurité de chaque spot montré est celle du calcul neuf ; vigilance reçue ou prévision remplacée : retirée (« calcul en cours »)", faux.length === 0, faux.slice(0, 4).join(" ; "));
  t("CT-111 : autre position : l'ancienne journée est retirée", journeeAffichable(prep, ent({ trajets: { ...trajets } }), { ...POS }) === null && journeeAffichable(null, e0, POS) === null && journeeAffichable(prep, null, POS) === null);
  // Félix (29 déc. 2026, vers 15 h 10, « Ce que tu recommandes ») : seule l'heure a avancé, de 5 min au plus, même prévision et même vigilance : la journée
  // reste, marquée « mise à jour » ; plus de 5 min, une vigilance, une prévision ou une série nouvelles, un autre jour ou une autre position : retirée.
  const maj = (/** @type {any} */ x) => journeeAffichable(prep, x, POS);
  const m5 = maj(ent({ maintenantMs: N + 5 * 6e4 })), m3 = maj(ent({ maintenantMs: N + 3 * 6e4 }));
  t("Décision du 29 déc. 2026 (mise à jour) : heure avancée de 5 min au plus, rien d'autre : journée gardée, marquée « mise à jour », une seule copie", !!m5?.miseAJour && m5.top === prep.j.top && maj(ent({ maintenantMs: N + 5 * 6e4 })) === m5 && !!m3?.miseAJour && !journeeAffichable(prep, e0, POS)?.miseAJour);
  t("Décision du 29 déc. 2026 (mise à jour) : plus de 5 min, heure reculée, vigilance reçue, prévision remplacée, série nouvelle, autre jour, autre registre ou autre position : retirée",
    [ent({ maintenantMs: N + 5 * 6e4 + 1 }), ent({ maintenantMs: N - 6e4 }), ent({ maintenantMs: N + 6e4, vig: { lue: true, couleur: "orange" } }), ent({ maintenantMs: N + 6e4, series: tempete }), ent({ maintenantMs: N + 6e4, series: { ...calme } }), ent({ maintenantMs: N + 6e4, dateISO: "2026-12-11", joursAvant: 1 }), ent({ maintenantMs: N + 6e4, registre: { ...registre } })].every((x) => maj(x) === null)
    && journeeAffichable(prep, ent({ maintenantMs: N + 6e4 }), { ...POS }) === null && journeeAffichable(prepSans, ent({ maintenantMs: N + 6e4, series: { ...sans, [spots[0].id]: calme[spots[0].id] } }), POS) === null);
  const tempeteJ = journeeBord(ent({ series: tempete })), vieux = etats(prep.j), neuf = etats(tempeteJ);
  t("CT-111 : l'essai est probant : le coup de vent change bien la sécurité de spots que l'ancienne journée montrait", [...neuf].some(([id, x]) => vieux.has(id) && vieux.get(id) !== x));
}

// CT-112 : une erreur du moteur pendant la préparation par tranches n'est jamais perdue dans un minuteur : elle est remise à l'écran (barrière
// d'erreur), aucune journée n'est publiée, et la préparation est rendue libre. Minuteur simulé : aucune dépendance à l'heure.
{
  const file = /** @type {(() => void)[]} */ ([]), vider = () => { let n = 0; while (file.length && n++ < 1e4) /** @type {() => void} */ (file.shift())(); };
  let horloge = 0; const e = /** @type {any} */ ({ spots: spots.slice(0, 30), dateISO: DATE, registre, series: {}, trajets: {}, maintenantMs: N });
  const lancer = (/** @type {any} */ o) => { const r = { publie: /** @type {any[]} */ ([]), erreurs: /** @type {unknown[]} */ ([]), finis: 0 }, cible = { e };
    preparerParTranches({ cible: () => cible, planifier: (f) => file.push(f), horloge: () => (horloge += 1), publier: (_c, j) => r.publie.push(j), finir: () => { r.finis++; }, echouer: (x) => r.erreurs.push(x), ...o }); vider(); return r; };
  let n = 0; const casse = lancer({ evaluer: () => { if (++n === 17) throw new Error("moteur"); } });
  t("CT-112, T-SEC-03 : le moteur lève pendant une tranche : l'erreur est remise à l'écran, rien n'est publié, la préparation est libérée", casse.erreurs.length === 1 && casse.publie.length === 0 && casse.finis === 1, JSON.stringify({ e: casse.erreurs.length, p: casse.publie.length, f: casse.finis }));
  const casseFin = lancer({ evaluer: () => {}, faire: () => { throw new Error("journée"); } });
  t("CT-112 : le calcul de la journée lève : même chose", casseFin.erreurs.length === 1 && casseFin.publie.length === 0 && casseFin.finis === 1);
  const bon = lancer({});
  t("CT-112 : sans erreur, la journée préparée par tranches est celle du moteur, publiée une fois", bon.erreurs.length === 0 && bon.publie.length === 1 && bon.finis === 1 && JSON.stringify(bon.publie[0].top.map((/** @type {any} */ v) => v.id)) === JSON.stringify(journeeBord(e).top.map((v) => v.id)));
  const main = fs.readFileSync(path.join(racine, "src/app/v3/main.jsx"), "utf8");
  t("CT-111, CT-112 : l'application s'en sert (journée affichée par journeeAffichable ; préparation par preparerParTranches, erreur rendue à la barrière)", /const journee = M \? M\.journeeAffichable\(preparee, entrees, pos\) : null/.test(main) && /preparerParTranches\(\{/.test(main) && /if \(echecMoteur\) throw echecMoteur\.e/.test(main) && !/catch \(e\) \{ prepEnCours\.current = false; throw e; \}/.test(main));
}

// CT-118 : sur la Météo, pendant la préparation de la journée, l'avertissement de vent fort est lu autour de tous les spots (jamais aucun) ;
// CT-119 : une vigilance reçue refait le calcul du danger à l'heure affichée.
{
  const liste = spots.map((spot) => ({ spot })), prets = lieuxDuVent(J, BREST, liste), enCours = lieuxDuVent(null, BREST, liste);
  t("CT-118, MET-03 : Météo, journée en préparation : l'avertissement de vent fort est lu autour de chaque spot du catalogue ; sans position, aucun ; journée prête : les spots qu'elle montre", enCours.length === spots.length && lieuxDuVent(null, null, liste).length === 0 && prets.length === J.top.length + J.documentes.length + J.aVerifier.length + J.nonRecommandes.length && prets.length > 0);
  const meteoJsx = fs.readFileSync(path.join(racine, "src/app/v3/meteo.jsx"), "utf8"), mainJsx = fs.readFileSync(path.join(racine, "src/app/v3/main.jsx"), "utf8");
  t("CT-118, CT-119 : la Météo s'en sert, et le danger à l'heure affichée dépend de la vigilance reçue", /const proches0 = lieuxDuVent\(journee, pos, spots\)/.test(meteoJsx) && /\[vues, spots, registre, meteo, ms, jourISO, h, maintenant, vigilance\]\)/.test(meteoJsx) && mainJsx.includes("vigilanceDe(vigilance, v, maintenant, jourNote)} vigilance={vigilance}"));
}

console.log(`[journee-v3] ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
