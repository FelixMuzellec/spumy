// Phase 10 V3 — accessibilité et rendu de l'application BORD sur chaque écran (UX-06, MAP-07, UX-07 ; AC-UX-02, AC-UX-03,
// AC-UX-04, AC-UX-07 ; T-ACC-01, 02, 03, 06 ; T-VIS-01, T-VIS-02 ; T-AFF-10 ; T-NAV-01). Chromium, services simulés.
// Usage : node scripts/build-bord-v3.mjs && node tests/acces-v3.mjs
import { noter } from "./controles.mjs";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
import { contexte, geolocaliser, positionner, root, servir } from "./simulation-v3.mjs";

let pass = 0, fail = 0;
const t = (nom, ok, detail = "") => { noter(nom, ok); if (ok) pass++; else { fail++; console.log(`✗ ${nom}${detail ? ` — ${detail}` : ""}`); } };
const { s, origine } = servir(), browser = await chromium.launch(), AXE = fs.readFileSync(path.join(root, "node_modules/axe-core/axe.min.js"), "utf8");
const BASE = `${origine}/bord-v3/index.html`, LARGEURS = [[320, 568], [375, 812], [390, 844], [1280, 800]];
const aller = async (page, h) => { await page.evaluate((x) => { location.hash = x; }, h); await page.waitForFunction(() => !document.querySelector('main > [aria-busy="true"]'), null, { timeout: 20000 }); await page.waitForTimeout(250); if (/carte|meteo/.test(h)) await page.waitForSelector(".mk6 .ring", { timeout: 20000 }); };
const ouvrir = async (o) => { const x = await contexte(browser, origine, o); await x.page.goto(BASE); await positionner(x.page); await x.page.waitForSelector("article.rc", { timeout: 20000 }); const href = await x.page.$eval("article.rc .rc-name a", (a) => a.getAttribute("href")); return { ...x, fiche: href }; };
const ecrans = (fiche) => ["#home", "#carte", "#meteo", "#profil", "#journal", "#grammage", "#ajouter", fiche];

// CT-90 : la série de captures (scripts/captures-v3.mjs, chaque écran en clair et en foncé) couvre chaque écran éprouvé ici.
{ const c = fs.readFileSync(path.join(root, "scripts/captures-v3.mjs"), "utf8"), manque = ecrans("").filter(Boolean).map((e) => e.slice(1)).filter((e) => e !== "home" && !new RegExp(`"${e}"`).test(c));
  t("CT-90 : les captures d'écran couvrent chaque écran de l'application (Grammage et l'ajout d'un spot compris), en plus de Home et de la fiche", manque.length === 0 && /cap\("home"\)/.test(c) && /cap\("fiche"\)/.test(c), manque.join()); }

// T-ACC-01, AC-UX-02 : axe sur chaque écran, aux 4 largeurs, dans les 2 thèmes ; T-VIS-01, MAP-07 ; AC-UX-03 ; AC-UX-04.
for (const [w, h] of LARGEURS) for (const scheme of ["light", "dark"]) {
  const { ctx, page, erreurs, tiers, fiche } = await ouvrir({ vue: { width: w, height: h }, scheme, csp: false });
  await page.addScriptTag({ content: AXE });
  const graves = [], debord = [], petits = [], cibles = [], illus = [];
  for (const e of ecrans(fiche)) {
    await aller(page, e);
    const v = await page.evaluate(async () => (await window.axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] })).violations.filter((x) => x.impact === "serious" || x.impact === "critical").map((x) => `${x.id} ${x.nodes.slice(0, 3).map((n) => `${n.target.join(" ")}${n.any[0]?.data?.contrastRatio ? ` ${n.any[0].data.contrastRatio}` : ""}`).join(" ; ")}`));
    if (v.length) graves.push(`${e} ${v.join(" | ")}`);
    const m = await page.evaluate(() => {
      const vis = (x) => { const b = x.getBoundingClientRect(), c = getComputedStyle(x); return b.width > 0 && b.height > 0 && c.visibility !== "hidden" && !x.closest("[inert], .vh, .vh-focus"); };
      const txt = []; const W = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n = W.nextNode(); n; n = W.nextNode()) { const x = n.parentElement; if (x && n.textContent.trim() && vis(x) && !x.closest("svg") && parseFloat(getComputedStyle(x).fontSize) < 12) txt.push(`${n.textContent.trim().slice(0, 20)} ${getComputedStyle(x).fontSize}`); }
      // Cible de 48 px (D-11) : hauteur de l'élément, de sa zone invisible (::after) ou de sa ligne étiquetée ; les liens au fil du texte sont hors du critère.
      const bas = [...document.querySelectorAll("button, select, input, summary, .btn, .nav a, .chip6")].filter((x) => vis(x) && !x.disabled).flatMap((x) => { const b = x.getBoundingClientRect(), z = (q) => { const a = getComputedStyle(x, q); return a.content !== "none" && a.position === "absolute" ? b.height - (parseFloat(a.top) || 0) - (parseFloat(a.bottom) || 0) : 0; }, l = x.closest("label"), H = Math.max(b.height, z("::after"), z("::before"), l && /checkbox|radio|file/.test(x.type ?? "") ? l.getBoundingClientRect().height : 0); return H < 47.5 ? [`${(x.textContent || x.getAttribute("aria-label") || x.type || "").trim().slice(0, 22)} ${Math.round(H)}`] : []; });
      const sans = [...document.querySelectorAll("picture")].filter((p) => vis(p) && !/Illustration/.test((p.closest(".heroc6, .rc-media, .photo-fiche") ?? p).textContent)).length;
      return { d: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1, txt, bas, sans };
    });
    if (m.d) debord.push(e); if (m.txt.length) petits.push(`${e} ${[...new Set(m.txt)].slice(0, 4).join(", ")}`); if (m.bas.length) cibles.push(`${e} ${[...new Set(m.bas)].slice(0, 5).join(", ")}`); if (m.sans) illus.push(e);
    if (e === "#carte") {
      const c = await page.evaluate(() => { const r = (x) => { const b = x?.getBoundingClientRect(); return !!b && b.width > 0 && b.left >= -1 && b.right <= innerWidth + 1 && b.top < innerHeight; }; return { carte: r(document.querySelector(".map6")), rings: [...document.querySelectorAll(".mk6 .ring")].filter(r).length, boutons: r(document.querySelector(".place6-loc")) && [...document.querySelectorAll(".ctl6 button")].filter((x) => getComputedStyle(x).display !== "none").every(r) && document.querySelectorAll(".ctl6 button").length >= 4, legende: r(document.querySelector(".lg-btn")) }; });
      t(`T-VIS-01, MAP-07 ${w} px ${scheme} : carte, pastilles, boutons et légende visibles`, c.carte && c.rings > 0 && c.boutons && c.legende, JSON.stringify(c));
    }
  }
  t(`T-ACC-01, AC-UX-02 ${w} px ${scheme} : aucune violation grave sur les 8 écrans (WCAG 2.2 AA)`, graves.length === 0, graves.join(" || ").slice(0, 900));
  t(`T-VIS-01, UX-06 ${w} px ${scheme} : aucun défilement horizontal, sur aucun écran`, debord.length === 0, debord.join());
  t(`AC-UX-04 ${w} px ${scheme} : texte de 12 px au moins`, petits.length === 0, petits.join(" || ").slice(0, 500));
  t(`AC-UX-03 ${w} px ${scheme} : cibles de toucher de 48 px au moins`, cibles.length === 0, cibles.join(" || ").slice(0, 900));
  t(`T-AFF-10 ${w} px ${scheme} : chaque photo porte « Illustration »`, illus.length === 0, illus.join());
  t(`${w} px ${scheme} : aucun tiers, aucune erreur`, tiers.length === 0 && erreurs.length === 0, [...tiers, ...erreurs].join(" | ").slice(0, 400));
  await ctx.close();
}

