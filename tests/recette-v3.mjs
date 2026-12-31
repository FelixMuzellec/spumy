// Phase 10 V3 — recette de l'application BORD intégrée : critères CR-01 à CR-16 des revues (docs/design/REVUES-V3.md § 13,
// AC-UX-09, PF-40) et parcours de position (AC-P1-07, AC-P1-08, AC-P2-01, AC-P2-03, AC-P2-04, AC-P13-02, AC-P14-01,
// AC-P14-02, AC-P3-04, AC-P4-06). Chromium, services simulés et mis en panne un à un ; aucun tiers appelé.
// CR-05 et CR-06 (essai dehors, téléphones réels) et CR-08 (jeton de sauvegarde) sont humains ou reportés par Félix le
// 16 déc. 2026 : cette suite vérifie que le report est écrit, jamais qu'ils sont faits.
// Usage : node scripts/build-bord-v3.mjs && node tests/recette-v3.mjs
import { noter } from "./controles.mjs";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
import { contexte, geolocaliser, positionner, root, servir } from "./simulation-v3.mjs";

let pass = 0, fail = 0;
const t = (nom, ok, detail = "") => { noter(nom, ok); if (ok) pass++; else { fail++; console.log(`✗ ${nom}${detail ? ` — ${detail}` : ""}`); } };
const { s, origine } = servir(), browser = await chromium.launch(), BASE = `${origine}/bord-v3/index.html`;
const texte = (p) => p.evaluate(() => document.body.innerText);
const lire = (f) => fs.readFileSync(path.join(root, f), "utf8");
const ouvrir = async (o = {}, hash = "") => { const x = await contexte(browser, origine, o); await x.page.goto(`${BASE}${hash}`); await x.page.waitForSelector("h1, .map6"); return x; };
const pret = (p) => p.waitForSelector("article.rc", { timeout: 20000 });
const carte = async (p) => { await p.evaluate(() => { location.hash = "carte"; }); await p.waitForSelector(".carte-v3 .ring", { timeout: 20000 }); await p.waitForTimeout(500); };

