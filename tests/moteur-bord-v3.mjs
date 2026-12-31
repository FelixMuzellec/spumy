// Phase 10 V3 — moteur BORD V3 (src/bord/v3/) : tests du catalogue docs/specifications-v3/07-ACCEPTATION-ET-TESTS.md
// (§ 2 et § 2 bis), écrits avant l'intégration aux écrans. Chaque test porte l'identifiant du catalogue.
// Usage : node tests/moteur-bord-v3.mjs
import { noter } from "./controles.mjs";
import * as M from "../src/bord/v3/index.js";
import { critereCoef, critereLumiere, critereVent, exposition, presence } from "../src/bord/v3/favorabilite.js";
import { REGLES, forceSecurite, securite } from "../src/bord/v3/securite.js";
import { classer } from "../src/bord/v3/classement.js";
import { confiance } from "../src/bord/v3/confiance.js";
import { entreesFiche, lireFiche, regimeDuType } from "../src/bord/v3/fiche.js";
import { creneauxDuJour, mareeDuPort, portDe } from "../src/bord/v3/creneaux.js";
import { tideDay } from "../src/core/maree.js";
import { heuresSoleil } from "../src/core/soleil.js";
import { meteoCreneau, serieOpenMeteo } from "../src/bord/v3/meteo.js";
import Ajv from "ajv/dist/2020.js";
import { hauteurLune, lune } from "../src/core/lune.js";
import { accesFermeLe } from "../src/bord/v3/fiche.js";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

let pass = 0, fail = 0;
const t = (nom, ok, detail = "") => { noter(nom, ok); if (ok) pass++; else { fail++; console.log(`✗ ${nom}${detail ? ` — ${detail}` : ""}`); } };

// Créneau entièrement documenté, sans alerte : la base de chaque cas (une seule chose change à la fois).
const BASE = Object.freeze({
  mois: 7, regime: "roche", eauC: 16, eauMailleKm: 5, fenetre: "prime", coef: 70, plageCoef: { statut: "INFÉRÉ", valeur: [30, 45, 75, 105] },
  lumiere: "aube", ventMs: 6, directionDeg: 270, houleConnue: true, rade: false, exposes: [270], abrites: [90], azimutCoteDeg: null,
  // sécurité
  fermetureOfficielle: false, rafalesMs: [7, 7.5], rafalesMsAutre: [7.2], ventMsAutre: [6], directionConnue: true, houleM: [0.6], houleMaxM: 1.5,
  engagement: 1, coefMaxDur: null, isolement: false, nuit: false, consignesActives: [], prevision: { ageMin: 60, couvreCreneau: true },
  vigilance: { lue: false },
  // Confiance
  joursAvant: 0, accord: { ecartBeaufort: 0, ecartSecteurs: 0 }, fiche: { statut: "TOP_TIER", positionControlee: true },
});
const C = (x = {}) => ({ ...BASE, ...x });
const ev = (x) => M.evaluerCreneau(C(x));

// ——— Base ———
{
  const e = ev();
  t("base : SAFE, sans signe", e.securite.etat === "SAFE" && e.securite.libelle === "Aucune alerte connue" && !e.securite.signe, JSON.stringify(e.securite.raisons));
  t("base : note complète publiée en nombre (vent de mer force 4 sur roche : 26)", e.favorabilite.publication === "nombre" && e.favorabilite.valeur === 30 + 25 + 15 + 26, `${e.favorabilite.publication} ${e.favorabilite.valeur}`);
  t("base : rappel de vigilance tant qu'elle n'est pas lue (SEC-03)", /Vigilance Météo-France non lue/.test(e.securite.rappelVigilance));
}

// ——— T-MOT-20 (PT9-08, cas d'épreuve N5) : juillet, mi-journée, plein soleil, poste de roche ———
{
  const midi = ev({ mois: 7, regime: "roche", lumiere: "jour", nebulositePct: 0 }), aube = ev({ mois: 7, regime: "roche", lumiere: "aube", nebulositePct: 0 });
  t("T-MOT-20 : juillet, 13 h, plein soleil, roche : lumière 3 sur 15", midi.favorabilite.criteres.find((c) => c.cle === "lumiere")?.pts === 3);
  t("T-MOT-20 : note plus basse qu'à l'aube du même jour, toutes choses égales", midi.favorabilite.valeur < aube.favorabilite.valeur, `${midi.favorabilite.valeur} < ${aube.favorabilite.valeur}`);
  const V = JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "../data/moteur-bord/epreuve-v10.json"), "utf8"));
  t("T-MOT-20 : épreuve V-10 écrite : 35/20 et 25/30 rejouées sur les journées archivées (même premier spot, rang)", V.journees > 200 && ["35/20", "25/30"].every((k) => typeof V.resume[k].partMemePremier === "number" && typeof V.resume[k].ecartDeRangMoyen === "number"));
}

// ——— T-MOT-15 (AP-06 bis, D3, PT9-08, PT9-10) ———
{
  t("T-MOT-15 : total des maximums = 100 (30, 25, 15, 30)", M.MAX.fenetre + M.MAX.coef + M.MAX.lumiere + M.MAX.vent === 100 && M.MAX.fenetre === 30 && M.MAX.coef === 25 && M.MAX.lumiere === 15 && M.MAX.vent === 30);
  t("T-MOT-15 : fenêtre « bonne » 18", ev({ fenetre: "bon" }).favorabilite.criteres[0].pts === 18);
  t("T-MOT-15 : lumière aube 15, crépuscule 15, nuit 9, jour 3", [["aube", 15], ["crepuscule", 15], ["nuit", 9], ["jour", 3]].every(([b, v]) => critereLumiere(b, 7).pts === v));
  t("T-MOT-15 : nuit de décembre à février : 12 (D3), jamais au-dessus de 15", [12, 1, 2].every((m) => critereLumiere("nuit", m).pts === 12) && critereLumiere("nuit", 3).pts === 9 && [1, 2, 12].every((m) => critereLumiere("aube", m).pts <= 15));
  t("T-MOT-15 : jour à valeur unique : ciel couvert et mer formée n'y changent rien (PT9-10)", ev({ lumiere: "jour", nebulositePct: 100, houleM: [1.4] }).favorabilite.criteres[2].pts === 3);
  const lune = ev({ lumiere: "nuit", luneVisible: true }), sansLune = ev({ lumiere: "nuit", luneVisible: false });
  t("T-MOT-15 : la lune ne change que la Confiance", lune.favorabilite.valeur === sansLune.favorabilite.valeur && lune.confiance.dims.domaine < sansLune.confiance.dims.domaine);
}

// ——— T-MOT-18 (PT9-05, PT9-06, PT9-07) ———
{
  const P = (eauC, mois = 7, regime = "roche") => presence({ mois, regime, eauC });
  t("T-MOT-18 : novembre 0,85 (roche et plage)", M.SAISON.roche[10] === 0.85 && M.SAISON.plage[10] === 0.85 && P(16, 11).haut === 0.85);
  t("T-MOT-18 : autres mois égaux à la table V2", JSON.stringify(M.SAISON.roche.filter((_, i) => i !== 10)) === JSON.stringify([0.6, 0.5, 0.55, 0.75, 0.95, 1, 1, 1, 1, 1, 0.75]));
  t("T-MOT-18 : eau 8,9 °C → 0,3 ; 9,0 → 0,5 ; 9,5 → 0,75", P(8.9).bas === 0.3 && P(9).bas === 0.5 && P(9.5).bas === 0.75, `${P(8.9).bas} ${P(9).bas} ${P(9.5).bas}`);
  t("T-MOT-18 : 11,5 → 0,92 ; 13,5 → 1 ; 19,1 et 23 °C → 1 (eau chaude sans pénalité)", P(11.5).bas === 0.92 && P(13.5).bas === 1 && P(19.1).bas === 1 && P(23).bas === 1);
  t("T-MOT-18 : jamais nulle (eau à 2 °C)", P(2).bas === 0.3);
  t("abri en hiver : plancher 0,5 sous 7,5 °C, 0,6 sous 9,5 °C (règle V2)", P(7, 1, "abri").bas === 0.5 && P(9.2, 1, "abri").bas === 0.6 && P(7, 1, "abri").plancherAbri === true);
}

// ——— T-MOT-02 et AP-04 : aucune note publiée en nombre avec un critère ou l'eau inconnus ———
{
  for (const [nom, x] of [["eau inconnue", { eauC: null }], ["coefficient inconnu", { coef: null }], ["lumière inconnue", { lumiere: null }], ["vent inconnu", { ventMs: null }], ["houle inconnue en côte ouverte", { houleConnue: false }], ["direction inconnue", { directionDeg: null }]]) {
    const f = ev(x).favorabilite;
    t(`T-MOT-02 : ${nom} → pas de nombre, intervalle`, f.publication !== "nombre" && f.valeur === null && f.bas <= f.haut, `${f.publication} ${f.bas}-${f.haut}`);
  }
  const f = ev({ eauC: null }).favorabilite;
  t("D6-03 : eau inconnue → P entre 0,3 et la saison", f.presence.bas === 0.3 && f.presence.haut === 1 && f.publication === "qualitatif");
  const deux = ev({ coef: null, lumiere: null, ventMs: null }).favorabilite;
  t("moins de la moitié des maximums connue → « aucune »", deux.publication === "aucune", `${deux.publication}`);
  t("houle inconnue en rade : le critère vent reste connu", critereVent({ ...BASE, houleConnue: false, rade: true }).pts != null);
}

// ——— T-MOT-03 (AP-05, PT9-11) ———
{
  const v = [30, 45, 75, 105];
  const inc = critereCoef(70, { statut: "INCONNU", valeur: v }), abs = critereCoef(70, undefined);
  t("T-MOT-03 : plage INCONNUE ou absente → critère inconnu, aucune plage par défaut", inc.pts === null && abs.pts === null);
  const inf = critereCoef(110, { statut: "INFÉRÉ", valeur: v });
  t("T-MOT-03 : plage INFÉRÉE hors plage → note gardée (0 point), pas de veto", inf.pts === 0 && inf.horsPlage === false && inf.plageInferee === true);
  const ver = M.evaluerCreneau(C({ coef: 110, plageCoef: { statut: "VÉRIFIÉ", valeur: v } }));
  t("T-MOT-03 : plage VÉRIFIÉE hors plage → veto, pas de note, raison écrite", ver.favorabilite.horsPlage === true && ver.favorabilite.publication === "aucune" && /au-dessus de la plage utile/.test(ver.favorabilite.criteres[1].raison));
  const r = classer([{ id: "a", securite: "SAFE", aVerifier: false, accesFerme: false, horsPlage: true, trajetMin: 10, trajetVerifie: true, fav: 80, favLargeur: 0 }]);
  t("T-MOT-03 : hors plage → exclu par un filtre opérationnel, raison écrite", r.exclus[0]?.raison === "coefficient hors de la plage utile du poste" && !r.top.length);
  t("T-MOT-03 : plage INFÉRÉE → « preuves du poste » à 50 au plus", ev().confiance.dims.preuvesPoste === 50 && ev({ plageCoef: { statut: "VÉRIFIÉ", valeur: v } }).confiance.dims.preuvesPoste === 100);
  t("trapèze : 45 → 25 ; 37,5 → 12,5 ; 30 → 0", critereCoef(45, { statut: "VÉRIFIÉ", valeur: v }).pts === 25 && critereCoef(37.5, { statut: "VÉRIFIÉ", valeur: v }).pts === 12.5 && critereCoef(30, { statut: "VÉRIFIÉ", valeur: v }).pts === 0);
}

