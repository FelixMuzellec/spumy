// V3, phase 10 — aide au choix du grammage de la tête plombée (onglet « Grammage », demande de Félix des 7 et 10 déc. 2026 ;
// spécification docs/specifications-v3/09-AIDE-GRAMMAGE.md). Pur et sans réseau. Une aide : elle n'entre ni dans la
// Favorabilité ni dans la sécurité. Chaque repère vient de la source primaire, citée ; rien n'est interpolé entre deux
// repères (entre 1 et 2 nœuds, les deux sont montrés), aucun repère au-delà de 4 nœuds. Le courant s'exprime en nœuds.

/** Source primaire des repères (lue le 10 déc. 2026). */
export const SOURCE = Object.freeze({
  auteur: "Thierry Cendrier", titre: "Quel grammage de tête plombée faut-il utiliser pour la pêche du bar ?", editeur: "Peche.com", date: "2024-06-06",
  url: "https://www.peche.com/article/34833/quel-grammage-de-tete-plombee-faut-il-utiliser-pour-la-peche-du-bar",
  texte: "Thierry Cendrier, « Quel grammage de tête plombée faut-il utiliser pour la pêche du bar ? », Peche.com, 6 juin 2024",
});

/** Bornes du courant (nœuds), d'après la source : faible sous 1 nœud, soutenu de 2 à 4 nœuds. */
export const COURANT = Object.freeze({ faibleSous: 1, soutenuDe: 2, soutenuA: 4 });
/** Techniques du bord (la traction et le shad dense sont des repères bateau, réservés au mode BATEAU). */
export const TECHNIQUES = Object.freeze({ lineaire: "Shad en linéaire (lancer-ramener)", grattage: "Shad en grattage, en travers du courant", slug: "Slug à la volée" });

/**
 * Repère du bord, courant faible (source : « du bord, 1 à 4 m ») : départ 5 g en linéaire, plage de 3 à 10 g pendant la
 * sortie ; grattage en travers du courant « deux grammes de plus » ; slug à la volée « 2 g de moins ».
 * Au-delà de 4 m : seule la base générale « à la volée, sans vent et peu de courant, 1 g par mètre » s'applique.
 * @param {number} prof @param {keyof typeof TECHNIQUES} tech
 */
function repereFaible(prof, tech) {
  if (prof <= 4) {
    const depart = 5 + (tech === "grattage" ? 2 : tech === "slug" ? -2 : 0);
    return { libelle: "Courant faible (moins de 1 nœud), du bord, fond de 1 à 4 m", depart, bas: 3, haut: 10,
      regle: `Du bord, de 1 à 4 m : départ à 5 g en linéaire, entre 3 et 10 g au cours de la sortie${tech === "grattage" ? " ; en grattage en travers du courant, 2 g de plus" : tech === "slug" ? " ; slug à la volée, 2 g de moins" : ""}.` };
  }
  const depart = Math.round(prof);
  return { libelle: `Courant faible (moins de 1 nœud), fond de ${prof} m`, depart, bas: null, haut: null,
    regle: "Au-delà de 4 m, la source ne donne pour le bord que sa base de départ : à la volée, sans vent et avec peu de courant, 1 g par mètre de fond." };
}

/** Repère du courant soutenu (2 à 4 nœuds), donné par la source en bateau sur 10 m de fond. @param {keyof typeof TECHNIQUES} tech */
function repereSoutenu(tech) {
  const depart = tech === "grattage" ? 25 : 20;
  return { libelle: "Courant soutenu (2 à 4 nœuds) : repère donné en bateau, sur 10 m de fond", depart, bas: null, haut: null,
    regle: `En bateau, 10 m de fond, courant de 2 à 4 nœuds : 20 g à la volée, 25 g pour gratter (28 à 35 g en traction, technique du bateau)${tech === "slug" ? " ; la source ne donne pas de repère propre au slug" : ""}.` };
}

/**
 * Aide au grammage. Entrées : profondeur (m), courant (nœuds), technique, vent, volume du leurre.
 * @param {{ profondeurM?: number | null, courantKn?: number | null, technique?: keyof typeof TECHNIQUES, vent?: "calme" | "vent", volume?: "fin" | "moyen" | "gros" }} e
 * @returns {{ etat: "incomplet" | "aucun" | "repere" | "entre", reperes: ReturnType<typeof repereFaible>[], explication: string[], remarques: string[], manque: string[] }}
 */
export function grammage(e) {
  const fini = (/** @type {unknown} */ x) => typeof x === "number" && Number.isFinite(x);
  const tech = e.technique && Object.hasOwn(TECHNIQUES, e.technique) ? e.technique : "lineaire";
  const manque = [...(fini(e.profondeurM) ? [] : ["la profondeur (m)"]), ...(fini(e.courantKn) ? [] : ["la vitesse du courant (nœuds)"])];
  const general = "Règle générale : le grammage juste est le plus léger qui garde le contact avec le fond, ou la couche visée, malgré le courant et le vent.";
  if (manque.length) return { etat: "incomplet", reperes: [], explication: [general], remarques: [], manque };
  const prof = /** @type {number} */ (e.profondeurM), c = /** @type {number} */ (e.courantKn);
  if (prof < 1 || prof > 30 || c < 0) return { etat: "aucun", reperes: [], explication: [general, prof < 1 ? "Sous 1 m de fond, la source ne donne aucun repère." : prof > 30 ? "Au-delà de 30 m de fond, la source ne donne aucun repère du bord." : "Vitesse de courant invalide."], remarques: [], manque: [] };
  if (c > COURANT.soutenuA) return { etat: "aucun", reperes: [], explication: [general, "Au-delà de 4 nœuds, la source ne donne aucun repère : SPUMY n'en invente pas."], remarques: [], manque: [] };
  const remarques = [];
  const plage = c < COURANT.soutenuDe && prof <= 4; // la source ne donne une plage que du bord, de 1 à 4 m, en courant faible (CT-30)
  if (e.vent === "vent") remarques.push(`Avec du vent (dans le sens de la dérive, contraire ou en travers), prends une tête plus lourde pour continuer à sentir le fond${plage ? " : vise le haut de la plage, vers 10 g" : ". La source ne dit pas de combien"}.`);
  if (e.volume === "gros") remarques.push("Un gros leurre, un paddle rigide, ralentit la descente : il demande plus de plomb qu'un petit leurre très souple.");
  if (tech === "slug") remarques.push("Un slug est plus hydrodynamique qu'un shad : il demande moins de plomb.");
  remarques.push("Ce sont des bases de départ, pas une vérité : ajuste pendant la sortie, de la moitié au double.");
  if (c < COURANT.faibleSous) return { etat: "repere", reperes: [repereFaible(prof, tech)], explication: [general, "Courant faible : moins de 1 nœud."], remarques, manque: [] };
  if (c < COURANT.soutenuDe) return { etat: "entre", reperes: [repereFaible(prof, tech), repereSoutenu(tech)], explication: [general, `${String(c).replace(".", ",")} nœud${c >= 2 ? "s" : ""} : entre le courant faible (moins de 1 nœud) et le courant soutenu (2 à 4 nœuds). Les deux repères sont montrés ; SPUMY n'invente pas de valeur entre eux (INFÉRÉ).`], remarques, manque: [] };
  return { etat: "repere", reperes: [repereSoutenu(tech)], explication: [general, "Courant soutenu : de 2 à 4 nœuds. La source ne donne ce repère qu'en bateau, sur 10 m de fond : du bord, commence plus léger si le fond est moins profond (INFÉRÉ)."], remarques, manque: [] };
}