/** T-ACC-02 : un tour de tabulation de l'écran affiché, depuis le haut de la page. @param {import("playwright").Page} page */
async function tourTab(page) {
  const vus = [], caches = [], ternes = [], retours = []; let avant = null, boucle = false;
    for (let k = 0; k < 160; k++) {
      await page.keyboard.press("Tab");
      const r = await page.evaluate(() => { const x = document.activeElement; if (!x || x === document.body) return null; x.dataset.tour ??= String(document.querySelectorAll("[data-tour]").length + 1);
        const b = x.getBoundingClientRect(), c = getComputedStyle(x), cx = Math.min(innerWidth - 1, Math.max(0, b.left + b.width / 2)), cy = b.top + Math.min(b.height / 2, innerHeight / 2), q = document.elementFromPoint(cx, Math.min(innerHeight - 1, Math.max(0, cy))), fixe = q?.closest(".navwrap, .hbar6, .horsligne6, .hdr6, .ctl6, .top6, .panel6");
        const focus = (y) => { const z = getComputedStyle(y); return (z.outlineStyle !== "none" && parseFloat(z.outlineWidth) >= 2) || /rgb/.test(z.boxShadow); };
        return { id: x.dataset.tour, nom: (x.getAttribute("aria-label") || x.textContent || x.id || x.tagName).trim().slice(0, 30), y: b.top + scrollY, x: b.left, zone: x.closest(".navwrap") ? "barre" : x.closest(".hdr6") ? "tete" : x.closest(".mapwrap6") ? "carte" : "page", cache: b.bottom <= 0 || cy > innerHeight || (!!fixe && !fixe.contains(x)), terne: !focus(x) && !focus(x.parentElement) && c.outlineStyle === "none" }; });
      if (!r && !vus.length && k < 3) continue; // le premier Tab part de la barre du navigateur
      if (!r) { boucle = true; break; }
      if (vus.includes(r.id)) { boucle = true; break; }
      vus.push(r.id); if (r.cache) caches.push(r.nom); if (r.terne) ternes.push(r.nom);
      if (avant && avant.zone === "page" && r.zone === "page" && r.y < avant.y - 60 && r.x <= avant.x) retours.push(`${avant.nom} → ${r.nom}`);
      avant = r;
    }
  return { vus, caches, ternes, retours, boucle };
}

// T-ACC-02 : tour de tabulation : ordre visuel, aucun piège, focus visible, jamais caché par la bande ou la barre fixes.
for (const [w, h] of [[390, 844], [1280, 800]]) {
  const { ctx, page, fiche } = await ouvrir({ vue: { width: w, height: h }, reduit: true });
  for (const e of ecrans(fiche)) {
    await aller(page, e); await page.evaluate(() => { document.body.tabIndex = -1; document.body.focus(); document.body.removeAttribute("tabindex"); scrollTo(0, 0); });
    const { vus, caches, ternes, retours, boucle } = await tourTab(page);
    t(`T-ACC-02 ${w} px ${e.slice(0, 12)} : tour de tabulation complet, sans piège, dans l'ordre visuel`, vus.length > 3 && (boucle || vus.length === 160) && retours.length === 0, `${vus.length} ; ${retours.slice(0, 3).join(" ; ")}`);
    t(`T-ACC-02 ${w} px ${e.slice(0, 12)} : focus visible, jamais caché par la bande ou la barre`, caches.length === 0 && ternes.length === 0, `cachés : ${caches.slice(0, 4).join(", ")} ; sans focus : ${ternes.slice(0, 4).join(", ")}`);
  }
  await ctx.close();
}

