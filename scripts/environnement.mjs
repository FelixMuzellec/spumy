// Mise en route d'une session en une commande (Félix, 18 déc. 2026 : « Je veux tout de top tier. Tout cela c'est toi
// qui aurait dû l'analyser. », à l'analyse du coût de l'environnement ; docs/phases/PHASE-10-SESSIONS.md, « Pourquoi
// l'environnement coûtait »). Une ligne par contrôle ; code 1 si un contrôle indispensable échoue.
//   1. bibliothèques installées comme le verrou les fixe (`npm ci --ignore-scripts` si besoin) ;
//   2. pare-feux Git actifs (`core.hooksPath .githooks`) ;
//   3. Chromium attendu par le Playwright du dépôt : s'il manque mais qu'une autre version est installée (machines de
//      session), il est relié à elle, sans rien télécharger ni rien modifier d'installé ; puis lancé pour de vrai,
//      en mode sans fenêtre et en mode complet ;
//   4. réseau vers le fond IGN : ouvert ou fermé (fermé : tests/contrat-ign.mjs ne se juge qu'en CI) ;
//   5. machine au repos : un navigateur déjà lancé fausse les mesures de temps et peut faire échouer la suite.
// Usage : npm run -s environnement [-- --sans-installer]
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export function dossierNavigateurs() {
  if (process.env.PLAYWRIGHT_BROWSERS_PATH && process.env.PLAYWRIGHT_BROWSERS_PATH !== "0") return process.env.PLAYWRIGHT_BROWSERS_PATH;
  return path.join(os.homedir(), ".cache/ms-playwright");
}
/** Relie le dossier attendu `<prefixe>-<attendue>` à la plus récente version installée du même navigateur. */
export function relier(racine, prefixe, attendue) {
  const cible = path.join(racine, `${prefixe}-${attendue}`);
  if (fs.existsSync(cible)) return { fait: false, cible };
  const versions = fs.readdirSync(racine).map((n) => new RegExp(`^${prefixe}-(\\d+)$`).exec(n)?.[1]).filter(Boolean).map(Number).sort((a, b) => b - a);
  if (!versions.length) return { fait: false, cible, manque: true };
  const source = path.join(racine, `${prefixe}-${versions[0]}`);
  execFileSync("cp", ["-rs", fs.realpathSync(source), cible]);
  // Les versions récentes rangent le navigateur dans « *-linux64 » ; Playwright 1.56 le cherche dans « chrome-linux ».
  for (const n of fs.readdirSync(cible)) {
    if (!/-linux64$/.test(n) || fs.existsSync(path.join(cible, "chrome-linux"))) continue;
    fs.symlinkSync(n, path.join(cible, "chrome-linux"));
    const coquille = path.join(cible, n, "chrome-headless-shell");
    if (fs.existsSync(coquille) && !fs.existsSync(path.join(cible, n, "headless_shell"))) fs.symlinkSync("chrome-headless-shell", path.join(cible, n, "headless_shell"));
  }
  return { fait: true, cible, depuis: versions[0] };
}

