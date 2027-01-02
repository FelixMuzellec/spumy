// MOTEUR BATEAU V3 — ajout d'une marque (B4) et saisie d'une sortie (B5) dans la V3 (Félix, 2 janv. 2027, 11 h 00, P12-Q8 : « dans la V3,
// écriture au format V2, rien perdu »). Chaque fiche est faite et nettoyée par les fonctions de la V2 (src/bateau/offshore.js, passées par
// l'appelant comme pour migration.js) : le mode Offshore actuel, sa sauvegarde GitHub et son export la relisent telles quelles. Les fiches
// déjà gardées sont reprises telles quelles, valeur pour valeur (jamais renettoyées ni réordonnées) ; la nouvelle est ajoutée à la fin. Module pur.
// Conditions de la sortie : laissées vides (`cond: null`), comme la V2 au moment de l'enregistrement ; le mode Offshore les relève à sa
// prochaine ouverture (fillCond). Aucune coordonnée ni sortie réelle dans le dépôt : essais fictifs seulement (PF-16, PF-17).

/** @param {string | null | undefined} texte @returns {unknown[] | null} liste gardée ; null si le texte gardé n'est pas une liste (rien n'est écrit) */
const liste = (texte) => { if (!texte) return []; try { const x = JSON.parse(texte); return Array.isArray(x) ? x : null; } catch { return null; } };

/** « 48.30, -4.80 », « 48,30 ; -4,80 » → { lat, lon } ; sinon null (jamais deviné). @param {string} t */
export function lireCoordonnees(t) {
  const m = /^\s*(-?\d{1,2}(?:[.,]\d+)?)\s*[,;\s]\s*(-?\d{1,3}(?:[.,]\d+)?)\s*$/.exec(String(t ?? ""));
  if (!m) return null;
  const lat = Number(m[1].replace(",", ".")), lon = Number(m[2].replace(",", "."));
  return Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? { lat, lon } : null;
}

/**
 * Nouvelle marque au format V2. @param {string | null} texte liste gardée (`bar:offshore:spots`)
 * @param {{ nom: string, lat: number | null, lon: number | null, type: string, profondeur: string | number | null, notes?: string }} s
 * @param {{ sanitizeBoatSpot: (r: any) => any, newId: (pre: string, now?: number) => string }} v2 @param {number} now
 * @returns {{ texte: string, fiche: any } | { erreur: string }}
 */
export function ajouterMarque(texte, s, { sanitizeBoatSpot, newId }, now) {
  const l = liste(texte); if (!l) return { erreur: "Tes marques gardées sont illisibles : rien n'est écrit, pour ne rien perdre. Ouvre le mode Offshore actuel." };
  if (String(s.nom ?? "").trim().length < 2) return { erreur: "Donne un nom à la marque (2 caractères au moins)." };
  if (s.lat == null || s.lon == null) return { erreur: "Place la marque : ta position, ou des coordonnées comme « 48.30, -4.80 »." };
  const p = s.profondeur === "" || s.profondeur == null ? null : Number(String(s.profondeur).replace(",", "."));
  if (p != null && !(Number.isInteger(p) && p >= 1 && p <= 500)) return { erreur: "Profondeur : un nombre entier de 1 à 500 m, ou laisse vide." };
  const fiche = sanitizeBoatSpot({ id: newId("b", now), name: s.nom, lat: s.lat, lon: s.lon, type: s.type, depth: p, notes: s.notes ?? "", createdAt: now, updatedAt: now });
  if (!fiche) return { erreur: "Fiche incomplète : vérifie le nom et la position." };
  return { texte: JSON.stringify([...l, fiche]), fiche };
}

/**
 * Nouvelle sortie au format V2. @param {string | null} texte liste gardée (`bar:offshore:trips`)
 * @param {{ zoneId: string, date: string, debut: string, fin: string, prises: { sp: string, n: string | number }[] }} s
 * @param {{ sanitizeTrip: (r: any) => any, newId: (pre: string, now?: number) => string }} v2 @param {number} now @param {string} aujourdhui date locale
 * @returns {{ texte: string, fiche: any } | { erreur: string }}
 */
export function ajouterSortie(texte, s, { sanitizeTrip, newId }, now, aujourdhui) {
  const l = liste(texte); if (!l) return { erreur: "Tes sorties gardées sont illisibles : rien n'est écrit, pour ne rien perdre. Ouvre le mode Offshore actuel." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s.date) || s.date > aujourdhui) return { erreur: "Date invalide : une sortie se note une fois faite (aujourd'hui ou avant)." };
  if (!s.debut || !s.fin) return { erreur: "Indique l'heure de début et de fin de pêche." };
  if (s.debut === s.fin) return { erreur: "Le début et la fin sont à la même heure." };
  if (s.prises.some((c) => !c.sp || !Number.isInteger(Number(c.n)) || Number(c.n) < 1)) return { erreur: "Chaque prise doit avoir une espèce et un nombre entier (1 ou plus)." };
  const fiche = sanitizeTrip({ id: newId("t", now), spotId: s.zoneId, date: s.date, start: s.debut, end: s.fin, catches: s.prises.map((c) => ({ sp: c.sp, n: Number(c.n), size: null, kept: false })), tech: [], notes: "", cond: null, createdAt: now, updatedAt: now });
  if (!fiche) return { erreur: "Sortie incomplète : vérifie les champs." };
  if (fiche.catches.length !== s.prises.length) return { erreur: "Une prise n'a pas été reconnue : vérifie l'espèce et le nombre (500 au plus)." };
  return { texte: JSON.stringify([...l, fiche]), fiche };
}
