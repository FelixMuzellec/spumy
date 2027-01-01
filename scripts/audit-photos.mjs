// Phase 12, P12-P02 — audit de la diversité et de la qualité de chaque photo d'interface, et son rapport (docs/design/PHOTOS-AUDIT.md).
// Usage : node scripts/audit-photos.mjs [--verifier]   (après python3 scripts/audit-photos.py et node scripts/build-bord-v3.mjs)
// Mesures (data/photos/audit-pixels.json) et choix réels des écrans V3 (pickPhoto, mêmes appels que src/app/v3) ; aucune note à l'œil :
// une mesure basse de netteté est signalée « à regarder », jamais comptée en défaut. Défauts (règles écrites ici, contrôlées par tests/photos-v3.mjs) :
//   - faible (définition) : affichée en V3 et publiée à moins de 1 600 px de large, donc agrandie dans un cadre large (haut de Home, fiche :
//     1 248 px mesurés ; le réglage de la photo de fond de Home propose toutes les photos du bord) ; les photos absentes de la V3 ne sont pas jugées ici ;
//   - répétitive (image) : empreinte visuelle à 10 bits ou moins d'une autre photo (dHash, 64 bits) : presque la même image ;
//   - répétitive (écran) : moins de 10 photos différentes pour les 123 fiches, en cadre large : la même image revient d'une fiche à l'autre ;
//   - générique (choix) : photo choisie sans la situation du spot (ni lumière, ni ciel, ni mer, ni type de lieu transmis à pickPhoto).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { LARGEUR_PUBLIEE, pickPhoto } from "../src/design/ds/ambiance.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const lire = (/** @type {string} */ f) => JSON.parse(fs.readFileSync(path.join(root, f), "utf8"));
export const RAPPORT = "docs/design/PHOTOS-AUDIT.md";
/** Photos à la netteté mesurée basse, regardées une à une (verdict nominatif, daté, INFÉRÉ) ; une photo « à regarder » sans verdict fait échouer tests/photos-v3.mjs. */
export const REGARDEES = {
  "nuit-lune": "regardée le 1er janv. 2027 (session 6, puis relecteur R5) : scène de nuit au clair de lune, douce par nature, sans flou de bougé ni de mise au point visible",
  "silhouette-couchant": "regardée le 1er janv. 2027 (session 6, puis relecteur R5) : silhouette sur ciel de couchant, grands aplats de ciel, nette sur le pêcheur et la roche",
};
export const SEUILS = { dhash: 10, largeur: 1600, netteteARegarder: 100, diversiteFiches: 10 };
const dist = (/** @type {string} */ a, /** @type {string} */ b) => [...a].filter((c, i) => c !== b[i]).length;