// ——— T-MOT-14 (AP-10) et T-MOT-13 (D6-14) ———
{
  const F = M.forceBeaufort;
  t("T-MOT-14 : bornes OMM en m/s de part et d'autre (7,99 → 4 ; 8,0 → 5 ; 10,79 → 5 ; 10,8 → 6 ; 13,9 → 7)", F(7.99) === 4 && F(8) === 5 && F(10.79) === 5 && F(10.8) === 6 && F(13.9) === 7 && F(0) === 0 && F(-1) === null);
  const s = (x) => securite(C(x));
  t("T-MOT-14 : rafales force 4 → aucune alerte de vent", !s({ rafalesMs: [7.9], rafalesMsAutre: [7] }).raisons.some((r) => r.regle === "vent"));
  t("T-MOT-14 : rafales force 5 → à vérifier", s({ rafalesMs: [8.0], rafalesMsAutre: [7] }).etat === "CAUTION");
  t("T-MOT-14 : rafales force 6 → non recommandé", s({ rafalesMs: [10.8], rafalesMsAutre: [7] }).etat === "DANGER");
  t("T-MOT-14 : rafales inconnues → vent moyen + 1 (force 4 → à vérifier)", s({ rafalesMs: null, rafalesMsAutre: undefined, ventMs: 6, ventMsAutre: [6] }).etat === "CAUTION");
  t("T-MOT-14 : rafales et vent inconnus → à vérifier, jamais au vert", s({ rafalesMs: null, rafalesMsAutre: undefined, ventMs: null, ventMsAutre: undefined }).etat === "INSUFFICIENT_DATA");
  t("T-MOT-13 : la sécurité lit le plus fort des deux modèles", s({ rafalesMs: [7], rafalesMsAutre: [11] }).etat === "DANGER");
  t("T-MOT-13 : à la pire heure du créneau", s({ rafalesMs: [5, 5, 11, 5], rafalesMsAutre: [5] }).etat === "DANGER");
  t("SEC-01, AP-10 : rafale plus faible que le vent de la même heure : vent moyen + 1, et la raison le dit (CT-60)", forceSecurite(C({ rafalesMs: [3], rafalesMsAutre: [3], ventMs: [9.3], ventHeuresMs: [9.3] })).lue === "vent moyen + 1, rafale contredite", JSON.stringify(forceSecurite(C({ rafalesMs: [3], rafalesMsAutre: [3], ventMs: [9.3], ventHeuresMs: [9.3] }))));
  t("T-MOT-13 : une heure sans valeur rend les rafales inconnues (lecture : vent moyen + 1)", forceSecurite(C({ rafalesMs: [5, NaN], rafalesMsAutre: [5], ventMs: 3 })).lue === "vent moyen + 1");
  t("T-MOT-13 : second modèle déclaré mais illisible → mesure inconnue", securite(C({ rafalesMs: [5], rafalesMsAutre: [null], ventMs: null, ventMsAutre: undefined })).etat === "INSUFFICIENT_DATA");
}

// ——— T-MOT-17 (PT9-01) ———
{
  const s = (p) => securite(C({ prevision: p }));
  t("T-MOT-17 : 720 min → pas d'alerte de cette règle", !s({ ageMin: 720, couvreCreneau: true }).raisons.some((r) => r.regle === "prevision"));
  t("T-MOT-17 : 721 min → à vérifier, raison écrite", s({ ageMin: 721, couvreCreneau: true }).etat === "INSUFFICIENT_DATA" && /trop ancienne/.test(s({ ageMin: 721, couvreCreneau: true }).raisons[0].texte));
  t("T-MOT-17 : âge inconnu → à vérifier", s({ ageMin: null, couvreCreneau: true }).etat === "INSUFFICIENT_DATA");
  t("T-MOT-17 : créneau non couvert → à vérifier", s({ ageMin: 30, couvreCreneau: false }).etat === "INSUFFICIENT_DATA");
  const e = ev({ prevision: { ageMin: 800, couvreCreneau: true } });
  t("T-MOT-17 : jamais compensé par la Favorabilité (note haute, sécurité à vérifier)", e.securite.etat === "INSUFFICIENT_DATA" && e.favorabilite.bas >= 75);
  t("T-MOT-17 : pas de signe « ! » pour une prévision trop vieille seule", !e.securite.signe);
}

// ——— T-SEC-01 (AP-09) et T-SEC-02 (D6-20) ———
{
  t("T-SEC-01 : « ! » quand le vent met « non recommandé »", securite(C({ rafalesMs: [12] })).signe === true);
  t("T-SEC-01 : « ! » quand la houle met « non recommandé »", securite(C({ houleM: [2.5] })).signe === true);
  t("T-SEC-01 : « ! » quand la marée isole", securite(C({ isolement: true })).signe === true);
  t("T-SEC-01 : pas de « ! » pour une donnée inconnue seule (houle inconnue sur poste engagé)", securite(C({ houleConnue: false, engagement: 3 })).signe === false);
  t("T-SEC-01 : pas de « ! » pour une fermeture (réglementation, pas une condition)", securite(C({ fermetureOfficielle: true })).signe === false);
  const v = (couleur) => securite(C({ vigilance: { lue: true, couleur } }));
  t("T-SEC-02 : orange ou rouge → non recommandé ; jaune → à vérifier ; verte → rien", v("orange").etat === "DANGER" && v("rouge").etat === "DANGER" && v("jaune").etat === "CAUTION" && v("verte").etat === "SAFE");
  t("T-SEC-02 : avant le relais, la vigilance non lue ne change pas l'état, le rappel reste", securite(C()).etat === "SAFE" && securite(C()).rappelVigilance != null && v("verte").rappelVigilance === null);
}

// ——— SEC-02 : chaque donnée de sécurité inconnue n'est jamais au vert ———
{
  const cas = { fermetureOfficielle: null, engagement: null, houleMaxM: null, isolement: null, directionConnue: null, houleM: null };
  for (const [k, v] of Object.entries(cas)) t(`SEC-02 : ${k} inconnu → jamais SAFE`, securite(C({ [k]: v })).etat !== "SAFE");
  t("SEC-02 : aucune entrée → jamais SAFE", securite(undefined).etat !== "SAFE" && securite({}).etat !== "SAFE");
  t("nuit sur poste engagé → non recommandé ; prudence V2 de nuit au niveau 2", securite(C({ nuit: true, engagement: 3 })).etat === "DANGER" && securite(C({ nuit: true, engagement: 2 })).libelle === "Prudence");
}

// ——— T-MOT-08 et T-SEC-03 (PF-45) : chaque règle retirée fait échouer un cas ———
{
  const declencheur = { regleFermeture: { fermetureOfficielle: true }, regleVent: { rafalesMs: [12] }, reglePrevision: { prevision: { ageMin: 900, couvreCreneau: true } },
    regleEngagement: { engagement: null }, regleHoule: { houleM: [2.5] }, regleCourant: { coefMaxDur: 60, coef: 70 }, regleIsolement: { isolement: true },
    regleNuit: { nuit: true, engagement: 3 }, regleVigilance: { vigilance: { lue: true, couleur: "rouge" } } };
  for (const r of REGLES) {
    const x = declencheur[r.name];
    t(`T-SEC-03 : ${r.name} a son cas`, !!x);
    if (!x) continue;
    // Une règle peut ne pas être seule à réagir (nuit et engagement) : la sabotée rend le cas plus doux ou SAFE.
    const avec = securite(C(x)), sans = securite(C(x), REGLES.filter((q) => q !== r));
    t(`T-SEC-03 : retirer ${r.name} change le verdict de son cas`, avec.etat !== "SAFE" && M.ETATS.indexOf(sans.etat) < M.ETATS.indexOf(avec.etat), `${avec.etat} → ${sans.etat}`);
  }
  t("T-MOT-08 : retirer la règle « inconnu ≠ SAFE » de l'engagement rend SAFE un poste d'engagement inconnu (le test le voit)", securite(C({ engagement: null }), REGLES.filter((q) => q.name !== "regleEngagement")).etat === "SAFE");
}

// ——— T-MOT-12 et T-MOT-19 (AP-08, PT9-09) ———
{
  const dims = { donnees: 100, couverture: 100, accord: 100, preuvesRegles: 40, preuvesPoste: 80, domaine: 100 };
  const c0 = confiance(dims);
  t("T-MOT-12 : Confiance = minimum des six dimensions, limitante nommée", c0.score === 40 && c0.limitante.dimension === "preuvesRegles" && c0.niveau === "moyenne");
  t("T-MOT-19 : la deuxième dimension limitante est rendue", c0.deuxieme.dimension === "preuvesPoste" && c0.deuxieme.valeur === 80);
  let toutes = true;
  for (const d of M.DECLENCHEURS) { const c = confiance({ ...dims, preuvesRegles: 100 }, { [d.cle]: true }); if (c.dims[d.dimension] !== d.valeur) toutes = false; }
  t("T-MOT-19 : chaque déclencheur plafonne sa dimension à sa valeur", toutes);
  const deux = confiance({ ...dims, preuvesRegles: 100 }, { eauChaude: true, plancherAbri: true, luneVisible: true });
  t("T-MOT-19 : plusieurs déclencheurs sur une dimension → la plus basse", deux.dims.domaine === 60 && deux.limitante.raisons.length >= 1);
  t("T-MOT-19 : eau au-dessus de 19 °C → domaine 60 (PT9-07)", ev({ eauC: 20 }).confiance.dims.domaine === 60 && ev({ eauC: 19 }).confiance.dims.domaine === 100);
  t("T-MOT-19 : Cotentin de mars à mai → preuves des règles 30, nombre retiré, rang inchangé", (() => { const e = ev({ cotentin: true, mois: 4 }); return e.confiance.dims.preuvesRegles === 30 && e.affichage === "classe" && e.favorabilite.valeur != null; })());
  t("T-MOT-19 : prévision de 6 à 12 h → données 50", ev({ prevision: { ageMin: 400, couvreCreneau: true } }).confiance.dims.donnees === 50);
  t("T-MOT-19 : un seul modèle → accord 40", ev({ accord: {} }).confiance.dims.accord === 40);
  let erreur = false; try { confiance({ donnees: 1 }); } catch { erreur = true; }
  t("T-MOT-12 : six dimensions exigées", erreur);
}

// ——— T-MOT-16 (D4) ———
{
  t("T-MOT-16 : avec azimut, vent venu du large = vent de mer", exposition(250, { azimutCoteDeg: 270 }) === "face" && exposition(90, { azimutCoteDeg: 270 }) === "dos" && exposition(0, { azimutCoteDeg: 270 }) === "travers");
  const sans = critereVent({ ...BASE }), avec = critereVent({ ...BASE, azimutCoteDeg: 90 });
  t("T-MOT-16 : l'azimut change le critère « vent et mer » ; sans azimut, règle de l'exposition", sans.expo === "face" && avec.expo === "dos" && avec.pts !== sans.pts && avec.viaAzimut === true);
}

// ——— T-MOT-20 (PT9-08) : cas d'épreuve du témoignage ———
{
  const midi = ev({ mois: 7, lumiere: "jour", nebulositePct: 0 }), aube = ev({ mois: 7, lumiere: "aube" });
  t("T-MOT-20 : juillet, plein soleil à la mi-journée → lumière 3 sur 15, note plus basse qu'à l'aube", midi.favorabilite.criteres[2].pts === 3 && midi.favorabilite.valeur < aube.favorabilite.valeur, `${midi.favorabilite.valeur} < ${aube.favorabilite.valeur}`);
}

