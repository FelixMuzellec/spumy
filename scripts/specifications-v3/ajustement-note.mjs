// Phase 9 V3 — étude SYNTHÉTIQUE des limites de la note ajustée d'un spot par les sorties de son pêcheur (décisions de
// Félix du 27 nov. 2026, 5 h 46 à 5 h 55 ; spécification : docs/specifications-v3/03-MOTEUR-ENVIRONNEMENTAL-ET-JOURNAL.md).
// Aucune sortie réelle : des sorties tirées d'un modèle connu (ZINB, mêmes valeurs d'essai que la phase 6 et la phase 8),
// pour comparer des réglages candidats (force de l'a priori b0, bornes du multiplicateur) avant que Félix ne choisisse.
// Ce n'est jamais une preuve que la note ajustée prédit mieux : seulement ce que chaque réglage fait sur du bruit connu.
// Rien de ce fichier n'entre dans l'application (PF-19). Sortie déterministe : data/moteur-bord/ajustement-phase-9.json.
//   node scripts/specifications-v3/ajustement-note.mjs            écrit le fichier
//   node scripts/specifications-v3/ajustement-note.mjs --verifier  recalcule et compare (code 1 si écart)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { alea, tirerZINB, lgamma } from "../etude-moteur-bord/zinb.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const SORTIE = path.join(root, "data/moteur-bord/ajustement-phase-9.json");
const r3 = (x) => (x == null || !Number.isFinite(x) ? null : Math.round(x * 1000) / 1000);
const quantile = (a, q) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(q * s.length))]; };

// Valeurs d'essai, non sourcées, reprises de la phase 6 (E3) et de la phase 8 : ψ = 0,6 ; k = 2 ; 0,45 bar par heure.
export const ESSAI = { psi: 0.6, k: 2, lambdaHeure: 0.45, effortMin: 1, effortMax: 4, noteModele: 70, repetitions: 120, graine: 20261201 };
export const SEUIL = { sorties: 5, avecPrise: 2 }; // seuil validé (JRN-05, décision du 27 nov. 2026, 5 h 52)
export const B0 = [2, 5, 10];
export const BORNES = [null, [0.8, 1.25], [0.67, 1.5]];
export const N_SORTIES = [5, 10, 20, 40, 80];
export const THETA_VRAI = [1, 0.6, 1.5];

// Grille du posterior de θ_x : même calcul que thetaPosterieur (phase 6, `zinb.mjs`), vraisemblance ZINB de chaque
// session et a priori Gamma(b0, b0), évalué une fois par journal puis réutilisé pour chaque b0 (contrôlé par le test).
export const GRILLE = { max: 10, pas: 0.005 };
export function logVraisemblance(sessions, { psi, k, grille = GRILLE }) {
  const xs = [], ll = [];
  const pre = sessions.map((s) => ({ y: s.y, L: s.Lbase, c: lgamma(s.y + k) - lgamma(k) - lgamma(s.y + 1) }));
  for (let th = grille.pas; th <= grille.max + 1e-12; th += grille.pas) {
    let l = 0;
    for (const s of pre) {
      const mu = th * s.L, nb = Math.exp(s.c + k * Math.log(k / (k + mu)) + s.y * Math.log(mu / (k + mu)));
      l += Math.log(s.y === 0 ? (1 - psi) + psi * nb : psi * nb);
    }
    xs.push(th); ll.push(l);
  }
  return { xs, ll };
}
export function posterieur({ xs, ll }, b0) {
  const lp = ll.map((l, i) => l + (b0 - 1) * Math.log(xs[i]) - b0 * xs[i]);
  const m = Math.max(...lp), p = lp.map((v) => Math.exp(v - m)), z = p.reduce((a, v) => a + v, 0);
  const moyenne = xs.reduce((a, x, i) => a + x * p[i], 0) / z;
  let c = 0, q05 = null, q95 = null;
  for (let i = 0; i < xs.length; i++) { c += p[i] / z; if (q05 == null && c >= 0.05) q05 = xs[i]; if (q95 == null && c >= 0.95) q95 = xs[i]; }
  return { moyenne, q05, q95, densiteAuBord: p[p.length - 1] / Math.max(...p) };
}