export function analyser() {
  const cat = lire("data/photos/catalogue.json"), px = lire("data/photos/audit-pixels.json").photos;
  const photos = cat.photos.filter((/** @type {any} */ p) => !p.remplacee_par), ids = lire("bord-v3/fiches.json").map((/** @type {any} */ f) => f.id);
  // Choix des écrans V3 (src/app/v3/main.jsx, home.jsx, ecrans.jsx) : fiche et haut de Home en cadre large ; cartes de Home ; réglage de la photo de fond.
  const fiche = Object.fromEntries(ids.map((/** @type {string} */ id) => [id, pickPhoto(photos, { usage: "hero", mode: "bord", cadre: "large", cle: id, spotNomme: true })?.id]));
  const ficheSansCadre = Object.fromEntries(ids.map((/** @type {string} */ id) => [id, pickPhoto(photos, { usage: "hero", mode: "bord", cle: id, spotNomme: true })?.id]));
  const haut = pickPhoto(photos, { usage: "hero", mode: "bord", cadre: "large", cle: "" })?.id, cartes = new Set(ids.map((/** @type {string} */ id) => pickPhoto(photos, { usage: "hero", mode: "bord", cle: id })?.id));
  const compte = (/** @type {Record<string, string>} */ o) => Object.values(o).reduce((/** @type {Record<string, number>} */ a, x) => ((a[x] = (a[x] ?? 0) + 1), a), {});
  const nFiche = compte(fiche), nAvant = compte(ficheSansCadre); // fiche : cadre large sur ordinateur, choix ordinaire au téléphone
  const lignes = photos.map((/** @type {any} */ p) => {
    const m = px[p.id], larg = LARGEUR_PUBLIEE(p), ou = [haut === p.id && "haut de Home", nFiche[p.id] && `fiche sur ordinateur (${nFiche[p.id]} sur ${ids.length})`, nAvant[p.id] && `fiche au téléphone (${nAvant[p.id]} sur ${ids.length})`, cartes.has(p.id) && "cartes de Home", p.mode === "bord" && "réglage de la photo de fond"].filter(Boolean);
    const proches = photos.filter((/** @type {any} */ q) => q.id !== p.id && dist(m.dhash, px[q.id].dhash) <= SEUILS.dhash).map((/** @type {any} */ q) => `${q.id} (${dist(m.dhash, px[q.id].dhash)} bits)`);
    const defauts = [];
    if (larg < SEUILS.largeur && ou.length) defauts.push({ type: "faible (définition)", texte: `publiée à ${larg} px de large (${m.w} × ${m.h}) : agrandie dans un cadre large de 1 248 px (flou sur ordinateur) ; elle suffit aux cartes (406 px, 812 px demandés)${nAvant[p.id] ? ` ; sur ordinateur, remplacée par une photo large sur ses ${nAvant[p.id]} fiches (gardée au téléphone)` : ""}`, remplacement: `original en paysage d'au moins 1 600 px de large (2 576 px comme les autres), même sujet${m.h > m.w ? ` ; à défaut, l'original actuel (${p.w} × ${p.h}) publié à ${Math.min(p.w, 1600)} px de large, toujours sous 1 600` : ""}` });
    if (proches.length) defauts.push({ type: "répétitive (image)", texte: `presque la même image que ${proches.join(", ")}`, remplacement: "autre cadrage ou autre scène, même sujet" });
    return { id: p.id, fichier: m.fichier, mode: p.mode, sujet: p.sujet, larg, w: m.w, h: m.h, nettete: m.nettete, luminance: m.luminance, contraste: m.contraste, ou, defauts, aRegarder: m.nettete < SEUILS.netteteARegarder };
  });
  return { photos: lignes, fiches: ids.length, diversite: Object.keys(nFiche).length, diversiteAvant: Object.keys(nAvant).length, maxFiche: Math.max(...Object.values(nFiche)), haut, nFiche };
}

export function rapport(a = analyser()) {
  const d = a.photos.filter((p) => p.defauts.length), r = [];
  r.push("# Audit des photos d'interface (phase 12, P12-P02)", "",
    "Écrit par `node scripts/audit-photos.mjs` d'après les mesures de `python3 scripts/audit-photos.py` (`data/photos/audit-pixels.json`) et les choix réels des écrans V3 (`pickPhoto`, mêmes appels que `src/app/v3`) ; ne pas modifier à la main : `tests/photos-v3.mjs` compare ce fichier au calcul. Statut : mesures VÉRIFIÉES par programme ; lectures à l'œil marquées INFÉRÉ. Toutes les photos sont des illustrations générées, fournies par Félix (`data/photos/catalogue.json`), marquées « Illustration » à l'écran.", "",
    "## Règles", "",
    `- **Faible (définition)** : affichée en V3 et publiée à moins de ${SEUILS.largeur} px de large ; le haut de Home et la photo de la fiche s'affichent jusqu'à 1 248 px de large sur ordinateur (relevé à 1 280, 1 440 et 1 920 px le 1er janv. 2027 ; contrôlé à 1 440 px par \`tests/bord-v3.mjs\`) : une photo plus étroite y est agrandie. Les cartes de Home (406 px) demandent 812 px : toutes les photos y suffisent. Les photos absentes de la V3 (bateau, espèces, matériel : écrans V2 seulement) ne sont pas jugées sur ce point.`,
    `- **Répétitive (image)** : empreinte visuelle (dHash, 64 bits) à ${SEUILS.dhash} bits ou moins d'une autre photo : presque la même image.`,
    `- **Répétitive (écran)** : moins de ${SEUILS.diversiteFiches} photos différentes pour les ${a.fiches} fiches, en cadre large (ordinateur).`,
    "- **Définition sur ordinateur** : le plafond des fichiers publiés est 1 600 px (PT9-16, srcset 720, 1 200 et 1 600) ; dans un cadre de 1 248 px, la règle T-PERF-07 (« deux fois la largeur affichée, ou le plus grand fichier ») est donc tenue par le fichier de 1 600 px (1,28 fois). Un AVIF n'est gardé que s'il est plus léger que le WebP de même taille, à qualité égale (\`scripts/photos-derives.py\`) : son absence n'est pas un défaut d'image.",
    "- **Générique (choix)** : la photo d'une fiche est choisie sans la situation du spot (lumière, ciel, mer, type de lieu non transmis).",
    `- **À regarder** : netteté mesurée sous ${SEUILS.netteteARegarder} (variance du laplacien à 720 px de large) ; jamais comptée en défaut sans un regard.`, "",
    "## Correction faite (session 6, 1er janv. 2027)", "",
    `- Cadre large (\`pickPhoto\`, option \`cadre: "large"\`, haut de Home, et fiche sur ordinateur seulement, 1 024 px et plus) : une photo publiée à moins de 1 600 px de large n'y va plus ; le choix ordinaire est gardé quand il est net (haut de Home : \`${a.haut}\`, photo validée le 28 déc. 2026, inchangée). Au téléphone, la fiche garde son choix ordinaire (${a.diversiteAvant} photos différentes) ; sur ordinateur, ${a.diversite} photos différentes, la plus fréquente sur ${a.maxFiche} fiches sur ${a.fiches}. Changement à montrer à Félix.`,
    "- Photo de la fiche : taille demandée au navigateur d'après sa vraie largeur (jusqu'à 1 248 px), et non plus celle des cartes (420 px), qui faisait servir un fichier trop petit.", "",
    "## Photos à remplacer (avant validation par Félix)", "",
    "Chaque ligne : l'ancienne photo et son chemin, le défaut, le remplacement attendu, puis la commande complète, à lancer quand Félix aura fourni le nouvel original (aucune substitution avant : PF-31, § PHASE 12).", "");
  for (const p of d) {
    r.push(`### ${p.id}`, "", `- Ancienne photo : \`${p.fichier}\` (${p.mode}, ${p.sujet}) ; affichée en V3 : ${p.ou.length ? p.ou.join(", ") : "nulle part (écrans V2 seulement)"}.`);
    for (const x of p.defauts) r.push(`- Défaut, ${x.type} : ${x.texte}.`, `- Remplacement attendu : ${x.remplacement}.`);
    r.push(`- Commande : \`node scripts/remplacer-photo.mjs ${p.id} <nouvel original>\` (\`--essai\` pour voir les étapes sans rien écrire).`, "");
  }
  r.push("## Défauts de l'ensemble", "",
    `- **Répétitive (écran)** : ${a.diversite} photos différentes pour ${a.fiches} fiches en cadre large, sur ordinateur (la plus fréquente sur ${a.maxFiche} fiches) ${a.diversite < SEUILS.diversiteFiches ? `: sous le seuil de ${SEUILS.diversiteFiches}. Photos supplémentaires à demander à Félix : des paysages du bord d'au moins 1 600 px de large, sans lieu reconnaissable (ni phare, ni port, ni granit), d'abord de nuit, de pluie et d'estuaire, lieux et lumières les moins couverts.` : "."}`,
    "- **Générique (choix)** : la fiche et les cartes choisissent leur photo par le seul identifiant du spot ; le type de lieu (plage, estuaire, falaise…) de la fiche n'est pas transmis : une plage peut montrer une falaise. Proposition à soumettre à Félix (change les photos affichées) : transmettre le type de lieu de la fiche (`lieuOfSpotType`).", "",
    "## Toutes les photos", "", "| Photo | Fichier | Largeur publiée | Netteté | Luminance | Contraste | Affichée en V3 | Verdict |", "| --- | --- | --- | --- | --- | --- | --- | --- |");
  for (const p of a.photos) r.push(`| ${p.id} | \`${p.fichier}\` | ${p.larg} px | ${p.nettete}${p.aRegarder ? " (à regarder)" : ""} | ${p.luminance} | ${p.contraste} | ${p.ou.join(", ") || "—"} | ${p.defauts.map((x) => x.type).join(" ; ") || (p.ou.length ? "aucun défaut mesuré" : "non affichée en V3")} |`);
  r.push("", "Mesures basses de netteté, verdicts à l'œil (INFÉRÉ, à confirmer par Félix) :", "");
  for (const p of a.photos.filter((x) => x.aRegarder)) r.push(`- ${p.id} : ${REGARDEES[p.id] ?? "PAS ENCORE REGARDÉE"}.`);
  r.push("");
  return r.join("\n");
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const texte = rapport(), f = path.join(root, RAPPORT);
  if (process.argv.includes("--verifier")) { if (!fs.existsSync(f) || fs.readFileSync(f, "utf8") !== texte) { console.error(`[audit-photos] ${RAPPORT} n'est plus à jour : node scripts/audit-photos.mjs`); process.exit(1); } console.log(`[audit-photos] ${RAPPORT} à jour`); }
  else { fs.writeFileSync(f, texte); console.log(`[audit-photos] ${RAPPORT} écrit`); }
}
