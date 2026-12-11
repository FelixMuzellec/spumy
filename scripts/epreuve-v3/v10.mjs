// Phase 10 V3 — épreuve V-10 (PT9-08, T-MOT-20) : la répartition des 10 points libérés par la lumière, fixée d'avance
// (départ HYPOTHÈSE : fenêtre de marée 30, coefficient 25), est rejouée avec les deux autres répartitions écrites avant
// l'épreuve (35/20 et 25/30) sur les journées archivées de la phase 8 (data/epreuve/archives, 7 guides, 36 à 39 jours).
// Le vrai moteur V3 (src/bord/v3) est construit trois fois ; seules les constantes MAX.fenetre, MAX.coef et la « bonne »
// fenêtre (60 % du maximum, comme 18 sur 30 : INFÉRÉ) changent, dans la copie construite : le code source n'est pas touché.
// Résultat écrit : pour chaque guide et chaque jour, le premier spot et le rang de chaque spot sous chaque répartition ;
// part des jours au même premier spot, écart de rang moyen. L'épreuve ne mesure aucune précision de prise (aucune vérité
// terrain) : elle dit seulement si le choix de la répartition change le conseil. Aucune session du journal (PF-17).
// Sortie déterministe : data/moteur-bord/epreuve-v10.json.
//   node scripts/epreuve-v3/v10.mjs             écrit le fichier
//   node scripts/epreuve-v3/v10.mjs --verifier   recalcule et compare (code 1 si écart)
import { build } from "esbuild";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ARCHIVES, readDays } from "../epreuve-journees.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const SORTIE = path.join(root, "data/moteur-bord/epreuve-v10.json");
const GUIDES = ["logonna", "pirou", "plouguerneau", "audierne", "carantec", "concarneau", "crozon"];
/** Répartitions de l'épreuve, écrites avant elle (02 § 0 bis, PT9-08) ; la première est le départ. */
export const REPARTITIONS = [{ nom: "30/25", fenetre: 30, coef: 25 }, { nom: "35/20", fenetre: 35, coef: 20 }, { nom: "25/30", fenetre: 25, coef: 30 }];

/** Moteur V3 construit avec une répartition (copie temporaire de parametres.js modifiée à la construction). */
async function moteur(R) {
  const out = path.join(root, "tests/.build", `v10_${R.fenetre}_${R.coef}.mjs`);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const bon = Math.round(R.fenetre * 0.6);
  await build({ entryPoints: [path.join(root, "src/bord/v3/index.js")], bundle: true, format: "esm", platform: "node", outfile: out, logLevel: "warning",
    plugins: [{ name: "repartition", setup(b) {
      b.onLoad({ filter: /src[\\/]bord[\\/]v3[\\/]parametres\.js$/ }, (a) => {
        const src = fs.readFileSync(a.path, "utf8");
        const m = src.replace("MAX = Object.freeze({ fenetre: 30, coef: 25, lumiere: 15, vent: 30 })", `MAX = Object.freeze({ fenetre: ${R.fenetre}, coef: ${R.coef}, lumiere: 15, vent: 30 })`)
          .replace("FENETRE = Object.freeze({ prime: 30, bon: 18 })", `FENETRE = Object.freeze({ prime: ${R.fenetre}, bon: ${bon} })`);
        if (R.fenetre !== 30 && m === src) throw new Error("constantes de répartition introuvables dans parametres.js");
        return { contents: m, loader: "js" };
      });
    } }] });
  return import(`${out}?r=${R.nom}`);
}

/** Série du moteur depuis une journée archivée (vents en km/h → m/s ; récupérée au début de la journée, à 5 h UTC). */
function serie(s, recupereLe) {
  const ms = (/** @type {(number | null)[] | undefined} */ v) => (v || []).map((x) => (typeof x === "number" ? x / 3.6 : null));
  const n = s.t.length, vide = Array(n).fill(null);
  return { t: s.t, principal: { vent: ms(s.wind), rafales: ms(s.gust), dir: s.dir ?? vide, nuages: s.cloud ?? vide },
    second: s.wind2 ? { vent: ms(s.wind2), rafales: vide, dir: s.dir2 ?? vide } : null,
    vague: s.wave ?? vide, sst: s.sst ?? vide, marineKm: s.marineKm ?? null, sstKm: s.marineKm ?? null, recupereLe };
}

const r3 = (x) => (x == null || !Number.isFinite(x) ? null : Math.round(x * 1000) / 1000);

