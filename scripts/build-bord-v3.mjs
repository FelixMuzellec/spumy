// Phase 10 V3 — construit l'application BORD V3 (src/app/v3) dans bord-v3/, à côté du site actuel, sans y toucher :
// le site publié (index.html, app.js, guides, mode BATEAU) reste celui de la V2 tant que Félix n'a pas décidé la bascule
// (docs/MIGRATION-V3.md). Styles : ceux du prototype validé (V3-028) et les jetons du Design System, plus les seuls
// compléments d'états du document 04 (src/app/v3/app.css). Politique de sécurité en balise : script-src 'self' seulement.
// Usage : node scripts/build-bord-v3.mjs
import { ficheMoteur } from "../src/app/v3/fiche-moteur.js";
import { build } from "esbuild";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const OUT = path.join(root, "bord-v3");
import { CONNAISSANCES_UTILES } from "../src/app/v3/meteo-donnees.js";
import { RELAIS } from "../src/core/meteo/vigilance.js";
export const CONNECT = ["https://api.open-meteo.com", "https://marine-api.open-meteo.com", "https://historical-forecast-api.open-meteo.com", "https://data.geopf.fr", ...(RELAIS ? [new URL(RELAIS).origin] : [])];
export const CSP = ["default-src 'none'", "script-src 'self'", "style-src 'self'", "font-src 'self'", "img-src 'self' data: blob: https://data.geopf.fr https://tile.openstreetmap.org",
  `connect-src 'self' ${CONNECT.join(" ")}`, "manifest-src 'self'", "worker-src 'self'", "base-uri 'none'", "form-action 'none'", "object-src 'none'"].join("; ");

const photos = [...new Set(fs.readdirSync(path.join(root, "assets/photos")).filter((f) => /-720\.webp$/.test(f)).map((f) => f.replace(/-720\.webp$/, "")))]
  .filter((id) => fs.existsSync(path.join(root, "assets/photos", `${id}-1600.webp`))).sort();

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const COMMUN = { bundle: true, minify: process.env.SANS_MINIF !== "1", jsx: "automatic", legalComments: "none", logLevel: "warning", nodePaths: [path.join(root, "node_modules")],
  define: { "process.env.NODE_ENV": '"production"', PHOTO_BASE: JSON.stringify("../assets/photos/"), BRAND_BASE: JSON.stringify("../assets/brand/v3/"), PHOTOS_DISPONIBLES: JSON.stringify(photos.join(",")) } };
// Styles (une feuille) ; puis l'application en modules : le premier écran, et un morceau par écran chargé ensuite (T-PERF-05).
await build({ ...COMMUN, stdin: { contents: ['import "@fontsource-variable/roboto";', 'import "@fontsource-variable/roboto-condensed";', 'import "@fontsource-variable/montserrat";',
    'import "leaflet/dist/leaflet.css";', 'import "./src/prototype-v3/styles.css";', 'import "./src/prototype-v3/v6.css";', 'import "./src/app/v3/app.css";'].join("\n"), resolveDir: root, loader: "js" },
  format: "iife", outfile: path.join(OUT, "app.js"), external: ["../assets/*"], loader: { ".woff2": "file", ".woff": "file", ".png": "file", ".svg": "file" }, assetNames: "fonts/[name]-[hash]" });
