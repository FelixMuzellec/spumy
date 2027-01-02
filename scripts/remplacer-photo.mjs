// Phase 12, P12-P02 — remplace une photo d'interface par un nouvel original, de bout en bout, sans rien toucher d'autre.
// Usage : node scripts/remplacer-photo.mjs <id> <nouvel original (.jpg, .png ou .webp)> [--alt "texte"] [--essai]
//   --essai : affiche les étapes sans rien écrire.
// Étapes : 1. contrôle de l'original (identifiant connu, format, fichier présent ; largeur publiée sous 1 600 px : avertissement à la fin) ;
// 2. catalogue (data/photos/catalogue.json) : le nom du fichier source (et le texte de remplacement, si donné) de cette photo ;
// 3. tailles publiées 1 600 et 720 px et aperçu flou (scripts/photos.py --seulement <id>) ; 4. tailles 1 200 px et AVIF, comparées
// à la référence par le SSIM (scripts/photos-derives.py) ; 5. mesures et rapport (scripts/audit-photos.py, scripts/audit-photos.mjs) ;
// 6. application reconstruite (scripts/build-bord-v3.mjs). Puis : node tests/photos-v3.mjs et npm run -s test:bord-v3.
// L'ancienne photo reste dans l'historique Git (git show HEAD:assets/photos/<id>-1600.webp) : rien n'est perdu.
// L'original n'entre jamais dans le dépôt (il est copié dans un dossier temporaire, effacé à la fin).
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2), essai = args.includes("--essai"), iAlt = args.indexOf("--alt");
const alt = iAlt >= 0 ? args[iAlt + 1] : null, [id, original] = args.filter((a, i) => !a.startsWith("--") && (iAlt < 0 || i !== iAlt + 1));
const CAT = path.join(root, "data/photos/catalogue.json");
if (!id || !original) { console.error('usage : node scripts/remplacer-photo.mjs <id> <original> [--alt "texte"] [--essai]'); process.exit(2); }
const cat = JSON.parse(fs.readFileSync(CAT, "utf8")), p = cat.photos.find((/** @type {{ id: string }} */ x) => x.id === id);
if (!p) { console.error(`photo inconnue : ${id} (identifiants : data/photos/catalogue.json)`); process.exit(2); }
if (!/\.(jpe?g|png|webp)$/i.test(original)) { console.error("original attendu en .jpg, .png ou .webp"); process.exit(2); }
if (!essai && !fs.existsSync(original)) { console.error(`original introuvable : ${original}`); process.exit(2); }

const etapes = /** @type {[string, string[]][]} */ ([
  ["python3", ["scripts/photos.py", "<dossier temporaire>", "--seulement", id]],
  ["python3", ["scripts/photos-derives.py"]],
  ["python3", ["scripts/audit-photos.py"]],
  ["node", ["scripts/audit-photos.mjs"]],
  ["node", ["scripts/build-bord-v3.mjs"]],
]);
console.log(`[remplacer-photo] ${id} : ancienne photo assets/photos/${id}-1600.webp (source ${p.source}) → ${path.basename(original)}${alt ? `, texte « ${alt} »` : ""}`);
if (essai) {
  console.log("  1. catalogue : source (et texte) de la photo mis à jour");
  etapes.forEach(([c, a], i) => console.log(`  ${i + 2}. ${c} ${a.join(" ")}`));
  console.log(`  puis : node tests/photos-v3.mjs && npm run -s test:bord-v3 ; ancienne photo : git show HEAD:assets/photos/${id}-1600.webp > ancienne.webp`);
  process.exit(0);
}
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "photo-"));
try {
  fs.copyFileSync(original, path.join(tmp, path.basename(original)));
  p.source = path.basename(original); if (alt) p.alt = alt;
  fs.writeFileSync(CAT, JSON.stringify(cat, null, 2) + "\n");
  for (const [c, a] of etapes) execFileSync(c, a.map((x) => (x === "<dossier temporaire>" ? tmp : x)), { cwd: root, stdio: "inherit" });
  const w = JSON.parse(fs.readFileSync(path.join(root, "data/photos/audit-pixels.json"), "utf8")).photos[id]?.w ?? 0;
  if (w < 1600) console.log(`[remplacer-photo] attention : ${id} publiée à ${w} px de large, moins de 1 600 : elle ne servira pas en cadre large (haut de Home, fiche)`);
  console.log(`[remplacer-photo] fait. Contrôles : node tests/photos-v3.mjs && npm run -s test:bord-v3`);
} finally { fs.rmSync(tmp, { recursive: true, force: true }); }