async function principal() {
let echecs = 0;
const ligne = (ok, nom, detail, indispensable = true) => {
  if (!ok && indispensable) echecs++;
  console.log(`${ok ? "✓" : indispensable ? "✗" : "!"} ${nom}${detail ? ` — ${detail}` : ""}`);
};

// 1. Bibliothèques : installées si absentes ou plus vieilles que le verrou.
const verrou = path.join(RACINE, "package-lock.json"), installe = path.join(RACINE, "node_modules/.package-lock.json");
const aJour = fs.existsSync(installe) && fs.statSync(installe).mtimeMs >= fs.statSync(verrou).mtimeMs;
if (!aJour && !process.argv.includes("--sans-installer")) {
  const r = spawnSync("npm", ["ci", "--ignore-scripts", "--no-audit", "--no-fund"], { cwd: RACINE, encoding: "utf8" });
  ligne(r.status === 0, "bibliothèques", r.status === 0 ? "npm ci --ignore-scripts fait" : (r.stderr || r.stdout).trim().split("\n").slice(-3).join(" | "));
} else ligne(aJour, "bibliothèques", aJour ? "à jour avec le verrou" : "absentes ou périmées (relancer sans --sans-installer)");

// 2. Pare-feux Git.
try { execFileSync("git", ["config", "core.hooksPath", ".githooks"], { cwd: RACINE }); ligne(true, "pare-feux Git", "core.hooksPath = .githooks"); }
catch (e) { ligne(false, "pare-feux Git", String(e.message).split("\n")[0]); }

// 3. Chromium du Playwright du dépôt.
const navigateurs = (() => { try { return JSON.parse(fs.readFileSync(path.join(RACINE, "node_modules/playwright-core/browsers.json"), "utf8")).browsers; } catch { return []; } })();
const racineNav = dossierNavigateurs();
for (const [nom, prefixe] of [["chromium", "chromium"], ["chromium-headless-shell", "chromium_headless_shell"]]) {
  const attendue = navigateurs.find((b) => b.name === nom)?.revision;
  if (!attendue) { ligne(false, `navigateur ${nom}`, "version attendue introuvable (bibliothèques installées ?)"); continue; }
  if (!fs.existsSync(racineNav)) { ligne(false, `navigateur ${nom}`, `dossier ${racineNav} absent`); continue; }
  try {
    const r = relier(racineNav, prefixe, attendue);
    ligne(!r.manque, `navigateur ${nom} ${attendue}`, r.manque ? `aucune version installée dans ${racineNav}` : r.fait ? `relié à la version ${r.depuis} installée` : "présent");
  } catch (e) { ligne(false, `navigateur ${nom} ${attendue}`, String(e.message).split("\n")[0]); }
}
const essai = spawnSync(process.execPath, ["--input-type=module", "-e", `
  import { chromium } from "playwright";
  for (const headless of [true, false]) {
    const b = await chromium.launch(headless ? {} : { channel: "chromium", headless: true });
    const p = await b.newPage(); await p.setContent("<p>ok</p>"); const t = await p.textContent("p"); await b.close();
    if (t !== "ok") throw new Error("page vide");
  }`], { cwd: RACINE, encoding: "utf8", timeout: 60000 });
ligne(essai.status === 0, "navigateur lancé (sans fenêtre et complet)", essai.status === 0 ? "" : (essai.stderr || "délai dépassé").trim().split("\n").find((l) => /Executable doesn't exist|^\s*\w*Error: /.test(l))?.trim() ?? "échec");

// 4. Réseau vers le fond IGN (non indispensable : la CI le mesure).
// Par le relais réseau de la machine s'il y en a un (NODE_USE_ENV_PROXY), comme les tests.
const sonde = spawnSync(process.execPath, ["-e", `fetch("https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetCapabilities", { signal: AbortSignal.timeout(10000) }).then((r) => console.log(r.status), () => console.log("refusé"))`],
  { encoding: "utf8", timeout: 15000, env: { ...process.env, NODE_USE_ENV_PROXY: "1", NODE_NO_WARNINGS: "1" } });
const lu = sonde.stdout.trim(), ign = lu === "200" ? 200 : lu || "délai";
ligne(ign === 200, "réseau vers l'IGN", ign === 200 ? "ouvert : tests/contrat-ign.mjs se juge ici" : `fermé (${ign}) : tests/contrat-ign.mjs échouera ici, il se juge en CI`, false);

// 5. Machine au repos.
const autres = spawnSync("pgrep", ["-f", "chrom(e|ium).*--(headless|type=renderer)"], { encoding: "utf8" }).stdout.trim().split("\n").filter(Boolean).length;
ligne(autres === 0, "machine au repos", autres ? `${autres} processus de navigateur déjà en cours : attendre leur fin avant la suite complète ou une mesure de temps` : "aucun navigateur en cours", false);

console.log(echecs ? `[environnement] ${echecs} contrôle(s) indispensable(s) en échec` : "[environnement] prêt");
process.exit(echecs ? 1 : 0);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await principal();
