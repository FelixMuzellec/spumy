// Phase 11 V3 — essais de mutation du moteur BORD (PF-45, K-06, P11-RT, P11-R4), étendus en phase 12 aux règles SEC_* du moteur BATEAU
// (P12-S05, T-SEC-03). Chaque essai casse volontairement une règle du moteur (src/bord/v3, ou src/bateau/v3 pour les essais M-BAT-*)
// dans une copie jetable du dépôt, puis rejoue les tests de ce moteur : une mutation que les tests laissent passer
// « survit » et c'est un trou. Score de mutation = mutations repérées / mutations essayées ; seuil de la norme : 80 % (Stryker Mutator, K-06).
// Une règle de sécurité qui survit fait échouer l'essai, quel que soit le score : la sécurité ne se compense jamais (PF-07).
// Déterministe : aucune graine, aucune heure du passage ; les tests rejoués fixent leur propre horloge.
// Usage : node scripts/mutation-moteur.mjs [--json <fichier>] [--seul M-SEC-21,M-SEC-27]
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TESTS = ["tests/moteur-bord-v3.mjs", "tests/journee-v3.mjs"]; // Monte Carlo à part : son fichier de mesure changerait à toute mutation
const TESTS_BATEAU = ["tests/bateau-v3.mjs"];
/** Dossier et tests d'une mutation : BORD par défaut, BATEAU pour les essais M-BAT-*. @param {{ id: string }} m */
export const cibleDe = (m) => (m.id.startsWith("M-BAT-") ? { dossier: "src/bateau/v3", tests: TESTS_BATEAU } : { dossier: "src/bord/v3", tests: TESTS });

/**
 * Mutations : { id, regle, securite, fichier, de, vers }. `de` doit se trouver une seule fois dans le fichier (sinon l'essai est mal posé).
 * @type {{ id: string, regle: string, securite: boolean, fichier: string, de: string, vers: string }[]}
 */