/** Zones de toucher trouvées au doigt sur l'écran affiché ; `deplie` : tous les `details` ouverts le temps de la mesure. @param {boolean} deplie */
function mesurerToucher(deplie) { const r = [], fermes = deplie ? [...document.querySelectorAll("details:not([open])")] : [];
    for (const d of fermes) d.open = true;
    for (const x of document.querySelectorAll("button, summary, select, input, a.btn, a[class], .vigilance-v3 a")) { if (x.closest("[inert], .vh, .mk6, .leaflet-v3, .courbe6") || x.disabled || getComputedStyle(x).visibility === "hidden" || x.getBoundingClientRect().width < 2 || !x.checkVisibility({ contentVisibilityAuto: true }) || x.parentElement?.closest("details:not([open])") && !(x.matches("summary") && x.parentElement.matches("details:not([open])"))) continue;
      /** @type {any} */ (window).__mesures = (/** @type {any} */ (window).__mesures ?? 0) + 1; // CT-104 : éléments mesurés, comptés (jamais une liste vide prise pour un succès)
      x.scrollIntoView({ block: "center" }); const b = x.getClientRects()[0], cx = Math.min(innerWidth - 2, b.left + Math.min(b.width / 2, 30)), cy = b.top + b.height / 2, lab = x.closest("label"), la = (y) => { const q = document.elementFromPoint(cx, y); return !!q && (x.contains(q) || !!lab?.contains(q)); };
      const nom = (x.getAttribute("aria-label") || x.textContent).trim().slice(0, 24), qui = (/** @type {number} */ px, /** @type {number} */ y) => { const e = document.elementFromPoint(px, y); return e ? `${e.tagName}.${String(e.className?.baseVal ?? e.className).split(" ")[0]}` : "rien"; };
      // Touchable en son centre (CT-68 : « Monter » et « Descendre » de Profil ne l'étaient pas, et le contrôle les sautait) ; un onglet que la barre fait défiler hors de vue est hors du critère.
      if (!la(cy)) { if (!x.closest(".nav") || (b.left >= 0 && b.right <= innerWidth)) r.push(`${nom} : pas touchable en son centre (${qui(cx, cy)} dessus)`); continue; }
      let haut = 0, sous = 0; while (haut < 40 && la(cy - haut - 0.5)) haut += 0.5; while (sous < 40 && la(cy + sous + 0.5)) sous += 0.5; if (haut + sous < 47) r.push(`${nom} ${haut + sous} (boîte ${Math.round(b.height)} ; dessus ${qui(cx, cy - haut - 1)}, dessous ${qui(cx, cy + sous + 1)})`);
      // En largeur aussi : 48 px au moins, au doigt (CT-68 : bouton de position de 46 px à 320 px ; flèches de la barre d'onglets posées sur l'onglet Profil).
      const mx = b.left + b.width / 2, lx = (/** @type {number} */ px) => { const q = document.elementFromPoint(px, cy); return !!q && (x.contains(q) || !!lab?.contains(q)); };
      if (lx(mx) && !x.closest("label")) { let g = 0, d = 0; while (g < 40 && lx(mx - g - 0.5)) g += 0.5; while (d < 40 && lx(mx + d + 0.5)) d += 0.5; if (g + d < 47 && (b.right <= innerWidth && b.left >= 0)) r.push(`${nom} : ${g + d} px de large (boîte ${Math.round(b.width)} ; à gauche ${qui(mx - g - 1, cy)}, à droite ${qui(mx + d + 1, cy)})`); } }
    for (const d of fermes) d.open = false;
    return [...new Set(r)];
}

// AC-UX-03, D-11 : zone de toucher mesurée comme un doigt la trouve (elementFromPoint), pas lue dans la feuille de styles : une zone invisible
// coupée par sa rangée ne compte pas (CT-48). Les liens au fil du texte sont hors du critère, sauf celui de la vigilance.
// En clair et en foncé : 320 px dans les deux thèmes, 390 px en clair, ordinateur en foncé.
for (const [w, h, scheme] of [[320, 568, "light"], [320, 568, "dark"], [390, 844, "light"], [1280, 800, "dark"]]) {
  const { ctx, page, fiche } = await ouvrir({ vue: { width: w, height: h }, scheme }), bas = [];
  // CT-76 : un lien d'un `details` fermé n'est pas à l'écran (le doigt ne le trouve pas) : il est mesuré une fois le `details` ouvert,
  // comme la personne le touche, jamais fermé. Chaque écran est donc mesuré deux fois : tel qu'il s'ouvre, puis tous ses `details` ouverts.
  if (w === 320 && scheme === "light") { // témoin de CT-76 : un bouton trop petit, caché dans un `details` fermé, n'est compté que déplié
    await aller(page, "#home"); await page.evaluate(() => { const d = document.createElement("details"); d.className = "temoin-ct76"; d.innerHTML = '<summary style="display:block;min-height:56px">Témoin</summary><button style="height:12px;width:12px;padding:0">témoin-petit</button>'; document.querySelector("main, body").prepend(d); });
    const [ferme, ouvert] = [await page.evaluate(mesurerToucher, false), await page.evaluate(mesurerToucher, true)]; await page.evaluate(() => document.querySelector(".temoin-ct76")?.remove());
    t("CT-76, AC-UX-03 : témoin : un bouton d'un `details` fermé n'est pas mesuré tant qu'il est caché ; il l'est, et échoue, une fois déplié", !ferme.some((x) => /témoin-petit/.test(x)) && ouvert.some((x) => /témoin-petit/.test(x)), JSON.stringify([ferme.filter((x) => /émoin/.test(x)), ouvert.filter((x) => /émoin/.test(x))])); }
  const mesures = /** @type {Record<string, number>} */ ({});
  for (const e of ecrans(fiche)) for (const deplie of [false, true]) { await aller(page, e); await page.evaluate(() => { /** @type {any} */ (window).__mesures = 0; }); const l = await page.evaluate(mesurerToucher, deplie); mesures[e] = Math.max(mesures[e] ?? 0, await page.evaluate(() => /** @type {any} */ (window).__mesures ?? 0)); if (l.length) bas.push(`${e}${deplie ? " (déplié)" : ""} ${l.slice(0, 5).join(", ")}`); }
  const vides = Object.entries(mesures).filter(([, n]) => n < 3).map(([e, n]) => `${e} : ${n} mesuré${n > 1 ? "s" : ""}`);
  t(`AC-UX-03 ${w} px ${scheme === "dark" ? "foncé" : "clair"} : zones de toucher de 48 px trouvées au doigt, en hauteur et en largeur, sur les 8 écrans, 3 éléments mesurés au moins par écran (CT-48, CT-68, CT-104)`, bas.length === 0 && vides.length === 0 && Object.keys(mesures).length >= 8, [...vides, ...bas].join(" || ").slice(0, 900)); await ctx.close();
}

