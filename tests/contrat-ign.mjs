// Contrat IGN (Géoplateforme) — phase 4 V3, sous-tâche 4.14.
// Vérifie contre les VRAIS services ce dont dépend la V3 pour le classement BORD (V3-009, RTE-01 à RTE-04) :
//   1. les services répondent depuis la CI (le bac à sable de Claude ne les atteint pas) ;
//   2. un navigateur peut les appeler depuis l'origine du site publié (CORS), sans relais.
// Le point 2 décide de l'architecture : s'il échoue, il faut le relais du plan B (V3-009), décision de Félix.
// Les positions de test sont des lieux publics (centres-villes), jamais un spot personnel.
//
// Lancé par .github/workflows/contrat-ign.yml (propositions, chaque matin, à la main).
//   node tests/contrat-ign.mjs            réseau réel ; compte rendu dans out/contrat-ign.json
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
import * as ign from "../src/core/ign/reponses.js";

const here = path.dirname(new URL(import.meta.url).pathname), root = path.resolve(here, "..");
const ORIGINE = "https://felixmuzellec.github.io";
const DEPART = { nom: "Coutances, centre", lon: -1.445, lat: 49.048 };
const ARRIVEE = { nom: "Granville, centre", lon: -1.597, lat: 48.838 };
const LOIN = { nom: "Paris, centre", lon: 2.352, lat: 48.857 };
// Trajet de référence (premier passage du 23 nov. 2026, n° 45210735483) : une dérive de plus de 20 % signale un
// changement des données ou du calcul de l'IGN, à examiner avant l'étalonnage (ARCHITECTURE-V3 § 4).
const REFERENCE = { minutes: 2899 / 60, km: 30.0322, ecartMax: 0.2 };
// Délais de l'application (ARCHITECTURE-V3 § 5) : une réponse plus lente serait abandonnée par l'application.
const DELAI_MS = { capacites: 10000, geocodage: 5000, commune: 5000, itineraire: 8000, isochrone: 10000 };
const BASE = "https://data.geopf.fr";
const APPELS = {
  capacites: `${BASE}/navigation/getcapabilities`,
  geocodage: `${BASE}/geocodage/search?q=${encodeURIComponent("Coutances")}&limit=1`,
  commune: `${BASE}/geocodage/reverse?lon=${DEPART.lon}&lat=${DEPART.lat}&index=address&limit=1`,
  itineraire: `${BASE}/navigation/itineraire?resource=bdtopo-osrm&start=${DEPART.lon},${DEPART.lat}&end=${ARRIVEE.lon},${ARRIVEE.lat}&profile=car&optimization=fastest`,
  isochrone: `${BASE}/navigation/isochrone?resource=bdtopo-valhalla&point=${DEPART.lon},${DEPART.lat}&costType=time&costValue=3600&timeUnit=second&profile=car&direction=departure`,
};

let pass = 0, fail = 0;
const lignes = [];
const t = (n, c, info = "") => {
  if (c) pass++; else fail++;
  const l = `  ${c ? "✓" : "✗"} ${n}${info ? " — " + info : ""}`;
  lignes.push(l); console.log(l);
};
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const compte = { date: new Date().toISOString(), origine: ORIGINE, depart: DEPART.nom, arrivee: ARRIVEE.nom, serveur: {}, navigateur: {} };

// 1. Depuis la CI (Node), avec l'en-tête Origin du site publié : réponse, contenu, en-tête CORS renvoyé.
console.log("[ign] services, depuis la CI");
for (const [nom, url] of Object.entries(APPELS)) {
  const r = { url };
  try {
    const t0 = performance.now();
    const res = await fetch(url, { headers: { Origin: ORIGINE, Accept: "application/json" } });
    r.statut = res.status;
    r.acao = res.headers.get("access-control-allow-origin");
    const texte = await res.text();
    r.ms = Math.round(performance.now() - t0);
    try { r.json = JSON.parse(texte); } catch { r.extrait = texte.slice(0, 200); }
  } catch (e) {
    r.erreur = e?.cause?.code || e?.cause?.message || e?.message;
  }
  compte.serveur[nom] = r;
  await pause(400); // la Géoplateforme limite à 5 requêtes par seconde et par adresse
}
const s = compte.serveur;
t("capacités de navigation", s.capacites.statut === 200 && !!s.capacites.json,
  s.capacites.erreur || `HTTP ${s.capacites.statut}`);
