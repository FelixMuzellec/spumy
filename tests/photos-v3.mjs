// Phase 12, P12-P02 (T-PERF-06, T-PERF-07, PF-43) — diversité et qualité de chaque photo d'interface, sans navigateur.
// 1. Mesures des photos à jour (python3 scripts/audit-photos.py --verifier) ; 2. cadre large (haut de Home, fiche) : jamais une photo
// publiée à moins de 1 600 px de large quand une photo large existe, et aucun choix déjà net changé ; 3. la fiche demande sa vraie
// largeur au navigateur ; 4. rapport docs/design/PHOTOS-AUDIT.md égal au calcul : chaque photo en défaut avec son chemin, son défaut et
// sa commande de remplacement ; 5. script de remplacement essayé à blanc.
// Usage : node scripts/build-bord-v3.mjs && node tests/photos-v3.mjs
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { noter } from "./controles.mjs";
import { LARGEUR_PUBLIEE, pickPhoto } from "../src/design/ds/ambiance.js";
import { analyser, rapport, RAPPORT, REGARDEES } from "../scripts/audit-photos.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
let pass = 0, fail = 0;
const t = (/** @type {string} */ nom, /** @type {boolean} */ ok, detail = "") => { noter(nom, ok); if (ok) pass++; else { fail++; console.log(`✗ ${nom}${detail ? ` — ${detail}` : ""}`); } };
const lire = (/** @type {string} */ f) => fs.readFileSync(path.join(root, f), "utf8");
const essai = (/** @type {string} */ c, /** @type {string[]} */ a) => { try { return { ok: true, sortie: execFileSync(c, a, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }) }; } catch (e) { return { ok: false, sortie: `${/** @type {any} */ (e).stdout ?? ""}${/** @type {any} */ (e).stderr ?? ""}` }; } };

// 1. Mesures.
// CI : le Python de la marque (Pillow, numpy épinglés), par la variable PYTHON.
{ const r = essai(process.env.PYTHON || "python3", ["scripts/audit-photos.py", "--verifier"]); t("P12-P02 : mesures des photos (définition, netteté, empreinte visuelle) à jour", r.ok, r.sortie.trim().split("\n").pop()); }

// 2. Cadre large.
const photos = JSON.parse(lire("data/photos/catalogue.json")).photos.filter((/** @type {any} */ p) => !p.remplacee_par), ids = JSON.parse(lire("bord-v3/fiches.json")).map((/** @type {any} */ f) => f.id);
{
  const flous = [], changes = [];
  for (const cle of ["", ...ids]) for (const spotNomme of [false, true]) {
    const c = /** @type {const} */ ({ usage: "hero", mode: "bord", cle, spotNomme }), a = pickPhoto(photos, { ...c, cadre: "large" }), d = pickPhoto(photos, c);
    if (!a || LARGEUR_PUBLIEE(a) < 1600) flous.push(`${cle || "Home"} : ${a?.id}`);
    if (d && LARGEUR_PUBLIEE(d) >= 1600 && a?.id !== d.id) changes.push(`${cle || "Home"} : ${d.id} → ${a?.id}`);
  }
  t("T-PERF-07, P12-P02 : en cadre large (haut de Home, fiche des 123 spots), jamais une photo publiée à moins de 1 600 px de large", flous.length === 0, flous.slice(0, 4).join(" ; "));
  t("P12-P02 : le cadre large ne change aucun choix déjà net (haut de Home : photo validée le 28 déc. 2026 gardée)", changes.length === 0 && pickPhoto(photos, { usage: "hero", mode: "bord", cadre: "large", cle: "" })?.id === "granit-crique", changes.slice(0, 4).join(" ; "));
  const main = lire("src/app/v3/main.jsx"), home = lire("src/app/v3/home.jsx");
  t("P12-P02 : la fiche demande le cadre large sur ordinateur seulement (1 024 px et plus ; téléphone : choix ordinaire, diversité gardée), le haut de Home toujours", /pickPhoto\(PHOTOS, \{ usage: "hero", mode: "bord", \.\.\.\(ordinateur \? \{ cadre: "large" \} : \{\}\), cle: String\(nav\.arg\), spotNomme: true \}\)/.test(main) && /const LARGE_MEDIA = "\(min-width: 1024px\)"/.test(main) && /\(min-width: 1024px\) min\(1248px/.test(lire("src/app/v3/base.jsx")) && /pickPhoto\(PHOTOS, \{ usage: "hero", mode: "bord", cadre: "large", cle: "" \}\)/.test(home));
}

// 3. Taille demandée par la photo de la fiche : sa largeur réelle (1 248 px mesurés sur ordinateur), pas celle des cartes.
{
  const base = lire("src/app/v3/base.jsx"), fiche = lire("src/app/v3/fiche-ecran.jsx"), tf = /export const TAILLES_FICHE = "([^"]+)"/.exec(base)?.[1] ?? "";
  t("T-PERF-07, P12-P02 : la photo de la fiche demande sa vraie largeur (jusqu'à 1 248 px sur ordinateur)", /<Photo id=\{photo\} sizes=\{TAILLES_FICHE\}/.test(fiche) && /\(min-width: 1024px\) min\(1248px, 100vw\)/.test(tf), tf);
}

