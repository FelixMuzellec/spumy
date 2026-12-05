// Phase 9 V3 — effet mesuré de la règle de vent décidée par Félix le 2 déc. 2026 (10 h 23 et 10 h 53) :
//   BORD : « à vérifier » quand les rafales atteignent force 5, « non recommandé » au-dessus (force 6 et plus) ;
//   BATEAU : « à vérifier » à force 4, « non recommandé » au-dessus (force 5 et plus) ;
//   rafales inconnues : force du vent moyen + 1.
// Comparée à la règle du 13 nov. 2026 (vent moyen force 6 ou rafales de 60 km/h : « à vérifier » ; force 8 ou 90 km/h :
// « non recommandé »), sur les journées archivées de la phase 8 (le 6, le 16 et le 26 de chaque mois, choisies d'avance),
// heure par heure, de 6 h à 21 h (heure de Paris), aux points de prévision de chaque spot des sept guides V2.
// Les journées qui portent une sortie du journal sont écartées (PF-17). La règle BATEAU est appliquée aux mêmes points
// côtiers, à titre d'ordre de grandeur seulement (un bateau sort plus loin). Rien ne change dans l'application (PF-19).
// Limite : les rafales du second modèle ne sont pas archivées ; le vent moyen retenu est le plus fort des deux modèles.
//   node scripts/specifications-v3/effet-rafales.mjs            écrit data/moteur-bord/rafales-phase-9.json
//   node scripts/specifications-v3/effet-rafales.mjs --verifier  recalcule et compare (code 1 si écart)
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const SORTIE = path.join(root, "data/moteur-bord/rafales-phase-9.json");
const GUIDES = ["audierne", "carantec", "concarneau", "crozon", "logonna", "pirou", "plouguerneau"];
// Échelle de Beaufort : bornes basses des forces 1 à 12 en m/s (Organisation météorologique mondiale), converties en km/h
// sans arrondi (force 5 dès 28,8 km/h, force 6 dès 38,88 km/h).
const BORNES_MS = [0.3, 1.6, 3.4, 5.5, 8.0, 10.8, 13.9, 17.2, 20.8, 24.5, 28.5, 32.7];
const BORNES_KMH = BORNES_MS.map((v) => v * 3.6);
export const force = (kmh) => { let f = 0; for (let i = 0; i < BORNES_KMH.length; i++) if (kmh >= BORNES_KMH[i]) f = i + 1; return f; };
const r3 = (x) => Math.round(x * 1000) / 1000;
const heureParis = (t) => Number(new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", hour: "2-digit", hourCycle: "h23" }).format(new Date(t * 1000)));
const jourParis = (t) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date(t * 1000));

/** État d'une heure : 0 aucune alerte de vent, 1 « à vérifier », 2 « non recommandé », null inconnu. */
export function ancienne(moyenKmh, rafaleKmh) {
  if (!Number.isFinite(moyenKmh) && !Number.isFinite(rafaleKmh)) return null;
  const f = Number.isFinite(moyenKmh) ? force(moyenKmh) : 0, r = Number.isFinite(rafaleKmh) ? rafaleKmh : -1;
  if (f >= 8 || r >= 90) return 2;
  if (f >= 6 || r >= 60) return 1;
  return Number.isFinite(moyenKmh) && Number.isFinite(rafaleKmh) ? 0 : null;
}
export function nouvelle(moyenKmh, rafaleKmh, seuilVerifier) {
  const f = Number.isFinite(rafaleKmh) ? force(rafaleKmh) : Number.isFinite(moyenKmh) ? force(moyenKmh) + 1 : null;
  if (f == null) return null;
  return f > seuilVerifier ? 2 : f >= seuilVerifier ? 1 : 0;
}

