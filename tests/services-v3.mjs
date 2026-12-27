// Phase 10 V3 — services communs : position (src/core/position) et routage IGN (src/core/routage). Tests du catalogue
// docs/specifications-v3/07-ACCEPTATION-ET-TESTS.md § 6 (T-POS-01 à 03, T-RTE-01 à 04), sans réseau : le client IGN est
// éprouvé avec un faux `fetch` (délais, nouvel essai, Retry-After, quota, annulation). Usage : node tests/services-v3.mjs
import { noter } from "./controles.mjs";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as P from "../src/core/position/position.js";
import * as R from "../src/core/routage/routage.js";
import * as IGN from "../src/core/routage/ign.js";
import * as OM from "../src/core/meteo/openmeteo.js";
import * as VG from "../src/core/meteo/vigilance.js";
import * as RELAIS from "../scripts/relais-vigilance/worker.mjs";
import { reglePrevision, regleVigilance, securite } from "../src/bord/v3/securite.js";
import { noeuds, vigilance as texteVigilance } from "../src/app/presentation/index.js";
import { evaluerJournee, forceBeaufort, lireFiche, meteoCreneau, serieOpenMeteo } from "../src/bord/v3/index.js";
import { dimDonnees } from "../src/bord/v3/confiance.js";
import { creneauxDuJour } from "../src/bord/v3/creneaux.js";
import { jourHeure } from "../src/app/v3/meteo-donnees.js";
import * as PR from "../src/app/v3/positions.js";
import { communeDe } from "../src/app/v3/services.js";

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
let pass = 0, fail = 0;
const t = (nom, ok, detail = "") => { noter(nom, ok); if (ok) pass++; else { fail++; console.log(`✗ ${nom}${detail ? ` — ${detail}` : ""}`); } };
const N = Date.UTC(2026, 11, 10, 8);

// ——— Position ———
{
  const p = P.positionAppareil({ latitude: 49.1748, longitude: -1.5902, accuracy: 30 }, N, "Pirou");
  t("POS-04 : contrat de position (source, précision gardée, validité de 15 min, explicite)", p.source === "DEVICE" && p.precisionM === 30 && Date.parse(p.validUntil) - N === 15 * 6e4 && p.explicit === true);
  t("POS-05 : puce « Pirou · auto · ±30 m » ; manuel « Crozon · manuel »", P.libelle(p, N) === "Pirou · auto · ±30 m" && P.libelle(P.positionManuelle({ lat: 48.22, lon: -4.5, label: "Crozon" }, N), N) === "Crozon · manuel");
  const imp = P.positionAppareil({ latitude: 49.17, longitude: -1.59, accuracy: 2500 }, N, "Pirou");
  t("POS-04 : position imprécise jamais rendue précise (±2 km, temps approximatifs)", imp.precisionM === 2500 && /±2 km/.test(P.libelle(imp, N)) && P.etatPosition({ position: imp, permission: "granted", maintenantMs: N }).cle === "imprecise");
  const cas = [
    [{ position: null, permission: "prompt", premierLancement: true }, "premier"], [{ position: null, permission: "denied" }, "refusee"],
    [{ position: null, permission: "unavailable" }, "indisponible"], [{ position: null, permission: "prompt" }, "aucune"],
    [{ position: imp, permission: "granted" }, "imprecise"], [{ position: p, permission: "granted", maintenantMs: N + 3 * 36e5 }, "ancienne"],
    [{ position: p, permission: "granted", enLigne: false }, "horsReseau"], [{ position: p, permission: "granted", rechercheEchec: true }, "recherche"],
    [{ position: p, permission: "granted", aucunSpot: true }, "aucunSpot"],
  ];
  const vus = cas.map(([e, cle]) => { const r = P.etatPosition({ maintenantMs: N, ...e }); return r.cle === cle && r.puce && r.quoi && r.pourquoi && r.queFaire; });
  t("T-POS-01 : les 9 états, chacun avec quoi, pourquoi, que faire", vus.every(Boolean) && new Set(cas.map((c) => c[1])).size === 9, vus.map((v, i) => (v ? "" : cas[i][1])).join(" "));
  t("POS-02 : sans position, rien n'est inventé (aucune position, phrase d'aide)", P.etatPosition({ position: null, permission: "denied", maintenantMs: N }).puce === "Position refusée · manuel");
  t("T-POS-01 : ancienne → « il y a 3 h »", /il y a 3 h/.test(P.etatPosition({ position: p, permission: "granted", maintenantMs: N + 3 * 36e5 }).puce));
  const a = P.cleCache({ lat: 48.40001, lon: -4.50001 }), b = P.cleCache({ lat: 48.40031, lon: -4.50031 }), c = P.cleCache({ lat: 48.4012, lon: -4.5 });
  t("T-POS-03 : clé de cache arrondie à 100 m (deux points à 40 m : même clé ; à 130 m : autre clé)", a === b && a !== c, `${a} ${b} ${c}`);
  t("POS-03 : coordonnées collées (« 48,57 -4,60 », « 48.57, -4.60 ») ; texte libre refusé", P.lireCoordonnees("48,57 -4,60")?.lon === -4.6 && P.lireCoordonnees("48.57, -4.60")?.lat === 48.57 && P.lireCoordonnees("Brest") === null);
  t("POS-04 : coordonnées absurdes refusées", P.positionAppareil({ latitude: 120, longitude: 0 }, N) === null && P.positionManuelle({ lat: NaN, lon: 0, label: "x" }, N) === null);
}

// ——— T-POS-02 et T-RTE-03 : hôtes appelés, aucune localisation par l'adresse IP, aucun routage en BATEAU ———
{
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
  const src = walk(path.join(racine, "src")).filter((f) => /\.(m?js|jsx)$/.test(f));
  const ip = /ipapi|ipinfo|ip-api|geoip|ipgeolocation|ipify|freegeoip|extreme-ip|ipdata\.co|ipregistry/i;
  const fautifs = src.filter((f) => ip.test(fs.readFileSync(f, "utf8"))).map((f) => path.relative(racine, f));
  t("T-POS-02 : aucun service de localisation par l'adresse IP dans le code (V3-010, PRV-03)", fautifs.length === 0, fautifs.join(", "));
  const hotes = [...fs.readFileSync(path.join(racine, "src/core/routage/ign.js"), "utf8").matchAll(/https:\/\/([a-z0-9.-]+)/g)].map((m) => m[1]);
  t("PRV-03 : le client de routage n'appelle que data.geopf.fr", hotes.length > 0 && hotes.every((h) => h === "data.geopf.fr"), hotes.join(","));
  const bateau = walk(path.join(racine, "src/bateau")).filter((f) => /core\/routage|core\/ign|data\.geopf\.fr/.test(fs.readFileSync(f, "utf8")));
  t("T-RTE-03 : aucun appel IGN ni routage dans le mode BATEAU", bateau.length === 0, bateau.join(","));
}