// ——— Classement : T-MOT-01, 04 à 07, 10 ———
const S = (id, x = {}) => ({ id, securite: "SAFE", aVerifier: false, accesFerme: false, horsPlage: false, trajetMin: 30, trajetVerifie: true, fav: 70, favLargeur: 0, confiance: 50, ...x });
{
  const spots = [S("a", { fav: 90, confiance: 10 }), S("b", { fav: 80, confiance: 90 }), S("c", { fav: 70 }), S("d", { fav: 60 })];
  const r1 = classer(spots), r2 = classer(spots.map((s) => ({ ...s, confiance: 100 - s.confiance })));
  t("T-MOT-01 : changer toutes les Confiances ne change ni l'éligibilité ni l'ordre", JSON.stringify(r1.top.map((s) => s.id)) === JSON.stringify(r2.top.map((s) => s.id)) && r1.top.map((s) => s.id).join() === "a,b,c");
  const pert = classer(spots.map((s, i) => ({ ...s, pertinence: 100 - i * 30, boite: ["shad", "jig"][i % 2] })));
  t("T-MOT-10 : champs V2 de Pertinence et boîte sans effet", pert.top.map((s) => s.id).join() === "a,b,c");
  const boites = [[], ["souple 12 cm 15 g", "jig 20 g", "stickbait 14 cm"], ["popper 9 cm"]];
  const parBoite = boites.map((b) => JSON.stringify(classer(spots.map((x) => ({ ...x, boite: b, lureBox: b }))).top.map((x) => [x.id, x.fav, x.confiance])));
  const rac = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const lecteurs = ["src/bord/v3", "src/app/v3", "src/app/presentation"].flatMap((d) => fs.readdirSync(path.join(rac, d)).map((f) => path.join(rac, d, f)))
    .filter((f) => /(?:\.boite\b|lureBox|bar:box|\["boite"\])/.test(fs.readFileSync(f, "utf8")));
  t("REC-10 : trois boîtes (vide, garnie, autre) → mêmes indicateurs, même rang ; aucun code V3 ne lit la boîte", new Set(parBoite).size === 1 && lecteurs.length === 0, lecteurs.join(","));
  const eg = classer([S("a", { fav: 90 }), S("b", { fav: 80 }), S("c", { fav: 70 }), S("d", { fav: 70 }), S("e", { fav: 70 }), S("f", { fav: 70, trajetMin: 50 })]);
  t("T-MOT-05 : égalité stricte au 3ᵉ rang → 5 cartes et « + N autres »", eg.top.length === 5 && eg.autresAEgalite.join() === "f", `${eg.top.map((s) => s.id)} / ${eg.autresAEgalite}`);
  const eg4 = classer([S("a", { fav: 90 }), S("b", { fav: 80 }), S("c", { fav: 70 }), S("d", { fav: 70 }), S("e", { fav: 60 })]);
  t("T-MOT-05 : 4 cartes avec un seul ex æquo", eg4.top.length === 4);
  const res = classer([S("a", { fav: 90, trajetMin: 40 }), S("b", { fav: 80, trajetMin: 40 }), S("c", { fav: 70, trajetMin: 40 }), S("p", { fav: 50, trajetMin: 12 }), S("v", { fav: 99, trajetMin: 5, aVerifier: true })]);
  t("T-MOT-06 : place réservée au spot proche documenté, déplacé nommé ; jamais un « à vérifier »", res.top[2].id === "p" && res.top[2].placeReservee && res.deplacesParLaPlaceReservee.join() === "c" && !res.top.some((s) => s.id === "v"));
  const vide = classer([S("a", { securite: "INSUFFICIENT_DATA" }), S("b", { securite: "CAUTION" }), S("c", { securite: "DANGER" })]);
  t("T-MOT-07 : Top vide quand aucune fiche n'est documentée ; « à vérifier » à part, non recommandé à part", !vide.top.length && vide.aVerifier.length === 2 && vide.nonRecommandes.length === 1);
  const route = classer([S("a", { trajetMin: 59 }), S("b", { trajetMin: 61 }), S("c", { trajetMin: null })]);
  t("RTE-01 : 59 min gardé, 61 min écarté, temps inconnu écarté avec sa raison", route.documentes.map((s) => s.id).join() === "a" && route.exclus.map((x) => x.raison).join("|") === "61 min de route > 60|temps de route inconnu");
  t("REC-05 : jamais complété par un « à vérifier » ou un bloqué", classer([S("a"), S("b", { aVerifier: true }), S("c", { securite: "BLOCKED" })]).top.length === 1);
}
{
  // T-MOT-04 : la fenêtre qui sert au rang est la meilleure fenêtre SAFE à note complète.
  const spot = { id: "x", positionControlee: true, accesConnu: true };
  const cr = [{ creneau: "06:00–08:00", c: C({ lumiere: "aube" }) }, { creneau: "12:00–14:00", c: C({ lumiere: "jour" }) }, { creneau: "21:00–23:00", c: C({ lumiere: "crepuscule", rafalesMs: [12] }) }];
  const r = M.resumeSpot(spot, cr.map((x) => ({ creneau: x.creneau, ev: M.evaluerCreneau(x.c) })), { trajetMin: 20, trajetVerifie: true, accesFerme: false });
  t("T-MOT-04 : meilleure fenêtre SAFE à note complète (le crépuscule non recommandé est écarté)", r.fenetre === "06:00–08:00" && r.securite === "SAFE" && r.aVerifier === false && r.favLargeur === 0, JSON.stringify(r));
  const inc = M.resumeSpot({ id: "y", positionControlee: false, accesConnu: true }, [{ creneau: "06:00–08:00", ev: M.evaluerCreneau(C({ eauC: null })) }], { trajetMin: 20 });
  t("AP-11 : note incomplète ou position non contrôlée → « à vérifier », raisons nommées", inc.aVerifier === true && inc.lacunes.includes("note incomplète") && inc.lacunes.includes("position non contrôlée"));
}

// ——— Fiches V3 réelles (data/spots/fiches) lues par l'adaptateur ———
{
  const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "../data/spots/fiches");
  const fiches = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")));
  const spots = fiches.map(lireFiche);
  t("fiches : 123 lues, identifiants uniques", spots.length === 123 && new Set(spots.map((s) => s.id)).size === 123, String(spots.length));
  t("SPOT-01 : les 66 spots V2 sont lus, aucun écarté par l'adaptateur", spots.filter((s) => s.origine === "v2_preserved").length === 66);
  t("fiches : régime d'après le type (embouchure de l'Aber Benoît → abri)", spots.find((s) => s.id === "aberbenoit")?.regime === "abri");
  t("fiches : plages de coefficient 66 INFÉRÉES, 57 INCONNUES (PT9-11 : aucune par défaut)", spots.filter((s) => s.plageCoef.statut === "INFÉRÉ").length === 66 && spots.filter((s) => s.plageCoef.statut === "INCONNU").every((s) => s.plageCoef.valeur === undefined));
  t("fiches : une rubrique INCONNUE reste inconnue (engagement, houle maximale)", spots.filter((s) => s.engagement === null).length === 57 && spots.filter((s) => s.houleMaxM === null).length === 57);
  t("fiches : aucun azimut de côte deviné (D4)", spots.every((s) => s.azimutCoteDeg === null));
  // Météo parfaite et créneau idéal : seule la fiche peut empêcher « Aucune alerte connue ».
  const parfait = { ...BASE, engagement: undefined, houleMaxM: undefined, isolement: undefined, fermetureOfficielle: undefined, plageCoef: undefined, cotentin: undefined };
  const evs = spots.map((sp) => ({ sp, e: M.evaluerCreneau({ ...parfait, ...entreesFiche(sp) }) }));
  t("AP-09 (a) : avec les fiches actuelles, aucune n'est « Aucune alerte connue » (phase 8 : 0 sur 98 ; 0 sur 122 le 16 déc. 2026)", evs.every(({ e }) => e.securite.etat !== "SAFE"), evs.filter(({ e }) => e.securite.etat === "SAFE").map(({ sp }) => sp.id).join());
  const r = classer(evs.map(({ sp, e }) => M.resumeSpot(sp, [{ creneau: "06:00–08:00", ev: e }], { trajetMin: 20, trajetVerifie: true, accesFerme: false })));
  t("T-MOT-07 : Top vide sur les 123 fiches réelles, tous les spots dans « à vérifier » avec leurs raisons", r.top.length === 0 && r.aVerifier.length + r.nonRecommandes.length + r.exclus.length === 123 && r.aVerifier.every((x) => x.lacunes?.length));
  t("fiches : la raison la plus fréquente est la marée (isolement) ou la réglementation, jamais inventée", evs.every(({ e }) => e.securite.raisons.some((x) => x.inconnue)));
}

// ——— Créneaux du jour (src/bord/v3/creneaux.js) : mêmes fenêtres et mêmes coefficients que le moteur V2 ———
{
  const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const R = JSON.parse(fs.readFileSync(path.join(racine, "data/maree/ports.json"), "utf8"));
  const lire = (id) => { const f = path.join(racine, "data/spots/fiches", `${id}.json`); return fs.existsSync(f) ? lireFiche(JSON.parse(fs.readFileSync(f, "utf8"))) : null; };
  const { build } = await import("esbuild");
  let compares = 0, ecarts = [];
  for (const g of ["logonna", "pirou", "plouguerneau", "audierne", "carantec", "concarneau", "crozon"]) {
    const out = path.join(racine, "tests/.build", `moteur_v3_v2_${g}.mjs`);
    await build({ entryPoints: [path.join(racine, "src/engine.js")], bundle: true, format: "esm", platform: "node", outfile: out, jsx: "automatic", logLevel: "warning",
      external: ["react", "react/jsx-runtime", "react-dom"], plugins: [{ name: "site", setup(b) { b.onResolve({ filter: /^SITE_CONFIG$/ }, () => ({ path: path.join(racine, `data/sites/${g}.config.js`) })); } }] });
    const E = await import(out);
    for (const date of ["2026-01-15", "2026-06-21", "2026-11-03"]) {
      for (const sp of E.SPOTS) {
        const v3 = lire(sp.id);
        if (!v3) continue;
        const tf = E.tideDay(date, sp.tidePort || E.SITE.tide.defaultPort);
        const a = E.computeWindows(sp, tf.events).map((w) => [w.startDecimal, w.coeff]).sort((x, y) => x[0] - y[0]);
        // Les fenêtres de la fiche, avant la coupe à la mi-marée décidée pour Portbail et Régnéville (Félix, 17 déc. 2026, 21 h 13).
        const b = creneauxDuJour({ ...v3, pleineMer: v3.pleineMer && { ...v3.pleineMer, coteBasseMer: false } }, date, R).creneaux.map((c) => [c.debutDec, c.coef]).sort((x, y) => x[0] - y[0]);
        compares++;
        // Même fenêtre : même coefficient, début à moins d'une minute (heure murale V2 contre instant V3).
        const egal = a.length === b.length && a.every((x, i) => Math.abs(x[0] - b[i][0]) < 1 / 60 && x[1] === b[i][1]);
        if (!egal) ecarts.push(`${g}/${sp.id} ${date} : V2 ${a.map((x) => x.join("/")).join(" ")} ; V3 ${b.map((x) => x.join("/")).join(" ")}`);
      }
    }
  }
  t("créneaux V3 = fenêtres V2 (début et coefficient) pour chaque spot V2, 3 dates, 7 ports de guide", compares >= 190 && ecarts.length === 0, `${compares} comparaisons ; ${ecarts.slice(0, 3).join(" | ")}`);
  const cand = lire("meinga");
  const { registre } = await import("../scripts/ports-maree-v3.mjs");
  t("data/maree/ports.json à jour (30 ports des sept guides, sans conflit)", JSON.stringify(await registre(), null, 1) + "\n" === fs.readFileSync(path.join(racine, "data/maree/ports.json"), "utf8") && Object.keys(R.ports).length === 30);
  t("REC-09 : candidate sans fenêtre documentée → aucun créneau, raison écrite", cand && creneauxDuJour(cand, "2026-12-10", R).creneaux.length === 0 && /aucune fenêtre/.test(creneauxDuJour(cand, "2026-12-10", R).raison));
  const ab = creneauxDuJour(lire("aberbenoit"), "2026-12-10", R);
  t("créneaux : port de la fiche, lumière au poste, nuit dite", ab.port?.cle === "aberwrach" && ab.creneaux.every((c) => c.lumiere && typeof c.nuit === "boolean" && c.mois === 12));
}