if (s.capacites.json) {
  const res = (s.capacites.json.resources || []).map((x) => x.id);
  compte.ressources = res;
  t("ressources bdtopo-osrm et bdtopo-valhalla annoncées", res.includes("bdtopo-osrm") && res.includes("bdtopo-valhalla"), res.join(", ") || "liste vide");
}
const geo = ign.geocodage(s.geocodage.json);
t("géocodage : un lieu valide pour « Coutances »", s.geocodage.statut === 200 && geo.ok,
  s.geocodage.erreur || `HTTP ${s.geocodage.statut}${geo.ok ? ", " + geo.value.label : ", " + geo.error.details.raison}`);
const com = ign.commune(s.commune.json);
t("commune d'un point (géocodage inverse) : un nom rendu", s.commune.statut === 200 && com.ok, s.commune.erreur || `HTTP ${s.commune.statut}, ${com.ok ? com.value : com.error.details.raison}`);
const it = ign.itineraire(s.itineraire.json);
t("itinéraire voiture : réponse valide (durée, distance, vitesse cohérente)", s.itineraire.statut === 200 && it.ok,
  s.itineraire.erreur || `HTTP ${s.itineraire.statut}${it.ok ? `, ${it.value.minutes.toFixed(1)} min, ${it.value.km.toFixed(1)} km` : ", " + it.error.details.raison}`);
const iso = ign.isochrone(s.isochrone.json, DEPART);
t("isochrone voiture 60 min : zone valide (fermée, en France, contenant le départ)", s.isochrone.statut === 200 && iso.ok,
  s.isochrone.erreur || `HTTP ${s.isochrone.statut}${iso.ok ? ", " + iso.value.type : ", " + iso.error.details.raison}`);
for (const [nom, r] of Object.entries(s)) {
  if (r.ms != null) t(`temps de réponse ${nom} sous le délai de l'application (${DELAI_MS[/** @type {keyof typeof DELAI_MS} */ (nom)] / 1000} s)`, r.ms <= DELAI_MS[/** @type {keyof typeof DELAI_MS} */ (nom)], `${r.ms} ms`);
}
if (it.ok) {
  const ecart = it.value.minutes / REFERENCE.minutes - 1;
  compte.reference = { minutes: +it.value.minutes.toFixed(2), km: +it.value.km.toFixed(3), ecart: +ecart.toFixed(3) };
  t(`trajet de référence ${DEPART.nom} → ${ARRIVEE.nom} stable (±${REFERENCE.ecartMax * 100} %)`, Math.abs(ecart) <= REFERENCE.ecartMax,
    `${it.value.minutes.toFixed(1)} min contre ${REFERENCE.minutes.toFixed(1)} (${(ecart * 100).toFixed(1)} %)`);
}
if (it.ok && iso.ok) {
  // Cohérence des deux services : un lieu à moins de 55 min par l'itinéraire est dans la zone des 60 min ; Paris n'y est pas.
  if (it.value.minutes <= 55) t(`cohérence : ${ARRIVEE.nom} (${it.value.minutes.toFixed(0)} min) est dans la zone des 60 min`, ign.dansZone(ARRIVEE, iso.value));
  t(`cohérence : ${LOIN.nom} est hors de la zone des 60 min`, !ign.dansZone(LOIN, iso.value));
  const anneaux = iso.value.type === "Polygon" ? [iso.value.coordinates] : iso.value.coordinates;
  compte.zone = { type: iso.value.type, polygones: anneaux.length, points: anneaux.flat().reduce((n, a) => n + a.length, 0) };
}
for (const nom of Object.keys(APPELS)) compte.serveur[nom].json = compte.serveur[nom].json ? "(reçu)" : undefined;
console.log("  en-têtes Access-Control-Allow-Origin : " + Object.entries(s).map(([n, r]) => `${n} = ${r.acao ?? "absent"}`).join(" ; "));

