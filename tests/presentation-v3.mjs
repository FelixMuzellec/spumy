// Phase 10 V3 — présentation unique (src/app/presentation, document 04). Tests du catalogue 07 : T-AFF-02 (7 niveaux de
// publication), T-AFF-03 (bornes des paliers), T-AFF-05 (formats et unités), T-AFF-08 (raisons « à vérifier »),
// T-ACC-07 (jauge en fourchette), MAP-08 (bornes 74 et 75 de « Favorables »), AC-UX-05 (termes interdits).
// Usage : node tests/presentation-v3.mjs
import { noter } from "./controles.mjs";
import * as A from "../src/app/presentation/index.js";
import { securite } from "../src/bord/v3/securite.js";
import fs from "node:fs";
import { TIERS } from "../src/design/v3/tokens.js";
import { evaluerJournee, lireFiche, serieOpenMeteo } from "../src/bord/v3/index.js";
import { SOURCES_LEURRES, conseilLeurres } from "../src/bord/v3/leurres.js";
import { situation, terrain } from "../src/app/v3/terrain-donnees.js";
import { lune } from "../src/core/lune.js";
import { caler, grouper, placerNoms, zoomDuGroupe } from "../src/app/v3/disposition.js";
import * as M from "../src/app/v3/meteo-donnees.js";
import { vueSpot } from "../src/app/v3/journee.js";
import { champsRegle, comparer, debutCreneau, fenetresFiche, statutInfo } from "../src/app/v3/fiche-donnees.js";

let pass = 0, fail = 0;
const t = (nom, ok, detail = "") => { noter(nom, ok); if (ok) pass++; else { fail++; console.log(`✗ ${nom}${detail ? ` — ${detail}` : ""}`); } };

// ——— T-AFF-02 : les 7 niveaux de publication (04 § 2.1) ———
{
  const n = A.favorabilite({ niveau: "nombre", valeur: 72 });
  t("T-AFF-02 nombre : « 72/100 — Bon », jauge remplie à 72, pastille « 72 » au palier, bande au palier",
    n.texte === "72/100 — Bon" && n.jauge.forme === "remplie" && n.jauge.valeur === 72 && n.pastille.texte === "72" && n.pastille.anneau === "palier" && n.bande === "palier" && n.palier?.word === "Bon");
  const c = A.favorabilite({ niveau: "classe", valeur: 72 });
  t("T-AFF-02 classe seule : « Bon » sans nombre, jauge sans remplissage, pastille « Bon »", c.texte === "Bon" && c.nombre === null && c.jauge.forme === "vide" && c.pastille.texte === "Bon" && c.palier?.word === "Bon" && !/\d/.test(c.texte));
  const f = A.favorabilite({ niveau: "fourchette", bas: 60, haut: 75 });
  t("T-AFF-02 fourchette : « 60 à 75 », piste neutre à deux repères, pastille « ≥ 60 » neutre ⚠, bande hachurée, aucun palier",
    f.texte === "60 à 75" && f.jauge.forme === "bornes" && f.pastille.texte === "≥ 60" && f.pastille.anneau === "neutre" && f.pastille.alerte && f.bande === "hachure" && f.palier === null);
  const q = A.favorabilite({ niveau: "qualitatif", bas: 40, haut: 85 });
  t("T-AFF-02 qualitatif : « au moins Moyen », un repère, pastille « ≥ 40 », aucun palier", q.texte === "au moins Moyen" && q.jauge.forme === "borne" && q.pastille.texte === "≥ 40" && q.palier === null && q.bande === "hachure");
  const a = A.favorabilite({ niveau: "aucune", raison: "marée du port inconnue" });
  t("T-AFF-02 aucune note : « — » avec la raison, pastille « – », bande neutre", a.texte === "—" && a.raison === "marée du port inconnue" && a.pastille.texte === "–" && a.bande === "neutre" && a.palier === null);
  const nr = A.favorabilite({ niveau: "non_recommande", valeur: 88, raison: "rafales de force 6" });
  t("T-AFF-02 non recommandé : la Favorabilité n'est pas affichée, pastille grise barrée, bande grise",
    nr.texte === "Non recommandé" && nr.nombre === null && !/88/.test(JSON.stringify(nr)) && nr.pastille.barre && nr.pastille.anneau === "gris" && nr.bande === "grise");
  const hp = A.favorabilite({ niveau: "hors_plage", coef: 104 });
  t("T-AFF-02 hors plage utile : « Hors plage utile du poste (coef. 104) », pastille vide", hp.texte === "Hors plage utile du poste (coef. 104)" && hp.pastille.anneau === "vide");
  t("niveau de publication lu depuis le moteur (affichage, hors plage, sécurité)",
    A.niveauPublication({ affichage: "nombre" }) === "nombre" && A.niveauPublication({ affichage: "classe" }) === "classe" && A.niveauPublication({ affichage: "nombre", securite: "DANGER" }) === "non_recommande"
    && A.niveauPublication({ affichage: "non recommandé" }) === "non_recommande" && A.niveauPublication({ affichage: "aucune", horsPlage: true }) === "hors_plage" && A.niveauPublication({ affichage: "inattendu" }) === "aucune");
  t("une note « nombre » sans valeur ne s'invente pas : « — »", A.favorabilite({ niveau: "nombre", valeur: null }).texte === "—");
}

// ——— T-AFF-03 : bornes des paliers ———
{
  const attendu = [[0, "Très faible"], [19, "Très faible"], [19.5, "Faible"], [20, "Faible"], [39, "Faible"], [40, "Moyen"], [59, "Moyen"], [60, "Bon"], [74, "Bon"], [75, "Très bon"], [89, "Très bon"], [90, "Excellent"], [100, "Excellent"]];
  const ko = attendu.filter(([v, mot]) => A.favorabilite({ niveau: "nombre", valeur: v }).mot !== mot);
  t("T-AFF-03 : bornes 0, 19, 20, 39, 40, 59, 60, 74, 75, 89, 90, 100 ; 19,5 → 20 (« Faible »)", ko.length === 0, JSON.stringify(ko));
  t("T-AFF-03 : 19,5 s'affiche 20", A.favorabilite({ niveau: "nombre", valeur: 19.5 }).texte === "20/100 — Faible");
  t("légende : 6 paliers contigus de 0 à 100", A.PALIERS.length === 6 && A.PALIERS[0].min === 0 && A.PALIERS[5].max === 100 && A.PALIERS.every((p, i) => i === 0 || p.min === A.PALIERS[i - 1].max + 1));
}

// ——— MAP-08 : « Favorables » ———
{
  const base = { niveau: /** @type {const} */ ("nombre"), securite: /** @type {const} */ ("SAFE"), aVerifier: false };
  t("MAP-08 : 74 exclu, 75 gardé", !A.estFavorable({ ...base, valeur: 74 }) && A.estFavorable({ ...base, valeur: 75 }));
  t("MAP-08 : classe seule gardée ; fourchette, « à vérifier » et sécurité non SAFE exclues",
    A.estFavorable({ ...base, niveau: "classe", valeur: 80 }) && !A.estFavorable({ ...base, niveau: "fourchette", valeur: 80 }) && !A.estFavorable({ ...base, valeur: 90, aVerifier: true }) && !A.estFavorable({ ...base, valeur: 90, securite: "CAUTION" }));
}

