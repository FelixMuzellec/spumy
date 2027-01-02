// Registre des écarts d'une phase, généré (Félix, 11 déc. 2026 : « gros écarts » ; docs/phases/PHASE-10-CONFORMITE.md,
// points 2 et 3, critère 13). Pour chaque exigence et chaque critère (T-…, AC-…) de la phase : le texte du cahier des
// charges, l'état, les tests cités (existent-ils, passent-ils), l'écran concerné et l'écart observé.
// Le contrôle de clôture (`--cloture`, et tests/pare-feux.mjs dès qu'une phase se dit terminée ou validée) refuse :
// une exigence non acceptée sans report daté de Félix lui-même ; un test cité absent, non lancé ou non vert ; un écart
// d'écran ouvert ; l'absence du rapport de contrôle indépendant et des captures ; un rapport dont les chiffres ne sont
// pas ceux du registre ; une décision de Félix non testée partout où elle s'applique.
// Données de la phase 10 : data/specifications-v3/perimetre-phase-10.json (phase 11 : data/specifications-v3/perimetre-phase-11.json), data/specifications-v3/ecarts-ecrans-phase-10.json (phase 11 : data/specifications-v3/ecarts-ecrans-phase-11.json),
// data/specifications-v3/decisions-testees.json.
// Usage : node scripts/ecarts.mjs [--phase 10] [--executer] [--verifier] [--cloture]
//   (sans option : écrit docs/rapports/v3/PHASE-NN-ECARTS.md ; --executer lance d'abord chaque suite citée et garde
//    son code de sortie dans PHASE-NN-RESULTATS.json ; --verifier : le registre écrit est à jour ; --cloture : code 1
//    tant qu'une condition de clôture manque)
// Un critère est « vert » seulement si un contrôle exécuté et réussi le nomme (tests/controles.mjs, CT-22) : un identifiant
// cité en commentaire ou dans un titre ne compte pas, une exigence dont la marque n'est qu'en commentaire non plus.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import os from "node:os";
import { spawnSync, execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const RACINE_DEFAUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const MOIS = "(?:janv|févr|mars|avr|mai|juin|juil|août|sept|oct|nov|déc)";
export const LIGNE_DATEE = new RegExp(`\\b\\d{1,2}(?:er)? ${MOIS}\\.? \\d{4}`);

/** Lit le dépôt et calcule le registre de la phase. @param {{ racine?: string, phase?: number }} o */
export async function calculer(o = {}) {
  const racine = o.racine ?? RACINE_DEFAUT, phase = o.phase ?? 10, NN = String(phase).padStart(2, "0");
  const existe = (f) => fs.existsSync(path.join(racine, f));
  const lire = (f) => fs.readFileSync(path.join(racine, f), "utf8");
  const { EXIGENCES } = await import(pathToFileURL(path.join(racine, "tests/pare-feux/exigences.mjs")).href + `?r=${Date.now()}`);
  const trac = JSON.parse(lire("data/specifications-v3/tracabilite.json"));
  const perim = existe(`data/specifications-v3/perimetre-phase-${phase}.json`) ? JSON.parse(lire(`data/specifications-v3/perimetre-phase-${phase}.json`)) : { regles: [], reports: {} };
  const ecrans = existe(`data/specifications-v3/ecarts-ecrans-phase-${phase}.json`) ? JSON.parse(lire(`data/specifications-v3/ecarts-ecrans-phase-${phase}.json`)) : { ecarts: [] };
  const journal = lire("docs/DECISIONS_LOG.md").split("\n");
  const resultatsF = `docs/rapports/v3/PHASE-${phase}-RESULTATS.json`;
  const resultats = existe(resultatsF) ? JSON.parse(lire(resultatsF)) : { arbre: null, suites: {} };

  // Commandes réellement lancées par la CI (même lecture que tests/pare-feux.mjs).
  const pkg = JSON.parse(lire("package.json"));
  const ci = fs.readdirSync(path.join(racine, ".github/workflows")).map((w) => lire(`.github/workflows/${w}`)).join("\n");
  const developper = (texte, vus = new Set()) => texte.replace(/npm run (?:-s )?([\w:-]+)/g, (m, n) => { if (vus.has(n) || !pkg.scripts[n]) return m; vus.add(n); return `${m} [${developper(pkg.scripts[n], vus)}]`; });
  const commandesCI = developper(ci);
  const suitesLancees = [...new Set([...commandesCI.matchAll(/(tests\/[\w./-]+\.(?:mjs|py))/g)].map((m) => m[1]))].filter(existe).sort();
  const textes = Object.fromEntries(suitesLancees.map((f) => [f, lire(f)]));
  const ou = (id) => suitesLancees.filter((f) => idsDe(textes[f]).includes(id));
  // Contrôles réussis qui nomment l'identifiant, lors de la dernière exécution de la suite.
  const reussis = (f, id) => resultats.suites[f]?.controles?.[id] ?? 0;
  const sansCommentaires = Object.fromEntries(suitesLancees.map((f) => [f, textes[f].split("\n").filter((l) => !/^\s*(?:\/\/|#|\*|\/\*)/.test(l)).join("\n")]));

  // Cahier des charges : exigences (REQUIREMENTS.md), tests (07), critères (01).
  const req = Object.fromEntries(lire("docs/REQUIREMENTS.md").split("\n").filter((l) => /^\| [A-Z]+-\d+ \|/.test(l)).map((l) => {
    const c = l.split("|").slice(1, -1).map((x) => x.trim()); return [c[0], { texte: c[1], critere: c[4] }]; }));
  const t07 = Object.fromEntries([...lire("docs/specifications-v3/07-ACCEPTATION-ET-TESTS.md").matchAll(/^\| (T-[A-Z]+-\d+) \| (\w) \| (.+?) \| (.+?) \|$/gm)].map((m) => [m[1], { niveau: m[2], texte: m[3], prouve: m[4] }]));
  const ac01 = Object.fromEntries([...lire("docs/specifications-v3/01-PRODUIT-PARCOURS-ECRANS.md").matchAll(/^\| (AC-(?:P\d+|UX)-\d+) \| (.+?) \|$/gm)].map((m) => [m[1], { texte: m[2] }]));

  const perimetre = (id) => { for (const r of perim.regles) if (new RegExp(r.motif).test(id)) return { perimetre: r.perimetre, raison: r.raison }; return { perimetre: "BORD", raison: "" }; };
  // Report décidé par Félix lui-même : une ligne datée du journal, signée Félix, qui cite l'identifiant.
  const report = (id) => {
    const marque = perim.reports?.[id]; if (!marque) return null;
    const l = journal.find((x) => x.includes(marque));
    return { marque, valide: !!l && l.includes(id) && /Félix/.test(l) && LIGNE_DATEE.test(l), ligne: l ?? null };
  };
  const arbre = arbreSources(racine);
  const aJour = resultats.arbre === arbre;
  // Un résultat ne compte que sur l'arbre où il a été obtenu : après une modification des sources, il est « à relancer ».
  const etatSuite = (f) => { const r = resultats.suites[f]; return !r ? "non exécutée" : !aJour ? `${r.code === 0 ? "verte" : "rouge"} le ${resultats.date}, à relancer` : r.code === 0 ? "verte" : `rouge (code ${r.code})`; };

  const dansPhase = (r) => new RegExp(`\\b${phase}\\b`).test(r || "");
  const exigences = Object.entries(trac.exigences).filter(([, v]) => dansPhase(v.realisation)).map(([id, v]) => {
    const e = EXIGENCES[id] ?? null;
    const gardes = (e?.gardes ?? []).map(([f, marque]) => ({ fichier: f, marque, existe: existe(f) && (sansCommentaires[f] ?? lire(f)).includes(marque), lance: f.startsWith("docs/") || f.startsWith(".github/") || suitesLancees.includes(f) || commandesCI.includes(f), suite: suitesLancees.includes(f) ? etatSuite(f) : f.startsWith("tests/") ? "non lancée par la CI" : "document" }));
    return { id, texte: req[id]?.texte ?? "(absente de REQUIREMENTS.md)", critere: req[id]?.critere ?? "", etat: e?.etat ?? "sans état", phaseEcart: e?.phase ?? null, raison: e?.raison ?? e?.note ?? "",
      tests: v.tests, acceptation: v.acceptation, gardes, ...perimetre(id), report: report(id) };
  });
  const ids = new Set([...exigences.flatMap((x) => [...x.tests, ...x.acceptation])]);
  // Tous les tests du 07 à écrire en phase 10 (§ 2 à 7 ; le § 1 liste des suites, le § 8 rien de testable).
  for (const id of Object.keys(t07)) ids.add(id);
  for (const id of Object.keys(trac.criteresHorsRegistre ?? {})) if (id.startsWith("AC-")) ids.add(id);
  for (const id of Object.keys(ac01)) ids.add(id);
  const criteres = [...ids].sort(triId).map((id) => {
    const f = ou(id).filter((x) => reussis(x, id) > 0), cites = ou(id).filter((x) => !f.includes(x));
    return { id, texte: t07[id]?.texte ?? ac01[id]?.texte ?? "(texte absent du cahier des charges)", niveau: t07[id]?.niveau ?? (id.startsWith("AC-") ? "AC" : "?"),
      fichiers: f, suites: f.map(etatSuite), cites, ...perimetre(id), report: report(id),
      exigences: exigences.filter((x) => x.tests.includes(id) || x.acceptation.includes(id)).map((x) => x.id) };
  });
  return { phase, NN, arbre, resultats: { ...resultats, aJour }, exigences, criteres, ecrans, perimetreRegles: perim.regles, suitesLancees };
}

const ID = /(?<![\w-])(?:T-[A-Z]+-\d+|AC-(?:P\d+|UX)-\d+)(?![\w-]|-\d)/g;
/** Identifiants nommés par un texte. @param {string} x @returns {string[]} */
export const idsDe = (x) => [...new Set(x.match(ID) ?? [])];
/** Identifiants qui ouvrent un nom de contrôle. */
const TETE = /^(?:[A-Z][A-Z\d]*(?:-[A-Z\d]+)+(?:\s*[,;]\s*|\s+et\s+)?)+/;
/** Trace d'une suite (tests/controles.mjs) → nombre de contrôles réussis par identifiant ; un identifiant dont un contrôle échoue vaut 0.
 * L'identifiant compte seulement dans la liste d'identifiants qui ouvre le nom (« T-OFF-01, OFF-02 : … ») : « C-59 : test T-OFF-01 défini (07) »
 * ou « BAT-01 ne cite plus T-MIG-01 » contrôlent un document, pas l'application. @param {string} trace */
export function lireTrace(trace) {
  /** @type {Record<string, number>} */
  const n = {}, rouges = new Set();
  for (const l of trace.split("\n")) { const [ok, nom] = l.split("\t"); if (nom) for (const id of idsDe(TETE.exec(nom)?.[0] ?? "")) { if (ok === "1") n[id] = (n[id] ?? 0) + 1; else rouges.add(id); } }
  for (const id of rouges) n[id] = 0;
  return Object.fromEntries(Object.entries(n).sort(([a], [b]) => triId(a, b)));
}

function triId(a, b) { const k = (x) => x.replace(/\d+/g, (n) => n.padStart(3, "0")); return k(a) < k(b) ? -1 : k(a) > k(b) ? 1 : 0; }

/** Empreinte des fichiers qui décident du résultat des tests (sources, tests, données, scripts), hors documents. */
export function arbreSources(racine = RACINE_DEFAUT) {
  try {
    const l = execFileSync("git", ["ls-files", "-s", "--", "src", "tests", "scripts", "data", "assets", "package.json", "package-lock.json", "bord-v3"], { cwd: racine }).toString();
    const sale = execFileSync("git", ["status", "--porcelain", "--", "src", "tests", "scripts", "data", "assets", "package.json", "package-lock.json", "bord-v3"], { cwd: racine }).toString().trim();
    return crypto.createHash("sha256").update(l).digest("hex").slice(0, 16) + (sale ? "+modifié" : "");
  } catch { return "inconnu"; }
}

const acceptee = (x) => x.etat === "accepte" && x.gardes.length > 0 && x.gardes.every((g) => g.existe && g.lance && (g.suite === "verte" || g.suite === "document"));
const testVert = (c) => c.fichiers.length > 0 && c.suites.every((s) => s === "verte");

/** Conditions de clôture manquantes (liste vide : la phase peut être soumise à Félix). */
export function cloture(reg, o = {}) {
  const racine = o.racine ?? RACINE_DEFAUT, existe = (f) => fs.existsSync(path.join(racine, f)), lire = (f) => fs.readFileSync(path.join(racine, f), "utf8");
  const m = [];
  if (!reg.resultats.aJour) m.push(`résultats des suites absents ou périmés (node scripts/ecarts.mjs --executer) : arbre ${reg.resultats.arbre ?? "aucun"} ≠ ${reg.arbre}`);
  for (const x of reg.exigences) {
    if (x.report?.valide) continue;
    if (x.report && !x.report.valide) m.push(`${x.id} : report invoqué sans ligne datée de Félix au journal qui le cite`);
    else if (!acceptee(x)) m.push(`${x.id} : ${x.etat}${x.etat === "accepte" ? " sans test cité présent, lancé et vert" : ""}${x.perimetre !== "BORD" ? ` (${x.perimetre} : report à décider par Félix)` : ""}`);
  }
  for (const c of reg.criteres) {
    if (c.report?.valide) continue;
    if (!testVert(c)) m.push(`${c.id} : ${c.fichiers.length ? `suite ${c.suites.join(", ")}` : c.cites.length ? `cité dans ${c.cites.join(", ")}, sans contrôle réussi qui le nomme` : "absent des tests"}${c.perimetre !== "BORD" ? ` (${c.perimetre} : report à décider par Félix)` : ""}`);
  }
  for (const e of reg.ecrans.ecarts ?? []) {
    if (e.etat === "ouvert") m.push(`écran ${e.ecran} : écart ouvert « ${e.ecart} »`);
    else if (e.etat === "corrige" && !(Array.isArray(e.test) && existe(e.test[0]) && lire(e.test[0]).includes(e.test[1]))) m.push(`écran ${e.ecran} : corrigé sans test qui l'empêche de revenir`);
    else if (e.etat === "decide" && !lire("docs/DECISIONS_LOG.md").split("\n").some((l) => e.decision && l.includes(e.decision) && /Félix/.test(l) && LIGNE_DATEE.test(l))) m.push(`écran ${e.ecran} : « décidé » sans ligne datée de Félix`);
  }
  const cap = reg.ecrans.captures;
  if (!cap || !existe(cap) || fs.readdirSync(path.join(racine, cap)).filter((f) => /\.(png|jpe?g|webp)$/.test(f)).length < 6) m.push(`captures comparées absentes (${cap ?? "dossier non déclaré"})`);
  if (!existe(`docs/rapports/v3/PHASE-${reg.phase}-CONTROLE.md`)) m.push(`rapport de contrôle indépendant absent : docs/rapports/v3/PHASE-${reg.phase}-CONTROLE.md`);
  const rap = `docs/rapports/v3/PHASE-${reg.phase}.md`;
  if (!existe(rap) || !lire(rap).includes(chiffres(reg))) m.push(`rapport ${rap} : il ne reprend pas les chiffres du registre (« ${chiffres(reg)} »)`);
  for (const d of decisionsATester(racine)) for (const [f, marque] of d.gardes) if (!existe(f) || !lire(f).includes(marque)) m.push(`décision de Félix « ${d.decision} » non testée : ${f} ne contient pas « ${marque} »`);
  return m;
}

/** Décisions de Félix qui doivent être testées partout où elles s'appliquent (critère 13). */
export function decisionsATester(racine = RACINE_DEFAUT) {
  const f = path.join(racine, "data/specifications-v3/decisions-testees.json");
  return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")).decisions : [];
}

/** Phrase de chiffres que le rapport de phase doit reprendre telle quelle. */
export function chiffres(reg) {
  const n = reg.exigences.length, a = reg.exigences.filter(acceptee).length, r = reg.exigences.filter((x) => x.report?.valide).length;
  const c = reg.criteres.length, v = reg.criteres.filter(testVert).length, cr = reg.criteres.filter((x) => x.report?.valide && !testVert(x)).length;
  const o = (reg.ecrans.ecarts ?? []).filter((e) => e.etat === "ouvert").length;
  return `Registre : ${a} exigences acceptées sur ${n}, ${r} reportées par Félix ; ${v} critères verts sur ${c}, ${cr} reportés par Félix ; ${o} écarts d'écran ouverts.`;
}

const cel = (s) => String(s ?? "").replace(/\|/g, "\\|").replace(/\n/g, " ");
/** Registre lisible. */
export function rendre(reg) {
  const L = [];
  L.push(`# Phase ${reg.phase} : registre des écarts (généré)`, "",
    `Généré par \`node scripts/ecarts.mjs --phase ${reg.phase}\` ; ne pas modifier à la main (contrôlé par \`tests/pare-feux.mjs\`). Méthode : \`docs/phases/PHASE-10-CONFORMITE.md\`. Sources : \`data/specifications-v3/tracabilite.json\`, \`docs/REQUIREMENTS.md\`, \`tests/pare-feux/exigences.mjs\`, \`07-ACCEPTATION-ET-TESTS.md\`, \`01-PRODUIT-PARCOURS-ECRANS.md\`, \`data/specifications-v3/perimetre-phase-${reg.phase}.json\`, \`data/specifications-v3/ecarts-ecrans-phase-${reg.phase}.json\`.`, "",
    `**${chiffres(reg)}**`, "",
    `Résultats des suites : ${reg.resultats.date ? `exécutées le ${reg.resultats.date} sur l'arbre \`${reg.resultats.arbre}\`` : "jamais exécutées"} (« verte » = la suite entière sort avec le code 0 ; un critère ne compte que si un contrôle réussi de cette suite le nomme). Un état « accepte » ne compte que si chaque test cité existe, est lancé par la CI et passe. Hors BORD, un élément reste bloquant jusqu'au report décidé par Félix lui-même (ligne datée du journal qui le cite).`, "");
  const parEtat = {}; for (const x of reg.exigences) parEtat[x.etat] = (parEtat[x.etat] ?? 0) + 1;
  L.push("## Synthèse", "", "| Mesure | Nombre |", "| --- | --- |",
    `| Exigences de la phase ${reg.phase} (tracabilite.json) | ${reg.exigences.length} |`,
    ...Object.entries(parEtat).sort().map(([k, v]) => `| … état \`${k}\` | ${v} |`),
    `| … acceptées avec tests présents, lancés et verts | ${reg.exigences.filter(acceptee).length} |`,
    `| Critères T- et AC- | ${reg.criteres.length} |`,
    `| … nommés par aucun contrôle réussi | ${reg.criteres.filter((c) => !c.fichiers.length).length} |`,
    `| … présents et verts | ${reg.criteres.filter(testVert).length} |`,
    `| … hors BORD (à présenter à Félix) | ${reg.criteres.filter((c) => c.perimetre !== "BORD").length} |`,
    `| Écarts d'écran ouverts | ${(reg.ecrans.ecarts ?? []).filter((e) => e.etat === "ouvert").length} |`, "");
  L.push("## Exigences", "", "| Id | Cahier des charges | Périmètre | État | Tests cités (existe · lancé · suite) | Écart |", "| --- | --- | --- | --- | --- | --- |");
  for (const x of reg.exigences) {
    const g = x.gardes.map((g) => `\`${g.fichier}\` « ${cel(g.marque.slice(0, 50))} » ${g.existe ? "✓" : "✗ absent"} · ${g.lance ? "✓" : "✗"} · ${g.suite}`).join("<br>") || "aucun";
    const ecart = x.report?.valide ? `reporté par Félix : ${cel(x.report.marque)}` : acceptee(x) ? "—" : cel(`${x.raison}${x.phaseEcart ? ` (écrit pour la phase ${x.phaseEcart} : non décidé par Félix)` : ""}`) || "à faire";
    L.push(`| ${x.id} | ${cel(x.texte)} | ${x.perimetre} | ${x.etat}${acceptee(x) ? " ✓" : ""} | ${g} | ${ecart} |`);
  }
  L.push("", "## Critères d'acceptation et tests (07, 01)", "", "| Id | Niveau | Cahier des charges | Exigences | Périmètre | Tests | État |", "| --- | --- | --- | --- | --- | --- | --- |");
  for (const c of reg.criteres) L.push(`| ${c.id} | ${c.niveau} | ${cel(c.texte.slice(0, 220))} | ${c.exigences.join(", ")} | ${c.perimetre} | ${c.fichiers.map((f, i) => `\`${f}\` (${c.suites[i]})`).join("<br>") || (c.cites.length ? `cité sans contrôle réussi : ${c.cites.map((f) => `\`${f}\``).join(", ")}` : "absent")} | ${c.report?.valide ? "reporté par Félix" : testVert(c) ? "vert" : c.fichiers.length ? "présent, non vert" : "**manque**"} |`);
  L.push("", "## Écrans", "", `Captures : \`${reg.ecrans.captures}\`.`, "", "| Écran | Largeur | Référence | Écart observé | Captures | État |", "| --- | --- | --- | --- | --- | --- |");
  for (const e of reg.ecrans.ecarts ?? []) L.push(`| ${cel(e.ecran)} | ${cel(e.largeur)} | ${cel(e.reference)} | ${cel(e.ecart)} | ${(e.captures ?? []).map((x) => `\`${x}\``).join(" ")} | ${e.etat}${e.test ? ` (\`${e.test[0]}\`)` : ""} |`);
  if (!(reg.ecrans.ecarts ?? []).length) L.push("| — | — | — | comparaison à faire | — | — |");
  L.push("");
  return L.join("\n");
}

/** Lignes utiles d'une suite rouge : ses contrôles en échec (« ✗ », 15 au plus), la fin de sa sortie d'erreur (exception, délai dépassé ; 20 lignes
 * au plus, sans redite), l'erreur de lancement et le signal. Écrites dans un fichier versionné : aucun chemin de machine (Linux, macOS, Windows,
 * CI) ni rien qui ressemble à un secret (jeton, clé, mot de passe, en-tête d'autorisation) n'y reste (revue croisée, session 8).
 * @param {{ stdout: string | null, stderr: string | null, signal?: string | null, error?: Error }} r @returns {string[]} */
export function sortieRouge(r) {
  const net = (/** @type {string} */ l) => l
    .replace(/[A-Za-z]:\\(?:[^\\\n]+\\)*?((?:tests|scripts|src|node_modules)\\[^\s:()"'`]*)/g, "$1")
    .replace(/\/(?:[^/\n]+\/)*?((?:tests|scripts|src|node_modules)\/[^\s:()"'`]*)/g, (x, y) => (/^\/\//.test(x) ? x : y))
    .replace(/[A-Za-z]:\\(?:Users\\[^\\\n]+)?[^\s"'`]*/g, "…")
    .replace(/\/(?:home|Users)\/[^/\n]+[^\s"'`]*|\/(?:root|tmp|private|var|opt|github|__w|mnt|srv|workspace)\b[^\s"'`]*/g, "…")
    .replace(/\b(?:gh[pousr]_[A-Za-z0-9]{10,}|github_pat_[A-Za-z0-9_]{10,}|sk-[A-Za-z0-9_-]{10,}|xox[abpr]-[A-Za-z0-9-]{10,}|AKIA[0-9A-Z]{12,})/g, "[masqué]")
    .replace(/\b(Bearer|Basic)\s+[^\s,;]+/gi, "$1 [masqué]")
    .replace(/\b(token|access_token|apikey|api_key|key|secret|password|passwd|pwd)(\s*[=:]\s*)("[^"]*"|'[^']*'|[^\s&,;]+)/gi, "$1$2[masqué]")
    .slice(0, 400);
  const echecs = [...new Set(`${r.stdout ?? ""}\n${r.stderr ?? ""}`.split("\n").map((l) => l.trim()).filter((l) => l.startsWith("✗")))].slice(0, 15);
  const fin = (r.stderr ?? "").split("\n").filter((l) => l.trim() && !echecs.includes(l.trim())).slice(-20);
  return [...echecs, ...(fin.length ? ["— fin de la sortie d'erreur :", ...fin] : []), ...(r.error ? [`— lancement en échec : ${r.error.message}`] : []), ...(r.signal ? [`— arrêtée par le signal ${r.signal}`] : [])].map(net);
}

/** Lance chaque suite citée et garde son code de sortie. `SPUMY_REGISTRE_EN_COURS` : tests/pare-feux.mjs ne juge pas, pendant ce passage, les registres
 * et les clôtures qu'il est en train de refaire (sinon une exigence qu'il garde, UX-03, restait rouge en boucle : session 6 de la phase 11). */
function executer(reg, racine) {
  const pkg = JSON.parse(fs.readFileSync(path.join(racine, "package.json"), "utf8"));
  const citees = new Set([...reg.exigences.flatMap((x) => x.gardes.map((g) => g.fichier)), ...reg.criteres.flatMap((c) => [...c.fichiers, ...c.cites])].filter((f) => reg.suitesLancees.includes(f)));
  const suites = {};
  for (const f of [...citees].sort()) {
    const s = Object.entries(pkg.scripts).filter(([, c]) => c.includes(f) && !/^npm run/.test(c)).sort((a, b) => a[1].length - b[1].length)[0];
    const cmd = s ? `npm run -s ${s[0]}` : f.endsWith(".py") ? `python3 -I ${f}` : `node ${f}`;
    const trace = path.join(os.tmpdir(), `spumy-controles-${process.pid}.txt`); fs.writeFileSync(trace, "");
    const t0 = Date.now(), r = spawnSync("bash", ["-c", cmd], { cwd: racine, encoding: "utf8", maxBuffer: 512e6, env: { ...process.env, SPUMY_CONTROLES: trace, SPUMY_REGISTRE_EN_COURS: String(reg.phase) } });
    suites[f] = { commande: cmd, code: r.status, secondes: Math.round((Date.now() - t0) / 1000), controles: lireTrace(fs.readFileSync(trace, "utf8")) };
    fs.rmSync(trace, { force: true });
    console.log(`${r.status === 0 ? "✓" : "✗"} ${f} (${cmd}, ${suites[f].secondes} s, code ${r.status})`);
    // Sortie d'une suite rouge gardée dans le registre (phase 12, session 8) : au registre 11 de la session 7, acces-v3 était rouge sans aucun
    // contrôle nommé en échec (tous ses identifiants comptés réussis), donc arrêté par une exception, et sa sortie était perdue avec la machine.
    if (r.status !== 0) { suites[f].sortie = sortieRouge(r); console.log(suites[f].sortie.join("\n")); }
  }
  return { arbre: arbreSources(racine), date: new Date().toISOString().slice(0, 16).replace("T", " ") + " UTC", suites };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2), phase = a.includes("--phase") ? Number(a[a.indexOf("--phase") + 1]) : 10;
  let reg = await calculer({ phase });
  const fichier = path.join(RACINE_DEFAUT, `docs/rapports/v3/PHASE-${phase}-ECARTS.md`);
  if (a.includes("--executer")) {
    if (reg.arbre.endsWith("+modifié")) { console.error("✗ sources modifiées non commitées : committer avant --executer"); process.exit(2); }
    fs.writeFileSync(path.join(RACINE_DEFAUT, `docs/rapports/v3/PHASE-${phase}-RESULTATS.json`), JSON.stringify(executer(reg, RACINE_DEFAUT), null, 2) + "\n");
    reg = await calculer({ phase });
  }
  if (a.includes("--verifier")) {
    const ok = fs.existsSync(fichier) && fs.readFileSync(fichier, "utf8") === rendre(reg);
    console.log(ok ? `✓ registre à jour (${chiffres(reg)})` : `✗ registre périmé : node scripts/ecarts.mjs --phase ${phase}`); process.exit(ok ? 0 : 1);
  }
  fs.writeFileSync(fichier, rendre(reg));
  console.log(chiffres(reg));
  if (a.includes("--cloture")) { const m = cloture(reg); console.log(m.length ? `✗ clôture refusée, ${m.length} conditions manquent :\n${m.map((x) => `  - ${x}`).join("\n")}` : "✓ clôture possible"); process.exit(m.length ? 1 : 0); }
}
