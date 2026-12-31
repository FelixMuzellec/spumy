// Phase 11 V3 — sensibilité et Monte Carlo du moteur BORD V3 (P11-MC ; référentiel § PHASE 11, puce 5). L'épreuve Monte Carlo de la phase 8 portait
// sur le moteur V2 ; celle-ci rejoue le moteur V3 (src/bord/v3) sur les 123 fiches, un jour fixé, en perturbant ses entrées dans leurs incertitudes :
// vent moyen et rafales (± 25 %, un modèle contre l'autre), houle (± 0,3 m), décalage d'une heure de la prévision, une heure de donnée manquante.
// Contrôles : (1) une donnée de sécurité manquante n'est jamais « au vert » (SEC-02) ; (2) plus de vent ne rend jamais un créneau plus sûr (le pire
// l'emporte, SEC-01) ; (3) la Confiance seule ne change jamais le rang (PF-08) ; (4) part des rangs stables mesurée, puis écrite dans
// docs/rapports/v3/PHASE-11-MONTE-CARLO.json, que le test compare au calcul (déterministe : graines fixes, jour fixé, aucune heure du passage).
// Usage : node tests/monte-carlo-v3.mjs [--ecrire]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { noter } from "./controles.mjs";
import { classer, evaluerJournee, lireFiche, serieOpenMeteo } from "../src/bord/v3/index.js";
import { ETATS, securite } from "../src/bord/v3/securite.js";
import { forceBeaufort } from "../src/bord/v3/favorabilite.js";
import { meteoCreneau } from "../src/bord/v3/meteo.js";

let pass = 0, fail = 0;
const t = (nom, ok, detail = "") => { noter(nom, ok); if (ok) pass++; else { fail++; console.log(`✗ ${nom}${detail ? ` — ${detail}` : ""}`); } };
const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), SORTIE = path.join(racine, "docs/rapports/v3/PHASE-11-MONTE-CARLO.json");
const R = JSON.parse(fs.readFileSync(path.join(racine, "data/maree/ports.json"), "utf8"));
const dossier = path.join(racine, "data/spots/fiches");
const spots = fs.readdirSync(dossier).filter((f) => f.endsWith(".json")).sort().map((f) => lireFiche(JSON.parse(fs.readFileSync(path.join(dossier, f), "utf8"))));
const JOUR = "2026-10-15", DEBUT = Date.parse(`${JOUR}T00:00:00Z`) - 24 * 36e5, N_H = 72, MAINTENANT = Date.parse(`${JOUR}T04:00:00Z`), TIRAGES = 40;

/** Générateur déterministe (mulberry32). @param {number} a */
const hasard = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
/** Journée de référence : vent qui monte l'après-midi (rafales de force 3 à 4), houle faible, direction connue. @param {number} h heure UTC 0..71 */
const ref = (h) => { const k = (h % 24) / 24; return { vent: 3 + 2 * Math.sin(Math.PI * k), rafales: 5 + 2.5 * Math.sin(Math.PI * k), dir: 290, nuages: 40, houle: 0.4 + 0.3 * Math.sin(Math.PI * k) }; };
/**
 * Série Open-Meteo d'un spot. `p` : perturbation { fv, fr, fv2, dh, decal, trou } ; `trou` : heure dont le vent et les rafales manquent (null : aucune).
 * @param {any} spot @param {any} p
 */
const serie = (spot, p) => {
  const h = Array.from({ length: N_H }, (_, i) => DEBUT + i * 36e5), v = (/** @type {number} */ i) => ref(Math.min(N_H - 1, Math.max(0, i + p.decal)));
  const rep = (/** @type {number} */ fv, /** @type {number} */ fr) => ({ latitude: spot.lat, longitude: spot.lon, hourly: { time: h.map((x) => x / 1000),
    wind_speed_10m: h.map((_, i) => (i === p.trou ? null : v(i).vent * fv)), wind_gusts_10m: h.map((_, i) => (i === p.trou ? null : v(i).rafales * fr)), wind_direction_10m: h.map((_, i) => v(i).dir), cloud_cover: h.map((_, i) => v(i).nuages) } });
  return serieOpenMeteo({ principal: rep(p.fv, p.fr), second: rep(p.fv2, p.fr), marine: { latitude: spot.lat, longitude: spot.lon, hourly: { time: h.map((x) => x / 1000), wave_height: h.map((_, i) => Math.max(0, v(i).houle + p.dh)), sea_surface_temperature: h.map(() => 14) } }, poste: spot, recupereLe: MAINTENANT - 36e5 });
};
const journee = (/** @type {any} */ p) => spots.map((s, k) => ({ s, j: evaluerJournee(s, JOUR, { registre: R, serie: serie(s, p), maintenantMs: MAINTENANT, trajetMin: 10 + (k * 7) % 50, trajetVerifie: true }) }));
// Ordre proposé, comme Home : les spots documentés (Top), puis les « à vérifier » ; les fiches sans sécurité documentée restent « à vérifier » (K-08).
const top = (/** @type {ReturnType<typeof journee>} */ l) => { const c = classer(l.map((x) => x.j.resume)); return [...c.top, ...c.aVerifier].map((s) => s.id); };
const rangEtat = (/** @type {string} */ e) => ETATS.indexOf(/** @type {any} */ (e));

const base = { fv: 1, fr: 1, fv2: 1, dh: 0, decal: 0, trou: null }, J0 = journee(base), T0 = top(J0);
t("P11-MC : journée de référence évaluée sur les 123 fiches, au moins trois spots proposés", spots.length === 123 && T0.length >= 3, `${spots.length} fiches, proposés ${T0.join(", ")}`);

