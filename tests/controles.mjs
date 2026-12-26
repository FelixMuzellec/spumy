// Trace des contrôles réellement exécutés (CT-22, contrôle indépendant du 16 déc. 2026). Quand SPUMY_CONTROLES nomme un
// fichier, chaque contrôle y écrit « 1 » ou « 0 », une tabulation et son nom. Le registre des écarts (scripts/ecarts.mjs)
// ne compte un identifiant (T-…, AC-…) que s'il est nommé par un contrôle exécuté et réussi : le citer en commentaire,
// en titre ou dans un message ne prouve rien.
import fs from "node:fs";
const F = process.env.SPUMY_CONTROLES;
/** @param {string} nom @param {unknown} ok */
export const noter = (nom, ok) => { if (F) fs.appendFileSync(F, `${ok ? 1 : 0}\t${String(nom).replace(/[\n\t]/g, " ")}\n`); };