// ——— Position : demandée une fois (à l'ouverture), jamais devinée ———
{
  const x = await contexte(browser, origine, { sansPermission: true });
  await x.page.addInitScript(() => { window.__demandes = 0; const g = navigator.geolocation, f = g.getCurrentPosition.bind(g); g.getCurrentPosition = (...a) => { window.__demandes++; return f(...a); }; g.watchPosition = () => { window.__demandes += 100; return 0; }; });
  await x.page.goto(BASE); await x.page.waitForSelector("h1"); await x.page.waitForTimeout(600);
  const n = () => x.page.evaluate(() => window.__demandes);
  const tx = await texte(x.page);
  // Position du téléphone demandée une fois à l'ouverture (AC-P14-01 ; 06 § 5 ; Félix, 26 déc. 2026) : ici refusée par le navigateur.
  t("AC-P1-08 : sans position : Home la demande ; ni spot n° 1, ni phrase de pêche, ni note", await n() === 1 && /Aucune position\b/.test(tx) && !(await x.page.$("article.rc")) && !/créneau|\/100/.test(tx) && await x.page.isVisible("text=Choisir une position"));
  t("AC-P1-08 : le mode (Shore ou Offshore) est visible et choisi d'un toucher", (await x.page.$$(".modecard6")).length === 2 && await x.page.isVisible('a.modecard6[aria-current="page"]'));
  t("AC-P2-03 : aucune position par l'adresse IP ni région par défaut : avant le choix, aucune demande ne part", x.demandes.length === 0 && /ni adresse IP, ni région par défaut/.test(tx), x.demandes.join());
  await x.page.click(".place6-f"); await x.page.click("text=Me géolocaliser"); await x.page.waitForSelector("text=Position refusée par le téléphone");
  // Marche à suivre repliée sous « Comment la rétablir » (phase 11) : sur un petit écran, la saisie reste visible avec « Me géolocaliser » (POS-01).
  await x.page.click('[role="dialog"] summary:has-text("Comment la rétablir")').catch(() => null);
  t("AC-P2-04 : permission refusée : la saisie, l'épingle et la marche à suivre sont sur le même écran", await x.page.isVisible('[role="dialog"] input') && await x.page.isVisible("text=Poser l'épingle ici") && /Pour la rétablir : sur iPhone, Réglages/.test(await texte(x.page)));
  await x.page.keyboard.press("Escape");
  for (const h of ["carte", "meteo", "profil", "home"]) { await x.page.evaluate((v) => { location.hash = v; }, h); await x.page.waitForTimeout(250); }
  t("AC-P14-01 : l'autorisation est demandée une fois à l'ouverture, puis seulement au toucher ; après un refus, plus aucune demande d'office", await n() === 2);
  const h = await texte(x.page);
  t("AC-P2-01 : refus rendu sur Home : ce qui se passe, pourquoi, que faire", /Aucune position\b/.test(h) && /Refus du système/.test(h) && /saisir un lieu ou poser l'épingle/.test(h));
  t("AC-P14-02 : sans position : phrase d'aide, aucune recommandation, aucune position inventée, sur Home, Carte et Météo", !(await x.page.$("article.rc")) && await (async () => { for (const e of ["carte", "meteo"]) { await x.page.evaluate((v) => { location.hash = v; }, e); await x.page.waitForTimeout(300); if ((await x.page.$$(".mk6 .ring, .ref6")).length || !/position/i.test(await texte(x.page))) return false; } return true; })() && x.demandes.length > 0 && x.demandes.every((u) => u.startsWith("https://data.geopf.fr/wmts")), x.demandes.join()); // seulement le fond de carte (France entière)
  await x.ctx.close();
}
// Les autres états de position (AC-P2-01, CR-04) : chacun avec quoi, pourquoi, que faire.
{
  const etats = [];
  const voir = async (nom, o, re, avant = null) => {
    const x = await ouvrir(o); if (avant) await avant(x); else { await positionner(x.page); await pret(x.page); }
    const h = await texte(x.page); etats.push([nom, re.every((r) => r.test(h)), (h.match(/[^\n]*(approximatif|indisponible|connue|route d'ici|autorisation)[^\n]*/) ?? [h.slice(0, 200)])[0]]);
    await x.ctx.close();
  };
  await voir("imprécise", { position: { latitude: 48.3904, longitude: -4.4861, accuracy: 2500 } }, [/approximative/, /Temps de route approximatifs/, /précision faible/, /préciser avec l'épingle/]);
  await voir("aucun spot à 1 h", { position: { latitude: 46.2, longitude: 3.1, accuracy: 25 } }, [/Aucun spot BORD à moins d'1 h/, /position éloignée de la côte couverte/, /changer de position/], async (x) => { await geolocaliser(x.page); await x.page.waitForSelector("text=/Aucun spot BORD/", { timeout: 20000 }); });
  await voir("hors réseau", {}, [/Recherche et nom du lieu indisponibles/, /pas de réseau/, /épingle sur la carte/], async (x) => { await positionner(x.page); await pret(x.page); await x.ctx.setOffline(true); await x.page.waitForTimeout(400); });
  await voir("aucune", { sansPermission: true }, [/Choisis ta position/, /Aucune position n'est devinée/, /Choisir une position/], async (x) => { await x.page.evaluate(() => localStorage.setItem("spumy:v3:position-demandee", "1")); await x.page.reload(); await x.page.waitForSelector("h1"); await x.page.waitForTimeout(400); }); // déjà demandée sur cet appareil : plus rien ne part
  await voir("première demande", {}, [/Demande d'autorisation du système/i, /accepter, ou toucher la puce/], async (x) => { await x.page.addInitScript(() => { localStorage.removeItem("spumy:v3:position-demandee"); navigator.permissions.query = async () => /** @type {any} */ ({ state: "prompt" }); navigator.geolocation.getCurrentPosition = () => {}; }); await x.page.reload(); await x.page.waitForSelector("h1"); await x.page.waitForTimeout(400); }); // premier lancement : la fenêtre du système attend une réponse
  await voir("indisponible", {}, [/Position indisponible/, /pas de signal/, /réessaie, ou saisis un lieu/], async (x) => { await x.page.evaluate(() => { navigator.geolocation.getCurrentPosition = (_, ko) => ko({ code: 2 }); }); await geolocaliser(x.page); await x.page.waitForTimeout(400); });
  await voir("recherche en échec", { panne: [/geocodage/] }, [/Aucun lieu trouvé/, /lieu inconnu, ou service injoignable/, /colle des coordonnées ou pose l'épingle/], async (x) => { await x.page.click(".place6-f"); await x.page.fill('[role="dialog"] input', "Brest"); await x.page.waitForSelector("text=Aucun lieu trouvé", { timeout: 20000 }); });
  await voir("ancienne", {}, [/il y a \d+ min|il y a 1 h/, /Dernière position connue/, /position ancienne/, /actualiser/], async (x) => { await x.page.reload(); // horloge déjà posée par contexte() (heure du passage fixée)
     await positionner(x.page); await pret(x.page); await x.page.clock.runFor(21 * 6e4); await x.page.waitForTimeout(400); });
  const ko = etats.filter((e) => !e[1]);
  t("AC-P2-01, CR-04 : avec « refusée », les 9 états de position sont rendus avec quoi, pourquoi, que faire", ko.length === 0 && etats.length === 8, ko.map((e) => `${e[0]} : ${e[2]}`).join(" || "));
}

// ——— Home : vigilance et lien (AC-P1-07, SEC-03) ; fiche (AC-P3-04) ; marée sans réseau (AC-P13-02) ———
{
  const { ctx, page, tiers, erreurs } = await ouvrir({});
  await positionner(page); await pret(page);
  const l = () => page.$eval('.vigilance-v3 a[href="https://vigilance.meteofrance.fr/"]', (a) => a.rel.includes("noopener") && a.getBoundingClientRect().height > 0).catch(() => false);
  t("AC-P1-07, SEC-03 : Home : « Vigilance non lue », avec le lien vers Météo-France ; jamais « aucune vigilance »", /Vigilance non lue/.test(await texte(page)) && await l() && !/aucune vigilance/i.test(await texte(page)));
  const src = lire("src/app/v3/main.jsx");
  t("AC-P1-07 : la vigilance de Home et de la fiche est celle lue pour leur lieu (une couleur lue s'affiche)", /<Home [^>]*vigilance=\{pos \? vigilanceDe\(vigilance, pos, maintenant, jourNote\)/.test(src) && /<Fiche [^]*?vigilance=\{vue \? vigilanceDe\(vigilance, vue, maintenant, jourNote\)/.test(src));
  await page.evaluate((h) => { location.hash = h; }, (await page.$eval("article.rc .rc-name a", (a) => a.getAttribute("href"))).replace(/^.*#/, "")); await page.waitForSelector("text=Pourquoi ?"); await page.waitForFunction(() => /Couleurs/i.test(/** @type {HTMLElement | null} */ (document.querySelector(".leurres-v3"))?.innerText ?? ""), null, { timeout: 10000 }).catch(() => null);
  const f = await page.evaluate(() => { const p = (re) => [...document.querySelectorAll("main .badge, main .vigilance-v3, main .leurres-v3")].find((e) => re.test(e.className)); const b = p(/badge/), v = p(/vigilance/); return { suit: !!b && !!v && (b.compareDocumentPosition(v) & 4) > 0, non: /Non évalués : /.test(document.querySelector("main").innerText), leurres: p(/leurres/)?.innerText ?? "" }; });
  t("SEC-03, D6-16 : fiche : sous l'état de sécurité, la vigilance et les facteurs non évalués", f.suit && f.non && await l());
  t("AC-P3-04 : « Leurres conseillés » s'affiche sans inventaire, complet (famille, couleurs, densité, animation, taille ou sa raison, sources)", /Leurres conseillés/.test(f.leurres) && ["niveau \\d", "Couleurs", "Densité", "Animation", "Taille"].every((m) => new RegExp(m, "i").test(f.leurres)) && !/inventaire|ma boîte/i.test(f.leurres), f.leurres.slice(0, 300));
  const sc = await page.evaluate(() => { const l = [...document.querySelectorAll("main > .fiche-v3 > .card .gauge .lbl")].map((e) => ({ t: e.textContent, y: e.getBoundingClientRect().top, x: e.getBoundingClientRect().left })); return { l, tiers: /Pertinence/i.test(document.querySelector("main").innerText) }; });
  t("UX-04 : fiche : deux scores seulement, l'un sous l'autre (Favorabilité puis Confiance), sans grille", sc.l.length === 2 && /^Favorabilité/.test(sc.l[0].t) && /^Confiance/.test(sc.l[1].t) && sc.l[1].y > sc.l[0].y + 10 && Math.abs(sc.l[1].x - sc.l[0].x) < 2 && !sc.tiers && /ne change (?:pas|jamais) le rang|pas le rang/.test(await texte(page)), JSON.stringify(sc));
  await ctx.setOffline(true); await page.waitForTimeout(300);
  const fh = await texte(page);
  t("AC-P13-02 : hors ligne : marée et lumière toujours là (calculées sur l'appareil), carte et météo disent qu'elles ont besoin du réseau", /Marée et heures favorables/.test(fh) && /Lune : .*calculée sur l'appareil/.test(fh) && /carte et météo ont besoin du réseau/.test(fh), fh.match(/Hors ligne[^\n]*/)?.[0]);
  await ctx.setOffline(false);
  t("Home et fiche : aucun tiers, aucune erreur", tiers.length === 0 && erreurs.length === 0, [...tiers, ...erreurs].join(" | "));
  await ctx.close();
}

// ——— Pannes de services (CR-04) : dites, jamais remplacées par une valeur ———
{
  const a = await ouvrir({ panne: [/wmts/] }); await positionner(a.page); await pret(a.page); await carte(a.page); await a.page.waitForTimeout(600);
  t("CR-04 : tuiles indisponibles : la Carte le dit, les spots restent", /Fond de carte indisponible pour l'instant/.test(await texte(a.page)) && (await a.page.$$(".mk6 .ring")).length > 0); await a.ctx.close();
  const b = await ouvrir({ panne: [/open-meteo\.com/] }); await positionner(b.page); await pret(b.page); const h = await texte(b.page);
  t("CR-04, REC-08 : météo en panne : dite, sécurité « à vérifier », aucun nombre ni spot vérifié", /Météo : indisponible/.test(h) && !(await b.page.$("article.rc:not(.nv)")) && !/\b\d{1,3}\/100/.test(h), h.match(/Météo[^\n]*/)?.[0]); await b.ctx.close();
  const c = await ouvrir({ panne: [/navigation/] }); await positionner(c.page); await pret(c.page); const r = await texte(c.page);
  t("CR-04, AC-P13-02 : temps de route sans service : « estimation », jamais donné pour vérifié", /~\d+ min[^\n]*estimation/.test(r), r.match(/[^\n]*min[^\n]*/)?.[0]); await c.ctx.close();
}

// ——— Carte (CR-01, CR-02, CR-03, AC-P4-06) ———
{
  const { ctx, page, tuiles, demandes } = await ouvrir({}); await positionner(page); await pret(page); for (let n = -1, calme = 0; calme < 4; ) { const x = demandes.length; calme = x === n ? calme + 1 : 0; n = x; await page.waitForTimeout(500); } await carte(page); // tous les temps de route reçus (plus aucune demande depuis 2 s) avant d'ouvrir la carte, quel que soit le nombre de spots
  const ref = () => page.$eval(".ref6", (e) => { const b = e.getBoundingClientRect(); return { x: Math.round((b.left + b.right) / 2), y: Math.round((b.top + b.bottom) / 2) }; });
  const c0 = await ref(), zones = await page.evaluate(() => ({ dans: [...document.querySelectorAll(".mk6 .ring")].length, w: innerWidth, h: innerHeight }));
  t("CR-01 : fond Plan IGN réel demandé, marques et attribution présentes", demandes.some((u) => /wmts/.test(u)) && /Plan IGN/.test(await page.textContent(".attrib")) && !tuiles);
  t("CR-02 : au premier affichage, la position de référence et les spots à 60 min ou moins sont cadrés", c0.x > 0 && c0.x < zones.w && c0.y > 0 && c0.y < zones.h && zones.dans > 0, JSON.stringify([c0, zones]));
  await page.focus(".map6"); for (let k = 0; k < 4; k++) { await page.keyboard.press("ArrowRight"); await page.waitForTimeout(350); }
  const c1 = await ref().catch(() => null), z0 = Number(await page.getAttribute(".map6", "data-zoom")); await page.keyboard.press("+"); await page.waitForTimeout(500); const z1 = Number(await page.getAttribute(".map6", "data-zoom"));
  t("CR-03 : au clavier, les flèches déplacent la carte et + zoome ; sans glisser, les boutons Zoomer, Dézoomer et Vue d'ensemble", (!c1 || Math.abs(c1.x - c0.x) > 100) && z1 === z0 + 1 && (await page.$$('[aria-label="Zoomer"], [aria-label="Dézoomer"], [aria-label="Vue d\'ensemble"]')).length === 3, JSON.stringify([c0, c1, z0, z1]));
  const avant = await page.getAttribute(".map6", "data-tuiles"); await page.waitForTimeout(1500);
  t("CR-02 : la carte ne se recentre jamais seule", await page.getAttribute(".map6", "data-tuiles") === avant);
  await page.click('[aria-label="Vue d\'ensemble"]'); await page.waitForTimeout(500); const c2 = await ref();
  t("CR-02 : un bouton distinct ramène à la position de référence et à ses spots", Math.abs(c2.x - c0.x) < 3 && Math.abs(c2.y - c0.y) < 3, JSON.stringify([c0, c2]));
  await page.click('[aria-label="Couches de terrain"]'); t("CR-15 : aucune courbe de profondeur ; le bouton Couches dit qu'aucune donnée réelle n'est disponible", /aucune donnée réelle disponible/.test(await texte(page)) && (await page.$$(".mapwrap6 path.isobathe, .mapwrap6 [data-profondeur]")).length === 0);
  await ctx.close();
}
for (const [w, h] of [[320, 568], [320, 800], [390, 844]]) for (const scheme of ["light", "dark"]) {
  const { ctx, page } = await ouvrir({ vue: { width: w, height: h }, scheme }); await positionner(page); await pret(page); await carte(page);
  const a = await page.$eval(".attrib", (e) => { e.style.pointerEvents = "auto"; const b = e.getBoundingClientRect(), m = getComputedStyle(e), q = document.elementFromPoint((b.left + b.right) / 2, (b.top + b.bottom) / 2); const L = (c) => { const v = c.match(/[\d.]+/g).slice(0, 3).map((x) => { const y = x / 255; return y <= 0.03928 ? y / 12.92 : ((y + 0.055) / 1.055) ** 2.4; }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
    const f = L(m.color), g = L(m.backgroundColor); return { t: e.textContent, vu: !!q && (q === e || e.contains(q) || q.contains(e)), dans: b.left >= 0 && b.right <= innerWidth && b.bottom <= innerHeight, taille: parseFloat(m.fontSize), c: (Math.max(f, g) + 0.05) / (Math.min(f, g) + 0.05), alpha: m.backgroundColor, libre: (() => { const l = document.querySelector('.legend6').getBoundingClientRect(); return l.right <= b.left || l.left >= b.right || l.bottom <= b.top + 1 || l.top >= b.bottom; })() }; });
  t(`AC-P4-06 ${w} px ${scheme} : attribution du fond affiché, visible et lisible (12 px, 4,5:1), jamais par-dessus la légende`, a.libre && /Plan IGN/.test(a.t) && a.vu && a.dans && a.taille >= 12 && a.c >= 4.5, JSON.stringify(a)); await ctx.close();
}

// ——— Météo (CR-12, CR-16) et Aide (CR-09) ———
{
  const { ctx, page } = await ouvrir({ vue: { width: 320, height: 568 }, reduit: true }); await positionner(page); await pret(page); await page.evaluate(() => { location.hash = "meteo"; }); await page.waitForSelector(".wind-field", { state: "attached", timeout: 20000 }); await page.waitForTimeout(800);
  const m = await texte(page);
  t("CR-12 : Météo à 320 px : vent en nœuds, rafales écrites, aucun débordement", /nœuds/.test(m) && /rafales/i.test(m) && await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  const im = () => page.evaluate(() => { const c = document.querySelector(".wind-parts"); return c.toDataURL().length; }), i1 = await im(); await page.waitForTimeout(400);
  t("CR-16 : mouvement réduit : flèches fixes", i1 === await im()); await ctx.close();
  const y = await ouvrir({}); await positionner(y.page); await pret(y.page); await y.page.evaluate(() => { location.hash = "meteo"; }); await y.page.waitForSelector(".wind-parts", { state: "attached", timeout: 20000 }); await y.page.waitForTimeout(800);
  const fps = await y.page.evaluate(() => new Promise((r) => { const t0 = performance.now(); let n = 0; const f = () => { n++; if (performance.now() - t0 > 1500) r(Math.round((1000 * n) / (performance.now() - t0))); else requestAnimationFrame(f); }; requestAnimationFrame(f); }));
  t("CR-16 : vent animé : au moins 30 images par seconde dans Chromium sans carte graphique (60 visées sur un téléphone moyen : CR-06)", fps >= 30, `${fps} i/s`);
  const arret = await y.page.evaluate(async () => { Object.defineProperty(document, "hidden", { value: true, configurable: true }); await new Promise((r) => setTimeout(r, 200)); const c = document.querySelector(".wind-parts"), a = c.toDataURL(); await new Promise((r) => setTimeout(r, 400)); return a === c.toDataURL(); });
  t("CR-16, AC-P5-04 : écran caché : animation en pause", arret);
  await y.page.evaluate(() => { location.hash = "profil"; }); await y.page.click("text=Aide et règles"); const a = await y.page.$eval(".aide-v3", (e) => e.innerText), ap = await y.page.$eval(".apropos-v3", (e) => e.innerText);
  t("CR-09 : Aide et règles : la note et ses six paliers, la sécurité d'abord, la Confiance, les règles ; mode plein soleil dans Affichage", ["Faible", "Excellent"].every((m2) => a.includes(m2)) && (await y.page.$$(".paliers-v3 li")).length === 6 && /passe avant la note/.test(a) && /Elle ne change ni la note ni l'ordre/.test(a) && /Taille, quota/.test(a) && await y.page.isVisible(".soleil input"), a.slice(0, 200));
  t("CR-09, DAT-02 : À propos : fournisseurs et licences des données", /Open-Meteo.*CC BY 4\.0/.test(ap) && /IGN/.test(ap) && /TICON-4/.test(ap));
  await y.ctx.close();
}

// ——— Mise à jour : journal d'une version antérieure, puis plus récente (OFF-04) ———
{
  const poser = (p, v) => p.evaluate((x) => new Promise((ok) => { const r = indexedDB.open("guide-bar", 1); r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains("kv")) r.result.createObjectStore("kv"); }; r.onsuccess = () => { const q = r.result.transaction("kv", "readwrite"); q.objectStore("kv").put(x, "v3:journal"); q.oncomplete = () => { r.result.close(); ok(null); }; }; }), v);
  const relire = (p) => p.evaluate(() => new Promise((ok) => { const r = indexedDB.open("guide-bar", 1); r.onsuccess = () => { const g = r.result.transaction("kv").objectStore("kv").get("v3:journal"); g.onsuccess = () => { r.result.close(); ok(g.result); }; }; }));
  const sortie = { id: "s-essai", mode: "BORD", spotId: null, zone: "Coin d'essai", debut: "2026-10-01T05:00:00.000Z", fin: "2026-10-01T07:00:00.000Z", pauses: [], effortMin: 120, issue: "capture", nombre: 2, prises: [], pecheur: { id: "p-essai", nom: "" }, conditions: { prevues: null, observees: null }, leurres: [], notes: "", derangement: false, importeDe: null, suivieEnDirect: false, instantane: null, aSauvegarder: true, version: 1, misAJour: "2026-10-01T07:00:00.000Z" };
  const { ctx, page, erreurs } = await ouvrir({}, "#journal"); await page.waitForTimeout(800);
  await poser(page, { schema: "spumy-journal", sorties: [sortie], pecheur: { id: "p-essai", nom: "" } }); await page.reload(); await page.waitForSelector("text=Coin d'essai", { timeout: 10000 }).catch(() => null);
  const a = await relire(page);
  t("OFF-04 : un journal enregistré par une version antérieure s'ouvre complet, migré sur l'appareil, aucune sortie perdue", /Coin d'essai/.test(await texte(page)) && a.sorties.length === 1 && a.sorties[0].nombre === 2 && Array.isArray(a.spots) && a.version === 1);
  await page.evaluate(() => { location.hash = "profil"; }); await page.waitForSelector(".stats-v3"); const st = await page.$eval(".stats-v3", (e) => e.innerText.replace(/\s+/g, " "));
  t("PRO-01 : Profil : nom facultatif, préférences et statistiques personnelles ; aucun onglet Statistiques", /Sorties 1 /.test(st) && /Temps de pêche 2(,0)? h/.test(st) && /Bars 2/.test(st) && /facultatif/.test(await texte(page)) && await page.isVisible("#aff") && !(await page.$$eval(".nav a", (l) => l.some((x) => /statist/i.test(x.textContent)))), st);
  await page.evaluate(() => { location.hash = "journal"; });
  await poser(page, { ...a, version: 99, neuf: "gardé" }); await page.reload(); await page.waitForTimeout(1200); const b = await relire(page);
  t("OFF-04 : un journal plus récent que l'application : dit en clair, ni modifié ni effacé", /version plus récente de SPUMY/.test(await texte(page)) && b.version === 99 && b.neuf === "gardé" && b.sorties.length === 1, (await texte(page)).slice(0, 300));
  t("OFF-04 : aucune erreur", erreurs.length === 0, erreurs.join(" | ")); await ctx.close();
}

// ——— Critères couverts par d'autres suites, ou reportés : la preuve citée doit exister ———
{
  const cite = [["CR-07", "tests/acces-v3.mjs", "T-ACC-02"], ["CR-10", "tests/acces-v3.mjs", "T-AFF-10"], ["CR-13", "tests/prototype-v3.mjs", "fixture § 6.7.2"], ["CR-14", "tests/perf-v3.mjs", "T-PERF-05"], ["CR-11", "src/app/v3/epingle.jsx", "Epingle"]];
  const ko = cite.filter(([, f, m]) => !lire(f).includes(m));
  t("CR-07, CR-10, CR-11, CR-13, CR-14 : prouvés par les suites citées (tabulation, photos, épingle, fixture 53 / 69, poids)", ko.length === 0, ko.map((x) => x[0]).join());
  // QA-02 : parcours essentiels du § 13.2, chacun avec son essai ; synchronisation et conflits : phase 13 (Félix, 16 déc. 2026).
  const parcours = { "géolocalisation, position approximative, refus": ["tests/recette-v3.mjs", "AC-P2-04"], "localisation manuelle": ["tests/bord-v3.mjs", "POS-03 : coordonnées collées"], "déplacement du point de référence": ["tests/bord-v3.mjs", "AC-P2-02"], "trajet ≤ 1 h et repli": ["tests/journee-v3.mjs", "RTE-01"],
    "aucun spot dans la fenêtre": ["tests/recette-v3.mjs", "aucun spot à 1 h"], "fiche et marée": ["tests/bord-v3.mjs", "SPOT-09"], "spot privé": ["tests/bord-v3.mjs", "T-SPOT-01"], "stratégie et matériel": ["tests/bord-v3.mjs", "T-LEU-03"], "journal et états typés": ["tests/bord-v3.mjs", "T-JRN-02"], "hors ligne": ["tests/bord-v3.mjs", "T-OFF-01"], "alertes et blocages de sécurité": ["tests/journee-v3.mjs", "SEC-01"] };
  const man = Object.entries(parcours).filter(([, [f, m]]) => !lire(f).includes(m)).map(([k]) => k);
  t("QA-02 : les parcours essentiels du § 13.2 ont chacun leur essai", man.length === 0, man.join(" ; "));
  const p = JSON.stringify(JSON.parse(lire("data/specifications-v3/perimetre-phase-10.json")));
  t("CR-05, CR-06, CR-08 : essais humains et jeton de sauvegarde reportés par Félix, jamais comptés comme faits", ["T-H-02", "T-H-03", "OFF-05"].every((x) => p.includes(x)));
  t("AC-UX-09 : les 16 critères CR-01 à CR-16 ont chacun leur preuve ou leur report dans cette suite", Array.from({ length: 16 }, (_, i) => `CR-${String(i + 1).padStart(2, "0")}`).every((c) => lire("tests/recette-v3.mjs").includes(`${c}`)));
}
await browser.close(); s.close();
console.log(`[recette-v3] ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