const r = hasard(20261229), tirages = [];
let inconnuAuVert = 0, moinsPrudent = 0, creneaux = 0, sansTrouAuVert = 0;
for (let n = 0; n < TIRAGES; n++) {
  const u = () => r() * 2 - 1;
  const p = { fv: 1 + 0.25 * u(), fr: 1 + 0.25 * u(), fv2: 1 + 0.25 * u(), dh: 0.3 * u(), decal: Math.round(u()), trou: 24 + Math.floor(r() * 24) };
  const J = journee(p);
  // (1) une heure de vent manquante dans le jour : aucun créneau qui la touche n'est « au vert » (SEC-02).
  // Postes documentés de bout en bout (fermeture lue, accès hors marée, engagement et houle maximale connus) : seule la météo peut manquer. Créneau de
  // 3 h autour de l'heure manquante.
  spots.forEach((sp) => { const a = DEBUT + (p.trou - 1) * 36e5, b = a + 3 * 36e5, doc = { fermetureOfficielle: false, isolement: false, rade: false, engagement: 1, houleMaxM: 2, nuit: false, coef: 70 };
    const avec = securite({ ...doc, ...meteoCreneau(serie(sp, p), a, b, MAINTENANT, forceBeaufort) }), sans = securite({ ...doc, ...meteoCreneau(serie(sp, { ...p, trou: null }), a, b, MAINTENANT, forceBeaufort) });
    creneaux++; if (avec.etat === "SAFE") inconnuAuVert++; if (sans.etat === "SAFE") sansTrouAuVert++; });
  // (2) le même tirage avec 30 % de vent en plus : jamais un état plus sûr, créneau par créneau.
  const Jp = journee({ ...p, fv: p.fv * 1.3, fr: p.fr * 1.3, fv2: p.fv2 * 1.3 });
  J.forEach(({ j }, k) => j.creneaux.forEach((c, i) => { const d = Jp[k].j.creneaux[i]; if (d && rangEtat(d.ev.securite.etat) < rangEtat(c.ev.securite.etat)) moinsPrudent++; }));
  // Tirage sans heure manquante, pour la stabilité du rang.
  const Js = journee({ ...p, trou: null }), Ts = top(Js);
  tirages.push({ premier: Ts[0] === T0[0], top3: Ts.slice(0, 3).filter((id) => T0.slice(0, 3).includes(id)).length, nonRecommandes: Js.filter(({ j }) => j.resume.securite === "DANGER" || j.resume.securite === "BLOCKED").length });
}
// L'épreuve porte : sans l'heure manquante, des créneaux qui la touchent seraient « au vert ».
t("P11-MC, SEC-02 : 40 tirages × 123 postes documentés, une heure de vent manquante : aucun créneau qui la touche « au vert » (au vert sans le trou : au moins un)", inconnuAuVert === 0 && sansTrouAuVert > 0, `${inconnuAuVert} sur ${creneaux} créneaux ; ${sansTrouAuVert} au vert sans le trou`);
t("P11-MC, SEC-01 : 40 tirages, 30 % de vent en plus : aucun créneau devenu plus sûr", moinsPrudent === 0, `${moinsPrudent} créneaux`);

// (3) Confiance seule changée : même Top, même ordre (PF-08).
{
  const l = J0.map((x) => x.j.resume), autre = l.map((s, i) => ({ ...s, confiance: (i * 37) % 100, confianceNiveau: i % 2 ? "Faible" : "Élevée" }));
  const c2 = classer(autre); t("P11-MC, PF-08 : la Confiance seule ne change ni les spots proposés ni leur ordre", JSON.stringify([...c2.top, ...c2.aVerifier].map((s) => s.id)) === JSON.stringify(T0));
}

// (4) Part des rangs stables : mesurée ici, écrite à côté du rapport ; le fichier écrit doit être celui du calcul.
const mesure = { jour: JOUR, fiches: spots.length, tirages: TIRAGES, graine: 20261229, perturbations: "vent et rafales ± 25 % (deux modèles), houle ± 0,3 m, prévision décalée d'une heure au plus",
  premierInchange: Math.round((tirages.filter((x) => x.premier).length / TIRAGES) * 1000) / 10,
  top3Communs: Math.round((tirages.reduce((a, x) => a + x.top3, 0) / (TIRAGES * Math.min(3, T0.length))) * 1000) / 10,
  nonRecommandesMin: Math.min(...tirages.map((x) => x.nonRecommandes)), nonRecommandesMax: Math.max(...tirages.map((x) => x.nonRecommandes)), topReference: T0 };
console.log(`[monte-carlo-v3] premier spot inchangé : ${mesure.premierInchange} % des tirages ; Top 3 en commun : ${mesure.top3Communs} % ; non recommandés : ${mesure.nonRecommandesMin} à ${mesure.nonRecommandesMax}`);
if (process.argv.includes("--ecrire")) fs.writeFileSync(SORTIE, `${JSON.stringify(mesure, null, 2)}\n`);
t("P11-MC : part des rangs stables écrite (docs/rapports/v3/PHASE-11-MONTE-CARLO.json), égale au calcul (node tests/monte-carlo-v3.mjs --ecrire)", fs.existsSync(SORTIE) && fs.readFileSync(SORTIE, "utf8") === `${JSON.stringify(mesure, null, 2)}\n`);

console.log(`[monte-carlo-v3] ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
