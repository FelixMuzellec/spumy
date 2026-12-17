// Couverture du catalogue BORD (Félix, 11 déc. 2026, 10 h 28 : îles bretonnes, ria d'Étel, golfe du Morbihan).
// Chaque île, ria, golfe, rade ou estuaire de la liste ci-dessous a ses fiches, ou une trace datée de la recherche faite.
// Une zone ne peut pas disparaître du registre pour cacher un manque. « a_rechercher » est admis pendant le travail,
// jamais à la clôture de la phase.
// Usage : node tests/couverture-v3.mjs [--cloture]
import { noter } from "./controles.mjs";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const cloture = process.argv.includes("--cloture");
const read = (p) => JSON.parse(fs.readFileSync(path.join(root, p), "utf8"));
let pass = 0, fail = 0;
const t = (n, ok, info = "") => { noter(n, ok); if (ok) pass++; else { fail++; console.log(`✗ ${n}${info ? " — " + info : ""}`); } };

// Zones obligatoires : la liste ne se réduit pas sans décision de Félix (DECISIONS_LOG).
export const ZONES_OBLIGATOIRES = [
  "ria-etel", "golfe-morbihan", "riviere-penerf", "presquile-rhuys", "ile-groix", "belle-ile", "houat", "hoedic",
  "ile-aux-moines", "ile-d-arz", "rade-lorient", "laita", "riviere-auray", "riviere-crach", "vilaine",
  "glenan", "ouessant", "molene", "sein", "batz", "callot", "baie-morlaix", "abers", "rade-brest", "odet", "aven-belon", "ile-percee",
  "brehat", "trieux-jaudy", "leguer", "ile-grande", "rance", "tatihou", "chausey",
];
const ETATS = ["couverte", "recherchee", "a_rechercher"];

/** Défauts d'un registre (vide s'il est conforme). Exporté pour le contrôle négatif ci-dessous. */
export function defauts(reg, { fiches, candidats, enCloture }) {
  const d = [];
  const ids = new Set(reg.zones.map((z) => z.id));
  for (const id of ZONES_OBLIGATOIRES) if (!ids.has(id)) d.push(`zone obligatoire absente : ${id}`);
  if (ids.size !== reg.zones.length) d.push("identifiants de zone en double");
  for (const z of reg.zones) {
    if (!ETATS.includes(z.etat)) d.push(`${z.id} : état inconnu (${z.etat})`);
    for (const f of z.fiches || []) if (!fiches.has(f)) d.push(`${z.id} : fiche inexistante ${f}`);
    for (const c of z.candidats || []) if (!candidats.has(c)) d.push(`${z.id} : candidat inexistant ${c}`);
    if (z.etat === "couverte" && !(z.fiches || []).length) d.push(`${z.id} : « couverte » sans fiche`);
    if (z.etat === "recherchee") {
      if (!(z.recherches || []).length) d.push(`${z.id} : « recherchee » sans trace de recherche`);
      for (const r of z.recherches || []) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(r.date || "")) d.push(`${z.id} : recherche sans date`);
        if (!(r.requetes || []).length) d.push(`${z.id} : recherche sans requête`);
        if (!(r.pages_lues || []).length) d.push(`${z.id} : recherche sans page lue`);
        if (!(r.conclusion || "").trim()) d.push(`${z.id} : recherche sans conclusion`);
        for (const x of r.trouve || []) {
          if (!x.nom || !Array.isArray(x.editeurs) || !x.statut) d.push(`${z.id} : trouvaille incomplète`);
          // Un poste à deux éditeurs ne reste jamais en note : il devient un candidat (puis une fiche).
          if (/^deux éditeurs/.test(x.statut) && !(z.candidats || []).length && !(z.fiches || []).length) d.push(`${z.id} : poste à deux éditeurs sans candidat ni fiche (${x.nom})`);
        }
      }
    }
    if (z.etat === "a_rechercher") {
      if (!z.echeance) d.push(`${z.id} : « a_rechercher » sans échéance`);
      if (enCloture) d.push(`${z.id} : encore « a_rechercher » à la clôture`);
    }
  }
  return d;
}

const reg = read("data/spots/couverture-v3.json");
const fiches = new Set(fs.readdirSync(path.join(root, "data/spots/fiches")).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5)));
const candidats = new Set(read("data/spots/candidats-v3.json").candidats.map((c) => c.id));
const ctx = { fiches, candidats, enCloture: cloture };

const d = defauts(reg, ctx);
for (const x of d) t(`couverture : ${x}`, false);
t("couverture : registre conforme", d.length === 0, `${d.length} défaut(s)`);

// Contrôles négatifs : le contrôle refuse bien un registre saboté.
const copie = () => structuredClone(reg);
const sansZone = copie(); sansZone.zones = sansZone.zones.filter((z) => z.id !== "ria-etel");
t("sabotage refusé : zone obligatoire retirée", defauts(sansZone, ctx).some((x) => x.includes("ria-etel")));
const sansRequete = copie(); sansRequete.zones.find((z) => z.etat === "recherchee").recherches[0].requetes = [];
t("sabotage refusé : recherche sans requête", defauts(sansRequete, ctx).some((x) => x.includes("sans requête")));
const ficheFausse = copie(); ficheFausse.zones.find((z) => z.etat === "couverte").fiches.push("spot-invente");
t("sabotage refusé : fiche inventée", defauts(ficheFausse, ctx).some((x) => x.includes("spot-invente")));
const deuxSansCandidat = copie(); const zg = deuxSansCandidat.zones.find((z) => z.id === "golfe-morbihan"); zg.candidats = []; zg.fiches = []; zg.etat = "recherchee";
t("sabotage refusé : poste à deux éditeurs laissé en note", defauts(deuxSansCandidat, ctx).some((x) => x.includes("sans candidat")));
t("sabotage refusé : « a_rechercher » à la clôture", defauts(reg, { ...ctx, enCloture: true }).some((x) => x.includes("à la clôture")) || !reg.zones.some((z) => z.etat === "a_rechercher"));

const restant = reg.zones.filter((z) => z.etat === "a_rechercher").length;
console.log(`[couverture-v3] ${pass}/${pass + fail} ; ${reg.zones.length} zones, ${restant} encore à rechercher${cloture ? " (mode clôture)" : ""}`);
process.exit(fail ? 1 : 0);