export function calculer() {
  const journees = JSON.parse(fs.readFileSync(path.join(root, "data/epreuve/journees.json"), "utf8"));
  const ecartees = new Set(Object.entries(journees.journal || {}).flatMap(([g, ds]) => ds.map((d) => `${g}|${d}`)));
  const regles = { ancienne: (m, r) => ancienne(m, r), bord: (m, r) => nouvelle(m, r, 5), bateau: (m, r) => nouvelle(m, r, 4) };
  const vide = () => ({ heures: 0, inconnues: 0, verifier: 0, nonRecommande: 0 });
  const total = Object.fromEntries(Object.keys(regles).map((k) => [k, vide()]));
  const parMois = {};
  const journeesSansCreneau = Object.fromEntries(Object.keys(regles).map((k) => [k, 0]));
  let nJournees = 0, sansRafale = 0;
  for (const g of GUIDES) {
    const a = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(root, `data/epreuve/archives/${g}.json.gz`))).toString());
    for (const [date, jour] of Object.entries(a.days)) {
      if (ecartees.has(`${g}|${date}`)) continue;
      nJournees++;
      const mois = date.slice(5, 7);
      parMois[mois] ??= Object.fromEntries(Object.keys(regles).map((k) => [k, vide()]));
      const libre = Object.fromEntries(Object.keys(regles).map((k) => [k, false]));
      for (const [spot, s] of Object.entries(jour.series || {})) {
        if (spot === "_base" || !s?.t) continue;
        s.t.forEach((t, i) => {
          if (jourParis(t) !== date) return;
          const h = heureParis(t);
          if (h < 6 || h > 21) return;
          const m1 = s.wind?.[i], m2 = s.wind2?.[i];
          const connus = [m1, m2].filter(Number.isFinite), moyen = connus.length ? Math.max(...connus) : NaN;
          const rafale = s.gust?.[i];
          if (!Number.isFinite(rafale)) sansRafale++;
          for (const [k, f] of Object.entries(regles)) {
            const e = f(moyen, rafale);
            for (const c of [total[k], parMois[mois][k]]) {
              c.heures++;
              if (e == null) c.inconnues++; else if (e === 1) c.verifier++; else if (e === 2) c.nonRecommande++;
            }
            if (e === 0) libre[k] = true;
          }
        });
      }
      for (const k of Object.keys(regles)) if (!libre[k]) journeesSansCreneau[k]++;
    }
  }
  const parts = (c) => ({ heures: c.heures, aucuneAlerte: r3((c.heures - c.inconnues - c.verifier - c.nonRecommande) / c.heures), aVerifier: r3(c.verifier / c.heures), nonRecommande: r3(c.nonRecommande / c.heures), inconnues: r3(c.inconnues / c.heures) });
  return {
    titre: "Effet de la règle de vent du 2 déc. 2026 (rafales) sur les journées archivées, comparée à celle du 13 nov.",
    regles: {
      ancienne: "13 nov. 2026 : vent moyen force 6 ou rafales ≥ 60 km/h → à vérifier ; force 8 ou rafales ≥ 90 km/h → non recommandé",
      bord: "2 déc. 2026, BORD : rafales force 5 → à vérifier ; force 6 et plus → non recommandé ; sans rafale : vent moyen + 1 force",
      bateau: "2 déc. 2026, BATEAU (ordre de grandeur, aux points côtiers) : rafales force 4 → à vérifier ; force 5 et plus → non recommandé",
    },
    perimetre: { guides: GUIDES.length, journees: nJournees, heures: "6 h à 21 h, heure de Paris", heuresSansRafale: sansRafale },
    total: Object.fromEntries(Object.entries(total).map(([k, c]) => [k, parts(c)])),
    journeesSansAucuneHeureLibre: journeesSansCreneau,
    parMois: Object.fromEntries(Object.entries(parMois).sort().map(([m, o]) => [m, Object.fromEntries(Object.entries(o).map(([k, c]) => [k, parts(c)]))])),
  };
}

const ici = fileURLToPath(import.meta.url);
if (process.argv[1] && path.resolve(process.argv[1]) === ici) {
  const json = JSON.stringify(calculer(), null, 1) + "\n";
  if (process.argv.includes("--verifier")) {
    const actuel = fs.existsSync(SORTIE) ? fs.readFileSync(SORTIE, "utf8") : "";
    if (actuel !== json) { console.error("✗ effet des rafales : fichier absent ou périmé (relancer sans --verifier)"); process.exit(1); }
    console.log("✓ effet des rafales à jour");
  } else { fs.writeFileSync(SORTIE, json); console.log(`écrit ${path.relative(root, SORTIE)}`); }
}