// P12-B06, PF-39, AC-UX-03 (D-11) : mêmes zones de toucher de 48 px, trouvées au doigt, sur les écrans du mode BATEAU (« Sortir aujourd'hui ? »
// sans bateau puis avec un bateau enregistré, Météo BATEAU, Carte BATEAU, fiche de zone), tels qu'ils s'ouvrent puis leurs `details` dépliés.
const BAT_PROFIL = { categorie: "C", armement: "cotier", port: { lat: 48.38, lon: -4.49 }, vitesseNoeuds: 15, tempsMaxMin: 30 };
for (const [w, h, scheme] of [[320, 568, "light"], [320, 568, "dark"], [390, 844, "light"], [1280, 800, "dark"]]) {
  const bas = [], mesures = /** @type {Record<string, number>} */ ({});
  for (const [nom, hash, pret, profil] of /** @type {[string, string, string, boolean][]} */ ([["Sortir aujourd'hui ?, sans bateau", "#bateau", ".home-bateau-v3", false], ["Sortir aujourd'hui ?, bateau enregistré", "#bateau", ".home-bateau-v3", true],
    ["Météo BATEAU", "#bateau-meteo", ".meteo-bateau-v3", false], ["Carte BATEAU", "#bateau-carte", ".marque-b6", false], ["fiche de zone", "#zone=b-essai01", '.zone-bateau-v3[data-etat="recue"]', false]])) {
    const x = await contexte(browser, origine, { vue: { width: w, height: h }, scheme, bateau: true });
    if (profil) await x.ctx.addInitScript((b) => { if (!localStorage.getItem("spumy:v3:bateau:profil")) localStorage.setItem("spumy:v3:bateau:profil", JSON.stringify(b)); }, BAT_PROFIL);
    await x.page.goto(`${BASE}${hash}`); const lu = await x.page.waitForSelector(pret, { timeout: 20000 }).then(() => true, () => false); await x.page.waitForTimeout(800);
    if (!lu) { bas.push(`${nom} : écran non prêt`); await x.ctx.close(); continue; }
    for (const deplie of [false, true]) { await x.page.evaluate(() => { /** @type {any} */ (window).__mesures = 0; }); const l = await x.page.evaluate(mesurerToucher, deplie); mesures[nom] = Math.max(mesures[nom] ?? 0, await x.page.evaluate(() => /** @type {any} */ (window).__mesures ?? 0)); if (l.length) bas.push(`${nom}${deplie ? " (déplié)" : ""} ${l.slice(0, 5).join(", ")}`); }
    await x.ctx.close();
  }
  const vides = Object.entries(mesures).filter(([, n]) => n < 3).map(([e, n]) => `${e} : ${n} mesuré${n > 1 ? "s" : ""}`);
  t(`P12-B06, AC-UX-03 ${w} px ${scheme === "dark" ? "foncé" : "clair"} : zones de toucher de 48 px trouvées au doigt, en hauteur et en largeur, sur les 5 vues du mode BATEAU, 3 éléments mesurés au moins par vue`, bas.length === 0 && vides.length === 0 && Object.keys(mesures).length === 5, [...vides, ...bas].join(" || ").slice(0, 900));
}

// P12-X02 (T-ACC-01, T-ACC-02, T-ACC-03, T-VIS-01, AC-UX-02, AC-UX-04, T-AFF-10) : le mode BATEAU aux mêmes formats que BORD. Ses 5 vues, aux 4 largeurs
// et dans les 2 thèmes : axe sans violation grave, aucun défilement horizontal, texte de 12 px au moins, chaque photo « Illustration » ; tour de
// tabulation ; espacement du texte et texte à 200 % sans rien couper (les écrans BATEAU n'étaient éprouvés qu'à 390 et 1 280 px, tests/bateau-ecran-v3.mjs).
const VUES_BATEAU = /** @type {[string, string, string, boolean][]} */ ([["Sortir aujourd'hui ?, sans bateau", "#bateau", ".home-bateau-v3", false], ["Sortir aujourd'hui ?, bateau enregistré", "#bateau", ".home-bateau-v3", true],
  ["Météo BATEAU", "#bateau-meteo", ".meteo-bateau-v3", false], ["Carte BATEAU", "#bateau-carte", ".marque-b6", false], ["fiche de zone", "#zone=b-essai01", '.zone-bateau-v3[data-etat="recue"]', false]]);