export const MUTATIONS = [
  // ——— Sécurité (src/bord/v3/securite.js) ———
  { id: "M-SEC-01", regle: "fermeture officielle → BLOCKED", securite: true, fichier: "securite.js", de: `if (f === true) return [raison("BLOCKED"`, vers: `if (f === true) return [raison("SAFE"` },
  { id: "M-SEC-02", regle: "réglementation non lue → à vérifier (inconnu jamais au vert)", securite: true, fichier: "securite.js", de: `if (f === null) return [raison("INSUFFICIENT_DATA", "fermeture"`, vers: `if (f === null) return [raison("SAFE", "fermeture"` },
  { id: "M-SEC-03", regle: "vent : « non recommandé » dès force 6", securite: true, fichier: "securite.js", de: "if (F.force >= VENT_SECURITE.nonRecommande) r.push(", vers: "if (F.force > VENT_SECURITE.nonRecommande) r.push(" },
  { id: "M-SEC-04", regle: "vent : « à vérifier » à force 5", securite: true, fichier: "securite.js", de: "else if (F.force >= VENT_SECURITE.aVerifier) r.push(", vers: "else if (F.force > VENT_SECURITE.aVerifier) r.push(" },
  { id: "M-SEC-05", regle: "vent lu sur les rafales (AP-10)", securite: true, fichier: "securite.js", de: "const raf = deuxModeles(s.rafalesMs, s.rafalesMsAutre);", vers: "const raf = null;" },
  { id: "M-SEC-06", regle: "sans rafales : vent moyen + 1", securite: true, fichier: "securite.js", de: "(forceBeaufort(moy)) + 1, partielles", vers: "(forceBeaufort(moy)) + 0, partielles" },
  { id: "M-SEC-07", regle: "désaccord des modèles lu au plus fort (D6-14)", securite: true, fichier: "securite.js", de: "return b == null ? null : Math.max(a, b);", vers: "return b == null ? null : Math.min(a, b);" },
  { id: "M-SEC-08", regle: "second modèle illisible → inconnu", securite: true, fichier: "securite.js", de: "return b == null ? null : Math.max(a, b);", vers: "return b == null ? a : Math.max(a, b);" },
  { id: "M-SEC-09", regle: "rafale contredite par le vent moyen (CT-32)", securite: true, fichier: "securite.js", de: "return g > f ? { force: g", vers: "return false ? { force: g" },
  { id: "M-SEC-10", regle: "vent inconnu → à vérifier", securite: true, fichier: "securite.js", de: `manque = raison("INSUFFICIENT_DATA", "vent"`, vers: `manque = raison("SAFE", "vent"` },
  { id: "M-SEC-11", regle: "danger établi aux heures connues malgré une heure inconnue", securite: true, fichier: "securite.js", de: "if (f < VENT_SECURITE.aVerifier) return [manque];", vers: "return [manque];" },
  { id: "M-SEC-12", regle: "âge de la prévision : plus de 12 h → à vérifier (PT9-01)", securite: true, fichier: "securite.js", de: "if (p.ageMin > AGE_MAX_MIN) return", vers: "if (p.ageMin > AGE_MAX_MIN * 100) return" },
  { id: "M-SEC-13", regle: "âge de la prévision inconnu → à vérifier", securite: true, fichier: "securite.js", de: `if (!valide(p.ageMin)) return [raison("INSUFFICIENT_DATA"`, vers: `if (!valide(p.ageMin)) return [raison("SAFE"` },
  { id: "M-SEC-14", regle: "créneau non couvert par la prévision → à vérifier", securite: true, fichier: "securite.js", de: "if (p.couvreCreneau !== true) return", vers: "if (p.couvreCreneau === 42) return" },
  { id: "M-SEC-15", regle: "engagement inconnu → à vérifier (audit A12)", securite: true, fichier: "securite.js", de: "return engagementDe(s) == null ? [raison(", vers: "return false ? [raison(" },
  { id: "M-SEC-16", regle: "houle au-delà du maximum + 0,5 m → non recommandé", securite: true, fichier: "securite.js", de: "if (engage === true || h > hmax + HOULE_MARGE_M) return", vers: "if (engage === true || h > hmax + HOULE_MARGE_M * 10) return" },
  { id: "M-SEC-17", regle: "houle inconnue en côte ouverte → à vérifier", securite: true, fichier: "securite.js", de: `raison("INSUFFICIENT_DATA", "houle", "houle inconnue en côte ouverte"`, vers: `raison("SAFE", "houle", "houle inconnue en côte ouverte"` },
  { id: "M-SEC-18", regle: "houle au-dessus du maximum → au moins à vérifier", securite: true, fichier: "securite.js", de: "if (h <= hmax) return [];", vers: "if (h <= hmax + 99) return [];" },
  { id: "M-SEC-19", regle: "houle maximale inconnue → à vérifier", securite: true, fichier: "securite.js", de: "if (hmax == null) return [raison(", vers: "if (hmax == null) return []; if (false) return [raison(" },
  { id: "M-SEC-20", regle: "courant : coefficient au-delà de la limite → non recommandé", securite: true, fichier: "securite.js", de: "if (lim != null && coef != null && coef > lim) return", vers: "if (lim != null && coef != null && coef > lim + 50) return" },
  { id: "M-SEC-21", regle: "isolement : le flot coupe le retour → non recommandé (D6-21)", securite: true, fichier: "securite.js", de: `if (i === true) return [raison("DANGER", "isolement"`, vers: `if (i === true) return [raison("CAUTION", "isolement"` },
  { id: "M-SEC-22", regle: "pleine mer pendant le créneau d'un poste de basse mer → non recommandé", securite: true, fichier: "securite.js", de: "if (pm) return [raison(\"DANGER\", \"isolement\"", vers: "if (false) return [raison(\"DANGER\", \"isolement\"" },
  { id: "M-SEC-23", regle: "accès selon la marée inconnu → à vérifier", securite: true, fichier: "securite.js", de: `if (i === null) return [raison("INSUFFICIENT_DATA", "isolement"`, vers: `if (i === 7) return [raison("INSUFFICIENT_DATA", "isolement"` },
  { id: "M-SEC-24", regle: "nuit sur un poste engagé → non recommandé", securite: true, fichier: "securite.js", de: `if (nuit === true && engage === true) return [raison("DANGER", "nuit"`, vers: `if (nuit === true && engage === true) return [raison("CAUTION", "nuit"` },
  { id: "M-SEC-25", regle: "vigilance orange ou rouge → non recommandé (D6-20)", securite: true, fichier: "securite.js", de: `if (v.couleur === "orange" || v.couleur === "rouge") return [raison("DANGER"`, vers: `if (v.couleur === "rouge") return [raison("DANGER"` },
  { id: "M-SEC-26", regle: "vigilance jaune → à vérifier", securite: true, fichier: "securite.js", de: `if (v.couleur === "jaune") return [raison("CAUTION"`, vers: `if (v.couleur === "jaune") return [];  if (false) return [raison("CAUTION"` },
  { id: "M-SEC-27", regle: "vigilance lue mais illisible → à vérifier", securite: true, fichier: "securite.js", de: `return [raison("INSUFFICIENT_DATA", "vigilance", "vigilance lue mais illisible"`, vers: `return []; return [raison("INSUFFICIENT_DATA", "vigilance", "vigilance lue mais illisible"` },
  { id: "M-SEC-28", regle: "le pire l'emporte (K-29)", securite: true, fichier: "securite.js", de: "(ETATS.indexOf(x.etat) > ETATS.indexOf(e) ? x.etat : e)", vers: "(ETATS.indexOf(x.etat) < ETATS.indexOf(e) ? x.etat : e)" },
  { id: "M-SEC-29", regle: "signe « ! » seulement pour une condition dangereuse (AP-09)", securite: true, fichier: "securite.js", de: "&& !r.inconnue && CONDITIONS_SIGNE.has(r.regle));", vers: "&& CONDITIONS_SIGNE.has(r.regle));" },
  { id: "M-SEC-30", regle: "« Non recommandé » pour DANGER et BLOCKED", securite: true, fichier: "securite.js", de: `(etat === "DANGER" || etat === "BLOCKED" ? "Non recommandé"`, vers: `(etat === "BLOCKED" ? "Non recommandé"` },
  { id: "M-SEC-31", regle: "jamais « au vert » sans alerte connue (libellé)", securite: true, fichier: "securite.js", de: `: etat !== "SAFE" ? "À vérifier"`, vers: `: etat === "DANGER" ? "À vérifier"` },
  { id: "M-SEC-32", regle: "rappel de vigilance non lue", securite: true, fichier: "securite.js", de: `rappelVigilance: lue ? null : "Vigilance`, vers: `rappelVigilance: true ? null : "Vigilance` },
  // ——— Journée entière d'un spot sans créneau (P11-R4 ; Félix, 24 déc. 2026) ———
  { id: "M-R4-01", regle: "spot sans créneau : sécurité lue sur la journée entière (danger du matin compté jusqu'au soir)", securite: true, fichier: "index.js", de: "const journee = jour.creneaux.length ? null : dangerJournee(spot, dateISO, o);", vers: "const journee = null;" },
  { id: "M-R4-02", regle: "journée entière : de minuit à minuit (jamais raccourcie)", securite: true, fichier: "index.js", de: "finMs = msAtLocal(dateISO, 24), jour = { debutMs, finMs };", vers: "finMs = msAtLocal(dateISO, 12), jour = { debutMs, finMs };" },
  { id: "M-R4-03", regle: "journée entière : un danger avéré est dit", securite: true, fichier: "index.js", de: `const dit = s.etat === "DANGER" || s.etat === "BLOCKED" ||`, vers: `const dit = s.etat === "BLOCKED" ||` },
  { id: "M-R4-04", regle: "journée entière : une prudence (force 5, vigilance jaune) est dite", securite: true, fichier: "index.js", de: `s.raisons.some((r) => r.etat === "CAUTION" && !r.inconnue);\n  if (!dit) return null;`, vers: `false;\n  if (!dit) return null;` },
  // ——— Classement (src/bord/v3/classement.js) : sécurité avant la note, Confiance sans effet sur le rang ———
  { id: "M-CLA-01", regle: "un non recommandé n'est jamais proposé", securite: true, fichier: "classement.js", de: `export const estNonRecommande = (s) => s.securite === "DANGER" || s.securite === "BLOCKED";`, vers: `export const estNonRecommande = (s) => s.securite === "BLOCKED";` },
  { id: "M-CLA-02", regle: "Top : seulement les spots sans alerte et documentés", securite: true, fichier: "classement.js", de: `export const estDocumente = (s) => s.securite === "SAFE" && s.aVerifier === false`, vers: `export const estDocumente = (s) => s.securite !== "DANGER" && s.aVerifier === false` },
  { id: "M-CLA-03", regle: "ordre par la Favorabilité", securite: false, fichier: "classement.js", de: "export const ordre = (a, b) => note(b) - note(a) ||", vers: "export const ordre = (a, b) => note(a) - note(b) ||" },
  { id: "M-CLA-04", regle: "place réservée : temps de route vérifié de 15 min ou moins (V3-016)", securite: false, fichier: "classement.js", de: "const proche = (s) => s.trajetVerifie === true && minutes(s.trajetMin) && s.trajetMin <= PROCHE_MIN;", vers: "const proche = (s) => minutes(s.trajetMin) && s.trajetMin <= PROCHE_MIN * 4;" },
  // ——— Sécurité en mer, moteur BATEAU (src/bateau/v3/securite.js ; P12-S05, T-SEC-03) : chaque règle SEC_*, et ses bornes ———
  { id: "M-BAT-01", regle: "SEC_VENT : non recommandé dès force 5", securite: true, fichier: "securite.js", de: "if (f.force >= VENT.nonRecommande) out.push(", vers: "if (f.force > VENT.nonRecommande) out.push(" },
  { id: "M-BAT-02", regle: "SEC_VENT : à vérifier dès force 4", securite: true, fichier: "securite.js", de: "else if (f.force >= VENT.aVerifier) out.push(", vers: "else if (f.force > VENT.aVerifier) out.push(" },
  { id: "M-BAT-03", regle: "SEC_VENT : vent inconnu → à vérifier", securite: true, fichier: "securite.js", de: `if (!f) return [raison("INSUFFICIENT_DATA", "SEC_VENT"`, vers: `if (!f) return []; if (false) return [raison("INSUFFICIENT_DATA", "SEC_VENT"` },
  { id: "M-BAT-04", regle: "rafale inconnue : vent moyen + 1", securite: true, fichier: "securite.js", de: ': fm != null ? [fm + 1, "vent moyen + 1"] : null;', vers: ': fm != null ? [fm, "vent moyen + 1"] : null;' },
  { id: "M-BAT-05", regle: "SEC_CATEGORIE : vent au-delà de la catégorie → non recommandé", securite: true, fichier: "securite.js", de: "if (f.force > lim.force) out.push(", vers: "if (f.force > lim.force + 9) out.push(" },
  { id: "M-BAT-06", regle: "SEC_CATEGORIE : vagues au-delà de la catégorie → non recommandé", securite: true, fichier: "securite.js", de: "if (hs > lim.hsM) out.push(", vers: "if (hs > lim.hsM * 10) out.push(" },
  { id: "M-BAT-07", regle: "SEC_CATEGORIE : marge d'un Beaufort (P12-Q1)", securite: true, fichier: "securite.js", de: "else if (f.force > lim.force - MARGE_CATEGORIE_BEAUFORT) out.push(", vers: "else if (f.force > lim.force) out.push(" },
  { id: "M-BAT-08", regle: "SEC_HOULE : Hs au-delà du seuil → non recommandé", securite: true, fichier: "securite.js", de: "if (s && hs > s.nonRecommande) out.push(", vers: "if (s && hs > s.nonRecommande * 2) out.push(" },
  { id: "M-BAT-09", regle: "SEC_HOULE : Hs doublée dans le raz (C, D)", securite: true, fichier: "securite.js", de: "const hs = raz ? h * FACTEUR_RAZ : h,", vers: "const hs = raz ? h : h," },
  { id: "M-BAT-10", regle: "SEC_HOULE : cambrure → non recommandé", securite: true, fichier: "securite.js", de: "if (S >= CAMBRURE.nonRecommande) out.push(", vers: "if (S >= CAMBRURE.nonRecommande * 3) out.push(" },
  { id: "M-BAT-11", regle: "Hs = 1,25 × Hm0 près de la côte", securite: true, fichier: "securite.js", de: "const facteur = c.cotiere === false && !peuProfonde ? 1 : FACTEUR_COTE;", vers: "const facteur = 1;" },
  { id: "M-BAT-12", regle: "SEC_MER : mer agitée → à vérifier", securite: true, fichier: "securite.js", de: "if (hs >= MER_AGITEE_M) out.push(", vers: "if (hs > MER_AGITEE_M + 9) out.push(" },
  { id: "M-BAT-13", regle: "SEC_ARMEMENT : au-delà de la distance d'un abri → non recommandé", securite: true, fichier: "securite.js", de: "if (d > max) return [raison(\"DANGER\", \"SEC_ARMEMENT\"", vers: "if (d > max * 10) return [raison(\"DANGER\", \"SEC_ARMEMENT\"" },
  { id: "M-BAT-14", regle: "SEC_ARMEMENT : distance d'un abri inconnue → à vérifier", securite: true, fichier: "securite.js", de: "if (!valide(d)) return [raison(", vers: "if (!valide(d)) return []; if (false) return [raison(" },
  { id: "M-BAT-15", regle: "SEC_RAZ : vent contre le courant → non recommandé (P12-Q1)", securite: true, fichier: "securite.js", de: `if (c.ventContreCourant === true) return [raison("DANGER", "SEC_RAZ"`, vers: `if (c.ventContreCourant === true) return [raison("CAUTION", "SEC_RAZ"` },
  { id: "M-BAT-16", regle: "SEC_RAZ : renverse inconnue → à vérifier", securite: true, fichier: "securite.js", de: "if (c.ventContreCourant !== false || c.renverseConnue !== true) return", vers: "if (c.ventContreCourant === 42) return" },
  { id: "M-BAT-17", regle: "SEC_BMS : BMS en cours → non recommandé", securite: true, fichier: "securite.js", de: "if (c.bmsEnCours === true) return [raison(", vers: "if (false) return [raison(" },
  { id: "M-BAT-18", regle: "SEC_BMS : une prévision de force 7 vaut BMS", securite: true, fichier: "securite.js", de: "if (f && f.force >= BMS_FORCE) return [raison(", vers: "if (f && f.force > BMS_FORCE + 9) return [raison(" },
  { id: "M-BAT-19", regle: "SEC_VISIBILITE : brume → non recommandé", securite: true, fichier: "securite.js", de: "if (milles < VISIBILITE_MILLES.brume) out.push(", vers: "if (milles < 0) out.push(" },
  { id: "M-BAT-20", regle: "SEC_VISIBILITE : inconnue → à vérifier", securite: true, fichier: "securite.js", de: `if (v.pire == null) return [raison("INSUFFICIENT_DATA", "SEC_VISIBILITE"`, vers: `if (v.pire == null) return []; if (false) return [raison("INSUFFICIENT_DATA", "SEC_VISIBILITE"` },
  { id: "M-BAT-21", regle: "SEC_ORAGE : orage et rafales de force 5 → non recommandé (P12-Q1)", securite: true, fichier: "securite.js", de: "if (f && f.force >= VENT.nonRecommande) return [raison(\"DANGER\", \"SEC_ORAGE\"", vers: "if (false) return [raison(\"DANGER\", \"SEC_ORAGE\"" },
  { id: "M-BAT-22", regle: "SEC_ORAGE : risque inconnu → à vérifier", securite: true, fichier: "securite.js", de: "if (!a.length || a.some((x) => x !== false)) return", vers: "if (false) return" },
  { id: "M-BAT-23", regle: "SEC_NUIT : retour après le coucher → à vérifier", securite: true, fichier: "securite.js", de: `if (c.retourApresCoucher === true) return [raison("CAUTION"`, vers: `if (c.retourApresCoucher === 42) return [raison("CAUTION"` },
  { id: "M-BAT-24", regle: "SEC_DONNEES : prévision de plus de 12 h → à vérifier", securite: true, fichier: "securite.js", de: "if (c.ageMin > AGE_MAX_MIN) return", vers: "if (c.ageMin > AGE_MAX_MIN * 100) return" },
  { id: "M-BAT-25", regle: "SEC_DONNEES : créneau non couvert → à vérifier", securite: true, fichier: "securite.js", de: "if (c.couvreCreneau !== true) return", vers: "if (c.couvreCreneau === 42) return" },
  { id: "M-BAT-26", regle: "le pire l'emporte", securite: true, fichier: "securite.js", de: "(ETATS.indexOf(x.etat) > ETATS.indexOf(e) ? x.etat : e), \"SAFE\")", vers: "(ETATS.indexOf(x.etat) < ETATS.indexOf(e) ? x.etat : e), \"SAFE\")" },
  { id: "M-BAT-27", regle: "sans bateau, aucun verdict (BAT-09, AC-P11-01)", securite: true, fichier: "securite.js", de: `return { etat: null, manque: "bateau", raisons: [], rappels: RAPPELS };`, vers: `return { etat: "SAFE", manque: null, raisons: [], rappels: RAPPELS };` },
  // ——— Espèces et classement du BATEAU (src/bateau/v3/especes.js, sortie.js ; revue R2, constat 23) : règles absolues ———
  { id: "M-BAT-28", regle: "lieu jaune fermé du 1er janvier au 30 avril, relâcher compris", securite: true, fichier: "especes.js", de: "if (v >= 101 && v <= 430) return { ouverte: false", vers: "if (v >= 101 && v <= 100) return { ouverte: false" },
  { id: "M-BAT-29", regle: "date inconnue : aucune espèce proposée", securite: true, fichier: "especes.js", de: "if (!dateValide(c.dateISO)) return { proposees: []", vers: "if (false) return { proposees: []" },
  { id: "M-BAT-30", regle: "la zone suit la meilleure espèce (multi-espèces)", securite: false, fichier: "especes.js", de: "proposees.sort((a, b) => cleTri(b) - cleTri(a)", vers: "proposees.sort((a, b) => cleTri(a) - cleTri(b)" },
  { id: "M-BAT-31", regle: "donnée inconnue : plage entière, jamais de hausse", securite: false, fichier: "especes.js", de: ".filter((k) => k.valeur == null).reduce((s, k) => s + k.max, 0);", vers: ".filter((k) => k.valeur == null).reduce((s, k) => s + 0, 0);" },
  { id: "M-BAT-32", regle: "route : au-delà du temps maximal, « Plus loin »", securite: false, fichier: "sortie.js", de: "fini(z.tempsMin) && z.tempsMin > max,", vers: "fini(z.tempsMin) && z.tempsMin > max * 100," },
  { id: "M-BAT-33", regle: "zone non recommandée jamais classée", securite: true, fichier: "sortie.js", de: `const nonRecommandees = jugees.filter((z) => z.etat === "DANGER"), reste = jugees.filter((z) => z.etat !== "DANGER");`, vers: `const nonRecommandees = jugees.filter((z) => z.etat === "DANGER"), reste = jugees;` },
  { id: "M-BAT-34", regle: "saisie incomplète : jamais le profil à sa place", securite: true, fichier: "sortie.js", de: "if (saisie != null) { if (!bateauValide(saisie)) return null;", vers: "if (saisie != null) { if (!bateauValide(saisie)) return bateauValide(profil) ? { bateau: profil, origine: \"profil\", aEnregistrer: null } : null;" },
];

