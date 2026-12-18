// Phase 10 V3 — registre commun des ports de marée (data/maree/ports.json), réuni depuis les sept configurations de
// guide V2 (data/sites/*.config.js), sans rien changer : le moteur BORD V3 n'a pas de guide, il lit ce registre. Deux
// guides qui citent le même port doivent le décrire à l'identique (sinon : erreur).
//   node scripts/ports-maree-v3.mjs             écrit le registre
//   node scripts/ports-maree-v3.mjs --verifier  recalcule et compare (code 1 si écart)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const GUIDES = ["logonna", "pirou", "plouguerneau", "audierne", "carantec", "concarneau", "crozon"];
const SORTIE = path.join(RACINE, "data/maree/ports.json");

export async function registre() {
  const ports = {}, guides = {}, parDefaut = {};
  for (const g of GUIDES) {
    const { SITE } = await import(path.join(RACINE, `data/sites/${g}.config.js`));
    parDefaut[g] = SITE.tide.defaultPort;
    for (const [cle, p] of Object.entries(SITE.tide.ports)) {
      if (ports[cle] && JSON.stringify(ports[cle]) !== JSON.stringify(p)) throw new Error(`port ${cle} décrit différemment par deux guides`);
      ports[cle] = p; (guides[cle] ||= []).push(g);
    }
  }
  const tri = Object.fromEntries(Object.keys(ports).sort().map((k) => [k, ports[k]]));
  return { "//": "Généré par scripts/ports-maree-v3.mjs depuis data/sites/*.config.js : ne pas modifier à la main. Sources et précision : champ accuracy de chaque port, tideSources de chaque guide. parDefaut : port de marée par défaut de chaque guide V2 (règle V2 pour un spot sans port propre).", ports: tri, parDefaut, guides: Object.fromEntries(Object.keys(tri).map((k) => [k, guides[k]])) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const texte = JSON.stringify(await registre(), null, 1) + "\n";
  if (process.argv.includes("--verifier")) {
    const ok = fs.existsSync(SORTIE) && fs.readFileSync(SORTIE, "utf8") === texte;
    console.log(ok ? "[ports-maree] registre à jour" : "✗ data/maree/ports.json n'est pas à jour : node scripts/ports-maree-v3.mjs");
    process.exit(ok ? 0 : 1);
  }
  fs.writeFileSync(SORTIE, texte);
  console.log(`[ports-maree] ${Object.keys(JSON.parse(texte).ports).length} ports écrits`);
}