/** Ouvre une vue BATEAU ; null si elle n'est pas prête. @param {[string, string, string, boolean]} v @param {any} o */
async function ouvrirBateau([, hash, pret, profil], o) {
  const x = await contexte(browser, origine, { ...o, bateau: true });
  if (profil) await x.ctx.addInitScript((b) => { if (!localStorage.getItem("spumy:v3:bateau:profil")) localStorage.setItem("spumy:v3:bateau:profil", JSON.stringify(b)); }, BAT_PROFIL);
  await x.page.goto(`${BASE}${hash}`); const lu = await x.page.waitForSelector(pret, { timeout: 20000 }).then(() => true, () => false); await x.page.waitForTimeout(800);
  if (!lu) { await x.ctx.close(); return null; }
  return x;
}
for (const [w, h] of LARGEURS) for (const scheme of ["light", "dark"]) {
  const graves = [], debord = [], petits = [], illus = [], autres = [], nomT = scheme === "dark" ? "foncé" : "clair";
  for (const v of VUES_BATEAU) {
    const x = await ouvrirBateau(v, { vue: { width: w, height: h }, scheme, csp: false }); if (!x) { graves.push(`${v[0]} : vue non prête`); continue; }
    await x.page.addScriptTag({ content: AXE });
    // Barre d'onglets du BATEAU (écart d'écran n° 4), collée au bas de l'écran comme au BORD : une cible à demi sous elle à l'ouverture est
    // rejugée amenée au milieu de l'écran, où le doigt la touche ; toujours trop petite là, elle reste une violation (rien n'est retiré du contrôle).
    const g = await x.page.evaluate(async () => { const ax = /** @type {any} */ (window).axe, v = (await ax.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] })).violations.filter((y) => y.impact === "serious" || y.impact === "critical");
      for (const y of v.filter((q) => q.id === "target-size")) { const garde = []; for (const n of y.nodes) { const e = document.querySelector(n.target.join(" ")); if (!e) { garde.push(n); continue; } e.scrollIntoView({ block: "center" });
        const r = await ax.run(e, { runOnly: ["target-size"] }); if (r.violations.length) garde.push(n); } y.nodes = garde; scrollTo(0, 0); }
      return v.filter((y) => y.nodes.length).map((y) => `${y.id} ${y.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(", ")}`); });
    if (g.length) graves.push(`${v[0]} ${g.join(" | ")}`);
    const m = await x.page.evaluate(() => {
      const vis = (y) => { const b = y.getBoundingClientRect(), c = getComputedStyle(y); return b.width > 0 && b.height > 0 && c.visibility !== "hidden" && !y.closest("[inert], .vh, .vh-focus"); };
      const txt = []; const W = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n = W.nextNode(); n; n = W.nextNode()) { const y = n.parentElement; if (y && n.textContent.trim() && vis(y) && !y.closest("svg, .leaflet-control-attribution") && parseFloat(getComputedStyle(y).fontSize) < 12) txt.push(`${n.textContent.trim().slice(0, 20)} ${getComputedStyle(y).fontSize}`); }
      const sans = [...document.querySelectorAll("picture")].filter((q) => vis(q) && !/Illustration/.test((q.closest("section, article, figure, .photo-fiche") ?? q).textContent)).length;
      return { d: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1, txt, sans };
    });
    if (m.d) debord.push(v[0]); if (m.txt.length) petits.push(`${v[0]} ${[...new Set(m.txt)].slice(0, 4).join(", ")}`); if (m.sans) illus.push(v[0]);
    if (x.tiers.length || x.erreurs.length) autres.push(`${v[0]} ${[...x.tiers, ...x.erreurs].join(" | ")}`);
    await x.ctx.close();
  }
  t(`P12-X02, T-ACC-01, AC-UX-02 BATEAU ${w} px ${nomT} : aucune violation grave sur les 5 vues (WCAG 2.2 AA)`, graves.length === 0, graves.join(" || ").slice(0, 900));
  t(`P12-X02, T-VIS-01 BATEAU ${w} px ${nomT} : aucun défilement horizontal, sur aucune vue`, debord.length === 0, debord.join());
  t(`P12-X02, AC-UX-04 BATEAU ${w} px ${nomT} : texte de 12 px au moins`, petits.length === 0, petits.join(" || ").slice(0, 500));
  t(`P12-X02, T-AFF-10 BATEAU ${w} px ${nomT} : chaque photo porte « Illustration »`, illus.length === 0, illus.join());
  t(`P12-X02 BATEAU ${w} px ${nomT} : aucun tiers, aucune erreur`, autres.length === 0, autres.join(" || ").slice(0, 400));
}
for (const [w, h] of [[390, 844], [1280, 800]]) for (const v of VUES_BATEAU.filter((q) => !q[3])) {
  const x = await ouvrirBateau(v, { vue: { width: w, height: h }, reduit: true }); if (!x) { t(`P12-X02, T-ACC-02 BATEAU ${w} px ${v[0]} : vue prête`, false); continue; }
  await x.page.evaluate(() => { document.body.tabIndex = -1; document.body.focus(); document.body.removeAttribute("tabindex"); scrollTo(0, 0); });
  const { vus, caches, ternes, retours, boucle } = await tourTab(x.page);
  t(`P12-X02, T-ACC-02 BATEAU ${w} px ${v[0]} : tour de tabulation complet, sans piège, dans l'ordre visuel`, vus.length > 3 && (boucle || vus.length === 160) && retours.length === 0, `${vus.length} ; ${retours.slice(0, 3).join(" ; ")}`);
  t(`P12-X02, T-ACC-02 BATEAU ${w} px ${v[0]} : focus visible, jamais caché par la bande ou la barre`, caches.length === 0 && ternes.length === 0, `cachés : ${caches.slice(0, 4).join(", ")} ; sans focus : ${ternes.slice(0, 4).join(", ")}`);
  await x.ctx.close();
}
for (const [nom, vue, grand, scheme] of /** @type {[string, {width: number, height: number}, boolean, string?][]} */ ([["espacement 1.4.12", { width: 390, height: 844 }, false], ["texte à 200 %, 320 px", { width: 320, height: 568 }, true], ["texte à 200 %, 390 px, foncé", { width: 390, height: 844 }, true, "dark"], ["texte à 200 %, 1 280 px", { width: 1280, height: 800 }, true]])) {
  const ko = [], tailles = [];
  for (const v of VUES_BATEAU) {
    const x = await ouvrirBateau(v, { vue, csp: false, grand, scheme }); if (!x) { ko.push(`${v[0]} : vue non prête`); continue; }
    if (!grand) await x.page.addStyleTag({ content: "* { line-height: 1.5 !important; letter-spacing: .12em !important; word-spacing: .16em !important; } p { margin-bottom: 2em !important; }" });
    await x.page.evaluate(() => { for (const d of document.querySelectorAll("main details")) d.setAttribute("open", ""); }); await x.page.waitForTimeout(200);
    const r = await x.page.evaluate(mesurerTexte); tailles.push(r.corps); if (r.l.length || r.w > 1) ko.push(`${v[0]} (+${r.w}) ${r.l.slice(0, 3).join(", ")}`);
    await x.ctx.close();
  }
  t(`P12-X02, T-ACC-03 BATEAU ${nom} : aucun texte coupé, hors de l'écran ou hors de son cadre sur les 5 vues`, ko.length === 0 && tailles.length === 5 && (!grand || tailles.every((q) => q >= 32)), `${tailles.join()} ${ko.join(" || ")}`.slice(0, 700));
}

// CT-89 : texte doublé à 1 280 px, Carte : les trois filtres se lisent en entier, sans défilement de leur rangée, dans les deux thèmes.
for (const scheme of ["light", "dark"]) {
  const { ctx, page } = await ouvrir({ vue: { width: 1280, height: 800 }, scheme, grand: true }); await aller(page, "#carte"); await page.waitForTimeout(500);
  const r = await page.evaluate(() => { const c = document.querySelector(".carte-v3 .chips6"), b = c?.getBoundingClientRect(); return { defile: !!c && c.scrollWidth > c.clientWidth + 1, coupes: [...(c?.querySelectorAll(".chip6") ?? [])].filter((x) => { const q = x.getBoundingClientRect(); return !b || q.right > b.right + 1 || q.left < b.left - 1 || x.scrollWidth > x.clientWidth + 1; }).map((x) => x.textContent), n: c?.querySelectorAll(".chip6").length ?? 0 }; });
  t(`CT-89, T-ACC-03 1 280 px ${scheme === "dark" ? "foncé" : "clair"}, texte doublé : les filtres de la Carte se lisent en entier, sans défilement`, r.n === 3 && !r.defile && r.coupes.length === 0, JSON.stringify(r));
  await ctx.close();
}