// ——— T-ACC-07 et T-ACC-05 : noms accessibles ———
{
  const f = A.favorabilite({ niveau: "fourchette", bas: 60, haut: 75 });
  t("T-ACC-07 : fourchette : meter, valuenow = borne basse, valuetext « de 60 à 75 »", f.aria.meter && f.aria.valuenow === 60 && f.aria.valuetext === "de 60 à 75");
  const q = A.favorabilite({ niveau: "qualitatif", bas: 40, haut: 85 });
  t("C-10 : qualitatif : valuenow = borne basse, valuetext « au moins Moyen »", q.aria.meter && q.aria.valuenow === 40 && q.aria.valuetext === "au moins Moyen");
  const sansMeter = ["classe", "aucune", "non_recommande", "hors_plage"].map((n) => A.favorabilite({ niveau: /** @type {any} */ (n), valeur: 70, coef: 100 }));
  t("C-10 : classe seule, sans note, non recommandé, hors plage : pas de meter", sansMeter.every((r) => !r.aria.meter && r.aria.valuenow === null));
  const nr = A.favorabilite({ niveau: "non_recommande", valeur: 70, raison: "houle 3 m" });
  t("T-ACC-05 : « non recommandé » nommé sans note ni palier", nr.aria.nom === "Non recommandé, houle 3 m" && !/Bon|70/.test(nr.aria.nom));
}

// ——— Confiance et sécurité (04 § 3 et § 4) ———
{
  const c = A.confiance({ score: 69, niveau: "moyenne" });
  t("Confiance : « 69/100 — Moyenne », mot du niveau et non du palier, « ne change pas le rang »", c.texte === "69/100 — Moyenne" && c.mot === "Moyenne" && /ne change pas le rang/.test(c.aide));
  t("Confiance inconnue écrite", A.confiance({ score: null, niveau: null }).texte === "Confiance inconnue");
  const s = (/** @type {any} */ e, p = 0) => A.securite(e, { prudences: p });
  t("sécurité : BLOCKED et DANGER « Non recommandé », octogone", s("BLOCKED").libelle === "Non recommandé" && s("DANGER").signe === "octogone");
  t("sécurité : INSUFFICIENT_DATA « À vérifier » « ? » ; CAUTION triangle ; ambre", s("INSUFFICIENT_DATA").signe === "question" && s("CAUTION").signe === "triangle" && s("CAUTION").ton === "ambre");
  t("sécurité : SAFE sans prudence « Aucune alerte connue », neutre, jamais vert, « vérifie sur place »", s("SAFE").libelle === "Aucune alerte connue" && s("SAFE").ton === "neutre" && /vérifie sur place/.test(s("SAFE").aide));
  t("sécurité : SAFE avec prudence « Prudence »", s("SAFE", 1).libelle === "Prudence");
  const moteur = ["SAFE", "CAUTION", "INSUFFICIENT_DATA", "DANGER", "BLOCKED"];
  t("même libellé que le moteur pour chaque état (une valeur, un rendu)", moteur.every((e) => {
    const lib = e === "SAFE" ? "Aucune alerte connue" : e === "DANGER" || e === "BLOCKED" ? "Non recommandé" : "À vérifier";
    return s(e).libelle === lib;
  }));
  const ev = securite({ ventMs: 9, rafalesMs: 9, directionConnue: true, engagement: 1, houleConnue: true, houleM: 0.5, houleMaxM: 2, isolement: false, nuit: false, fermetureOfficielle: false, prevision: { ageMin: 60, couvreCreneau: true }, vigilance: { lue: true, couleur: "verte" } });
  t("le libellé du moteur et celui de la présentation concordent sur un créneau réel", A.securite(ev.etat, { prudences: ev.prudences.length }).libelle === ev.libelle, `${ev.etat} ${ev.libelle}`);
}

// ——— T-AFF-08 : raisons « à vérifier » ———
{
  const cas = [
    ["accès selon la marée inconnu", "Accès selon la marée non documenté"], ["contrainte de marée que rien ne situe par rapport au créneau", "Contrainte de marée : heure de retour non documentée"],
    ["niveau d'engagement du poste inconnu", "Engagement du poste non documenté"],
    ["houle maximale du poste inconnue", "Houle supportée par le poste non documentée"],
    ["réglementation locale non lue, ou application au poste à vérifier", "Réglementation locale non lue"],
    ["position non contrôlée", "Position du poste à confirmer"],
    ["Fenêtre non déterminable : marée du port inconnue", "Fenêtre non déterminable : marée du port inconnue"],
    ["force 5 (rafales) [10.3 m/s, 10:00]", "Rafales de force 5 (20 nœuds) à 10:00"], ["force 5 (vent moyen + 1) [7.7 m/s, 07:00]", "Vent de force 5 (vent moyen + 1, 15 nœuds, rafales inconnues) à 07:00"], ["force 6 (rafales)", "Rafales de force 6"], ["force 7 (vent moyen + 1, rafale contredite) [9.3 m/s, 14:00]", "Vent de force 7 (vent moyen + 1, 18 nœuds, rafale lue plus faible que le vent) à 14:00"],
  ];
  const ko = cas.filter(([e, a]) => A.raisonAVerifier(e) !== a);
  t("T-AFF-08 : libellés uniques du document 04 § 5", ko.length === 0, JSON.stringify(ko.map(([e]) => [e, A.raisonAVerifier(e)])));
  t("T-AFF-08 : note incomplète : « Données incomplètes : vent inconnu »", A.raisonAVerifier("note incomplète", { criteresInconnus: A.criteresInconnus([{ cle: "vent", pts: null }, { cle: "coef", pts: 20 }]) }) === "Données incomplètes : vent inconnu");
}