// 2. Depuis un vrai navigateur (Chromium), dans une page de l'origine du site publié : c'est le navigateur qui
// applique le CORS. La page est servie localement par Playwright à l'adresse du site ; les appels à l'IGN partent
// vraiment sur le réseau.
console.log("[ign] appels depuis une page de " + ORIGINE + " (Chromium)");
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.route(`${ORIGINE}/**`, (route) => route.fulfill({ status: 200, contentType: "text/html", body: "<!doctype html><title>contrat IGN</title>" }));
  await page.goto(`${ORIGINE}/spumy/contrat-ign.html`);
  for (const [nom, url] of Object.entries(APPELS)) {
    if (nom === "capacites") continue;
    const r = await page.evaluate(async (u) => {
      try { const res = await fetch(u); const j = await res.json().catch(() => null); return { statut: res.status, lu: !!j }; }
      catch (e) { return { erreur: String(e?.message || e) }; }
    }, url);
    compte.navigateur[nom] = r;
    t(`navigateur → ${nom} (CORS)`, r.statut === 200 && r.lu, r.erreur ? `bloqué ou injoignable : ${r.erreur}` : `HTTP ${r.statut}`);
    await pause(400);
  }
} finally {
  await browser.close();
}

// 3. Poids réel du premier affichage de la Carte (PT9-20, T-PERF-05, CT-23) : 16 tuiles au plus (compté par tests/perf-v3.mjs) et 800 Ko (Félix, 17 déc. 2026, 17 h 29 ; 400 Ko supposés avant toute mesure). On
// demande ici les 16 tuiles qui entourent des villes de la côte, aux zooms du cadrage de départ ; le plus lourd des carrés doit tenir.
console.log("[ign] poids des tuiles du Plan IGN");
{
  // Adresse des tuiles lue là où elle est écrite : src/app/v3/fond.js (fond de carte commun, P12-B12 ; carte.jsx la réexporte).
  const carte = fs.readFileSync(path.join(root, "src/app/v3/fond.js"), "utf8"), modele = [.../** @type {RegExpExecArray} */ (/TUILES_PLAN_IGN = "([^"]+)"\s*\+ "([^"]+)"/.exec(carte))].slice(1).join("");
  const tuile = (lat, lon, z) => { const n = 2 ** z, r = (lat * Math.PI) / 180; return [Math.floor(((lon + 180) / 360) * n), Math.floor(((1 - Math.asinh(Math.tan(r)) / Math.PI) / 2) * n)]; };
  compte.tuiles = [];
  for (const [nom, lat, lon] of [["Brest", 48.39, -4.486], ["Granville", 48.838, -1.597]]) for (const z of [9, 10, 11]) {
    const [x0, y0] = tuile(lat, lon, z), l = Array.from({ length: 16 }, (_, i) => modele.replace("{z}", String(z)).replace("{x}", String(x0 - 1 + (i % 4))).replace("{y}", String(y0 - 1 + Math.floor(i / 4))));
    const tailles = await Promise.all(l.map((u) => fetch(u, { headers: { Origin: ORIGINE } }).then(async (r) => (r.status === 200 ? (await r.arrayBuffer()).byteLength : NaN)).catch(() => NaN)));
    const ko = tailles.reduce((a, b) => a + b, 0) / 1024; compte.tuiles.push({ lieu: nom, zoom: z, ko: Math.round(ko), plusLourde: Math.round(Math.max(...tailles) / 1024) });
    t(`T-PERF-05 : Plan IGN autour de ${nom}, zoom ${z} : 16 tuiles en 800 Ko au plus`, ko > 0 && ko <= 800, `${Math.round(ko)} Ko`);
    await pause(400);
  }
}

compte.resultat = { reussis: pass, echecs: fail };
fs.mkdirSync(path.join(root, "out"), { recursive: true });
fs.writeFileSync(path.join(root, "out", "contrat-ign.json"), JSON.stringify(compte, null, 2) + "\n");
if (process.env.GITHUB_STEP_SUMMARY) {
  fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## Contrat IGN — ${pass}/${pass + fail}\n\n\`\`\`\n${lignes.join("\n")}\n\`\`\`\n`);
}
console.log(`Contrat IGN : ${pass}/${pass + fail}`);
if (fail) process.exit(1);