// CT-86 : texte doublé à 320 × 568, Carte et Météo : la carte s'allonge et la page défile (sinon aucun spot ne tient), mais les boutons (position,
// zoom, vue d'ensemble) restent au premier écran, au-dessus de la barre d'onglets, dans les deux thèmes ; des pastilles restent visibles au premier écran.
for (const scheme of ["light", "dark"]) {
  const { ctx, page } = await ouvrir({ vue: { width: 320, height: 568 }, scheme, grand: true });
  for (const e of ["#carte", "#meteo"]) {
    await aller(page, e); await page.waitForTimeout(600); await page.evaluate(() => scrollTo(0, 0));
    const r = await page.evaluate(() => { const nav = document.querySelector(".navwrap").getBoundingClientRect().top, b = (q) => document.querySelector(q)?.getBoundingClientRect();
      const boutons = ['[aria-label="Zoomer"]', '[aria-label="Dézoomer"]', '[aria-label="Vue d\'ensemble"]'].map(b), haut = b(".top6");
      return { nav, boutons: boutons.map((x) => x && [Math.round(x.top), Math.round(x.bottom)]), vus: boutons.every((x) => !!x && x.top >= (haut?.bottom ?? 0) - 1 && x.bottom <= nav + 1), pastilles: [...document.querySelectorAll(".mk6 .ring")].filter((x) => { const q = x.getBoundingClientRect(); return q.top >= (haut?.bottom ?? 0) && q.bottom <= nav; }).length }; });
    t(`CT-86, T-ACC-03 320 px ${e} ${scheme === "dark" ? "foncé" : "clair"}, texte doublé : zoom, dézoom et vue d'ensemble au premier écran, au-dessus de la barre d'onglets ; des pastilles visibles`, r.vus && r.pastilles > 0, JSON.stringify(r));
  }
  await ctx.close();
}

/** T-ACC-03 : textes coupés, hors de l'écran ou hors de leur cadre sur l'écran affiché ; débord de la page ; taille du corps. */
function mesurerTexte() { const W = innerWidth, l = [];
  // Une région qui défile à l'horizontale (tableau large de la fiche de zone BATEAU, WCAG 1.4.10 : un tableau peut défiler) : son texte hors de l'écran s'atteint en la faisant défiler.
  const dansUnDefilement = (/** @type {Element} */ x) => { for (let a = x.parentElement; a && a !== document.body; a = a.parentElement) { const o = getComputedStyle(a).overflowX; if ((o === "auto" || o === "scroll") && a.scrollWidth > a.clientWidth + 1 && a.getBoundingClientRect().right <= W + 2) return true; } return false; };
      const lus = document.createTreeWalker(document.querySelector("#app"), NodeFilter.SHOW_TEXT);
      for (let n = lus.nextNode(); n; n = lus.nextNode()) { const x = n.parentElement, dit = n.textContent.trim().slice(0, 30); if (!x || !dit || x.closest(".vh, .leaflet-v3, [inert], .mk6, svg, .cmp, select, .navwrap") || getComputedStyle(x).visibility === "hidden") continue;
        const g = document.createRange(); g.selectNodeContents(n); const b = g.getBoundingClientRect(); if (b.width < 2) continue;
        const c = x.closest(".pop6, .panel6, .badge, .card, .btn, .chip, .rule6, .legend6, .heroc6, .rc-body, .res6 li")?.getBoundingClientRect(); if (c && (b.right > c.right + 2 || b.left < c.left - 2)) l.push(`sort de son cadre : ${dit}`);
        const q = x.closest(".pop6, .panel6"), y = q && x.closest(".btn"); if (y && y.getBoundingClientRect().bottom > document.querySelector(".mapwrap6").getBoundingClientRect().bottom) l.push(`hors de la carte : ${dit}`); }
      const at = document.querySelector(".page-carte .attrib")?.getBoundingClientRect(); if (W >= 1024 && at && at.width > 0 && (at.bottom > innerHeight + 1 || at.top < 0)) l.push("attribution du fond hors de l'écran"); // ordinateur : la carte tient à l'écran (CT-56)
      const nom = document.querySelector(".hdr6 .word6"), mode = document.querySelector(".hdr6 .mode6"); if (nom && mode && nom.getBoundingClientRect().width > 0 && nom.getBoundingClientRect().right > mode.getBoundingClientRect().left) l.push("SPUMY caché sous la bascule");
      for (const x of document.querySelectorAll("main :is(p, li, h1, h2, h3, b, span, a, button, label, summary, th, td), .hdr6 a")) {
        const c = getComputedStyle(x), b = x.getBoundingClientRect(), dit = x.textContent.trim().slice(0, 30);
        if (b.width < 2 || c.visibility === "hidden" || !dit || x.closest(".vh, .leaflet-v3, [aria-hidden='true'], [inert], .mk6, .vh-focus, svg")) continue;
        if (!x.matches(".brand6") && (c.overflowY === "hidden" || c.overflowY === "clip") && x.scrollHeight > x.clientHeight + 4 || !x.matches(".brand6") && (c.overflowX === "hidden" || c.overflowX === "clip") && x.scrollWidth > x.clientWidth + 4) l.push(`coupé : ${dit}`);
        if (!x.closest(".chips6, [style*='overflow'], .cmp") && !dansUnDefilement(x) && (b.right > W + 2 || b.left < -2)) l.push(`hors de l'écran : ${dit}`);
      }
      return { l, w: document.documentElement.scrollWidth - W, corps: parseFloat(getComputedStyle(document.body).fontSize) };
}