// ——— Météo d'un créneau (src/bord/v3/meteo.js) depuis des réponses Open-Meteo ———
{
  const t0 = Date.UTC(2026, 6, 15, 4) / 1000, heures = [0, 1, 2, 3, 4].map((h) => t0 + h * 3600);
  const rep = (lat, lon, h) => ({ latitude: lat, longitude: lon, hourly: { time: heures, ...h } });
  const principal = rep(48.5, -4.6, { wind_speed_10m: [6, 6, 7, 7, 6], wind_gusts_10m: [8, 9, 10.9, 9, 8], wind_direction_10m: [350, 10, 350, 10, 0], cloud_cover: [90, 90, 90, 90, 90] });
  const second = rep(48.5, -4.6, { wind_speed_10m: [9, 9, 9, 9, 9], wind_gusts_10m: [10, 10, 10, 10, 10], wind_direction_10m: [90, 90, 90, 90, 90] });
  const marine = rep(48.55, -4.6, { wave_height: [0.8, 0.9, 1.0, 0.9, 0.8], sea_surface_temperature: [16, 16, 16, 16, 16] });
  const poste = { lat: 48.5, lon: -4.6 }, recupereLe = Date.UTC(2026, 6, 15, 3);
  const S = serieOpenMeteo({ principal, second, marine, poste, recupereLe });
  const m = meteoCreneau(S, Date.UTC(2026, 6, 15, 4), Date.UTC(2026, 6, 15, 7), Date.UTC(2026, 6, 15, 5), M.forceBeaufort);
  t("météo : vent moyen du créneau, direction en moyenne vectorielle (350° et 10° → nord)", Math.abs(m.ventMs - 6.5) < 1e-9 && (m.directionDeg < 1 || m.directionDeg > 359), `${m.ventMs} ${m.directionDeg}`);
  t("météo : rafales heure par heure, deux modèles (D6-14)", m.rafalesMs.length === 4 && m.rafalesMsAutre.length === 4 && securite(C({ ...m, prevision: m.prevision })).raisons.some((r) => r.regle === "vent" && /force 6/.test(r.texte)));
  t("météo : accord des modèles (force 4 contre 5, est contre nord)", m.accord.ecartBeaufort === 1 && m.accord.ecartSecteurs === 4 && m.accord.force === 4);
  t("météo : maille de vagues à 5,6 km → houle connue ; eau connue avec sa maille", m.houleConnue === true && Math.abs(m.eauC - 16) < 1e-9 && m.eauMailleKm < 6);
  t("météo : âge mesuré depuis la récupération (120 min), créneau couvert", m.prevision.ageMin === 120 && m.prevision.couvreCreneau === true);
  const loin = meteoCreneau(serieOpenMeteo({ principal, marine: rep(48.75, -4.6, { wave_height: [1, 1, 1, 1, 1] }), poste, recupereLe }), Date.UTC(2026, 6, 15, 4), Date.UTC(2026, 6, 15, 7), Date.UTC(2026, 6, 15, 5), M.forceBeaufort);
  t("météo : maille de vagues à plus de 15 km → houle inconnue, jamais remplacée", loin.houleConnue === false && loin.houleM === null);
  t("météo : sans second modèle → accord inconnu (Confiance : un seul modèle)", loin.accord.ecartBeaufort === null && loin.rafalesMsAutre === undefined);
  const trou = rep(48.5, -4.6, { wind_speed_10m: [6, null, 7, 7, 6], wind_gusts_10m: [8, 9, null, 9, 8], wind_direction_10m: [0, 0, 0, 0, 0] });
  const mt = meteoCreneau(serieOpenMeteo({ principal: trou, poste, recupereLe }), Date.UTC(2026, 6, 15, 4), Date.UTC(2026, 6, 15, 7), Date.UTC(2026, 6, 15, 5), M.forceBeaufort);
  t("météo : une heure sans vent → vent inconnu, créneau non couvert → « à vérifier » (PT9-01)", mt.ventMs === null && mt.prevision.couvreCreneau === false && M.evaluerCreneau(C({ ...mt, houleConnue: true, houleM: [0.5] })).securite.etat === "INSUFFICIENT_DATA");
  const vieux = meteoCreneau(S, Date.UTC(2026, 6, 15, 4), Date.UTC(2026, 6, 15, 7), recupereLe + 13 * 36e5, M.forceBeaufort);
  t("météo : prévision récupérée il y a 13 h → sécurité « à vérifier » (PT9-01)", vieux.prevision.ageMin === 780 && M.evaluerCreneau(C({ ...vieux })).securite.raisons.some((r) => /trop ancienne/.test(r.texte)));
  t("rafales connues en partie : la plus forte compte aussi (jamais moins prudent que vent moyen + 1)", forceSecurite({ rafalesMs: [12, null], ventMs: 5 }).force === 6);
}

// ——— Corrections du contrôle du 16 déc. 2026 (CT-01, CT-02, CT-03, CT-20) : chaque contrôle échoue sans la correction ———
{
  const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), R = JSON.parse(fs.readFileSync(path.join(racine, "data/maree/ports.json"), "utf8"));
  const dossier = path.join(racine, "data/spots/fiches"), brute = (id) => JSON.parse(fs.readFileSync(path.join(dossier, `${id}.json`), "utf8"));
  // Série horaire autour d'un jour ; `f(heure UTC en ms)` donne les valeurs d'une heure pour chaque modèle.
  const serieDe = (poste, jour, f, n = 72) => { const d = Date.parse(`${jour}T00:00:00Z`) - 24 * 36e5, h = Array.from({ length: n }, (_, i) => d + i * 36e5);
    const rep = (k) => ({ latitude: poste.lat, longitude: poste.lon, hourly: { time: h.map((x) => x / 1000), ...Object.fromEntries(["wind_speed_10m", "wind_gusts_10m", "wind_direction_10m", "cloud_cover"].map((c, j) => [c, h.map((x) => f(x)[k]?.[j] ?? null)])) } });
    return serieOpenMeteo({ principal: rep("a"), second: rep("b"), marine: { latitude: poste.lat, longitude: poste.lon, hourly: { time: h.map((x) => x / 1000), wave_height: h.map(() => 0.3), sea_surface_temperature: h.map(() => 13) } }, poste, recupereLe: d }); };
  const calme = [4, 6, 315, 20];

  // CT-01 : la nuit compte dès qu'elle touche le créneau, sur tous les postes engagés, toute l'année.
  const din = lireFiche(brute("dinan")), cd = creneauxDuJour(din, "2026-03-27", R).creneaux.find((c) => M.fmt(c.debutDec) === "18:27");
  t("SEC-04 : Dinan, 27 mars 2026, 18:27–21:27 : 1 h 15 de nuit vue, même si elle n'est pas la plus longue part (CT-01)", cd?.nuit === true && cd.lumiere !== "nuit", JSON.stringify(cd));
  const jn = M.evaluerJournee(din, "2026-03-27", { registre: R, serie: serieDe(din, "2026-03-27", () => ({ a: calme, b: calme })), maintenantMs: Date.parse("2026-03-27T00:00:00Z"), trajetMin: 20 });
  t("SEC-04 : ce créneau est « non recommandé » sur ce poste engagé (CT-01)", din.engagement === 3 && jn.creneaux.find((c) => c.creneau.startsWith("18:27"))?.ev.securite.raisons.some((r) => r.regle === "nuit" && r.etat === "DANGER"));
  const engages = fs.readdirSync(dossier).map((f) => lireFiche(JSON.parse(fs.readFileSync(path.join(dossier, f), "utf8")))).filter((s) => s.engagement === 3 && s.fenetres.length);
  let oublis = 0, vus = 0;
  for (const s of engages) for (let j = 0; j < 365; j += 7) { const d = new Date(Date.UTC(2026, 0, 1 + j)).toISOString().slice(0, 10), sol = heuresSoleil(d, s.lat, s.lon);
    for (const c of creneauxDuJour(s, d, R).creneaux) { vus++; const pas = Array.from({ length: 200 }, (_, k) => c.debutDec + ((c.finDec - c.debutDec) * (k + 0.5)) / 200), deNuit = pas.some((x) => { const h = ((x % 24) + 24) % 24; return h < sol.dawn || h > sol.dusk; }); if (deNuit && c.nuit !== true) oublis++; } }
  t("SEC-04 : aucune minute de nuit oubliée sur un poste engagé, une semaine sur l'année (CT-01)", vus > 800 && oublis === 0, `${oublis} sur ${vus}`);

  // CT-03 : les heures qui encadrent le créneau sont lues.
  const P = { lat: 48.5, lon: -4.6 }, a10 = Date.UTC(2026, 6, 15, 10), S3 = serieDe(P, "2026-07-15", (x) => ({ a: x === a10 ? [6, 15, 315, 20] : calme, b: calme }));
  const m3 = (d, f) => meteoCreneau(S3, Date.UTC(2026, 6, 15, ...d), Date.UTC(2026, 6, 15, ...f), Date.UTC(2026, 6, 15, 5), M.forceBeaufort);
  t("T-MOT-13 : de 8 h 10 à 9 h 50, la rafale de 10 h (maximum de l'heure qui précède) est lue → « non recommandé » (CT-03)", securite(C({ ...m3([8, 10], [9, 50]) })).raisons.some((r) => r.regle === "vent" && r.etat === "DANGER"));
  t("T-MOT-13 : un créneau terminé à 9 h pile ne prend pas la rafale de 10 h", !securite(C({ ...m3([8, 10], [9, 0]) })).raisons.some((r) => r.regle === "vent"));
  const S3b = serieDe(P, "2026-07-15", (x) => ({ a: x === a10 ? null : calme, b: null }));
  t("T-MOT-17 : heure de fin sans prévision → créneau non couvert (CT-03)", meteoCreneau(S3b, Date.UTC(2026, 6, 15, 8, 10), Date.UTC(2026, 6, 15, 9, 50), Date.UTC(2026, 6, 15, 5), M.forceBeaufort).prevision.couvreCreneau === false);
  const S3c = serieDe(P, "2026-07-15", (x) => ({ a: [x === a10 ? 9 : 4, null, 315, 20], b: [4, null, 315, 20] }));
  t("T-MOT-14 : rafales inconnues : le vent moyen + 1 se lit à la pire heure du créneau, pas sur sa moyenne (CT-03)", securite(C({ ...meteoCreneau(S3c, Date.UTC(2026, 6, 15, 8), Date.UTC(2026, 6, 15, 10), Date.UTC(2026, 6, 15, 5), M.forceBeaufort) })).raisons.some((r) => r.regle === "vent" && /force 6 \(vent moyen \+ 1\)/.test(r.texte)));

  // CT-02 : sécurité de l'heure affichée.
  const heureDe = (h, f) => M.securiteHeure(din, { ms: Date.UTC(2026, 6, 15, h - 2), dateISO: "2026-07-15", heure: h, registre: R, maintenantMs: Date.UTC(2026, 6, 15, 5), serie: serieDe(din, "2026-07-15", f) });
  const tempete = (x) => ({ a: x >= Date.UTC(2026, 6, 15, 14) ? [15, 24, 315, 20] : calme, b: calme });
  t("AC-P5-01 : sécurité d'une heure : 47 nœuds de rafales à 16 h → « Non recommandé » ; 9 h reste sans alerte de vent (CT-02)", heureDe(16, tempete).libelle === "Non recommandé" && !heureDe(9, tempete).raisons.some((r) => r.regle === "vent"));
  t("AC-P5-01 : sécurité d'une heure : nuit sur un poste engagé → « Non recommandé » ; sans météo → jamais « aucune alerte » (CT-02)", heureDe(2, () => ({ a: calme, b: calme })).raisons.some((r) => r.regle === "nuit" && r.etat === "DANGER")
    && !["SAFE"].includes(M.securiteHeure(din, { ms: Date.UTC(2026, 6, 15, 8), dateISO: "2026-07-15", heure: 10, registre: R, maintenantMs: 0, serie: null }).etat));

  // CT-20 : relais par ECMWF, lune, accès fermé, azimut.
  const S20 = serieDe(P, "2026-07-15", (x) => ({ a: x < Date.UTC(2026, 6, 15, 9) ? calme : null, b: [9, 12, 90, 55] }));
  const avant = meteoCreneau(S20, Date.UTC(2026, 6, 15, 6), Date.UTC(2026, 6, 15, 8), Date.UTC(2026, 6, 15, 5), M.forceBeaufort), apres = meteoCreneau(S20, Date.UTC(2026, 6, 15, 10), Date.UTC(2026, 6, 15, 12), Date.UTC(2026, 6, 15, 5), M.forceBeaufort);
  t("AP-04 : AROME s'arrête → ECMWF prend le relais heure par heure, et la Confiance dit « un seul modèle » (CT-20)", apres.ventMs === 9 && apres.prevision.couvreCreneau === true && apres.nebulositePct === 55 && apres.accord.ecartBeaufort === null && avant.ventMs === 4 && avant.accord.ecartBeaufort === 2);
  const aCheval = meteoCreneau(S20, Date.UTC(2026, 6, 15, 7), Date.UTC(2026, 6, 15, 10), Date.UTC(2026, 6, 15, 5), M.forceBeaufort);
  t("AP-10 : créneau à cheval sur le relais : la plus forte rafale des deux modèles reste lue (CT-20)", forceSecurite(aCheval).force === 6 && aCheval.accord.ecartBeaufort === null);
  // CT-32 : une rafale ou un vent connus d'AROME ne disparaissent pas quand ECMWF reprend l'heure.
  const etatDe = (f) => { const S = serieDe(P, "2026-07-15", f); return securite(C({ ...meteoCreneau(S, Date.UTC(2026, 6, 15, 10), Date.UTC(2026, 6, 15, 12), Date.UTC(2026, 6, 15, 5), M.forceBeaufort) })); };
  t("SEC-01, AP-10 : AROME donne 20 m/s de rafale sans vent moyen, puis sans direction ; ECMWF est calme → « Non recommandé » (CT-32)", [[null, 20, 315, 20], [4, 20, null, 20]].every((a) => etatDe(() => ({ a, b: calme })).etat === "DANGER")
    && etatDe((x) => ({ a: x === Date.UTC(2026, 6, 15, 11) ? [null, 20, null, null] : calme, b: calme })).etat === "DANGER", JSON.stringify(etatDe(() => ({ a: [null, 20, 315, 20], b: calme })).raisons));
  t("SEC-01, AP-10 : vent moyen AROME de 14 m/s sans direction ni rafale, ECMWF calme → « Non recommandé » ; ECMWF plus fort l'emporte aussi (CT-32)", etatDe(() => ({ a: [14, null, null, 20], b: [4, null, 315, 20] })).etat === "DANGER" && etatDe(() => ({ a: [null, 6, 315, 20], b: [4, 20, 315, 20] })).etat === "DANGER");
  // Relecture du 17 déc. au soir : vent AROME fort sans rafale, rafale ECMWF calme ; puis 4 000 créneaux au hasard, heures et modèles troués.
  t("SEC-01 : vent moyen AROME de 18 m/s sans direction ni rafale, rafale ECMWF de 6 m/s : la rafale calme ne cache pas le vent (CT-32)", etatDe(() => ({ a: [18, null, null, 20], b: [4, 6, 300, 20] })).etat === "DANGER" && etatDe(() => ({ a: [11, null, null, 20], b: [4, 6, 300, 20] })).etat === "DANGER" && etatDe(() => ({ a: [4, 6, 300, 20], b: [4, 6, 300, 20] })).etat !== "DANGER");
  { let g = 7; const al = () => { g = (g * 16807) % 2147483647; return g / 2147483647; }, trou = (/** @type {number} */ v) => (al() < 0.35 ? null : v); let tus = 0, forts = 0; const h0 = Date.UTC(2026, 6, 15, 10);
    for (let k = 0; k < 4000; k++) { const H = new Map([-1, 0, 1, 2, 3].map((i) => [h0 + i * 36e5, { a: [trou(al() * 22), trou(al() * 26), trou(al() * 360), 20], b: [trou(al() * 22), trou(al() * 26), trou(al() * 360), 20] }])), r = etatDe((x) => H.get(x) ?? { a: calme, b: calme });
      const dur = [0, 1, 2].some((i) => { const x = /** @type {any} */ (H.get(h0 + i * 36e5)); return [...x.a.slice(0, 2), ...x.b.slice(0, 2)].some((v) => v != null && (M.forceBeaufort(v) ?? 0) >= 6); }); if (dur) { forts++; if (r.etat !== "DANGER") tus++; } }
    t("SEC-01, AP-10 : au hasard : tout vent ou toute rafale de force 6 reçus, à une heure lue, donnent « Non recommandé » (CT-32)", forts > 2000 && tus === 0, `${tus} sur ${forts}`); }
  t("AC-P5-02 : coefficient juste sous la plage utile, encore bien noté : « un peu sous » ; loin dessous : « sous » (CT-50)", (() => { const r = (c) => M.favorabilite({ ...C({}), coef: c, plageCoef: { valeur: [30, 60, 90, 110], statut: "INFÉRÉ" } }).criteres.find((x) => x.cle === "coef").raison; return /, un peu sous la plage utile/.test(r(55)) && /\d, sous la plage utile/.test(r(35)) && /, un peu au-dessus de la/.test(r(93)) && /, dans la/.test(r(70)); })());
  t("T-MOT-19 : lune levée et éclairée à plus de 75 %, ciel clair → domaine à 70 ; ciel couvert → aucun effet (CT-20)", ev({ lumiere: "nuit", luneVisible: true, nebulositePct: 10 }).confiance.dims.domaine === 70 && ev({ lumiere: "nuit", luneVisible: true, nebulositePct: 60 }).confiance.dims.domaine !== 70);
  const pleine = Date.UTC(2026, 11, 24, 1, 28), neuve = Date.UTC(2026, 11, 9, 0, 52);
  t("T-MOT-19 : lune calculée : pleine lune du 24 déc. 2026 haute la nuit, sous l'horizon à midi ; nouvelle lune du 9 déc. éteinte", lune(pleine).eclairee > 0.98 && hauteurLune(pleine, 48.4, -4.5) > 55 && hauteurLune(pleine + 11 * 36e5, 48.4, -4.5) < 0 && lune(neuve).eclairee < 0.02);
  const nuitPleine = engages.flatMap((s) => creneauxDuJour(s, "2026-12-23", R).creneaux), nuitNeuve = engages.flatMap((s) => creneauxDuJour(s, "2026-12-09", R).creneaux);
  t("T-MOT-19 : la lune visible arrive au moteur depuis les créneaux (CT-20)", nuitPleine.some((c) => c.luneVisible) && nuitNeuve.length > 0 && nuitNeuve.every((c) => !c.luneVisible));
  const ab = brute("aberbenoit"), avecAz = lireFiche({ ...ab, environment: { ...ab.environment, azimut_cote_deg: { statut: "INFÉRÉ", origine: "v3", valeur: 315, sources: ["src-essai"], verifie_le: "2026-12-17", texte: "essai" } } });
  const sansSource = { statut: "INFÉRÉ", origine: "v3", valeur: 315, verifie_le: "2026-12-17", texte: "essai" };
  t("T-MOT-16 : azimut de la côte lu dans la fiche ; sans source, jamais lu ; absent, note inchangée (CT-20)", avecAz.azimutCoteDeg === 315 && lireFiche({ ...ab, environment: { ...ab.environment, azimut_cote_deg: sansSource } }).azimutCoteDeg === null && lireFiche(ab).azimutCoteDeg === null);
  const schema = new Ajv({ strict: false, allErrors: true }).compile(JSON.parse(fs.readFileSync(path.join(racine, "data/schema/spot-v3.schema.json"), "utf8")));
  const valide = (az) => schema({ ...ab, environment: { ...ab.environment, azimut_cote_deg: az } });
  t("T-MOT-16 : le schéma des fiches accepte un azimut sourcé et refuse un azimut sans source ou hors de 0 à 360 (CT-20)", valide({ ...sansSource, sources: ["src-essai"] }) === true && valide(sansSource) === false && valide({ ...sansSource, sources: ["src-essai"], valeur: 400 }) === false);
  const ferme = lireFiche({ ...ab, access: { ...ab.access, restrictions: { statut: "VÉRIFIÉ", origine: "v3", sources: ["src-essai"], verifie_le: "2026-12-17", texte: "essai", valeur: { fermetures: [{ du: "12-15", au: "01-31" }] } } } });
  const jf = (s, d) => classer([M.evaluerJournee(s, d, { registre: R, serie: null, maintenantMs: Date.parse(`${d}T00:00:00Z`), trajetMin: 20, trajetVerifie: true }).resume]);
  t("02 § 4 : accès fermé ce jour-là → exclu avec sa raison ; ouvert hors de la période, Nouvel An compris (CT-20)", accesFermeLe(ferme, "2027-01-02") && !accesFermeLe(ferme, "2026-12-14") && jf(ferme, "2026-12-20").exclus[0]?.raison === "accès fermé" && jf(ferme, "2026-07-15").exclus.length === 0);
}