// ——— T-AFF-05 : formats et unités (04 § 7) ———
{
  t("T-AFF-05 fenêtre « HH:MM–HH:MM » ou « Fenêtre non déterminable : raison »", A.fenetre("07:30–11:00") === "07:30–11:00" && A.fenetre(null, "marée du port inconnue") === "Fenêtre non déterminable : marée du port inconnue");
  t("T-AFF-05 vent en nœuds : « 14 nœuds de NO, rafales 22 »", A.vent({ ms: 7.2, deg: 315, rafalesMs: 11.3 }) === "14 nœuds de NO, rafales 22", A.vent({ ms: 7.2, deg: 315, rafalesMs: 11.3 }));
  t("T-AFF-05 vent : rafale plus faible que le vent de la même heure : dite écartée, jamais « vent 18, rafales 6 » (CT-60)", A.vent({ ms: 9.3, deg: 270, rafalesMs: 3.1 }) === "18 nœuds de O, rafale lue plus faible que le vent (6), écartée", A.vent({ ms: 9.3, deg: 270, rafalesMs: 3.1 }));
  t("T-AFF-05 vent : direction et rafales inconnues écrites", A.vent({ ms: 5, deg: null, rafalesMs: null }) === "10 nœuds, direction inconnue, rafales inconnues");
  t("T-AFF-05 houle « 1,4 m · 9 s · O »", A.houle({ m: 1.4, s: 9, deg: 270 }) === "1,4 m · 9 s · O");
  t("T-AFF-05 eau « 12,5 °C » ; coefficient « coef. 92 »", A.eau(12.5) === "12,5 °C" && A.coefficient(92) === "coef. 92");
  t("T-AFF-05 pression « 1 018 hPa, en baisse »", /^1\s018 hPa, en baisse$/u.test(A.pression(1018, "baisse")), A.pression(1018, "baisse"));
  t("T-AFF-05 source et heure de Paris : « Open-Meteo (AROME), 06:00 »", A.sourceHeure("Open-Meteo (AROME)", "2026-12-10T05:00:00Z") === "Open-Meteo (AROME), 06:00");
  t("OFF-03 âge : « il y a 40 min », « il y a 3 h »", A.age(40) === "il y a 40 min" && A.age(185) === "il y a 3 h");
  const v = { minutes: 24, statut: /** @type {const} */ ("verifie"), jusquAuPoste: false };
  const e = { minutes: 25, statut: /** @type {const} */ ("estimation"), jusquAuPoste: true };
  t("T-AFF-05 temps : « 24 min » ; « ~25 min jusqu'au poste, estimation »", A.trajet(v) === "24 min" && A.trajet(e) === "~25 min jusqu'au poste, estimation" && A.trajet({ ...e, jusquAuPoste: false }) === "~25 min, estimation");
  t("RTE-02 : jamais « vérifié » écrit, inconnu dit en clair", !/vérifié/.test(A.trajet(v) + A.trajet(e)) && A.trajet(null) === "temps de route inconnu");
  t("C-25 bulle : « 3,4 km · 8 min », sinon « à vol d'oiseau » dit en clair", A.distanceTemps(3.4, { minutes: 8, statut: "verifie", jusquAuPoste: false }) === "3,4 km · 8 min" && A.distanceTemps(3.4, null) === "3,4 km à vol d'oiseau");
  t("Vigilance non lue : jamais « aucune vigilance »", A.vigilance(null) === "Vigilance non lue : consulte vigilance.meteofrance.fr" && A.vigilance({ lue: true, couleur: "orange", at: "2026-12-10T05:00:00Z" }) === "Vigilance orange (Météo-France, 06:00)");
  t("nœuds : bornes de Beaufort en m/s, nœuds à l'affichage seulement (force 6 dès 10,8 m/s = 21 nœuds)", A.noeuds(10.8) === 21 && A.cardinal(359) === "N" && A.cardinal(225) === "SO");
}

// ——— AC-UX-05 : termes interdits ———
{
  t("AC-UX-05 : termes interdits repérés", A.termesInterdits("Sécurité OK, sans danger, 7/10").length >= 3 && A.termesInterdits("Spot sûr").includes("sûr"));
  t("AC-UX-05 : aucun faux positif (« sûrement », « assurer », « vérifie sur place »)", A.termesInterdits("sûrement ; assurer ; vérifie sur place ; Aucune alerte connue").length === 0);
  const textes = [];
  for (const n of ["nombre", "classe", "fourchette", "qualitatif", "aucune", "non_recommande", "hors_plage"]) {
    const r = A.favorabilite({ niveau: /** @type {any} */ (n), valeur: 77, bas: 60, haut: 75, coef: 100 });
    textes.push(r.texte, r.pastille.texte, r.aria.nom, r.aria.valuetext ?? "");
  }
  for (const e of ["SAFE", "CAUTION", "INSUFFICIENT_DATA", "DANGER", "BLOCKED"]) { const s = A.securite(/** @type {any} */ (e)); textes.push(s.libelle, s.aide); }
  t("AC-UX-05 : aucun terme interdit dans les textes produits par la présentation", textes.every((x) => A.termesInterdits(x).length === 0), textes.filter((x) => A.termesInterdits(x).length).join(" | "));
}

// ——— Fiche d'un spot sur les 123 fiches réelles (T-FIC-02, T-FIC-03, AC-P3-03, AC-UX-05 ; reprise de conformité, 11 déc. 2026) ———
{
  const dir = new URL("../data/spots/fiches/", import.meta.url);
  const fiches = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(fs.readFileSync(new URL(f, dir), "utf8")));
  const avec = fiches.filter((f) => fenetresFiche(f).length > 0);
  t("T-FIC-02 : les 66 fiches qui ont des fenêtres de marée en donnent au moins une, chacune avec son statut", avec.length === 66 && avec.every((f) => fenetresFiche(f).every((w) => ["VÉRIFIÉ", "INFÉRÉ"].includes(w.statut) && typeof w.debut_h === "number" && typeof w.fin_h === "number")), String(avec.length));
  t("T-FIC-02 : les autres ne donnent aucune fenêtre (« Fenêtre non déterminable », jamais une fenêtre devinée)", fiches.filter((f) => !avec.includes(f)).every((f) => fenetresFiche(f).length === 0 && ["basse", "montante", "haute", "descendante"].every((k) => !Array.isArray(f.tide_approaches?.[k]?.valeur))));
  const regles = fiches.flatMap((f) => (Array.isArray(f.regulations) ? f.regulations : []));
  t("T-FIC-03 : chaque règle des 123 fiches porte sa source et sa date de vérification", regles.length > 0 && regles.every((r) => (r.sources ?? []).length > 0 && /^\d{4}-\d{2}-\d{2}/.test(r.verifie_le ?? "") && / le \d/.test(statutInfo(r))));
  t("T-FIC-03, AC-P3-03 : chaque fiche dit l'espèce, la zone, la taille minimale et le quota de ses règles", fiches.every((f) => { const c = (f.regulations ?? []).flatMap(champsRegle).join(" ; "); return /espèce : bar/.test(c) && /zone : /.test(c) && /taille minimale : \d+ cm/.test(c) && /quota : \d+ par pêcheur/.test(c); }));
  t("T-FIC-03 : la période de relâcher est écrite en jours et mois", champsRegle({ valeur: { relacher_seul: { du: "02-01", au: "03-31" } } }).join() === "période : relâcher seulement du 01/02 au 31/03");
  const textes = fiches.flatMap((f) => { const l = []; JSON.stringify(f, (k, v) => { if (["texte", "raison", "libelle"].includes(k) && typeof v === "string") l.push(v); return v; }); return l; });
  const fautifs = textes.map((x) => A.texteFiche(x)).filter((x) => A.termesInterdits(x).length);
  t("AC-UX-05 : aucun terme interdit dans les textes des 123 fiches tels qu'affichés", fautifs.length === 0, fautifs.slice(0, 3).join(" | "));
  t("AC-UX-05 : texteFiche garde le sens (prudence, dates, renvois internes retirés)", A.texteFiche("ne s'en approcher que si c'est sûr (§ 7.5), vérifié le 29/10/2026 en V2") === "ne s'en approcher que si les conditions le permettent, vérifié le 29 oct. 2026 dans les guides");
  t("statut d'une information : vérifié, déduit, non documenté (PF-01)", statutInfo({ statut: "VÉRIFIÉ", verifie_le: "2026-11-23" }) === "vérifié le 23 nov. 2026" && statutInfo({ statut: "INFÉRÉ" }) === "déduit, à confirmer" && statutInfo({ statut: "INCONNU" }) === "non documenté");
  const h = Date.UTC(2026, 11, 11, 5) / 1000; // 06:00 à Paris
  t("AC-P3-02 : indicateurs lus à l'heure pleine du début du créneau retenu, le jour de Paris", debutCreneau("06:12–09:12", { t: [h - 3600, h, h + 3600] }, "2026-12-11") === h * 1000 && debutCreneau("06:12–09:12", { t: [h] }, "2026-12-12") === null);
}