// T-ACC-03 : espacement du texte (WCAG 1.4.12) et texte à 200 % (1.4.4) : aucun texte coupé, aucune fonction perdue. Le texte est réellement
// doublé par le réglage de taille du navigateur (Page.setFontSizes), comme le fait la personne (CT-19) : rétrécir l'écran n'agrandit rien.
for (const [nom, vue, grand, scheme] of [["espacement 1.4.12", { width: 390, height: 844 }, false], ["texte à 200 %, 390 px", { width: 390, height: 844 }, true], ["texte à 200 %, 320 px", { width: 320, height: 568 }, true], ["texte à 200 %, 1 280 px", { width: 1280, height: 800 }, true], ["texte à 200 %, 1 280 px, foncé", { width: 1280, height: 800 }, true, "dark"]]) { // 1 280 px : la page défilait de 628 px (CT-56)
  const { ctx, page, fiche } = await ouvrir({ vue, csp: false, grand, scheme });
  if (!grand) await page.addStyleTag({ content: "* { line-height: 1.5 !important; letter-spacing: .12em !important; word-spacing: .16em !important; } p { margin-bottom: 2em !important; }" });
  const ko = [], tailles = [];
  // Le nom de la marque est un logo : sans place, il disparaît en entier (il reste dans le nom du lien) ; à moitié sous la bascule, c'est un défaut.
  // Bulle de la Carte et panneau de la Météo ouverts, toutes les rubriques dépliées : c'est là que le texte sortait de son cadre (CT-38).
  for (const e of [...ecrans(fiche), `#carte=${fiche.split("=")[1]}`, "#meteo panneau"]) {
    await aller(page, e.split(" ")[0]); if (/=/.test(e) && /carte/.test(e)) await page.waitForSelector(".pop6 .btn", { timeout: 8000 });
    if (/panneau/.test(e)) { for (let k = 0; k < 4 && !(await page.$(".panel6")); k++) { await page.evaluate(() => /** @type {HTMLElement} */ (document.querySelector(".liste-v3 .ring, .mk6 .ring[data-spot]") ?? document.querySelector(".mk6 .ring")).click()); await page.waitForTimeout(700); } await page.waitForSelector(".panel6", { timeout: 8000 }); }
    await page.evaluate(() => { for (const d of document.querySelectorAll("main details")) d.setAttribute("open", ""); }); await page.waitForTimeout(150);
    const r = await page.evaluate(mesurerTexte);
    tailles.push(r.corps); if (r.l.length || r.w > 1) ko.push(`${e} (+${r.w}) ${r.l.slice(0, 3).join(", ")}`);
  }
  t(`T-ACC-03, AC-UX-11 ${nom} : aucun texte coupé, hors de l'écran ou hors de son cadre sur les ${tailles.length} écrans, bulle et panneau ouverts compris`, ko.length === 0 && (!grand || tailles.every((x) => x >= 32)), `${tailles.join()} ${ko.join(" || ")}`.slice(0, 700));
  if (grand) { await aller(page, "#home"); t(`T-ACC-08, AC-UX-11 ${nom} : slogan entier, « 7 jours » et chaque onglet atteints`, await page.evaluate(() => { const v = (e) => { const b = e?.getBoundingClientRect(); return !!b && b.width > 0 && b.left >= 0 && b.right <= innerWidth; }; return v(document.querySelector(".slogan6 .o")) && [...document.querySelectorAll(".days6 .chip6")].every(v) && [...document.querySelectorAll(".modecard6")].every(v); })); }
  await ctx.close();
}

// T-ACC-02 : ordinateur, retour au clavier vers la barre du haut : la bande resserrée s'efface aussitôt, sans attendre son repli.
{
  const { ctx, page } = await ouvrir({ vue: { width: 1280, height: 800 }, reduit: true });
  await page.keyboard.press("Tab"); await page.evaluate(() => scrollTo(0, 1200)); await page.waitForSelector(".hbar6.on"); // dernier geste au clavier : le focus posé ensuite est « visible » dans tous les navigateurs
  const r = await page.evaluate(() => { const h = document.querySelector(".hbar6"), avant = getComputedStyle(h).visibility; /** @type {HTMLElement} */ (document.querySelector(".navwrap a:last-child")).focus(); return { avant, on: h.classList.contains("on"), apres: getComputedStyle(h).visibility }; });
  t("T-ACC-02 1280 px : l'onglet au clavier n'est jamais couvert par la bande resserrée", r.avant === "visible" && r.on && r.apres === "hidden", JSON.stringify(r));
  await ctx.close();
}

// T-ACC-06 : annonces role=status après un changement de position, de jour ou de filtre ; mots anglais balisés.
{
  const { ctx, page } = await ouvrir({});
  const dit = () => page.evaluate(() => [...document.querySelectorAll('[role="status"], [aria-live="polite"]')].map((x) => x.textContent.trim()).filter(Boolean).join(" | "));
  t("T-ACC-06 : changement de position annoncé", /Position : Ma position\. Liste mise à jour/.test(await dit()), (await dit()).slice(0, 200));
  await page.click(".days6 .chip6:nth-child(2)"); await page.waitForTimeout(600); t("T-ACC-06 : changement de jour annoncé", /Demain/.test(await dit()), (await dit()).slice(0, 200));
  await aller(page, "#carte"); await page.click(".chip6:nth-child(2)"); await page.waitForTimeout(300); t("T-ACC-06 : changement de filtre annoncé, avec sa règle", /Favorables : /.test(await dit()), (await dit()).slice(0, 200));
  const en = await page.evaluate(() => [...document.querySelectorAll("a, b, span, p")].filter((x) => x.children.length === 0 && /^(Shore|Offshore|Read the sea\.|Fish the moment\.)$/.test(x.textContent.trim()) && !x.closest('[lang="en"]')).length);
  await aller(page, "#home"); const en2 = await page.evaluate(() => [...document.querySelectorAll("a, b, span, p")].filter((x) => x.children.length === 0 && /^(Shore|Offshore|Read the sea\.|Fish the moment\.)$/.test(x.textContent.trim()) && !x.closest('[lang="en"]')).length);
  t("T-ACC-06 : slogan et noms de mode balisés lang=en", en === 0 && en2 === 0);
  await ctx.close();
}

