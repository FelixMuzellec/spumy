// Phase 11 V3 — fixture UX du référentiel (P11-FIX ; § PHASE 11 : « Favorabilité 53/100 — À vérifier et Confiance 69/100 — Moyenne, sans déduire
// un rang sans les autres candidats » ; T-AFF-02, T-AFF-03, AC-UX-09, CR-11). La même fixture, rendue par les composants de l'application V3
// (pastille de la Carte et de la Météo, « Pourquoi ? » de la fiche), sans navigateur : esbuild assemble les composants, React les rend en HTML.
// Un spot « à vérifier » noté 53, Confiance 69, Moyenne : la pastille dit 53, la fiche dit la sécurité « À vérifier », la Confiance « 69 » et
// « elle ne change pas le rang », et aucun rang n'est écrit (ni « n° », ni place) : un rang ne se déduit jamais sans les autres candidats.
// Jour fixé (10 déc. 2026), aucune heure du passage. Usage : node tests/fixture-v3.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "esbuild";
import { noter } from "./controles.mjs";
import { journeeBord } from "../src/app/v3/journee.js";
import { lireFiche, serieOpenMeteo } from "../src/bord/v3/index.js";
import * as A from "../src/app/presentation/index.js";
import * as T from "../src/design/v3/tokens.js";

let pass = 0, fail = 0;
const t = (nom, ok, detail = "") => { noter(nom, ok); if (ok) pass++; else { fail++; console.log(`✗ ${nom}${detail ? ` — ${detail}` : ""}`); } };
const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// Composants de l'application, assemblés pour Node (fichier jetable sous node_modules/.cache, hors du dépôt suivi).
fs.mkdirSync(path.join(racine, "node_modules/.cache"), { recursive: true });
const tmp = fs.mkdtempSync(path.join(racine, "node_modules/.cache/spumy-fixture-")), sortie = path.join(tmp, "rendu.mjs"); // React lu dans node_modules
await build({ stdin: { contents: `import { renderToStaticMarkup } from "react-dom/server"; import { createElement as h } from "react";
  import { Pastille } from "./src/app/v3/pastille.jsx"; import { Pourquoi } from "./src/app/v3/fiche.jsx";
  export const pastille = (v) => renderToStaticMarkup(h(Pastille, { v, choisi: false, surChoix: () => {} }));
  export const pourquoi = (v) => renderToStaticMarkup(h(Pourquoi, { v, alternatives: [] }));`, resolveDir: racine, loader: "jsx" },
  bundle: true, packages: "external", platform: "node", format: "esm", jsx: "automatic", outfile: sortie, logLevel: "error", loader: { ".jsx": "jsx" } });
const R = await import(pathToFileURL(sortie).href);

// Un spot réel « à vérifier », journée calme du 10 déc. 2026 ; sa note et sa Confiance prennent les valeurs de la fixture.
const dossier = path.join(racine, "data/spots/fiches"), registre = JSON.parse(fs.readFileSync(path.join(racine, "data/maree/ports.json"), "utf8"));
const spots = fs.readdirSync(dossier).filter((f) => f.endsWith(".json")).sort().map((f) => lireFiche(JSON.parse(fs.readFileSync(path.join(dossier, f), "utf8"))));
const N = Date.UTC(2026, 11, 10, 6), heures = Array.from({ length: 48 }, (_, i) => Date.UTC(2026, 11, 10, 0) / 1000 + i * 3600), plat = (/** @type {number} */ x) => heures.map(() => x);
const serie = (/** @type {any} */ p) => serieOpenMeteo({ principal: { latitude: p.lat, longitude: p.lon, hourly: { time: heures, wind_speed_10m: plat(4), wind_gusts_10m: plat(6), wind_direction_10m: plat(315), cloud_cover: plat(30) } },
  marine: { latitude: p.lat, longitude: p.lon, hourly: { time: heures, wave_height: plat(0.5), sea_surface_temperature: plat(11) } }, poste: p, recupereLe: N - 30 * 6e4 });
const J = journeeBord({ spots, dateISO: "2026-12-10", registre, series: Object.fromEntries(spots.map((s) => [s.id, serie(s)])), maintenantMs: N, vigilance: { lue: false },
  trajets: Object.fromEntries(spots.map((s) => [s.id, { minutes: 20, km: 15, statut: "verifie", approximatif: false }])) });
const base = J.aVerifier.find((v) => v.retenu && v.securite.libelle === "À vérifier");
t("P11-FIX : un spot « à vérifier » avec un créneau retenu, sur le catalogue réel", !!base, `${J.aVerifier.length} à vérifier`);
if (base && base.retenu) {
  const ev = { ...base.retenu.ev, confiance: { ...base.retenu.ev.confiance, score: 69, niveau: "moyenne" } };
  const v = { ...base, fav: A.favorabilite({ niveau: "nombre", valeur: 53 }), confiance: A.confiance({ score: 69, niveau: "moyenne" }), retenu: { ...base.retenu, ev }, rang: undefined };
  const p = R.pastille(v), q = R.pourquoi(v), texte = (/** @type {string} */ x) => x.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  t("P11-FIX, T-AFF-02, AC-UX-09 : pastille de la fixture : « 53 », nommée « 53/100 », sans aucun rang", /<span class="v num">53<\/span>/.test(p) && /53\/100/.test(p) && !/n° |rang/i.test(texte(p)), p.slice(0, 400));
  t("P11-FIX, T-AFF-03 : « Pourquoi ? » de la fixture : sécurité « À vérifier », note 53/100, Confiance 69 qui ne change pas le rang", /Sécurité : À vérifier/.test(texte(q)) && /53\/100/.test(texte(q)) && /fait la Confiance \(69\)/.test(texte(q)) && /elle ne change pas le rang/.test(texte(q)), texte(q).slice(0, 600));
  t("P11-FIX, CR-11 : aucun rang déduit sans les autres candidats : « hors du classement des spots vérifiés : à vérifier », aucun « n° »", /Rang : hors du classement des spots vérifiés : à vérifier/.test(texte(q)) && !/n° \d/.test(texte(q)), texte(q).match(/Rang :[^.]*/)?.[0]);
  t("P11-FIX : libellés de la fixture du Design System : « 53/100 — À vérifier » et « 69/100 — Moyenne » ; la Confiance de l'application dit le même texte", T.favorabilityLabel(53, { status: "verify" }) === "53/100 — À vérifier" && T.confidenceLabel(69, "Moyenne") === "69/100 — Moyenne" && v.confiance.texte === "69/100 — Moyenne");
}
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`[fixture-v3] ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
