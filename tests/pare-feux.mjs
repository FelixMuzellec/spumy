// Pare-feux des consignes de Félix (demande du 25 nov. 2026, 6 h 32) : le registre tests/pare-feux/regles.mjs dit, pour
// chaque consigne et chaque version de l'application, quel contrôle la fait respecter. Ce test vérifie le registre
// lui-même (couverture, versions, contrôles présents et lancés, échéances), puis exécute les contrôles directs qui n'ont
// pas leur place dans un autre test. Écrit docs/regles/PARE-FEUX.md (tableau lisible, généré depuis le registre).
// Usage : node tests/pare-feux.mjs [--ecrire]        (--ecrire : régénère docs/regles/PARE-FEUX.md et EXIGENCES.md)
//         node tests/pare-feux.mjs --instantane      (ajoute les nouvelles décisions validées à l'instantané ; n'en retire aucune)
//         node tests/pare-feux.mjs --instantane-moteur "<raison approuvée par Félix>"   (enregistre une modification du moteur)
import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { VERSIONS, REGLES, SANS_REGLE, INTERFACE_V3, PLANCHERS_GRAPHIQUES, FILTRES_INTERDITS, WORKFLOWS_INSCRITS, RAPPORTS_DEPUIS } from "./pare-feux/regles.mjs";
import { EXIGENCES } from "./pare-feux/exigences.mjs";
import { KPIS } from "./pare-feux/kpis.mjs";
import { COMPLEXITE } from "./pare-feux/complexite.mjs";
import { paquet, exigencesDeLaPhase } from "../scripts/contexte.mjs";
import { rendreDoc as rendreKpi, atteint as kpiAtteint } from "../scripts/kpi/mesurer.mjs";
import { fichiersSansUsage, gardesAuRegistre } from "../scripts/pare-feux/inutiles.mjs";
import { verifierBranche, phaseAutorisee } from "../scripts/pare-feux/branche.mjs";
import { verifierMessage, verifierPlage } from "../scripts/pare-feux/commits.mjs";
import { calculer as calculerEcarts, rendre as rendreEcarts, cloture as clotureEcarts, decisionsATester, lireTrace, sortieRouge } from "../scripts/ecarts.mjs";

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const lire = (f) => fs.readFileSync(path.join(RACINE, f), "utf8");
const existe = (f) => fs.existsSync(path.join(RACINE, f));
const git = (...a) => execFileSync("git", a, { cwd: RACINE }).toString().trim();
const fichiers = (...chemins) => git("ls-files", "--cached", "--others", "--exclude-standard", "--", ...chemins).split("\n").filter((f) => f && existe(f));
let ok = 0, ko = 0;
const t = (nom, cond, detail = "") => { if (cond) ok++; else { ko++; console.log(`   ✗ ${nom}${detail ? " — " + detail : ""}`); } };
const arg = process.argv[2];

const JOURNAL = lire("docs/DECISIONS_LOG.md");
const CLAUDE = lire("CLAUDE.md");
const ETATS = new Set(["controle", "prevu", "sansObjet", "manuel"]);