export async function calculer() {
  const moteurs = await Promise.all(REPARTITIONS.map(moteur));
  const registre = JSON.parse(fs.readFileSync(path.join(root, "data/maree/ports.json"), "utf8"));
  const jours = [];
  for (const g of GUIDES) {
    const d = readDays(ARCHIVES, g);
    if (!d) continue;
    for (const [date, j] of Object.entries(d.days)) {
      if (j.session || j.journal) continue; // PF-17
      const ids = Object.keys(j.series || {}).filter((k) => k !== "_base" && fs.existsSync(path.join(root, "data/spots/fiches", `${k}.json`)));
      if (!ids.length) continue;
      const maintenantMs = Date.parse(`${date}T05:00:00Z`);
      const parRep = moteurs.map((M) => {
        const resumes = ids.map((id) => {
          const spot = M.lireFiche(JSON.parse(fs.readFileSync(path.join(root, "data/spots/fiches", `${id}.json`), "utf8")));
          return M.evaluerJournee(spot, date, { registre, serie: serie(j.series[id], maintenantMs), maintenantMs, joursAvant: 0, vigilance: { lue: false }, trajetMin: 30, trajetVerifie: true }).resume;
        });
        // Rang de chaque spot noté (note connue, ni DANGER ni BLOCKED), « à vérifier » compris : l'épreuve porte sur la note,
        // pas sur le Top (la plupart des fiches ont encore une donnée de sécurité à vérifier).
        const notes = resumes.filter((r) => r.securite !== "DANGER" && r.securite !== "BLOCKED" && typeof r.fav === "number").sort((a, b) => b.fav - a.fav || String(a.id).localeCompare(String(b.id)));
        const c = M.classer(resumes);
        return { rangs: Object.fromEntries(notes.map((r, i) => [r.id, i + 1])), notes: Object.fromEntries(notes.map((r) => [r.id, r.fav])), premier: notes[0]?.id ?? null, top: c.top.map((x) => x.id) };
      });
      jours.push({ guide: g, date, spots: ids.length, parRep });
    }
  }
  const ref = 0, resume = {};
  for (let k = 1; k < REPARTITIONS.length; k++) {
    const avec = jours.filter((x) => x.parRep[ref].premier);
    const memePremier = avec.filter((x) => x.parRep[k].premier === x.parRep[ref].premier).length;
    const ecarts = avec.flatMap((x) => Object.entries(x.parRep[ref].rangs).map(([id, r]) => Math.abs((x.parRep[k].rangs[id] ?? r) - r)));
    const memeTop = jours.filter((x) => JSON.stringify(x.parRep[k].top) === JSON.stringify(x.parRep[ref].top)).length;
    const rangDuPremier = avec.map((x) => x.parRep[k].rangs[x.parRep[ref].premier] ?? null).filter((r) => r != null);
    resume[REPARTITIONS[k].nom] = { joursAvecPremier: avec.length, memePremier, partMemePremier: r3(memePremier / Math.max(avec.length, 1)),
      ecartDeRangMoyen: r3(ecarts.reduce((s, e) => s + e, 0) / Math.max(ecarts.length, 1)), rangMoyenDuPremierDeReference: r3(rangDuPremier.reduce((s, e) => s + e, 0) / Math.max(rangDuPremier.length, 1)),
      memeTopPublie: memeTop, jours: jours.length };
  }
  return { description: "Épreuve V-10 (PT9-08) : répartitions 30/25 (départ), 35/20 et 25/30 rejouées par le vrai moteur V3 sur les journées archivées de la phase 8. Aucune précision de prise mesurée.",
    repartitions: REPARTITIONS, journees: jours.length, guides: GUIDES, resume,
    exemples: jours.slice(0, 6).map((x) => ({ guide: x.guide, date: x.date, premiers: x.parRep.map((r) => r.premier), notesDuPremier: x.parRep.map((r) => (r.premier ? r.notes[r.premier] : null)) })) };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const r = await calculer(), txt = `${JSON.stringify(r, null, 1)}\n`;
  if (process.argv.includes("--verifier")) {
    const ok = fs.existsSync(SORTIE) && fs.readFileSync(SORTIE, "utf8") === txt;
    console.log(ok ? "[v10] à jour" : "[v10] écart : relancer node scripts/epreuve-v3/v10.mjs");
    process.exit(ok ? 0 : 1);
  }
  fs.writeFileSync(SORTIE, txt);
  console.log(JSON.stringify(r.resume, null, 1));
}
