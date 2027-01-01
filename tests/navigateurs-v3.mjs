// Phase 12, P12-X01 (PF-44, K-33 ; T-NAV-01, T-NAV-02, T-NAV-03) — parcours de bout en bout de l'application V3 dans le moteur de navigateur
// choisi : Chromium, WebKit (Safari, iPhone) ou Firefox. Mêmes réponses simulées et même heure fixée que les autres suites (tests/simulation-v3.mjs),
// sans outil propre à Chromium (ni CDP, ni mesure de vitesse). WebKit et Firefox ne s'installent pas sur la machine des sessions (réseau fermé) :
// la CI les juge (partie « navigateurs ») ; ici, Chromium.
// Usage : node scripts/build-bord-v3.mjs && NAVIGATEUR=webkit node tests/navigateurs-v3.mjs   (chromium par défaut ; webkit ; firefox)
import playwright from "playwright";
import { noter } from "./controles.mjs";
import { contexte, positionner, servir } from "./simulation-v3.mjs";

const NAV = process.env.NAVIGATEUR || "chromium";
if (!["chromium", "webkit", "firefox"].includes(NAV)) { console.error(`navigateur inconnu : ${NAV}`); process.exit(2); }
let pass = 0, fail = 0;
const t = (/** @type {string} */ nom, /** @type {boolean} */ ok, detail = "") => { nom = `${nom} [${NAV}]`; noter(nom, ok); if (ok) pass++; else { fail++; console.log(`✗ ${nom}${detail ? ` — ${detail}` : ""}`); } };
const { s, origine } = servir(), browser = await playwright[NAV].launch(), BASE = `${origine}/bord-v3/index.html`;
const aller = async (/** @type {import("playwright").Page} */ page, /** @type {string} */ h, ms = 600) => { await page.evaluate((x) => { location.hash = x; }, h); await page.waitForTimeout(ms); };
const attendre = (/** @type {Promise<unknown>} */ p) => p.then(() => true, () => false);

