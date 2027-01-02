// Phase 12 V3 — écran BATEAU « Sortir aujourd'hui ? » (src/app/v3/bateau.jsx, route #bateau), éprouvé dans Chromium sans réseau
// extérieur : Open-Meteo et Open-Meteo Marine simulés ; toute autre requête vers un tiers fait échouer le test. Tests : T-BAT-08 (bateau de la
// sortie : profil ou saisie, enregistrement possible ; sans l'un ni l'autre, aucun verdict), T-BAT-07 en partie (spots bateau et sorties de la
// V2 repris, sans rien écrire), AC-P11-01, AC-P11-02 (onglet Offshore inchangé tant que le verdict n'est pas publié), AC-P11-03 (ni Pertinence
// ni note sur 10), sécurité jamais compensée (force 7), panne de la météo (jamais « possible »), deux thèmes, téléphone et ordinateur,
// aucun défilement horizontal, axe-core. Heure du passage fixée (tests/heure-v3.mjs).
// Usage : node scripts/build-bord-v3.mjs && node tests/bateau-ecran-v3.mjs [--captures <dossier>]
import { noter } from "./controles.mjs";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
import { root, servir, TUILE } from "./simulation-v3.mjs";
import { MAINTENANT, figer } from "./heure-v3.mjs";
import * as PRES from "../src/app/presentation/index.js";

const CAP = process.argv.includes("--captures") ? path.resolve(process.argv[process.argv.indexOf("--captures") + 1]) : null;
if (CAP) fs.mkdirSync(CAP, { recursive: true });
let pass = 0, fail = 0;
const t = (nom, ok, detail = "") => { noter(nom, ok); if (ok) pass++; else { fail++; console.log(`✗ ${nom}${detail ? ` — ${detail}` : ""}`); } };
const { s, origine } = servir(), browser = await chromium.launch();
const BASE = `${origine}/bord-v3/index.html`;

// Spots bateau et sorties de la V2 (fictifs : aucune marque réelle), gardés comme la V2 les garde.
const SPOTS = [{ id: "b-essai01", name: "Marque d'essai proche", lat: 48.34, lon: -4.52, type: "roche", depth: 18, updatedAt: 1 },
  { id: "b-essai02", name: "Marque d'essai au large", lat: 48.1, lon: -4.95, type: "epave", depth: 60, updatedAt: 2 }];
const TRIPS = [{ id: "t-essai01", spotId: "b-essai01", date: "2026-07-01", start: "07:00", end: "10:00", catches: [{ sp: "vieille", n: 2 }], updatedAt: 3 }];
const H0 = Math.floor(MAINTENANT / 3.6e6) * 3600 - 24 * 3600, HEURES = Array.from({ length: 24 * 9 }, (_, i) => H0 + i * 3600);
const col = (v) => HEURES.map(() => v);
const prevision = (o) => ({ hourly: { time: HEURES, ...Object.fromEntries(["meteofrance_seamless", "ecmwf_ifs025"].flatMap((m) => [[`wind_speed_10m_${m}`, col(o.vent ?? 3)], [`wind_gusts_10m_${m}`, col(o.rafales ?? 5)], [`wind_direction_10m_${m}`, col(300)], [`visibility_${m}`, col(20000)], [`weather_code_${m}`, col(2)], [`cape_${m}`, col(0)]])) } });
const marine = () => ({ hourly: { time: HEURES, ...Object.fromEntries(["meteofrance_wave", "ecmwf_wam025"].flatMap((m) => [[`wave_height_${m}`, col(0.3)], [`wave_period_${m}`, col(7)], [`wave_peak_period_${m}`, col(9)], [`wave_direction_${m}`, col(280)], [`sea_surface_temperature_${m}`, col(15)]])) } });
const multi = (u, f) => { const q = new URL(u).searchParams, n = q.get("latitude").split(",").length, r = Array.from({ length: n }, () => f()); return n === 1 ? r[0] : r; };

/** @param {{ width: number, height: number }} vue @param {{ scheme?: string, profil?: any, sansSpots?: boolean, rafales?: number, panne?: boolean, csp?: boolean, geo?: boolean, ancre?: string, attendre?: string, fondKo?: boolean }} o */
async function ouvrir(vue, o = {}) {
  const ctx = await browser.newContext({ serviceWorkers: "block", viewport: vue, colorScheme: o.scheme ?? "light", bypassCSP: o.csp === false, ...(o.geo ? { geolocation: { latitude: 48.39, longitude: -4.49, accuracy: 25 }, permissions: ["geolocation"] } : {}) });
  const tiers = [], erreurs = [], meteo = [], ign = [], tuiles = [], osm = [];
  await ctx.route((u) => u.origin !== origine, (route) => {
    const u = route.request().url();
    if (/open-meteo\.com/.test(u)) { meteo.push(u); if (o.panne) return route.abort("failed"); }
    if (u.startsWith("https://api.open-meteo.com/")) return route.fulfill({ json: multi(u, () => prevision({ rafales: o.rafales })) });
    if (u.startsWith("https://marine-api.open-meteo.com/")) return route.fulfill({ json: multi(u, marine) });
    if (u.startsWith("https://tile.openstreetmap.org/")) { osm.push(u); return route.fulfill({ body: TUILE, contentType: "image/png" }); }
    if (u.startsWith("https://data.geopf.fr/wmts") && o.fondKo) { tuiles.push(u); return route.abort("failed"); }
    if (u.startsWith("https://data.geopf.fr/wmts")) { tuiles.push(u); return route.fulfill({ body: TUILE, contentType: "image/png" }); } // fond Plan IGN (PF-24), permis
    if (/data\.geopf\.fr/.test(u)) { ign.push(u); return route.abort(); } // aucun appel IGN en BATEAU (T-RTE-03), compté
    tiers.push(u); return route.abort();
  });
  await ctx.addInitScript(({ spots, trips, profil }) => {
    if (sessionStorage.getItem("essai-pose")) return; sessionStorage.setItem("essai-pose", "1");
    /** @type {any} */ (window).__NO_LAUNCH__ = true;
    if (spots) { localStorage.setItem("bar:offshore:spots", JSON.stringify(spots)); localStorage.setItem("bar:offshore:trips", JSON.stringify(trips)); }
    if (profil) localStorage.setItem("spumy:v3:bateau:profil", JSON.stringify(profil));
  }, { spots: o.sansSpots ? null : SPOTS, trips: TRIPS, profil: o.profil ?? null });
  await figer(ctx);
  const page = await ctx.newPage();
  page.on("pageerror", (e) => erreurs.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) erreurs.push(m.text()); });
  await page.goto(`${BASE}${o.ancre ?? "#bateau"}`);
  await page.waitForSelector(o.attendre ?? ".home-bateau-v3", { timeout: 20000 });
  return { ctx, page, tiers, erreurs, meteo, ign, tuiles, osm };
}
const texte = (page) => page.evaluate(() => document.querySelector("main")?.innerText ?? "");
/** Saisie du bateau de la sortie. */
async function saisir(page, { categorie = "C", armement = "cotier", port = "48.38, -4.49", vitesse = "15", tempsMax = "30", enregistrer = false } = {}) {
  await page.click('[role="radio"]:has-text("Saisir pour cette sortie")');
  await page.selectOption('label:has-text("Catégorie") select', categorie);
  await page.selectOption('label:has-text("Armement") select', armement);
  await page.fill('label:has-text("Port") input', port); await page.fill('label:has-text("Vitesse") input', vitesse); await page.fill('label:has-text("Temps de route") input', tempsMax);
  if (enregistrer) await page.check('label:has-text("Enregistrer ce bateau") input');
}
const voir = async (page) => { await page.click("text=Voir si je peux sortir"); await page.waitForSelector("[data-verdict]", { timeout: 20000 }); };

