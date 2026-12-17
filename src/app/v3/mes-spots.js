// V3, phase 10 — spots ajoutés par la personne (SPOT-06, T-SPOT-01) : privés, sur l'appareil, rattachés à aucun guide. Un
// spot ajouté devient une fiche au même format que les autres, donc passe par le même moteur, le même temps de route et le
// même classement. Ce que la personne n'a pas dit reste INCONNU : la sécurité est alors « à vérifier », jamais au vert. Pur.
import { portDe } from "../../bord/v3/creneaux.js";
import { km } from "../../core/routage/routage.js";

export const PREFIXE = "perso-";
/** Spot ajouté : en V3 (« perso- »), ou repris de l'application actuelle avec son identifiant (« moi- »), que ses sorties citent. */
export const estPerso = (/** @type {string} */ id) => id.startsWith(PREFIXE) || id.startsWith("moi-");
/** Types de poste : mêmes mots que les fiches (le régime du moteur en vient). */
export const TYPES = Object.freeze({ roche: "Pointe ou côte rocheuse", plage: "Plage", abri: "Estuaire, ria ou havre" });
/** Moments de marée que la personne sait bons ici ; décalages en heures autour de la basse ou de la pleine mer. */
export const MOMENTS = Object.freeze({ basse: ["Autour de la basse mer", "BM", -1, 1], montante: ["Marée montante", "BM", 1, 5], haute: ["Autour de la pleine mer", "PM", -1, 1], descendante: ["Marée descendante", "PM", 1, 5] });
const PORT_MAX_KM = 40; // au-delà, la marée du port le plus proche ne vaut pas pour le spot
/** @typedef {{ id: string, nom: string, lat: number, lon: number, type: keyof typeof TYPES, moments: string[], ajouteLe: string, engagement?: 3, origineV2?: any }} Perso */
const TYPE_V2 = /** @type {Record<string, Perso["type"]>} */ ({ pointe: "roche", digue: "roche", plage: "plage", estuaire: "abri", anse: "abri" });
const MOMENT_V2 = /** @type {Record<string, string>} */ ({ montant: "montante", descendant: "descendante", pm: "haute", bm: "basse" });
/**
 * Spot ajouté dans l'application actuelle → V3 (MIGRATION-V3 § 1, T-MIG-01) : identifiant, nom et position gardés, rattachement au guide
 * retiré, entrée d'origine gardée telle quelle. Un niveau « engagé » donné par la personne est repris (il rend la sécurité plus stricte) ; les
 * autres restent à vérifier. null si l'entrée est illisible. @param {any} r @returns {Perso | null}
 */
export function depuisV2(r) {
  if (!r || typeof r !== "object" || r.deleted || typeof r.id !== "string" || !r.id || !Number.isFinite(r.lat) || !Number.isFinite(r.lon)) return null;
  const at = new Date(Number.isFinite(r.createdAt) && r.createdAt > 0 ? r.createdAt : Date.UTC(2026, 0, 1)), m = MOMENT_V2[r.phase];
  return { id: r.id, nom: String(r.name || "Mon spot").slice(0, 60), lat: r.lat, lon: r.lon, type: TYPE_V2[r.type] ?? "roche", moments: m ? [m] : [], ajouteLe: at.toISOString(), ...(r.danger === 3 ? { engagement: /** @type {3} */ (3) } : {}), origineV2: r };
}

/** Saisie contrôlée ; erreur en clair, ou la fiche à garder. @param {{ nom: string, lat: number | null, lon: number | null, type: string, moments: string[] }} x @param {number} ms @param {() => number} [alea] @returns {{ erreur: string } | { spot: Perso }} */
export function nouveau(x, ms, alea = Math.random) {
  const nom = x.nom.replace(/\s+/g, " ").trim().slice(0, 60);
  if (nom.length < 2) return { erreur: "Donne un nom à ton spot (2 lettres au moins)." };
  if (typeof x.lat !== "number" || typeof x.lon !== "number" || !Number.isFinite(x.lat) || !Number.isFinite(x.lon) || x.lat < 41 || x.lat > 52 || x.lon < -6 || x.lon > 10) return { erreur: "Place ton spot en France métropolitaine." };
  if (!Object.hasOwn(TYPES, x.type)) return { erreur: "Choisis le type de côte." };
  return { spot: { id: `${PREFIXE}${ms.toString(36)}${Math.floor(alea() * 46656).toString(36).padStart(3, "0")}`, nom, lat: Math.round(x.lat * 1e5) / 1e5, lon: Math.round(x.lon * 1e5) / 1e5, type: /** @type {Perso["type"]} */ (x.type), moments: x.moments.filter((m) => Object.hasOwn(MOMENTS, m)), ajouteLe: new Date(ms).toISOString() } };
}
/** Port de marée du spot connu le plus proche, à 40 km au plus ; sinon null. @param {{ lat: number, lon: number }} p @param {import("../../bord/v3/fiche.js").SpotV3[]} catalogue @param {any} registre @returns {string | null} */
export function portProche(p, catalogue, registre) {
  let b = /** @type {{ cle: string, d: number } | null} */ (null);
  for (const x of registre ? catalogue : []) { const port = portDe(x, registre), d = km(p, x); if (port && d <= PORT_MAX_KM && (!b || d < b.d)) b = { cle: port.cle, d }; }
  return b ? b.cle : null;
}
/** Fiche d'un spot ajouté. @param {Perso} s @param {import("../../bord/v3/fiche.js").SpotV3[]} catalogue spots connus @param {any} registre ports de marée */
export function ficheDe(s, catalogue, registre) {
  const jour = s.ajouteLe.slice(0, 10), toi = (/** @type {any} */ x) => ({ statut: "OBSERVATION LOCALE", origine: "perso", verifie_le: jour, ...x }), inconnu = (/** @type {string} */ raison) => ({ statut: "INCONNU", origine: "perso", raison });
  const port = portProche(s, catalogue, registre), sans = inconnu("Non renseigné : spot ajouté par toi.");
  const maree = Object.fromEntries(Object.entries(MOMENTS).map(([k, [nom, reference, debut_h, fin_h]]) => [k, s.moments.includes(k) ? toi({ texte: `${nom} : bon moment d'après toi.`, valeur: [{ id: `${s.id}-${k}`, libelle: nom, reference, debut_h, fin_h, priorite: "bon" }] }) : inconnu("Tu n'as pas dit si ce moment est bon ici.")]));
  return { id: s.id, name: s.nom, origin: "perso", coordinates: { lat: s.lat, lon: s.lon }, access: { stationnement: sans, approche: sans, marche_min: sans, difficulte: sans, restrictions: sans },
    environment: { milieu: toi({ texte: TYPES[s.type] }), fond: sans, exposition: sans, profondeur: sans, structures: sans, courant: sans },
    tide_approaches: { ...maree, coefficients: inconnu("Plage utile de coefficient non renseignée."), port_maree: port ? toi({ valeur: port, texte: "Port de marée du spot connu le plus proche." }) : inconnu("Aucun port de marée à 40 km au plus.") },
    conditions: {}, species: [], strategies: [], lure_guidance: [], safety: { engagement: s.engagement === 3 ? toi({ valeur: 3, texte: "Poste engagé, d'après toi." }) : sans, consignes: [], houle_max_m: sans, coef_max: sans, acces_maree: sans }, regulations: [], windows: {}, photos: [], provenance: {}, quality: { statut: "candidate", criteres: { "QUAL-3": { ok: true, detail: "position placée par toi" } } } };
}
