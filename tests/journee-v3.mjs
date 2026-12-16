// Phase 10 V3 — journée BORD pour les écrans (src/app/v3/journee.js) sur les 98 fiches réelles, sans réseau : météo
// simulée au format Open-Meteo, temps de route estimés depuis deux positions publiques (centres de Brest et de Cherbourg).
// Tests : MAP-04 (liste, groupes et compteurs concordent), REC-05 et REC-07, T-AFF-01 (même rendu sur toutes les
// surfaces), T-AFF-06 (un seul chiffre), T-AFF-07 (Top vide), POS-06 (la position change la liste), AC-UX-05.
// Usage : node tests/journee-v3.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { lireFiche, serieOpenMeteo } from "../src/bord/v3/index.js";
import { trajet as trajetDe } from "../src/core/routage/routage.js";
import * as A from "../src/app/presentation/index.js";
import { bande24h, cartesHome, compteurs, heuresCouvertes, journeeBord, phrase } from "../src/app/v3/journee.js";

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
let pass = 0, fail = 0;
const t = (nom, ok, detail = "") => { if (ok) pass++; else { fail++; console.log(`✗ ${nom}${detail ? ` — ${detail}` : ""}`); } };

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

t("98 fiches lues", spots.length === 98, String(spots.length));
const J = depuis(BREST);
const groupes = [...J.top, ...J.documentes, ...J.aVerifier, ...J.nonRecommandes, ...J.exclus];
const ids = groupes.map((v) => v.id);

// ——— MAP-04 et REC-05 ———
t("MAP-04 : chaque spot dans un seul groupe, aucun perdu", ids.length === 98 && new Set(ids).size === 98, `${ids.length}/${new Set(ids).size}`);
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
  t("AC-UX-05 : aucun terme interdit dans les vues des 98 spots", ko.length === 0, ko.slice(0, 3).join(" | "));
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
  t("SEC-01 : raison au mot précis : « Vent de force … »", fort.nonRecommandes.some((v) => v.raisons.some((r) => /^Vent de force [67]/.test(r))), fort.nonRecommandes[0]?.raisons.join());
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

console.log(`[journee-v3] ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