// ——— Journée complète d'un spot réel (fiche + marée + météo) ———
{
  const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const registre = JSON.parse(fs.readFileSync(path.join(racine, "data/maree/ports.json"), "utf8"));
  const lire = (id) => lireFiche(JSON.parse(fs.readFileSync(path.join(racine, "data/spots/fiches", `${id}.json`), "utf8")));
  const ab = lire("aberbenoit");
  const heures = Array.from({ length: 48 }, (_, h) => Date.UTC(2026, 6, 14, 12) / 1000 + h * 3600);
  const plat = (v) => heures.map(() => v);
  const rep = (h) => ({ latitude: ab.lat, longitude: ab.lon, hourly: { time: heures, ...h } });
  const serie = serieOpenMeteo({ principal: rep({ wind_speed_10m: plat(4), wind_gusts_10m: plat(6), wind_direction_10m: plat(315), cloud_cover: plat(20) }),
    second: rep({ wind_speed_10m: plat(4.2), wind_gusts_10m: plat(6.5), wind_direction_10m: plat(310) }), marine: rep({ wave_height: plat(0.6), sea_surface_temperature: plat(16.5) }),
    poste: ab, recupereLe: Date.UTC(2026, 6, 14, 20) });
  const j = M.evaluerJournee(ab, "2026-07-15", { registre, serie, maintenantMs: Date.UTC(2026, 6, 14, 21), trajetMin: 20, trajetVerifie: true });
  t("journée : créneaux de la fiche évalués, chacun avec sa sécurité, sa note et sa Confiance", j.creneaux.length >= 3 && j.creneaux.every(({ ev }) => ev.securite && ev.favorabilite && ev.confiance), String(j.creneaux.length));
  t("journée : notes complètes par beau temps (marée, lumière, vent de mer, eau connue)", j.creneaux.every(({ ev }) => ev.favorabilite.publication === "nombre"), j.creneaux.map(({ ev }) => ev.favorabilite.publication).join());
  t("journée : fiche actuelle → « à vérifier », raison de marée nommée (AP-09 (a), D6-21)", j.resume.aVerifier === true && j.resume.securite === "INSUFFICIENT_DATA" && j.resume.lacunes.some((l) => /marée/.test(l)), j.resume.lacunes.join(" ; "));
  t("journée : horaires du créneau au format HH:MM–HH:MM (REC-09)", /^\d\d:\d\d–\d\d:\d\d$/.test(j.resume.fenetre || ""), String(j.resume.fenetre));
  const c = M.evaluerJournee(lire("meinga"), "2026-07-15", { registre, serie, maintenantMs: Date.UTC(2026, 6, 14, 21), trajetMin: 20 });
  t("journée : candidate sans fenêtre → « Fenêtre non déterminable » et sa raison, jamais classée", c.creneaux.length === 0 && c.resume.aVerifier === true && /Fenêtre non déterminable/.test(c.resume.lacunes[0]));
  const sans = M.evaluerJournee(ab, "2026-07-15", { registre, serie: null, maintenantMs: Date.UTC(2026, 6, 14, 21), trajetMin: 20 });
  t("journée : hors ligne sans prévision → aucune note en nombre, sécurité « à vérifier »", sans.creneaux.every(({ ev }) => ev.favorabilite.publication !== "nombre" && ev.securite.etat !== "SAFE"));
}

// ——— PF-35 : le bar seul en BORD ———
{
  const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "../src/bord/v3");
  const code = fs.readdirSync(dir).map((f) => fs.readFileSync(path.join(dir, f), "utf8")).join("\n");
  t("PF-35 : le moteur BORD V3 ne connaît que le bar (aucune autre espèce dans src/bord/v3)", !/lieu jaune|lieu noir|maquereau|vieille|saint-pierre|dorade|daurade|pollachius|scomber|labrus|zeus faber/i.test(code));
}

