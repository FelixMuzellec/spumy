// Phase 10 V3 — budgets de vitesse (T-PERF-01 à T-PERF-06, QA-01, K-21 à K-23, CR-14, PT9-20) sur l'application BORD construite.
// Laboratoire : Chromium, processeur ralenti 4 fois, 1,6 Mbit/s descendant, 750 kbit/s montant, 150 ms d'aller-retour (méthode
// de scripts/mesure-perf.mjs, « téléphone moyen en 4G lente » de Lighthouse), cache vide, médiane de 3 passages. Mesures
// approchées (PT9-18) : elles ne remplacent pas un vrai téléphone. Aucun budget n'est tenu en baissant une image (PF-43).
// En-tête de cache : celui de GitHub Pages (max-age=600), où l'application est publiée. Avec « no-store », le Chromium de la CI
// rechargeait la photo du préchargement (534 Ko comptés au lieu de 337, 16 déc. 2026) ; un fichier demandé deux fois est nommé.
// Usage : node scripts/build-bord-v3.mjs && node tests/perf-v3.mjs
import fs from "node:fs";
import { noter } from "./controles.mjs";
import { chromium } from "playwright";
import { contexte, geolocaliser, positionner, servir, TUILE } from "./simulation-v3.mjs";
import { MAINTENANT } from "./heure-v3.mjs";

