// Mise en route d'une session (scripts/environnement.mjs ; Félix, 18 déc. 2026 : « Je veux tout de top tier ») :
// le Chromium attendu par le Playwright du dépôt est relié à la version installée, sans rien modifier d'installé ;
// rien n'est fait s'il est déjà là ; l'absence de tout navigateur est dite, jamais masquée. Arbre factice : aucun
// navigateur réel n'est touché.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { relier } from "../scripts/environnement.mjs";

let ok = 0, ko = 0;
const t = (nom, cond, detail = "") => { if (cond) ok++; else { ko++; console.log(`✗ ${nom}${detail ? ` — ${detail}` : ""}`); } };
const racine = fs.mkdtempSync(path.join(os.tmpdir(), "spumy-env-"));
try {
  const ecrire = (f, txt) => { fs.mkdirSync(path.dirname(path.join(racine, f)), { recursive: true }); fs.writeFileSync(path.join(racine, f), txt); };
  ecrire("chromium-1200/chrome-linux64/chrome", "ancien");
  ecrire("chromium-1243/chrome-linux64/chrome", "récent");
  ecrire("chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell", "coquille");
  ecrire("chromium_headless_shell-1243/chrome-headless-shell-linux64/LICENSE.headless_shell", "licence");
  const lire = (f) => { try { return fs.readFileSync(path.join(racine, f), "utf8"); } catch { return null; } };
  const installe = () => fs.readdirSync(racine).sort().join(",");

  const a = relier(racine, "chromium", "1194");
  t("version attendue reliée à la plus récente installée", a.fait && a.depuis === 1243, JSON.stringify(a));
  t("navigateur trouvé au chemin de Playwright 1.56 (chrome-linux/chrome)", lire("chromium-1194/chrome-linux/chrome") === "récent");
  const b = relier(racine, "chromium_headless_shell", "1194");
  t("coquille sans fenêtre reliée", b.fait && b.depuis === 1243, JSON.stringify(b));
  t("headless_shell mène au programme, pas au fichier de licence", lire("chromium_headless_shell-1194/chrome-linux/headless_shell") === "coquille");
  t("versions installées intactes", lire("chromium-1243/chrome-linux64/chrome") === "récent" && !fs.existsSync(path.join(racine, "chromium-1243/chrome-linux")));

  const avant = installe(), c = relier(racine, "chromium", "1194");
  t("second passage : rien n'est refait", !c.fait && !c.manque && installe() === avant, JSON.stringify(c));
  const d = relier(racine, "firefox", "1490");
  t("aucun navigateur installé : dit, rien n'est créé", d.manque === true && !d.fait && installe() === avant, JSON.stringify(d));
} finally { fs.rmSync(racine, { recursive: true, force: true }); }

console.log(`[environnement] mise en route d'une session : ${ok}/${ok + ko}`);
process.exit(ko ? 1 : 0);
