// V3, phase 12 — profil du bateau gardé sur l'appareil (P12-D01, T-BAT-08, BAT-09) : lu par « Sortir aujourd'hui ? » et par la rubrique
// « Mes bateaux » du Profil (prototype validé, misc.jsx Profil). Un seul bateau enregistré ; une valeur illisible est ignorée, jamais
// corrigée en silence (`bateauValide`). Aucune donnée ne quitte l'appareil.
import { bateauValide } from "../../bateau/v3/sortie.js";

/** Clé du profil du bateau sur l'appareil. */
export const CLE_PROFIL = "spumy:v3:bateau:profil";
export const ARMEMENTS = /** @type {const} */ ({ basique: "basique (moins de 2 milles d'un abri)", cotier: "côtier (jusqu'à 6 milles)", "semi-hauturier": "semi-hauturier (jusqu'à 60 milles)", hauturier: "hauturier" });

/** @returns {any} */
export const lireProfil = () => { try { const p = JSON.parse(localStorage.getItem(CLE_PROFIL) ?? "null"); return bateauValide(p) ? p : null; } catch { return null; } };
/** @param {any} p */
export const garderProfil = (p) => { try { if (!bateauValide(p)) return false; localStorage.setItem(CLE_PROFIL, JSON.stringify(p)); return true; } catch { return false; } };
export const effacerProfil = () => { try { localStorage.removeItem(CLE_PROFIL); return true; } catch { return false; } };
/** « 48,38, -4,49 » ou « 48.38 -4.49 » → point ; sinon null. @param {string} t */
export const lirePoint = (t) => {
  const x = String(t ?? "").trim(); let p = x.split(/\s*;\s*|,\s+|\s+/).filter(Boolean);
  if (p.length === 1 && /^-?\d+(\.\d+)?,-?\d+(\.\d+)?$/.test(x)) p = x.split(",");
  if (p.length !== 2 || !p.every((y) => /^-?\d+([.,]\d+)?$/.test(y))) return null;
  const [lat, lon] = p.map((y) => Number(y.replace(",", ".")));
  return Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? { lat, lon } : null;
};
/** Résumé d'un profil en mots. @param {any} p */
export const resumeBateau = (p) => [`catégorie ${p.categorie}`, `armement ${ARMEMENTS[/** @type {keyof typeof ARMEMENTS} */ (p.armement)]?.split(" (")[0] ?? p.armement}`,
  p.vitesseNoeuds ? `${p.vitesseNoeuds} nœuds` : null, p.tempsMaxMin ? `${p.tempsMaxMin} min de route au plus` : null, p.port ? "port de départ enregistré" : null].filter(Boolean).join(" · ");