// 1. Home, fiche, Carte, Météo, Journal, Profil, au téléphone et à l'ordinateur, en clair et en foncé : chaque écran s'affiche, la sécurité est dite.
for (const [nomVue, vue] of /** @type {const} */ ([["téléphone", { width: 390, height: 844 }], ["ordinateur", { width: 1280, height: 800 }]])) for (const scheme of /** @type {const} */ (["light", "dark"])) {
  const nom = `${nomVue}, ${scheme === "light" ? "clair" : "foncé"}`, { ctx, page, erreurs, tiers } = await contexte(browser, origine, { vue, scheme });
  await page.goto(BASE); await positionner(page);
  const cartes = await attendre(page.waitForSelector("article.rc", { timeout: 30000 }));
  t(`Home ${nom} : position lue, spots proposés, thème appliqué`, cartes && await page.evaluate((sc) => document.documentElement.getAttribute("data-theme") === sc, scheme), String(cartes));
  if (cartes) {
    const secu = await page.$eval("article.rc", (a) => !!a.querySelector(".badge, .rc-nv"));
    t(`Home ${nom} : chaque carte dit sa sécurité`, secu);
    const href = await page.$eval("article.rc .rc-name a", (e) => e.getAttribute("href") ?? "");
    await aller(page, href.replace(/^.*#/, ""));
    t(`Fiche ${nom} : « Pourquoi ? » et la sécurité au premier écran`, await attendre(page.waitForSelector(".fiche-v3:not([aria-busy]) >> text=Pourquoi ?", { timeout: 20000 })) && await page.$eval("#contenu .badge", (b) => b.getBoundingClientRect().top < innerHeight).catch(() => false));
    for (const [h, sel] of [["carte", ".carte-v3 .ring"], ["meteo", ".carte-v3 .ring"], ["journal", ".nav a[aria-current=page]"], ["profil", ".nav a[aria-current=page]"]]) {
      await aller(page, h, 400);
      t(`${h[0].toUpperCase() + h.slice(1)} ${nom} : écran affiché`, await attendre(page.waitForSelector(sel, { timeout: 20000 })));
    }
  }
  t(`${nom} : aucune erreur de page, aucun appel à un tiers`, erreurs.length === 0 && tiers.length === 0, [...erreurs, ...tiers].slice(0, 3).join(" | "));
  await ctx.close();
}

// 2. T-NAV-01 : barre de 4 onglets visibles, glissée, onglet actif toujours visible.
{
  const { ctx, page } = await contexte(browser, origine, {}); await page.goto(BASE); await page.waitForSelector(".nav a");
  const etat = () => page.evaluate(() => { const n = /** @type {HTMLElement} */ (document.querySelector(".nav")), W = n.getBoundingClientRect(), dedans = (/** @type {Element} */ a) => { const b = a.getBoundingClientRect(); return b.left >= W.left - 1 && b.right <= W.right + 1; };
    return { vis: [...n.querySelectorAll("a")].filter(dedans).map((a) => a.textContent), actif: dedans(/** @type {Element} */ (n.querySelector('[aria-current="page"]'))) }; });
  const a = await etat(); await page.evaluate(() => { const n = /** @type {HTMLElement} */ (document.querySelector(".nav")); n.scrollTo({ left: n.scrollWidth }); }); await page.waitForTimeout(400); const b = await etat();
  await aller(page, "grammage"); const c = await etat();
  t("T-NAV-01 : 4 onglets visibles ; glisser montre les autres ; l'onglet actif reste visible", a.vis.join() === "Home,Carte,Météo,Profil" && b.vis.includes("Journal") && b.vis.length === 4 && c.actif, JSON.stringify([a, b, c]));
  await ctx.close();
}

// 3. T-NAV-02 : bascule Shore / Offshore ; position gardée au retour ; écrans BATEAU affichés ; aucune donnée d'un mode dans l'autre.
{
  const { ctx, page, erreurs } = await contexte(browser, origine, { bateau: true }); await page.goto(BASE); await positionner(page); await page.waitForSelector("article.rc", { timeout: 30000 });
  const vu = await page.evaluate(() => /Marque d'essai proche/.test(document.body.innerText));
  await page.click('.modes6 a.modecard6:has-text("Offshore")');
  const bat = await attendre(page.waitForSelector(".home-bateau-v3", { timeout: 15000 }));
  t("T-NAV-02 : Offshore ouvre le mode BATEAU, gardé sur l'appareil", bat && await page.evaluate(() => location.hash === "#bateau" && localStorage.getItem("spumy:v3:mode-app") === "bateau"));
  for (const [h, sel] of [["bateau-meteo", ".meteo-bateau-v3"], ["bateau-carte", ".marque-b6"]]) { await aller(page, h, 400); t(`BATEAU, ${h} : écran affiché`, await attendre(page.waitForSelector(sel, { timeout: 20000 }))); }
  await aller(page, "bateau", 400); await page.click('.modes6 a.modecard6:has-text("Shore")');
  t("T-NAV-02 : retour en Shore : spots proposés, position gardée, mode BORD gardé, aucune marque BATEAU montrée au BORD", await attendre(page.waitForSelector("article.rc", { timeout: 20000 })) && /Brest|Ma position/.test(await page.textContent(".place6-f") ?? "") && await page.evaluate(() => localStorage.getItem("spumy:v3:mode-app")) === "bord" && !vu);
  t("T-NAV-02 : aucune erreur de page", erreurs.length === 0, erreurs.slice(0, 3).join(" | "));
  await ctx.close();
}

// 4. T-NAV-03 : les 7 anciennes adresses des guides mènent à l'écran attendu.
{
  const { ctx, page } = await contexte(browser, origine, {});
  const cas = [["pirou", "spots", "Carte"], ["logonna", "synthese", "Home"], ["carantec", "meteo", "Météo"], ["concarneau", "journal", "Journal"], ["crozon", "leurres", "Grammage"], ["plouguerneau", "maree", "Météo"], ["audierne", "synthese", "Home"]];
  const ko = [];
  for (const [g, a, ecran] of cas) {
    await page.goto(`${origine}/bord-v3/guides/${g}.html#${a}`);
    const arrive = await attendre(page.waitForURL(/bord-v3\/index\.html/, { timeout: 8000 })); await page.waitForTimeout(400);
    const actif = await page.$eval('.nav a[aria-current="page"]', (e) => e.textContent).catch(() => null);
    if (!arrive || actif !== ecran) ko.push(`${g}#${a} → ${actif}`);
  }
  t("T-NAV-03 : les anciennes adresses des guides mènent à l'écran attendu", ko.length === 0, ko.join(" ; "));
  await ctx.close();
}

console.log(`[navigateurs-v3] ${NAV} : ${pass}/${pass + fail}`);
await browser.close(); s.close();
process.exit(fail ? 1 : 0);