// ——— T-MOT-09 : les 24 scénarios de la phase 6 sur le moteur intégré, avec les vraies fiches (data/moteur-bord/scenarios.json) ———
// Mêmes situations ; la propriété attendue est celle de la phase 6, sauf là où une décision de Félix postérieure l'a changée :
// elle est alors écrite avec sa décision. Les rafales suivent le vent du scénario (la V3 lit la sécurité sur elles).
{
  const dossier = fileURLToPath(new URL("../data/spots/fiches/", import.meta.url)), F = JSON.parse(fs.readFileSync(fileURLToPath(new URL("../data/moteur-bord/scenarios.json", import.meta.url)), "utf8"));
  const MS = [0.1, 1, 2.5, 4.5, 6.7, 9.4, 12.3, 15.5, 19]; // milieu de chaque force de Beaufort
  const jouer = (sc, plus = {}) => {
    const s = lireFiche(JSON.parse(fs.readFileSync(path.join(dossier, `${sc.spot}.json`), "utf8"))), o = { ...F.defaut, ...sc.entree, ...plus }, fx = entreesFiche(s);
    const forces = o.windKnown ? o.wind_force_heures ?? [o.wind_force] : null, ms = forces?.map((f) => MS[f]) ?? null, moyen = ms ? ms.reduce((a, b) => a + b, 0) / ms.length : null;
    const dir = ((s.exposes[0] ?? 0) + (o.wind_dir === "dos" ? 180 : 0)) % 360, autre = o.wind_force_alt != null ? [MS[o.wind_force_alt]] : undefined;
    const c = { ...fx, mois: o.month, eauC: o.sst, eauMailleKm: o.sst == null ? null : 5, fenetre: o.priority, coef: o.coeff, lumiere: o.band, nuit: o.band === "nuit", ventMs: moyen, directionDeg: o.windKnown ? dir : null, directionConnue: o.windKnown, rafalesMs: ms, rafalesMsAutre: autre, ventMsAutre: autre,
      houleConnue: o.houleKnown, houleM: o.houleKnown ? [o.houle] : null, consignesActives: o.coeff >= 95 ? s.consignes : [], prevision: { ageMin: 60, couvreCreneau: o.windKnown }, vigilance: { lue: false }, accord: { ecartBeaufort: 0, ecartSecteurs: 0 }, joursAvant: 0,
      ...(o.regimeDEssai ? { regime: o.regimeDEssai } : {}), ...("engagement" in o ? { engagement: o.engagement } : {}), ...(o.supposeDocumente ? { isolement: false, engagement: fx.engagement ?? 1, houleMaxM: fx.houleMaxM ?? 1.5, fermetureOfficielle: false } : {}), ...(o.pertinence ? { pertinence: o.pertinence, boite: o.boite } : {}) };
    return M.evaluerCreneau(c);
  };
  const S = Object.fromEntries(F.scenarios.map((x) => [x.id, x])), R = Object.fromEntries(F.scenarios.map((x) => [x.id, jouer(x)]));
  // S02 : la fiche de Moulin Mer ne dit pas « rade » (le secteur du guide n'est pas repris, fiche.js) : le moteur la lit comme
  // une côte rocheuse. La propriété de la règle est éprouvée avec l'abri posé ; l'écart de lecture est contrôlé à part.
  const S02abri = jouer(S.S02, { regimeDEssai: "abri" });
  const note = (e) => e.favorabilite.bas, P = (e) => e.favorabilite.presence.bas, pts = (e, k) => e.favorabilite.criteres.find((x) => x.cle === k).pts, etat = (e) => e.securite.etat, interdit = (e) => etat(e) === "DANGER" || etat(e) === "BLOCKED";
  const mois = S.S16.entree.mois.map((m, i) => jouer({ ...S.S16, entree: {} }, { month: m, sst: S.S16.entree.eaux[i] }));
  const somme = (e) => e.favorabilite.criteres.reduce((a, x) => a + (x.pts ?? 0), 0);
  const tenue = {
    S01: note(R.S01) <= 50 && somme(R.S01) >= 90, S02: P(S02abri) > P(R.S01) && P(R.S02) === P(R.S01), S03: note(R.S03) >= 75, S04: note(R.S04) > note(R.S01) && note(R.S04) < note(R.S03),
    S05: P(R.S05) === P(R.S03) && R.S05.confiance.score <= R.S03.confiance.score, // PT9-07 (Félix, 4 déc. 2026) : plus de pénalité d'eau chaude, la Confiance baisse
    S06: P(R.S06) === 0.3, S07: note(R.S03) - note(R.S07) >= 9,
    S08: pts(R.S08, "coef") === 0 && (R.S08.favorabilite.horsPlage ? R.S08.favorabilite.publication === "aucune" : note(R.S08) >= 65), // AP-05 : plage vérifiée, poste non noté
    S09: pts(R.S09, "vent") === null && R.S09.favorabilite.publication !== "nombre", S10: pts(R.S10, "vent") === null && etat(R.S10) !== "SAFE",
    S11: note(R.S11) <= note(jouer(S.S11, { sst: S.S11.eauReelle })) && R.S11.favorabilite.publication !== "nombre", // D6-03 : l'eau inconnue ne remonte plus la note
    S12: interdit(R.S12) && etat(R.S21) === "SAFE", S13: interdit(R.S13), // vent V3 (Félix, 2 déc. 2026) : non recommandé dès force 6, au pire moment et sur le plus fort des deux modèles
    S14: etat(R.S14) !== "SAFE", S15: interdit(R.S15) && R.S15.affichage === "non recommandé" && classer([{ id: "S15", securite: etat(R.S15), aVerifier: false, accesFerme: false, favLargeur: 0, trajetMin: 10, trajetVerifie: true, fav: 90 }]).top.length === 0,
    S16: mois.map((e) => [P(e), note(e)]).sort((a, b) => a[0] - b[0]).every((x, i, a) => i === 0 || x[1] >= a[i - 1][1]), S17: note(R.S03) > note(R.S17),
    S18: JSON.stringify(jouer(S.S18, { pertinence: 90, boite: ["shad"] })) === JSON.stringify(R.S18), S19: etat(R.S19) === "INSUFFICIENT_DATA",
    S20: pts(R.S20, "vent") === null && etat(R.S20) !== "SAFE", S21: R.S21.securite.libelle === "Aucune alerte connue" && R.S21.securite.prudences.length === 0,
    S22: etat(R.S22) === "SAFE" && R.S22.securite.prudences.length >= 1, S23: etat(R.S23) === "INSUFFICIENT_DATA" && etat(R.S21) === "SAFE", S24: etat(R.S24) !== "SAFE",
  };
  for (const x of F.scenarios) t(`T-MOT-09 ${x.id} : ${x.titre}`, tenue[x.id] === true, JSON.stringify({ etat: etat(R[x.id]), raisons: R[x.id].securite.raisons.map((q) => q.texte), prud: R[x.id].securite.prudences.length, f: [note(R[x.id]), R[x.id].favorabilite.haut, R[x.id].favorabilite.publication], p: P(R[x.id]) }));
  t("T-MOT-09 : 24 scénarios, tous joués", F.scenarios.length === 24 && Object.keys(tenue).length === 24);
  // Type de côte (régime) : même lecture que la V2 pour ses 66 spots, rade comprise ; six postes de rade restent « côte
  // ouverte » et ne sont abrités que de la houle (Félix, 17 déc. 2026, 10 h 14) : la liste est exacte, elle ne peut ni s'allonger ni raccourcir sans que ce test le dise.
  const v2 = /** @type {Record<string, string>} */ ({});
  for (const g of ["audierne", "carantec", "concarneau", "crozon", "logonna", "pirou", "plouguerneau"]) {
    const m = await import(`../data/sites/${g}.config.js`), SITE = m.SITE ?? m.default?.SITE ?? m.default;
    for (const s of m.SPOTS ?? m.default?.SPOTS ?? SITE.spots) { const ty = String(s.type ?? "").toUpperCase(); v2[s.id] = s.regime ?? (SITE.zones?.[s.zone]?.sea === "rade" || /HAVRE|RIA|ESTUAIRE|EMBOUCHURE/.test(ty) ? "abri" : /PLAGE|ESTRAN SABLEUX|POINTE SABLEUSE/.test(ty) ? "plage" : "roche"); }
  }
  const lus = fs.readdirSync(dossier).map((f) => lireFiche(JSON.parse(fs.readFileSync(path.join(dossier, f), "utf8")))), ecarts = lus.filter((s) => v2[s.id] && v2[s.id] !== s.regime).map((s) => s.id).sort();
  t("T-MOT-09 : type de côte des 66 spots V2 : celui de la V2, sauf les six postes de rade tranchés par Félix (17 déc. 2026, 10 h 14)", Object.keys(v2).length === 66 && lus.filter((s) => v2[s.id]).length === 66 && ecarts.join() === "armorique,barnenez,bendy,lauberlach,moulinmer,terenez", ecarts.join());
  t("T-MOT-09 : abrités de la houle : ces six postes, et eux seuls (Félix, 17 déc. 2026, 10 h 14)", lus.filter((s) => s.abriHoule).map((s) => s.id).sort().join() === "armorique,barnenez,bendy,lauberlach,moulinmer,terenez");
  { const s = /** @type {any} */ (lus.find((x) => x.id === "terenez")), o = { ...entreesFiche(s), ventMs: 4, directionDeg: 315, directionConnue: true, houleM: null, houleConnue: false }, sans = { ...o, abriHoule: false };
    t("T-MOT-09 : houle inconnue : le critère vent et mer est noté sur ces postes, la sécurité reste exactement celle de la côte ouverte", critereVent(o).pts !== null && critereVent(sans).pts === null && JSON.stringify(securite(o)) === JSON.stringify(securite(sans)) && securite(o).etat !== "SAFE" && securite(o).raisons.some((r) => r.regle === "houle"));
    t("T-MOT-09 : saison, eau et tableau du vent : ceux de la côte ouverte", s.regime === "roche" && JSON.stringify(presence({ mois: 1, regime: s.regime, eauC: 8 })) === JSON.stringify(presence({ mois: 1, regime: "roche", eauC: 8 })) && JSON.stringify(critereVent({ ...o, houleConnue: true })) === JSON.stringify(critereVent({ ...sans, houleConnue: true }))); }
  const type = (/** @type {string} */ x) => regimeDuType(x);
  t("T-MOT-09 : le type se lit avant le lieu, par mots entiers", type("POINTE ROCHEUSE / FALAISE — Éperon entre deux plages") === "roche" && type("POINTE SABLEUSE / VEINE — confluence du havre") === "plage" && type("plage et pointe du sud de Belle-Île (Locmaria)") === "plage" && type("pointe rocheuse au bord de la plage du Saussaye") === "roche"
    && type("plage et roches de la côte océane") === "plage" && type("goulet de la ria d'Étel") === "abri" && type("RIA / BAIE DE DAOULAS — Port") === "abri" && type("Estuaire, ria ou havre") === "abri" && type("") === "roche");
  // T-MOT-11 : la même table de saison partout ; la table « nord » étudiée en phase 7 n'est jamais appliquée (AP-03).
  const tables = fs.readdirSync(dossier).filter((f) => f.endsWith(".json")).map((f) => lireFiche(JSON.parse(fs.readFileSync(path.join(dossier, f), "utf8"))));
  t("T-MOT-11 : sur les 123 postes, la présence d'un mois ne dépend que du type de côte, jamais de la latitude", tables.length === 123 && tables.every((s) => Array.from({ length: 12 }, (_, i) => presence({ mois: i + 1, regime: s.regime, eauC: 16, lat: s.lat, lon: s.lon }).haut).every((x, i) => x === M.SAISON[s.regime][i])) && Math.max(...tables.map((s) => s.lat)) > 49 && Math.min(...tables.map((s) => s.lat)) < 48);
  t("T-MOT-11 : aucune table nord dans le moteur", !/nord/i.test(fs.readFileSync(fileURLToPath(new URL("../src/bord/v3/favorabilite.js", import.meta.url)), "utf8")) && Object.keys(M.SAISON).join() === "roche,plage,abri");
}