/** Copie jetable du dépôt (sans .git ni node_modules, relié ; le journal des décisions, la page BORD publiée et la spécification BATEAU, lus par tests/bateau-v3.mjs, AC-P11-02) : une mutation interrompue ne touche jamais le dépôt. */
function copie() {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "spumy-mutation-"));
  for (const e of ["src", "tests", "data", "scripts", "package.json", "docs/DECISIONS_LOG.md", "docs/SPEC-MOTEUR-BATEAU.md", "bord-v3/index.html"]) fs.cpSync(path.join(RACINE, e), path.join(d, e), { recursive: true });
  fs.symlinkSync(path.join(RACINE, "node_modules"), path.join(d, "node_modules"));
  return d;
}

/** Rejoue les tests dans la copie : vrai si tous passent. */
const passent = (d, tests = TESTS) => tests.every((t) => spawnSync(process.execPath, [t], { cwd: d, encoding: "utf8", timeout: 300000 }).status === 0);

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const d = copie(), res = [];
  try {
    if (!passent(d) || !passent(d, TESTS_BATEAU)) throw new Error("les tests du moteur échouent sans mutation : rien n'est mesurable");
    const k = process.argv.indexOf("--seul"), seules = k > 0 ? process.argv[k + 1].split(",") : null; // reprise de quelques essais (le score n'est valable qu'en entier)
    for (const m of MUTATIONS.filter((x) => !seules || seules.includes(x.id))) {
      const { dossier, tests } = cibleDe(m), p = path.join(d, dossier, m.fichier), avant = fs.readFileSync(p, "utf8"), n = avant.split(m.de).length - 1;
      if (n !== 1) throw new Error(`${m.id} mal posé : motif trouvé ${n} fois dans ${m.fichier}`);
      fs.writeFileSync(p, avant.replace(m.de, () => m.vers));
      try { res.push({ ...m, reperee: !passent(d, tests) }); } finally { fs.writeFileSync(p, avant); }
      console.log(`${res.at(-1)?.reperee ? "✓ repérée " : "✗ SURVIT  "} ${m.id} ${m.regle}`);
    }
  } finally { fs.rmSync(d, { recursive: true, force: true }); }
  const rep = res.filter((r) => r.reperee).length, score = Math.round((rep / res.length) * 10000) / 100, survivantesSec = res.filter((r) => r.securite && !r.reperee);
  const j = process.argv.indexOf("--json");
  if (j > 0) fs.writeFileSync(process.argv[j + 1], `${JSON.stringify({ score, reperees: rep, essayees: res.length, survivantes: res.filter((r) => !r.reperee).map((r) => r.id) }, null, 2)}\n`);
  console.log(`[mutation-moteur] score ${String(score).replace(".", ",")} % (${rep}/${res.length}) ; règles de sécurité qui survivent : ${survivantesSec.length}`);
  process.exit(score >= 80 && survivantesSec.length === 0 ? 0 : 1);
}
