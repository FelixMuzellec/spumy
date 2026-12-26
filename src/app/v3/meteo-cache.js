// V3, phase 10 — dernière météo reçue, gardée sur l'appareil (06 § 3, points 2 et 4 ; OFF-01, OFF-03 ; CT-05) : sans réseau, l'application
// rouverte retrouve les valeurs de moins de 12 h avec leur âge. Base à part de celle du journal ; clés : maille de 0,01° des spots, jamais la
// position de la personne. La lecture et l'écriture ne bloquent rien : sans stockage, le cache reste en mémoire.
import { AGE_MAX_MS } from "../../core/meteo/openmeteo.js";

const BASE = "spumy-v3-meteo", MAGASIN = "points";
/** @typedef {{ v: any, at: number }} Entree */

/** @returns {Promise<IDBDatabase>} */
const ouvrir = () => new Promise((ok, ko) => {
  if (typeof indexedDB === "undefined") { ko(new Error("stockage absent")); return; }
  const r = indexedDB.open(BASE, 1);
  r.onupgradeneeded = () => { r.result.createObjectStore(MAGASIN); };
  r.onsuccess = () => { r.result.onversionchange = () => r.result.close(); ok(r.result); };
  r.onerror = () => ko(r.error); r.onblocked = () => ko(new Error("stockage occupé"));
});
/** Une entrée gardée est-elle encore utile et lisible ? @param {any} e @param {number} ms */
export const utile = (e, ms) => !!e && typeof e.at === "number" && e.at <= ms + 6e4 && ms - e.at <= AGE_MAX_MS && !!e.v?.principal?.hourly && e.v.recupereLe === e.at;

/**
 * Cache de la météo : en mémoire, rempli au départ depuis l'appareil (`pret`), recopié ensuite à chaque valeur reçue.
 * @param {() => number} [horloge] @returns {import("../../core/meteo/openmeteo.js").Cache & { pret: Promise<void> }}
 */
export function cacheAppareil(horloge = Date.now) {
  /** @type {Map<string, Entree>} */
  const m = new Map(), attente = /** @type {Map<string, Entree>} */ (new Map());
  let ecriture = false;
  const pret = ouvrir().then((db) => new Promise((/** @type {(v: void) => void} */ ok) => {
    const tx = db.transaction(MAGASIN, "readwrite"), c = tx.objectStore(MAGASIN).openCursor(), ms = horloge();
    c.onsuccess = () => { const k = c.result; if (!k) return; if (utile(k.value, ms)) { if (!m.has(String(k.key))) m.set(String(k.key), k.value); } else k.delete(); k.continue(); };
    tx.oncomplete = tx.onerror = tx.onabort = () => { db.close(); ok(); };
  })).catch(() => {});
  const ecrire = () => {
    ecriture = false; const l = [...attente]; attente.clear();
    ouvrir().then((db) => { const tx = db.transaction(MAGASIN, "readwrite"), s = tx.objectStore(MAGASIN); for (const [k, e] of l) s.put(e, k); tx.oncomplete = tx.onerror = tx.onabort = () => db.close(); }).catch(() => {});
  };
  return { get: (k) => m.get(k), set: (k, e) => { m.set(k, e); attente.set(k, e); if (!ecriture) { ecriture = true; setTimeout(ecrire, 0); } }, pret };
}
/** Efface la météo gardée (« Effacer mon journal », PRV-04). @returns {Promise<void>} */
export const oublierMeteo = () => ouvrir().then((db) => new Promise((/** @type {(v: void) => void} */ ok) => { const tx = db.transaction(MAGASIN, "readwrite"); tx.objectStore(MAGASIN).clear(); tx.oncomplete = tx.onerror = tx.onabort = () => { db.close(); ok(); }; })).catch(() => {});
