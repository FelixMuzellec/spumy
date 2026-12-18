// V3, phase 10 — journal V3 sur l'appareil (06 § 7, PF-25) : IndexedDB, un enregistrement par journal, dans la même base que
// l'application actuelle mais sous sa propre clé (les données actuelles ne sont jamais modifiées, JRN-03). Chaque
// changement relit puis réécrit dans une seule transaction : deux onglets ouverts ne s'effacent pas l'un l'autre. Une
// lecture ratée n'est jamais prise pour un journal vide ; une écriture refusée est dite, jamais silencieuse.
import { SpumyError } from "../../core/errors.js";
import { etatVide, migrer, reprendreV2 } from "./journal.js";

const BASE = "guide-bar", MAGASIN = "kv", CLE = "v3:journal", PHOTOS = "v3:photo:";
/** @typedef {import("./journal.js").Etat} Etat */

/** @returns {Promise<IDBDatabase>} */
function ouvrir() {
  return new Promise((ok, ko) => {
    if (typeof indexedDB === "undefined") { ko(new SpumyError("STOCKAGE_INDISPONIBLE")); return; }
    const r = indexedDB.open(BASE, 1);
    r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains(MAGASIN)) r.result.createObjectStore(MAGASIN); };
    r.onsuccess = () => { r.result.onversionchange = () => r.result.close(); ok(r.result); };
    r.onerror = () => ko(new SpumyError("STOCKAGE_INDISPONIBLE", { cause: r.error }));
    r.onblocked = () => ko(new SpumyError("STOCKAGE_INDISPONIBLE"));
  });
}
/** @param {unknown} e */
const erreur = (e) => (e instanceof SpumyError ? e : new SpumyError(/** @type {any} */ (e)?.name === "QuotaExceededError" ? "STOCKAGE_PLEIN" : "STOCKAGE_INDISPONIBLE", { cause: /** @type {any} */ (e) }));
/** Une transaction ; `f` agit sur le magasin et rend la valeur finale par `rendre`, ou annule tout par `refuser`. @template T @param {IDBTransactionMode} mode @param {(m: IDBObjectStore, rendre: (v: T) => void, refuser: (message: string) => void) => void} f @returns {Promise<T>} */
async function transaction(mode, f) {
  const db = await ouvrir();
  try {
    return await new Promise((ok, ko) => {
      const tx = db.transaction(MAGASIN, mode); let v = /** @type {any} */ (null), refus = /** @type {SpumyError | null} */ (null);
      tx.oncomplete = () => ok(v); tx.onerror = () => ko(erreur(tx.error)); tx.onabort = () => ko(refus ?? erreur(tx.error));
      f(tx.objectStore(MAGASIN), (x) => { v = x; }, (message) => { refus = new SpumyError("DONNEE_INVALIDE", { message }); tx.abort(); });
    });
  } catch (e) { throw erreur(e); } finally { db.close(); }
}

/** Textes du journal actuel (lecture seule). @returns {Record<string, string | null>} */
export function textesActuels() {
  /** @type {Record<string, string | null>} */
  const t = {};
  try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && (k.startsWith("bar:journal:") || k.startsWith("bar:myspots:") || k === "bar:offshore:trips")) t[k] = localStorage.getItem(k); } } catch { /* stockage refusé */ }
  return t;
}
/**
 * Change le journal : relit, applique `f`, réécrit, dans une transaction. `f` rend le nouvel état (le même objet : rien
 * n'est écrit). Un journal d'une version antérieure est migré (OFF-04) ; un contenu illisible ou plus récent bloque l'écriture. @param {(e: Etat) => Etat} f @returns {Promise<Etat>}
 */
export function modifier(f) {
  return transaction("readwrite", (m, rendre, refuser) => {
    const r = m.get(CLE);
    r.onsuccess = () => {
      const lu = r.result === undefined ? { etat: etatVide(), change: true } : migrer(r.result);
      if ("refus" in lu) { refuser(lu.refus); return; }
      const avant = lu.etat, apres = f(avant);
      if (apres !== avant || lu.change) m.put(apres, CLE);
      rendre(apres);
    };
  });
}
/** Contenu enregistré, sans contrôle ni changement (écran d'erreur, CT-33) ; null s'il n'y en a pas. @returns {Promise<any>} */
export const lireBrut = () => transaction("readonly", (m, rendre) => { const r = m.get(CLE); r.onsuccess = () => rendre(r.result ?? null); });
/** Ouvre le journal et y ajoute les sorties du journal actuel qui n'y sont pas. @returns {Promise<{ etat: Etat, reprises: number, illisibles: string[], ecartees: number }>} */
export async function charger() {
  const textes = textesActuels(); let reprises = 0, ecartees = 0, illisibles = /** @type {string[]} */ ([]);
  const etat = await modifier((e) => { if (/** @type {any} */ (e).repriseArretee) return e; const r = reprendreV2(e, textes); reprises = r.ajoutees; illisibles = r.illisibles; ecartees = r.ecartees; return r.etat; });
  return { etat, reprises, illisibles, ecartees };
}

/** Photo d'une prise, réduite (1 600 px de côté, 1 Mo au plus) ; rend son identifiant. @param {File} fichier */
export async function garderPhoto(fichier) {
  const img = await createImageBitmap(fichier), k = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement("canvas");
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext("2d")?.drawImage(img, 0, 0, c.width, c.height); img.close();
  let b = /** @type {Blob | null} */ (null);
  for (const q of [0.86, 0.74, 0.6, 0.45]) { b = await new Promise((ok) => c.toBlob(ok, "image/jpeg", q)); if (b && b.size <= 1e6) break; }
  if (!b) throw new SpumyError("VALIDATION");
  const id = `${PHOTOS}${Date.now().toString(36)}${Math.floor(Math.random() * 46656).toString(36)}`, blob = b;
  await transaction("readwrite", (m, rendre) => { m.put(blob, id); rendre(id); });
  return id;
}
/** @param {string} id @returns {Promise<Blob | null>} */
export const lirePhoto = (id) => transaction("readonly", (m, rendre) => { const r = m.get(id); r.onsuccess = () => rendre(r.result ?? null); });

/**
 * Efface tout le journal V3 de l'appareil (sorties, versions, spots ajoutés, nom) et ses photos, puis relit pour le prouver.
 * Le journal de l'application actuelle, bateau compris, n'est jamais touché d'ici : il n'est plus repris ensuite. @returns {Promise<boolean>}
 */
export async function toutEffacer() {
  await transaction("readwrite", (m, rendre) => { const r = m.getAllKeys(); r.onsuccess = () => { for (const k of r.result) if (String(k).startsWith(PHOTOS)) m.delete(k); m.put({ ...etatVide(), repriseArretee: true }, CLE); rendre(true); }; });
  return transaction("readonly", (m, rendre) => { const r = m.getAllKeys(), e = m.get(CLE); e.onsuccess = () => rendre(!r.result.some((k) => String(k).startsWith(PHOTOS)) && e.result?.sorties.length === 0 && e.result?.spots.length === 0); });
}
/** Efface les sorties importées d'un autre pêcheur. @param {string} nom */
export const oublierPecheur = (nom) => modifier((e) => ({ ...e, sorties: e.sorties.filter((s) => s.importeDe !== nom) }));