let pass = 0, fail = 0;
const t = (nom, ok, detail = "") => { noter(nom, ok); if (ok) pass++; else { fail++; console.log(`✗ ${nom}${detail ? ` — ${detail}` : ""}`); } };
const { s, origine } = servir("max-age=600"), browser = await chromium.launch(), med = (l) => [...l].sort((a, b) => a - b)[Math.floor(l.length / 2)];
// Heure fixée par `Date` seul (`horloge: "date"`, CT-110) : l'horloge simulée de Playwright efface les mesures d'affichage du navigateur (FCP) ; la page montre la même journée à chaque passage.
const OBS = () => { window.__p = { lcp: 0, cls: 0, longs: [], el: "" }; new PerformanceObserver((l) => { for (const e of l.getEntries()) { window.__p.lcp = e.startTime; window.__p.el = e.element?.className || e.element?.tagName || ""; } }).observe({ type: "largest-contentful-paint", buffered: true });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) { window.__p.cls += e.value; } }).observe({ type: "layout-shift", buffered: true });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__p.longs.push([e.startTime, e.duration]); }).observe({ type: "longtask", buffered: true }); };
async function passage(hash, o = {}) {
  const x = await contexte(browser, origine, { dpr: 2, horloge: "date", ...o }); await x.page.addInitScript(OBS);
  const cdp = await x.ctx.newCDPSession(x.page); await cdp.send("Network.enable"); let octets = 0; const gros = {}, deux = [];
  const qui = {}, toutes = {}; cdp.on("Network.requestWillBeSent", (e) => { const k = e.request.url.replace(origine, ""); (toutes[k] ??= []).push(`${Math.round(e.timestamp * 1000) % 1e6} ms ${e.initiator.type} ${(e.initiator.stack?.callFrames ?? []).slice(0, 2).map((c) => `${c.functionName || "?"}@${c.url.split("/").pop()}`).join("<")} ${e.request.initialPriority}${e.redirectResponse ? " redirection" : ""} ${e.request.headers?.["Cache-Control"] ?? ""}`); qui[k] = `${e.initiator.type} ${e.initiator.url ?? e.initiator.stack?.callFrames?.slice(0, 3).map((c) => `${c.functionName || "?"}@${c.url.split("/").pop()}:${c.columnNumber}`).join(" < ") ?? ""} (document ${e.documentURL.split("/").pop()}, ${e.request.initialPriority})`; });
  const url = {}; cdp.on("Network.responseReceived", (e) => { url[e.requestId] = e.response.url; }); cdp.on("Network.loadingFinished", (e) => { const u = url[e.requestId] ?? ""; if (u.startsWith(origine)) { octets += e.encodedDataLength; if (u.replace(origine, "") in gros) deux.push(u.replace(origine, "")); gros[u.replace(origine, "")] = Math.round(e.encodedDataLength / 1024); } });
  await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 0.75e6 / 8 }); await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await x.page.goto(`${origine}/bord-v3/index.html${hash}`, { waitUntil: "load" }); await x.page.waitForTimeout(3000);
  const m = await x.page.evaluate(() => { const f = performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? Infinity; return { heure: Date.now(), fcp: f, lcp: window.__p.lcp, el: window.__p.el, cls: window.__p.cls, tbt: window.__p.longs.filter(([d]) => d >= f).reduce((a, [, l]) => a + Math.max(0, l - 50), 0) }; });
  return { ...x, cdp, m, octets: () => octets, gros, deux, qui, toutes, etat: await x.page.evaluate(() => `écran ${document.documentElement.dataset.ecran}, adresse ${location.hash}, entrée ${performance.getEntriesByType("resource").filter((e) => /avif|webp/.test(e.name)).map((e) => `${e.name.split("/").pop()} ${e.initiatorType} ${Math.round(e.startTime)}`).join(" ; ")}`) };
}
{
  const r = [], deux = []; let gros = {};
  const ordre = /** @type {{ photo: number | null, moteur: number | null, commune: boolean }[]} */ ([]); // calcul des notes après la photo, position prise à l'ouverture
  const demandes = []; // CT-109 : chaque demande d'un fichier reçu deux fois, avec son origine et sa priorité, pour en nommer la cause en CI
  for (let i = 0; i < 3; i++) { const p = await passage(""); r.push({ ...p.m, ko: p.octets() / 1024 }); gros = p.gros; deux.push(...p.deux); for (const k of new Set(p.deux.map((u) => u.replace(origine, "")))) demandes.push(`${k.split("/").pop()} : ${(p.toutes[k] ?? []).join(" | ")}`);
    ordre.push(await p.page.evaluate(() => { const e = performance.getEntriesByType("resource"), ph = e.find((x) => /\.avif/.test(x.name)), mo = e.find((x) => /\/ecrans\/moteur-/.test(x.name)), co = e.some((x) => /reverse/.test(x.name)); return { photo: ph ? Math.round(ph.responseEnd) : null, moteur: mo ? Math.round(mo.startTime) : null, commune: co }; })); await p.ctx.close(); }
  const v = Object.fromEntries(["fcp", "lcp", "cls", "tbt", "ko"].map((k) => [k, med(r.map((x) => x[k]))]));
  console.log(`[perf-v3] Home, premier écran : FCP ${Math.round(v.fcp)} ms, LCP ${Math.round(v.lcp)} ms (${r[0].el}), CLS ${v.cls.toFixed(3)}, blocage ${Math.round(v.tbt)} ms, ${Math.round(v.ko)} Ko`);
  t("CT-110 : heure du passage fixée dans la page (Date seul décalé) sans effacer les mesures d'affichage du navigateur", r.every((x) => Math.abs(x.heure - MAINTENANT) < 10 * 6e4 && Number.isFinite(x.fcp) && x.lcp > 0), r.map((x) => `${new Date(x.heure).toISOString()} FCP ${Math.round(x.fcp)}`).join(", "));
  t("T-PERF-01 : plus grand affichage (LCP) ≤ 2,5 s", v.lcp > 0 && v.lcp <= 2500, `${Math.round(v.lcp)} ms`);
  t("T-PERF-01 : sur Home, position prise à l'ouverture (nom de la commune demandé), le calcul des notes est demandé après la photo d'en-tête", ordre.length === 3 && ordre.every((x) => x.commune && x.photo != null && x.moteur != null && x.moteur >= x.photo), JSON.stringify(ordre));
  t("T-PERF-02 : premier affichage ≤ 1,5 s", v.fcp <= 1500, `${Math.round(v.fcp)} ms`);
  t("T-PERF-03 : décalage de mise en page ≤ 0,1 au premier écran", v.cls <= 0.1, v.cls.toFixed(3));
  t("T-PERF-04 : temps de blocage ≤ 200 ms au premier écran", v.tbt <= 200, `${Math.round(v.tbt)} ms`);
  t("T-PERF-05 : aucun fichier téléchargé deux fois au premier écran", deux.length === 0, `${[...new Set(deux)].join(", ")} ; ${demandes.join(" ; ")}`);
  t("T-PERF-05 : premier écran ≤ 500 Ko compressés, polices comprises", v.ko <= 500, `${Math.round(v.ko)} Ko : ${Object.entries(gros).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([k, n]) => `${k} ${n}`).join(", ")}`);
}
// La fiche ouverte à son adresse ne charge pas la bibliothèque de carte (52 Ko compressés) avant son premier affichage : marge du budget (CT-74).
{
  const page0 = fs.readFileSync(new URL("../bord-v3/index.html", import.meta.url), "utf8"), l = JSON.parse(/data-ecrans='([^']*)'/.exec(page0)?.[1] ?? "{}");
  const avec = ["spot", "comparer"].flatMap((e) => (l[e] ?? []).filter((f) => /leaflet/i.test(fs.readFileSync(new URL(`../bord-v3/${f}`, import.meta.url), "utf8"))));
  t("T-PERF-01, K-22 : Fiche et comparaison : aucun fichier de leur premier affichage ne contient Leaflet (CT-74)", (l.spot ?? []).length > 0 && avec.length === 0, avec.join(", "));
}
// Calcul des notes (moteur.js) hors du premier écran de Home (Félix, 30 déc. 2026 : « Maintenant, puis clôture ») : ni l'application ni ce
// qu'elle lit d'avance ne le contiennent ; il est lu d'avance avec chaque autre écran, qui l'attend pour s'afficher (T-PERF-01).
{
  const page0 = fs.readFileSync(new URL("../bord-v3/index.html", import.meta.url), "utf8"), l = JSON.parse(/data-ecrans='([^']*)'/.exec(page0)?.[1] ?? "{}");
  const premiers = ["app.js", ...[...page0.matchAll(/<link rel="modulepreload" href="([^"]+)"/g)].map((m) => m[1])], lire = (/** @type {string} */ f) => fs.readFileSync(new URL(`../bord-v3/${f}`, import.meta.url), "utf8");
  const regle = "ressac et rochers glissants"; // texte d'une règle de sécurité du moteur (src/bord/v3/securite.js)
  const avec = premiers.filter((f) => lire(f).includes(regle)), BAT = new Set(["bateau", "bateau-meteo", "bateau-carte", "zone"]), sans = Object.entries(l).filter(([e]) => !BAT.has(e)).filter(([, fs0]) => !fs0.some((f) => /^ecrans\/moteur-/.test(f)) || !fs0.some((f) => lire(f).includes(regle))).map(([e]) => e);
  t("T-PERF-01 : le calcul des notes n'est pas lu au premier écran de Home, et il est lu d'avance avec chaque autre écran", premiers.length > 3 && avec.length === 0 && sans.length === 0, `premier écran : ${avec.join(", ")} ; écrans sans lui : ${sans.join(", ")}`);
  // Écrans du mode BATEAU (P12-B15) : le calcul des notes du BORD n'est pas lu d'avance avec eux (ils ne l'attendent pas ; aucun mélange des règles, BAT-08).
  const batAvec = [...BAT].filter((e) => !l[e] || l[e].some((f) => /^ecrans\/moteur-/.test(f) || lire(f).includes(regle)));
  t("P12-B15, BAT-08 : les quatre écrans BATEAU ont leurs morceaux lus d'avance, sans le calcul des notes du BORD", batAvec.length === 0, batAvec.join(", "));
}
// Les autres écrans du BORD (07 § 4 ter : Home, Carte, Météo, Fiche, Journal ; CT-23), ouverts à leur adresse, cache vide : mêmes seuils, médiane de 3.
// Carte et Météo ouvertes avec la position prise à l'ouverture (P11-POS) : leur fond de carte attend le calcul des spots, pour n'être chargé qu'une fois ;
// objectif de 4 s pour leur plus grand affichage (Félix, 28 déc. 2026, 21 h 47 : « Objectif à 4 s »). Sans position (permission jamais donnée), 2,5 s.
// Logo d'en-tête (15 Ko) : jamais le plus grand affichage ; il cède la bande passante aux fichiers de l'écran (Météo sans position à 2 524 ms en CI
// le 1er janv. 2027, phase 12, session 6 ; environ 80 ms gagnés ici), sans baisser sa définition (PF-43 : 128 et 256 px gardés).
{ const h = fs.readFileSync(new URL("../bord-v3/index.html", import.meta.url), "utf8").replace(/\\"/g, '"').replace(/\\u003c/g, "<"), logos = h.match(/<img[^>]*spumy-symbole-[^>]*>/g) ?? [];
  t("T-PERF-01 : le logo d'en-tête des coquilles est demandé en priorité basse, à sa définition (128 et 256 px)", logos.length >= 3 && logos.every((x) => /fetchpriority="low"/.test(x) && /symbole-128\.webp 128w/.test(x) && /symbole-256\.webp 256w/.test(x)), `${logos.length} logos`); }
const LCP_MAX = (/** @type {string} */ nom) => (/^(Carte|Météo)$/.test(nom) ? 4000 : 2500);
for (const [nom, hash, o] of /** @type {[string, string, any][]} */ ([["Carte", "#carte", {}], ["Météo", "#meteo", {}], ["Carte sans position", "#carte", { sansPermission: true }], ["Météo sans position", "#meteo", { sansPermission: true }], ["Fiche", "#spot=goury", {}], ["Journal", "#journal", {}]])) {
  const r = []; for (let i = 0; i < 3; i++) { const p = await passage(hash, o); r.push({ ...p.m, ko: p.octets() / 1024, gros: p.gros, qui: p.qui, etat: p.etat }); await p.ctx.close(); }
  const v = Object.fromEntries(["fcp", "lcp", "cls", "tbt", "ko"].map((k) => [k, med(r.map((x) => x[k]))]));
  console.log(`[perf-v3] ${nom} : FCP ${Math.round(v.fcp)} ms, LCP ${Math.round(v.lcp)} ms (${r[0].el}), CLS ${v.cls.toFixed(3)}, blocage ${Math.round(v.tbt)} ms, ${Math.round(v.ko)} Ko (${r.map((x) => Math.round(x.ko)).join(", ")}) : ${Object.entries(r.reduce((x, y) => (y.ko > x.ko ? y : x)).gros).sort((x, y) => y[1] - x[1]).slice(0, 8).map(([k, n]) => `${k.split("/").pop()} ${n}`).join(", ")}`);
  // Photo de Home jamais demandée ailleurs (CT-52) : ni reçue pendant la mesure, ni lisible d'avance dans la page (aucune balise d'image).
  const page0 = fs.readFileSync(new URL("../bord-v3/index.html", import.meta.url), "utf8"), photo = /([\w-]+)-\d+\.avif/.exec(/data-photo='([^']*)'/.exec(page0)?.[1] ?? "")?.[1] ?? "", lisible = /<(?:img|source|picture|template)[\s>]/i.test(page0);
  t(`T-PERF-05 ${nom} : la photo de Home n'est pas demandée`, photo.length > 3 && !lisible && r.every((x) => !Object.keys(x.gros).some((k) => k.includes(photo))), r.flatMap((x) => Object.entries(x.qui).filter(([k]) => k.includes(photo)).map(([k, q]) => `${k.split("/").pop()} demandée par ${q} ; ${x.etat}`)).join(" | "));
  t(`T-PERF-01 ${nom} : plus grand affichage (LCP) ≤ ${LCP_MAX(nom) / 1000} s`.replace(".", ","), v.lcp > 0 && v.lcp <= LCP_MAX(nom), `${Math.round(v.lcp)} ms`);
  t(`T-PERF-02 ${nom} : premier affichage ≤ 1,5 s`, v.fcp <= 1500, `${Math.round(v.fcp)} ms`);
  t(`T-PERF-03 ${nom} : décalage de mise en page ≤ 0,1`, v.cls <= 0.1, v.cls.toFixed(3));
  t(`T-PERF-04 ${nom} : temps de blocage ≤ 200 ms`, v.tbt <= 200, `${Math.round(v.tbt)} ms`);
}
{
  // La journée calculée (position choisie), puis la Carte : décalage, blocage, tuiles.
  const x = await passage("");
  await x.page.evaluate(() => { window.__p.cls = 0; window.__p.longs = []; });
  await x.ctx.grantPermissions(["geolocation"]); await positionner(x.page); await x.page.waitForSelector("article.rc", { timeout: 40000 }); await x.page.waitForTimeout(2500);
  const a = await x.page.evaluate(() => ({ cls: window.__p.cls, tbt: window.__p.longs.reduce((s, [, l]) => s + Math.max(0, l - 50), 0), max: Math.max(0, ...window.__p.longs.map(([, l]) => l)), n: window.__p.longs.length }));
  console.log(`[perf-v3] Home, journée calculée : CLS ${a.cls.toFixed(3)}, blocage cumulé ${Math.round(a.tbt)} ms en ${a.n} tâches, la plus longue ${Math.round(a.max)} ms`);
  t("T-PERF-03 : décalage de mise en page ≤ 0,1 quand la journée arrive", a.cls <= 0.1, a.cls.toFixed(3));
  t("T-PERF-04 : blocage cumulé ≤ 200 ms du choix de la position à la journée affichée (CT-40)", a.tbt <= 200, `${Math.round(a.tbt)} ms`);
  t("T-PERF-04 : aucune tâche de plus de 200 ms quand la journée arrive (réactivité, K-22)", a.max <= 200, `${Math.round(a.max)} ms`);
  const avant = x.demandes.length; await x.page.evaluate(() => { location.hash = "#carte"; window.__ring = 0; const i = setInterval(() => { if (document.querySelector(".mk6 .ring")) { window.__ring = performance.now(); clearInterval(i); } }, 5); });
  await x.page.waitForSelector(".mk6 .ring", { timeout: 20000 }); await x.page.waitForTimeout(3500);
  const tu = x.demandes.slice(avant).filter((u) => /wmts/.test(u));
  // Ici le nombre de tuiles ; leur poids réel est mesuré contre le vrai Plan IGN par tests/contrat-ign.mjs (CI), jamais supposé (CT-23).
  t("T-PERF-05 : Carte, premier affichage : 16 tuiles au plus", tu.length > 0 && tu.length <= 16, `${tu.length} tuiles (simulées, ${TUILE.length} octets)`);
  // Carte et Météo avec une position, donc avec leurs pastilles : même budget que sans position (CT-40).
  for (const [nom, h] of [["Carte", "#carte"], ["Météo", "#meteo"]]) {
    await x.page.evaluate(() => { location.hash = "#home"; }); await x.page.waitForTimeout(800); await x.page.evaluate((y) => { window.__p.cls = 0; window.__p.longs = []; location.hash = y; }, h);
    await x.page.waitForSelector(".mk6 .ring", { timeout: 20000 }); await x.page.waitForTimeout(2500); const m = await x.page.evaluate(() => ({ cls: window.__p.cls, tbt: window.__p.longs.reduce((s, [, l]) => s + Math.max(0, l - 50), 0) }));
    console.log(`[perf-v3] ${nom}, position choisie : CLS ${m.cls.toFixed(3)}, blocage cumulé ${Math.round(m.tbt)} ms`);
    t(`T-PERF-04 ${nom}, position choisie : blocage cumulé ≤ 200 ms (CT-40)`, m.tbt <= 200, `${Math.round(m.tbt)} ms`); t(`T-PERF-03 ${nom}, position choisie : décalage ≤ 0,1 (CT-40)`, m.cls <= 0.1, m.cls.toFixed(3));
  }
  await x.ctx.close();
}
{
  // Photo d'en-tête (T-PERF-06) : taille choisie par srcset, deux fois la largeur affichée, priorité haute pour elle seule.
  for (const [nom, vue, dpr] of [["téléphone", { width: 390, height: 844 }, 2], ["petit téléphone", { width: 320, height: 568 }, 2], ["ordinateur", { width: 1280, height: 800 }, 1]]) {
    const x = await contexte(browser, origine, { vue, dpr, horloge: "date" }); await x.page.goto(`${origine}/bord-v3/index.html`); await positionner(x.page); await x.page.waitForSelector("article.rc img", { timeout: 20000 }); await x.page.waitForTimeout(500);
    const h = await x.page.evaluate(() => { const i = document.querySelector(".heroc6 img"), b = i.getBoundingClientRect(); return { srcset: !!i.srcset, src: i.currentSrc.split("/").pop(), nat: Number(/-(\d+)\.(?:avif|webp)/.exec(i.currentSrc)?.[1]), l: b.width, dim: i.hasAttribute("width") && i.hasAttribute("height"), prio: i.getAttribute("fetchpriority"), autres: [...document.querySelectorAll("img")].filter((y) => y !== i && y.getAttribute("fetchpriority") === "high").length, paresse: i.loading }; });
    t(`T-PERF-06 ${nom} : photo d'en-tête choisie par srcset, au moins ${dpr === 1 ? "la largeur affichée, dans la limite du plus grand fichier" : "2 fois la largeur affichée"}`, h.srcset && h.nat >= Math.min(1600, h.l * dpr), JSON.stringify(h));
    t(`T-PERF-06 ${nom} : dimensions écrites ; priorité haute pour l'image principale seule, jamais paresseuse`, h.dim && h.prio === "high" && h.autres === 0 && h.paresse !== "lazy", JSON.stringify(h));
    await x.ctx.close();
  }
}
// CT-109 : la photo du haut de Home est l'élément de la coquille, gardé par l'application (jamais un second élément qui redemande le fichier,
// ce que le Chromium de la CI faisait : 167 Ko de plus). Clair et foncé, téléphone et ordinateur, position prise à l'ouverture.
for (const [scheme, vue] of /** @type {[string, { width: number, height: number }][]} */ ([["light", { width: 390, height: 844 }], ["dark", { width: 390, height: 844 }], ["light", { width: 1280, height: 800 }], ["dark", { width: 1280, height: 800 }]])) {
  const x = await contexte(browser, origine, { scheme, vue, horloge: "date" }), vues = [];
  x.page.on("request", (q) => { if (/\/assets\/photos\/[\w-]+-\d+\.(avif|webp)$/.test(q.url())) vues.push(q.url().split("/").pop()); });
  await x.page.addInitScript(() => { new MutationObserver((_, o) => { const i = document.querySelector("#app .heroc6 > picture > img"); if (i) { /** @type {any} */ (window).__coq = i; o.disconnect(); /** @type {any} */ (window).__mut = []; new MutationObserver((l) => { for (const m of l) /** @type {any} */ (window).__mut.push(`${/** @type {Element} */ (m.target).tagName} ${m.attributeName}`); }).observe(/** @type {Node} */ (i.parentNode), { attributes: true, subtree: true }); } }).observe(document, { childList: true, subtree: true }); });
  await x.page.goto(`${origine}/bord-v3/index.html`); await x.page.waitForSelector("article.rc", { timeout: 40000 }); await x.page.waitForTimeout(1500);
  const r = await x.page.evaluate(() => { const i = /** @type {HTMLImageElement | null} */ (document.querySelector(".heroc6 img")), b = i?.getBoundingClientRect(), c = i?.closest(".heroc6")?.getBoundingClientRect();
    return { meme: !!i && i === /** @type {any} */ (window).__coq, n: document.querySelectorAll(".heroc6 img").length, vue: !!i && i.complete && i.naturalWidth > 0, couvre: !!b && !!c && Math.abs(b.width - c.width) < 2 && Math.abs(b.height - c.height) < 2, fichier: i?.currentSrc.split("/").pop() ?? "", pret: !!document.querySelector("[data-pret]"), mut: /** @type {any} */ (window).__mut ?? [] }; });
  const tete = vues.filter((f) => f.startsWith(r.fichier.replace(/-\d+\.\w+$/, "-")));
  t(`CT-109 (${scheme === "light" ? "clair" : "foncé"}, ${vue.width} px) : photo du haut de Home gardée de la coquille, demandée une seule fois, affichée et couvrant son cadre, sans nouvelle sélection quand le fichier reçu suffit`, r.pret && r.meme && r.n === 1 && r.vue && r.couvre && tete.length === 1 && r.mut.length === 0, `${JSON.stringify(r)} ; demandes : ${vues.join(", ")}`);
  await x.ctx.close();
}
// P12-B15 : écrans du mode BATEAU (« Sortir aujourd'hui ? », Météo BATEAU, Carte BATEAU, fiche de zone), ouverts à leur adresse, cache vide, marques
// et sortie d'essai de la V2 posées (BATEAU_ESSAI) : mêmes seuils et même méthode que le BORD, médiane de 3, plus grand affichage à 2,5 s partout
// (T-PERF-01 ; l'objectif de 4 s que Félix a donné le 28 déc. 2026 vaut pour la Carte et la Météo du BORD avec position, qui attendent le calcul des spots).
// Premier passage (1er janv. 2027) : l'adresse « #bateau-meteo » était lue « bateau », inconnu, donc Home : photo de Home (167 Ko) et coquille du BORD.
// Chaque mesure compte seulement si l'écran a reçu ses données (jamais un écran vide ou en panne mesuré à sa place).
for (const [nom, hash, sel, lcpMax] of /** @type {[string, string, string, number][]} */ ([["BATEAU, Sortir aujourd'hui ?", "#bateau", ".home-bateau-v3", 2500], ["Météo BATEAU", "#bateau-meteo", ".meteo-bateau-v3", 2500],
  ["Carte BATEAU", "#bateau-carte", ".marque-b6", 2500], ["BATEAU, fiche de zone", "#zone=b-essai01", '.zone-bateau-v3[data-etat="recue"]', 2500]])) {
  const r = []; for (let i = 0; i < 3; i++) { const p = await passage(hash, { bateau: true }); r.push({ ...p.m, ko: p.octets() / 1024, gros: p.gros, pret: !!(await p.page.$(sel)), tiers: p.tiers.length, etat: p.etat }); await p.ctx.close(); }
  const v = Object.fromEntries(["fcp", "lcp", "cls", "tbt", "ko"].map((k) => [k, med(r.map((x) => x[k]))]));
  console.log(`[perf-v3] ${nom} : FCP ${Math.round(v.fcp)} ms, LCP ${Math.round(v.lcp)} ms (${r[0].el}), CLS ${v.cls.toFixed(3)}, blocage ${Math.round(v.tbt)} ms, ${Math.round(v.ko)} Ko`);
  const photo = /([\w-]+)-\d+\.avif/.exec(/data-photo='([^']*)'/.exec(fs.readFileSync(new URL("../bord-v3/index.html", import.meta.url), "utf8"))?.[1] ?? "")?.[1] ?? "";
  t(`T-PERF-05 ${nom} : la photo de Home du BORD n'est pas demandée (P12-B15)`, photo.length > 3 && r.every((x) => !Object.keys(x.gros).some((k) => k.includes(photo))), r.map((x) => Object.keys(x.gros).filter((k) => k.includes(photo)).join(", ")).join(" | "));
  t(`P12-B15, BAT-08 ${nom} : fiches et sources du BORD non lues au premier affichage (jamais avant que la page soit au repos)`, r.every((x) => !Object.keys(x.gros).some((k) => /fiches-moteur\.json|sources\.json|fiches\.json/.test(k))), r.map((x) => Object.keys(x.gros).filter((k) => /fiches|sources/.test(k)).join(", ")).join(" | "));
  t(`P12-B15 ${nom} : écran prêt (données reçues) à chaque passage, aucun tiers non simulé`, r.every((x) => x.pret && x.tiers === 0), r.map((x) => `${x.pret ? "prêt" : "pas prêt"}, ${x.tiers} tiers ; ${x.etat}`).join(" | "));
  t(`T-PERF-01 ${nom} : plus grand affichage (LCP) ≤ ${lcpMax / 1000} s`.replace(".", ","), v.lcp > 0 && v.lcp <= lcpMax, `${Math.round(v.lcp)} ms`);
  t(`T-PERF-02 ${nom} : premier affichage ≤ 1,5 s`, v.fcp <= 1500, `${Math.round(v.fcp)} ms`);
  t(`T-PERF-03 ${nom} : décalage de mise en page ≤ 0,1`, v.cls <= 0.1, v.cls.toFixed(3));
  t(`T-PERF-04 ${nom} : temps de blocage ≤ 200 ms`, v.tbt <= 200, `${Math.round(v.tbt)} ms`);
  t(`T-PERF-05 ${nom} : ≤ 500 Ko compressés, polices comprises`, v.ko <= 500, `${Math.round(v.ko)} Ko : ${Object.entries(r.reduce((x, y) => (y.ko > x.ko ? y : x)).gros).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, n]) => `${k.split("/").pop()} ${n}`).join(", ")}`);
}
await browser.close(); s.close();
console.log(`[perf-v3] ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
