// V3, phase 10 — journal BORD et note ajustée par les sorties (P7 à P9, P12 ; JRN-01 à JRN-06 ; T-AJ-01 à T-AJ-13,
// T-JRN-01, 03 à 06, T-EXP-01) : fonctions pures de src/app/v3/journal.js et src/bord/v3/ajustement.js. Toutes les sorties
// sont inventées pour l'essai ; aucune donnée réelle.
import { noter } from "./controles.mjs";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as J from "../src/app/v3/journal.js";
import * as AJ from "../src/bord/v3/ajustement.js";
import { thetaPosterieur } from "../scripts/etude-moteur-bord/zinb.mjs";
import { journeeBord } from "../src/app/v3/journee.js";
import { lireFiche, serieOpenMeteo } from "../src/bord/v3/index.js";
import { trajet as trajetDe } from "../src/core/routage/routage.js";
import { ficheDe } from "../src/app/v3/mes-spots.js";

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
let pass = 0, fail = 0;
const t = (nom, ok, detail = "") => { noter(nom, ok); if (ok) pass++; else { fail++; console.log(`✗ ${nom}${detail ? ` — ${detail}` : ""}`); } };
let graine = 5; const alea = () => { graine = (graine * 16807) % 2147483647; return graine / 2147483647; };
const T0 = Date.parse("2026-10-01T06:00:00Z"), H = 36e5, M = 6e4;
const inst = (note = 70) => ({ favorabiliteAffichee: note, favorabiliteModele: note, publication: "nombre", confiance: 60, versionModele: "bord-v3", versionAjustement: null, creneau: "08:00–10:00", origine: "depart" });
const vide = () => ({ ...J.etatVide(alea), pecheur: { id: "p-moi", nom: "Essai" } });
const dep = (e, o = {}, ms = T0) => J.demarrer(e, { spotId: "a", zone: "Poste A", instantane: inst(), prevues: { modele: "AROME" }, ...o }, ms, alea);

