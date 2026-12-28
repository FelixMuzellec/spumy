// V3, phase 11 — position à l'ouverture (Félix, 26 déc. 2026, 12 h 00, journal : « On doit toujours pouvoir se connecter
// automatiquement mais si on n'a pas autoriser l'application à le faire à chaque fois, l'application doit nous poser la
// question. » ; docs/phases/PHASE-11-PERIMETRE.md, P11-POS). Seul le mode, « automatique » ou « manuelle », est gardé sur
// l'appareil : jamais la position du téléphone (POS-04, PRV-01), jamais de localisation par l'adresse IP (V3-010).
// Sans mode gardé, le mode est automatique (« mode automatique par défaut », UX-V3 § 5, état « premier »).

export const CLE_MODE_POSITION = "spumy:v3:mode-position";
/** @typedef {"automatique" | "manuelle"} ModePosition */
/** @typedef {Pick<Storage, "getItem" | "setItem">} Stock */
const stockage = () => { try { return localStorage; } catch { return null; } };

/** Mode gardé ; une valeur illisible vaut « automatique ». @param {Stock | null} [s] @returns {ModePosition} */
export function lireModePosition(s = stockage()) {
  try { return s?.getItem(CLE_MODE_POSITION) === "manuelle" ? "manuelle" : "automatique"; } catch { return "automatique"; }
}
/** @param {ModePosition} mode @param {Stock | null} [s] */
export function garderModePosition(mode, s = stockage()) {
  try { s?.setItem(CLE_MODE_POSITION, mode === "manuelle" ? "manuelle" : "automatique"); } catch { /* stockage refusé : le mode vaut pour la visite */ }
}

/**
 * Ce que fait l'application à l'ouverture (P11-POS) :
 * - « manuelle » : la dernière position choisie à la main est reprise, sans aucune question ; sans elle, Home la demande comme d'habitude (« aucune ») ;
 * - automatique, permission « granted » (accordée pour toujours) : « prendre » la position sans rien demander ;
 * - automatique, permission « prompt » (accordée une seule fois, ou jamais demandée), ou état illisible : « question » de l'application d'abord ;
 *   la demande du système ne vient que sur le toucher qui y répond (POS-02, AC-P14-01) ;
 * - automatique, permission « denied », ou géolocalisation absente : « feuille » de position ouverte, avec la marche à suivre.
 * @param {{ mode: ModePosition, permission: "granted" | "prompt" | "denied" | "inconnue", geolocalisation: boolean, manuelle: boolean }} e
 * @returns {"reprendre" | "aucune" | "prendre" | "question" | "feuille"}
 */
export function ouverture(e) {
  if (e.mode === "manuelle") return e.manuelle ? "reprendre" : "aucune";
  if (!e.geolocalisation) return "feuille";
  if (e.permission === "granted") return "prendre";
  if (e.permission === "denied") return "feuille";
  return "question";
}

/** État de la permission du système, sans rien demander ; « inconnue » si le navigateur ne le dit pas (Safari ancien). @returns {Promise<"granted" | "prompt" | "denied" | "inconnue">} */
export async function lirePermission() {
  try {
    const p = await navigator.permissions?.query?.({ name: /** @type {PermissionName} */ ("geolocation") });
    return p && ["granted", "prompt", "denied"].includes(p.state) ? /** @type {"granted" | "prompt" | "denied"} */ (p.state) : "inconnue";
  } catch { return "inconnue"; }
}