// ——— Routage ———
{
  // Zone carrée d'environ 60 km de côté autour de (48,4 ; -4,4).
  const zone = { type: "Polygon", coordinates: [[[-4.8, 48.13], [-4.0, 48.13], [-4.0, 48.67], [-4.8, 48.67], [-4.8, 48.13]]] };
  const depart = { lat: 48.4, lon: -4.4 };
  t("T-RTE-01 : accès au centre de la zone → gardé", R.triIsochrone({ lat: 48.4, lon: -4.4 }, zone) === "dedans");
  t("T-RTE-01 : accès à moins de 3 km du bord → tranché par l'itinéraire", R.triIsochrone({ lat: 48.66, lon: -4.4 }, zone) === "marge" && R.triIsochrone({ lat: 48.69, lon: -4.4 }, zone) === "marge");
  t("T-RTE-01 : accès loin dehors → exclu", R.triIsochrone({ lat: 49.0, lon: -4.4 }, zone) === "dehors");
  const tri = R.trier([{ id: "a", acces: { lat: 48.4, lon: -4.4 }, poste: { lat: 48.4, lon: -4.41 } }, { id: "b", poste: { lat: 48.665, lon: -4.4 } }, { id: "c", poste: { lat: 49.2, lon: -4.4 } }], depart, zone);
  t("T-RTE-01 : tri des spots (gardé, marge, exclu), le point d'accès servant quand il est connu", tri.garder.join() === "a" && tri.marge.join() === "b" && tri.exclus.join() === "c", JSON.stringify(tri));
  const v = R.trajet({ id: "x", acces: { lat: 48.5, lon: -4.5 }, poste: { lat: 48.5, lon: -4.51 } }, depart, { itineraireMin: 59.6, at: "2026-12-10T08:00:00Z" });
  t("RTE-02 : temps vérifié : fournisseur, heure, « 60 min » (arrondi)", v.statut === "verifie" && v.fournisseur === "IGN" && v.at && R.texteTrajet(v) === "60 min");
  const e = R.trajet({ id: "x", poste: { lat: 48.5, lon: -4.5 } }, depart, { itineraireMin: null });
  t("T-RTE-02 : service en panne → « ~N min, estimation », jamais « vérifié »", e.statut === "estimation" && e.fournisseur === null && /^~\d+ min jusqu'au poste, estimation$/.test(R.texteTrajet(e)));
  t("T-RTE-04 : sans point d'accès → « jusqu'au poste » (04 § 7 : « ~25 min jusqu'au poste, estimation ») ; avec accès, sans la mention", /^~\d+ min jusqu'au poste, estimation$/.test(R.texteTrajet(e)) && !/jusqu'au poste/.test(R.texteTrajet(v)));
  t("dégradé : vol d'oiseau × 1,4 sur 60 km/h (10 km → 14 min)", R.estimationMin({ lat: 0, lon: 0 }, { lat: 0.0899322, lon: 0 }) === 14);
  t("position imprécise → temps « approximatif », jamais présenté comme exact", /approximatif/.test(R.texteTrajet(R.trajet({ id: "x", poste: depart }, depart, { itineraireMin: 20, precisionM: 2500 }))));
  const panne = R.trier([{ id: "p", poste: { lat: 48.45, lon: -4.45 } }, { id: "q", poste: { lat: 49.4, lon: -4.4 } }], depart, null);
  t("isochrone en panne : tri par l'estimation, marquée comme telle", panne.garder.join() === "p" && panne.exclus.join() === "q");
}

// ——— Client IGN : délais, nouvel essai, Retry-After, quota, annulation ———
{
  const reponse = (status, json = {}, h = {}) => ({ status, headers: { get: (n) => h[n] ?? null }, json: async () => json });
  const faux = (suite) => { const appels = []; return { appels, fetch: async (u) => { appels.push(u); const r = suite.shift(); if (r instanceof Error) throw r; return r; } }; };
  const attentes = [], attendre = async (ms) => { attentes.push(ms); };
  const iti = { duration: 1800, distance: 30000, timeUnit: "second", distanceUnit: "meter" };
  let f = faux([reponse(503), reponse(200, iti)]);
  let r = await IGN.itineraire({ lon: -4.4, lat: 48.4 }, { lon: -4.5, lat: 48.5 }, { fetch: f.fetch, attendre, alea: () => 0.5 });
  t("IGN : 503 puis 200 → un seul nouvel essai après 1 s + aléa, réponse validée (30 min)", r.ok && r.value.minutes === 30 && f.appels.length === 2 && attentes.at(-1) === 1250, JSON.stringify(r));
  f = faux([reponse(503), reponse(503), reponse(200, iti)]);
  r = await IGN.itineraire({ lon: -4.4, lat: 48.4 }, { lon: -4.5, lat: 48.5 }, { fetch: f.fetch, attendre });
  t("IGN : jamais plus d'un nouvel essai", !r.ok && f.appels.length === 2 && r.error.code === "SERVICE_ERREUR");
  f = faux([reponse(502, {}, { "Retry-After": "4" }), reponse(200, iti)]);
  r = await IGN.itineraire({ lon: -4.4, lat: 48.4 }, { lon: -4.5, lat: 48.5 }, { fetch: f.fetch, attendre });
  t("IGN : Retry-After de 4 s suivi", r.ok && attentes.at(-1) === 4000);
  f = faux([reponse(503, {}, { "Retry-After": "60" }), reponse(200, iti)]);
  r = await IGN.itineraire({ lon: -4.4, lat: 48.4 }, { lon: -4.5, lat: 48.5 }, { fetch: f.fetch, attendre });
  t("IGN : Retry-After de plus de 10 s → pas de nouvel essai", !r.ok && f.appels.length === 1);
  f = faux([reponse(429)]);
  r = await IGN.itineraire({ lon: -4.4, lat: 48.4 }, { lon: -4.5, lat: 48.5 }, { fetch: f.fetch, attendre });
  t("IGN : 429 → SERVICE_QUOTA, aucun nouvel essai", !r.ok && r.error.code === "SERVICE_QUOTA" && f.appels.length === 1);
  f = faux([reponse(404)]);
  r = await IGN.itineraire({ lon: -4.4, lat: 48.4 }, { lon: -4.5, lat: 48.5 }, { fetch: f.fetch, attendre });
  t("IGN : 404 → pas de nouvel essai", !r.ok && f.appels.length === 1);
  f = faux([new TypeError("réseau"), reponse(200, iti)]);
  r = await IGN.itineraire({ lon: -4.4, lat: 48.4 }, { lon: -4.5, lat: 48.5 }, { fetch: f.fetch, attendre });
  t("IGN : erreur réseau puis 200 → nouvel essai", r.ok && f.appels.length === 2);
  f = faux([reponse(200, { duration: 1, distance: 900000, timeUnit: "second", distanceUnit: "meter" })]);
  r = await IGN.itineraire({ lon: -4.4, lat: 48.4 }, { lon: -4.5, lat: 48.5 }, { fetch: f.fetch, attendre });
  t("IGN : réponse absurde refusée (SERVICE_REPONSE_INVALIDE), jamais un temps vérifié", !r.ok && r.error.code === "SERVICE_REPONSE_INVALIDE");
  const ctrl = new AbortController(); ctrl.abort();
  const lent = async (u, init) => new Promise((res, rej) => { init.signal.addEventListener("abort", () => rej(new Error("annulé"))); if (init.signal.aborted) rej(new Error("annulé")); });
  r = await IGN.itineraire({ lon: -4.4, lat: 48.4 }, { lon: -4.5, lat: 48.5 }, { fetch: lent, attendre, signal: ctrl.signal });
  t("IGN : annulation au changement de position → aucun nouvel essai, erreur rendue", !r.ok);
  // File : 4 appels par seconde au plus (horloge simulée).
  let horloge = 0; const departs = [];
  const q = IGN.file(4, () => horloge, async (ms) => { horloge += ms; });
  await Promise.all(Array.from({ length: 9 }, () => q(async () => { departs.push(horloge); })));
  t("IGN : file unique, 4 appels par seconde au plus", departs.slice(0, 4).every((x) => x === 0) && departs[4] >= 1000 && departs[8] >= 2000, departs.join(","));
}

// ——— Open-Meteo (06 § 3 ; DAT-01, DAT-02, PRV-03, AP-04, PT9-01) ———
{
  const H0 = Date.UTC(2026, 11, 10, 0) / 1000, n = 72, heures = Array.from({ length: n }, (_, i) => H0 + i * 3600), plat = (v) => heures.map(() => v);
  const arome = (o) => (o.sansArome ? {} : { wind_speed_10m_meteofrance_seamless: plat(5), wind_gusts_10m_meteofrance_seamless: plat(7), wind_direction_10m_meteofrance_seamless: plat(300), cloud_cover_meteofrance_seamless: plat(40) });
  const point = (lat, lon, o = {}) => ({ latitude: lat, longitude: lon, hourly: { time: heures, ...arome(o),
    wind_speed_10m_ecmwf_ifs025: plat(6), wind_gusts_10m_ecmwf_ifs025: plat(8), wind_direction_10m_ecmwf_ifs025: plat(310), cloud_cover_ecmwf_ifs025: plat(50) } });
  const mar = (lat, lon) => ({ latitude: lat, longitude: lon, hourly: { time: heures, wave_height: plat(0.8), sea_surface_temperature: plat(11.5) } });
  const coords = (u, k) => new URL(u).searchParams.get(k).split(",").map(Number);
  /** Faux service : réponses multi-points ; `pannes` : suite de statuts ou d'erreurs à rendre d'abord. */
  const faux = (pannes = [], o = {}) => {
    const appels = [];
    const f = async (u) => {
      appels.push(u);
      const p = pannes.shift();
      if (p === "reseau") throw new Error("réseau");
      if (typeof p === "number") return { status: p, json: async () => ({}) };
      const la = coords(u, "latitude"), lo = coords(u, "longitude");
      const r = la.map((x, i) => (u.includes("/marine") ? mar(x, lo[i]) : point(x, lo[i], o)));
      return { status: 200, json: async () => (r.length === 1 ? r[0] : r) };
    };
    return { f, appels };
  };
  const pts = Array.from({ length: 120 }, (_, i) => ({ id: `s${i}`, lat: 47 + i * 0.02, lon: -4 }));
  const s1 = faux(), c = OM.cacheMemoire();
  const r1 = await OM.lireMeteo(pts, { fetch: s1.f, maintenantMs: N, cache: c, attendre: async () => {} });
  t("Open-Meteo : 120 points regroupés en 3 lots (6 appels HTTP), budget compté par point (240)", s1.appels.length === 6 && r1.appels === 240 && Object.values(r1.parId).every(Boolean));
  t("PRV-03 : seules les coordonnées des spots (2 décimales) partent, vers les deux hôtes prévus", s1.appels.every((u) => (u.startsWith(OM.HOTES.prevision + "/") || u.startsWith(OM.HOTES.marine + "/")) && !/ip=|address|adresse|timezone=auto/.test(u) && coords(u, "latitude").every((x) => /^\d+(\.\d{1,2})?$/.test(String(x)))));
  t("DAT-01 : vent en m/s, heures en secondes UTC", s1.appels.filter((u) => u.includes("/forecast")).every((u) => /wind_speed_unit=ms/.test(u) && /timeformat=unixtime/.test(u) && /timezone=GMT/.test(u)));
  const s2 = faux();
  await OM.lireMeteo(pts, { fetch: s2.f, maintenantMs: N + 59 * 6e4, cache: c });
  t("cache d'1 h : aucun appel avant l'heure", s2.appels.length === 0);
  await OM.lireMeteo(pts, { fetch: s2.f, maintenantMs: N + 61 * 6e4, cache: c, attendre: async () => {} });
  t("cache d'1 h : relu après l'heure", s2.appels.length === 6);
  const s3 = faux(); await OM.lireMeteo(pts, { fetch: s3.f, maintenantMs: N + 61 * 6e4 + 52 * 6e4, cache: c, margeMs: 10 * 6e4, attendre: async () => {} });
  t("OFF-03 : relecture avec une marge : ce qui serait périmé dans les 10 minutes est relu avec le reste, tous les spots gardent le même âge (CT-07)", s3.appels.length === 6);
  const deux = await OM.lireMeteo([{ id: "a", lat: 48.301, lon: -4.5 }, { id: "b", lat: 48.302, lon: -4.5 }], { fetch: faux().f, maintenantMs: N });
  t("points de la même maille (0,01°) : une seule demande", deux.appels === 2 && deux.parId.a && deux.parId.b);
  const s4 = faux([503]);
  const r4 = await OM.lireMeteo(pts.slice(0, 1), { fetch: s4.f, maintenantMs: N, attendre: async () => {} });
  t("5xx : un seul nouvel essai, puis la réponse", r4.parId.s0 && s4.appels.length === 3);
  const s5 = faux([429, 429]);
  const r5 = await OM.lireMeteo(pts.slice(0, 1), { fetch: s5.f, maintenantMs: N, attendre: async () => {} });
  t("429 : aucun nouvel essai (SERVICE_QUOTA), point sans météo", r5.parId.s0 === null && r5.erreurs.some((e) => e.code === "SERVICE_QUOTA") && s5.appels.length === 2);
  const c6 = OM.cacheMemoire();
  await OM.lireMeteo(pts.slice(0, 1), { fetch: faux().f, maintenantMs: N, cache: c6 });
  const r6 = await OM.lireMeteo(pts.slice(0, 1), { fetch: faux(["reseau", "reseau", "reseau", "reseau"]).f, maintenantMs: N + 3 * 36e5, cache: c6, attendre: async () => {} });
  t("AP-04 : hors ligne, la dernière valeur connue sert avec son âge (3 h)", r6.parId.s0?.ageMs === 3 * 36e5 && r6.erreurs.some((e) => e.code === "RESEAU_HORS_LIGNE"));
  const r7 = await OM.lireMeteo(pts.slice(0, 1), { fetch: faux(Array(4).fill("reseau")).f, maintenantMs: N + 13 * 36e5, cache: c6, attendre: async () => {} });
  t("PT9-01 : au-delà de 12 h, plus de météo (le moteur met la sécurité « à vérifier »)", r7.parId.s0 === null);
  const r8 = await OM.lireMeteo(pts.slice(0, 1), { fetch: faux([], { sansArome: true }).f, maintenantMs: N });
  t("AP-04 : AROME absent → ECMWF en principal, sans second, source écrite", r8.parId.s0?.secours === true && r8.parId.s0.second === null && r8.parId.s0.source === "Open-Meteo (ECMWF)" && r8.parId.s0.principal?.hourly.wind_speed_10m[0] === 6);
  // CT-34 : chaque source garde son âge ; une panne de la seule houle n'efface pas la houle connue.
  const mer = (h) => async (u) => ({ status: h === null && u.includes("/marine") ? 503 : 200, json: async () => { const la = coords(u, "latitude")[0], lo = coords(u, "longitude")[0]; if (!u.includes("/marine")) return point(la, lo); const r = mar(la, lo); r.hourly.wave_height = plat(h); return r; } });
  const c9 = OM.cacheMemoire(), un = pts.slice(0, 1), lire9 = async (h, min) => { const vus = []; const f = mer(h), r = await OM.lireMeteo(un, { fetch: (u) => { vus.push(u); return f(u); }, maintenantMs: N + min * 6e4, cache: c9, attendre: async () => {} }); return { p: r.parId.s0, vus, erreurs: r.erreurs }; };
  await lire9(3.5, 0); const p1 = await lire9(null, 61), p2 = await lire9(2, 66), p3 = await lire9(2, 70);
  t("06 § 3, OFF-03 : houle en panne, prévision reçue : les 3,5 m lus une heure avant restent, avec leur propre heure (CT-34)", p1.p.marine?.hourly.wave_height[0] === 3.5 && p1.p.marineLe === N && p1.p.recupereLe === N + 61 * 6e4 && p1.erreurs.length === 1);
  t("06 § 3 : houle revenue : redemandée seule à la lecture suivante, sans attendre l'heure, puis plus avant une heure (CT-34)", p2.vus.length === 1 && p2.vus[0].includes("/marine") && p2.p.marine.hourly.wave_height[0] === 2 && p2.p.marineLe === N + 66 * 6e4 && p3.vus.length === 0);
  const p4 = await lire9(null, 66 + 700), p5 = await lire9(null, 66 + 721);
  t("PT9-01 : une houle de plus de 12 h redevient inconnue, même avec une prévision fraîche (CT-34)", p4.p.marine !== null && p5.p !== null && p5.p.marine === null && p5.p.marineLe === null);
  const serieMer = (marineLe) => meteoCreneau(serieOpenMeteo({ principal: p1.p.principal, second: p1.p.second, marine: p1.p.marine, poste: { lat: 47, lon: -4 }, recupereLe: N + 20 * 36e5, marineLe }), N + 21 * 36e5, N + 22 * 36e5, N + 20 * 36e5, forceBeaufort);
  t("PT9-01 : l'écran resté ouvert : le moteur relit l'âge de la houle, pas seulement celui de la prévision (CT-34)", serieMer(N).houleConnue === false && serieMer(N + 10 * 36e5).houleConnue === true);
  // Réponses partielles : la température de l'eau sans la houle, les nuages sans le vent, n'effacent pas un danger connu (CT-34).
  const ca = OM.cacheMemoire(), part = async (o, min) => { const vus = [], r = await OM.lireMeteo(un, { maintenantMs: N + min * 6e4, cache: ca, attendre: async () => {}, fetch: async (u) => { vus.push(u); const la = coords(u, "latitude")[0], lo = coords(u, "longitude")[0], m = u.includes("/marine"), q = m ? mar(la, lo) : point(la, lo);
    if (m) q.hourly.wave_height = o.houle === undefined ? plat(null) : plat(o.houle); else for (const k of Object.keys(q.hourly)) if (/wind/.test(k)) q.hourly[k] = /gusts/.test(k) && o.rafale ? plat(o.rafale) : o.rafale ? q.hourly[k] : plat(null); return { status: 200, json: async () => q }; } }); return { p: r.parId.s0, vus }; };
  await part({ houle: 3.5, rafale: 20 }, 0); const q1 = await part({}, 61), q2 = await part({ houle: 1, rafale: 5 }, 66);
  t("06 § 3, SEC-01 : réponse sans houle (eau seule) et sans vent (nuages seuls) : 3,5 m et 20 m/s restent, avec leur âge, et tout est redemandé ensuite (CT-34)", q1.p.marine.hourly.wave_height[0] === 3.5 && q1.p.marineLe === N && q1.p.marine.hourly.sea_surface_temperature[0] === 11.5 && q1.p.principal.hourly.wind_gusts_10m[0] === 20 && q1.p.recupereLe === N
    && q2.vus.length === 2 && q2.p.marine.hourly.wave_height[0] === 1 && q2.p.marineLe === N + 66 * 6e4 && q2.p.principal.hourly.wind_gusts_10m[0] === 5);
  // CT-58 : chaque réponse a une heure vide là où l'ancienne série avait une valeur : chaque heure garde son âge, la série reçue rajeunit, et au-delà de 12 h
  // seule l'heure trop vieille redevient inconnue, jamais toute la houle.
  const trou = async (/** @type {string} */ u) => ({ status: 200, json: async () => { const la = coords(u, "latitude")[0], lo = coords(u, "longitude")[0]; if (!u.includes("/marine")) return point(la, lo); const q = mar(la, lo); q.hourly.wave_height = plat(2).map((x, i) => (i === 30 ? null : x)); return q; } });
  const ct = OM.cacheMemoire(); await OM.lireMeteo(un, { fetch: mer(3.5), maintenantMs: N, cache: ct }); const lus = {};
  for (const min of [61, 180, 360, 540, 720, 780]) lus[min] = (await OM.lireMeteo(un, { fetch: trou, maintenantMs: N + min * 6e4, cache: ct, attendre: async () => {} })).parId.s0;
  t("06 § 3, OFF-03 : houle à trous : l'heure comblée garde son âge (la plus vieille dite), les heures reçues sont les nouvelles (CT-58)", lus[61].marine?.hourly.wave_height[20] === 2 && lus[61].marine.hourly.wave_height[30] === 3.5 && lus[61].marineLe === N, JSON.stringify(lus[61]?.marineLe));
  t("06 § 3, OFF-03, PT9-01 : houle à trous, 13 h plus tard : la houle reçue reste connue et rajeunit ; seule l'heure de plus de 12 h redevient inconnue (CT-58)", lus[780].marine !== null && lus[780].marine.hourly.wave_height[20] === 2 && lus[780].marine.hourly.wave_height[30] === null && lus[780].marineLe === N + 780 * 6e4, JSON.stringify([lus[780]?.marineLe, lus[780]?.marine?.hourly.wave_height[30]]));
  const cv = OM.cacheMemoire(); await OM.lireMeteo(un, { fetch: mer(3.5), maintenantMs: N, cache: cv }); { const e = cv.get(OM.cle(un[0])); delete e.v.marineLe; delete e.v.marineVueLe; } let relues = 0;
  for (const min of [61, 66]) await OM.lireMeteo(un, { fetch: (u) => { if (u.includes("/marine")) relues++; return mer(null)(u); }, maintenantMs: N + min * 6e4, cache: cv, attendre: async () => {} });
  t("06 § 3 : cache d'une version d'avant : la houle en panne est redemandée à chaque lecture (CT-34)", relues === 4, String(relues));
  const rv = await OM.lireVent(un, { fetch: async () => { const r = point(47, -4); for (const k of Object.keys(r.hourly)) if (/speed|direction/.test(k)) r.hourly[k] = plat(null); r.hourly.wind_gusts_10m_meteofrance_seamless = plat(20); return { status: 200, json: async () => r }; }, maintenantMs: N });
  t("MET-03 : nappe de vent : aucune heure complète, une rafale de 20 m/s reçue : lue pour l'avertissement, aucune flèche inventée (CT-32)", rv.parId.s0.rafales[0] === 20 && rv.parId.s0.vent[0] === null && rv.parId.s0.dir[0] === null && rv.parId.s0.modele[0] === null);
  const r10 = await OM.lireVent(un, { fetch: async (u) => { const r = point(47, -4); r.hourly.wind_gusts_10m_meteofrance_seamless = plat(20); r.hourly.wind_direction_10m_meteofrance_seamless = plat(null); return { status: 200, json: async () => r }; }, maintenantMs: N });
  t("MET-03, SEC-01 : nappe de vent : la rafale d'AROME reste lue quand sa direction manque, les deux modèles nommés (CT-32)", r10.parId.s0.rafales[0] === 20 && r10.parId.s0.vent[0] === 6 && r10.parId.s0.modele[0] === "Open-Meteo (AROME et ECMWF)");
  const v = OM.validerPoint({ latitude: 48, longitude: -4, hourly: { time: [H0, H0 + 3600], wind_speed_10m: [5, 400], wave_height: [-1, 2] } }, ["wind_speed_10m", "wave_height"]);
  t("validation : valeur hors bornes → inconnue (null), jamais une valeur par défaut", v.hourly.wind_speed_10m.join() === "5," && v.hourly.wave_height.join() === ",2");
  t("validation : heures en désordre → réponse refusée", OM.validerPoint({ latitude: 48, longitude: -4, hourly: { time: [H0 + 3600, H0], wind_speed_10m: [1, 2] } }, ["wind_speed_10m"]) === null);
  const m = r1.parId.s0;
  const serie = serieOpenMeteo({ principal: m.principal, second: m.second, marine: m.marine, poste: { lat: 47, lon: -4 }, recupereLe: m.recupereLe });
  const mc = meteoCreneau(serie, Date.UTC(2026, 11, 10, 8), Date.UTC(2026, 11, 10, 11), N, forceBeaufort);
  t("DAT-02 : la sortie de l'adaptateur nourrit le moteur sans conversion (vent 5 m/s, houle 0,8 m, accord des modèles)", mc.ventMs === 5 && Array.isArray(mc.houleM) && mc.houleM[0] === 0.8 && mc.accord?.ecartBeaufort != null, JSON.stringify(mc).slice(0, 200));
}

// Contrôle n° 2 du 17 déc. 2026 : vigilance des jours que touche un créneau (CT-42).
{
  const carte = (jour, n) => ({ source: "Météo-France", produiteLe: new Date(N - 36e5).toISOString(), jour, departements: { 29: { vent: n, vagues: 1 } } }), sp = { lat: 48.4, lon: -4.5 }, H = (j, h) => Date.UTC(2026, 11, j, h);
  const lu = (n, c) => VG.vigilanceCreneau(carte("2026-12-10", n), sp, N, c), soir = { debutMs: H(10, 21), finMs: H(11, 2) }, demain = { debutMs: H(11, 5), finMs: H(11, 8) }, jour = { debutMs: H(10, 10), finMs: H(10, 13) };
  t("SEC-03, SEC-01 : créneau de demain qui commence ce soir : la vigilance orange de ce soir compte (CT-42)", lu(3, soir).couleur === "orange" && lu(3, soir).lue === true && lu(3, jour).couleur === "orange" && lu(3, demain).lue === false);
  t("SEC-03 : vigilance jaune ce soir, celle de demain pas lue : la jaune compte et le rappel à consulter demeure (CT-42)", lu(2, soir).couleur === "jaune" && lu(2, soir).partielle === true && securite({ vigilance: lu(2, soir) }).rappelVigilance !== null && securite({ vigilance: lu(2, jour) }).rappelVigilance === null);
  t("SEC-02, SEC-03 : vigilance verte ce soir, celle de demain pas encore lue : « non lue », jamais verte (CT-42)", lu(1, soir).lue === false && lu(1, jour).couleur === "verte" && VG.vigilanceCreneau(null, sp, N, jour).lue === false);
}

// PF-23, SEC-03, T-SEC-02, T-SRV-02 : vigilance Météo-France par le relais qui garde la clé.
{
  const MF = (vent29, vagues29, vent22 = 1) => ({ product: { update_time: "2026-12-10T06:00:00Z", periods: [{ echeance: "J", timelaps: { domain_ids: [
    { domain_id: "29", phenomenon_items: [{ phenomenon_id: "1", phenomenon_max_color_id: vent29 }, { phenomenon_id: "4", phenomenon_max_color_id: 4 }] },
    { domain_id: "2910", phenomenon_items: [{ phenomenon_id: "9", phenomenon_max_color_id: vagues29 }] },
    ...["22", "35", "50", "56"].map((d) => ({ domain_id: d, phenomenon_items: [{ phenomenon_id: "1", phenomenon_max_color_id: d === "22" ? vent22 : 1 }, { phenomenon_id: "9", phenomenon_max_color_id: 1 }] })),
  ] } }] } });
  const carte = VG.normaliserMeteoFrance(MF(2, 3), N);
  t("PF-23 : réponse de Météo-France réduite par département (vent violent, vagues-submersion de la bande côtière)", carte?.departements["29"]?.vent === 2 && carte.departements["29"].vagues === 3 && carte.departements["22"].vent === 1, JSON.stringify(carte));
  t("PF-23 : un autre phénomène (orages, rouge) n'est pas lu", VG.normaliserMeteoFrance(MF(1, 1), N)?.departements["29"].vent === 1);
  t("PF-23 : réponse de Météo-France de forme inattendue → null, jamais « vert »", VG.normaliserMeteoFrance({}, N) === null && VG.normaliserMeteoFrance({ product: { periods: [{ timelaps: {} }] } }, N) === null);
  const illisible = MF(2, 3); illisible.product.periods[0].timelaps.domain_ids[0].phenomenon_items[0].phenomenon_max_color_id = "x";
  t("PF-23 : couleur illisible → département absent (non lu), jamais une couleur devinée", !VG.normaliserMeteoFrance(illisible, N)?.departements["29"]);
  const morgat = { lat: 48.221, lon: -4.493 }, laita = { lat: 47.773, lon: -3.53 }, pirou = { lat: 49.167, lon: -1.583 };
  t("PF-23 : départements des spots (Morgat 29, Pirou 50, Fort la Latte 22, Saint-Malo 35, Port-Louis 56)", VG.departementsDe(morgat).join() === "29" && VG.departementsDe(pirou).join() === "50"
    && VG.departementsDe({ lat: 48.669, lon: -2.284 }).join() === "22" && VG.departementsDe({ lat: 48.652, lon: -2.033 }).join() === "35" && VG.departementsDe({ lat: 47.71, lon: -3.381 }).join() === "56");
  t("PF-23 : près d'une limite, les deux départements comptent (Laïta : 29 et 56)", VG.departementsDe(laita).join() === "29,56");
  const fiches = fs.readdirSync(path.join(racine, "data/spots/fiches")).map((f) => JSON.parse(fs.readFileSync(path.join(racine, "data/spots/fiches", f), "utf8")));
  const sans = fiches.filter((f) => VG.departementsDe(f.coordinates).length === 0).map((f) => f.id);
  t("PF-23 : chaque fiche a au moins un département de vigilance", sans.length === 0, sans.join(","));
  t("T-SEC-02 : orange (vagues-submersion) → vigilance orange du spot", VG.vigilanceDe(carte, morgat, N).couleur === "orange" && VG.vigilanceDe(carte, morgat, N).lue === true);
  const c2 = VG.normaliserMeteoFrance(MF(1, 1, 3), N);
  t("PF-23 : spot à la limite → la couleur la plus forte des deux départements", VG.vigilanceDe(c2, { lat: 48.69, lon: -3.647 }, N).couleur === "orange" && VG.vigilanceDe(c2, morgat, N).couleur === "verte");
  const partiel = { ...carte, departements: { "29": carte.departements["29"] } };
  t("T-SRV-02 : un département absent de la carte → « non lue », jamais « aucune vigilance »", VG.vigilanceDe(partiel, laita, N).lue === false && /non lue/.test(texteVigilance(VG.vigilanceDe(partiel, laita, N))));
  const sansVagues = MF(2, 3); sansVagues.product.periods[0].timelaps.domain_ids.splice(1, 1);
  t("T-SRV-02 : phénomène « vagues-submersion » absent de la réponse → « non lue », jamais compté vert (CT-21)", VG.vigilanceDe(VG.normaliserMeteoFrance(sansVagues, N), morgat, N).lue === false && VG.vigilanceDe(VG.normaliserMeteoFrance(sansVagues, N), { lat: 48.669, lon: -2.284 }, N).lue === true);
  t("T-SRV-02 : la carte du jour ne vaut ni pour demain ni pour les 7 jours (CT-21)", VG.vigilanceDe(carte, morgat, N, "2026-12-10").lue === true && VG.vigilanceDe(carte, morgat, N, "2026-12-11").lue === false && VG.vigilanceDe(carte, morgat, N, "2026-12-15").lue === false);
  t("T-SRV-02 : après minuit à Paris, la carte de la veille n'est plus lue", VG.vigilanceDe(carte, morgat, Date.parse("2026-12-10T23:30:00Z")).lue === false);
  t("T-SRV-02 : carte trop vieille → « non lue »", VG.vigilanceDe(carte, morgat, N + 25 * 36e5).lue === false);
  const sec = (v) => regleVigilance({ vigilance: v })[0]?.etat ?? "rien";
  t("T-SEC-02 : orange, rouge → DANGER ; jaune → CAUTION ; verte → rien ; non lue → rappel affiché", sec({ lue: true, couleur: "orange" }) === "DANGER" && sec({ lue: true, couleur: "rouge" }) === "DANGER"
    && sec({ lue: true, couleur: "jaune" }) === "CAUTION" && sec({ lue: true, couleur: "verte" }) === "rien" && securite({ vigilance: VG.NON_LUE }).rappelVigilance != null && securite({ vigilance: { lue: true, couleur: "verte" } }).rappelVigilance === null);
  // Lecture du relais par l'application.
  const rep = (status, corps) => async () => ({ status, json: async () => corps });
  const r0 = await VG.lireVigilance({ fetch: rep(200, carte), relais: null, maintenantMs: N });
  t("T-SRV-02 : relais pas encore déployé → aucune lecture, « non lue »", !r0.ok && VG.RELAIS === null);
  let appels = 0; const cpt = async () => { appels++; return { status: 200, json: async () => carte }; };
  const cacheV = new Map();
  const r1 = await VG.lireVigilance({ fetch: cpt, relais: "https://relais.example/vigilance", maintenantMs: N, cache: cacheV });
  const r2 = await VG.lireVigilance({ fetch: cpt, relais: "https://relais.example/vigilance", maintenantMs: N + 30 * 6e4, cache: cacheV });
  t("PF-23 : relais lu, réponse validée, cache d'1 h (un seul appel en 30 min)", r1.ok && r2.ok && appels === 1 && r1.value.departements["29"].vagues === 3);
  const r3 = await VG.lireVigilance({ fetch: rep(200, { source: "Météo-France", produiteLe: "2026-12-10T06:00:00Z", jour: "2026-12-10", departements: { "29": { vent: 7, vagues: 1 } } }), relais: "https://r.example/", maintenantMs: N });
  t("T-SRV-02 : réponse du relais hors bornes → refusée", !r3.ok && r3.error.code === "SERVICE_REPONSE_INVALIDE");
  const r4 = await VG.lireVigilance({ fetch: rep(503, {}), relais: "https://r.example/", maintenantMs: N });
  const r5 = await VG.lireVigilance({ fetch: (_u, i) => new Promise((_r, rej) => i.signal.addEventListener("abort", () => rej(new Error("abort")))), relais: "https://r.example/", maintenantMs: N, delaiMs: 20 });
  t("T-SRV-02 : relais en panne ou trop lent (5 s) → erreur, jamais une couleur", !r4.ok && !r5.ok && r5.error.code === "RESEAU_DELAI");
  let urlVue = ""; await VG.lireVigilance({ fetch: async (u) => { urlVue = u; return { status: 200, json: async () => carte }; }, relais: "https://r.example/vigilance", maintenantMs: N });
  t("PRV-03 : l'appel au relais ne porte aucune donnée de la personne (aucun paramètre)", urlVue === "https://r.example/vigilance");
  // Relais : la clé reste chez lui, l'origine est limitée, la réponse de Météo-France est réduite.
  let cleVue = null, urlMF = "";
  const fMF = async (u, i) => { urlMF = u; cleVue = i?.headers?.apikey; return new Response(JSON.stringify(MF(3, 2)), { status: 200 }); };
  const env = { MF_API_KEY: "cle-de-test" };
  const rr = await RELAIS.traiter(new Request("https://relais.example/vigilance"), env, { fetch: fMF, cache: null, maintenantMs: N });
  const corps = await rr.json();
  t("PF-23 : le relais envoie la clé à Météo-France seulement, et rend la forme courte (sans la clé)", rr.status === 200 && cleVue === "cle-de-test" && urlMF === RELAIS.SOURCE
    && corps.departements["29"].vent === 3 && !JSON.stringify(corps).includes("cle-de-test"));
  t("PF-23 : le relais ne répond qu'à SPUMY (origine), en GET, sans paramètre", rr.headers.get("Access-Control-Allow-Origin") === "https://felixmuzellec.github.io"
    && (await RELAIS.traiter(new Request("https://relais.example/vigilance", { method: "POST" }), env, { fetch: fMF, cache: null })).status === 405
    && (await RELAIS.traiter(new Request("https://relais.example/vigilance?lat=48"), env, { fetch: fMF, cache: null })).status === 404);
  const rKo = await RELAIS.traiter(new Request("https://relais.example/vigilance"), env, { fetch: async () => new Response("{}", { status: 200 }), cache: null, maintenantMs: N });
  t("PF-23 : réponse de Météo-France illisible → erreur du relais, jamais une carte", rKo.status === 502);
  t("PF-23 : relais sans clé → 503, aucun appel", (await RELAIS.traiter(new Request("https://relais.example/vigilance"), {}, { fetch: fMF, cache: null })).status === 503);
  const src = fs.readFileSync(path.join(racine, "scripts/relais-vigilance/worker.mjs"), "utf8") + fs.readFileSync(path.join(racine, "src/core/meteo/vigilance.js"), "utf8");
  t("PF-23 : aucune clé de Météo-France écrite dans le code (secret du relais seulement)", !/apikey\s*[:=]\s*["'][A-Za-z0-9]/.test(src) && /env\.MF_API_KEY/.test(src));
}

// ——— Îles sans pont : la traversée n'est jamais comptée comme de la route (couverture des spots, point 4 ; RTE-01, RTE-02) ———
{
  const F = fs.readdirSync(path.join(racine, "data/spots/fiches")).map((f) => lireFiche(JSON.parse(fs.readFileSync(path.join(racine, "data/spots/fiches", f), "utf8")))), surIle = F.filter((s) => R.ileDe(s)).map((s) => s.id).sort();
  t("RTE-01 : spots sur une île sans pont : Groix, Belle-Île et Chausey seulement ; Callot, Tatihou, l'Arcouest et Port-Blanc sont joints à pied ou par la route", surIle.join() === "arzic,bangor,chatsgroix,croixgroix,poulains,talut,tourchausey", surIle.join());
  const g = F.find((s) => s.id === "chatsgroix"), lorient = { lat: 47.7483, lon: -3.3702 }, port = { lat: 47.6436, lon: -3.4463 }, sp = { id: g.id, poste: { lat: g.lat, lon: g.lon } };
  const loin = R.trajet(sp, lorient, { itineraireMin: 55 }), la = R.trajet(sp, port, { itineraireMin: 12 });
  t("RTE-01, RTE-02 : Groix depuis Lorient : aucun temps de route, même si le service en donne un ; depuis l'île, le temps normal", loin.minutes === null && loin.statut === "inconnu" && /traversée vers ou depuis Groix, non comptée/.test(R.texteTrajet(loin)) && la.minutes === 12 && la.statut === "verifie");
  t("RTE-01 : depuis l'île, un spot du continent n'a pas non plus de temps de route", R.trajet({ id: "x", poste: lorient }, port).minutes === null && R.traversee(lorient, { lat: 48.39, lon: -4.49 }) === null);
}

// ——— T-DON-01 : âge, heure de Paris, unités (06 § 2, 04 § 7) ———
const FICHE_T = lireFiche(JSON.parse(fs.readFileSync(path.join(racine, "data/spots/fiches/aberbenoit.json"), "utf8")));
const heuresT = Array.from({ length: 48 }, (_, i) => Date.UTC(2026, 11, 10, 0) / 1000 + i * 3600), platT = (/** @type {number} */ v) => heuresT.map(() => v);
const serieT = serieOpenMeteo({ poste: FICHE_T, recupereLe: N - 47 * 6e4,
  principal: { latitude: FICHE_T.lat, longitude: FICHE_T.lon, hourly: { time: heuresT, wind_speed_10m: platT(5.4), wind_gusts_10m: platT(8), wind_direction_10m: platT(315), cloud_cover: platT(30) } },
  second: { latitude: FICHE_T.lat, longitude: FICHE_T.lon, hourly: { time: heuresT, wind_speed_10m: platT(5.4), wind_gusts_10m: platT(8), wind_direction_10m: platT(315) } },
  marine: { latitude: FICHE_T.lat, longitude: FICHE_T.lon, hourly: { time: heuresT, wave_height: platT(0.5), sea_surface_temperature: platT(11) } } });
{
  const d = Date.UTC(2026, 11, 10, 9), c = meteoCreneau(serieT, d, d + 36e5, N, forceBeaufort);
  t("T-DON-01 : âge = maintenant − heure de récupération, en minutes", c.prevision.ageMin === 47);
  const sansAge = meteoCreneau({ ...serieT, recupereLe: NaN }, d, d + 36e5, N, forceBeaufort);
  t("T-DON-01 : âge inconnu → dimension « données » de la Confiance à 0, sécurité jamais sans alerte", dimDonnees({ ageMin: sansAge.prevision.ageMin, joursAvant: 0 }) === 0 && dimDonnees({ joursAvant: 0 }) === 0 && dimDonnees({ ageMin: 47, joursAvant: 0 }) === 100
    && reglePrevision(sansAge).some((r) => r.etat === "INSUFFICIENT_DATA" || r.etat === "CAUTION") && securite(sansAge).etat !== "SAFE");
  const nuit = Date.UTC(2026, 11, 31, 23, 30), ete = Date.UTC(2026, 6, 31, 22, 30);
  t("T-DON-01 : journée et mois à l'heure de Paris : 23 h 30 UTC le 31 décembre = 1er janvier ; 22 h 30 UTC le 31 juillet = 1er août", jourHeure(nuit).jour === "2027-01-01" && jourHeure(ete).jour === "2026-08-01");
  const reg = JSON.parse(fs.readFileSync(path.join(racine, "data/maree/ports.json"), "utf8"));
  const cj = creneauxDuJour(FICHE_T, jourHeure(nuit).jour, reg).creneaux, cj2 = creneauxDuJour(FICHE_T, jourHeure(ete).jour, reg).creneaux;
  t("T-DON-01 : le moteur reçoit le mois de Paris (janvier, août), jamais celui d'UTC", cj.length > 0 && cj2.length > 0 && cj.every((x) => x.mois === 1) && cj2.every((x) => x.mois === 8));
  t("T-DON-01 : vent comparé en m/s aux bornes de Beaufort (5,4 : force 3 ; 5,5 : force 4 ; 10,8 : force 6), nœuds à l'affichage seulement", forceBeaufort(5.4) === 3 && forceBeaufort(5.5) === 4 && forceBeaufort(10.7) === 5 && forceBeaufort(10.8) === 6
    && noeuds(5.4) === 10 && !fs.readdirSync(path.join(racine, "src/bord/v3")).filter((f) => f.endsWith(".js")).some((f) => /1\.94\d*|0\.514/.test(fs.readFileSync(path.join(racine, "src/bord/v3", f), "utf8"))));
}

// ——— T-DON-02 (DAT-02) : un autre fournisseur au même contrat, sans toucher au moteur ———
{
  // Simulateur d'un fournisseur fictif : liste d'objets par heure, vent en km/h, vagues en cm ; son adaptateur rend le même contrat (Serie).
  const brut = heuresT.map((s) => ({ quand: new Date(s * 1000).toISOString(), ventKmh: 5.4 * 3.6, rafalesKmh: 8 * 3.6, cap: 315, ciel: 0.3, vaguesCm: 50, eau: 11 }));
  const r1 = (/** @type {number} */ x) => Math.round(x * 1e6) / 1e6, v = { vent: brut.map((b) => r1(b.ventKmh / 3.6)), rafales: brut.map((b) => r1(b.rafalesKmh / 3.6)), dir: brut.map((b) => b.cap) };
  const adapte = { t: brut.map((b) => Date.parse(b.quand) / 1000), principal: { ...v, nuages: brut.map((b) => b.ciel * 100) }, second: v, vague: brut.map((b) => b.vaguesCm / 100), sst: brut.map((b) => b.eau), marineKm: 0, sstKm: 0, recupereLe: N - 47 * 6e4 };
  const reg = JSON.parse(fs.readFileSync(path.join(racine, "data/maree/ports.json"), "utf8")), o = { registre: reg, maintenantMs: N, vigilance: { lue: false }, trajetMin: 20, trajetVerifie: true };
  const a = evaluerJournee(FICHE_T, "2026-12-10", { ...o, serie: serieT }), b = evaluerJournee(FICHE_T, "2026-12-10", { ...o, serie: adapte });
  t("T-DON-02 : un simulateur au même contrat donne exactement les mêmes notes, la même sécurité et la même Confiance", a.creneaux.length > 0 && a.creneaux.some((c) => c.ev.favorabilite.bas != null) && JSON.stringify(a) === JSON.stringify(b));
  const moteur = fs.readdirSync(path.join(racine, "src/bord/v3")).filter((f) => f.endsWith(".js")).flatMap((f) => (fs.readFileSync(path.join(racine, "src/bord/v3", f), "utf8").match(/open-meteo\.com|geopf\.fr|meteofrance\.(?:fr|com)|\bfetch\b|XMLHttpRequest/g) ?? []).map((x) => `${f} ${x}`));
  t("T-DON-02 : le moteur n'appelle aucun fournisseur (aucune adresse de service, aucun appel réseau)", moteur.length === 0, moteur.join(" ; "));
  const fx = async (/** @type {string} */ u) => ({ status: 200, headers: { get: () => null }, json: async () => { const q = new URL(u).searchParams; return /marine/.test(u) ? { latitude: +q.get("latitude"), longitude: +q.get("longitude"), hourly: { time: heuresT, wave_height: platT(0.5), sea_surface_temperature: platT(11) } }
    : { latitude: +q.get("latitude"), longitude: +q.get("longitude"), hourly: { time: heuresT, ...Object.fromEntries(["meteofrance_seamless", "ecmwf_ifs025"].flatMap((m) => [["wind_speed_10m", 5], ["wind_gusts_10m", 8], ["wind_direction_10m", 315], ["cloud_cover", 30], ["temperature_2m", 10], ["pressure_msl", 1018], ["precipitation", 0]].map(([k, x]) => [`${k}_${m}`, platT(/** @type {number} */ (x))]))) } }; } });
  const lu = await OM.lireMeteo([{ id: "x", lat: FICHE_T.lat, lon: FICHE_T.lon }], { fetch: fx, maintenantMs: N });
  t("T-DON-02 : chaque adaptateur nomme son fournisseur (Open-Meteo, IGN, Météo-France)", /Open-Meteo/.test(lu.parId.x?.source ?? "") && R.trajet({ id: "x", poste: FICHE_T }, { lat: 48.5, lon: -4.6 }, { itineraireMin: 12 }).fournisseur === "IGN"
    && VG.validerCarte({ source: "Météo-France", produiteLe: new Date(N).toISOString(), jour: "2026-12-10", departements: { 29: { vent: 1, vagues: 1 } } })?.source === "Météo-France", JSON.stringify(lu.erreurs ?? lu));
}

// Nom du lieu et dernières positions manuelles (UX-V3 § 5, points 2 et 4 ; C-21 ; 06 § 4).
{
  const m = new Map(), s = { getItem: (/** @type {string} */ k) => m.get(k) ?? null, setItem: (/** @type {string} */ k, /** @type {string} */ v) => void m.set(k, v), removeItem: (/** @type {string} */ k) => void m.delete(k) };
  PR.garderPosition({ label: "Ma position", lat: 48.39041, lon: -4.48612, source: "DEVICE" }, s);
  t("PRV-01, C-21 : une position du téléphone n'est jamais gardée", m.size === 0);
  for (const [label, lat] of /** @type {[string, number][]} */ ([["A", 48.12345], ["B", 48.2], ["C", 48.3], ["D", 48.4], ["B", 48.2]])) PR.garderPosition({ label, lat, lon: -4.48612, source: "MANUAL" }, s);
  const l = PR.lirePositions(s);
  t("C-21 : trois positions manuelles au plus, la dernière d'abord, sans doublon, arrondies à 100 m", l.map((x) => x.label).join("") === "BDC" && l.every((x) => P.cleCache(x).split(",").every((v, i) => Math.abs(Number(v) - [x.lat, x.lon][i]) < 2e-4)) && !JSON.stringify(l).includes("4.48612"), JSON.stringify(l));
  PR.garderPosition({ label: "Épingle", lat: 48.5, lon: -4.5, source: "MANUAL" }, s); PR.garderPosition({ label: "Landerneau, épingle", lat: 48.5, lon: -4.5, source: "MANUAL" }, s);
  t("C-21 : une épingle nommée ensuite remplace l'épingle sans nom", PR.lirePositions(s).map((x) => x.label).join("|") === "Landerneau, épingle|B|D");
  s.setItem(PR.CLE_POSITIONS, '[{"label":"X","lat":"48"},null,{"label":"Y","lat":48,"lon":-4}]'); t("C-21 : entrée illisible ignorée", PR.lirePositions(s).length === 1); s.setItem(PR.CLE_POSITIONS, "{"); t("C-21 : stockage illisible ou refusé : aucune position, aucune erreur", PR.lirePositions(s).length === 0 && PR.lirePositions(null).length === 0);
  PR.effacerPositions(s); t("PRV-04, C-21 : effacement", m.size === 0);
  const vu = /** @type {string[]} */ ([]), rep = (/** @type {number} */ status, /** @type {any} */ j) => async (/** @type {string} */ u) => { vu.push(u); return { status, headers: { get: () => null }, json: async () => j }; };
  const nom = await communeDe({ lat: 48.39041, lon: -4.48612 }, { fetch: rep(200, { features: [{ properties: { city: "Brest" } }] }) });
  t("C-21 : commune demandée à la Géoplateforme pour la position arrondie à 100 m seulement", nom === "Brest" && vu[0].startsWith("https://data.geopf.fr/geocodage/reverse?") && !/48\.39041|4\.48612/.test(vu[0]), vu[0]);
  t("C-21 : sans commune ou service en échec, aucun nom inventé", await communeDe({ lat: 48, lon: -4 }, { fetch: rep(200, { features: [] }) }) === null && await communeDe({ lat: 48, lon: -4 }, { fetch: rep(404, {}) }) === null);
}

// ——— Relecture du 17 déc. 2026 : heures demandées, itinéraires manquants, mise à jour sans perte, position du téléphone jamais gardée ———
{
  const u = OM.url.prevision([{ lat: 48.5, lon: -4.5 }]), q = (/** @type {string} */ x) => new URL(x).searchParams;
  t("AP-10, OFF-03 : la veille et le lendemain du 7e jour sont demandés (minuit à Paris est la veille en GMT)", [u, OM.url.vent([{ lat: 48.5, lon: -4.5 }]), OM.url.marine([{ lat: 48.5, lon: -4.5 }])].every((x) => q(x).get("past_days") === "1" && q(x).get("forecast_days") === "8"));

  const { installerHorsLigne } = await import("../src/app/v3/hors-ligne.js");
  /** Page simulée. @param {string | null} controleur @param {boolean} geste @param {(m: any) => void} [suite] */
  const page = async (controleur, geste, enAttente = true, libre = () => true) => {
    const L = /** @type {Record<string, any>} */ ({}), W = /** @type {Record<string, any>} */ ({}), r = { recharges: 0, messages: 0, annonces: /** @type {any[]} */ ([]) }, sw = { postMessage: () => { r.messages++; } };
    const avant = ["navigator", "location", "isSecureContext", "addEventListener"].map((k) => /** @type {const} */ ([k, Object.getOwnPropertyDescriptor(globalThis, k)]));
    const mettre = (/** @type {string} */ k, /** @type {any} */ value) => Object.defineProperty(globalThis, k, { value, configurable: true, writable: true });
    mettre("navigator", { serviceWorker: { controller: controleur ? { scriptURL: controleur } : null, addEventListener: (/** @type {string} */ e, /** @type {any} */ f) => { L[e] = f; }, register: async () => ({ waiting: enAttente ? sw : null, addEventListener() {} }) } });
    mettre("location", { href: "https://x.fr/spumy/bord-v3/index.html", reload: () => { r.recharges++; } }); mettre("isSecureContext", true); mettre("addEventListener", (/** @type {string} */ e, /** @type {any} */ f) => { W[e] = f; });
    installerHorsLigne((f) => r.annonces.push(f), { libre, attente: 5 }); if (geste) W.pointerdown?.(); await new Promise((f) => setTimeout(f, 0));
    L.controllerchange(); const image = { ...r, annonces: r.annonces.length }; const derniere = r.annonces.at(-1); if (derniere && !libre.ouvrir) { derniere(); L.controllerchange(); }
    if (r.recharges === 0 && typeof libre.ouvrir === "function") { libre.ouvrir(); await new Promise((f) => setTimeout(f, 30)); L.controllerchange(); } // plus rien à perdre : appliquée d'elle-même
    for (const [k, d] of avant) if (d) Object.defineProperty(globalThis, k, d); else delete (/** @type {any} */ (globalThis))[k];
    return { ...image, apresAccord: r.recharges };
  };
  // Mise à jour (Félix, 26 déc. 2026) : un toucher ne la retient plus ; seule une saisie en cours ou une feuille ouverte la fait attendre.
  const occupe = () => false, libere = Object.assign(() => libere.etat, { etat: false, ouvrir: () => { libere.etat = true; } });
  const V3 = "https://x.fr/spumy/bord-v3/sw.js", v2 = await page("https://x.fr/spumy/sw.js", true), v2neuf = await page("https://x.fr/spumy/sw.js", false), touche = await page(V3, true), neuf = await page(V3, false), premier = await page(null, false);
  const saisie = await page(V3, true, true, occupe), autre = await page(V3, true, false, occupe), puis = await page(V3, true, true, libere);
  t("OFF-01 : page contrôlée par la copie de la V2 : la première installation de la V3 ne recharge jamais la page", [v2, v2neuf].every((x) => x.recharges === 0 && x.messages === 0 && x.annonces === 0));
  t("OFF-01 : nouvelle version, rien à perdre (même après un toucher) : appliquée et rechargée une seule fois, sans annonce ; première visite : aucun rechargement", [touche, neuf].every((x) => x.messages === 1 && x.recharges === 1 && x.annonces === 0) && premier.recharges === 0, JSON.stringify({ touche, neuf, premier }));
  t("OFF-01 : saisie en cours ou feuille ouverte : annoncée, rechargée seulement sur accord (aussi quand un autre onglet l'a appliquée)", [saisie, autre].every((x) => x.recharges === 0 && x.annonces >= 1 && x.apresAccord === 1), JSON.stringify({ saisie, autre }));
  let n = 0; const devient = () => n++ === 0; // libre à la demande, occupé (feuille ouverte) quand la version change
  const course = await page(V3, true, true, devient);
  t("OFF-01 : feuille ouverte entre la demande et le changement de version : pas de rechargement, annonce, puis accord", course.recharges === 0 && course.annonces >= 1 && course.apresAccord === 1, JSON.stringify(course));
  t("OFF-01 : la saisie finie, la version annoncée s'applique d'elle-même", puis.recharges === 0 && puis.annonces >= 1 && puis.apresAccord === 1, JSON.stringify(puis));

  const M = new Map(), avantS = Object.getOwnPropertyDescriptor(globalThis, "sessionStorage");
  Object.defineProperty(globalThis, "sessionStorage", { configurable: true, value: { getItem: (/** @type {string} */ k) => M.get(k) ?? null, setItem: (/** @type {string} */ k, /** @type {string} */ v) => M.set(k, v) } });
  const { cleDeVue, garderVue, vueGardee } = await import("../src/app/v3/visite.js"), tel = { source: "GEOLOC", lat: 48.390417, lon: -4.486123 }, main = { ...tel, source: "MANUAL" };
  garderVue("carte", { cle: cleDeVue(tel), lat: tel.lat, lon: tel.lon, zoom: 11 }, true); const ecrit = [...M.values()].join(" ");
  t("PRV-01, T-POS-03 : cadrage gardé sans la position du téléphone, ni exacte ni à 100 m", !/48\.390|4\.486/.test(ecrit) && vueGardee("carte", "appareil")?.zoom === 11, ecrit);
  t("T-POS-03 : position choisie à la main : arrondie à 100 m dans la clé du cadrage", !cleDeVue(main).includes("48.3904") && cleDeVue(main) !== "appareil", cleDeVue(main));
  if (avantS) Object.defineProperty(globalThis, "sessionStorage", avantS); else delete (/** @type {any} */ (globalThis)).sessionStorage;
}

// ——— Position du téléphone en deux temps (Félix, 27 déc. 2026 : la position automatique n'arrivait pas) ———
{
  /** Téléphone simulé : chaque demande reçoit la réponse prévue pour sa précision (« réseau » ou « gps »). @param {Record<string, any>} r */
  const tel = (r) => { const vu = []; return { vu, g: { getCurrentPosition: (ok, ko, o) => { const k = o.enableHighAccuracy ? "gps" : "reseau"; vu.push(k); const x = r[k]; if (x?.code) ko(x); else if (x) ok({ coords: { latitude: 48.39, longitude: -4.49, accuracy: x } }); } } }; };
  const lire = (r) => { const t = tel(r), recu = { ok: [], mieux: [], ko: [] }; PR.lirePositionAppareil(/** @type {any} */ (t.g), (p) => recu.ok.push(p.coords.accuracy), (p) => recu.mieux.push(p.coords.accuracy), (e) => recu.ko.push(e.code)); return { ...recu, vu: t.vu }; };
  let r = lire({ reseau: 30 });
  t("POS-01 : position précise reçue du réseau : prise tout de suite, sans GPS", r.ok.join() === "30" && r.vu.join() === "reseau" && r.ko.length === 0);
  r = lire({ reseau: { code: 3 }, gps: 12 });
  t("POS-01 : réseau trop lent (intérieur) : le GPS prend le relais", r.ok.join() === "12" && r.vu.join() === "reseau,gps" && r.ko.length === 0);
  r = lire({ reseau: { code: 2 }, gps: { code: 3 } });
  t("POS-01 : ni réseau ni GPS : une seule erreur, « indisponible »", r.ok.length === 0 && r.ko.join() === "3");
  r = lire({ reseau: { code: 1 } });
  t("POS-01, AC-P14-01 : refus du téléphone : aucune seconde demande", r.ko.join() === "1" && r.vu.join() === "reseau");
  r = lire({ reseau: 1500, gps: 20 });
  t("POS-01 : position imprécise (1,5 km) : montrée tout de suite, puis affinée par le GPS", r.ok.join() === "1500" && r.mieux.join() === "20");
  r = lire({ reseau: 1500, gps: 1200 });
  t("POS-01 : GPS pas nettement meilleur : la première position reste", r.ok.join() === "1500" && r.mieux.length === 0);
}

console.log(`[services-v3] ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