// ——— États et chrono ———
{
  let e = dep(vide()); const s0 = J.enCours(e);
  t("JRN-01 : les six états typés", J.ISSUES.length === 6 && J.ISSUES.every((x) => J.LIBELLES[x]));
  t("JRN-02 : une seule sortie en cours ; un second départ ne remplace rien", J.demarrer(e, { spotId: "b", zone: "B", instantane: null, prevues: null }, T0 + M, alea) === e && s0.issue === "incomplete");
  e = J.basculerPause(e, s0.id, T0 + 30 * M); t("AC-P7-03 : en pause, le chrono s'arrête", J.enPause(J.enCours(e)) && J.dureeMin(J.enCours(e), T0 + 50 * M) === 30);
  e = J.basculerPause(e, s0.id, T0 + 60 * M); e = J.arreter(e, s0.id, T0 + 120 * M);
  const s = e.sorties[0];
  t("T-JRN-01, AC-P7-01 : Stop sans bilan : résultat inconnu, jamais une bredouille", s.issue === "resultat_inconnu" && s.nombre === null && s.bilanConfirme === false && J.horsApprentissage(s, "p-moi") === "résultat inconnu");
  t("T-JRN-03, AC-P7-03 : effort = chrono moins les pauses", s.effortMin === 90, String(s.effortMin));
  const zero = J.bilan(e, s.id, 0, T0 + 121 * M).sorties[0], rien = J.bilan(e, s.id, null, T0 + 121 * M).sorties[0];
  t("JRN-01 : « 0 » déclaré est une bredouille ; « je ne sais pas » reste inconnu", zero.issue === "sans_capture" && zero.bilanConfirme && rien.issue === "resultat_inconnu" && !rien.bilanConfirme);
  t("JRN-01 : un bilan illisible (négatif, décimal) ne change rien", J.bilan(e, s.id, -1, T0).sorties[0] === s && J.bilan(e, s.id, 1.5, T0).sorties[0] === s);
  const prise = J.ajouterPrise(dep(vide()), J.enCours(dep(vide()))?.id ?? "x", {}, T0); t("JRN-02 : prise ajoutée sur une sortie absente : rien n'est inventé", prise.sorties.every((x) => x.prises.length === 0));
  let p = dep(vide()); p = J.ajouterPrise(p, J.enCours(p).id, { tailleCm: 44 }, T0 + 10 * M, alea); p = J.arreter(p, p.sorties[0].id, T0 + H); const q = J.bilan(p, p.sorties[0].id, 0, T0 + H).sorties[0];
  t("JRN-02 : les prises notées comptent au moins dans le bilan", q.nombre === 1 && q.issue === "capture");
  const isolee = J.ajouterPrise(vide(), null, { spotId: "a", zone: "Poste A" }, T0, alea);
  t("T-AJ-06 : une prise isolée est gardée, sans effort, sans effet sur la note", isolee.sorties[0].issue === "capture" && J.exploitables(isolee).length === 0);
  // Instantané figé (JRN-06, AC-P7-04, T-AJ-13) et sortie corrigée.
  const c = J.corriger(J.bilan(e, s.id, 0, T0 + 121 * M), s.id, { notes: "eau claire" }, T0 + 5 * H), b2 = J.bilan(c, s.id, 2, T0 + 6 * H).sorties;
  t("T-AJ-13, AC-P7-04, JRN-06 : l'instantané et les prévisions du départ ne changent jamais", JSON.stringify(b2[0].instantane) === JSON.stringify(s0.instantane) && JSON.stringify(b2[0].conditions.prevues) === JSON.stringify(s0.conditions.prevues));
  t("T-AJ-08, JRN-02 : une sortie corrigée remplace l'ancienne, jamais comptée deux fois", b2.length === 1 && b2[0].version === 4 && J.exploitables({ ...c, sorties: b2 }).length === 1 && J.exploitables({ ...c, sorties: b2 })[0].y === 2);
  t("T-JRN-06, AC-P7-05 : sans nom de pêcheur, la sortie est enregistrée, avec un pêcheur identifié", (() => { const x = dep(J.etatVide(alea)); return x.sorties.length === 1 && x.sorties[0].pecheur.id.startsWith("p-") && x.sorties[0].pecheur.nom === ""; })());
  t("JRN-06 : une sortie déplacée vers un autre spot perd la note de l'ancien spot", J.corriger(c, s.id, { spotId: "b", zone: "B" }, T0).sorties[0].instantane === null);
}
// ——— Journal d'essai : un spot « a » où l'on prend, un spot « b » ———
const sortie = (e, spot, n, i, o = {}) => J.saisirPassee(e, { spotId: spot, zone: spot, debut: new Date(T0 + i * 24 * H).toISOString(), fin: new Date(T0 + i * 24 * H + 2 * H).toISOString(), nombre: n, instantane: inst(o.note), prevues: { modele: "AROME" } }, T0 + 400 * 24 * H, alea);
const journal = (la, lb) => { let e = vide(); la.forEach((n, i) => { e = sortie(e, "a", n, i); }); lb.forEach((n, i) => { e = sortie(e, "b", n, 100 + i); }); return e; };
const riche = journal([3, 2, 4, 0, 3, 2], [0, 1, 0, 0, 1, 0]);
{
  t("T-JRN-04 : une sortie passée, complète, compte autant qu'une sortie suivie en direct", J.exploitables(riche).length === 12 && riche.sorties.every((s) => s.suivieEnDirect === false) && J.exploitables({ ...riche, sorties: riche.sorties.map((s) => ({ ...s, suivieEnDirect: true })) }).length === 12);
  t("T-JRN-05 : sans prévision du créneau, la sortie reste au journal et compte à part", (() => { const s = { ...riche.sorties[0], conditions: { prevues: null, observees: { vent: 5 } } }; return J.horsApprentissage(s, "p-moi") === "prévision du créneau absente"; })());
  t("T-JRN-03 : sortie passée : durée déclarée ; une fin avant le début ou dans le futur est refusée", riche.sorties[0].effortMin === 120 && J.saisirPassee(riche, { spotId: "a", zone: "a", debut: "2026-10-02T08:00:00Z", fin: "2026-10-02T07:00:00Z", nombre: 1, instantane: null, prevues: null }, T0 + 900 * H) === riche && J.saisirPassee(riche, { spotId: "a", zone: "a", debut: "2026-10-02T08:00:00Z", fin: "2026-10-02T09:00:00Z", nombre: 1, instantane: null, prevues: null }, T0) === riche);
  const A = J.ajustements(riche);
  t("T-AJ-01, AC-P8-01 : 4 sorties, ou 5 dont 1 avec prise : aucun ajustement, ce qui manque est dit", (() => { const q = J.ajustements(journal([1, 1, 0, 0], [0, 1])).a, u = J.ajustements(journal([1, 0, 0, 0, 0], [0, 1])).a; return q.etat === "theorique" && q.manquantes.sorties === 1 && q.manquantes.avecPrise === 0 && u.etat === "theorique" && u.manquantes.sorties === 0 && u.manquantes.avecPrise === 1; })());
  t("T-AJ-01 : au seuil (5 sorties dont 2 avec prise), l'ajustement commence", J.ajustements(journal([1, 1, 0, 0, 0], [0, 1])).a.etat === "mixte");
  t("T-AJ-02 : multiplicateur borné de 0,8 à 1,25 ; note dans [0 ; 100]", A.a.multiplicateur <= 1.25 && A.a.multiplicateur > 1 && AJ.noteAjustee(95, 1.25) === 100 && AJ.noteAjustee(70, 1) === 70 && (() => { const x = J.ajustements(journal([9, 9, 9, 9, 9, 9, 9, 9], Array.from({ length: 40 }, (_, i) => (i % 4 ? 0 : 1)))).a; return x.multiplicateur === 1.25 && x.limiteParBorne && x.etat === "mixte"; })());
  t("AC-P8-02 : la part des sorties est une part, croissante avec les sorties du spot", A.a.part > 0 && A.a.part < 1 && J.ajustements(journal([3, 2, 4, 0, 3, 2, 3, 2, 1, 3], [0, 1, 0, 0, 1, 0])).a.part > A.a.part);
  // Autre pêcheur (AC-P8-05, AC-P9-01, T-AJ-04).
  const autre = { ...journal([9, 9, 9, 9, 9, 9], [5, 5]), pecheur: { id: "p-autre", nom: "Autre" } }; autre.sorties = autre.sorties.map((s) => ({ ...s, pecheur: autre.pecheur }));
  const imp = J.importer(riche, J.lireExport(JSON.stringify(J.exporter(autre, {}, T0))));
  t("T-AJ-04, AC-P9-01, AC-P8-05 : importer les sorties d'un autre ne change aucune note ajustée ; elles restent à part, à son nom", imp.autre && imp.ajoutees === 8 && imp.etat.sorties.filter((s) => s.importeDe === "Autre").length === 8 && JSON.stringify(J.ajustements(imp.etat)) === JSON.stringify(A) && imp.etat.pecheur.id === "p-moi");
  // Remise à zéro (T-AJ-05, AC-P8-03, T-AJ-12).
  const v1 = J.versionner(riche, T0 + 401 * 24 * H), z = J.remettreAZero(v1, "a", T0 + 402 * 24 * H), Az = J.ajustements(z).a;
  t("T-AJ-05, AC-P8-03 : remise à zéro : la note théorique exacte ; sorties et versions gardées", Az.etat === "theorique" && Az.sorties === 0 && z.sorties.length === 12 && z.versionsAjustement.length === v1.versionsAjustement.length + 1 && v1.versionsAjustement.some((v) => v.spotId === "a" && v.theta > 1));
  t("T-AJ-05 : versionner sans rien de neuf n'ajoute rien", J.versionner(v1, T0 + 403 * 24 * H) === v1);
  t("T-AJ-12 : changement daté du poste : seules les sorties d'après comptent, l'historique reste", AJ.ajuster("a", J.exploitables(riche), { depuis: new Date(T0 + 3 * 24 * H).toISOString() }).sorties === 2);
  // Sans effet (T-AJ-06, T-AJ-07, T-AJ-09).
  const un = riche.sorties[0], sans = [{ ...un, issue: "resultat_inconnu", nombre: null, bilanConfirme: false }, { ...un, derangement: true }, { ...un, instantane: null }, { ...un, instantane: { ...un.instantane, publication: "fourchette" } }, { ...un, issue: "annulee" }, { ...un, mode: "BATEAU" }, { ...un, effortMin: null }];
  t("T-AJ-06 : résultat inconnu, dérangement, note figée absente ou en fourchette, annulée, sans durée : sans effet", sans.every((s) => J.horsApprentissage(s, "p-moi") !== null));
  let leve = false; try { AJ.ajuster("a", J.exploitables(riche).map((s) => ({ ...s, bilanConfirme: false }))); } catch { leve = true; }
  t("T-AJ-07 : une bredouille sans bilan confirmé arrête le calcul", leve);
  t("T-AJ-09 : un seul spot pêché : aucun ajustement, la raison est dite", (() => { const x = J.ajustements(journal([3, 2, 4, 0, 3, 2], [])).a; return x.etat === "theorique" && /un seul spot/.test(x.raison); })());
  // Même posterior que l'étude de la phase 6 (T-AJ-10), et sabotage (T-AJ-11).
  const l0 = AJ.tauxBase(J.exploitables(riche), AJ.AJUSTEMENT), S = J.exploitables(riche).filter((s) => s.spotId === "a").map((s) => ({ y: s.y, base: l0 * s.effortH * s.note / 100 }));
  const ref = thetaPosterieur(10, S.map((s) => ({ y: s.y, Lbase: s.base })), { psi: 0.6, k: 2, max: 10, pas: 0.005 }), moi = AJ.posterieur(S, AJ.AJUSTEMENT);
  t("T-AJ-10 : le posterior de l'application égale thetaPosterieur de la phase 6", Math.abs(ref.moyenne - moi.theta) < 1e-6 && Math.abs(ref.q05 - moi.q05) < 0.011 && Math.abs(ref.q95 - moi.q95) < 0.011, `${ref.moyenne} ${moi.theta}`);
  const texte = fs.readFileSync(path.join(racine, "src/bord/v3/ajustement.js"), "utf8"), casse = texte.replace("(psi) => 1 - psi", "(psi) => psi");
  const S2 = await import(`data:text/javascript;base64,${Buffer.from(casse).toString("base64")}`);
  t("T-AJ-11 : inverser ψ et π_zero est vu : la probabilité d'une bredouille et le posterior changent", casse !== texte && Math.abs(Math.exp(AJ.logZINB(0, 1, 0.6, 2)) - (0.4 + 0.6 * (2 / 3) ** 2)) < 1e-9 && Math.abs(Math.exp(S2.logZINB(0, 1, 0.6, 2)) - (0.4 + 0.6 * (2 / 3) ** 2)) > 0.1 && Math.abs(S2.posterieur(S, AJ.AJUSTEMENT).theta - ref.moyenne) > 1e-4);
}
// ——— Les notes face aux sorties (JRN-06, AE-05) ———
{
  const f = J.facesorties(riche);
  t("JRN-05, JRN-06 : sous 40 sorties complètes, dont 10 avec prise et 10 bredouilles : aucune conclusion, ce qui manque est compté", f.concluant === false && f.completes === 12 && f.manque.sorties === 28 && f.manque.avecPrise === 3 && f.manque.bredouilles === 5, JSON.stringify(f.manque));
  t("JRN-06 : prises par heure par classe de note ; résultats inconnus comptés à part", f.classes[2].sorties === 12 && Math.abs(f.classes[2].parHeure - 16 / 24) < 1e-9 && f.classes[0].parHeure === null && J.facesorties(J.arreter(dep(riche, {}, T0 + 300 * 24 * H), J.enCours(dep(riche, {}, T0 + 300 * 24 * H))?.id ?? "", T0)).completes === 12);
  const long = (bon) => { let e = vide(); for (let i = 0; i < 48; i++) { const n = i % 3 === 0 ? 2 : 0, note = bon ? (n ? 80 + (i % 5) : 40 + (i % 30)) : 70; e = sortie(e, i % 2 ? "a" : "b", n, i, { note }); } return J.facesorties(e); };
  const b = long(true), c0 = long(false);
  t("JRN-06, AE-05, PT9-12 : dès 40 sorties, verdict sur la borne basse : notes utiles dites telles, notes sans lien jamais", b.concluant && b.roc.aire === 1 && b.roc.bas > 0.5 && /mieux que le hasard/.test(b.roc.verdict) && c0.concluant && c0.roc.aire === 0.5 && /pas encore de différence/.test(c0.roc.verdict) && f.roc === null, JSON.stringify([b.roc, c0.roc]));
  t("AC-P4-03 : sorties et poissons d'un spot, du pêcheur de l'appareil seulement", J.auSpot(riche, "a").sorties === 6 && J.auSpot(riche, "a").poissons === 14 && J.auSpot(null, "a").sorties === 0);
}
// ——— Reprise du journal actuel (JRN-03) ———
{
  const V2 = [{ id: 1, spotId: "porz", date: "2026-07-14", heure: "06:30", duree: "2,5", fish: 2, lure: "souple 12 cm", note: "x", predicted: 7, inconnu: { z: 1 } }, { id: 2, spotId: "porz", date: "2026-01-15", fish: null }, { id: 3, spotId: "porz", date: "2026-01-16", fish: 0, duree: 1 }];
  const trip = [{ id: "t-abcd1", spotId: "b-abcd", date: "2026-08-01", start: "22:00", end: "01:00", catches: [{ sp: "bar", n: 3 }], lat: 48.1 }];
  const textes = { "bar:journal:logonna": JSON.stringify(V2), "bar:offshore:trips": JSON.stringify(trip), "bar:journal:pirou": "{abîmé" }, avant = JSON.stringify(textes), r = J.reprendreV2(vide(), textes), s = r.etat.sorties;
  t("JRN-03 : journal actuel repris sans perte : chaque entrée, son texte d'origine intact, BORD et BATEAU", r.ajoutees === 4 && s.slice(0, 3).every((x, i) => JSON.stringify(x.origineV2) === JSON.stringify(V2[i])) && s[3].mode === "BATEAU" && JSON.stringify(textes) === avant);
  t("JRN-01, JRN-03 : une sortie sans prise renseignée devient « résultat inconnu », un 0 déclaré une bredouille", s[0].issue === "capture" && s[0].effortMin === 150 && s[1].issue === "resultat_inconnu" && s[2].issue === "sans_capture");
  t("JRN-03 : heures lues à Paris, été comme hiver ; sortie en bateau qui passe minuit", s[0].debut === "2026-07-14T04:30:00.000Z" && s[1].debut === "2026-01-15T11:00:00.000Z" && s[3].effortMin === 180);
  t("JRN-03 : journal illisible : signalé, jamais pris pour un journal vide", r.illisibles.join() === "bar:journal:pirou");
  t("JRN-03 : relue, la reprise n'ajoute rien et garde les corrections", (() => { const c = J.bilan(r.etat, s[1].id, 1, T0), q = J.reprendreV2(c, textes); return q.ajoutees === 0 && q.etat.sorties[1].nombre === 1; })());
  t("JRN-05 : les sorties reprises, sans note du modèle de l'époque, ne changent aucune note", J.exploitables(r.etat).length === 0);
  const ex = JSON.stringify(J.exporter({ ...r.etat, spots: [{ id: "perso-1", nom: "Mon coin", lat: 48.123456, lon: -4.654321 }] }, { sansCoordonnees: true }, T0));
  t("T-EXP-01, AC-P9-02, PF-16 : export partagé : aucune coordonnée d'un spot personnel", !/48\.1|4\.654|"lat"|"lon"/.test(ex) && /Mon coin/.test(ex));
  t("JRN-04 : export complet relu à l'identique sur un appareil vierge", (() => { const d = { ...riche, spots: [{ id: "perso-1", nom: "Mon coin", lat: 48.1, lon: -4.6 }] }, n = J.importer(J.etatVide(alea), J.lireExport(JSON.stringify(J.exporter(d, { sansCoordonnees: false }, T0))), "moi").etat; return JSON.stringify(n.sorties) === JSON.stringify(d.sorties) && n.pecheur.id === "p-moi" && n.spots[0].lat === 48.1; })());
  const err = (x) => { try { J.lireExport(x); return null; } catch (e) { return e.message; } };
  t("JRN-04 : fichier abîmé, étranger ou trop récent : refusé, en clair", /illisible/.test(err("{")) && /n'est pas un export/.test(err("[]")) && /plus récente/.test(err(JSON.stringify({ schema: "spumy-journal", version: 9, pecheur: { id: "x" }, sorties: [] }))));
}
// ——— Sauvegarde et restauration (CT-06), prise retirée (CT-26), spots ajoutés en V2 (T-MIG-01) ———
{
  const avecSpot = { ...riche, pecheur: { ...riche.pecheur, nom: "Moi" }, spots: [{ id: "perso-1", nom: "Mon coin", lat: 48.1, lon: -4.6, type: "roche", moments: [], ajouteLe: "2026-12-01T00:00:00.000Z" }] };
  const complet = J.lireExport(JSON.stringify(J.exporter(avecSpot, { sansCoordonnees: false }, T0))), partage = J.lireExport(JSON.stringify(J.exporter(avecSpot, {}, T0)));
  const n = avecSpot.sorties.filter((s) => !s.importeDe).length, notes = (e) => JSON.stringify(J.exploitables(e).map((s) => [s.spotId, s.y, s.note]));
  const efface = { ...J.etatVide(alea), pecheur: { id: "p-neuf", nom: "Moi" } }; // après effacement : nouvel identifiant, nom déjà saisi
  t("AC-P8-05, JRN-04 : identifiant différent : l'application demande à qui est le fichier, jamais devinée (CT-06)", J.aDemander(efface, complet) === true && J.aDemander(avecSpot, complet) === false);
  const r = J.importer(efface, complet, "moi");
  t("AC-P8-05, JRN-04 : ma sauvegarde après un effacement : mes sorties comptent et se corrigent, notes et spot retrouvés (CT-06)", r.autre === false && r.etat.sorties.filter((s) => !s.importeDe && s.pecheur.id === r.etat.pecheur.id).length === n && notes(r.etat) === notes(avecSpot) && r.etat.spots[0]?.lat === 48.1);
  let garni = J.demarrer({ ...J.etatVide(alea), pecheur: { id: "p-tel2", nom: "Moi" } }, { spotId: "a", zone: "A", instantane: null, prevues: null }, T0, alea); garni = J.arreter(garni, garni.sorties[0].id, T0 + 36e5);
  const r2 = J.importer(garni, complet, "moi"), r3 = J.importer(r2.etat, complet, "moi");
  t("AC-P8-05, JRN-04 : ma sauvegarde sur un second téléphone qui a déjà une sortie : un seul pêcheur, rien en double (CT-06)", r2.etat.pecheur.id === "p-tel2" && r2.etat.sorties.filter((s) => !s.importeDe).every((s) => s.pecheur.id === "p-tel2") && r2.etat.sorties.length === avecSpot.sorties.length + 1 && r3.ajoutees === 0 && r3.etat.sorties.length === r2.etat.sorties.length);
  t("AC-P8-05, AC-P9-01 : le journal d'un autre reste à part et ne change aucune note", (() => { const q = J.importer(garni, complet, "autre"); return q.autre && q.etat.sorties.filter((s) => s.importeDe).length === n && notes(q.etat) === notes(garni) && q.etat.spots.length === 0; })());
  t("JRN-04, PF-16 : fichier partagé : les spots sans position sont nommés, jamais perdus sans un mot (CT-06)", J.importer(efface, partage, "moi").sansPosition.join() === "Mon coin" && J.importer(avecSpot, partage, "moi").sansPosition.length === 0 && J.importer(avecSpot, partage, "moi").etat.spots[0].lat === 48.1);
  let p = J.demarrer(vide(), { spotId: "a", zone: "A", instantane: null, prevues: null }, T0, alea); const ids = p.sorties[0].id; p = J.ajouterPrise(p, ids, {}, T0 + 6e5, alea); p = J.arreter(p, ids, T0 + 36e5);
  const zero = J.bilan(p, ids, 0, T0 + 37e5), sans = J.retirerPrise(zero, ids, zero.sorties[0].prises[0].id, T0 + 38e5), bred = J.bilan(sans, ids, 0, T0 + 39e5);
  t("JRN-01 : une prise notée l'emporte sur un « 0 » ; retirée, le bilan est à redire, puis la bredouille s'enregistre (CT-26)", zero.sorties[0].issue === "capture" && zero.sorties[0].nombre === 1 && sans.sorties[0].issue === "resultat_inconnu" && sans.sorties[0].nombre === null && !sans.sorties[0].bilanConfirme && bred.sorties[0].issue === "sans_capture");
  const V2s = [{ id: "moi-abcd1234", name: "Mon poste", lat: 48.33, lon: -4.3, water: 90, type: "anse", phase: "montant", danger: 3, createdAt: 1, updatedAt: 1, futur: { a: 1 } }, { id: "moi-x", name: "Effacé", lat: 48, lon: -4, deleted: true }];
  const textes = { "bar:myspots:logonna-daoulas": JSON.stringify(V2s), "bar:journal:logonna-daoulas": JSON.stringify([{ id: 9, spotId: "moi-abcd1234", spotName: "Mon poste", date: "2026-07-14", heure: "06:30", duree: 2, fish: 1 }]) }, avant = JSON.stringify(textes), m = J.reprendreV2(vide(), textes), sp = m.etat.spots[0];
  t("T-MIG-01, OFF-04 : migration V2 → V3 sans perte : spots ajoutés avec leur identifiant et leur position, sorties qui les citent, entrées d'origine gardées, clés V2 intactes", m.spots === 1 && sp.id === "moi-abcd1234" && sp.lat === 48.33 && sp.type === "abri" && sp.moments.join() === "montante" && JSON.stringify(sp.origineV2) === JSON.stringify(V2s[0]) && m.etat.sorties[0].spotId === sp.id && JSON.stringify(textes) === avant);
  t("T-MIG-01 : relue, la migration n'ajoute rien ; un spot retiré en V3 ne revient pas", J.reprendreV2(m.etat, textes).spots === 0 && J.reprendreV2(J.retirerSpot(m.etat, sp.id), textes).etat.spots.length === 0);
  const f = ficheDe(sp, [], null); t("T-MIG-01, SEC-02 : le poste dit « engagé » le reste ; tout le reste de la sécurité reste inconnu, jamais au vert", lireFiche(f).engagement === 3 && lireFiche(f).accesMaree === null && lireFiche(f).fermetureOfficielle === null);
}
// ——— Contrôle n° 2 du 17 déc. 2026 : fichier abîmé (CT-33, CT-41), sortie en bateau corrigée là-bas (CT-43), position cachée (CT-45) ———
{
  const base = { ...riche, spots: [{ id: "perso-1", nom: "Mon coin", lat: 48.1, lon: -4.6, type: "roche", moments: ["basse"], ajouteLe: "2026-12-01T00:00:00.000Z" }], versionsAjustement: [{ spotId: "a", pecheur: "p-moi", version: 1, at: "2026-12-01T00:00:00.000Z", sorties: 6, theta: 1.1, q05: 0.9, q95: 1.2, remiseAZero: false }], remises: { a: "2026-12-01T00:00:00.000Z" } };
  const fichier = J.exporter(base, { sansCoordonnees: false }, T0), lu = (f) => { const x = structuredClone(fichier); f(x); return J.lireExport(JSON.stringify(x)); }, n = fichier.sorties.length;
  t("AC-P8-05 : fichier sain : rien n'est écarté, rien n'est changé (CT-33)", (() => { const x = lu(() => {}); return x.ecartees === 0 && JSON.stringify(x.sorties) === JSON.stringify(fichier.sorties) && JSON.stringify(x.spots) === JSON.stringify(fichier.spotsPersonnels) && JSON.stringify(x.versionsAjustement) === JSON.stringify(fichier.versionsAjustement); })());
  const abimes = [(s) => { s.prises = [null]; }, (s) => { s.prises = [{ id: "p", at: "hier" }]; }, (s) => { s.pauses = [3]; }, (s) => { s.pecheur = { nom: "x" }; }, (s) => { s.fin = "bientôt"; }, (s) => { s.zone = { a: 1 }; }, (s) => { s.nombre = "deux"; }, (s) => { s.effortMin = -5; }, (s) => { s.conditions = []; },
    (s) => { s.conditions = { prevues: { lumiere: { x: 1 } } }; }, (s) => { s.instantane = { favorabiliteAffichee: {} }; }, (s) => { s.issue = "autre"; }, (s) => { s.misAJour = 4; }, (s) => { s.notes = null; }, (s) => { s.version = "1"; }];
  const reste = abimes.filter((f) => { const x = lu((d) => f(d.sorties[0])); return !(x.ecartees === 1 && x.sorties.length === n - 1); });
  t("AC-P8-05, JRN-04 : une sortie abîmée est écartée et comptée, les autres sont importées : 15 façons d'abîmer (CT-33)", reste.length === 0, reste.map(String).join(" | "));
  const sansDate = lu((d) => { delete d.spotsPersonnels[0].ajouteLe; }), fiche = ficheDe(sansDate.spots[0], [], null), sansRien = lu((d) => { delete d.spotsPersonnels[0].ajouteLe; delete d.exporteLe; });
  t("AC-P8-05 : spot ajouté sans date d'ajout : celle du fichier ; sans aucune des deux, il est écarté et compté (CT-33)", sansDate.ecartees === 0 && sansDate.spots[0].ajouteLe === fichier.exporteLe && fiche.safety.engagement.statut === "INCONNU" && sansRien.spots.length === 0 && sansRien.ecartees === 1);
  t("JRN-04 : versions d'ajustement et remises mal formées : écartées et comptées, jamais une erreur technique (CT-41)", [(d) => { d.versionsAjustement = [null, 3, { spotId: "a" }]; d.remises = { a: 5 }; }, (d) => { d.versionsAjustement = "x"; d.remises = [1]; }].every((f, i) => { const x = lu(f); return x.versionsAjustement.length === 0 && Object.keys(x.remises).length === 0 && (i || x.ecartees === 4) && J.importer(base, x, "moi").etat.versionsAjustement.length === 1; }));
  const casse = { ...base, sorties: [...base.sorties, { ...base.sorties[0], id: "s-abime", prises: [null] }], spots: [...base.spots, { id: "perso-2", nom: "Sans date", lat: 48, lon: -4 }] }, m = J.migrer(structuredClone(casse));
  t("AC-P8-05, OFF-04 : journal déjà abîmé sur l'appareil : le reste s'ouvre, les entrées illisibles sont gardées à part et sauvegardées (CT-33)", m.change === true && m.etat.sorties.length === n && m.etat.spots.length === 1 && m.etat.illisibles.length === 2 && JSON.stringify(m.etat.illisibles[0].contenu) === JSON.stringify(casse.sorties.at(-1)) && J.migrer(m.etat).change === false
    && J.exporter(m.etat, { sansCoordonnees: false }, T0).illisibles.length === 2 && J.migrer(base).etat === base);
  const reserves = lu((d) => { d.spotsPersonnels[0].id = "__proto__"; d.sorties[0].spotId = "constructor"; }), sansId = J.migrer({ ...structuredClone(base), pecheur: { id: "", nom: "Essai" } }), etrange = J.migrer({ ...structuredClone(base), spots: { a: 1 }, versionsAjustement: "x" });
  t("AC-P8-05 : identifiant réservé du langage : écarté et compté ; pêcheur sans identifiant : un nouveau, ses sorties suivantes restent lisibles ; rubrique d'une autre forme : gardée à part (CT-33)", reserves.ecartees === 2 && reserves.spots.length === 0 && sansId.etat.pecheur.id.length > 2 && J.migrer(J.saisirPassee(sansId.etat, { spotId: "a", zone: "A", debut: "2026-12-01T06:00:00.000Z", fin: "2026-12-01T07:00:00.000Z", nombre: 0, instantane: null, prevues: null }, Date.parse("2026-12-02T00:00:00Z"), alea)).change === false
    && etrange.etat.spots.length === 0 && etrange.etat.illisibles.length === 2 && JSON.stringify(etrange.etat.illisibles[0].contenu) === '{"a":1}');
  const trip = { id: "t-1", spotId: "b-1", date: "2026-08-01", start: "08:00", end: "10:00", catches: [{ sp: "bar", n: 3 }], updatedAt: 1 }, cle = "bar:offshore:trips", r1 = J.reprendreV2(vide(), { [cle]: JSON.stringify([trip]) }).etat;
  const corrigee = J.reprendreV2(r1, { [cle]: JSON.stringify([{ ...trip, end: "11:00", catches: [{ sp: "bar", n: 5 }], updatedAt: 2 }]) }), suppr = J.reprendreV2(r1, { [cle]: JSON.stringify([{ id: "t-1", deleted: true, updatedAt: 3 }]) });
  t("JRN-03 : sortie en bateau corrigée ou supprimée dans l'application actuelle : la V3 suit ; absente de la liste, elle reste (CT-43)", r1.sorties[0].nombre === 3 && corrigee.etat.sorties.length === 1 && corrigee.etat.sorties[0].nombre === 5 && corrigee.etat.sorties[0].effortMin === 180 && corrigee.ajoutees === 0 && suppr.etat.sorties.length === 0
    && J.reprendreV2(r1, { [cle]: "[]" }).etat === r1 && J.reprendreV2(r1, { [cle]: JSON.stringify([trip]) }).etat === r1);
  // Contrôle n° 3 : une sortie V2 refusée par le contrôle est comptée, jamais perdue en silence ; une durée absurde ne bloque plus la reprise (CT-64, CT-65).
  const refusees = J.reprendreV2(vide(), { "bar:journal:x": JSON.stringify([{ id: 1, spotId: "constructor", spotName: "Mon poste", date: "2026-07-14", heure: "08:00", fish: 2 }, { id: 2, spotId: "s", date: "2026-07-14", heure: "08:00", fish: 1 }]) });
  t("JRN-03, AC-P8-05 : sortie V2 refusée par le contrôle : ni reprise ni perdue en silence, comptée (CT-64)", refusees.ajoutees === 1 && refusees.ecartees === 1, JSON.stringify({ a: refusees.ajoutees, e: refusees.ecartees }));
  let absurde = null; try { absurde = J.reprendreV2(vide(), { "bar:journal:x": JSON.stringify([{ id: 3, spotId: "s", date: "2026-07-14", heure: "08:00", fish: 1, duree: "1e10" }]) }); } catch (e) { absurde = String(e); }
  t("JRN-03 : durée V2 absurde (« 1e10 ») : la sortie est reprise, durée inconnue, jamais une erreur (CT-65)", typeof absurde === "object" && absurde?.ajoutees === 1 && absurde.etat.sorties[0].effortMin === null && absurde.etat.sorties[0].fin === absurde.etat.sorties[0].debut, String(absurde?.etat ? JSON.stringify(absurde.etat.sorties[0]).slice(0, 200) : absurde));
  const cache = { ...base, sorties: [{ ...base.sorties[0], conditions: { prevues: null, observees: { vent: 3, gps: "48.1,-4.6", lieu: { latitude: 48.123, longitude: -4.6 }, geometry: { coordinates: [-4.6, 48.1] }, lat_lon: "48.1234", latDeg: 48.123, start_lat: 48.12, point: { x: -4.6, y: 48.1 }, geojson: { bbox: [-4.6, 48.1] }, climat: "doux" } }, notes: "Au 48.12345, -4.65432, derrière la roche" }] }, ex = JSON.stringify(J.exporter(cache, { sansCoordonnees: true }, T0));
  // Contrôle n° 3 : un poids et une clé `x` restent ; les formes forgées partent (CT-61, CT-62).
  const forge = { ...base, sorties: [{ ...base.sorties[0], conditions: { prevues: null, observees: { x: 2, couple: [48.12345, -4.65432], loc: "48.1, -4.6", dms: "48°07'24\"N 4°39'15\"W", hemi: "N48.123 W004.65", recif: { x: -4.6543, y: 48.1234 } } }, notes: "Deux bars de 0,800 / 1,200 kg ; puis 2.500, 3.750 kg" }] }, fx = JSON.stringify(J.exporter(forge, { sansCoordonnees: true }, T0));
  t("T-EXP-01 : export partagé : un poids reste un poids, une clé « x » seule reste (CT-61)", /0,800 \/ 1,200 kg/.test(fx) && /2\.500, 3\.750 kg/.test(fx) && /"x":2/.test(fx), fx.slice(0, 400));
  t("T-EXP-01, PF-16 : export partagé : couple de nombres sous un nom neutre, degrés-minutes-secondes, « N48.123 W004.65 », clé « loc », point { x, y } : retirés (CT-62)", !/48\.12|4\.65|4\.6543|48°|39'|"loc"|N48/.test(fx) && /"couple":"\(position retirée\)"/.test(fx), fx.slice(0, 600));
  const mesures = JSON.stringify(J.exporter({ ...base, sorties: [{ ...base.sorties[0], conditions: { prevues: null, observees: { tailles: [1.1, 0.57], houles: [0.07, 1.15] } } }] }, { sansCoordonnees: true }, T0));
  t("T-EXP-01 : export partagé : deux mesures à une ou deux décimales restent des mesures, jamais prises pour une position (relecture de CT-61)", /"tailles":\[1\.1,0\.57\]/.test(mesures) && /"houles":\[0\.07,1\.15\]/.test(mesures), mesures.slice(0, 400));
  t("T-EXP-01, PF-16 : export partagé : aucune position, même glissée dans les conditions d'une sortie (CT-45)", !/48\.1|-4\.6/.test(ex) && /"vent":3/.test(ex) && /"climat":"doux"/.test(ex) && /Au \(position retirée\), derrière la roche/.test(ex));
  // Contrôle n° 4 : positions écrites autrement dans une note (CT-81) ; « s » et « e » d'un mot pris pour des hémisphères (CT-82).
  const notes4 = ["48.12345 et -4.65432", "lat 48.12345 lon -4.65432", "48.12345, -4.65432 m du phare", "48,12345 -4,65432 h", "48.12, -4.65"], ex4 = J.exporter({ ...base, sorties: notes4.map((n, i) => ({ ...base.sorties[0], id: `n4-${i}`, notes: n, conditions: { prevues: null, observees: i === 0 ? { p: 48.12345, q: -4.65432, vent: 3 } : null } })) }, { sansCoordonnees: true }, T0), tx4 = JSON.stringify(ex4);
  t("T-EXP-01, PF-16 : export partagé : position avec « et », « lat … lon », suivie de « m » ou de « h », à deux décimales, ou sous des clés neutres { p, q } : retirée (CT-81)", !/48[.,]12|4[.,]65/.test(tx4) && ex4.sorties.every((x) => x.notes.includes("(position retirée)")) && /"vent":3/.test(tx4) && /m du phare/.test(tx4), tx4.slice(0, 500));
  const poids4 = ["Poids 1.250, 2.500 et 3.000 kg", "Prises : 3 bars (2.15, 3.40 kg)", "marée 4.35 m, coef 0.95", "Bar de 62.5 cm, 2.350 kg", "Sortie super, puis encore 1.250, 2.500 kg"], ex4b = J.exporter({ ...base, sorties: poids4.map((n, i) => ({ ...base.sorties[0], id: `p4-${i}`, notes: n })) }, { sansCoordonnees: true }, T0);
  t("T-EXP-01 : export partagé : une liste de poids reste entière ; un « s » ou un « e » d'un mot n'est jamais pris pour un hémisphère (CT-82)", ex4b.sorties.every((x, i) => x.notes === poids4[i]), JSON.stringify(ex4b.sorties.map((x) => x.notes)));
  // Contrôle n° 5 (CT-93) : formes qui passaient encore ; une seule règle pour le texte, les tableaux et les objets. CT-98 : des heures restent des heures.
  const notes5 = ['{"lat":48.12345,"lon":-4.65432}', "https://carte.example/?lat=48.12345&lon=-4.65432", "48.12345 | -4.65432", "48.12345 & -4.65432", "48.12345 puis -4.65432", "48.12345 vers -4.65432",
    "48 07 24 N 4 39 15 W", "48 07.40 N, 004 39.25 W", "48°07.4 N 4°39.2 W"];
  const obs5 = [{ alt: [48.12345, -4.65432, 12] }, { a: 48.12345, b: -4.65432, c: 12 }, { p: "48.12345", q: "-4.65432" }, { p: 48.12, q: -4.65, vent: 3 }];
  const ex5 = J.exporter({ ...base, sorties: [...notes5.map((n, i) => ({ ...base.sorties[0], id: `n5-${i}`, notes: n })), ...obs5.map((o, i) => ({ ...base.sorties[0], id: `o5-${i}`, notes: "", conditions: { prevues: null, observees: o } }))] }, { sansCoordonnees: true }, T0), tx5 = JSON.stringify(ex5);
  t("T-EXP-01, PF-16 : export partagé : position en JSON ou en adresse dans une note, avec « | », « & », « puis », « vers », en degrés-minutes sans « ° » ou sans « ' », dans un tableau à trois valeurs, un objet à trois nombres, en texte ou à deux décimales : retirée (CT-93)",
    !/48[.,\s]*0?12|4[.,]65|4 39|004|48°|39[.,]2|48 07/.test(tx5) && ex5.sorties.slice(0, notes5.length).every((x) => x.notes.includes("(position retirée)")) && /"vent":3/.test(tx5) && /"c":12/.test(tx5), tx5.slice(0, 1600));
  const garder5 = ["Arrivé 14.30, reparti 15.45", "basses mers 14.30 15.45", "vent 315° 12 nœuds", "Poids 1.250, 2.500 et 3.000 kg"], ex5b = J.exporter({ ...base, sorties: garder5.map((n, i) => ({ ...base.sorties[0], id: `g5-${i}`, notes: n })) }, { sansCoordonnees: true }, T0);
  t("T-EXP-01 : export partagé : des heures (« 14.30 », « 15.45 »), une direction et une vitesse (« 315° 12 nœuds »), des poids restent entiers (CT-98)", ex5b.sorties.every((x, i) => x.notes === garder5[i]), JSON.stringify(ex5b.sorties.map((x) => x.notes)));
  // Relecture séparée de CT-93 : adresse copiée encodée, tirets, « + », hémisphère dans une valeur ; une série de mesures à deux décimales reste.
  const notes6 = ["https://www.google.com/maps/place/48%C2%B007'24.4%22N+4%C2%B039'15.6%22W", "48.12345 - 4.65432", "48.12345 — -4.65432", "+48.12345 +4.65432"];
  const ex6 = J.exporter({ ...base, sorties: [...notes6.map((n, i) => ({ ...base.sorties[0], id: `n6-${i}`, notes: n })), { ...base.sorties[0], id: "o6", notes: "", conditions: { prevues: null, observees: { r: ["48.12345 N", "4.65432 W"], tailles: [52.25, 61.75], vent: [12.25, 14.75] } } }] }, { sansCoordonnees: true }, T0), tx6 = JSON.stringify(ex6);
  t("T-EXP-01, PF-16 : export partagé : lien de carte encodé, tirets, « + », hémisphère dans une valeur : retirés ; séries de mesures à deux décimales gardées (relecture de CT-93)",
    !/48[.,]12|4[.,]65|B007|039/.test(tx6) && ex6.sorties.slice(0, notes6.length).every((x) => x.notes.includes("(position retirée)")) && /"tailles":\[52\.25,61\.75\]/.test(tx6) && /"vent":\[12\.25,14\.75\]/.test(tx6), tx6.slice(0, 1400));
  // P11-R3 (risque mineur du § 10 de la phase 10) : une coordonnée glissée dans un tableau loin de sa voisine, ou une phrase NMEA d'un GPS, ne sort plus.
  const notes7 = ["$GPGGA,123519,4807.038,N,00439.259,W,1,08,0.9,545.4,M,46.9,M,,*47", "$GPRMC,123519,A,4807.038,N,00439.259,W,022.4,084.4,230394,003.1,W*6A", "GPGLL,4807.04,N,00439.26,W", "4807.038,N,00439.259,W"];
  const obs7 = [{ l: [48.12345, "vent", 3, "houle", 1.2, -4.65432] }, { l: [48.12345, 1, 2, 3, 4, 5, 6, -4.65432] }, { p: 48.12345, q: 1, r: 2, s: 3, u: 4, w: -4.65432 }];
  const ex7 = J.exporter({ ...base, sorties: [...notes7.map((n, i) => ({ ...base.sorties[0], id: `n7-${i}`, notes: n })), ...obs7.map((o, i) => ({ ...base.sorties[0], id: `o7-${i}`, notes: "", conditions: { prevues: null, observees: o } }))] }, { sansCoordonnees: true }, T0), tx7 = JSON.stringify(ex7);
  t("T-EXP-01, AC-P9-02, PF-16 (P11-R3) : export partagé : phrase NMEA (GGA, RMC, GLL, ddmm.mmm) et coordonnée séparée de sa voisine dans un tableau ou un objet : retirées",
    !/4807|00439|48\.12|4\.65/.test(tx7) && ex7.sorties.slice(0, notes7.length).every((x) => x.notes.includes("(position retirée)")) && ex7.sorties.slice(notes7.length, notes7.length + 2).every((x) => x.conditions.observees.l === "(position retirée)") && JSON.stringify(ex7.sorties[notes7.length + 2].conditions.observees) === JSON.stringify({ q: 1, r: 2, s: 3, u: 4 }), tx7.slice(0, 1600));
  const garder7 = ["Départ 08.15, retour 11.40 ; 1.250 kg et 0.800 kg", "Cap 270, 12 nœuds, houle 1.20 m"], ex7b = J.exporter({ ...base, sorties: [...garder7.map((n, i) => ({ ...base.sorties[0], id: `g7-${i}`, notes: n })), { ...base.sorties[0], id: "g7-o", notes: "", conditions: { prevues: null, observees: { l: [3, "vent", 12, 1.2, 4] } } }] }, { sansCoordonnees: true }, T0);
  t("T-EXP-01 (P11-R3) : export partagé : heures, poids, cap et vitesse, petits nombres d'un tableau restent entiers", ex7b.sorties.slice(0, 2).every((x, i) => x.notes === garder7[i]) && JSON.stringify(ex7b.sorties[2].conditions.observees) === JSON.stringify({ l: [3, "vent", 12, 1.2, 4] }), JSON.stringify(ex7b.sorties.map((x) => [x.notes, x.conditions])));
  // CT-113 (contrôle séparé de la phase 11) : positions écrites en texte libre qui passaient encore ; les faux positifs de CT-93 restent gardés.
  const notes9 = ["48.12345 nord -4.65432 ouest", "48.12345 nord, 4.65432 ouest", "Lat 48.12345 Long. -4.65432", "position GPS 48.123456 sur -4.654321", "48.12345 (spot) -4.65432", "48.12345 x -4.65432", "48.12345 * -4.65432", "48.1234 − 4.5678", "4812.345N 00439.259W", "N48 07.407 W004 39.259", "N 48 07.407 W 004 39.259", "E 004 39.259 N 48 07.407", "N48°07.407 W004°39.259", "N48 07 W004 39"];
  const garder9 = ["Arrivé 14.30, reparti 15.45", "vent 315° 12 nœuds", "Poids 1.250, 2.500 et 3.000 kg", "Départ 08.15, retour 11.40 ; 1.250 kg et 0.800 kg", "Cap 270, 12 nœuds, houle 1.20 m", "3 bars : 2.350 kg x 2 et 1.800 kg", "Bar 62.5 cm x 2.350 kg", "marée 4.35 m, coef 0.95", "Coef 95 à 14.30, 2 bars sur 3 touches", "ligne 0.2800 mm sur 0.3500 mm", "Poids 2.3456 kg et 1.2345 kg"];
  const ex9 = J.exporter({ ...base, sorties: [...notes9, ...garder9].map((n, i) => ({ ...base.sorties[0], id: `n8-${i}`, notes: n })) }, { sansCoordonnees: true }, T0), passees9 = ex9.sorties.slice(0, notes9.length).filter((x) => /48[.,\s]*0?12|4[.,]65|4[.,]5678|4812|00439|004 39|39[.,]259/.test(x.notes));
  t("T-EXP-01, AC-P9-02, PF-16 (CT-113) : export partagé : « nord … ouest », « Lat … Long. », « sur », « (spot) », « x », « * », signe moins U+2212, NMEA collé, hémisphère collé aux degrés-minutes : retirés", passees9.length === 0 && ex9.sorties.slice(0, notes9.length).every((x) => x.notes.includes("(position retirée)")), passees9.map((x) => x.notes).join(" ; "));
  t("T-EXP-01 (CT-113) : heures, cap, poids, « 2.350 kg x 2 », tailles et coefficients restent entiers", ex9.sorties.slice(notes9.length).every((x, i) => x.notes === garder9[i]), JSON.stringify(ex9.sorties.slice(notes9.length).map((x) => x.notes)));
  // CT-117 : positions rangées dans deux objets ou tableaux imbriqués différents, sous des noms de mesure, après une unité, ou écrites en code (Plus Code,
  // geohash, UTM, Lambert) : retirées ; mesures, heures, mots, identifiants et nombres calculés par l'application : gardés.
  const obs10 = [{ a: { v: 48.12345 }, b: { v: -4.65432 } }, [[48.12345], [-4.65432]], { poidsA: 48.12345, poidsB: -4.65432 }, { poidsA: 48.123, poidsB: -4.654 }, { m: [{ x1: 48.12345 }] }];
  const prevues10 = { coef: 95, ventMs: 5.83333 }, inst10 = { ...base.sorties[0].instantane, favorabiliteModele: 63.27894 };
  const ex10 = J.exporter({ ...base, sorties: obs10.map((o, i) => ({ ...base.sorties[0], id: `o10-${i}`, notes: "", conditions: { prevues: prevues10, observees: o }, ...(i === 4 ? { autre: { k: [-4.65432] } } : {}) })), illisibles: [{ z: [[48.12345]], w: { k: -4.65432 } }] }, { sansCoordonnees: true }, T0), tx10 = JSON.stringify(ex10);
  t("T-EXP-01, AC-P9-02, PF-16 (CT-117) : export partagé : deux nombres d'une position dans deux objets ou tableaux imbriqués, sous des noms de mesure, ou entre les observations et un autre champ : retirés",
    !/48\.12|4\.65|48\.123|4\.654/.test(tx10) && ex10.sorties.every((x) => JSON.stringify(x.conditions.prevues) === JSON.stringify(prevues10)), tx10.slice(0, 1800));
  const notes10 = ["8CVV7GXH+2V", "7GXH+2V Brest", "spot gbsuv7z3 ici", "30U 412345 5364321", "X 145678 Y 6845321", "145678, 6845321", "48.123 kg, -4.654", "48.123 sur le spot à -4.654", "lat 48.123 (le spot) -4.654"];
  const garder10 = ["Poids 1.250 kg, 0.800 kg", "spectre et spots", "Tel 0298123456", "Prix 1250000 et 2500000", "2+2=4", "Bar 62.5 cm x 2.350 kg", "Arrivé 14.30, reparti 15.45", "ligne 0.280 mm sur 0.350 mm", "Coef 95 à 14.30, 2 bars sur 3 touches"];
  const ex10b = J.exporter({ ...base, sorties: [...notes10, ...garder10].map((n, i) => ({ ...base.sorties[0], id: `n10-${i}`, notes: n })) }, { sansCoordonnees: true }, T0);
  const ex10c = J.exporter({ ...base, sorties: [{ ...base.sorties[0], id: "s-mjq9kz1p", notes: "", instantane: inst10, conditions: { prevues: prevues10, observees: { tailles: [52.25, 61.75], vent: [12.25, 14.75], l: [3, "vent", 12, 1.2, 4] } } }] }, { sansCoordonnees: true }, T0).sorties[0];
  t("T-EXP-01, AC-P9-02, PF-16 (CT-117) : export partagé : Plus Code, geohash, UTM, Lambert, « 48.123 kg, -4.654 » : retirés", ex10b.sorties.slice(0, notes10.length).every((x) => x.notes.includes("(position retirée)") && !/7GXH|gbsuv|412345|145678|48\.123/.test(x.notes)), JSON.stringify(ex10b.sorties.slice(0, notes10.length).map((x) => x.notes)));
  t("T-EXP-01 (CT-117) : poids, mots, téléphone, prix, heures, identifiant, séries de mesures et nombres calculés par l'application restent entiers",
    ex10b.sorties.slice(notes10.length).every((x, i) => x.notes === garder10[i]) && ex10c.id === "s-mjq9kz1p" && JSON.stringify(ex10c.instantane) === JSON.stringify(inst10) && JSON.stringify(ex10c.conditions) === JSON.stringify({ prevues: prevues10, observees: { tailles: [52.25, 61.75], vent: [12.25, 14.75], l: [3, "vent", 12, 1.2, 4] } }), JSON.stringify([ex10b.sorties.slice(notes10.length).map((x) => x.notes), ex10c]));
  // Relecture de CT-117 : l'entrée V2 BATEAU reprise (`origineV2`, moyennes non arrondies de ses conditions) et les tailles en cm restent.
  const v2b = { date: "2026-08-01", start: "06:00", end: "09:00", catches: [{ sp: "bar", n: 2 }], note: "deux bars", cond: { period: 8.583333333333334, swellPeriod: 11.416666666666666, sst: 18.233333333333334, tideH: 3.4166666666666665, swell: 1.2833333333333334 } };
  const ex10d = J.exporter({ ...base, sorties: [{ ...base.sorties[0], id: "v2b", mode: "BATEAU", notes: "taille 45.125 cm, 38.500", origineV2: v2b }] }, { sansCoordonnees: true }, T0).sorties[0];
  t("T-EXP-01, BAT-01 (relecture de CT-117) : export partagé : l'entrée V2 BATEAU reprise et ses conditions restent entières ; « 45.125 cm, 38.500 » reste", JSON.stringify(ex10d.origineV2) === JSON.stringify(v2b) && ex10d.notes === "taille 45.125 cm, 38.500", JSON.stringify(ex10d));
  const v2p = J.exporter({ ...base, sorties: [{ ...base.sorties[0], id: "v2p", mode: "BATEAU", origineV2: { cond: { tideH: 48.12345, period: -4.65432, sst: 18.25 }, spot: { heureA: 48.1234, heureB: -4.6543 } } }] }, { sansCoordonnees: true }, T0).sorties[0];
  t("T-EXP-01, PF-16 (relecture de CT-117) : export partagé : une position rangée dans l'entrée V2 reprise, sous des noms de météo ou d'heure, est retirée ; la vraie moyenne reste", !/48\.12|4\.65/.test(JSON.stringify(v2p)) && v2p.origineV2?.cond?.sst === 18.25, JSON.stringify(v2p.origineV2));
  // Contrôle séparé de la phase 11 (29 déc. 2026) : une coordonnée écrite dans le nom d'un spot personnel ou du pêcheur ne sort pas non plus ;
  // l'export complet (case décochée) garde les noms tels quels.
  const nomme = { ...base, pecheur: { ...base.pecheur, nom: "Yann 48.12345 -4.65432" }, spots: [{ id: "perso-n", nom: "Roche 48.12345 -4.65432", lat: 48.12345, lon: -4.65432 }] };
  const ex8 = J.exporter(nomme, {}, T0), tx8 = JSON.stringify({ p: ex8.pecheur, s: ex8.spotsPersonnels }), ex8c = J.exporter(nomme, { sansCoordonnees: false }, T0);
  t("T-EXP-01, AC-P9-02, PF-16 (contrôle de la phase 11) : export partagé : coordonnée dans le nom d'un spot personnel ou du pêcheur retirée ; export complet inchangé",
    !/48\.12|4\.65/.test(tx8) && /^Roche /.test(ex8.spotsPersonnels[0].nom) && ex8.pecheur.id === base.pecheur.id && ex8c.spotsPersonnels[0].nom === "Roche 48.12345 -4.65432" && ex8c.pecheur.nom === "Yann 48.12345 -4.65432", tx8);
}
// ——— Migrations de schéma (OFF-04) ———
{
  const ancien = { schema: "spumy-journal", sorties: riche.sorties, pecheur: { id: "p-1" }, champFutur: { a: 1 } }, m = J.migrer(structuredClone(ancien));
  t("OFF-04 : journal d'une version antérieure : rubriques absentes ajoutées, chaque sortie et chaque champ inconnu gardés", m.change === true && JSON.stringify(m.etat.sorties) === JSON.stringify(riche.sorties) && m.etat.pecheur.id === "p-1" && m.etat.champFutur.a === 1
    && Array.isArray(m.etat.spots) && Array.isArray(m.etat.versionsAjustement) && m.etat.version === J.etatVide().version);
  t("OFF-04 : relue, la migration ne change plus rien", J.migrer(m.etat).change === false && J.migrer(riche).etat === riche);
  t("OFF-04 : journal d'une version plus récente, ou contenu étranger : refusé, jamais pris pour un journal vide", /plus récente/.test(J.migrer({ ...riche, version: 99 }).refus) && [null, 3, {}, { schema: "autre", sorties: [] }].every((x) => /illisible/.test(J.migrer(x).refus)));
}
// ——— Note ajustée dans la journée (T-AJ-03, AC-P8-04) ———
{
  const dossier = path.join(racine, "data/spots/fiches"), reg = JSON.parse(fs.readFileSync(path.join(racine, "data/maree/ports.json"), "utf8"));
  // Fiches rendues complètes pour l'essai (sécurité et plage connues), pour avoir des notes publiées en nombre.
  const spots = fs.readdirSync(dossier).filter((f) => f.endsWith(".json")).sort().map((f) => lireFiche(JSON.parse(fs.readFileSync(path.join(dossier, f), "utf8"))));
  const N = Date.UTC(2026, 11, 10, 6), hs = Array.from({ length: 48 }, (_, i) => Date.UTC(2026, 11, 10) / 1000 + i * 3600), plat = (v) => hs.map(() => v);
  const serie = (p) => { const h = { time: hs, wind_speed_10m: plat(4), wind_gusts_10m: plat(6), wind_direction_10m: plat(315), cloud_cover: plat(30) }; return serieOpenMeteo({ principal: { latitude: p.lat, longitude: p.lon, hourly: h }, second: { latitude: p.lat, longitude: p.lon, hourly: h }, marine: { latitude: p.lat, longitude: p.lon, hourly: { time: hs, wave_height: plat(0.5), sea_surface_temperature: plat(11) } }, poste: p, recupereLe: N - 30 * 6e4 }); };
  const o = { spots, dateISO: "2026-12-10", registre: reg, maintenantMs: N, vigilance: { lue: false }, series: Object.fromEntries(spots.map((s) => [s.id, serie(s)])), trajets: Object.fromEntries(spots.map((s) => [s.id, trajetDe({ id: s.id, poste: { lat: s.lat, lon: s.lon } }, { lat: 48.3904, lon: -4.4861 })])) };
  const tout = (j) => Object.fromEntries([...j.top, ...j.documentes, ...j.aVerifier, ...j.nonRecommandes, ...j.exclus].map((v) => [v.id, v]));
  const av = tout(journeeBord(o)), ajuste = { etat: "mixte", multiplicateur: 0.8, theta: 0.8, q05: 0.5, q95: 1.1, part: 0.4, limiteParBorne: true, sorties: 8, avecPrise: 2 };
  const ap = tout(journeeBord({ ...o, ajustements: Object.fromEntries(spots.map((s) => [s.id, ajuste])) })), ids = Object.keys(av), nombres = ids.filter((id) => av[id].fav.niveau === "nombre");
  t("T-AJ-03, AC-P8-04 : l'ajustement ne change ni la sécurité, ni « à vérifier », ni la Confiance, ni la publication", ids.length === 123 && ids.every((id) => av[id].etat === ap[id].etat && av[id].aVerifier === ap[id].aVerifier && av[id].confiance.texte === ap[id].confiance.texte && av[id].fav.niveau === ap[id].fav.niveau && av[id].groupe === ap[id].groupe && JSON.stringify(av[id].raisons) === JSON.stringify(ap[id].raisons)));
  t("AC-P8-02 : un seul chiffre, ajusté, sur la pastille, le texte et la jauge ; une fourchette n'est jamais ajustée", nombres.length > 5 && nombres.every((id) => ap[id].fav.nombre === Math.round(av[id].fav.nombre * 0.8) && ap[id].fav.pastille.texte === String(ap[id].fav.nombre) && ap[id].ajustement.noteModele === av[id].fav.nombre) && ids.filter((id) => !nombres.includes(id)).every((id) => ap[id].fav.texte === av[id].fav.texte));
}
console.log(`[journal-v3] ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