// 1. Bateau de la sortie (T-BAT-08, AC-P11-01) et onglet Offshore inchangé (AC-P11-02).
{
  const { ctx, page, tiers, erreurs, ign } = await ouvrir({ width: 390, height: 844 });
  const tx = await texte(page);
  t("P12-N01 (revue R3) : sans profil, le mode Offshore actuel (marques, sorties, modèle, export) est joignable sans rien saisir", (await page.getAttribute('a.lien-v2-b6:has-text("Gérer tes marques et tes sorties")', "href")) === "../index.html");
  t("T-BAT-08, AC-P11-01 : sans profil, seule la saisie est proposée ; « Voir si je peux sortir » fermé sans catégorie ni armement", /Avec quel bateau \?/.test(tx) && !(await page.$('[role="radio"]:has-text("Mon bateau")')) && await page.isDisabled("text=Voir si je peux sortir"));
  // Verdict publié (seuils validés par Félix le 31 déc. 2026, P12-Q1 ; P12-S06) : l'onglet Offshore mène au BATEAU V3 (P12-N01), marqué comme mode ouvert.
  const modes = await page.$$eval(".modes6 a.modecard6", (l) => l.map((a) => ({ mode: a.querySelector("b")?.textContent, href: a.getAttribute("href"), courant: a.getAttribute("aria-current"), logo: a.querySelector("img")?.getAttribute("src")?.replace(/^.*\//, "") })));
  t("AC-P11-02, P12-N01, P12-L01 : écran BATEAU : haut de Home du prototype (HomeBateau) : Offshore choisi, avec le logo OFFSHORE ; Shore ramène au BORD, avec le logo INSHORE", modes.length === 2
    && modes.some((m) => m.mode === "Offshore" && m.href === "#bateau" && m.courant === "page" && m.logo === "offshore-256.webp") && modes.some((m) => m.mode === "Shore" && m.href === "#home" && m.courant === null && m.logo === "inshore-256.webp")
    && (await page.$$(".slogan6")).length === 1 && !!(await page.$('.hbrand6 img[src$="spumy-symbole-256.webp"]')), JSON.stringify(modes));
  const rendus = await page.evaluate(() => [...document.querySelectorAll(".modes6 .modecard6 img, .hbrand6 img")].map((i) => ({ f: (i.currentSrc || i.src).replace(/^.*\//, ""), l: Math.round(i.getBoundingClientRect().width), n: Math.max(i.srcset ? 0 : i.naturalWidth, ...(i.srcset.match(/ (\d+)w/g) ?? []).map((x) => Number(x.trim().slice(0, -1)))) }))); // n : plus grand fichier proposé (srcset), sinon largeur du fichier
  t("P12-L01 (revue R4) : Home Offshore : logos rendus : modes à 36 px au moins, BRAND à 40 px au moins, fichiers au moins deux fois plus grands", rendus.length === 3 && rendus.every((r) => r.l >= (/^spumy/.test(r.f) ? 40 : 36) && r.n >= 2 * r.l), JSON.stringify(rendus));
  await saisir(page, { categorie: "C", armement: "" });
  t("T-BAT-08 : saisie incomplète (sans armement) → aucun verdict possible", await page.isDisabled("text=Voir si je peux sortir"));
  await saisir(page, { enregistrer: true });
  const avant = await page.evaluate(() => [localStorage.getItem("bar:offshore:spots"), localStorage.getItem("bar:offshore:trips")].join("|"));
  await voir(page);
  const r = await page.evaluate(() => ({ verdict: document.querySelector("[data-verdict]")?.getAttribute("data-verdict"), titre: document.querySelector("#t-verdict")?.textContent, zones: [...document.querySelectorAll("article[data-zone]")].map((a) => a.getAttribute("data-zone")),
    nr: [...document.querySelectorAll("li[data-zone]")].map((a) => a.getAttribute("data-zone")), profil: localStorage.getItem("spumy:v3:bateau:profil"), jauges: document.querySelectorAll("article[data-zone] [data-espece] .disc").length, conf: [...document.querySelectorAll("article[data-zone] [data-espece]")].filter((x) => /Confiance|Favorabilité/.test(x.textContent) && /ne change pas le rang/.test(x.textContent)).length }));
  const tx2 = await texte(page);
  t("BATEAU : sous « Sortie possible », jamais la raison d'une zone écartée", !/abri/.test(await page.textContent(".raison-verdict-v3") ?? "abri") && /aucune alerte connue/i.test(await page.textContent(".raison-verdict-v3") ?? ""));
  t("T-BAT-08 : saisie complète → verdict de la sortie, avec ses heures", r.verdict === "possible" && /^Sortie possible : 07:00–12:00$/.test(r.titre ?? ""), JSON.stringify(r));
  t("T-BAT-07 : spots bateau de la V2 repris : la marque proche classée ; la marque au large (plus de 6 milles d'un abri, armement côtier) non recommandée", r.zones.includes("b-essai01") && r.nr.includes("b-essai02"), JSON.stringify(r));
  t("BATEAU : chaque espèce proposée montre sa Favorabilité et sa Confiance (deux scores, jamais Pertinence ni note sur 10)", r.jauges > 0 && r.conf === r.jauges && !/pertinence|\/\s*10\b/i.test(tx2));
  t("PF-02 : la source et l'heure de la météo sont écrites", /Open-Meteo \(AROME, puis ECMWF\) ; Open-Meteo Marine \(MFWAM, puis ECMWF WAM\), reçues à \d{2}:\d{2}/.test(tx2));
  t("SEC_RAPPELS : « Avant de larguer » : aide à la flottabilité, canal 16, informer un proche ; BMS non lu dit", /aide à la flottabilité/i.test(tx2) && /canal 16/.test(tx2) && /informer un proche/i.test(tx2) && /BMS non lu/.test(tx2));
  t("T-BAT-08 : bateau saisi avec « Enregistrer » → gardé dans Profil", JSON.parse(r.profil ?? "{}").categorie === "C" && JSON.parse(r.profil ?? "{}").armement === "cotier");
  t("T-BAT-07 : lecture seule : spots et sorties de la V2 inchangés", avant === await page.evaluate(() => [localStorage.getItem("bar:offshore:spots"), localStorage.getItem("bar:offshore:trips")].join("|")));
  t("T-RTE-03, P12-D06 : aucun appel à l'IGN (itinéraire, isochrone, géocodage) en BATEAU ; aucun seuil routier", ign.length === 0 && !/60 min/.test(tx2), ign.join(" | "));
  t("BATEAU : aucune requête vers un tiers autre qu'Open-Meteo ; aucune erreur", tiers.length === 0 && erreurs.length === 0, [...tiers, ...erreurs].join(" | "));
  t("P12-N01, P12-Q8 : ajouter une marque et noter une sortie restent joignables : lien vers le mode Offshore actuel sous le verdict", (await page.getAttribute('a.lien-v2-b6:has-text("Gérer tes marques et tes sorties")', "href")) === "../index.html");
  t("P12-D05 : « Voir la mer heure par heure » mène à la Météo BATEAU (prototype validé, HomeBateau)", (await page.getAttribute('a:has-text("Voir la mer heure par heure")', "href")) === "#bateau-meteo");
  await page.click("text=Changer de bateau");
  t("T-BAT-08 : profil enregistré → proposé par défaut au retour", !!(await page.$('[role="radio"][aria-checked="true"]:has-text("Mon bateau")')));
  await voir(page);
  t("T-BAT-08 : les deux chemins (saisie, profil) mènent au même verdict", (await page.getAttribute("[data-verdict]", "data-verdict")) === "possible");
  await ctx.close();
}
// 1 bis. Position du téléphone accordée (P12-D04) : le BATEAU n'appelle jamais l'IGN, même quand le BORD connaît la position.
{
  const { ctx, page, ign } = await ouvrir({ width: 390, height: 844 }, { geo: true, profil: { categorie: "C", armement: "cotier", port: { lat: 48.38, lon: -4.49 }, vitesseNoeuds: 15, tempsMaxMin: 30 } });
  await voir(page); await page.waitForTimeout(1500);
  t("T-RTE-03, P12-D06 : position accordée, écran BATEAU : aucun appel à l'IGN", ign.length === 0, ign.slice(0, 3).join(" | "));
  await ctx.close();
}
// 2. Sécurité jamais compensée : force 7 prévue → sortie non recommandée, aucune note à côté.
{
  const { ctx, page } = await ouvrir({ width: 390, height: 844 }, { rafales: 16, profil: { categorie: "C", armement: "cotier", port: { lat: 48.38, lon: -4.49 }, vitesseNoeuds: 15, tempsMaxMin: 30 } });
  await voir(page);
  const r = await page.evaluate(() => ({ v: document.querySelector("[data-verdict]")?.getAttribute("data-verdict"), classees: document.querySelectorAll("article[data-zone]").length, jauges: document.querySelectorAll(".disc, .gauge").length, tx: document.querySelector("main")?.innerText ?? "" }));
  t("B1, B11 (écran) : force 7 → « Sortie non recommandée », aucune zone classée ni note affichée, raison écrite", r.v === "non-recommandee" && r.classees === 0 && r.jauges === 0 && /force 7/.test(r.tx), JSON.stringify({ ...r, tx: r.tx.slice(0, 300) }));
  await ctx.close();
}
// 3. Météo en panne : jamais « possible » ; dit à l'écran.
{
  const { ctx, page } = await ouvrir({ width: 390, height: 844 }, { panne: true, profil: { categorie: "C", armement: "cotier", port: { lat: 48.38, lon: -4.49 }, vitesseNoeuds: 15, tempsMaxMin: 30 } });
  await voir(page);
  const tx = await texte(page), v = await page.getAttribute("[data-verdict]", "data-verdict");
  t("SEC-02 (écran) : météo indisponible → dit, sortie « à vérifier » ou « non recommandée », jamais « possible »", /Météo indisponible/.test(tx) && v !== "possible" && v !== "", v ?? "");
  await ctx.close();
}
// 3 bis. Écran laissé ouvert plus de 12 h : prévision ancienne, sécurité « à vérifier », Actualiser (PT9-01).
{
  const { ctx, page } = await ouvrir({ width: 390, height: 844 }, { profil: { categorie: "C", armement: "cotier", port: { lat: 48.38, lon: -4.49 }, vitesseNoeuds: 15, tempsMaxMin: 30 } });
  await voir(page);
  const avant = await page.getAttribute("[data-verdict]", "data-verdict");
  await page.clock.fastForward("13:00:00"); await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await page.waitForSelector(".ancienne-v3", { timeout: 10000 }).catch(() => null);
  const apres = await page.getAttribute("[data-verdict]", "data-verdict");
  t("PT9-01 (écran BATEAU) : prévision de plus de 12 h → « ancienne », jamais « possible », bouton Actualiser", avant === "possible" && !!(await page.$(".ancienne-v3")) && apres !== "possible" && await page.isVisible("text=Actualiser"), `${avant} → ${apres}`);
  await page.click("text=Actualiser"); await page.waitForSelector("[data-verdict]", { timeout: 20000 });
  t("PT9-01 : Actualiser relit la prévision, l'alerte d'ancienneté disparaît", !(await page.$(".ancienne-v3")));
  await ctx.close();
}
// 4. Aucun spot bateau : rien d'inventé.
{
  const { ctx, page } = await ouvrir({ width: 390, height: 844 }, { sansSpots: true, profil: { categorie: "C", armement: "cotier" } });
  await voir(page);
  t("BATEAU : aucun spot bateau → « Aucun spot bateau », aucun verdict inventé, aucune requête météo", /Aucun spot bateau/.test(await texte(page)) && (await page.getAttribute("[data-verdict]", "data-verdict")) === "");
  await ctx.close();
}
// 6. Météo BATEAU, couches Vent et Mer (P12-D05, T-MET-01, MET-02 ; maquette 15-meteo-bateau).
{
  const M = { ancre: "#bateau-meteo", attendre: ".meteo-bateau-v3" };
  const { ctx, page, tiers, erreurs, meteo, ign, tuiles } = await ouvrir({ width: 390, height: 844 }, M);
  await page.waitForSelector('[data-etat="fraiche"] .pt-mer', { timeout: 20000 });
  const coords = (u) => { const q = new URL(u).searchParams; return `${q.get("latitude")}|${q.get("longitude")}`; };
  const prev = meteo.filter((u) => u.startsWith("https://api.open-meteo.com/")), mar = meteo.filter((u) => u.startsWith("https://marine-api.open-meteo.com/"));
  const n = prev.length ? new URL(prev[0]).searchParams.get("latitude").split(",").length : 0;
  const lu = await page.evaluate(() => ({ couche: document.querySelector("[data-couche]")?.getAttribute("data-couche"), coche: document.querySelector('.couche6 [aria-checked="true"]')?.textContent,
    pts: [...document.querySelectorAll(".pt-mer b")].map((b) => b.textContent), fl: document.querySelectorAll(".pt-mer .fl-mer").length, marques: document.querySelectorAll(".marque-mer").length, tx: document.querySelector("main")?.innerText ?? "" }));
  const chevauche = await page.evaluate(() => { const r = [...document.querySelectorAll(".pt-mer b")].map((b) => b.getBoundingClientRect()); return r.some((a, i) => r.some((b, j) => j > i && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom)); });
  const enTexte = await page.$$eval(".valeurs-mer li", (l) => l.length);
  t("T-MET-01, MET-02 : couche Mer à l'ouverture, étiquettes « hauteur · période » et flèches, jamais chevauchées ; chaque point de la grille en texte", lu.couche === "mer" && lu.coche === "Mer" && lu.pts.length > 1 && lu.pts.length <= n && lu.pts.every((x) => x === "0,3 m · 7 s") && lu.fl === lu.pts.length && !chevauche && enTexte === n, JSON.stringify({ ...lu, tx: "", n, chevauche, enTexte }));
  t("T-MET-01 : vent et mer demandés aux mêmes points (mêmes coordonnées dans les deux adresses)", prev.length === 1 && mar.length === 1 && coords(prev[0]) === coords(mar[0]), [...prev, ...mar].join(" | "));
  t("UX-V3 § 8 (BATEAU) : tes marques en petits carrés pour situer la mer", lu.marques === 2);
  const rot = async () => page.$$eval(".pt-mer .fl-mer", (l) => [...new Set(l.map((e) => /** @type {SVGElement} */ (e).style.rotate))]);
  const rMer = await rot();
  t("Revue R2 : flèche Mer dans le sens où vont les vagues (venues de 280°, donc vers 100° : flèche dessinée vers l'est tournée de 10°)", rMer.length === 1 && rMer[0] === "10deg", rMer.join(","));
  t("Revue R2 : le point de référence dit sa distance à la première marque ; retour vers « Sortir aujourd'hui ? »", /« Marque d'essai proche », à \d+,\d km/.test(lu.tx) && (await page.getAttribute(".retour-b6", "href")) === "#bateau");
  t("PF-02 : source et heure écrites (vagues et vent), sous la carte et au pied", /Open-Meteo Marine \(MFWAM, puis ECMWF WAM\), reçue à \d{2}:\d{2}/.test(lu.tx) && /Vent : Open-Meteo \(AROME, puis ECMWF\) ; vagues : Open-Meteo Marine/.test(lu.tx));
  t("BAT-04 : la Météo BATEAU ne juge pas la sortie (seuils à valider), aucune note ni verdict", /ne juge pas la sortie/.test(lu.tx) && !/Sortie possible|non recommandée|pertinence|\/\s*10\b/i.test(lu.tx));
  t("UX-V3 § 8 point 5 : courbes de 48 h (hauteur, période, vent et rafales)", (await page.$$("figure.fig6 svg[role=img]")).length === 3);
  await page.click('.couche6 [role="radio"]:has-text("Vent")');
  const vent = await page.$$eval(".pt-mer b", (l) => l.map((b) => b.textContent));
  const rVent = await page.$$eval(".pt-mer .fl-mer", (l) => [...new Set(l.map((e) => /** @type {SVGElement} */ (e).style.rotate))]);
  t("Revue R2 : flèche Vent dans le sens où va le vent (venu de 300°, donc vers 120° : tournée de 30°)", rVent.length === 1 && rVent[0] === "30deg", rVent.join(","));
  t("MET-02 : bascule « Vent | Mer » : la couche Vent écrit vent et rafales en nœuds aux mêmes points", vent.length > 1 && vent.every((x) => x === "6 nds, raf. 10"), vent.slice(0, 3).join(" | "));
  const h0 = await page.textContent("#h-mer-ici");
  await page.fill("#h-mer", "6");
  t("UX-V3 § 8 point 2 : curseur horaire sur 48 h, l'heure affichée suit", (await page.getAttribute("#h-mer", "max")) === "48" && (await page.textContent("#h-mer-ici")) !== h0 && await page.isVisible("text=Maintenant"));
  t("PF-24 : fond Plan IGN, tuiles de la vue seulement (au plus quelques dizaines)", tuiles.length > 0 && tuiles.length < 60, String(tuiles.length));
  t("T-RTE-03, P12-D06 : Météo BATEAU : aucun appel IGN hors du fond de carte ; aucune requête tierce ; aucune erreur", ign.length === 0 && tiers.length === 0 && erreurs.length === 0, [...ign, ...tiers, ...erreurs].join(" | "));
  await ctx.setOffline(true); await page.evaluate(() => dispatchEvent(new Event("offline")));
  await page.waitForSelector('[data-etat="hors-ligne-cache"]', { timeout: 10000 });
  t("S6, UX-V3 § 8 point 7 : hors ligne, la dernière prévision reste, avec son heure de réception ; le fond dit qu'il a besoin du réseau", /Hors ligne : dernière prévision, reçue à \d{2}:\d{2}/.test(await texte(page)) && (await page.$$(".pt-mer")).length > 0 && /Carte indisponible hors ligne/.test(await texte(page)));
  await ctx.close();
}
{
  const { ctx, page } = await ouvrir({ width: 390, height: 844 }, { ancre: "#bateau-meteo", attendre: ".meteo-bateau-v3", panne: true });
  await page.waitForSelector('[data-etat="panne"]', { timeout: 20000 });
  const tx = await texte(page);
  t("SEC-02 (Météo BATEAU) : prévision en panne → dit, aucune valeur ni flèche, « à vérifier », bouton Réessayer", /Prévision indisponible/.test(tx) && /à vérifier/.test(tx) && (await page.$$(".pt-mer")).length === 0 && !/\d,\d m · \d+ s/.test(tx) && await page.isVisible("text=Réessayer"));
  await ctx.setOffline(true); await page.evaluate(() => dispatchEvent(new Event("offline")));
  await page.waitForSelector('[data-etat="hors-ligne"]', { timeout: 10000 });
  t("S6 : hors ligne sans prévision reçue, « la carte de la mer a besoin du réseau », aucune valeur", /a besoin du réseau/.test(await texte(page)) && (await page.$$(".pt-mer")).length === 0);
  await ctx.close();
}
{
  const { ctx, page, meteo } = await ouvrir({ width: 390, height: 844 }, { ancre: "#bateau-meteo", attendre: ".meteo-bateau-v3", sansSpots: true });
  await page.waitForTimeout(500);
  t("AC-P14-02 (Météo BATEAU) : sans marque, aucune position inventée, aucune requête météo", /Aucune marque bateau/.test(await texte(page)) && meteo.length === 0);
  await ctx.close();
}
{
  // BORD : aucune couche Mer (MET-02 : en BATEAU seulement).
  const ctx = await browser.newContext({ serviceWorkers: "block", viewport: { width: 390, height: 844 } });
  await ctx.route((u) => u.origin !== origine, (r) => r.abort());
  await figer(ctx);
  const page = await ctx.newPage(); await page.goto(`${BASE}#meteo`); await page.waitForSelector(".page-v3-meteo", { timeout: 20000 });
  t("T-MET-01 : la Météo BORD n'a ni bascule « Vent | Mer » ni couche Mer", !(await page.$(".couche6, .pt-mer")) && !(await page.$('[role="radio"]:text-is("Mer")')));
  await ctx.close();
}
// 7. Carte BATEAU et fiche de zone (P12-D05, E04 ; BAT-01 « conditions sur 7 jours », BAT-06 « d'après tes sorties »).
{
  const { ctx, page, tiers, erreurs, ign, meteo } = await ouvrir({ width: 390, height: 844 }, { ancre: "#bateau-carte", attendre: ".carte-bateau-v3" });
  await page.waitForSelector(".marque-b6", { timeout: 20000 });
  const noms = await page.$$eval(".marque-b6", (l) => l.map((b) => b.getAttribute("data-zone")));
  const tx = await texte(page);
  t("E04 : Carte BATEAU : tes marques de la V2 sur le fond, une par marque, et en liste ; aucune note ni verdict", noms.length === 2 && noms.includes("b-essai01") && /Tes marques en liste/.test(tx) && !/Favorabilité|Sortie possible|pertinence|\/\s*10\b/i.test(tx));
  t("E04 : la Carte BATEAU ne demande aucune météo ni aucun appel IGN hors du fond", meteo.length === 0 && ign.length === 0);
  await page.click('.marque-b6[data-zone="b-essai01"]');
  const bulle = await page.textContent(".bulle-b6");
  t("E04, BAT-06 : bulle de la marque : fond, profondeur, « d'après tes sorties » (1 sortie, 2 poissons), lien vers sa fiche", /Roche, plateau · 18 m/.test(bulle ?? "") && /D'après tes sorties : 1 sortie, 2 poissons/.test(bulle ?? "") && (await page.getAttribute(".bulle-b6 a", "href")) === "#zone=b-essai01", bulle ?? "");
  await page.keyboard.press("Escape");
  t("Carte BATEAU : Échap ferme la bulle", !(await page.$(".bulle-b6")));
  await page.click('.marque-b6[data-zone="b-essai01"]'); await page.click(".bulle-b6 a");
  await page.waitForSelector('.zone-bateau-v3[data-etat="recue"] table', { timeout: 20000 });
  const z = await texte(page), cellules = await page.$$eval(".zone-bateau-v3 tbody tr", (l) => l.length);
  t("BAT-06 : fiche de zone : « D'après tes sorties », prises par espèce, ce n'est pas une note", /D'après tes sorties/.test(z) && /vieille 2/.test(z) && /ce n'est pas une note/.test(z) && !/pertinence|\/\s*10\b/i.test(z));
  t("BAT-01 : fiche de zone : mer et vent sur 7 jours, valeurs lues comme la sécurité, source et heure", cellules === 7 && /0,3 m · 7 s/.test(z) && /6 nds, raf\. 10/.test(z) && /reçues à \d{2}:\d{2}/.test(z));
  t("Carte BATEAU et fiche : aucune requête tierce, aucune erreur", tiers.length === 0 && erreurs.length === 0 && ign.length === 0, [...tiers, ...erreurs, ...ign].join(" | "));
  await ctx.close();
}
{
  // PF-24, P12-B12 : Plan IGN indisponible → OpenStreetMap en secours, attribution changée, CSP respectée ; le Plan IGN d'abord sinon.
  const a = await ouvrir({ width: 390, height: 844 }, { ancre: "#bateau-carte", attendre: ".marque-b6" });
  await a.page.waitForTimeout(800);
  t("PF-24 : fond Plan IGN d'abord, OpenStreetMap jamais demandé quand l'IGN répond", a.tuiles.length > 0 && a.osm.length === 0 && /Plan IGN/.test(await a.page.textContent(".attrib") ?? ""));
  await a.ctx.close();
  const { ctx, page, osm, erreurs } = await ouvrir({ width: 390, height: 844 }, { ancre: "#bateau-carte", attendre: ".marque-b6", fondKo: true });
  await page.waitForFunction(() => /OpenStreetMap/.test(document.querySelector(".attrib")?.textContent ?? ""), null, { timeout: 10000 }).catch(() => null);
  const charge = await page.evaluate(() => document.querySelectorAll(".tuiles-osm .leaflet-tile-loaded").length);
  t("PF-24, P12-B12 : Plan IGN en panne → OpenStreetMap en secours, tuiles affichées (CSP), attribution « contributeurs d'OpenStreetMap », aucune alerte de fond", osm.length > 0 && charge > 0 && /contributeurs d'OpenStreetMap/.test(await page.textContent(".attrib") ?? "") && !/Fond de carte indisponible/.test(await texte(page)) && !erreurs.some((e) => /Content Security Policy/i.test(e)), JSON.stringify({ osm: osm.length, charge, erreurs }));
  await ctx.close();
}
{
  const { ctx, page } = await ouvrir({ width: 390, height: 844 }, { ancre: "#zone=b-inconnue", attendre: ".zone-bateau-v3" });
  t("Fiche de zone inconnue : « Zone introuvable », rien d'inventé", /Zone introuvable/.test(await texte(page)));
  await ctx.close();
}
{
  const { ctx, page } = await ouvrir({ width: 390, height: 844 }, { ancre: "#zone=b-essai01", attendre: ".zone-bateau-v3", panne: true });
  await page.waitForSelector('[data-etat="panne"]', { timeout: 20000 });
  const tx = await texte(page);
  t("SEC-02 (fiche de zone) : prévision en panne → dit, aucune valeur, Réessayer", /Prévision indisponible/.test(tx) && !(await page.$("table")) && await page.isVisible("text=Réessayer"));
  await ctx.close();
}
// 8. Rubrique « Mes bateaux » du Profil (P12-D01, T-BAT-08) : le bateau enregistré, modifier, retirer avec confirmation.
{
  const { ctx, page, erreurs } = await ouvrir({ width: 390, height: 844 }, { ancre: "#profil", attendre: ".mes-bateaux-v3", profil: { categorie: "C", armement: "cotier", port: { lat: 48.38, lon: -4.49 }, vitesseNoeuds: 15, tempsMaxMin: 30 } });
  const r0 = await page.textContent(".mes-bateaux-v3");
  t("P12-D01 : Profil, « Mes bateaux » : le bateau enregistré en mots (catégorie, armement, vitesse, temps de route)", /Mon bateau \(par défaut\) : catégorie C · armement côtier · 15 nœuds · 30 min de route au plus/.test(r0 ?? ""), r0 ?? "");
  await page.click('.mes-bateaux-v3 button:has-text("Modifier")');
  await page.fill('.mes-bateaux-v3 label:has-text("Vitesse") input', "abc");
  t("P12-D01 (revue R2) : saisie illisible (vitesse « abc ») → enregistrement refusé, champ nommé, rien de perdu en silence", await page.isDisabled('.mes-bateaux-v3 button:has-text("Enregistrer")') && /Illisible : vitesse/.test(await page.textContent(".mes-bateaux-v3") ?? ""));
  await page.fill('.mes-bateaux-v3 label:has-text("Vitesse") input', "22");
  await page.click('.mes-bateaux-v3 button:has-text("Enregistrer")');
  const v = await page.evaluate(() => JSON.parse(localStorage.getItem("spumy:v3:bateau:profil") ?? "{}").vitesseNoeuds);
  t("P12-D01 : modifier le bateau → gardé sur l'appareil et affiché", v === 22 && /22 nœuds/.test(await page.textContent(".mes-bateaux-v3") ?? ""));
  await page.click('.mes-bateaux-v3 button:has-text("Retirer")');
  const avant = await page.evaluate(() => localStorage.getItem("spumy:v3:bateau:profil"));
  await page.click('.mes-bateaux-v3 button:has-text("Oui, retirer")');
  t("P12-D01 : retirer demande une confirmation, puis efface le bateau", !!avant && (await page.evaluate(() => localStorage.getItem("spumy:v3:bateau:profil"))) === null && /Aucun bateau enregistré/.test(await page.textContent(".mes-bateaux-v3") ?? ""));
  await page.evaluate(() => { location.hash = "bateau"; }); await page.waitForSelector(".home-bateau-v3");
  t("T-BAT-08 : bateau retiré du Profil → « Sortir aujourd'hui ? » ne propose plus que la saisie", !(await page.$('[role="radio"]:has-text("Mon bateau")')) && erreurs.length === 0, erreurs.join(" | "));
  await ctx.close();
}
// 5. Deux thèmes, téléphone et ordinateur : aucun défilement horizontal ; captures ; axe-core.
{
  const axe = fs.readFileSync(path.join(root, "node_modules/axe-core/axe.min.js"), "utf8");
  for (const scheme of ["light", "dark"]) for (const vue of [{ width: 390, height: 844 }, { width: 1280, height: 800 }]) {
    const nom = `${vue.width === 390 ? "téléphone" : "ordinateur"}, ${scheme === "light" ? "clair" : "foncé"}`;
    const { ctx, page } = await ouvrir(vue, { scheme, csp: false, profil: { categorie: "C", armement: "cotier", port: { lat: 48.38, lon: -4.49 }, vitesseNoeuds: 15, tempsMaxMin: 30 } });
    if (CAP) await page.screenshot({ path: path.join(CAP, `bateau-choix-${vue.width}-${scheme}.png`), fullPage: true });
    const petitsChoix = await page.evaluate(() => [...document.querySelectorAll("button, [role=radio], main a")].filter((e) => /** @type {HTMLElement} */ (e).offsetParent).map((e) => { const r = e.getBoundingClientRect(), a = getComputedStyle(e, "::after"), zone = a.content !== "none" && a.position === "absolute" ? Math.max(0, -parseFloat(a.top) || 0) + Math.max(0, -parseFloat(a.bottom) || 0) : 0; // zone tactile invisible (PF-39)
      return { n: (e.textContent ?? "").trim().slice(0, 30), h: Math.round(r.height + zone) }; }).filter((x) => x.h < 48));
    t(`AC-UX-03, PF-39 BATEAU ${nom} (choix du bateau) : cibles de toucher de 48 px au moins`, petitsChoix.length === 0, JSON.stringify(petitsChoix));
    await page.click('[role="radio"]:has-text("Saisir pour cette sortie")');
    const champs = await page.evaluate(() => [...document.querySelectorAll("main input, main select")].filter((e) => /** @type {HTMLElement} */ (e).offsetParent && /** @type {HTMLInputElement} */ (e).type !== "checkbox").map((e) => Math.round(e.getBoundingClientRect().height)).filter((h) => h < 48));
    const coche = await page.evaluate(() => { const l = document.querySelector('main label:has(input[type="checkbox"])'); return l ? Math.round(l.getBoundingClientRect().height) : 0; });
    t(`AC-UX-03, PF-39 BATEAU ${nom} (saisie) : champs et case « Enregistrer » de 48 px au moins`, champs.length === 0 && coche >= 48, JSON.stringify({ champs, coche }));
    // Écart d'écran n° 5 (P12-X03) : sur ordinateur, le formulaire « Avec quel bateau ? » a la largeur d'un formulaire (560 px au plus), pas celle de l'écran.
    const larg = await page.evaluate(() => Math.max(...[...document.querySelectorAll(".choix-bateau-v3 > *")].map((e) => Math.round(e.getBoundingClientRect().width))));
    t(`P12-X03 BATEAU ${nom} : formulaire « Avec quel bateau ? » large de 560 px au plus`, larg > 0 && larg <= 560, String(larg));
    await page.click('[role="radio"]:has-text("Mon bateau")');
    await voir(page);
    if (CAP) await page.screenshot({ path: path.join(CAP, `bateau-verdict-${vue.width}-${scheme}.png`), fullPage: true });
    t(`BATEAU ${nom} : aucun défilement horizontal`, await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1));
    // P12-B08, T-LEU-02, T-LEU-03, T-LEU-04 : « Leurres conseillés » sous chaque espèce proposée ; la règle sourcée seule (lieu jaune, niveau 2,
    // source écrite), le reste « non documenté » ; aucune boîte demandée, aucune règle du BORD reprise ; lisible dans les deux thèmes.
    const leu = await page.evaluate(() => [...document.querySelectorAll("article[data-zone]")].map((z) => ({ nd: (z.querySelector(".leurres-nd-b6")?.getAttribute("data-especes") ?? "").split(" ").filter(Boolean), ndTexte: z.querySelector(".leurres-nd-b6")?.textContent ?? "",
      especes: [...z.querySelectorAll("[data-espece]")].map((e) => { const x = e.querySelector(".leurres-b6"), r = x?.getBoundingClientRect(); return { id: e.getAttribute("data-espece"), texte: x?.textContent ?? "", visible: !!r && r.width > 0 && r.height > 0 }; }) })));
    const toutes = leu.flatMap((z) => z.especes), lj = toutes.filter((x) => x.id === "lieu-jaune");
    t(`P12-B08, T-LEU-02 BATEAU ${nom} : chaque espèce proposée a son conseil de leurres sourcé sous elle, ou est nommée une seule fois dans « Leurres conseillés non documentés » de sa zone`,
      toutes.length > 0 && leu.every((z) => z.especes.every((e) => (e.texte ? e.visible && /^Leurres conseillés : /.test(e.texte) && !z.nd.includes(e.id) : z.nd.includes(e.id))) && z.nd.length === new Set(z.nd).size && z.nd.every((id) => z.especes.some((e) => e.id === id))), JSON.stringify(leu.slice(0, 2)));
    t(`P12-B08, T-LEU-02, T-LEU-04 BATEAU ${nom} : lieu jaune : leurre souple près du fond, source et niveau 2 écrits, taille, couleur et grammage « non documentés » ; les autres espèces sans conseil`,
      (lj.length > 0 || new Date(MAINTENANT).getUTCMonth() < 4) && lj.every((x) => /leurre souple/.test(x.texte) && /Source : peche\.com/.test(x.texte) && /niveau 2/.test(x.texte) && /Taille, couleur et grammage non documentés : la source ne les donne pas/.test(x.texte) && /Leurre : leurre souple ou lançon ; Couche : au fond/.test(x.texte))
      && toutes.filter((x) => x.id !== "lieu-jaune").every((x) => x.texte === ""), JSON.stringify(toutes.map((x) => [x.id, !!x.texte])));
    // P12-J01 (lot 6) : pastilles des espèces aux paliers de la Favorabilité seulement : un nombre prend la couleur de son palier (§ 6.7.5.1), une
    // fourchette ou une absence reste neutre (jamais colorée comme une valeur connue) ; la Confiance n'a jamais de couleur de palier (non-confusion).
    const disques = await page.evaluate(() => { const sonde = (v) => { const e = document.createElement("span"); e.style.background = v; document.body.append(e); const c = getComputedStyle(e).backgroundColor; e.remove(); return c; };
      const tiers = Object.fromEntries([0, 1, 2, 3, 4, 5].map((k) => [k, sonde(`var(--tier-${k})`)])), neutre = sonde("var(--surface-sunken)");
      return { tiers, neutre, l: [...document.querySelectorAll("article[data-zone] [data-espece]")].map((e) => { const d = e.querySelector(".disc"); return { texte: d?.textContent ?? "", fond: d ? getComputedStyle(d).backgroundColor : "", aria: d?.getAttribute("aria-label") ?? "",
        confiance: [...e.querySelectorAll("*")].filter((x) => !x.closest(".disc") && /Confiance|\/100 —/.test(x.textContent ?? "") && !x.querySelector(".disc")).flatMap((x) => { const c = getComputedStyle(x); return [c.backgroundColor, c.borderTopColor, c.color]; }) }; }) }; }); // revue R6 : fond, bordure et texte
    const attendu = (x) => (/^\d+$/.test(x.texte) ? disques.tiers[PRES.favorabilite({ niveau: "nombre", valeur: Number(x.texte) }).palier.id] : disques.neutre);
    t(`P12-J01, MAP-02, T-ACC-05 BATEAU ${nom} : pastilles des espèces : un nombre à la couleur de son palier, une fourchette neutre ; Favorabilité nommée ; Confiance sans couleur de palier`,
      disques.l.length > 0 && disques.l.every((x) => x.fond === attendu(x) && /^Favorabilité : /.test(x.aria) && x.confiance.length > 0 && x.confiance.every((c) => !Object.values(disques.tiers).includes(c))), JSON.stringify(disques.l.slice(0, 3)));
    t(`T-LEU-03, § 9.1 BATEAU ${nom} : aucun appel à saisir sa boîte, aucun leurre du BORD transposé (poisson nageur, surface, métal, texan, grammes, centimètres)`,
      [...toutes.map((x) => x.texte), ...leu.map((z) => z.ndTexte)].every((x) => !/boîte de leurres à saisir|ajoute tes leurres|poisson nageur|surface|métal|texan|\d+\s*g\b|\d+\s*cm\b/i.test(x.replace(/sans ta boîte de leurres/, ""))), JSON.stringify(toutes.map((x) => x.texte).slice(0, 2)));
    await page.addScriptTag({ content: axe });
    const v = await page.evaluate(async () => (await /** @type {any} */ (window).axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"] })).violations.filter((x) => x.impact === "serious" || x.impact === "critical").map((x) => `${x.id} : ${x.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(", ")}`));
    t(`BATEAU ${nom} : axe-core, aucune violation grave (WCAG 2.2 AA)`, v.length === 0, v.join(" | "));
    await ctx.close();
    const mb = await ouvrir(vue, { scheme, csp: false, ancre: "#bateau-meteo", attendre: ".meteo-bateau-v3" });
    await mb.page.waitForSelector('[data-etat="fraiche"] .pt-mer', { timeout: 20000 });
    await mb.page.waitForTimeout(300);
    if (CAP) await mb.page.screenshot({ path: path.join(CAP, `bateau-meteo-${vue.width}-${scheme}.png`), fullPage: true });
    t(`Météo BATEAU ${nom} : aucun défilement horizontal`, await mb.page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1));
    const petits = await mb.page.evaluate(() => [...document.querySelectorAll(".meteo-bateau-v3 :is(button, [role=radio], summary, a)")].filter((e) => /** @type {HTMLElement} */ (e).offsetParent).map((e) => { const r = e.getBoundingClientRect(), a = getComputedStyle(e, "::after"); const ext = a.content !== "none" ? Math.max(0, -parseFloat(a.top || "0")) + Math.max(0, -parseFloat(a.bottom || "0")) : 0; return { n: (e.textContent ?? e.getAttribute("aria-label") ?? "").trim().slice(0, 24), h: Math.round(r.height + ext) }; }).filter((x) => x.h < 48));
    t(`AC-UX-03, PF-39 Météo BATEAU ${nom} : cibles de toucher de 48 px au moins`, petits.length === 0, JSON.stringify(petits));
    const lisible = await mb.page.evaluate(() => { const b = document.querySelector(".pt-mer b"); if (!b) return null; const c = getComputedStyle(b); return { color: c.color, bg: c.backgroundColor }; });
    t(`Météo BATEAU ${nom} : étiquettes des points sur fond propre au thème`, !!lisible && lisible.color !== lisible.bg, JSON.stringify(lisible));
    { // Écart d'écran n° 7 (P12-X03) : chaque marque sur la Météo BATEAU porte son nom, à toutes les largeurs, et se dessine en losange (pas en case à cocher)
      const mq = await mb.page.evaluate(() => [...document.querySelectorAll(".mer6 .marque-mer")].map((x) => ({ nm: x.querySelector(".nm")?.textContent?.trim() ?? "", vu: !!x.querySelector(".nm")?.getClientRects().length, rot: getComputedStyle(/** @type {Element} */ (x.querySelector(".carre") ?? x)).rotate })));
      // Revue croisée de la session 8 : un nom croisé par une valeur, ou coupé au bord de la carte, n'est pas lisible ; il se pose du côté libre.
      const place = await mb.page.evaluate(() => { const croise = (/** @type {DOMRect} */ a, /** @type {DOMRect} */ b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
        const cadre = /** @type {HTMLElement} */ (document.querySelector(".mer6")).getBoundingClientRect(), tous = [...document.querySelectorAll(".mer6 .pt-mer")], pts = tous.filter((x) => getComputedStyle(x).visibility === "visible").map((x) => x.getBoundingClientRect()), cedes = tous.length - pts.length;
        return [...document.querySelectorAll(".mer6 .marque-mer")].map((m) => { const r = /** @type {Element} */ (m.querySelector(".nm")).getBoundingClientRect();
          return { nm: m.querySelector(".nm")?.textContent, cote: /** @type {HTMLElement} */ (m).dataset.cote, dedans: r.left >= cadre.left && r.right <= cadre.right && r.top >= cadre.top && r.bottom <= cadre.bottom, croise: pts.filter((p) => croise(r, p)).length, cedes }; }); });
      t(`P12-X03 Météo BATEAU ${nom} : nom de chaque marque entier dans la carte, croisé par aucune valeur dessinée ; la grille ne s'éclaircit que sous un nom (une valeur au plus par marque)`, place.length > 0 && place.every((x) => x.dedans && x.croise === 0 && !!x.cote) && (place[0]?.cedes ?? 0) <= place.length, JSON.stringify(place));
      t(`P12-X03 Météo BATEAU ${nom} : chaque marque porte son nom, visible, et se dessine en losange`, mq.length > 0 && mq.every((x) => x.nm.length > 0 && x.vu && x.rot === "45deg"), JSON.stringify(mq.slice(0, 3)));
    }
    await mb.page.addScriptTag({ content: axe });
    const v2 = await mb.page.evaluate(async () => (await /** @type {any} */ (window).axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"] })).violations.filter((x) => x.impact === "serious" || x.impact === "critical").map((x) => `${x.id} : ${x.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(", ")}`));
    t(`Météo BATEAU ${nom} : axe-core, aucune violation grave (WCAG 2.2 AA)`, v2.length === 0, v2.join(" | "));
    await mb.ctx.close();
    for (const [ancre, attendre, nomE] of [["#bateau-carte", ".marque-b6", "Carte BATEAU"], ["#zone=b-essai01", '.zone-bateau-v3[data-etat="recue"] table', "Fiche de zone"]]) {
      const e = await ouvrir(vue, { scheme, csp: false, ancre, attendre });
      if (ancre === "#bateau-carte") await e.page.click('.marque-b6[data-zone="b-essai01"]');
      if (ancre === "#bateau-carte") { const c = await e.page.evaluate(() => { const k = /** @type {HTMLElement} */ (document.querySelector(".carte-bateau-v3 .mk6")).getBoundingClientRect();
          return [...document.querySelectorAll(".marque-b6 .nm")].map((x) => { const r = x.getBoundingClientRect(); return { nm: x.textContent, dedans: r.left >= k.left && r.right <= k.right && r.top >= k.top && r.bottom <= k.bottom }; }); });
        t(`P12-X03 Carte BATEAU ${nom} : nom de chaque marque entier dans la carte`, c.length > 0 && c.every((x) => x.dedans), JSON.stringify(c)); }
      if (ancre === "#bateau-carte") { const r = await e.page.evaluate(() => [...document.querySelectorAll(".marque-b6 .carre")].map((x) => getComputedStyle(x).rotate));
        t(`P12-X03 Carte BATEAU ${nom} : marques en losange (écart n° 7 : un carré droit se lisait comme une case à cocher)`, r.length > 0 && r.every((x) => x === "45deg"), r.join()); }
      await e.page.waitForTimeout(300);
      if (CAP) await e.page.screenshot({ path: path.join(CAP, `bateau-${ancre === "#bateau-carte" ? "carte" : "zone"}-${vue.width}-${scheme}.png`), fullPage: true });
      t(`${nomE} ${nom} : aucun défilement horizontal de la page`, await e.page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1));
      if (ancre === "#zone=b-essai01") { // P12-X03 (revue des captures, session 7) : titre de la page plus grand que ses sections ; retour à gauche, comme « Retour » de la fiche BORD
        const hz = await e.page.evaluate(() => { const h1 = document.querySelector(".zone-bateau-v3 > h1"), r = document.querySelector(".zone-bateau-v3 > a.btn"), px = (x) => parseFloat(getComputedStyle(x).fontSize);
          return { h1: h1 ? px(h1) : 0, h2: [...document.querySelectorAll(".zone-bateau-v3 h2")].map(px), retour: r ? (() => { const g = document.createRange(); g.selectNodeContents(r); return Math.round(g.getBoundingClientRect().left); })() : null, titre: h1 ? Math.round(h1.getBoundingClientRect().left) : null }; });
        // Écart d'écran n° 6 (P12-X03) : le tableau des 7 jours qui dépasse le dit (phrase au-dessus, reliée au tableau) et l'ombre marque le côté caché ;
        // quand il tient en entier (ordinateur), ni phrase ni ombre.
        const dz = await e.page.evaluate(() => { const b = /** @type {HTMLElement} */ (document.querySelector(".tableau-b6")), i = document.querySelector(".indice-b6");
          return { deborde: b.scrollWidth > b.clientWidth + 1, classe: b.classList.contains("defile"), indice: i?.textContent ?? null, vu: !!i?.getClientRects().length, lie: b.getAttribute("aria-describedby") === i?.id && !!i?.id, fond: getComputedStyle(b).backgroundImage, avant: i ? i.getBoundingClientRect().bottom <= b.getBoundingClientRect().top + 1 : null }; });
        t(`P12-X03 Fiche de zone ${nom} : tableau des 7 jours qui défile de côté annoncé en mots et par une ombre ; rien quand il tient`, dz.deborde
          ? dz.classe && dz.vu && dz.lie && dz.avant && /défile de côté/.test(dz.indice ?? "") && /gradient/.test(dz.fond)
          : !dz.classe && dz.indice === null && !/gradient/.test(dz.fond), JSON.stringify(dz));
        if (vue.width < 600) t(`P12-X03 Fiche de zone ${nom} : au téléphone, le tableau des 7 jours dépasse et l'indice est là`, dz.deborde && dz.vu, JSON.stringify(dz));
        t(`P12-X03 Fiche de zone ${nom} : titre de la page plus grand que chaque titre de section ; « ← Tes marques » à gauche, aligné sur le titre`, hz.h1 > 0 && hz.h2.length > 0 && hz.h2.every((x) => x < hz.h1) && hz.retour != null && hz.titre != null && Math.abs(hz.retour - hz.titre) <= 16, JSON.stringify(hz));
      }
      const pt = await e.page.evaluate(() => [...document.querySelectorAll("main :is(button, a, summary)")].filter((x) => /** @type {HTMLElement} */ (x).offsetParent).map((x) => { const a = getComputedStyle(x, "::after"), zone = a.content !== "none" && a.position === "absolute" ? Math.max(0, -parseFloat(a.top) || 0) + Math.max(0, -parseFloat(a.bottom) || 0) : 0; // zone tactile invisible (PF-39, D-11), comme les puces du BORD
        return { n: (x.textContent ?? x.getAttribute("aria-label") ?? "").trim().slice(0, 24), h: Math.round(x.getBoundingClientRect().height + zone) }; }).filter((x) => x.h < 48 && !/^(Zoomer|Dézoomer|Vue)/.test(x.n)));
      t(`AC-UX-03, PF-39 ${nomE} ${nom} : cibles de toucher de 48 px au moins`, pt.length === 0, JSON.stringify(pt));
      await e.page.addScriptTag({ content: axe });
      const v3 = await e.page.evaluate(async () => (await /** @type {any} */ (window).axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"] })).violations.filter((x) => x.impact === "serious" || x.impact === "critical").map((x) => `${x.id} : ${x.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(", ")}`));
      t(`${nomE} ${nom} : axe-core, aucune violation grave (WCAG 2.2 AA)`, v3.length === 0, v3.join(" | "));
      await e.ctx.close();
    }
  }
}

/** Onglets du BATEAU dans l'ordre par défaut (écart d'écran n° 4 ; prototype validé : Home, Carte, Météo, Profil ; Journal et Grammage du BORD absents). */
const BARRE_BATEAU = ["#bateau", "#bateau-carte", "#bateau-meteo", "#profil"];
// 9. Premier affichage des écrans BATEAU (P12-B15, T-PERF-01, T-PERF-05) : avant l'application, la coquille est celle du mode BATEAU (Offshore
// marqué, aucune barre d'onglets du BORD) et la photo de Home du BORD n'est ni préchargée ni demandée ; l'adresse « #bateau-meteo » était lue « bateau »,
// inconnu, donc Home. Application retenue 4 s pour voir la coquille. Deux thèmes, téléphone et ordinateur.
for (const [vue, scheme] of /** @type {const} */ ([[{ width: 390, height: 844 }, "light"], [{ width: 390, height: 844 }, "dark"], [{ width: 1280, height: 800 }, "light"], [{ width: 1280, height: 800 }, "dark"]])) {
  const ko = [];
  for (const ancre of ["#bateau", "#bateau-meteo", "#bateau-carte", "#zone=b-essai01"]) {
    const ctx = await browser.newContext({ serviceWorkers: "block", viewport: vue, colorScheme: scheme }), avif = [];
    await ctx.route("**/*", async (route) => { const u = route.request().url(); if (/\.avif/.test(u)) avif.push(u.split("/").pop());
      if (!u.startsWith(origine)) return route.abort(); if (u === `${origine}/bord-v3/app.js`) await new Promise((f) => setTimeout(f, 4000)); return route.continue(); });
    await ctx.addInitScript(() => { /** @type {any} */ (window).__NO_LAUNCH__ = true; }); await figer(ctx); // heure du passage fixée (CT-96)
    const page = await ctx.newPage(); await page.goto(`${BASE}${ancre}`, { waitUntil: "commit" }); await page.waitForSelector("#app .hdr6", { timeout: 3500 }).catch(() => null);
    const c = await page.evaluate(() => ({ ecran: document.documentElement.dataset.ecran, pret: !!document.querySelector("#app [data-pret]"), offshore: document.querySelector('#app :is(.mode6-l[aria-current="page"], .modecard6[aria-current="page"] b)')?.textContent ?? null, haut: !!document.querySelector("#app .htop6.bateau6 .modecard6 img[src$='offshore-256.webp']"),
      barre: [...document.querySelectorAll("#app nav.nav a")].map((a) => `${a.getAttribute("href")}${a.getAttribute("aria-current") ? "*" : ""}`).join(" "), prechargee: [...document.querySelectorAll('link[rel="preload"][as="image"]')].length }));
    // Barre du BATEAU (écart d'écran n° 4) : ses quatre onglets, celui de l'écran marqué ; jamais celle du BORD ; la fiche de zone, sans barre.
    const barre = ancre.startsWith("#zone") ? "" : BARRE_BATEAU.map((h) => (h === (ancre === "#bateau" ? "#bateau" : ancre) ? `${h}*` : h)).join(" ");
    if (c.pret || c.offshore !== "Offshore" || c.haut !== (ancre === "#bateau") || c.barre !== barre || c.prechargee || avif.length || c.ecran !== ancre.slice(1).split("=")[0]) ko.push(`${ancre} : ${JSON.stringify({ ...c, avif })}`);
    await ctx.close();
  }
  // P12-N01, P12-L01 : ouverture sans adresse, dernier mode BATEAU : coquille du haut de Home en mode Offshore, sans la photo de Home.
  {
    const ctx = await browser.newContext({ serviceWorkers: "block", viewport: vue, colorScheme: scheme }), avif = [];
    await ctx.route("**/*", async (route) => { const u = route.request().url(); if (/\.avif/.test(u)) avif.push(u.split("/").pop()); if (!u.startsWith(origine)) return route.abort(); if (u === `${origine}/bord-v3/app.js`) await new Promise((f) => setTimeout(f, 4000)); return route.continue(); });
    await ctx.addInitScript(() => { /** @type {any} */ (window).__NO_LAUNCH__ = true; localStorage.setItem("spumy:v3:mode-app", "bateau"); }); await figer(ctx);
    const page = await ctx.newPage(); await page.goto(BASE, { waitUntil: "commit" }); await page.waitForSelector("#app .htop6", { timeout: 3500 }).catch(() => null);
    const c = await page.evaluate(() => ({ ecran: document.documentElement.dataset.ecran, pret: !!document.querySelector("#app [data-pret]"), offshore: !!document.querySelector("#app .htop6.bateau6 .modecard6[aria-current='page'] img[src$='offshore-256.webp']"), prechargee: [...document.querySelectorAll('link[rel="preload"][as="image"]')].length }));
    if (c.ecran !== "bateau" || c.pret || !c.offshore || c.prechargee || avif.length) ko.push(`sans adresse, mode BATEAU gardé : ${JSON.stringify({ ...c, avif })}`);
    await ctx.close();
  }
  t(`P12-B15 ${vue.width} px, thème ${scheme === "dark" ? "foncé" : "clair"} : avant l'application, les quatre écrans BATEAU montrent leur coquille (Offshore, barre du BATEAU, jamais celle du BORD) ; photo de Home ni préchargée ni demandée`, ko.length === 0, ko.join(" ; "));
}

// 10. Revue R1 : la pointe de la bulle d'une marque est au-dessus de la bulle, sous la marque touchée, jamais sur le titre. Deux thèmes, téléphone et ordinateur.
for (const [vue, scheme] of /** @type {const} */ ([[{ width: 390, height: 844 }, "light"], [{ width: 390, height: 844 }, "dark"], [{ width: 1280, height: 800 }, "light"], [{ width: 1280, height: 800 }, "dark"]])) {
  const { ctx, page } = await ouvrir(vue, { scheme, ancre: "#bateau-carte", attendre: ".marque-b6" });
  await page.click('.marque-b6[data-zone="b-essai01"]'); await page.waitForSelector(".bulle-b6");
  const r = await page.evaluate(() => { const b = document.querySelector(".bulle-b6"), m = document.querySelector('.marque-b6[data-zone="b-essai01"]'), t = b.querySelector(".pop6-t"), c = getComputedStyle(b, "::before"), bb = b.getBoundingClientRect(), mb = m.getBoundingClientRect();
    const x = bb.left + parseFloat(c.left) + 6, y = bb.top + parseFloat(c.top) + 6; const o = /** @type {HTMLElement} */ (m).offsetParent?.getBoundingClientRect() ?? { left: 0 }; return { x: Math.round(x), marque: Math.round(o.left + parseFloat(/** @type {HTMLElement} */ (m).style.left)), bouton: Math.round(mb.left), // point de la marque (style.left), pas le centre du bouton, qui porte aussi le nom
      y: Math.round(y), haut: Math.round(bb.top), titre: Math.round(t.getBoundingClientRect().top) }; });
  t(`Revue R1 ${vue.width} px, thème ${scheme === "dark" ? "foncé" : "clair"} : pointe de la bulle d'une marque sous la marque (à 10 px près), au-dessus de la bulle, hors du titre`, Math.abs(r.x - r.marque) <= 10 && r.y <= r.haut + 1 && r.y < r.titre, JSON.stringify(r));
  await ctx.close();
}

// 11. Barre d'onglets du BATEAU (écart d'écran n° 4 ; prototype validé src/prototype-v3/app.jsx `Nav` : la même barre dans les deux modes ;
// P12-N01, BAT-08). Home, Carte et Météo mènent aux écrans BATEAU, l'onglet de l'écran est marqué ; la fiche de zone est sans barre, comme la
// fiche BORD ; Profil, commun, garde le mode BATEAU (en-tête Offshore, barre du BATEAU) ; Journal et Grammage du BORD n'y sont jamais ;
// « Shore » ramène la barre du BORD, et Profil suit. Deux thèmes, téléphone et ordinateur ; cibles de 48 px.
for (const [vue, scheme] of /** @type {const} */ ([[{ width: 390, height: 844 }, "light"], [{ width: 390, height: 844 }, "dark"], [{ width: 1280, height: 800 }, "light"], [{ width: 1280, height: 800 }, "dark"]])) {
  const { ctx, page, erreurs } = await ouvrir(vue, { scheme }), ko = [];
  const lire = () => page.evaluate(() => ({ barre: [...document.querySelectorAll("#app nav.nav a")].map((a) => `${a.getAttribute("href")}${a.getAttribute("aria-current") ? "*" : ""}`).join(" "),
    mode: document.querySelector('#app :is(.mode6-l[aria-current="page"], .modecard6[aria-current="page"] b)')?.textContent ?? null,
    petites: [...document.querySelectorAll("#app nav.nav a")].filter((a) => { const r = a.getBoundingClientRect(); return r.height < 48 || r.width < 48; }).length }));
  const attendu = (/** @type {string} */ h) => BARRE_BATEAU.map((x) => (x === h ? `${x}*` : x)).join(" ");
  const verifier = async (/** @type {string} */ etape, /** @type {string} */ barre, /** @type {string} */ mode) => { const r = await lire(); if (r.barre !== barre || r.mode !== mode || r.petites) ko.push(`${etape} : ${JSON.stringify(r)}`); };
  await verifier("Home Offshore", attendu("#bateau"), "Offshore");
  await page.click('#app nav.nav a[href="#bateau-carte"]'); await page.waitForSelector(".marque-b6", { timeout: 20000 }); await verifier("Carte BATEAU", attendu("#bateau-carte"), "Offshore");
  await page.click('.marque-b6[data-zone="b-essai01"]'); await page.click('.bulle-b6 a[href^="#zone="]'); await page.waitForSelector(".zone-bateau-v3", { timeout: 20000 }); await verifier("fiche de zone", "", "Offshore");
  await page.goBack(); await page.waitForSelector(".marque-b6", { timeout: 20000 });
  await page.click('#app nav.nav a[href="#bateau-meteo"]'); await page.waitForFunction(() => location.hash === "#bateau-meteo" && !!document.querySelector(".page-mer main .screen, .page-mer main section"), null, { timeout: 20000 }); await verifier("Météo BATEAU", attendu("#bateau-meteo"), "Offshore");
  await page.click('#app nav.nav a[href="#profil"]'); await page.waitForFunction(() => location.hash === "#profil" && document.querySelector("main h1")?.textContent === "Profil", null, { timeout: 20000 }); await verifier("Profil depuis le BATEAU", attendu("#profil"), "Offshore");
  // Revue croisée de la session 9 : Profil en mode BATEAU sans rien du bord (sorties, spots, données ; BAT-08), dit en mots ; capture.
  const duBord = await page.evaluate(() => ({ bord: ["#stt", "#msp", "#don", "#ajn", 'main a.card[href="#journal"]'].filter((q) => document.querySelector(q)), dit: !!document.querySelector(".profil-bateau-v3") }));
  if (duBord.bord.length || !duBord.dit) ko.push(`Profil en BATEAU : ${JSON.stringify(duBord)}`);
  if (CAP) await page.screenshot({ path: path.join(CAP, `bateau-profil-${vue.width}-${scheme}.png`), fullPage: true });
  await page.reload(); await page.waitForFunction(() => document.querySelector("#app [data-pret] main h1")?.textContent === "Profil", null, { timeout: 20000 }); await verifier("Profil rouvert en BATEAU", attendu("#profil"), "Offshore");
  await page.click('#app .mode6-l[href="#home"]'); await page.waitForFunction(() => location.hash === "#home", null, { timeout: 20000 });
  await page.click('#app nav.nav a[href="#profil"]'); await page.waitForFunction(() => location.hash === "#profil" && document.querySelector("main h1")?.textContent === "Profil", null, { timeout: 20000 });
  const bord = await lire(); if (bord.mode !== "Shore" || !bord.barre.includes("#journal") || bord.barre.includes("#bateau")) ko.push(`Profil après Shore : ${JSON.stringify(bord)}`);
  if (await page.$(".profil-bateau-v3") || !(await page.$('main a.card[href="#journal"]'))) ko.push("Profil après Shore : blocs du bord absents");
  t(`Écart d'écran n° 4 ${vue.width} px, thème ${scheme === "dark" ? "foncé" : "clair"} : barre d'onglets du BATEAU (Home, Carte, Météo, Profil ; onglet de l'écran marqué ; fiche de zone sans barre ; Profil garde le mode ; ni Journal ni Grammage du BORD), Shore ramène la barre du BORD`, ko.length === 0 && erreurs.length === 0, [...ko, ...erreurs].join(" ; "));
  await ctx.close();
}

// 12. Lieu et jour sur Home Offshore (écart d'écran n° 3 ; prototype validé HomeTop repris par HomeBateau). Lieu : le départ de la sortie,
// port du bateau choisi, jamais la position du BORD (BAT-08) ; sans bateau, dit à choisir ci-dessous ; un toucher ramène au choix du bateau.
// Jour : Aujourd'hui, Demain (titre « Demain · … », Confiance jamais plus haute qu'aujourd'hui : échéance d'un jour), 7 jours (un verdict par
// jour). Sécurité jamais compensée : force 7 sur toute la prévision → « non recommandée » les 7 jours, aucune zone nommée. Deux thèmes, deux largeurs.
const BATEAU_PROFIL = { categorie: "C", armement: "cotier", port: { lat: 48.38, lon: -4.49 }, vitesseNoeuds: 15, tempsMaxMin: 30 };
for (const [vue, scheme] of /** @type {const} */ ([[{ width: 390, height: 844 }, "light"], [{ width: 390, height: 844 }, "dark"], [{ width: 1280, height: 800 }, "light"], [{ width: 1280, height: 800 }, "dark"]])) {
  const ko = [];
  {
    const { ctx, page, erreurs } = await ouvrir(vue, { scheme, profil: BATEAU_PROFIL });
    const haut = () => page.evaluate(() => ({ lieu: document.querySelector("main .htop6.bateau6 .depart-b6")?.textContent ?? null, bouton: !!document.querySelector("main .htop6.bateau6 .depart-b6 button"),
      jours: [...document.querySelectorAll('main .htop6.bateau6 .days6 button')].map((b) => `${b.textContent}${b.getAttribute("aria-pressed") === "true" ? "*" : ""}`).join(" "),
      petites: [...document.querySelectorAll("main .htop6.bateau6 :is(.days6 button, .depart-b6 button)")].filter((b) => { const a = getComputedStyle(b, "::after"), zone = a.content !== "none" && a.position === "absolute" ? Math.max(0, -parseFloat(a.top) || 0) + Math.max(0, -parseFloat(a.bottom) || 0) : 0; return b.getBoundingClientRect().height + zone < 48; }).length })); // zone tactile invisible comprise (PF-39)
    const h0 = await haut();
    if (h0.lieu !== "Départ : port du bateau choisi ci-dessous" || h0.bouton || h0.jours !== "Aujourd'hui* Demain 7 jours" || h0.petites) ko.push(`sans bateau : ${JSON.stringify(h0)}`);
    await voir(page);
    const h1 = await haut();
    if (h1.lieu !== "Départ : 48,38° N, 4,49° O" || !h1.bouton || h1.petites) ko.push(`bateau de Profil : ${JSON.stringify(h1)}`);
    // Confiance par zone et par espèce (revue croisée de la session 9 : jamais par rang, qui peut changer d'un jour à l'autre).
    const conf = () => page.evaluate(() => Object.fromEntries([...document.querySelectorAll("article[data-zone] .sp-v3[data-confiance]")].map((e) => [`${e.closest("article")?.getAttribute("data-zone")}:${e.getAttribute("data-espece")}`, Number(e.getAttribute("data-confiance") || NaN)]).filter(([, x]) => Number.isFinite(x))));
    const c0 = await conf(), t0 = await page.textContent("#t-verdict");
    await page.click('main .htop6.bateau6 .days6 button:has-text("Demain")'); await page.waitForSelector('[data-jour="demain"]');
    const c1 = await conf(), t1 = await page.textContent("#t-verdict");
    const communs = Object.keys(c0).filter((k) => k in c1);
    if (!t1?.startsWith("Demain · ") || t0?.startsWith("Demain") || !communs.length || communs.some((k) => c1[k] > c0[k])) ko.push(`Demain : ${JSON.stringify({ t0, t1, c0, c1 })}`);
    if (CAP) await page.screenshot({ path: path.join(CAP, `bateau-demain-${vue.width}-${scheme}.png`), fullPage: true });
    await page.click('main .htop6.bateau6 .days6 button:has-text("7 jours")'); await page.waitForSelector('[data-jour="semaine"]');
    const sem = await page.evaluate(() => [...document.querySelectorAll(".semaine-b6 li[data-jour-b]")].map((l) => [l.getAttribute("data-jour-b"), l.getAttribute("data-verdict")]));
    if (sem.length !== 7 || sem.some(([, v]) => !v) || new Set(sem.map(([d]) => d)).size !== 7) ko.push(`7 jours : ${JSON.stringify(sem)}`);
    // PF-02 : sources et heure de réception en tête de la vue ; chaque Favorabilité de jour suivie de sa Confiance.
    const sp = await page.evaluate(() => ({ src: document.querySelector(".semaine-b6 .meta")?.textContent ?? "", notes: [...document.querySelectorAll(".semaine-b6 li")].map((l) => /** @type {HTMLElement} */ (l).innerText).filter((x) => /Favorabilité/.test(x)) }));
    if (!/Open-Meteo.*reçues à \d\d:\d\d/.test(sp.src) || !sp.notes.length || sp.notes.some((x) => !/Favorabilité [^,]+, Confiance /.test(x))) ko.push(`7 jours, sources et Confiance : ${JSON.stringify(sp)}`);
    if (CAP) await page.screenshot({ path: path.join(CAP, `bateau-semaine-${vue.width}-${scheme}.png`), fullPage: true });
    await page.click("main .htop6.bateau6 .depart-b6 button"); await page.waitForSelector(".choix-bateau-v3");
    if (erreurs.length) ko.push(erreurs.join(" | "));
    await ctx.close();
  }
  {
    const { ctx, page } = await ouvrir(vue, { scheme, rafales: 16, profil: BATEAU_PROFIL });
    await voir(page); await page.click('main .htop6.bateau6 .days6 button:has-text("7 jours")'); await page.waitForSelector('[data-jour="semaine"]');
    const sem = await page.evaluate(() => [...document.querySelectorAll(".semaine-b6 li[data-jour-b]")].map((l) => [l.getAttribute("data-verdict"), /** @type {HTMLElement} */ (l).innerText]));
    if (sem.length !== 7 || sem.some(([v, tx]) => v !== "non-recommandee" || /Marque d'essai|Favorabilité/.test(tx))) ko.push(`force 7, 7 jours : ${JSON.stringify(sem)}`);
    await ctx.close();
  }
  t(`Écart d'écran n° 3 ${vue.width} px, thème ${scheme === "dark" ? "foncé" : "clair"} : lieu (départ, port du bateau) et jour (Aujourd'hui, Demain, 7 jours) sur Home Offshore ; Demain sans Confiance plus haute ; 7 verdicts ; force 7 : non recommandée chaque jour, aucune zone ni note`, ko.length === 0, ko.join(" ; "));
}

// 13. Ordre des blocs de Profil (écart d'écran n° 10 ; prototype validé src/prototype-v3/misc.jsx `Profil` : Journal, statistiques, spots,
// bateaux, Affichage, puis les données). « Pêcheur », ajout de la V3, vient après Affichage ; le titre « Affichage » est au premier écran
// au téléphone comme sur ordinateur (le prototype l'y montre). Deux thèmes, deux largeurs.
for (const [vue, scheme] of /** @type {const} */ ([[{ width: 390, height: 844 }, "light"], [{ width: 390, height: 844 }, "dark"], [{ width: 1280, height: 800 }, "light"], [{ width: 1280, height: 800 }, "dark"]])) {
  const { ctx, page } = await ouvrir(vue, { scheme, ancre: "#profil", attendre: "#aff", profil: BATEAU_PROFIL });
  await page.waitForSelector("#stt, #msp", { timeout: 20000 }).catch(() => null);
  const r = await page.evaluate(() => {
    const blocs = [["Journal", 'main a.card[href="#journal"]'], ["statistiques", "#stt"], ["spots", "#msp"], ["bateaux", "#h-bateaux"], ["Affichage", "#aff"], ["Pêcheur", "#pch"], ["données", "#don"]];
    const y = blocs.map(([n, q]) => [n, document.querySelector(q)?.getBoundingClientRect().top ?? null]);
    const aff = document.querySelector("#aff")?.getBoundingClientRect(), barre = document.querySelector("#app .navwrap")?.getBoundingClientRect();
    return { y, ordre: y.every(([, v], i) => v != null && (i === 0 || v > /** @type {number} */ (y[i - 1][1]))), premier: !!aff && aff.bottom <= Math.min(innerHeight, barre && barre.top > innerHeight / 2 ? barre.top : innerHeight) };
  });
  t(`Écart d'écran n° 10 ${vue.width} px, thème ${scheme === "dark" ? "foncé" : "clair"} : Profil dans l'ordre du prototype (Journal, statistiques, spots, bateaux, Affichage, Pêcheur, données) ; « Affichage » au premier écran`, r.ordre && r.premier, JSON.stringify(r));
  await ctx.close();
}

// Zones de raz (Félix, 2 janv. 2027, 10 h 50, P12-Q5 n° 23) : marquée « raz » dans sa fiche, la marque est jugée par SEC_RAZ dans « Sortir
// aujourd'hui ? » (courant et renverse inconnus → « à vérifier, passer à l'étale », jamais parmi les zones sûres) ; démarquée, plus de raz.
// Marquage gardé à part : fiches V2 inchangées. Téléphone et ordinateur, clair et foncé.
for (const [vue, scheme] of /** @type {const} */ ([[{ width: 390, height: 844 }, "light"], [{ width: 390, height: 844 }, "dark"], [{ width: 1280, height: 800 }, "light"], [{ width: 1280, height: 800 }, "dark"]])) {
  const nom = `${vue.width} px, thème ${scheme === "dark" ? "foncé" : "clair"}`, ko = [];
  const { ctx, page, erreurs } = await ouvrir(vue, { scheme, profil: BATEAU_PROFIL, ancre: "#zone=b-essai01", attendre: ".zone-bateau-v3" });
  const v2avant = await page.evaluate(() => [localStorage.getItem("bar:offshore:spots"), localStorage.getItem("bar:offshore:trips")].join("|"));
  const zoneRaz = async () => page.evaluate(() => { const e = document.querySelector('[data-zone="b-essai01"]'); return { txt: e?.textContent ?? "", sure: !!document.querySelector('.cards2 article[data-zone="b-essai01"] .rank') }; });
  const b0 = await page.getAttribute(".raz-b6 button", "aria-pressed").catch(() => null);
  if (b0 !== "false") ko.push(`bouton du raz absent ou déjà pressé (${b0})`);
  await voir(await (async () => { await page.goto(`${BASE}#bateau`); await page.waitForSelector(".home-bateau-v3"); return page; })());
  const sans = await zoneRaz(); if (/raz/.test(sans.txt)) ko.push(`sans marquage, raz écrit : ${sans.txt.slice(0, 120)}`);
  await page.goto(`${BASE}#zone=b-essai01`); await page.waitForSelector(".raz-b6 button");
  await page.click(".raz-b6 button"); await page.waitForSelector('.raz-b6 button[aria-pressed="true"]');
  if (CAP) await page.screenshot({ path: path.join(CAP, `bateau-zone-raz-${vue.width}-${scheme}.png`), fullPage: true });
  const garde = await page.evaluate(() => localStorage.getItem("spumy:v3:bateau:raz"));
  if (garde !== '["b-essai01"]') ko.push(`marquage gardé : ${garde}`);
  await page.goto(`${BASE}#bateau`); await page.waitForSelector(".home-bateau-v3"); await voir(page);
  const avec = await zoneRaz();
  if (!/raz : courant ou heures de renverse inconnus ; passer à l'étale/.test(avec.txt) || avec.sure) ko.push(`marquée : ${JSON.stringify({ ...avec, txt: avec.txt.slice(0, 160) })}`);
  if (CAP) await page.screenshot({ path: path.join(CAP, `bateau-verdict-raz-${vue.width}-${scheme}.png`), fullPage: true });
  await page.goto(`${BASE}#zone=b-essai01`); await page.waitForSelector('.raz-b6 button[aria-pressed="true"]'); await page.click(".raz-b6 button"); await page.waitForSelector('.raz-b6 button[aria-pressed="false"]');
  await page.goto(`${BASE}#bateau`); await page.waitForSelector(".home-bateau-v3"); await voir(page);
  const apres = await zoneRaz(); if (/raz/.test(apres.txt)) ko.push(`démarquée, raz encore écrit`);
  if (v2avant !== await page.evaluate(() => [localStorage.getItem("bar:offshore:spots"), localStorage.getItem("bar:offshore:trips")].join("|"))) ko.push("fiches V2 modifiées");
  t(`Raz ${nom} : marque marquée « raz » dans sa fiche → « à vérifier, passer à l'étale » dans « Sortir aujourd'hui ? », jamais parmi les zones sûres ; démarquée, plus de raz ; fiches V2 inchangées`, ko.length === 0 && erreurs.length === 0, [...ko, ...erreurs].join(" ; "));
  await ctx.close();
}

// Ajouter une marque (B4) et noter une sortie (B5) dans la V3 (Félix, 2 janv. 2027, 11 h 00, P12-Q8) : fiches au format V2 sous les clés du
// mode Offshore actuel, anciennes fiches inchangées ; la marque apparaît sur la carte et dans la liste, la sortie dans « D'après tes sorties » ;
// saisie invalide refusée avec sa raison, rien d'écrit. Téléphone et ordinateur, clair et foncé.
for (const [vue, scheme] of /** @type {const} */ ([[{ width: 390, height: 844 }, "light"], [{ width: 390, height: 844 }, "dark"], [{ width: 1280, height: 800 }, "light"], [{ width: 1280, height: 800 }, "dark"]])) {
  const nom = `${vue.width} px, thème ${scheme === "dark" ? "foncé" : "clair"}`, ko = [];
  const { ctx, page, erreurs } = await ouvrir(vue, { scheme, ancre: "#bateau-carte", attendre: ".marque-b6" });
  const lireV2 = () => page.evaluate(() => ({ spots: JSON.parse(localStorage.getItem("bar:offshore:spots") ?? "[]"), trips: JSON.parse(localStorage.getItem("bar:offshore:trips") ?? "[]") }));
  const avant = await lireV2();
  await page.click(".ajout-b6 summary");
  await page.click('.ajout-marque-v3 button[type="submit"]');
  const refus = await page.textContent('.ajout-marque-v3 [role="alert"]').catch(() => null);
  if (!/nom/.test(refus ?? "") || (await lireV2()).spots.length !== avant.spots.length) ko.push(`saisie vide : ${refus}`);
  await page.fill('.ajout-marque-v3 label:has-text("Nom") input', "Marque d'essai ajoutée");
  await page.fill('.ajout-marque-v3 label:has-text("Position") input', "48,36 ; -4,60");
  await page.selectOption('.ajout-marque-v3 select', "epave"); await page.fill('.ajout-marque-v3 label:has-text("Profondeur") input', "25");
  if (CAP) await page.screenshot({ path: path.join(CAP, `bateau-ajout-marque-${vue.width}-${scheme}.png`), fullPage: true });
  await page.click('.ajout-marque-v3 button[type="submit"]');
  await page.waitForFunction(() => document.querySelectorAll(".marque-b6").length === 3, null, { timeout: 5000 }).catch(() => null);
  const apres = await lireV2(), neuve = apres.spots.find((x) => x.name === "Marque d'essai ajoutée");
  if (!neuve || neuve.lat !== 48.36 || neuve.lon !== -4.6 || neuve.type !== "epave" || neuve.depth !== 25 || !/^b-[a-z0-9]{4,24}$/.test(neuve.id)) ko.push(`fiche V2 : ${JSON.stringify(neuve)}`);
  if (JSON.stringify(apres.spots.slice(0, avant.spots.length)) !== JSON.stringify(avant.spots)) ko.push("anciennes marques modifiées");
  if (!/Recharge-le avant d'y changer quoi que ce soit/.test(await page.textContent(".ajout-marque-v3") ?? "")) ko.push("avertissement de l'onglet du mode actuel absent");
  if ((await page.$$(".marque-b6")).length !== 3 || !/Marque d'essai ajoutée/.test(await page.textContent(".liste-b6") ?? "")) ko.push("marque absente de la carte ou de la liste");
  if (neuve) {
    await page.goto(`${BASE}#zone=${neuve.id}`); await page.waitForSelector(".zone-bateau-v3 .ajout-b6 summary");
    await page.click(".zone-bateau-v3 .ajout-b6 summary");
    await page.fill('.saisie-sortie-v3 label:has-text("Début") input', "07:00"); await page.fill('.saisie-sortie-v3 label:has-text("Fin") input', "07:00");
    await page.click('.saisie-sortie-v3 button[type="submit"]');
    if (!/même heure/.test(await page.textContent('.saisie-sortie-v3 [role="alert"]').catch(() => "") ?? "") || (await lireV2()).trips.length !== avant.trips.length) ko.push("heures égales acceptées");
    await page.fill('.saisie-sortie-v3 label:has-text("Fin") input', "10:30");
    await page.click('.saisie-sortie-v3 button:has-text("Ajouter une prise")'); await page.selectOption(".saisie-sortie-v3 .prise-v3 select", "bar"); await page.fill('.saisie-sortie-v3 .prise-v3 label:has-text("Nombre") input', "2");
    await page.click('.saisie-sortie-v3 button[type="submit"]');
    await page.waitForFunction(() => /Sorties\s*1/.test(document.querySelector(".zone-bateau-v3")?.textContent ?? ""), null, { timeout: 5000 }).catch(() => null);
    const tx = await page.textContent(".zone-bateau-v3"), tr = (await lireV2()).trips.find((x) => x.spotId === neuve.id);
    if (!/Sorties\s*1/.test(tx ?? "") || !/bar 2/.test(tx ?? "") || !/relevées à la prochaine ouverture du mode Offshore/.test(tx ?? "")) ko.push(`bilan : ${(tx ?? "").slice(0, 200)}`);
    if (!tr || tr.start !== "07:00" || tr.end !== "10:30" || tr.catches?.[0]?.sp !== "bar" || tr.catches?.[0]?.n !== 2 || tr.cond !== null) ko.push(`sortie V2 : ${JSON.stringify(tr)}`);
    if (JSON.stringify((await lireV2()).trips.slice(0, avant.trips.length)) !== JSON.stringify(avant.trips)) ko.push("anciennes sorties modifiées");
    if (CAP) await page.screenshot({ path: path.join(CAP, `bateau-sortie-notee-${vue.width}-${scheme}.png`), fullPage: true });
  }
  t(`B4, B5 ${nom} : marque ajoutée et sortie notée dans la V3, au format V2 (anciennes fiches inchangées), montrées sur la carte, la liste et la fiche ; saisie invalide refusée, rien d'écrit`, ko.length === 0 && erreurs.length === 0, [...ko, ...erreurs].join(" ; "));
  await ctx.close();
}

// Lieu noir proposé seulement si déjà pris ou ajouté (Félix, 2 janv. 2027, 11 h 01, P12-Q4 n° 20) : non proposé sans prise (raison écrite),
// « Ajouter le lieu noir » le propose, choix gardé après un rechargement ; jamais de bouton d'ajout pour une espèce fermée par la réglementation.
for (const [vue, scheme] of /** @type {const} */ ([[{ width: 390, height: 844 }, "light"], [{ width: 390, height: 844 }, "dark"], [{ width: 1280, height: 800 }, "light"], [{ width: 1280, height: 800 }, "dark"]])) {
  const nom = `${vue.width} px, thème ${scheme === "dark" ? "foncé" : "clair"}`, ko = [];
  const { ctx, page, erreurs } = await ouvrir(vue, { scheme, profil: BATEAU_PROFIL });
  await voir(page);
  const etat = () => page.evaluate(() => { const a = document.querySelector('article[data-zone="b-essai01"]'); return { propose: !!a?.querySelector('[data-espece="lieu-noir"].sp-v3, .sp-v3[data-espece="lieu-noir"]'), bouton: document.querySelectorAll('.ajout-espece-v3[data-ajout="lieu-noir"]').length === 1, retrait: !!document.querySelector('.retrait-espece-v3[data-retrait="lieu-noir"]'), txt: a?.textContent ?? "", autres: [...document.querySelectorAll(".ajout-espece-v3")].map((b) => b.getAttribute("data-ajout")) }; });
  const e0 = await etat();
  if (e0.propose || !e0.bouton || !/lieu noir \(proposé seulement si tes sorties en ont pris, ou si tu l'ajoutes\)/.test(e0.txt) || e0.autres.some((x) => x !== "lieu-noir")) ko.push(`sans prise : ${JSON.stringify({ ...e0, txt: e0.txt.slice(0, 80) })}`);
  await page.click('.ajout-espece-v3[data-ajout="lieu-noir"]');
  await page.waitForFunction(() => !document.querySelector('.ajout-espece-v3[data-ajout="lieu-noir"]'), null, { timeout: 5000 }).catch(() => null);
  const e1 = await etat(); if (!e1.propose || e1.bouton || !e1.retrait) ko.push(`ajouté : ${JSON.stringify({ propose: e1.propose, bouton: e1.bouton })}`);
  if (CAP) await page.screenshot({ path: path.join(CAP, `bateau-lieu-noir-${vue.width}-${scheme}.png`), fullPage: true });
  await page.reload(); await page.waitForSelector(".home-bateau-v3"); await voir(page);
  const e2 = await etat(); if (!e2.propose) ko.push("choix non gardé après rechargement");
  await page.click('.retrait-espece-v3[data-retrait="lieu-noir"]'); await page.waitForSelector('.ajout-espece-v3[data-ajout="lieu-noir"]', { timeout: 5000 }).catch(() => null);
  const e3 = await etat(); if (e3.propose || !e3.bouton) ko.push("retrait sans effet");
  t(`P12-Q4 n° 20 ${nom} : lieu noir non proposé sans prise (raison écrite), proposé une fois ajouté (un seul bouton pour toutes les marques), choix gardé, réversible`, ko.length === 0 && erreurs.length === 0, [...ko, ...erreurs].join(" ; "));
  await ctx.close();
}

await browser.close(); s.close();
console.log(`[bateau-ecran-v3] ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