// T-VIS-02, UX-07, AC-UX-07 : au chargement, des squelettes sans chiffre ni statut ; aucun « à vérifier » provisoire.
for (const scheme of ["light", "dark"]) {
  const x = await contexte(browser, origine, { scheme, retardMs: 6000 }); await x.page.goto(BASE); await geolocaliser(x.page); await x.page.waitForTimeout(700);
  const lire = () => x.page.evaluate(() => ({ t: document.querySelector("main")?.innerText ?? "", a: [...document.querySelectorAll("main [aria-label]")].map((e) => e.getAttribute("aria-label")).join(" "), sk: document.querySelectorAll(".skel").length, rings: document.querySelectorAll(".mk6 .ring").length }));
  const PROV = /\d+\/100|à vérifier|non vérifié|non recommandé|aucun spot vérifié|aucune alerte|très bon|excellent|score|Favorabilité : \d/i;
  for (const e of ["#home", "#carte", "#meteo"]) {
    await x.page.evaluate((h) => { location.hash = h; }, e); await x.page.waitForTimeout(500); const r = await lire();
    t(`T-VIS-02, UX-07, AC-UX-07 ${e} ${scheme} : pendant le chargement, ni chiffre ni statut provisoire`, !PROV.test(`${r.t} ${r.a}`.replace(/Favorables\s*: [^]*?danger ».|Légende/g, "")) && r.rings === 0 && (e !== "#home" || r.sk > 0), `${(`${r.t} ${r.a}`.match(PROV) ?? [""])[0]} ; squelettes ${r.sk} ; pastilles ${r.rings}`);
  }
  await x.ctx.close();
}

// T-NAV-01 : barre de 4 onglets visibles, glissée au doigt, onglet actif toujours visible.
{
  const { ctx, page } = await ouvrir({});
  const etat = () => page.evaluate(() => { const n = document.querySelector(".nav"), W = n.getBoundingClientRect(); return { vis: [...n.querySelectorAll("a")].filter((a) => { const b = a.getBoundingClientRect(); return b.left >= W.left - 1 && b.right <= W.right + 1; }).map((a) => a.textContent), actif: (() => { const b = n.querySelector('[aria-current="page"]').getBoundingClientRect(); return b.left >= W.left - 1 && b.right <= W.right + 1; })() }; });
  const a = await etat(); await page.evaluate(() => { const n = document.querySelector(".nav"); n.scrollTo({ left: n.scrollWidth }); }); await page.waitForTimeout(400); const b = await etat();
  await aller(page, "#grammage"); const c = await etat();
  t("T-NAV-01 : 4 onglets visibles ; glisser montre les autres ; l'onglet actif reste visible", a.vis.join() === "Home,Carte,Météo,Profil" && b.vis.includes("Journal") && b.vis.length === 4 && c.actif, JSON.stringify([a, b, c]));
  await ctx.close();
}
// CT-69 : à l'ordinateur, ouvrir la légende (souris ou clavier) ne fait pas descendre la page ; en-tête, recherche et filtres restent à l'écran,
// en clair et en foncé. La marge basse de défilement (barre d'onglets du bas) ne vaut que sur téléphone.
for (const scheme of ["light", "dark"]) {
  const { ctx, page } = await ouvrir({ vue: { width: 1280, height: 800 }, scheme }), rel = [];
  for (const facon of ["souris", "clavier"]) {
    await aller(page, "#carte"); await page.evaluate(() => scrollTo(0, 0));
    if (facon === "souris") await page.click(".lg-btn"); else { await page.focus(".lg-btn"); await page.keyboard.press("Enter"); }
    await page.waitForSelector(".lg-body"); await page.waitForTimeout(300);
    const m = await page.evaluate(() => ({ y: Math.round(scrollY), hdr: Math.round(document.querySelector(".hdr6")?.getBoundingClientRect().top ?? -1) }));
    if (m.y !== 0 || m.hdr < 0) rel.push(`${facon} : page descendue de ${m.y} px, en-tête à ${m.hdr} px`);
    await page.keyboard.press("Escape");
  }
  t(`CT-69 1280 px ${scheme === "dark" ? "foncé" : "clair"} : ouvrir la légende à la souris ou au clavier laisse la page en place`, rel.length === 0, rel.join(" ; ")); await ctx.close();
}
// CT-70 : heures de la courbe de marée de la fiche (PM, BM, graduations) lisibles comme le texte : 12 px au moins, et elles doublent avec le
// texte (0,75 fois la taille du corps), sans se chevaucher ni sortir du dessin ; 320 px, clair et foncé, texte normal et à 200 %.
for (const [scheme, grand] of [["light", false], ["dark", true], ["light", true], ["dark", false]]) {
  const { ctx, page, fiche } = await ouvrir({ vue: { width: 320, height: 568 }, scheme, csp: false, grand }); await aller(page, fiche); await page.waitForSelector(".courbe6 svg text");
  const m = await page.evaluate(() => { const svg = /** @type {SVGSVGElement} */ (document.querySelector(".courbe6 svg")), k = svg.getScreenCTM()?.a ?? 0, cadre = svg.getBoundingClientRect(), corps = parseFloat(getComputedStyle(document.body).fontSize);
    const t = [...svg.querySelectorAll("text")].map((x) => ({ txt: x.textContent, px: parseFloat(getComputedStyle(x).fontSize) * k, b: x.getBoundingClientRect() })), ko = [];
    for (const a of t) { if (a.px < Math.max(12, 0.75 * corps) - 0.2) ko.push(`${a.txt} ${a.px.toFixed(1)} px (corps ${corps})`); if (a.b.left < cadre.left - 1 || a.b.right > cadre.right + 1 || a.b.top < cadre.top - 1 || a.b.bottom > cadre.bottom + 1) ko.push(`${a.txt} hors du dessin`);
      for (const c of t) if (c !== a && a.b.left < c.b.right && c.b.left < a.b.right && a.b.top < c.b.bottom && c.b.top < a.b.bottom) ko.push(`${a.txt} chevauche ${c.txt}`); }
    return { n: t.length, ko: [...new Set(ko)] }; });
  t(`CT-70 320 px ${scheme === "dark" ? "foncé" : "clair"}${grand ? ", texte à 200 %" : ""} : heures de la courbe de marée lisibles, qui grandissent avec le texte, sans chevauchement`, m.n >= 5 && m.ko.length === 0, `${m.n} textes ; ${m.ko.slice(0, 6).join(" ; ")}`); await ctx.close();
}
await browser.close(); s.close();
console.log(`[acces-v3] ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