fs.rmSync(path.join(OUT, "app.js"));
const meta = (await build({ ...COMMUN, entryPoints: { app: path.join(root, "src/app/v3/main.jsx") }, format: "esm", splitting: true, outdir: OUT, chunkNames: "ecrans/[name]-[hash]", loader: { ".json": "json" }, target: "es2022", metafile: true })).metafile;
await build({ ...COMMUN, entryPoints: { avant: path.join(root, "src/app/v3/avant.js"), "avant-coquille": path.join(root, "src/app/v3/avant-coquille.js") }, format: "iife", outdir: OUT });
// Coquilles du premier affichage, rendues par les mêmes composants que l'application (src/app/v3/coquille.jsx).
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "coquille-"));
await build({ ...COMMUN, entryPoints: [path.join(root, "src/app/v3/coquille.jsx")], format: "cjs", platform: "node", outfile: path.join(tmp, "coquille.cjs"), loader: { ".json": "json" } });
const { coquille, coquilleAutre, coquilleBateau, coquilleOffshore, OFFSHORE_V3 } = createRequire(import.meta.url)(path.join(tmp, "coquille.cjs")), COQUILLE = coquille(), AUTRE = coquilleAutre(), BATEAU = coquilleBateau(), OFFSHORE = coquilleOffshore();
fs.rmSync(tmp, { recursive: true, force: true });
/** Coquille en texte JSON sans aucun « < » : la lecture anticipée du navigateur, qui peut commencer au milieu d'un bloc, n'y trouve aucune image à demander (CT-52). @param {string} x */
const enTexte = (x) => JSON.stringify(x).replace(/</g, "\\u003c");
const PREMIERS = Object.entries(meta.outputs).find(([k]) => k.endsWith("/app.js"))[1].imports.filter((i) => i.kind === "import-statement").map((i) => path.relative(OUT, path.resolve(root, i.path)).split(path.sep).join("/"));
// Photo d'en-tête de Home (T-PERF-01), au même choix de taille que sa balise : demandée par avant.js, sur Home seulement.
const source = /<source type="image\/avif" srcSet="([^"]+)" sizes="([^"]+)"(?: media="([^"]+)")?/i.exec(COQUILLE);
const PHOTO_TETE = source ? { rel: "preload", as: "image", type: "image/avif", imagesrcset: source[1], imagesizes: source[2], ...(source[3] ? { media: source[3] } : {}), fetchpriority: "high" } : null;
// Morceaux de chaque écran (import différé de main.jsx et ce qu'il importe) : lus en même temps que l'application quand l'adresse l'ouvre.
// Calcul des notes (moteur.js) : chargé à part de l'application ; lu d'avance avec chaque écran qui l'attend pour s'afficher, jamais sur Home,
// où il part après la photo d'en-tête (T-PERF-01, phase 11).
// Écrans du mode BATEAU (P12-B15) : leurs morceaux partent avec l'application, sans la photo de Home ni le calcul des notes du BORD.
const MODULE_DE = { carte: ["carte", "terrain", "moteur"], meteo: ["meteo", "moteur"], spot: ["fiche-ecran", "moteur"], comparer: ["fiche-ecran", "moteur"], journal: ["journal", "moteur"], profil: ["ecrans", "journal", "ajout-spot", "moteur"], grammage: ["ecrans", "moteur"], ajouter: ["ajout-spot", "moteur"], bateau: ["bateau"], "bateau-meteo": ["meteo-bateau"], "bateau-carte": ["carte-bateau"], zone: ["carte-bateau"] };
const sorties = Object.entries(meta.outputs), enRelatif = (k) => path.relative(OUT, path.resolve(root, k)).split(path.sep).join("/");
const avecImports = (k, vus = new Set()) => { if (!vus.has(k)) { vus.add(k); for (const i of meta.outputs[k].imports) if (i.kind === "import-statement") avecImports(i.path, vus); } return vus; };
const MORCEAUX = Object.fromEntries(Object.entries(MODULE_DE).map(([ecran, mods]) => [ecran, [...new Set(mods.flatMap((m) => { const o = sorties.find(([, v]) => v.entryPoint === `src/app/v3/${m}.jsx` || v.entryPoint === `src/app/v3/${m}.js`); if (!o) throw new Error(`écran sans morceau : ${m}`); return [...avecImports(o[0])]; }))].map(enRelatif).filter((f) => f !== "app.js" && !PREMIERS.includes(f))]));
// Polices : sous-ensembles latins seulement (application en français), comme le prototype.
const css = path.join(OUT, "app.css"), kept = [];
fs.writeFileSync(css, fs.readFileSync(css, "utf8").replace(/@font-face\{[^}]*\}/g, (b) => {
  const m = b.match(/url\(["']?\.?\/?(fonts\/[^)"']+)["']?\)/);
  if (m && /-latin-/.test(m[1]) && !/-latin-ext-/.test(m[1])) { kept.push(m[1]); return b; }
  return "";
}));
// Texte agrandi (AC-UX-11, WCAG 1.4.4, CT-19) : chaque taille de texte suit celle réglée par la personne (rem) ; même rendu au réglage normal.
// Dans un rond de 48 px (pastille, compteur), elle s'arrête à une fois et demie : le même chiffre est écrit en entier dans la bulle et la liste.
const enRem = (px, borne) => { const r = `${Math.round((px / 16) * 1e4) / 1e4}rem`; return borne ? `min(${r}, ${Math.round(px * 1.5 * 10) / 10}px)` : r; };
fs.writeFileSync(css, fs.readFileSync(css, "utf8").replace(/([^{}]*)\{([^{}]*)\}/g, (b, sel, corps) => { const marque = /\.word6/.test(sel); /* nom de la marque : un logo, jamais agrandi */ const rond = /\.ring|\.cnt|badge-warn|\.more6|\.disc/.test(sel);
  return `${sel}{${corps.replace(/(^|;)(font-size|font|--fs-[\w-]+):([^;]+)/g, (d, av, prop, val) => marque ? d : `${av}${prop}:${val.replace(/(?<![\w.#-])(\d*\.?\d+)px/g, (_, n) => enRem(Number(n), rond))}`)}}`; }));
for (const f of fs.readdirSync(path.join(OUT, "fonts"))) if (!kept.some((k) => k.endsWith(f))) fs.rmSync(path.join(OUT, "fonts", f));
// Données : les 123 fiches V3 et le registre des ports de marée, lus par l'application (même origine).
const dossier = path.join(root, "data/spots/fiches");
const fiches = fs.readdirSync(dossier).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(dossier, f), "utf8")));
fs.writeFileSync(path.join(OUT, "fiches.json"), `[\n${fiches.map((f) => JSON.stringify(f)).join(",\n")}\n]\n`); // une fiche par ligne : lue par tranches (lireFiches, T-PERF-04)
// Liste allégée pour Home (P11-PERF-POS ; Félix, 28 déc. 2026, 21 h 28) : les seules parties lues par le moteur et le point d'accès, même format.
fs.writeFileSync(path.join(OUT, "fiches-moteur.json"), `[\n${fiches.map((f) => JSON.stringify(ficheMoteur(f))).join(",\n")}\n]\n`);
// Une fiche par fichier : celle d'une adresse partagée s'ouvre sans attendre les 123 autres (T-PERF-01) ; même contenu.
fs.mkdirSync(path.join(OUT, "fiches"), { recursive: true });
for (const f of fiches) fs.writeFileSync(path.join(OUT, "fiches", `${f.id}.json`), JSON.stringify(f));
fs.copyFileSync(path.join(root, "data/maree/ports.json"), path.join(OUT, "ports.json"));
// Sources citées par les fiches (registre des sources) : texte et adresse seulement, pour la rubrique « Sources » de la fiche.
const cites = new Set(JSON.stringify(fiches).match(/"src-[\w-]+"/g)?.map((x) => x.slice(1, -1)) ?? []);
// Niveau de preuve d'une source (échelle de data/knowledge/bar-bord.json) : celui du registre, sinon celui que l'échelle donne à son type.
const NIVEAU_TYPE = (t) => (/institutionnel|administration|réglementaire|cartographie/.test(t ?? "") ? 1 : /forum|communaut|blog|associatif/.test(t ?? "") ? 3 : /site, guide|tourisme|encyclopédie/.test(t ?? "") ? 2 : null);
const registreSources = JSON.parse(fs.readFileSync(path.join(root, "data/sources/registre.json"), "utf8")).sources;
fs.writeFileSync(path.join(OUT, "sources.json"), JSON.stringify(Object.fromEntries(registreSources.filter((x) => cites.has(x.id)).map((x) => [x.id, { texte: x.texte, url: x.url, niveau: x.niveau_v2 ?? NIVEAU_TYPE(x.type) }]))));
// Connaissances citées par la Météo et la Carte (MET-05, MAP-09) : énoncé, niveau de preuve et sources, sans les notes internes.
const savoir = JSON.parse(fs.readFileSync(path.join(root, "data/knowledge/bar-bord.json"), "utf8"));
const utiles = savoir.connaissances.filter((k) => CONNAISSANCES_UTILES.includes(k.id));
if (utiles.length !== CONNAISSANCES_UTILES.length) throw new Error("connaissance absente de data/knowledge/bar-bord.json");
fs.writeFileSync(path.join(OUT, "connaissances.json"), JSON.stringify(Object.fromEntries(utiles.map((k) => [k.id, { enonce: k.enonce, niveau: k.niveau, limites: k.limites ?? null, sources: k.sources.map((x) => ({ ref: x.ref, url: x.url, niveau: x.niveau })) }]))));
// Manifeste propre à la V3 (critère 11 de la phase 10 ; Félix, 11 déc. 2026, 10 h 24 : icône « symbole sur marine ») :
// identifiant distinct de celui de la V2 (…/spumy/, sans champ id), icônes de assets/brand/v3/ seulement.
const MANIFESTE_V3 = {
  id: "/spumy/bord-v3/", name: "SPUMY", short_name: "SPUMY", lang: "fr", dir: "ltr",
  description: "SPUMY : où et quand pêcher le bar aux leurres du bord, depuis ta position.",
  start_url: "./", scope: "./", display: "standalone", background_color: "#172B3A", theme_color: "#172B3A",
  icons: [
    { src: "../assets/brand/v3/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
    { src: "../assets/brand/v3/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    { src: "../assets/brand/v3/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
  ],
};
fs.writeFileSync(path.join(OUT, "manifest.webmanifest"), JSON.stringify(MANIFESTE_V3, null, 2) + "\n");
fs.writeFileSync(path.join(OUT, "index.html"), `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>SPUMY</title>
<meta name="robots" content="noindex">
<meta name="theme-color" content="#172B3A">
<link rel="icon" type="image/png" sizes="32x32" href="../assets/brand/v3/favicon-32.png">
<link rel="apple-touch-icon" href="../assets/brand/v3/apple-touch-icon-180.png">
<link rel="manifest" href="manifest.webmanifest">
<script src="avant.js" data-ecrans='${JSON.stringify(MORCEAUX)}' data-photo='${JSON.stringify(PHOTO_TETE)}'${OFFSHORE_V3 ? " data-offshore" : ""}></script>
<link rel="stylesheet" href="app.css">
<link rel="modulepreload" href="app.js" fetchpriority="low">
${PREMIERS.map((f) => `<link rel="modulepreload" href="${f}" fetchpriority="low">`).join("\n")}
</head>
<body>
<div id="lancement" class="launch lancement-v3" role="img" aria-label="SPUMY"></div>
<div id="app"></div>
<script type="application/json" id="coquille-home">${enTexte(COQUILLE)}</script>
<script type="application/json" id="coquille-autre">${enTexte(AUTRE)}</script>
<script type="application/json" id="coquille-bateau">${enTexte(BATEAU)}</script>
<script type="application/json" id="coquille-offshore">${enTexte(OFFSHORE)}</script>
<script src="avant-coquille.js"></script>
<script type="module" src="app.js" fetchpriority="low"></script>
</body>
</html>
`);
// Anciennes adresses des guides (OPS-04, MIGRATION-V3 § 2) : une page de redirection par guide, prête pour la bascule ;
// les pages publiées de la V2 (racine du site) ne sont pas touchées tant que Félix n'a pas décidé la bascule.
const GUIDES = ["pirou", "logonna", "audierne", "carantec", "concarneau", "crozon", "plouguerneau"];
fs.mkdirSync(path.join(OUT, "guides"), { recursive: true });
fs.writeFileSync(path.join(OUT, "guides/redirection.js"), `// Ancienne adresse <guide>.html#<ancre> → application V3, position proposée au pôle du guide (à confirmer).
(function () { var g = document.currentScript.getAttribute("data-guide"); location.replace("../index.html#guide=" + encodeURIComponent(g) + "&ancre=" + encodeURIComponent(location.hash.slice(1))); })();
`);
for (const g of GUIDES) fs.writeFileSync(path.join(OUT, `guides/${g}.html`), `<!doctype html>
<html lang="fr"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; base-uri 'none'; form-action 'none'; object-src 'none'">
<meta name="robots" content="noindex"><title>SPUMY</title></head>
<body><script src="redirection.js" data-guide="${g}"></script><noscript><a href="../index.html">Ouvrir SPUMY</a></noscript></body></html>
`);
// Service worker (OFF-01) : liste exacte des fichiers de l'application, copiés d'un bloc, et leur empreinte pour version. Les photos et les
// pages de redirection n'y sont pas : les unes se gardent quand elles sont vues, les autres n'ont de sens qu'en ligne.
const lister = (d) => fs.readdirSync(path.join(OUT, d), { withFileTypes: true }).flatMap((x) => (x.isDirectory() ? lister(path.posix.join(d, x.name)) : [path.posix.join(d, x.name)]));
const MARQUE = ["spumy-symbole-128.webp", "spumy-symbole-256.webp", "inshore-128.webp", "inshore-256.webp", "offshore-128.webp", "offshore-256.webp", "spumy-logo-960.webp", "favicon-32.png", "icon-192.png", "apple-touch-icon-180.png"].map((f) => `../assets/brand/v3/${f}`);
const COPIE = [...lister("").filter((f) => !f.startsWith("guides/") && !f.startsWith("fiches/")), ...MARQUE].sort();
const empreinte = crypto.createHash("sha256"); for (const f of COPIE) empreinte.update(f).update(fs.readFileSync(path.join(OUT, f)));
const modeleSw = fs.readFileSync(path.join(root, "src/app/v3/sw.modele.js"), "utf8").replace(/^(?:\/\/ @ts-nocheck.*|\/\* global .*)\n/gm, "");
const sw = modeleSw.replace("const CACHE = \"spumy-v3-__VERSION__\"", `const CACHE = "spumy-v3-${empreinte.update(modeleSw).digest("hex").slice(0, 12)}"`).replace("const COQUILLE = __COQUILLE__", () => `const COQUILLE = ${JSON.stringify(COPIE)}`);
if (/const \w+ = [^;]*__(VERSION|COQUILLE)__/.test(sw)) throw new Error("sw.js : version ou liste non écrite"); // une copie hors ligne qui ne s'installe pas ne se voit pas à l'écran
fs.writeFileSync(path.join(OUT, "sw.js"), sw);
const ko = (f) => (fs.statSync(path.join(OUT, f)).size / 1024).toFixed(0);
console.log(`bord-v3/ : app.js ${ko("app.js")} Ko, app.css ${ko("app.css")} Ko, fiches.json ${ko("fiches.json")} Ko, ${fiches.length} fiches, ${photos.length} photos`);
