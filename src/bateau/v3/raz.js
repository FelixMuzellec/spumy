// MOTEUR BATEAU V3 — zones de raz (Félix, 2 janv. 2027, 10 h 50, question P12-Q5 n° 23 : « Liste sourcée + tes marques ») : une marque
// est « dans un raz » quand tu l'as marquée ainsi dans sa fiche, ou quand la liste sourcée la range dans un raz. Sans l'un ni l'autre, la
// marque n'est pas dite dans un raz (le verdict l'écrit). La règle SEC_RAZ validée (31 déc. 2026, 18 h 47) agit alors : courant et heures de
// renverse inconnus de l'application → « à vérifier, passer à l'étale » ; jamais « au vert ». Module pur : le stockage est lu et écrit ailleurs.
// Tes marquages sont gardés à part (CLE_RAZ), jamais dans les fiches du mode Offshore actuel, que la V2 réécrit sans ce champ : rien ne se perd.

/** Clé de tes marquages « raz » : liste des identifiants de marques, sur cet appareil. */
export const CLE_RAZ = "spumy:v3:bateau:raz";

/** Identifiants de marque de la V2 (« b… ») : tout autre texte est écarté. @param {unknown} x */
const idValide = (x) => typeof x === "string" && /^b[\w-]{1,64}$/.test(x);

/** Tes marquages, lus du texte gardé ; illisible → aucun (jamais deviné). @param {string | null | undefined} texte @returns {Set<string>} */
export function lireMarquesRaz(texte) {
  if (!texte) return new Set();
  try { const x = JSON.parse(texte); return new Set(Array.isArray(x) ? x.filter(idValide) : []); } catch { return new Set(); }
}

/** Texte à garder après avoir marqué (oui) ou démarqué (non) une marque. @param {Set<string>} marques @param {string} id @param {boolean} oui */
export function ecrireMarquesRaz(marques, id, oui) {
  const s = new Set(marques); if (!idValide(id)) return JSON.stringify([...s].sort());
  if (oui) s.add(id); else s.delete(id);
  return JSON.stringify([...s].sort());
}

/**
 * Une zone est-elle dans un raz ? Ton marquage d'abord, puis la liste sourcée (chaque raz : `contient(zone)` et ses sources).
 * @param {{ id: string, lat: number, lon: number }} zone @param {Set<string>} marques
 * @param {{ id: string, nom: string, sources: string[], contient: (z: { lat: number, lon: number }) => boolean }[]} [liste]
 * @returns {{ raz: boolean, par: "marque" | "liste" | null, nom: string | null, sources: string[] }}
 */
export function razDeZone(zone, marques, liste = []) {
  if (marques.has(zone.id)) return { raz: true, par: "marque", nom: null, sources: [] };
  const l = liste.find((r) => r.sources.length >= 2 && r.contient(zone)); // deux sources par raz (décision du 2 janv. 2027)
  return l ? { raz: true, par: "liste", nom: l.nom, sources: l.sources } : { raz: false, par: null, nom: null, sources: [] };
}

/** Zones avec leur raz (champ `raz` lu par la sécurité et les espèces, `razPar` pour l'écran). @template {{ id: string, lat: number, lon: number }} Z @param {Z[]} zones @param {Set<string>} marques @param {Parameters<typeof razDeZone>[2]} [liste] */
export const avecRaz = (zones, marques, liste = []) => zones.map((z) => { const r = razDeZone(z, marques, liste); return { ...z, raz: r.raz, razPar: r }; });