/** Sous le seuil d'activation validé (5 sorties complètes dont 2 avec prise), aucun ajustement. */
export function actif(sessions, seuil = SEUIL) {
  const c = sessions.filter((s) => Number.isFinite(s.y) && s.E > 0);
  return c.length >= seuil.sorties && c.filter((s) => s.y > 0).length >= seuil.avecPrise;
}
/** Note ajustée : arrondi(note du modèle × multiplicateur borné), dans [0 ; 100]. */
export function appliquer(noteModele, moyenne, bornes) {
  const m = bornes ? Math.min(bornes[1], Math.max(bornes[0], moyenne)) : moyenne;
  return { note: Math.max(0, Math.min(100, Math.round(noteModele * m))), multiplicateur: m };
}

function tirerSessions(u, n, thetaVrai) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const E = ESSAI.effortMin + (ESSAI.effortMax - ESSAI.effortMin) * u();
    const Lbase = ESSAI.lambdaHeure * E;
    out.push({ E, Lbase, y: tirerZINB(u, ESSAI.psi, thetaVrai * Lbase, ESSAI.k) });
  }
  return out;
}

export function calculer() {
  const resultats = [];
  for (const thetaVrai of THETA_VRAI) {
    for (const n of N_SORTIES) {
      // Mêmes journaux pour tous les réglages : la comparaison ne mêle pas l'effet du réglage et celui du tirage.
      const u = alea(ESSAI.graine + Math.round(thetaVrai * 100) * 1000 + n);
      const journaux = Array.from({ length: ESSAI.repetitions }, () => tirerSessions(u, n, thetaVrai));
      const grilles = journaux.map((j) => (actif(j) ? logVraisemblance(j, ESSAI) : null));
      for (const b0 of B0) {
        const posts = grilles.map((g) => (g ? posterieur(g, b0) : null));
        for (const bornes of BORNES) {
          const ecarts = [], mult = [];
          for (const post of posts) {
            if (!post) continue;
            const r = appliquer(ESSAI.noteModele, post.moyenne, bornes);
            ecarts.push(r.note - ESSAI.noteModele);
            mult.push(r.multiplicateur);
          }
          const actifs = ecarts.length, abs = ecarts.map(Math.abs);
          resultats.push({
            thetaVrai, sorties: n, b0, bornes,
            partActive: r3(actifs / ESSAI.repetitions),
            ecartMedianPoints: actifs ? r3(quantile(abs, 0.5)) : null,
            ecartP90Points: actifs ? r3(quantile(abs, 0.9)) : null,
            partEcartAuMoins10: actifs ? r3(abs.filter((x) => x >= 10).length / actifs) : null,
            multiplicateurMedian: actifs ? r3(quantile(mult, 0.5)) : null,
            densiteAuBordMax: actifs ? Number(Math.max(...posts.filter(Boolean).map((p) => p.densiteAuBord)).toExponential(2)) : null,
          });
        }
      }
    }
  }
  return {
    titre: "Note ajustée d'un spot : réglages candidats sur des journaux synthétiques (phase 9)",
    avertissement: "Sorties tirées d'un modèle connu ; aucune sortie réelle ; ce n'est pas une preuve de prédiction.",
    essai: ESSAI, seuil: SEUIL, resultats,
  };
}

const ici = fileURLToPath(import.meta.url);
if (process.argv[1] && path.resolve(process.argv[1]) === ici) {
  const json = JSON.stringify(calculer(), null, 1) + "\n";
  if (process.argv.includes("--verifier")) {
    const actuel = fs.existsSync(SORTIE) ? fs.readFileSync(SORTIE, "utf8") : "";
    if (actuel !== json) { console.error("✗ ajustement de la note : fichier absent ou périmé (relancer sans --verifier)"); process.exit(1); }
    console.log("✓ étude de la note ajustée à jour");
  } else {
    fs.writeFileSync(SORTIE, json);
    console.log(`écrit ${path.relative(root, SORTIE)}`);
  }
}
