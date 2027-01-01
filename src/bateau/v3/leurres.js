// V3, phase 12 — « Leurres conseillés » du mode BATEAU (P12-B08 ; docs/specifications-v3/04-AFFICHAGE-LIBELLES-LEURRES.md § 9 ;
// référentiel § 7.4.1). Conseil générique par espèce de la zone, jamais tiré d'une boîte de leurres (aucun inventaire exigé, aucune
// sélection personnelle tant que Matériel n'existe pas). Rien ne s'invente : seules les règles de technique écrites dans
// data/knowledge/bateau.json (domaine « technique », niveau 1 à 4) sont reprises, mot pour mot dans leur sens ; tout autre champ est
// « non documenté », avec sa raison. Aucune règle du BORD n'est transposée (pêche au lancer ≠ pêche verticale, § 9.1).
// La concordance avec le fichier des connaissances est contrôlée par tests/bateau-v3.mjs (P12-B08, T-LEU-02, T-LEU-04).

/** Champs du conseil (§ 9.1), dans l'ordre de lecture. */
export const CHAMPS = Object.freeze(["familles", "couche", "animation", "taille", "couleurs", "grammage"]);
const NOMS = /** @type {Readonly<Record<string, string>>} */ (Object.freeze({ familles: "leurre", couche: "couche", animation: "animation", taille: "taille", couleurs: "couleur", grammage: "grammage" }));

/**
 * Règles de technique sourcées, par espèce : une entrée par connaissance de `data/knowledge/bateau.json` (id, niveau, source), chaque
 * champ rempli seulement quand l'énoncé le dit. Lieu jaune (lj-technique, niveau 2) : « Le lieu jaune se pêche en touchant le fond
 * avec un leurre souple ou un lançon, puis en remontant lentement jusqu'à mi-hauteur. »
 */
export const REGLES = Object.freeze({
  "lieu-jaune": Object.freeze({
    connaissance: "lj-technique", niveau: 2,
    source: "peche.com, « Le lieu jaune, un poisson combatif présent sur la façade atlantique » (G. Fourrier, 7 déc. 2023)",
    url: "https://www.peche.com/article/32023/lieu-jaune-poisson-combatif-de-la-facade-atlantique",
    champs: Object.freeze({ familles: "leurre souple (ou lançon)", couche: "près du fond, puis jusqu'à mi-hauteur", animation: "toucher le fond, puis remonter lentement" }),
  }),
});

/** Niveaux de preuve (échelle de data/knowledge/bateau.json). */
const NIVEAU = /** @type {Readonly<Record<number, string>>} */ (Object.freeze({ 1: "scientifique ou institutionnel", 2: "observation documentée", 3: "retour local identifiable", 4: "déduction" }));

/**
 * Conseil d'une espèce : `documente` faux sans règle sourcée (aucune valeur par défaut). `absents` : champs non documentés.
 * @param {string} especeId
 * @returns {{ documente: boolean, champs: { champ: string, nom: string, texte: string }[], absents: string[], source: string | null, url: string | null, niveau: number | null, niveauTexte: string | null, connaissance: string | null }}
 */
export function conseilLeurresBateau(especeId) {
  const r = /** @type {Record<string, any>} */ (REGLES)[especeId];
  if (!r || !(r.niveau >= 1 && r.niveau <= 4)) return { documente: false, champs: [], absents: [...CHAMPS], source: null, url: null, niveau: null, niveauTexte: null, connaissance: null };
  const champs = CHAMPS.filter((c) => r.champs[c]).map((c) => ({ champ: c, nom: NOMS[c], texte: r.champs[c] }));
  return { documente: true, champs, absents: CHAMPS.filter((c) => !r.champs[c]), source: r.source, url: r.url, niveau: r.niveau, niveauTexte: NIVEAU[r.niveau], connaissance: r.connaissance };
}

/** Texte court des champs absents : « taille, couleur et grammage non documentés ». @param {string[]} absents */
export function absentsTexte(absents) {
  const l = absents.map((c) => NOMS[c]);
  return l.length === 0 ? "" : `${l.length === 1 ? l[0] : `${l.slice(0, -1).join(", ")} et ${l.at(-1)}`} non documenté${l.length > 1 ? "s" : ""}`;
}