// ——— T-CMP-01 : comparaison de deux spots (AC-P6-01 à 03, REC-01, REC-09) ———
{
  const V = (id, x = {}) => ({ id, nom: id, fenetre: "06:00–09:00", fav: A.favorabilite({ niveau: "nombre", valeur: 70 }), etat: "SAFE", aVerifier: false, securite: A.securite("SAFE"), trajetMin: 20, trajet: "20 min", raisons: [], confiance: A.confiance({ score: 70, niveau: "haute" }), ...x });
  const ok = comparer(V("a"), V("b", { fav: A.favorabilite({ niveau: "nombre", valeur: 82 }), trajetMin: 35, trajet: "35 min" }));
  t("T-CMP-01, AC-P6-01 : même fenêtre, deux notes complètes, données comparables → « +15 min de route pour +12 points de Favorabilité »", ok.etabli && ok.texte === "+15 min de route pour +12 points de Favorabilité");
  t("§ 6.7.5.3 (P12-B03) : supplément en kilomètres écrit à part, seulement quand les deux itinéraires sont connus", ok.km == null && comparer(V("a", { km: 12.4 }), V("b", { km: 21.4, fav: A.favorabilite({ niveau: "nombre", valeur: 82 }), trajetMin: 35, trajet: "35 min" })).km === "+9,0 km de route");
  const moins = comparer(V("a", { fav: A.favorabilite({ niveau: "nombre", valeur: 80 }) }), V("b", { trajetMin: 10, trajet: "10 min" }));
  t("T-CMP-01 : écart négatif écrit avec le signe « − »", moins.texte === "−10 min de route pour −10 points de Favorabilité");
  const fen = comparer(V("a"), V("b", { fenetre: "07:00–10:00" }));
  t("T-CMP-01, AC-P6-03, REC-09 : fenêtres différentes → « Avantage non établi », fenêtres signalées", !fen.etabli && fen.fenetresDifferentes && /fenêtres différentes : a 06:00–09:00, b 07:00–10:00/.test(fen.raisons[0]));
  const av = comparer(V("a"), V("b", { aVerifier: true, etat: "INSUFFICIENT_DATA", securite: A.securite("INSUFFICIENT_DATA") }));
  t("T-CMP-01 : un spot à vérifier → « Avantage non établi » et la raison", !av.etabli && av.raisons.some((r) => /^b : sécurité/.test(r)));
  const fo = comparer(V("a"), V("b", { fav: A.favorabilite({ niveau: "fourchette", bas: 60, haut: 75 }) }));
  t("T-CMP-01 : une note en fourchette → « Avantage non établi » (pas de note complète)", !fo.etabli && fo.raisons.some((r) => /pas de note complète/.test(r)));
  const est = comparer(V("a"), V("b", { trajet: "~20 min, estimation" }));
  t("T-CMP-01 : temps de route de nature différente → non comparables", !est.etabli);
  t("AC-P6-02 : aucun verdict, aucun seuil de détour, aucun score composite dans les textes", [ok, moins, fen, av, fo, est].every((c) => !/meilleur|recommand|vaut le détour|score|\/100/i.test(`${c.texte} ${c.raisons.join(" ")}`)));
}

