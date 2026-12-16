// Phase 10 V3 — moteur BORD V3 (src/bord/v3/) : tests du catalogue docs/specifications-v3/07-ACCEPTATION-ET-TESTS.md
// (§ 2 et § 2 bis), écrits avant l'intégration aux écrans. Chaque test porte l'identifiant du catalogue.
// Usage : node tests/moteur-bord-v3.mjs
import * as M from "../src/bord/v3/index.js";
import { critereCoef, critereLumiere, critereVent, exposition, presence } from "../src/bord/v3/favorabilite.js";
import { REGLES, forceSecurite, securite } from "../src/bord/v3/securite.js";
import { classer } from "../src/bord/v3/classement.js";
import { confiance } from "../src/bord/v3/confiance.js";
import { entreesFiche, lireFiche, regimeDuType } from "../src/bord/v3/fiche.js";
import { creneauxDuJour, mareeDuPort } from "../src/bord/v3/creneaux.js";
import { tideDay } from "../src/core/maree.js";
import { meteoCreneau, serieOpenMeteo } from "../src/bord/v3/meteo.js";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

let pass = 0, fail = 0;
const t = (nom, ok, detail = "") => { if (ok) pass++; else { fail++; console.log(`✗ ${nom}${detail ? ` — ${detail}` : ""}`); } };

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
  t("fiches : 122 lues, identifiants uniques", spots.length === 122 && new Set(spots.map((s) => s.id)).size === 122, String(spots.length));
  t("SPOT-01 : les 66 spots V2 sont lus, aucun écarté par l'adaptateur", spots.filter((s) => s.origine === "v2_preserved").length === 66);
  t("fiches : régime d'après le type (embouchure de l'Aber Benoît → abri)", spots.find((s) => s.id === "aberbenoit")?.regime === "abri");
  t("fiches : plages de coefficient 66 INFÉRÉES, 56 INCONNUES (PT9-11 : aucune par défaut)", spots.filter((s) => s.plageCoef.statut === "INFÉRÉ").length === 66 && spots.filter((s) => s.plageCoef.statut === "INCONNU").every((s) => s.plageCoef.valeur === undefined));
  t("fiches : une rubrique INCONNUE reste inconnue (engagement, houle maximale)", spots.filter((s) => s.engagement === null).length === 56 && spots.filter((s) => s.houleMaxM === null).length === 56);
  t("fiches : aucun azimut de côte deviné (D4)", spots.every((s) => s.azimutCoteDeg === null));
  // Météo parfaite et créneau idéal : seule la fiche peut empêcher « Aucune alerte connue ».
  const parfait = { ...BASE, engagement: undefined, houleMaxM: undefined, isolement: undefined, fermetureOfficielle: undefined, plageCoef: undefined, cotentin: undefined };
  const evs = spots.map((sp) => ({ sp, e: M.evaluerCreneau({ ...parfait, ...entreesFiche(sp) }) }));
  t("AP-09 (a) : avec les fiches actuelles, aucune n'est « Aucune alerte connue » (phase 8 : 0 sur 98 ; 0 sur 122 le 16 déc. 2026)", evs.every(({ e }) => e.securite.etat !== "SAFE"), evs.filter(({ e }) => e.securite.etat === "SAFE").map(({ sp }) => sp.id).join());
  const r = classer(evs.map(({ sp, e }) => M.resumeSpot(sp, [{ creneau: "06:00–08:00", ev: e }], { trajetMin: 20, trajetVerifie: true, accesFerme: false })));
  t("T-MOT-07 : Top vide sur les 122 fiches réelles, tous les spots dans « à vérifier » avec leurs raisons", r.top.length === 0 && r.aVerifier.length + r.nonRecommandes.length + r.exclus.length === 122 && r.aVerifier.every((x) => x.lacunes?.length));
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
        const b = creneauxDuJour(v3, date, R).creneaux.map((c) => [c.debutDec, c.coef]).sort((x, y) => x[0] - y[0]);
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
  // Type de côte (régime) : même lecture que la V2 pour ses 66 spots, rade comprise ; six postes de rade attendent la réponse de
  // Félix (question du 16 déc. 2026) : la liste est exacte, elle ne peut ni s'allonger ni raccourcir sans que ce test le dise.
  const v2 = /** @type {Record<string, string>} */ ({});
  for (const g of ["audierne", "carantec", "concarneau", "crozon", "logonna", "pirou", "plouguerneau"]) {
    const m = await import(`../data/sites/${g}.config.js`), SITE = m.SITE ?? m.default?.SITE ?? m.default;
    for (const s of m.SPOTS ?? m.default?.SPOTS ?? SITE.spots) { const ty = String(s.type ?? "").toUpperCase(); v2[s.id] = s.regime ?? (SITE.zones?.[s.zone]?.sea === "rade" || /HAVRE|RIA|ESTUAIRE|EMBOUCHURE/.test(ty) ? "abri" : /PLAGE|ESTRAN SABLEUX|POINTE SABLEUSE/.test(ty) ? "plage" : "roche"); }
  }
  const lus = fs.readdirSync(dossier).map((f) => lireFiche(JSON.parse(fs.readFileSync(path.join(dossier, f), "utf8")))), ecarts = lus.filter((s) => v2[s.id] && v2[s.id] !== s.regime).map((s) => s.id).sort();
  t("T-MOT-09 : type de côte des 66 spots V2 : celui de la V2, sauf six postes de rade en question", Object.keys(v2).length === 66 && lus.filter((s) => v2[s.id]).length === 66 && ecarts.join() === "armorique,barnenez,bendy,lauberlach,moulinmer,terenez", ecarts.join());
  const type = (/** @type {string} */ x) => regimeDuType(x);
  t("T-MOT-09 : le type se lit avant le lieu, par mots entiers", type("POINTE ROCHEUSE / FALAISE — Éperon entre deux plages") === "roche" && type("POINTE SABLEUSE / VEINE — confluence du havre") === "plage" && type("plage et pointe du sud de Belle-Île (Locmaria)") === "plage" && type("pointe rocheuse au bord de la plage du Saussaye") === "roche"
    && type("plage et roches de la côte océane") === "plage" && type("goulet de la ria d'Étel") === "abri" && type("RIA / BAIE DE DAOULAS — Port") === "abri" && type("Estuaire, ria ou havre") === "abri" && type("") === "roche");
  // T-MOT-11 : la même table de saison partout ; la table « nord » étudiée en phase 7 n'est jamais appliquée (AP-03).
  const tables = fs.readdirSync(dossier).filter((f) => f.endsWith(".json")).map((f) => lireFiche(JSON.parse(fs.readFileSync(path.join(dossier, f), "utf8"))));
  t("T-MOT-11 : sur les 122 postes, la présence d'un mois ne dépend que du type de côte, jamais de la latitude", tables.length === 122 && tables.every((s) => Array.from({ length: 12 }, (_, i) => presence({ mois: i + 1, regime: s.regime, eauC: 16, lat: s.lat, lon: s.lon }).haut).every((x, i) => x === M.SAISON[s.regime][i])) && Math.max(...tables.map((s) => s.lat)) > 49 && Math.min(...tables.map((s) => s.lat)) < 48);
  t("T-MOT-11 : aucune table nord dans le moteur", !/nord/i.test(fs.readFileSync(fileURLToPath(new URL("../src/bord/v3/favorabilite.js", import.meta.url)), "utf8")) && Object.keys(M.SAISON).join() === "roche,plage,abri");
}

// ——— Marée partagée par les spots d'un port (K-22) : gardée en mémoire, jamais différente du calcul direct. ———
{
  const R = JSON.parse(fs.readFileSync(fileURLToPath(new URL("../data/maree/ports.json", import.meta.url)), "utf8"));
  t("marée gardée en mémoire : égale au calcul direct, port par port, deux lectures de suite", ["2026-12-16", "2026-06-29"].every((d) => Object.keys(R.ports).every((p) => { const x = JSON.stringify(tideDay(d, p, undefined, R.ports)); return JSON.stringify(mareeDuPort(d, p, R)) === x && JSON.stringify(mareeDuPort(d, p, R)) === x; })));
}
console.log(`[moteur-bord-v3] ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
