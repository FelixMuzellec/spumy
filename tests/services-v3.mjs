// Phase 10 V3 — services communs : position (src/core/position) et routage IGN (src/core/routage). Tests du catalogue
// docs/specifications-v3/07-ACCEPTATION-ET-TESTS.md § 6 (T-POS-01 à 03, T-RTE-01 à 04), sans réseau : le client IGN est
// éprouvé avec un faux `fetch` (délais, nouvel essai, Retry-After, quota, annulation). Usage : node tests/services-v3.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as P from "../src/core/position/position.js";
import * as R from "../src/core/routage/routage.js";
import * as IGN from "../src/core/routage/ign.js";
import * as OM from "../src/core/meteo/openmeteo.js";
import { meteoCreneau, serieOpenMeteo, forceBeaufort } from "../src/bord/v3/index.js";

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
let pass = 0, fail = 0;
const t = (nom, ok, detail = "") => { if (ok) pass++; else { fail++; console.log(`✗ ${nom}${detail ? ` — ${detail}` : ""}`); } };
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
  const v = OM.validerPoint({ latitude: 48, longitude: -4, hourly: { time: [H0, H0 + 3600], wind_speed_10m: [5, 400], wave_height: [-1, 2] } }, ["wind_speed_10m", "wave_height"]);
  t("validation : valeur hors bornes → inconnue (null), jamais une valeur par défaut", v.hourly.wind_speed_10m.join() === "5," && v.hourly.wave_height.join() === ",2");
  t("validation : heures en désordre → réponse refusée", OM.validerPoint({ latitude: 48, longitude: -4, hourly: { time: [H0 + 3600, H0], wind_speed_10m: [1, 2] } }, ["wind_speed_10m"]) === null);
  const m = r1.parId.s0;
  const serie = serieOpenMeteo({ principal: m.principal, second: m.second, marine: m.marine, poste: { lat: 47, lon: -4 }, recupereLe: m.recupereLe });
  const mc = meteoCreneau(serie, Date.UTC(2026, 11, 10, 8), Date.UTC(2026, 11, 10, 11), N, forceBeaufort);
  t("DAT-02 : la sortie de l'adaptateur nourrit le moteur sans conversion (vent 5 m/s, houle 0,8 m, accord des modèles)", mc.ventMs === 5 && Array.isArray(mc.houleM) && mc.houleM[0] === 0.8 && mc.accord?.ecartBeaufort != null, JSON.stringify(mc).slice(0, 200));
}

console.log(`[services-v3] ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