// 4. Rapport.
{
  const a = analyser(), texte = lire(RAPPORT), defauts = a.photos.filter((p) => p.defauts.length);
  t("P12-P02 : rapport des photos égal au calcul (node scripts/audit-photos.mjs)", texte === rapport(a));
  const manque = defauts.filter((p) => !fs.existsSync(path.join(root, p.fichier)) || !texte.includes(`### ${p.id}`) || !texte.includes(`\`${p.fichier}\``) || !texte.includes(`node scripts/remplacer-photo.mjs ${p.id} <nouvel original>`) || p.defauts.some((x) => !texte.includes(`Défaut, ${x.type}`)));
  t("P12-P02 : chaque photo en défaut a son ancien chemin, son défaut et sa commande de remplacement", defauts.length > 0 && manque.length === 0, manque.map((p) => p.id).join());
  t("P12-P02 : chaque photo active du catalogue est mesurée et jugée, aucune oubliée", a.photos.length === photos.length && a.photos.every((p) => texte.includes(`| ${p.id} |`)));
  const sans = a.photos.filter((p) => p.aRegarder && !(p.id in REGARDEES)).map((p) => p.id);
  t("P12-P02 : chaque photo à la netteté mesurée basse a son verdict à l'œil, nominatif et daté", sans.length === 0, sans.join());
  t("P12-P02 : diversité des fiches mesurée et écrite, photos supplémentaires demandées si elle est sous le seuil", texte.includes(`${a.diversite} photos différentes pour ${a.fiches} fiches`) && (a.diversite >= 10 || /Photos supplémentaires à demander à Félix/.test(texte)));
}

// 5. Script de remplacement, à blanc (rien n'est écrit).
{
  const avant = lire("data/photos/catalogue.json"), r = essai("node", ["scripts/remplacer-photo.mjs", "nuit-lune", "nouvel-original.jpg", "--essai"]);
  t("P12-P02 : script complet de remplacement : toutes les étapes, ancienne photo nommée, rien d'écrit à blanc", r.ok && /assets\/photos\/nuit-lune-1600\.webp/.test(r.sortie) && ["scripts/photos.py", "scripts/photos-derives.py", "scripts/audit-photos.py", "scripts/audit-photos.mjs", "scripts/build-bord-v3.mjs", "tests/photos-v3.mjs", "git show HEAD:assets/photos/nuit-lune-1600.webp"].every((x) => r.sortie.includes(x)) && lire("data/photos/catalogue.json") === avant, r.sortie.slice(0, 200));
  const inconnu = essai("node", ["scripts/remplacer-photo.mjs", "pas-une-photo", "x.jpg", "--essai"]);
  t("P12-P02 : script de remplacement : une photo inconnue est refusée", !inconnu.ok && /photo inconnue/.test(inconnu.sortie));
}

console.log(`[photos-v3] ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