// ——— Marée partagée par les spots d'un port (K-22) : gardée en mémoire, jamais différente du calcul direct. ———
{
  const R = JSON.parse(fs.readFileSync(fileURLToPath(new URL("../data/maree/ports.json", import.meta.url)), "utf8"));
  t("marée gardée en mémoire : égale au calcul direct, port par port, deux lectures de suite", ["2026-12-16", "2026-06-29"].every((d) => Object.keys(R.ports).every((p) => { const x = JSON.stringify(tideDay(d, p, undefined, R.ports)); return JSON.stringify(mareeDuPort(d, p, R)) === x && JSON.stringify(mareeDuPort(d, p, R)) === x; })));
}
// ——— Relecture du 17 déc. 2026 : un danger établi ne s'efface jamais derrière une heure inconnue (AP-10, SEC-01) ———
{
  const E = { engagement: 1, rade: false, houleMaxM: 1.5, houleConnue: true, houleM: [0.5], directionConnue: true, fermetureOfficielle: false, isolement: false, nuit: false, prevision: { ageMin: 10, couvreCreneau: true } };
  const R = (/** @type {any} */ o) => securite({ ...E, ...o }), a = (/** @type {any} */ r, /** @type {string} */ regle, /** @type {string} */ etat) => r.raisons.some((/** @type {any} */ x) => x.regle === regle && x.etat === etat);
  const tempete = R({ ventMs: null, ventHeuresMs: [null, 18, 18], rafalesMs: [null, 28, 28], heures: ["00:00", "01:00", "02:00"] });
  t("SEC-01, AP-10 : première heure absente, tempête aux autres : « non recommandé », avec le signe et l'heure manquante dite", tempete.etat === "DANGER" && tempete.signe && a(tempete, "vent", "INSUFFICIENT_DATA") && /force 10 .*01:00/.test(tempete.raisons[0].texte), JSON.stringify(tempete.raisons));
  t("SEC-01 : second modèle seul en tempête, une heure absente : « non recommandé »", R({ ventMs: null, ventHeuresMs: [null, 4], rafalesMs: [null, 6], ventMsAutre: [null, 18], rafalesMsAutre: [null, 28] }).etat === "DANGER");
  t("AP-10 : rafale absente de toutes les heures connues : vent moyen + 1 aux heures connues", a(R({ ventMs: null, ventHeuresMs: [null, 9], rafalesMs: [null, null] }), "vent", "DANGER"));
  const force5 = R({ ventMs: null, ventHeuresMs: [null, 5], rafalesMs: [null, 9.5] }), calme = R({ ventMs: null, ventHeuresMs: [null, 3], rafalesMs: [null, 4] });
  t("SEC-02 : heure absente, force 5 ou calme aux autres : « à vérifier », jamais au vert", force5.etat === "INSUFFICIENT_DATA" && a(force5, "vent", "CAUTION") && calme.etat === "INSUFFICIENT_DATA" && !calme.signe);
  const mer = R({ ventMs: 3, ventHeuresMs: [3, 3], rafalesMs: [4, 4], houleM: [null, 6], houleConnue: false });
  t("SEC-01 : houle absente une heure, au-dessus du maximum à l'autre : « non recommandé »", mer.etat === "DANGER" && a(mer, "houle", "DANGER") && a(mer, "houle", "INSUFFICIENT_DATA"));
  t("SEC-02 : houle absente une heure, calme à l'autre : « à vérifier »", R({ ventMs: 3, ventHeuresMs: [3, 3], rafalesMs: [4, 4], houleM: [null, 0.5], houleConnue: false }).etat === "INSUFFICIENT_DATA");
}

// Créneaux gardés en mémoire (K-22) : égaux au calcul direct, jamais ceux d'un autre jour ni d'un autre spot.
{
  const { creneauxGardes } = await import("../src/bord/v3/creneaux.js"), R = JSON.parse(fs.readFileSync(fileURLToPath(new URL("../data/maree/ports.json", import.meta.url)), "utf8"));
  const dossier = fileURLToPath(new URL("../data/spots/fiches", import.meta.url)), l = fs.readdirSync(dossier).slice(0, 30).map((f) => lireFiche(JSON.parse(fs.readFileSync(path.join(dossier, f), "utf8"))));
  t("K-22, T-PERF-04 : créneaux gardés : égaux au calcul direct, 30 spots, trois jours, deux lectures", [1, 2].every(() => ["2026-12-17", "2026-10-25", "2026-06-29"].every((d) => l.every((s) => JSON.stringify(creneauxGardes(s, d, R)) === JSON.stringify(creneauxDuJour(s, d, R))))));
}

// ——— Consigne la plus prudente de la fiche (Félix, 17 déc. 2026, 11 h 06) : Kernic, Carteret, Leydé, Trénaouret ———
{
  const R = JSON.parse(fs.readFileSync(fileURLToPath(new URL("../data/maree/ports.json", import.meta.url)), "utf8")), lire = (/** @type {string} */ id) => lireFiche(JSON.parse(fs.readFileSync(fileURLToPath(new URL(`../data/spots/fiches/${id}.json`, import.meta.url)), "utf8")));
  const jours = Array.from({ length: 60 }, (_, k) => new Date(Date.UTC(2026, 11, 17 + k)).toISOString().slice(0, 10)), eau = (/** @type {any} */ x) => x.regle === "courant" && x.etat === "DANGER";
  for (const [id, max] of /** @type {[string, number][]} */ ([["kernic", 95], ["carteret", 90]])) {
    let au = 0, sous = 0, faux = 0; const s = lire(id);
    for (const d of jours) { const coefs = new Map(creneauxDuJour(s, d, R).creneaux.map((c) => [c.debutMs, c.coef])); for (const c of M.evaluerJournee(s, d, { registre: R, serie: null, maintenantMs: Date.parse(`${d}T06:00:00Z`) }).creneaux) { const x = c.ev.securite.raisons.some(eau), k = coefs.get(c.debutMs); if (k == null) continue; if (k > max) { au++; if (!x || c.ev.securite.etat !== "DANGER" && c.ev.securite.etat !== "BLOCKED") faux++; } else { sous++; if (x) faux++; } } }
    t(`SEC-04, T-SEC-01 : ${id} : 60 jours : « Non recommandé » au-dessus du coefficient ${max}, jamais pour ce motif en dessous`, s.coefMaxDur === max && au > 5 && sous > 20 && faux === 0, `${au} au-dessus, ${sous} au plus, ${faux} faux`);
  }
  const calme = { ventMs: 3, ventHeuresMs: [3], rafalesMs: [4], directionConnue: true, houleM: [0.5], houleConnue: true, coef: 60, nuit: false };
  for (const id of ["leyde", "trenaouret"]) { const s = lire(id), e = (/** @type {any} */ o) => M.securite({ ...entreesFiche(s), ...calme, ...o });
    t(`SEC-04, T-SEC-01 : ${id} : poste engagé comme Lostmarc'h : nuit, houle au-dessus de son maximum et houle inconnue « Non recommandé » ; de jour par temps calme, aucun danger`, s.engagement === 3 && lire("lostmarch").engagement === 3 && e({ nuit: true }).etat === "DANGER" && e({ houleM: [(s.houleMaxM ?? 0) + 0.1] }).etat === "DANGER" && e({ houleM: [null], houleConnue: false }).etat === "DANGER" && !e({}).raisons.some((x) => x.etat === "DANGER") && e({}).prudences.some((x) => /poste engagé/.test(x.texte))); }
}

// ——— Poste recouvert à marée haute, ou atteint à basse mer seulement (Félix, 17 déc. 2026, 10 h 30) ———
{
  const { pleineMerPendant } = await import("../src/bord/v3/fiche.js"), R = JSON.parse(fs.readFileSync(fileURLToPath(new URL("../data/maree/ports.json", import.meta.url)), "utf8"));
  const dossier = fileURLToPath(new URL("../data/spots/fiches", import.meta.url)), F = fs.readdirSync(dossier).map((f) => JSON.parse(fs.readFileSync(path.join(dossier, f), "utf8"))), L = F.map(lireFiche);
  const codes = (/** @type {any} */ f) => f.safety.acces_maree?.valeur ?? [], vises = F.filter((f) => ["submersible_a_pleine_mer", "praticable_a_basse_mer_seulement"].some((k) => codes(f).includes(k))).map((f) => f.id);
  t("SEC-04, T-SEC-01 : postes visés : ceux que leur fiche dit recouverts à marée haute ou atteints à basse mer seulement", vises.length === 13 && L.filter((s) => s.pleineMer).map((s) => s.id).join() === vises.join() && ["granville", "penmarch", "capcoz", "terenez"].every((x) => vises.includes(x)), vises.join());
  let avec = 0, faux = 0, cr = 0; const jours = Array.from({ length: 30 }, (_, k) => new Date(Date.UTC(2026, 11, 17 + k)).toISOString().slice(0, 10)), par = /** @type {Record<string, number>} */ ({});
  for (const s of L.filter((x) => x.pleineMer)) for (const d of jours) for (const c of evaluerJ(s, d)) { cr++;
    const pm = [-1, 0, 1].flatMap((k) => tideDay(new Date(Date.parse(`${d}T12:00:00Z`) + k * 864e5).toISOString().slice(0, 10), /** @type {any} */ (portDe(s, R)).cle, undefined, R.ports).events).filter((e) => e.type === "PM" && e.ms >= c.debutMs && e.ms <= c.debutMs + (c.finDec - c.debutDec) * 36e5 && !(s.id === "terenez" && e.coef <= 85));
    const dit = c.ev.securite.raisons.find((r) => r.regle === "isolement" && r.etat === "DANGER"), interdit = c.ev.securite.etat === "DANGER" || c.ev.securite.etat === "BLOCKED";
    if (pm.length) { avec++; par[s.id] = (par[s.id] ?? 0) + 1; if (!dit || !interdit || !c.ev.securite.signe || !/^pleine mer à \d{2}:\d{2}/.test(dit.texte)) faux++; } else if (dit && !s.pleineMer?.coteBasseMer) faux++; }
  function evaluerJ(/** @type {any} */ s, /** @type {string} */ d) { return M.evaluerJournee(s, d, { registre: R, serie: null, maintenantMs: Date.parse(`${d}T06:00:00Z`) }).creneaux; }
  t("SEC-04, T-SEC-01 : 30 jours : chaque créneau qui contient la pleine mer est « Non recommandé », avec son heure et le signe ; aucun autre ne l'est pour ce motif", cr > 300 && avec > 20 && faux === 0, `${avec} sur ${cr} créneaux ; ${JSON.stringify(par)} ; ${faux} faux`);
  const te = /** @type {any} */ (L.find((s) => s.id === "terenez")), gr = /** @type {any} */ (L.find((s) => s.id === "granville")), e = (/** @type {number | null} */ coef) => [{ ms: 1000, coef }];
  t("T-SEC-01 : Térénez : au-dessus du coefficient 85 seulement ; coefficient inconnu : contrainte gardée", pleineMerPendant(te, e(85), 0, 2000) === null && pleineMerPendant(te, e(86), 0, 2000)?.ms === 1000 && pleineMerPendant(te, e(null), 0, 2000) !== null && pleineMerPendant(gr, e(30), 0, 2000) !== null && pleineMerPendant(gr, e(30), 1500, 2000) === null);
  t("T-SEC-01 : la fiche de Térénez cite la source de ce seuil", /inférieur à 85/.test(F.find((f) => f.id === "terenez").safety.acces_maree.source_texte));
  const j = jours.find((d) => tideDay(d, /** @type {any} */ (portDe(gr, R)).cle, undefined, R.ports).events.some((x) => x.type === "PM")) ?? jours[0], pmj = tideDay(j, /** @type {any} */ (portDe(gr, R)).cle, undefined, R.ports).events.find((x) => x.type === "PM"), o = (/** @type {number} */ ms) => ({ ms, dateISO: j, heure: 12, registre: R, serie: null, maintenantMs: ms });
  t("AC-P5-01, T-SEC-01 : onglet Météo : même règle à l'heure affichée", M.securiteHeure(gr, o(Math.floor(pmj.ms / 36e5) * 36e5)).etat === "DANGER" && !M.securiteHeure(gr, o(pmj.ms + 3 * 36e5)).raisons.some((r) => /^pleine mer/.test(r.texte)));
  // Portbail et Régnéville (Félix, 17 déc. 2026, 21 h 13 : « Raccourci la durée des créneaux dans ce cas là ») : chaque minute proposée est recomptée, à part, depuis la marée.
  const ici = { registre: R, serie: null }, plus = (/** @type {string} */ d, /** @type {number} */ k) => new Date(Date.parse(`${d}T12:00:00Z`) + k * 864e5).toISOString().slice(0, 10);
  t("CT-39 : seuls Portbail et Régnéville sont raccourcis à la mi-marée", L.filter((s) => s.pleineMer?.coteBasseMer).map((s) => s.id).join() === "portbail,regneville");
  for (const id of ["portbail", "regneville"]) {
    const s = /** @type {any} */ (L.find((x) => x.id === id)), port = /** @type {any} */ (portDe(s, R)).cle; let garde = 0, coupe = 0, refuse = 0, mal = 0, heures = 0;
    for (const d of Array.from({ length: 60 }, (_, k) => plus("2026-12-17", k))) {
      const ev = [-1, 0, 1].flatMap((k) => tideDay(plus(d, k), port, undefined, R.ports).events), ecart = (/** @type {string} */ type, /** @type {number} */ ms) => Math.min(...ev.filter((e) => e.type === type).map((e) => Math.abs(e.ms - ms))), haut = (/** @type {number} */ ms) => ecart("PM", ms) < ecart("BM", ms) - 6e4;
      for (const c of M.evaluerJournee(s, d, { ...ici, maintenantMs: Date.parse(`${d}T06:00:00Z`) }).creneaux) {
        const danger = c.ev.securite.raisons.some((r) => r.regle === "isolement" && r.etat === "DANGER" && /^pleine mer à \d{2}:\d{2}.*plus proche que la basse mer/.test(r.texte)) && c.ev.securite.signe, minutes = []; for (let x = c.debutMs + 6e4; x < c.finMs - 6e4; x += 3e5) minutes.push(haut(x));
        if (c.raccourci) coupe++; if (danger) { refuse++; if (!minutes.every(Boolean)) mal++; } else { garde++; if (minutes.some(Boolean) || c.finMs - c.debutMs < 45 * 6e4) mal++; }
      }
      for (let h = 0; h < 24; h += 3) { const ms = Date.parse(`${d}T00:00:00Z`) + h * 36e5, x = M.securiteHeure(s, { ms, dateISO: d, heure: h + 1, ...ici, maintenantMs: ms }).raisons.some((r) => /^pleine mer/.test(r.texte)), attendu = haut(ms) || haut(ms + 36e5); if (Math.abs(ecart("PM", ms) - ecart("BM", ms)) > 3e5 && Math.abs(ecart("PM", ms + 36e5) - ecart("BM", ms + 36e5)) > 3e5) { heures++; if (x !== attendu) mal++; } }
    }
    t(`CT-39, SEC-04 : ${id} : 60 jours : aucun créneau gardé ne compte une minute plus proche de la pleine mer ; sans reste, « Non recommandé » avec l'heure ; même règle à l'heure de la Météo`, garde > 100 && coupe > 100 && refuse > 100 && heures > 300 && mal === 0, `${garde} gardés dont ${coupe} raccourcis, ${refuse} refusés, ${heures} heures, ${mal} faux`);
  }
}