// ——— 1. Sources de consignes : chacune a sa règle, ou sa raison d'en être dépourvue ———
const index = [...JOURNAL.matchAll(/^\| (V3-\d{3}) \| ([^|]*) \| ([^|\n]*) \|$/gm)].map((m) => ({ id: m[1], statut: m[3] }));
const valide = (s) => /VALIDÉE|APPLIQUÉE|EXÉCUTÉE|exécutée/.test(s);
const lignesDatees = [...JOURNAL.matchAll(/^\| — \| (.*)$/gm)].map((m) => {
  const d = /((?:\d{1,2}|1er) (?:(?:nov|déc)\. 2026|janv\. 2027))[^0-9]{1,4}(\d{1,2}) h (\d{2})/.exec(m[1]); // novembre et décembre 2026, janvier 2027
  return d ? `${d[1]}, ${d[2]} h ${d[3]}` : null;
});
const section = (txt, titre) => (txt.split(/^## /m).find((s) => s.startsWith(titre)) || "");
const pucesClaude = ["Règles absolues", "Dépôt"].flatMap((s) => [...section(CLAUDE, s).matchAll(/^- (.+)$/gm)].map((m) => m[1]));
const decisionsV2 = [...section(JOURNAL, "Décisions V2 encore en vigueur").matchAll(/^\| (?!Décision V2|---)([^|]+) \|/gm)].map((m) => m[1].trim());
const sourcesRegles = REGLES.flatMap((r) => r.sources);
const couvert = (cle) => sourcesRegles.includes(cle) || cle in SANS_REGLE;

t("journal : index des décisions lu (V3-001 au moins)", index.some((d) => d.id === "V3-001"), String(index.length));
for (const d of index.filter((x) => valide(x.statut))) t(`décision validée ${d.id} : une règle la fait respecter, ou SANS_REGLE dit pourquoi`, couvert(d.id));
t("journal : chaque ligne datée porte sa date et son heure", lignesDatees.every(Boolean), String(lignesDatees.filter((x) => !x).length));
for (const cle of lignesDatees.filter(Boolean)) t(`consigne datée de Félix « ${cle} » : une règle la fait respecter, ou SANS_REGLE dit pourquoi`, couvert(cle));
t("CLAUDE.md : règles absolues et règles du dépôt lues", pucesClaude.length >= 12, String(pucesClaude.length));
for (const p of pucesClaude) {
  const r = sourcesRegles.filter((s) => s.startsWith("CLAUDE.md « ")).map((s) => s.slice(12, -2));
  t(`CLAUDE.md « ${p.slice(0, 50)}… » : une règle la fait respecter`, r.some((x) => p.startsWith(x)));
}
for (const d of decisionsV2) t(`décision V2 en vigueur « ${d.slice(0, 50)} » : une règle la fait respecter`, sourcesRegles.some((s) => s.startsWith("V2 « ") && d.startsWith(s.slice(5, -2))));
for (const s of sourcesRegles) {
  if (/^V3-\d{3}$/.test(s)) t(`source ${s} citée par une règle : elle existe au journal`, index.some((d) => d.id === s));
  else if (/nov\. 2026/.test(s)) t(`source datée « ${s} » citée par une règle : elle existe au journal`, lignesDatees.includes(s));
}

// ——— 2. Chaque règle dit ce qu'elle devient dans chaque version ; ses contrôles existent et sont lancés ———
const pkg = JSON.parse(lire("package.json"));
const ci = fs.readdirSync(path.join(RACINE, ".github/workflows")).map((w) => lire(`.github/workflows/${w}`)).join("\n");
const developper = (texte, vus = new Set()) => texte.replace(/npm run (?:-s )?([\w:-]+)/g, (m, n) => {
  if (vus.has(n) || !pkg.scripts[n]) return m; vus.add(n); return `${m} [${developper(pkg.scripts[n], vus)}]`;
});
const commandesCI = developper(ci);
const lancesCI = (f) => commandesCI.includes(f);
const lanceParUnTest = (f) => [...commandesCI.matchAll(/(tests\/[\w./-]+\.(?:mjs|py))/g)].map((m) => m[1]).filter(existe)
  .some((g) => g !== f && new RegExp(`(?:from|import\\()\\s*["'\`][^"'\`]*/${path.basename(f).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}["'\`]`).test(lire(g)));   // importé (import réel) par un test lancé
const crochetsActives = /git config core\.hooksPath \.githooks/.test(CLAUDE);
// Critère 13 de la phase 10 (Félix, 11 déc. 2026, 11 h 22) : une phase n'est plus lue comme close parce que son rapport
// existe ; il faut aussi son statut de clôture validé (tableau « État des phases V3 » de la continuité : VALIDATED, TESTED
// ou « close »). Un rapport « IN PROGRESS » ou « soumis » laisse la phase ouverte.
const statutPhase = (n) => [...lire("SPUMY_AUDIT_CONTINUITY.md").matchAll(/^\| (\d+)\. [^|]*\| ([^|]*)\|/gm)].find((m) => Number(m[1]) === n)?.[2].replace(/\*/g, "").trim() ?? "";
const valideeParFelix = (n) => /^(VALIDATED|TESTED|close)\b/.test(statutPhase(n));
const rapportsClos = new Set(fs.readdirSync(path.join(RACINE, "docs/rapports/v3")).map((f) => /^PHASE-(\d+)\.md$/.exec(f)).filter(Boolean).map((m) => Number(m[1])).filter(valideeParFelix));
const ids = new Set();
for (const r of REGLES) {
  t(`${r.id} : identifiant unique`, !ids.has(r.id)); ids.add(r.id);
  t(`${r.id} : titre et au moins une source`, !!r.titre && r.sources.length > 0);
  t(`${r.id} : portée « produit » ou « depot »`, ["produit", "depot"].includes(r.portee), r.portee);
  const cles = r.portee === "depot" ? ["toutes"] : Object.keys(VERSIONS);
  t(`${r.id} : situé pour ${r.portee === "depot" ? "toutes les versions" : "chaque version (" + cles.join(", ") + ")"}`,
    JSON.stringify(Object.keys(r.versions).sort()) === JSON.stringify([...cles].sort()), Object.keys(r.versions).join(", "));
  for (const [v, e] of Object.entries(r.versions)) {
    t(`${r.id} ${v} : état connu`, ETATS.has(e.etat), e.etat);
    if (e.etat === "sansObjet" || e.etat === "manuel") t(`${r.id} ${v} : raison écrite`, !!e.raison);
    if (e.etat === "prevu") {
      t(`${r.id} ${v} : phase d'échéance et raison`, Number.isInteger(e.phase) && !!e.raison);
      t(`${r.id} ${v} : la phase ${e.phase} n'est pas close sans ce pare-feu (prévu : ${e.raison.slice(0, 60)}…)`, !rapportsClos.has(e.phase));
    }
    if (e.etat === "controle") {
      t(`${r.id} ${v} : au moins un contrôle`, e.gardes?.length > 0);
      if (e.aCompleter) t(`${r.id} ${v} : la phase ${e.aCompleter.phase} n'est pas close sans le complément (${e.aCompleter.quoi})`, !rapportsClos.has(e.aCompleter.phase));
      for (const [f, marque] of e.gardes || []) {
        t(`${r.id} ${v} : contrôle ${f} présent`, existe(f));
        if (!existe(f)) continue;
        t(`${r.id} ${v} : ${f} contient toujours « ${marque.slice(0, 60)} »`, lire(f).includes(marque));
        if (f.startsWith(".githooks/")) t(`${r.id} ${v} : crochet ${f} exécutable et activé par l'entrée de session de CLAUDE.md`, (fs.statSync(path.join(RACINE, f)).mode & 0o111) !== 0 && crochetsActives);
        else if (!f.startsWith(".github/") && !f.startsWith("docs/")) t(`${r.id} ${v} : ${f} lancé par la CI`, lancesCI(f) || lanceParUnTest(f));
      }
    }
  }
}

// ——— 3. Non-retour : une décision validée n'est jamais retirée ni rétrogradée (PF-04) ———
const INSTANTANE = "tests/pare-feux/decisions-validees.json";
const snap = existe(INSTANTANE) ? JSON.parse(lire(INSTANTANE)) : { decisions: [] };
if (arg === "--instantane") {
  const nouv = index.filter((d) => valide(d.statut) && !snap.decisions.includes(d.id)).map((d) => d.id);
  snap.decisions = [...snap.decisions, ...nouv];
  fs.writeFileSync(path.join(RACINE, INSTANTANE), JSON.stringify({ "//": "Décisions validées (PF-04) : la liste ne fait que grandir ; node tests/pare-feux.mjs --instantane", decisions: snap.decisions }, null, 2) + "\n");
  console.log(`[pare-feux] instantané : ${nouv.length} décision(s) ajoutée(s)`);
}
for (const id of snap.decisions) {
  const d = index.find((x) => x.id === id);
  t(`décision validée retirée ou rétrogradée : ${id}`, !!d && (valide(d.statut) || /remplacée|REMPLACÉE/.test(d.statut)), d ? d.statut : "absente du journal");
}
for (const d of index.filter((x) => valide(x.statut))) t(`décision validée ${d.id} inscrite à l'instantané (node tests/pare-feux.mjs --instantane)`, snap.decisions.includes(d.id));

// ——— 4. Contrôles directs ———
// PF-06 : aucun fichier sans usage ni raison inscrite au registre de nettoyage.
{ const garde = gardesAuRegistre();
  for (const f of fichiersSansUsage()) t(`fichier sans usage : ${f} (le supprimer, ou l'inscrire avec sa raison à docs/socle/NETTOYAGE.md)`, garde.includes(f) || garde.includes(path.basename(f))); }

// PF-13, PF-14 : modèle des branches et phases autorisées.
{ const max = phaseAutorisee();
  const cas = [["claude/v3-phase-07-enrichissement-halieutique", max >= 7], ["claude/v3-suivi-pare-feux", true], [`claude/v3-phase-${String(max + 1).padStart(2, "0")}-suite`, false],
    ["claude/V3-phase-7-x", false], ["claude/v3-phase-7-x", false], ["claude/v3-phase-07-Sujet", false], ["main", false], ["claude/v9-suivi-x", false], ["claude/v2-phase-14-x", false]];
  for (const [nom, attendu] of cas) t(`nom de branche hors modèle ou phase non autorisée : « ${nom} » ${attendu ? "admis" : "refusé"}`, (verifierBranche(nom).erreurs.length === 0) === attendu, verifierBranche(nom).erreurs.join(" ; "));
  t("phase non autorisée : jamais de phase 8 sans son propre jeton", !/PROCEED TO PHASE 8/.test(JOURNAL) ? verifierBranche("claude/v3-phase-08-calibration").erreurs.length > 0 : true);
  const courante = (() => { try { return git("symbolic-ref", "--short", "-q", "HEAD"); } catch { return ""; } })();
  if (courante && courante !== "main") t(`nom de branche hors modèle : branche courante « ${courante} »`, verifierBranche(courante).erreurs.length === 0, verifierBranche(courante).erreurs.join(" ; ")); }

// PF-15 : lignes d'attribution.
{ const fin = "\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_012YoZxq9fP3Y2tP8J77hw9T\n";
  t("lignes d'attribution : un message complet est admis", verifierMessage("Titre" + fin).length === 0);
  t("lignes d'attribution : sans la ligne de session, refusé", verifierMessage("Titre\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\n").length > 0);
  t("lignes d'attribution : lignes ailleurs qu'à la fin, refusé", verifierMessage("Titre" + fin + "\nsuite").length > 0);
  let base = ""; try { base = git("rev-parse", "--verify", "-q", "origin/main"); } catch { /* clone sans origin/main */ }
  if (base) { const f = verifierPlage(`${base}..HEAD`, RACINE); t("lignes d'attribution : chaque commit de Claude depuis main", f.length === 0, f.slice(0, 3).join(" | ")); } }

// Textes de l'interface V3.
const fichiersV3 = fichiers(...INTERFACE_V3).filter((f) => /\.(jsx?|css|html)$/.test(f));
const texteV3 = fichiersV3.map((f) => [f, lire(f)]);
t("interface V3 : fichiers trouvés", fichiersV3.length > 5, String(fichiersV3.length));
// PF-02 : pas de courbe de profondeur sans données réelles.
for (const [f, x] of texteV3) t(`courbe de profondeur dans l'interface V3 : ${f}`, !/isobath|bathym|courbes? (de|des) (niveau|profondeur)|depth[-_ ]?(curve|contour|line)/i.test(x));
// PF-09 : aucun découpage géographique. Exceptions : noms d'institutions, pas des découpages.
// Phase 12 (P12-B01) : interface intégrée comprise ; une négation (« aucune région privilégiée », « ni région par défaut », « jamais une région
// par défaut », POS-02) et la vigilance de Météo-France, publiée par département (donnée lue, jamais un découpage du produit), ne découpent rien.
const EXCEPTIONS_GEO = [/Région \(inventaire du patrimoine/g, /\b(aucune|ni|jamais une) région (privilégiée|par défaut)/gi, /vigilance du département de chaque spot/g];
for (const [f, x] of texteV3) { const y = EXCEPTIONS_GEO.reduce((s, re) => s.replace(re, ""), x);
  t(`découpage géographique dans l'interface V3 : ${f}`, !/\b(secteurs?|régions?|départements?)\b/i.test(y), (/\b(secteurs?|régions?|départements?)\b.{0,40}/i.exec(y) || [""])[0]); }
// PF-11 : le slogan, une seule fois, en tête de Home.
for (const racine of INTERFACE_V3) { const occ = texteV3.filter(([f, x]) => f.startsWith(`${racine}/`) && x.includes("Read the sea")).map(([f]) => f);
  t(`slogan écrit ailleurs qu'en tête de Home (${racine}) : une seule occurrence, dans home.jsx`, occ.length === 1 && occ[0].endsWith("home.jsx"), occ.join(", ")); }

// K-29, P12-B14 : les cinq fonctions du prototype à réécrire (effets.js#terrain, app.jsx#App, geomap.jsx#GeoMap, geomap.jsx#Ring, modele.js#favorability)
// ne sont jamais reprises par l'application intégrée : aucun fichier de src/app/v3 ni de src/bateau/v3 n'importe le prototype.
{ const integ = fichiers("src/app/v3", "src/bateau/v3").filter((f) => /\.(jsx?|mjs)$/.test(f)), avec = integ.filter((f) => /from\s+["'][^"']*prototype-v3\//.test(lire(f)));
  t("K-29, P12-B14 : l'application intégrée n'importe rien du prototype", integ.length > 10 && avec.length === 0, avec.join(", ")); }

// PF-10 : chaque icône de guide V2 est l'icône SPUMY (logo de Félix), à l'octet près.
{ const ref = fs.readFileSync(path.join(RACINE, "icon-192.png"));
  const guides = fichiers("assets").map((f) => /^assets\/([a-z]+)-192\.png$/.exec(f)).filter(Boolean).map((m) => m[1]).filter((g) => g !== "icon");
  t("icônes de guide trouvées", guides.length === 7, guides.join(","));
  for (const g of guides) for (const f of [`assets/${g}-192.png`, `${g}.png`]) t(`icône de guide différente de l'icône SPUMY : ${f}`, existe(f) && fs.readFileSync(path.join(RACINE, f)).equals(ref)); }

// PF-16 : pas de lien Drive dans le référentiel public (V3-004).
t("lien Drive dans le référentiel public (V3-004)", !/https?:\/\/(drive|docs)\.google\.com/.test(lire("docs/SPUMY_MASTER_PROMPT.md")));

// PF-18 : la position d'une fiche ne vient jamais de carnet-de-peche.com ni d'OpenStreetMap.
{ const reg = [lire("data/sources/registre.json"), lire("data/sources/manuelles.json")].map(JSON.parse).flatMap((r) => (Array.isArray(r) ? r : r.sources || Object.values(r)));
  const parId = new Map(reg.filter((s) => s && s.id).map((s) => [s.id, s]));
  const interdit = (s) => /carnet-de-peche|openstreetmap|overpass/i.test(`${s?.url || ""} ${s?.editeur || ""}`);
  const fiches = fs.readdirSync(path.join(RACINE, "data/spots/fiches")).filter((f) => f.endsWith(".json"));
  let n = 0;
  for (const f of fiches) { const c = JSON.parse(lire(`data/spots/fiches/${f}`)).coordinates || {};
    const srcs = JSON.stringify(c).match(/"sources":\[[^\]]*\]/g)?.flatMap((x) => JSON.parse(x.slice(10))) || [];
    for (const id of srcs) { n++; t(`coordonnées tirées de carnet-de-peche.com ou d'OpenStreetMap : ${f} (${id})`, !interdit(parId.get(id))); } }
  t("position des fiches : sources lues", fiches.length > 50 && n > 0, `${fiches.length} fiches, ${n} sources`); }

// PF-19 : moteur gelé dans src/ jusqu'au jeton de la phase 10.
{ const GELE = "tests/pare-feux/moteur-gele.json";
  const moteur = fichiers("src/engine.js", "src/bord/engine", "src/bateau/offshore.js", "src/bateau/wx.js");
  const empreintes = Object.fromEntries(moteur.map((f) => [f, crypto.createHash("sha256").update(fs.readFileSync(path.join(RACINE, f))).digest("hex")]));
  const g = existe(GELE) ? JSON.parse(lire(GELE)) : { empreintes: {}, historique: [] };
  if (arg === "--instantane-moteur") {
    const raison = process.argv[3];
    if (!raison) { console.error("raison obligatoire (modification approuvée par Félix)"); process.exit(2); }
    g.historique = [...(g.historique || []), { date: new Date().toISOString().slice(0, 10), raison }];
    g.empreintes = empreintes;
    fs.writeFileSync(path.join(RACINE, GELE), JSON.stringify({ "//": "Moteur gelé dans src/ jusqu'au jeton de la phase 10 (PF-19). Une modification s'enregistre avec sa raison : node tests/pare-feux.mjs --instantane-moteur \"<raison>\"", ...g }, null, 2) + "\n");
  }
  const leve = phaseAutorisee() >= 10;
  t("moteur gelé : fichiers du moteur trouvés", moteur.length >= 10, String(moteur.length));
  if (!leve) for (const f of new Set([...moteur, ...Object.keys(g.empreintes)]))
    t(`moteur modifié avant l'approbation qui suit la phase 9 : ${f}`, empreintes[f] && empreintes[f] === g.empreintes[f]); }

// PF-22 : jamais de localisation par l'adresse IP ; PF-41 : ni publicité, ni mesure d'audience, ni paiement.
{ const publies = fichiers("src", "*.html", "sw.js").filter((f) => /\.(jsx?|html)$/.test(f));
  for (const f of publies) { const x = lire(f);
    t(`localisation par l'adresse IP : ${f}`, !/ipapi|ipinfo|ip-api\.com|geoip|ipgeolocation|freegeoip|ipify|ipdata\.co/i.test(x));
    t(`publicité, mesure d'audience ou paiement : ${f}`, !/googletagmanager|google-analytics|gtag\(|doubleclick\.net|adsbygoogle|stripe\.com|paypal\.com|matomo|plausible\.io|hotjar|connect\.facebook\.net/i.test(x)); } }

// PF-38 : Dependabot pour les actions GitHub seulement, mensuel, groupé, 7 jours.
{ const d = lire(".github/dependabot.yml");
  const eco = [...d.matchAll(/package-ecosystem:\s*"?([\w-]+)"?/g)].map((m) => m[1]);
  t("Dependabot hors des actions GitHub : seulement github-actions, mensuel, groupé, attente de 7 jours",
    eco.length === 1 && eco[0] === "github-actions" && /interval:\s*"?monthly"?/.test(d) && /groups:/.test(d) && /default-days:\s*7\b/.test(d), eco.join(",")); }

// PF-43 : la vitesse ne se gagne jamais aux dépens de la qualité graphique (planchers du registre).
for (const p of PLANCHERS_GRAPHIQUES) {
  const vals = existe(p.fichier) ? [...lire(p.fichier).matchAll(p.motif)] : [];
  t(`qualité graphique abaissée : ${p.quoi} (${p.fichier}) lue`, vals.length > 0);
  for (const v of vals) v.slice(1).forEach((x, i) => t(`qualité graphique abaissée : ${p.quoi} = ${x}, plancher ${p.minimum[i] ?? p.minimum[0]}`, Number(x) >= (p.minimum[i] ?? p.minimum[0])));
}
for (const f of FILTRES_INTERDITS.fichiers) t(`qualité graphique abaissée : rééchantillonnage grossier dans ${f}`, existe(f) && !FILTRES_INTERDITS.motif.test(lire(f)));

// PF-47 : attaques modernes — chaîne d'approvisionnement npm et GitHub Actions, pages publiées.
{ const verrou = JSON.parse(lire("package-lock.json"));
  const paquets = Object.entries(verrou.packages || {}).filter(([p, e]) => p && !e.link);
  t("chaîne d'approvisionnement : verrou npm lu", paquets.length > 50, String(paquets.length));
  for (const [p, e] of paquets) t(`chaîne d'approvisionnement : ${p} vient du registre npm officiel (https) avec son empreinte sha512`,
    typeof e.resolved === "string" && e.resolved.startsWith("https://registry.npmjs.org/") && /^sha512-/.test(e.integrity || ""), `${e.resolved} ${String(e.integrity).slice(0, 12)}`);
  const wf = fs.readdirSync(path.join(RACINE, ".github/workflows"));
  for (const w of wf) {
    const x = lire(`.github/workflows/${w}`);
    t(`chaîne d'approvisionnement : workflow ${w} inscrit au registre (WORKFLOWS_INSCRITS)`, w in WORKFLOWS_INSCRITS);
    t(`chaîne d'approvisionnement : ${w} déclare des droits en lecture seule`, /^permissions:\n  contents: read\n/m.test(x) && !/:\s*write\b/.test(x));
    t(`chaîne d'approvisionnement : ${w} n'utilise pas pull_request_target`, !/pull_request_target/.test(x));
    t(`chaîne d'approvisionnement : ${w} n'utilise aucun secret du dépôt`, !/\$\{\{\s*secrets\./.test(x));
    for (const l of x.split("\n").filter((l) => /\$\{\{[^}]*github\.(event|head_ref)/.test(l)))
      t(`chaîne d'approvisionnement : ${w}, valeur venue de la proposition passée par l'environnement, jamais dans un script (« ${l.trim().slice(0, 50)} »)`, /^\s*(?!run\b|script\b)[A-Za-z_]+:\s*\$\{\{/.test(l) || /^\s*if:/.test(l));
    // Optimisation du 4 déc. 2026 (OpenSSF Scorecard, zizmor « artipacked ») : le checkout ne laisse pas le jeton GitHub
    // dans .git/config, où le code des bibliothèques lancé ensuite pourrait le lire.
    for (const m of x.matchAll(/^ *- uses: actions\/checkout@.*\n((?: {8,}.*\n)*)/gm))
      t(`chaîne d'approvisionnement : ${w} ne garde pas le jeton GitHub après le checkout (persist-credentials: false)`, /^ +persist-credentials: false\b/m.test(m[1]));
    for (const l of x.split("\n").filter((l) => /\bnpm (ci|install)\b/.test(l) && !/^\s*#/.test(l)))
      t(`chaîne d'approvisionnement : ${w} installe sans exécuter les scripts des bibliothèques (« ${l.trim()} »)`, /--ignore-scripts/.test(l));
  }
  t("chaîne d'approvisionnement : .npmrc empêche les scripts d'installation aussi en local (ignore-scripts=true)", existe(".npmrc") && /^ignore-scripts=true$/m.test(lire(".npmrc")));
  for (const w of Object.keys(WORKFLOWS_INSCRITS)) t(`chaîne d'approvisionnement : workflow inscrit ${w} présent`, wf.includes(w));
  const pages = fichiers("*.html").filter((f) => !f.includes("/"));
  t("pages publiées trouvées", pages.length >= 8, String(pages.length));
  for (const p of pages) { const x = lire(p);
    const csp = /http-equiv="Content-Security-Policy" content="([^"]+)"/.exec(x)?.[1] || "";
    const script = /script-src ([^;]+)/.exec(csp)?.[1] || "";
    t(`page publiée sans politique de sécurité stricte : ${p}`, /default-src 'none'/.test(csp) && !!script && !/unsafe-eval|unsafe-inline|https?:|\*/.test(script) && /object-src 'none'/.test(csp) && /base-uri 'none'/.test(csp), script);
    t(`page publiée sans politique de sécurité stricte : ${p} ne charge aucun script d'un autre site`, !/<script[^>]+src="(https?:)?\/\//i.test(x)); } }

// PF-48 : chaque rapport de phase compare les solutions et détaille leur mise en œuvre ; veille des menaces.
for (const n of [...rapportsClos].filter((n) => n >= RAPPORTS_DEPUIS)) {
  const r = lire(`docs/rapports/v3/PHASE-${n}.md`);
  const partie = (k) => (r.split(/^## /m).find((p) => p.startsWith(`${k}.`)) || "");
  t(`rapport de phase sans solutions comparées : PHASE-${n}.md, partie 4 « ### Solutions comparées » avec la recommandée`, /^### Solutions comparées/m.test(partie(4)) && /Recommandée/i.test(partie(4)));
  t(`rapport de phase sans solutions comparées : PHASE-${n}.md, partie 4 « ### Mise en œuvre pas à pas »`, /^### Mise en œuvre pas à pas/m.test(partie(4)));
  t(`rapport de phase sans solutions comparées : PHASE-${n}.md, partie 10 « ### Menaces actuelles et parades »`, /^### Menaces actuelles et parades/m.test(partie(10)));
}

// ——— 4 bis. Exigences du cahier des charges : chacune a sa preuve, ou son écart écrit, avant la clôture de sa phase (PF-46) ———
const EX_ETATS = new Set(["accepte", "prototype", "specifie", "ecart"]);
const exigences = lire("docs/REQUIREMENTS.md").split("\n").filter((l) => /^\| [A-Z]+-\d+ \|/.test(l)).map((l) => {
  const c = l.split("|").slice(1, -1).map((x) => x.trim());
  const ph = c[c.length - 1], n = (ph.match(/\d+/g) || []).map(Number);
  const phases = /\d+ à \d+/.test(ph) ? Array.from({ length: n[1] - n[0] + 1 }, (_, i) => n[0] + i) : n;
  return { id: c[0], texte: c[1], critere: c[4], verif: c[5], phaseTexte: ph, toutes: ph === "toutes", aDecider: /décider/.test(ph), echeance: phases.length ? Math.max(...phases) : null };
});
t("cahier des charges : exigences lues", exigences.length >= 90, String(exigences.length));
for (const id of Object.keys(EXIGENCES)) t(`exigence ${id} du registre : présente au cahier des charges`, exigences.some((x) => x.id === id));
const preuve = (e) => (e.gardes || []).every(([f, marque]) => existe(f) && lire(f).includes(marque) && (e.revue || f.startsWith(".github/") || f.startsWith(".githooks/") || f.startsWith("docs/") || lancesCI(f) || lanceParUnTest(f)));
for (const x of exigences) {
  const e = EXIGENCES[x.id];
  const nom = `exigence ${x.id} (phase ${x.phaseTexte}) a sa preuve, ou son écart écrit`;
  if (x.toutes) { t(`${nom} : acceptée, puisqu'elle vaut pour toutes les phases`, e?.etat === "accepte" && preuve(e)); continue; }
  if (!e) { t(`${nom} : la phase ${x.echeance} n'est pas close sans elle`, x.aDecider || !rapportsClos.has(x.echeance)); continue; }
  t(`${nom} : état connu`, EX_ETATS.has(e.etat), e.etat);
  if (e.etat !== "accepte") {
    t(`${nom} : phase d'acceptation ${e.phase} au plus tôt à la phase prévue`, Number.isInteger(e.phase) && (x.echeance === null || e.phase >= x.echeance));
    t(`${nom} : la phase ${e.phase} n'est pas close sans l'acceptation`, !rapportsClos.has(e.phase));
  }
  if (e.etat === "ecart") t(`${nom} : raison de l'écart`, !!e.raison && (x.echeance === null || e.phase > x.echeance));
  if (e.etat !== "ecart") t(`${nom} : au moins un contrôle`, (e.gardes || []).length > 0);
  t(`${nom} : contrôles présents, marqués et lancés`, preuve(e), (e.gardes || []).map(([f]) => f).join(", "));
}

// ——— 4 bis (suite). Registre des écarts et contrôle de clôture renforcé (PF-46, PF-52 ; Félix, 11 déc. 2026) ———
// Le registre généré (scripts/ecarts.mjs) est à jour ; une phase qui se dit terminée (rapport « Statut proposé : phase N
// terminée » ou « soumise », hors texte barré) ou validée ne passe que si le contrôle de clôture ne trouve rien : chaque
// exigence acceptée avec ses tests présents, lancés et verts, ou reportée par Félix lui-même ; chaque T- et AC- présent et
// vert ; aucun écart d'écran ouvert ; rapport de contrôle indépendant et captures ; chiffres du rapport = registre ;
// décisions de Félix testées partout où elles s'appliquent.
// Pendant le passage d'un registre (scripts/ecarts.mjs --executer), les registres et les clôtures sont en train d'être refaits : jugés ensuite, par ce
// même contrôle lancé seul et par la CI (sinon : registre rouge → suite rouge → exigence rouge au registre, en boucle ; 29 déc. 2026, phase 11).
const enCours = process.env.SPUMY_REGISTRE_EN_COURS;
if (enCours) console.log(`[pare-feux] registres et clôtures non jugés pendant le passage du registre de la phase ${enCours} : jugés au contrôle suivant`);
for (const n of [10, 11, 12, 13, 14, 15].filter((k) => !enCours && existe(`data/specifications-v3/perimetre-phase-${k}.json`))) {
  const reg = await calculerEcarts({ racine: RACINE, phase: n });
  t(`registre des écarts de la phase ${n} à jour (node scripts/ecarts.mjs --phase ${n})`, existe(`docs/rapports/v3/PHASE-${n}-ECARTS.md`) && lire(`docs/rapports/v3/PHASE-${n}-ECARTS.md`) === rendreEcarts(reg));
  const rap = existe(`docs/rapports/v3/PHASE-${n}.md`) ? lire(`docs/rapports/v3/PHASE-${n}.md`).replace(/~~[^~]*~~/g, "") : "";
  const declaree = new RegExp(`Statut proposé : (?:\\*\\*)?phase ${n} (?:terminée|soumise)`, "i").test(rap) || valideeParFelix(n);
  if (declaree) { const m = clotureEcarts(reg, { racine: RACINE }); t(`clôture de la phase ${n} possible`, m.length === 0, `clôture de la phase ${n} refusée : ${m.length} conditions manquent`); for (const x of m) t(`clôture de la phase ${n} refusée : ${x}`, false); }
}
// Un critère ne se compte que par un contrôle exécuté et réussi qui porte son identifiant en tête (CT-22).
{ const x = lireTrace("1\tT-AA-01, AC-P1-01 : bon\n1\tC-59 : test T-BB-01 défini (07)\n1\tBAT-01 ne cite plus T-CC-01\n1\tT-DD-01 : bon\n0\tT-DD-01 : cassé\n");
  t("registre des écarts : seul un contrôle réussi qui porte l'identifiant en tête compte", x["T-AA-01"] === 1 && x["AC-P1-01"] === 1 && !("T-BB-01" in x) && !("T-CC-01" in x) && x["T-DD-01"] === 0, JSON.stringify(x)); }
// Une suite rouge garde au registre ses contrôles en échec et la fin de sa sortie d'erreur, sans chemin de la machine (phase 12, session 8 :
// acces-v3 rouge une fois sans contrôle nommé en échec, sortie perdue).
{ const x = sortieRouge({ stdout: "ok\n   ✗ T-ACC-06 : annonce — vide\n", stderr: "✗ T-ACC-06 : annonce — vide\npage.waitForSelector: Timeout 8000ms exceeded.\n    at /home/claude/spumy/tests/acces-v3.mjs:247:5\n    at /__w/spumy/spumy/node_modules/playwright/lib/x.js:1:2\n    at C:\\Users\\Jean Dupont\\spumy\\tests\\a.mjs:3:4\n    at /Users/jd/.npm/_npx/y.js:9\n    at /Users/Jean Dupont/.npm/y.js\n    at /private/var/folders/ab/T/z.js:1\nGET https://x.test/?token=abc123&b=1 Authorization: Bearer eyJhbGciOi.zzz ghp_ABCDEFGHIJKLMNOP1234 password=hunter2\n", signal: "SIGTERM", error: new Error("spawnSync bash ENOBUFS") });
  const j = x.join("\n");
  t("registre des écarts : sortie d'une suite rouge gardée (échecs, exception, lancement, signal), sans redite, sans chemin de machine ni secret", x[0] === "✗ T-ACC-06 : annonce — vide" && x.filter((l) => l.startsWith("✗")).length === 1
    && /Timeout 8000ms/.test(j) && /tests\/acces-v3\.mjs:247/.test(j) && /node_modules\/playwright/.test(j) && /tests\\a\.mjs:3/.test(j) && /ENOBUFS/.test(j) && /SIGTERM/.test(j)
    && !/\/home\/|\/__w\/|Users|Dupont|\/private|\/var\/|abc123|eyJhbGciOi|ghp_ABC|hunter2/.test(j), j); }
for (const d of decisionsATester(RACINE)) {
  t(`décision de Félix « ${d.decision.slice(0, 50)} » : datée au journal`, lire("docs/DECISIONS_LOG.md").split("\n").some((l) => l.includes(d.journal) && /Félix/.test(l)));
  for (const [f, marque] of d.gardes) t(`décision de Félix « ${d.decision.slice(0, 50)} » testée : ${f}`, existe(f) && lire(f).includes(marque) && (lancesCI(f) || lanceParUnTest(f)));
}

// ——— 4 ter. Indicateurs des standards internationaux (PF-49) ———
{ const mesures = existe("data/kpi/mesures.json") ? JSON.parse(lire("data/kpi/mesures.json")).valeurs : {};
  const idsK = new Set();
  for (const k of KPIS) {
    const nom = `indicateur ${k.id} (${k.section})`;
    t(`${nom} : identifiant unique`, !idsK.has(k.id)); idsK.add(k.id);
    t(`${nom} : norme nommée avec sa version`, !!k.norme?.nom && !!k.norme?.version);
    t(`${nom} : seuil et origine du seuil (norme, ou fixé avec sa justification)`, Array.isArray(k.seuil) && [">=", ">", "<=", "==", "entre"].includes(k.seuil[0]) && (k.seuilSource === "norme" || (k.seuilSource === "fixé" && !!k.justification)));
    if (k.objectif) t(`${nom} : objectif de données des spots, mesuré et compté en fiches (jamais au détriment des spots)`, k.section === "Données des spots" || k.section === "Sécurité des avis");
    t(`${nom} : mesure automatique, contrôle bloquant ou mesure prévue`, ["auto", "garde", "prevu"].includes(k.mesure), k.mesure);
    if (k.mesure === "prevu") { t(`${nom} : phase et raison de la mesure prévue`, Number.isInteger(k.phase) && !!k.raison); t(`${nom} : la phase ${k.phase} n'est pas close sans sa mesure`, !rapportsClos.has(k.phase)); }
    if (k.mesure === "garde") for (const [f, marque] of k.gardes) t(`${nom} : contrôle ${f} présent, marqué « ${marque.slice(0, 40)} » et lancé`, existe(f) && lire(f).includes(marque) && (f.startsWith(".github/") || lancesCI(f) || lanceParUnTest(f)));
    if (k.mesure === "auto") {
      const m = mesures[k.cle];
      t(`${nom} : valeur mesurée enregistrée (${k.cle})`, !!m && typeof m.valeur === "number");
      if (m && k.objectif) t(`${nom} : objectif compté en nombre de fiches`, typeof m.compte === "number");
      if (m && !k.objectif && k.ecart && kpiAtteint(k, m.valeur)) t(`${nom} : seuil atteint (${m.valeur}) : son écart est sans objet, à retirer (CT-122)`, false);
      if (m && !k.objectif && !kpiAtteint(k, m.valeur)) { t(`${nom} : seuil non atteint (${m.valeur}) : écart écrit, avec sa phase`, !!k.ecart?.raison && Number.isInteger(k.ecart?.phase));
        if (k.ecart?.phase) t(`${nom} : la phase ${k.ecart.phase} n'est pas close sans que le seuil soit atteint`, !rapportsClos.has(k.ecart.phase)); }
    }
  }
  for (const [c, j] of Object.entries(COMPLEXITE)) {
    t(`indicateur K-29 : complexité de ${c} jugée (nécessaire, hors produit, prototype ou à simplifier) avec sa raison`, ["nécessaire", "hors produit", "prototype", "à simplifier"].includes(j.verdict) && !!j.raison && Number.isInteger(j.plafond) && j.plafond > 15 && existe(c.split("#")[0]));
    if (["prototype", "à simplifier"].includes(j.verdict)) t(`indicateur K-29 : ${c}, la phase ${j.phase} n'est pas close sans sa réécriture`, Number.isInteger(j.phase) && !rapportsClos.has(j.phase));
  }
  t("indicateur : docs/regles/KPI.md à jour (node scripts/kpi/mesurer.mjs --ecrire)", existe("docs/regles/KPI.md") && lire("docs/regles/KPI.md") === rendreKpi(mesures)); }

// ——— 4 quater. Paquet de contexte complet, phase par phase (PF-50) ———
for (let n = 7; n <= 15; n++) {
  const p = paquet(n);
  const manque = [];
  for (const c of exigencesDeLaPhase(n)) if (!p.includes(`- ${c[0]} `)) manque.push(c[0]);
  for (const r of REGLES) { if (!p.includes(`- ${r.id} ${r.titre}`)) manque.push(r.id);
    for (const e of Object.values(r.versions)) if ((e.etat === "prevu" && e.phase === n) || e.aCompleter?.phase === n || e.etat === "manuel") if (!p.includes(`- ${r.id} (`)) manque.push(`${r.id} (dû ou consigne)`); }
  for (const k of KPIS) if (((k.mesure === "prevu" && k.phase === n) || k.ecart?.phase === n || k.objectif) && !p.includes(`- ${k.id} `)) manque.push(k.id);
  for (const d of index.filter((x) => valide(x.statut))) if (!p.includes(`- ${d.id} `)) manque.push(d.id);
  if (n >= 7 && !p.includes("PF-48 : rapport de phase")) manque.push("PF-48");
  t(`paquet de contexte incomplet : phase ${n}`, manque.length === 0, manque.join(", "));
}
t("paquet de contexte incomplet : état courant court (moins de 80 lignes)", lire("SPUMY_AUDIT_CONTINUITY.md").split("\n").length < 80, String(lire("SPUMY_AUDIT_CONTINUITY.md").split("\n").length));
// Optimisation du 4 déc. 2026 : les lignes ne suffisaient pas (de 4 728 à 15 058 caractères sans alerte, lignes de plus de
// 1 000 caractères). L'historique va tel quel dans docs/continuite/HISTORIQUE-V3.md.
t("paquet de contexte incomplet : état courant court (au plus 12 000 caractères)", lire("SPUMY_AUDIT_CONTINUITY.md").length <= 12000, String(lire("SPUMY_AUDIT_CONTINUITY.md").length));

// ——— 5. Tableau lisible, généré depuis le registre ———
const ETIQ = { controle: "contrôlé", prevu: "prévu", sansObjet: "sans objet", manuel: "consigne (non automatisable)" };
const cellule = (e) => {
  if (!e) return "—";
  if (e.etat === "controle") return `**contrôlé** : ${e.gardes.map(([f]) => `\`${f}\``).filter((x, i, a) => a.indexOf(x) === i).join(", ")}${e.aCompleter ? ` ; à compléter avant la fin de la phase ${e.aCompleter.phase} (${e.aCompleter.quoi})` : ""}${e.note ? ` ; ${e.note}` : ""}`;
  if (e.etat === "prevu") return `**prévu, phase ${e.phase}** : ${e.raison}`;
  return `**${ETIQ[e.etat]}** : ${e.raison}`;
};
const vs = Object.keys(VERSIONS);
// Décision V2 citée : « reprise par la V3 » ou « remplacée par la V3 », d'après la colonne « Statut en V3 » du journal.
const statutsV2 = Object.fromEntries([...section(JOURNAL, "Décisions V2 encore en vigueur").matchAll(/^\| (?!Décision V2|---)([^|]+) \| [^|]* \| ([^|\n]+) \|/gm)].map((m) => [m[1].trim(), m[2]]));
const etiquetteSource = (x) => { if (!x.startsWith("V2 « ")) return x;
  const debut = x.slice(5, -2), statut = Object.entries(statutsV2).find(([k]) => k.startsWith(debut))?.[1] || "";
  return `décision V2 ${/remplacée/i.test(statut) ? "remplacée" : "reprise"} par la V3 « ${debut} »`; };
const doc = `# Pare-feux des consignes de Félix

Généré par \`node tests/pare-feux.mjs --ecrire\` depuis \`tests/pare-feux/regles.mjs\`. Ne pas modifier à la main.

Demande de Félix (25 nov. 2026, 6 h 32) : « Sois sûr de mettre en place les pare-feux nécessaires pour que mes indications soient respectées. Bien entendu, à chaque version de l'application les règles sont différentes et donc les pare-feux devront s'adapter. »

## Comment les pare-feux s'adaptent

- **Nouvelle consigne.** Toute décision validée, ligne datée du journal, règle de \`CLAUDE.md\` ou décision V2 en vigueur sans règle ici fait échouer les tests.
- **Nouvelle version.** Ajouter une future version (V4…) à \`VERSIONS\` fait échouer les tests tant que chaque règle de produit n'a pas dit ce qu'elle y devient : contrôlée, prévue, sans objet ou consigne. Une branche d'un programme absent de \`VERSIONS\` est refusée.
- **Nouvelle phase.** Un pare-feu « prévu » pour une phase fait échouer les tests dès que le rapport de cette phase existe sans lui.
- **Contrôle perdu.** Un contrôle supprimé, qui ne contient plus sa marque ou que la CI ne lance plus fait échouer les tests.
- **Retour en arrière.** Une décision validée retirée ou rétrogradée au journal fait échouer les tests.

## La V3 en vigueur et l'ancien code encore publié

Les règles sont celles de la V3, en vigueur (V3-001). La colonne « Ancien code V2 encore publié » ne donne pas d'autres règles : elle dit seulement ce qui est déjà contrôlé sur le code que le site sert encore, en attendant que la V3 le remplace.

${vs.map((v) => `- **${VERSIONS[v].titre}** : ${VERSIONS[v].nom}. Chemins : ${VERSIONS[v].chemins.join(", ")}.`).join("\n")}

## Où les pare-feux s'appliquent

- \`npm test\` et la CI de chaque proposition : \`tests/pare-feux.mjs\`, avec les tests qu'il cite.
- La CI de chaque proposition : nom de branche, phase autorisée et lignes d'attribution des commits (\`scripts/pare-feux/branche.mjs\`, \`scripts/pare-feux/commits.mjs\`).
- Les crochets Git locaux de Claude (\`.githooks/\`, activés à l'entrée de session) : refus du push sur \`main\`, refus de supprimer une branche, nom et phase, lignes d'attribution. Les pushs de Félix n'y passent pas.

## Règles

| Règle | Consigne | Sources | ${vs.map((v) => VERSIONS[v].titre).join(" | ")} |
| --- | --- | --- | ${vs.map(() => "---").join(" | ")} |
${REGLES.map((r) => `| ${r.id} | ${r.titre} | ${r.sources.map(etiquetteSource).join(" ; ")} | ${vs.map((v) => cellule(r.versions[v] || r.versions.toutes)).join(" | ")} |`).join("\n")}

## Sources sans règle propre

${Object.entries(SANS_REGLE).map(([k, v]) => `- ${k} : ${v}`).join("\n")}

## Bilan

Décompte par règle et par version déclarée : une règle valable pour toutes les versions compte une fois (le tableau, lui, la montre dans chaque colonne).

${["controle", "prevu", "manuel", "sansObjet"].map((e) => `- ${ETIQ[e]} : ${REGLES.flatMap((r) => Object.values(r.versions)).filter((x) => x.etat === e).length}`).join("\n")}
`;
const EX_ETIQ = { accepte: "acceptée", prototype: "tenue sur le prototype", specifie: "spécifiée et éprouvée sur l'étude", ecart: "écart" };
const docEx = `# Exigences du cahier des charges et leurs preuves

Généré par \`node tests/pare-feux.mjs --ecrire\` depuis \`tests/pare-feux/exigences.mjs\` et \`docs/REQUIREMENTS.md\`. Ne pas modifier à la main.

Félix (25 nov. 2026, 7 h 25) : les exigences sont reliées aux pare-feux (PF-46). Une phase ne se clôt pas sans que ses exigences aient leur preuve, ou leur écart écrit avec la phase où il se résout.

## Bilan

${[...Object.keys(EX_ETIQ), "à faire", "à décider"].map((k) => `- ${EX_ETIQ[k] || k} : ${exigences.filter((x) => (EXIGENCES[x.id]?.etat || (x.aDecider ? "à décider" : "à faire")) === k).length}`).join("\n")}

## Exigences

| Exigence | Phase | État | Preuve, ou écart |
| --- | --- | --- | --- |
${exigences.map((x) => { const e = EXIGENCES[x.id];
  const etat = e ? `${EX_ETIQ[e.etat]}${e.etat === "accepte" ? "" : `, acceptation finale en phase ${e.phase}`}` : (x.aDecider ? "à décider" : `à faire, phase ${x.echeance}`);
  const pr = e ? [e.raison, (e.gardes || []).map(([f]) => `\`${f}\``).filter((v, i, a) => a.indexOf(v) === i).join(", "), e.note].filter(Boolean).join(" ; ") : "—";
  return `| ${x.id} | ${x.phaseTexte} | ${etat} | ${pr} |`; }).join("\n")}
`;
const DOC = "docs/regles/PARE-FEUX.md", DOC_EX = "docs/regles/EXIGENCES.md";
if (arg === "--ecrire") { fs.mkdirSync(path.join(RACINE, "docs/regles"), { recursive: true }); fs.writeFileSync(path.join(RACINE, DOC), doc); fs.writeFileSync(path.join(RACINE, DOC_EX), docEx); }
t(`${DOC} à jour (node tests/pare-feux.mjs --ecrire)`, existe(DOC) && lire(DOC) === doc);
t(`${DOC_EX} à jour (node tests/pare-feux.mjs --ecrire)`, existe(DOC_EX) && lire(DOC_EX) === docEx);

console.log(`[pare-feux] ${REGLES.length} règles, ${vs.length} versions, ${exigences.length} exigences : ${ok}/${ok + ko}`);
// Code de sortie posé sans `process.exit` : dans un tube, la sortie était coupée vers 20 Ko quand les échecs sont nombreux (essai K-01 du sabotage, 29 déc. 2026).
process.exitCode = ko ? 1 : 0;