// ——— Météo, vue conditions (MET-01, MET-03 à MET-05, T-MET-02, T-MET-03) ———
{
  const b = { sud: 47.6, nord: 49.1, ouest: -5.4, est: -3.2 }, g = M.grille(b);
  t("MET-01 : la grille couvre la vue, 100 points au plus, aux nœuds d'un pas fixe", g && M.couvre(g, b) && g.points.length <= 100 && g.points.every((p) => Math.abs(p.lat / g.pas - Math.round(p.lat / g.pas)) < 0.03 && Math.abs(p.lon / g.pas - Math.round(p.lon / g.pas)) < 0.03));
  const g2 = M.grille({ sud: 47.61, nord: 49.09, ouest: -5.39, est: -3.21 });
  t("PRV-03 : deux vues voisines demandent les mêmes points : la position de la personne n'est jamais un point demandé", JSON.stringify(g.points) === JSON.stringify(g2.points));
  t("T-MET-02, MET-03 : un point de grille n'a que des coordonnées, aucune zone nommée", g.points.every((p) => Object.keys(p).join() === "id,lat,lon" && /^\d+,\d+$/.test(p.id)));
  t("MET-01 : grand écran : pas plus large, jamais plus de 100 points", M.grille({ sud: 44, nord: 52, ouest: -12, est: 4 }).points.length <= 100);
  const sec = 1765886400, pt = (ms, deg) => ({ t: [sec, sec + 3600], vent: [ms, ms], dir: [deg, deg], rafales: [ms, ms], modele: ["x", "x"] });
  const f = M.champ(g, Object.fromEntries(g.points.map((p) => [p.id, pt(10, 315)])), sec * 1000), x = f(48.39, -4.49);
  t("MET-01 : vent de nord-ouest : les traits vont vers le sud-est, à la force reçue", x && x.u > 6.9 && x.v < -6.9 && Math.abs(x.ms - 10) < 1e-6, JSON.stringify(x));
  // Avertissement de vent fort (Félix, 26 déc. 2026) : seulement les nœuds autour des spots affichés ; tempête au large, spots au calme : rien.
  {
    const parId = Object.fromEntries(g.points.map((p) => [p.id, pt(p.lon < -5 ? 25 : 4, 270)])), lu = (l) => { const s2 = M.autourDesSpots(g, parId, l); return M.avertissement(s2.map((x) => x.vent[0]), s2.map((x) => x.rafales[0])); };
    t("Félix, 26 déc. 2026 : vent fort seulement loin des spots affichés : aucun avertissement", lu([{ lat: 48.39, lon: -4.49 }]) === null);
    t("Félix, 26 déc. 2026 : vent fort autour d'un spot affiché : avertissement « sur les spots affichés »", /^Vent fort sur les spots affichés : force \d+/.test(lu([{ lat: 48.4, lon: -5.2 }]) ?? ""), String(lu([{ lat: 48.4, lon: -5.2 }])));
    t("Félix, 26 déc. 2026 : aucun spot affiché (sans position, ou hors de la vue) : aucun avertissement", lu([]) === null && M.autourDesSpots(g, parId, []).length === 0);
  }
  const trou = M.champ(g, {}, sec * 1000);
  t("MET-01 : hors de la grille ou sans donnée : aucune valeur, rien n'est prolongé", trou(48.39, -4.49) === null && f(40, 0) === null && M.champ(g, Object.fromEntries(g.points.map((p) => [p.id, pt(10, 315)])), (sec + 7200) * 1000)(48.39, -4.49) === null);
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), ecart = Math.min(...Array.from({ length: 61 }, (_, kn) => M.couleurVent(kn)).flatMap((c) => TIERS.map((T) => Math.hypot(...rgb(T.hex).map((v, i) => v - c[i])))));
  t("T-MET-02, AC-P5-03 : de 0 à 60 nœuds, aucune couleur du vent n'est celle d'un palier de Favorabilité", ecart >= 30, `écart minimal ${ecart.toFixed(0)}`);
  t("T-MET-02, MET-03 : avertissement écrit à partir de la force 6, en rafales aussi ; rien en dessous ni sans donnée", M.avertissement([10.9], [10.9])?.includes("force 6") && /force 6 en rafales/.test(M.avertissement([6], [11]) ?? "") && M.avertissement([7.9], [10.7]) === null && M.avertissement([null], [null]) === null);
  t("MET-01 : un jour a 24 heures, 23 et 25 aux changements d'heure (Paris)", M.heuresDuJour("2026-12-16").length === 24 && M.heuresDuJour("2026-03-29").length === 23 && M.heuresDuJour("2026-10-25").length === 25);
}
{
  const reg = JSON.parse(fs.readFileSync("data/maree/ports.json", "utf8")), dossier = "data/spots/fiches/", K = JSON.parse(fs.readFileSync("data/knowledge/bar-bord.json", "utf8"));
  const sav = Object.fromEntries(K.connaissances.map((k) => [k.id, k]));
  t("MET-05 : chaque règle affichée existe dans les connaissances sourcées, avec son niveau", M.CONNAISSANCES_UTILES.every((id) => sav[id] && sav[id].niveau >= 1 && sav[id].niveau <= 5));
  const t0 = Date.parse("2026-06-15T00:00:00Z") / 1000, T = Array.from({ length: 48 }, (_, i) => t0 + i * 3600), plat = (v) => T.map(() => v);
  const vues = (eau) => fs.readdirSync(dossier).filter((f) => f.endsWith(".json")).map((f) => {
    const s = lireFiche(JSON.parse(fs.readFileSync(dossier + f, "utf8"))), h = { time: T, wind_speed_10m: plat(5), wind_gusts_10m: plat(6), wind_direction_10m: plat(290), cloud_cover: plat(50) };
    const serie = serieOpenMeteo({ principal: { latitude: s.lat, longitude: s.lon, hourly: h }, second: { latitude: s.lat, longitude: s.lon, hourly: h }, marine: { latitude: s.lat, longitude: s.lon, hourly: { time: T, wave_height: plat(0.6), sea_surface_temperature: plat(eau) } }, poste: s, recupereLe: t0 * 1000 });
    return vueSpot(s, evaluerJournee(s, "2026-06-15", { registre: reg, serie, maintenantMs: t0 * 1000, trajetMin: 20, trajetVerifie: true }), null, "top");
  });
  const V = vues(13), X = V.map((v) => [v, M.explication(v, sav)]).filter(([, x]) => x), nombres = X.filter(([, x]) => x.formule), reste = X.filter(([, x]) => !x.formule);
  t("T-MET-03, AC-P5-02 : arrondi(P × somme) égale la note théorique sur chaque spot noté", nombres.length > 10 && nombres.every(([v, x]) => x.formule.note === v.retenu.ev.favorabilite.valeur && Math.round(x.formule.presence * x.criteres.reduce((a, c) => a + c.pts, 0)) === x.formule.note), `${nombres.length} notes`);
  t("T-MET-03, AC-P5-02 : note publiée en « classe seule » : aucun chiffre réécrit sous la carte (CT-29)", nombres.slice(0, 5).every(([v]) => { const x = M.explication({ ...v, fav: { ...v.fav, niveau: "classe" } }, sav); return x.classe === true && x.formule === null && x.criteres.length === 4; }));
  t("T-MET-03 : chaque critère a ses points sur son maximum, total 100, et sa raison du jour", X.every(([, x]) => x.criteres.length === 4 && x.criteres.reduce((a, c) => a + c.max, 0) === 100 && x.criteres.every((c) => c.jour && (c.pts === null || (c.pts >= 0 && c.pts <= c.max)))));
  const Y = vues(null).map((v) => M.explication(v, sav)).filter(Boolean);
  t("T-MET-03 : un critère ou l'eau inconnus : connus et inconnus listés, aucune somme inventée", Y.length > 0 && Y.every((x) => x.formule === null) && reste.every(([, x]) => x.inconnus.length > 0 && x.inconnus.every((c) => c.pts === null && c.sens === "inconnu")));
  t("MET-05 : sans règle sourcée, aucun effet annoncé", M.explication(X[0][0], null).criteres.every((c) => c.sens === "inconnu" && c.regle === null));
  const c = M.conditions({ serie: null, detail: null, info: null, ms: t0 * 1000 });
  t("MET-04 : sans prévision, chaque valeur est inconnue, jamais zéro", [c.vent, c.dir, c.rafales, c.nuages, c.houle, c.eau, c.air, c.pluie, c.pression, c.source].every((x) => x === null) && M.ciel(c) === "Ciel inconnu");
  const d = M.conditions({ serie: null, detail: { t: T, air: plat(12), pluie: plat(0), pression: T.map((_, i) => 1010 + i) }, info: { source: "Open-Meteo (AROME)", recupereLe: t0 * 1000 }, ms: (t0 + 5 * 3600) * 1000 });
  t("MET-04 : pression de l'heure et sa tendance sur 3 h, source et heure de réception", d.pression === 1015 && d.tendance === "hausse" && /Open-Meteo \(AROME\), reçue à \d{2}:\d{2}/.test(d.source));
  // Terrain (MAP-09) et leurres (SPOT-05) sur les 123 fiches, au même temps d'essai.
  const F = Object.fromEntries(fs.readdirSync(dossier).filter((f) => f.endsWith(".json")).map((f) => { const x = JSON.parse(fs.readFileSync(dossier + f, "utf8")); return [x.id, x]; }));
  const cond = { houle: 0.6, eau: 13, nuages: 50, vent: 5 }, TT = V.map((v) => terrain(v, F[v.id], sav, {}, cond)), T0 = V.map((v) => terrain(v, F[v.id], null, {}, cond));
  t("T-MAP-02, AC-P4-05 : chaque effet annoncé renvoie à une règle sourcée et à son niveau ; sans règle, aucun effet", TT.length === 123 && TT.every((x) => x.lignes.length === 4 && x.lignes.every((l) => l.effet === "inconnu" || (l.regles.length > 0 && l.regles.every((r) => r.niveau >= 1 && r.niveau <= 5)))) && T0.every((x) => x.lignes.filter((l) => l.cle !== "houle").every((l) => l.effet === "inconnu")));
  t("T-MAP-02, AC-P4-04 : une rubrique non documentée le dit avec sa raison ; aucune profondeur chiffrée inventée", TT.every((x) => [...x.contexte, ...x.lignes.map((l) => l.fiche)].every((c) => (c.texte ? true : !!c.raison))));
  const SS = V.map((v) => ({ v, s: situation(v, F[v.id], cond, 6, lireFiche(F[v.id])) })), CC = SS.map(({ s }) => conseilLeurres(s));
  t("T-LEU-01, REC-10 : le conseil ne lit que le spot et le créneau ; une boîte ajoutée aux entrées ne change rien", SS.every(({ s }) => [[], ["Asturie 130"], [{ nom: "autre" }]].every((boite) => JSON.stringify(conseilLeurres({ ...s, boite, inventaire: boite })) === JSON.stringify(conseilLeurres(s)))) && !/boite|boîte possédée|inventaire|CATALOGUE/.test(fs.readFileSync("src/bord/v3/leurres.js", "utf8").replace(/\/\/.*|\/\*[\s\S]*?\*\//g, "")));
  const raisons = (c) => [...c.familles.flatMap((f) => f.raisons), ...[c.taille, c.couleurs, c.grammage].filter(Boolean).flatMap((x) => x.raisons), ...(c.animation ? [c.animation] : [])];
  t("T-LEU-02 : chaque champ conseillé a une raison, une source et un niveau ; un champ indéterminable est absent avec sa raison", CC.every((c) => c.familles.length <= 3 && c.familles.every((f) => f.raisons.length > 0) && raisons(c).every((r) => r.t && SOURCES_LEURRES[r.s]?.niveau) && c.absents.every((a) => a.raison) && (c.familles.length === 0 || ["taille", "couleurs", "densite"].every((k) => c[k] || c.absents.some((a) => a.champ.toLowerCase().replace("é", "e") === k)))));
  t("T-LEU-02 : profondeur inconnue : aucun grammage, la raison est écrite", (() => { const b = { mois: 6, lumiere: "nuit", nuagesPct: 10, houleM: 0.3, regime: "roche", eauC: 14, coef: 60, forceVent: 2, expo: "dos", contactFond: "oui", courantFort: null }, x = conseilLeurres({ ...b, profondeur: null }), y = conseilLeurres({ ...b, profondeur: "peu" }); return x.premiere === "plombe" && x.grammage === null && x.absents.some((a) => a.champ === "Grammage" && /profondeur/.test(a.raison)) && y.grammage.g.join() === "5,10"; })());
  t("T-LEU-02 : rien de connu : aucune famille, la raison est écrite", (() => { const x = conseilLeurres({ mois: null, lumiere: null, nuagesPct: null, houleM: null, regime: "roche", eauC: null, coef: null, forceVent: null, expo: null, profondeur: null, contactFond: null, courantFort: null }); return x.familles.length === 0 && x.absents.length === 1; })());
  t("T-LEU-02 : poste abrité de la houle seulement (Félix, 17 déc. 2026, 10 h 14) : ni mer agitée ni eau chargée tirées de la houle du large", (() => { const b = { mois: 6, lumiere: "jour", nuagesPct: 10, houleM: 2, regime: "roche", eauC: 14, coef: 60, forceVent: 2, expo: "dos", profondeur: "peu", contactFond: "oui", courantFort: null }, o = conseilLeurres(b), a = conseilLeurres({ ...b, abriHoule: true }); return JSON.stringify(o) !== JSON.stringify(a) && !/houle d'au moins/.test(JSON.stringify(a)) && conseilLeurres({ ...b, lumiere: "nuit", abriHoule: true }).absents.some((x) => x.champ === "Mer" && /abri/.test(x.raison)) && situation(V[0], F.terenez, cond, 6, lireFiche(F.terenez)).abriHoule === true && situation(V[0], F.goury, cond, 6, lireFiche(F.goury)).abriHoule === false; })());
  t("T-LEU-04 : aucune règle générique fondée sur une source de niveau 5 ; chaque source publique a son adresse", Object.entries(SOURCES_LEURRES).every(([k, x]) => x.niveau <= 4 && (["fiche", "deduit"].includes(k) || /^https:/.test(x.url))));
  t("SPOT-09 : lune du jour : pleine le 24 déc. 2026, nouvelle le 9, croissante entre les deux", lune(Date.UTC(2026, 11, 24, 1)).eclairee > 0.99 && lune(Date.UTC(2026, 11, 9, 1)).eclairee < 0.01 && lune(Date.UTC(2026, 11, 16)).croissante && !lune(Date.UTC(2026, 11, 28)).croissante);
  const ecrits = [...TT.flatMap((x) => [x.verdict, ...x.lignes.flatMap((l) => [l.jour, l.fiche.texte ?? ""]), ...x.contexte.map((q) => q.texte ?? "")]), ...CC.flatMap((q) => [...raisons(q).map((r) => r.t), ...q.absents.map((a) => a.raison)])];
  t("AC-UX-05 : aucun terme interdit dans le terrain ni les leurres des 123 spots", ecrits.every((x) => A.termesInterdits(x).length === 0), ecrits.filter((x) => A.termesInterdits(x).length)[0]);
  const textes = X.flatMap(([, x]) => x.criteres.flatMap((q) => [q.jour, q.poids, q.bareme])).concat(M.sansEffet(c, sav).flatMap((i) => [i.valeur, i.pourquoi]));
  t("AC-UX-05 : aucun terme interdit dans les explications de la Météo", textes.every((x) => A.termesInterdits(x).length === 0), textes.filter((x) => A.termesInterdits(x).length)[0]);
}
// ——— Pastilles à leur vraie place, groupées quand elles se touchent (C-22, MAP-02, MAP-03 ; Félix, 17 déc. 2026, 10 h 02) ———
{
  const p = (id, x, y) => ({ id, x, y }), sans = (n) => n.every((a, i) => n.every((b, j) => i === j || Math.abs(a.x - b.x) >= 48 || Math.abs(a.y - b.y) >= 48));
  const d = grouper([p("a", 100, 100), p("b", 110, 105), p("c", 400, 100)]);
  t("MAP-02, MAP-03 : deux spots qui se touchent : le mieux noté reste à sa vraie place, l'autre rejoint son « +1 » ; rien n'est écarté", d.length === 2 && d[0].x === 100 && d[0].y === 100 && d[0].items.map((x) => x.id).join() === "a,b" && d[1].x === 400);
  let ok = true; let g = 7; const al = () => { g = (g * 16807) % 2147483647; return g / 2147483647; };
  for (let k = 0; k < 60; k++) { const l = Array.from({ length: 40 }, (_, i) => p(`q${i}`, al() * 390, al() * 700)), n = grouper(l); if (!sans(n) || n.reduce((a, x) => a + x.items.length, 0) !== 40 || !n.every((G) => G.x === G.items[0].x && G.y === G.items[0].y)) ok = false; }
  t("MAP-03 : sur 60 dispositions tirées, jamais deux zones de toucher l'une sur l'autre, chaque tête à sa vraie place, aucun spot perdu", ok);
  // Zoom d'un groupe : points du monde doublés à chaque niveau (comme la carte).
  const a0 = (it, z) => ({ x: it.x * 2 ** (z - 10), y: it.y * 2 ** (z - 10) });
  t("C-22 : toucher un groupe zoome juste assez pour séparer tous ses spots", zoomDuGroupe([p("a", 0, 0), p("b", 10, 0)], 10, 17, 17, a0) === 13);
  t("C-22 : trop étendu pour tenir à l'écran une fois séparé : zoom jusqu'où tout tient, au moins un spot détaché", zoomDuGroupe([p("a", 0, 0), p("b", 1, 0), p("c", 40, 0)], 10, 12, 17, a0) === 12);
  t("C-22 : encore groupés au zoom maximal : la liste s'ouvre", zoomDuGroupe([p("a", 0, 0), p("b", 0.1, 0)], 10, 17, 17, a0) === null && zoomDuGroupe([p("a", 0, 0), p("b", 30, 0)], 17, 17, 17, a0) === null);
  // Noms : les mieux notés d'abord, jamais l'un sur l'autre ni sur une pastille ; un nom serré glisse le long de sa pastille.
  const G = (id, x, y, n = 1) => ({ x, y, items: Array.from({ length: n }, (_, i) => ({ id: `${id}${i || ""}`, nom: id })) }), o = { largeur: 390, prises: [], largeurNom: () => 120 };
  t("MAP-03 : un nom seul se pose à gauche, sinon à droite, sinon dessous", placerNoms([G("a", 200, 300)], o).a.cote === "left" && placerNoms([G("a", 60, 300)], o).a.cote === "right" && placerNoms([G("a", 130, 300)], { ...o, largeur: 260 }).a.cote === "bas");
  const serre = placerNoms([G("a", 130, 300, 5)], { ...o, largeur: 260, prises: [[0, 324, 75, 400], [0, 200, 260, 276]] });
  t("MAP-03 : place prise dessous d'un côté : le nom glisse, sa pastille reste au-dessus de lui (petit téléphone)", serre.a.cote === "bas" && serre.a.dx > 0 && serre.a.dx < 60, JSON.stringify(serre));
  // CT-73 (relevé à 320 × 568, 18 déc. 2026) : le mieux noté, serré entre deux pastilles, les boutons et ta position, n'a aucune place sur une
  // ligne ; son nom passe sur deux lignes, dessous ou dessus, sans rien couvrir. Un nom sans espace reste caché plutôt que de couvrir.
  const serre2 = { largeur: 320, prises: [[0, 0, 320, 112], [250, 222, 320, 512], [0, 396, 168, 512], [150, 249, 170, 269]], largeurNom: (/** @type {string} */ n) => (n.length * 8.3) + 14 };
  const scene = [G("Île de Térénez", 200, 289, 13), G("A", 112, 265, 8), G("B", 141, 204, 6), G("C", 122, 353, 7), G("D", 208, 188, 2)], np = placerNoms(scene, serre2), t2 = np["Île de Térénez"];
  const unSeul = placerNoms([G("Île de Térénez", 200, 289, 13)], { ...serre2, prises: [...serre2.prises, ...scene.slice(1).map((x) => [x.x - 24, x.y - 24, x.x + 24, x.y + 24])] })["Île de Térénez"];
  t("MAP-03 : le mieux noté sans place sur une ligne : son nom passe sur deux lignes, dessous ou dessus (CT-73)", !!t2 && /bas|dessus/.test(t2.cote) && JSON.stringify(t2.lignes) === JSON.stringify(["Île de", "Térénez"]) && JSON.stringify(unSeul) === JSON.stringify(t2), JSON.stringify(np));
  t("MAP-03 : nom sans espace et sans place : caché, jamais posé sur une pastille", placerNoms([G("Kerlouan", 200, 289, 3)], { ...serre2, largeurNom: () => 400 }).Kerlouan === undefined);
  // CT-101 (contrôle n° 5, 390 px) : « Pointe du Bendy » posé dessus sa pastille mais glissé contre une voisine marquée « ! » : on ne savait plus à quel spot
  // il était. Désormais sa pastille est nettement la plus proche (6 px de plus au moins pour toute autre), le mieux noté mis à part (MAP-03).
  const bendy = [G("Haut", 300, 120), G("Voisin", 150, 445, 2), G("Pointe du Bendy", 222, 460, 7)], ob = { largeur: 390, prises: [[264, 440, 390, 480], [0, 490, 390, 560]], largeurNom: (/** @type {string} */ n) => n.length * 8.3 + 14 };
  const pb = placerNoms(bendy, ob)["Pointe du Bendy"], wb = 15 * 8.3 + 14, bx = pb ? 222 + pb.dx : 0, boite = pb?.cote === "dessus" ? [bx - wb / 2, 413, bx + wb / 2, 433] : pb?.cote === "bas" ? [bx - wb / 2, 493, bx + wb / 2, 513] : null;
  const ec = (/** @type {number[]} */ b, /** @type {number} */ x, /** @type {number} */ y) => Math.hypot(Math.max(b[0] - x, 0, x - b[2]), Math.max(b[1] - y, 0, y - b[3])) - 24;
  t("MAP-03, CT-101 : un nom glissé le long de sa pastille n'est jamais plus près d'une voisine : sa pastille est nettement la plus proche", !!boite && ec(boite, 150, 445) >= ec(boite, 222, 460) + 6, JSON.stringify({ pb, ecVoisin: boite && ec(boite, 150, 445), ecSien: boite && ec(boite, 222, 460) }));
  // CI du 26 déc. 2026 (date du jour) : le mieux noté, serré entre deux pastilles, sous ta position, restait sans nom. En dernier recours, son nom
  // passe sur le repère de ta position, jamais sur une pastille ; un autre spot n'a jamais ce droit.
  const serre3 = [G("Pointe de l'Armorique", 178, 454, 5), G("A", 121, 449, 2), G("B", 247, 472, 5), G("C", 137, 506, 3)], o3 = { largeur: 390, prises: [], largeurNom: (/** @type {string} */ n) => n.length * 8.3 + 6, repere: [158, 380, 198, 434] };
  const n3 = placerNoms(serre3, o3), n3b = placerNoms([G("Haut", 300, 120), ...serre3], o3);
  t("MAP-03 : en dernier recours, le nom du mieux noté passe sur le repère de ta position ; celui d'un autre spot, jamais", !!n3["Pointe de l'Armorique"] && !n3b["Pointe de l'Armorique"], JSON.stringify({ n3, n3b }));
  let prio = true, net = true, vus = 0;
  for (let k = 0; k < 80; k++) {
    const l = grouper(Array.from({ length: 14 }, (_, i) => p(`n${i}`, 30 + al() * 330, 60 + al() * 400))).map((x) => ({ ...x, items: x.items.map((y) => ({ ...y, nom: y.id })) })), r = placerNoms(l, o), seul = placerNoms([l[0]], { ...o, prises: l.slice(1).map((x) => [x.x - 24, x.y - 24, x.x + 24, x.y + 24]) });
    if (JSON.stringify(r[l[0].items[0].id]) !== JSON.stringify(seul[l[0].items[0].id])) prio = false; // les noms suivants ne lui prennent jamais sa place
    const b = l.filter((x) => r[x.items[0].id]).map((x) => { const q = r[x.items[0].id], c = q.cote; vus++; return c === "left" ? [x.x - 153, x.y - 10, x.x - 33, x.y + 10] : c === "right" ? [x.x + 33, x.y - 10, x.x + 153, x.y + 10] : c === "bas" ? [x.x + q.dx - 60, x.y + 34, x.x + q.dx + 60, x.y + 46] : [x.x + q.dx - 60, x.y - 46, x.x + q.dx + 60, x.y - 34]; });
    if (b.some((q, i) => b.some((w, m) => m > i && q[0] < w[2] && q[2] > w[0] && q[1] < w[3] && q[3] > w[1]) || l.some((w) => q[0] < w.x + 24 && q[2] > w.x - 24 && q[1] < w.y + 24 && q[3] > w.y - 24))) net = false;
  }
  t("MAP-03 : sur 80 dispositions tirées, le mieux noté garde la place qu'il aurait seul ; aucun nom sur un autre ni sur une pastille", prio && net && vus > 200, `${prio} ${net} ${vus}`);
  const z = [[0, 0, 320, 150], [244, 216, 320, 506], [0, 390, 172, 506]], c = caler([p("a", 0, 0), p("b", 140, 205)], { w: 320, h: 506 }, z), dans = (q) => q.x >= 26 && q.x <= 294 && q.y >= 26 && q.y <= 480 && !z.some((w) => q.x > w[0] - 26 && q.x < w[2] + 26 && q.y > w[1] - 26 && q.y < w[3] + 26);
  t("MAP-01 : cadrage : chaque pastille entière hors de l'en-tête, des boutons et de la légende, sur un petit téléphone", !!c && dans(c) && dans({ x: 140 + c.x, y: 205 + c.y }), JSON.stringify(c));
  t("MAP-01 : cadrage : zoom trop près (les points ne tiennent pas) : refusé", caler([p("a", 0, 0), p("b", 300, 10)], { w: 320, h: 506 }, z) === null && caler([p("a", 0, 0), p("b", 0, 400)], { w: 320, h: 506 }, z) === null);
}

// Relecture du 17 déc. 2026 : vent pendant la fenêtre lu aux heures du créneau (T-CMP-01, CT-18) ; danger établi malgré une heure absente.
{
  const { ventPendant } = await import("../src/app/v3/meteo-donnees.js"), t0 = Date.parse("2026-12-17T06:00:00Z") / 1000;
  const serie = { t: Array.from({ length: 10 }, (_, i) => t0 + i * 3600), principal: { vent: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], rafales: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11], dir: Array(10).fill(315) } };
  t("T-CMP-01 : vent du créneau seulement : 8 h 30 à 10 h 30 GMT → heures de 8 h à 11 h (CT-18)", ventPendant(serie, { debutMs: Date.parse("2026-12-17T08:30:00Z"), debutDec: 9.5, finDec: 11.5 }) === `${A.noeuds(3)} à ${A.noeuds(6)} nœuds de NO, rafales ${A.noeuds(7)}`, ventPendant(serie, { debutMs: Date.parse("2026-12-17T08:30:00Z"), debutDec: 9.5, finDec: 11.5 }));
  // Relecture de la session de fin n° 6 : une rafale plus faible que le vent à une heure n'efface pas la forte rafale lue à une autre heure (CT-60).
  const mixte = { t: serie.t, principal: { vent: Array(10).fill(9), rafales: [3, 3, 3, 25, 25, 25, 3, 3, 3, 3], dir: Array(10).fill(315) } }, lu = ventPendant(mixte, { debutMs: Date.parse("2026-12-17T08:30:00Z"), debutDec: 9.5, finDec: 11.5 });
  const seule = ventPendant({ t: serie.t, principal: { vent: Array(10).fill(9), rafales: Array(10).fill(3), dir: Array(10).fill(315) } }, { debutMs: Date.parse("2026-12-17T08:30:00Z"), debutDec: 9.5, finDec: 11.5 });
  t("T-CMP-01, SEC-01 : rafale forte d'une heure gardée quand une autre heure a une rafale plus faible que le vent, l'écart dit (CT-60)", lu === `${A.noeuds(9)} nœuds de NO, rafales ${A.noeuds(25)} (une rafale lue plus faible que le vent écartée)` && seule === `${A.noeuds(9)} nœuds de NO, rafale lue plus faible que le vent, écartée`, `${lu} | ${seule}`);
  // Contrôle n° 4 : une heure sans rafale lue ne fait pas disparaître la forte rafale d'une autre heure, ni l'écart (CT-80).
  const fenetre = { debutMs: Date.parse("2026-12-17T08:30:00Z"), debutDec: 9.5, finDec: 11.5 }, avecTrou = (r) => ventPendant({ t: serie.t, principal: { vent: Array(10).fill(9), rafales: r, dir: Array(10).fill(315) } }, fenetre);
  const v1 = avecTrou([0, 0, 3, null, 25, 25, 0, 0, 0, 0]), v2 = avecTrou([0, 0, 25, null, 26, 25, 0, 0, 0, 0]), v3 = avecTrou([0, 0, 3, null, null, 3, 0, 0, 0, 0]);
  t("T-CMP-01, SEC-01 : forte rafale lue et une heure sans rafale : « au moins », l'heure manquante et l'écart dits ; sans rafale valide, « inconnues » (CT-80)", v1 === `${A.noeuds(9)} nœuds de NO, rafales au moins ${A.noeuds(25)} (une heure sans rafale lue, une rafale lue plus faible que le vent écartée)` && v2 === `${A.noeuds(9)} nœuds de NO, rafales au moins ${A.noeuds(26)} (une heure sans rafale lue)` && v3 === `${A.noeuds(9)} nœuds de NO, rafales inconnues (2 heures sans rafale lue, 2 rafales lues plus faibles que le vent écartées)`, `${v1} | ${v2} | ${v3}`);
  // Contrôle n° 5 : une rafale négative est une heure sans rafale lue (même règle que securite.js), jamais « plus faible que le vent ».
  const v4 = avecTrou([0, 0, 25, -5, 26, 25, 0, 0, 0, 0]);
  t("T-CMP-01, SEC-01 : rafale négative dite « sans rafale lue », la plus forte gardée (contrôle n° 5)", v4 === `${A.noeuds(9)} nœuds de NO, rafales au moins ${A.noeuds(26)} (une heure sans rafale lue)`, v4);
  t("T-AFF-08 : tempête aux heures connues, autres heures absentes : dit en clair", A.raisonAVerifier("force 10 (heures connues) [28.0 m/s, 01:00]") === "Vent ou rafales de force 10 (54 nœuds) à 01:00 ; d'autres heures manquent");
}

console.log(`[presentation-v3] ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