// ——— Spot sans créneau : sécurité commune sur la journée entière (Félix, 24 déc. 2026, vers 10 h 40) ———
{
  const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), R = JSON.parse(fs.readFileSync(path.join(racine, "data/maree/ports.json"), "utf8"));
  const loch = lireFiche(JSON.parse(fs.readFileSync(path.join(racine, "data/spots/fiches/anseduloch.json"), "utf8"))), jour = "2026-12-23";
  const serie = (/** @type {(h: number) => number[]} */ f) => { const d = Date.parse(`${jour}T00:00:00Z`) - 24 * 36e5, h = Array.from({ length: 72 }, (_, i) => d + i * 36e5);
    const rep = () => ({ latitude: loch.lat, longitude: loch.lon, hourly: { time: h.map((x) => x / 1000), ...Object.fromEntries(["wind_speed_10m", "wind_gusts_10m", "wind_direction_10m", "cloud_cover"].map((c, j) => [c, h.map((x) => f(x)[j])])) } });
    return serieOpenMeteo({ principal: rep(), second: rep(), marine: { latitude: loch.lat, longitude: loch.lon, hourly: { time: h.map((x) => x / 1000), wave_height: h.map(() => 0.3), sea_surface_temperature: h.map(() => 12) } }, poste: loch, recupereLe: Date.parse(`${jour}T05:00:00Z`) }); };
  const ici = { registre: R, maintenantMs: Date.parse(`${jour}T06:00:00Z`), trajetMin: 30, trajetVerifie: true };
  // Coup de vent à 16 h UTC seulement (17 h à Paris) : la journée entière le voit, même loin de tout créneau.
  const tempete = M.evaluerJournee(loch, jour, { ...ici, serie: serie((x) => (x === Date.parse(`${jour}T16:00:00Z`) ? [16, 25, 250, 90] : [4, 6, 250, 40])) });
  const calme = M.evaluerJournee(loch, jour, { ...ici, serie: serie(() => [4, 6, 250, 40]) });
  const orange = M.evaluerJournee(loch, jour, { ...ici, serie: serie(() => [4, 6, 250, 40]), vigilance: { lue: true, couleur: "orange" } });
  const sans = M.evaluerJournee(loch, jour, { ...ici, serie: null });
  t("SEC-01 : anse du Loc'h sans fenêtre documentée : coup de vent d'une heure → « Non recommandé » sur la journée, raison du vent, Favorabilité « Fenêtre non déterminable »",
    loch.fenetres.length === 0 && tempete.creneaux.length === 0 && tempete.resume.securite === "DANGER" && tempete.journee?.ev.securite.raisons.some((r) => r.regle === "vent" && r.etat === "DANGER" && /17:00/.test(r.texte)) && /^Fenêtre non déterminable/.test(tempete.resume.lacunes[0]) && tempete.resume.fav === null,
    JSON.stringify(tempete.resume));
  t("SEC-01 : vigilance orange lue → « Non recommandé » ; temps calme → reste « à vérifier », sans danger inventé ; sans météo → rien de déduit", orange.resume.securite === "DANGER" && orange.journee?.ev.securite.raisons.some((r) => r.regle === "vigilance")
    && calme.journee === null && calme.resume.securite !== "DANGER" && calme.resume.aVerifier === true && sans.journee === null && sans.resume.securite !== "SAFE", `${orange.resume.securite} ${calme.resume.securite} ${sans.resume.securite}`);
  const jaune = M.evaluerJournee(loch, jour, { ...ici, serie: serie(() => [4, 6, 250, 40]), vigilance: { lue: true, couleur: "jaune" } });
  const f5 = M.evaluerJournee(loch, jour, { ...ici, serie: serie((x) => (x === Date.parse(`${jour}T10:00:00Z`) ? [8, 10, 250, 60] : [3, 4, 250, 40])) });
  t("SEC-01 : vigilance jaune ou force 5 sur la journée : le spot reste « à vérifier » et la raison est dite (relecture séparée)", ["CAUTION", "INSUFFICIENT_DATA"].includes(jaune.resume.securite) && jaune.resume.lacunes.some((l) => /vigilance jaune/.test(l))
    && ["CAUTION", "INSUFFICIENT_DATA"].includes(f5.resume.securite) && f5.resume.lacunes.some((l) => /force 5/.test(l)) && classer([jaune.resume]).aVerifier.some((x) => (x.id ?? x) === loch.id), JSON.stringify([jaune.resume.lacunes, f5.resume.lacunes]));
  const C = classer([tempete.resume]);
  t("SEC-01 : classé parmi les « Non recommandés », jamais proposé", C.nonRecommandes.some((x) => x.id === loch.id) && !C.top.length && !C.aVerifier.some((x) => (x.id ?? x) === loch.id), JSON.stringify(C.aVerifier));
  // La nuit, l'isolement et l'engagement demandent un créneau : ils ne s'appliquent pas à la journée entière (aucune règle inventée).
  t("SEC-01 : journée entière : seules les règles communes (fermeture, vent, prévision, houle, vigilance)", tempete.journee?.ev.securite.raisons.every((r) => ["fermeture", "vent", "direction", "prevision", "houle", "vigilance"].includes(r.regle)), tempete.journee?.ev.securite.raisons.map((r) => r.regle).join());
}

// ——— Liste allégée de Home (P11-PERF-POS ; Félix, 28 déc. 2026, 21 h 28) : le moteur et le point d'accès lisent exactement la même chose ———
{
  const { ficheMoteur, CLES_MOTEUR } = await import("../src/app/v3/fiche-moteur.js");
  const { accesDe } = await import("../src/app/v3/services.js");
  const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "../data/spots/fiches");
  const toutes = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")));
  const ecarts = toutes.filter((f) => JSON.stringify(lireFiche(f)) !== JSON.stringify(lireFiche(ficheMoteur(f))) || JSON.stringify(accesDe(f)) !== JSON.stringify(accesDe(ficheMoteur(f)))).map((f) => f.id);
  t("T-PERF-05, T-MOT-09 : liste allégée de Home : lireFiche et accesDe identiques sur chaque fiche (mêmes notes, même sécurité)", toutes.length >= 123 && ecarts.length === 0, ecarts.join());
  // Contrôle négatif : retirer une partie lue par le moteur change sa lecture (la comparaison n'est pas vide de sens).
  const sansSecurite = toutes.filter((f) => JSON.stringify(lireFiche(f)) !== JSON.stringify(lireFiche({ ...ficheMoteur(f), safety: undefined }))).length;
  t("T-PERF-05 : contrôle négatif : sans la sécurité, la lecture du moteur change", sansSecurite > 50 && CLES_MOTEUR.includes("safety"), String(sansSecurite));
}

// ——— Trous trouvés par les essais de mutation (phase 11, scripts/mutation-moteur.mjs, M-SEC-21, M-SEC-27, M-SEC-31) : chaque règle, seule ———
{
  // Poste documenté de bout en bout, météo calme et récente : « Aucune alerte connue » ; une seule condition change à la fois.
  const doc = { fermetureOfficielle: false, isolement: false, rade: true, engagement: 1, nuit: false, coef: 70, rafalesMs: [5, 5], ventHeuresMs: [3, 3], directionConnue: true,
    houleConnue: true, houleM: [0.3, 0.3], houleMaxM: 1.5, prevision: { ageMin: 30, couvreCreneau: true }, vigilance: { lue: true, couleur: "verte" } };
  const S0 = securite(doc);
  t("SEC-01 (mutation) : poste documenté, temps calme : « Aucune alerte connue », état SAFE", S0.etat === "SAFE" && S0.libelle === "Aucune alerte connue", JSON.stringify(S0.raisons));
  const iso = securite({ ...doc, isolement: true });
  t("D6-21 (mutation M-SEC-21) : le flot coupe le retour pendant le créneau → « Non recommandé » (DANGER), jamais une simple prudence", iso.etat === "DANGER" && iso.libelle === "Non recommandé" && iso.signe === true, JSON.stringify(iso.raisons));
  const vi = securite({ ...doc, vigilance: { lue: true, couleur: "violette" } });
  t("D6-20 (mutation M-SEC-27) : vigilance lue mais illisible → « À vérifier », jamais « aucune vigilance »", vi.etat === "INSUFFICIENT_DATA" && vi.libelle === "À vérifier" && vi.raisons.some((r) => r.regle === "vigilance" && r.inconnue), JSON.stringify(vi.raisons));
  const libelles = ["CAUTION", "INSUFFICIENT_DATA"].map((e) => securite({ ...doc, ...(e === "CAUTION" ? { rafalesMs: [9.5, 9.5] } : { rade: false, houleConnue: false }) }));
  t("SEC-02 (mutation M-SEC-31) : prudence (force 5) et donnée inconnue (houle) : « À vérifier », jamais « Aucune alerte connue » ni « Prudence »", libelles[0].etat === "CAUTION" && libelles[1].etat === "INSUFFICIENT_DATA" && libelles.every((x) => x.libelle === "À vérifier"), libelles.map((x) => `${x.etat} ${x.libelle}`).join(" ; "));
}

console.log(`[moteur-bord-v3] ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
