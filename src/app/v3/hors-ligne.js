// V3, phase 10 — copie hors ligne de l'application (OFF-01, 06 § 7 ; CT-05) : enregistre le service worker de la V3 une fois la page au repos.
// Nouvelle version (Félix, 26 déc. 2026 : après une publication, le téléphone gardait l'ancienne version dès qu'on avait touché l'écran) :
// appliquée et rechargée tout de suite tant que rien ne peut se perdre (aucune saisie en cours, aucune feuille ouverte), l'adresse et donc
// l'onglet gardés ; sinon annoncée, puis appliquée d'elle-même dès que plus rien ne peut se perdre, ou sur accord. Jamais quand la page est
// tenue par la copie de l'application du bateau (V2), dont la copie couvre toute l'adresse.
/** Rien ne peut se perdre au rechargement : aucun champ en cours de saisie ni rempli, aucune feuille ni fenêtre ouverte, et l'on n'est pas sur
 * un écran de formulaires (Journal, ajout d'un spot), dont la saisie vit dans la page même quand le champ n'a plus le doigt (relecture séparée, 26 déc. 2026). */
export function rienAPerdre() {
  if (typeof document === "undefined") return true;
  if (/^#(journal|ajouter)/.test(location.hash)) return false;
  const a = document.activeElement;
  if (a && (a.tagName === "INPUT" || a.tagName === "TEXTAREA" || a.tagName === "SELECT" || /** @type {HTMLElement} */ (a).isContentEditable)) return false;
  if ([...document.querySelectorAll("textarea, input:not([type]), input[type=text], input[type=search], input[type=number], input[type=file]")].some((e) => { const i = /** @type {HTMLInputElement} */ (e); return i.type === "file" ? !!i.files?.length : i.value.trim() !== ""; })) return false;
  return !document.querySelector('[role="dialog"], [role="alertdialog"], dialog[open]');
}
/** Clé de la visite : le rechargement qui applique une version ne remontre pas l'écran de lancement (lu par avant.js). */
export const CLE_MAJ = "spumy:v3:maj";
/** @param {(appliquer: () => void) => void} annoncer reçoit de quoi passer à la nouvelle version @param {{ libre?: () => boolean, attente?: number }} [o] */
export function installerHorsLigne(annoncer, o = {}) {
  if (!("serviceWorker" in navigator) || !isSecureContext) return;
  const libre = o.libre ?? rienAPerdre;
  const script = new URL("sw.js", location.href).href, controlee = navigator.serviceWorker.controller?.scriptURL === script;
  let recharge = false, accorde = false, guet = /** @type {any} */ (null);
  const recharger = () => { if (recharge) return; recharge = true; clearInterval(guet); try { sessionStorage.setItem(CLE_MAJ, "1"); } catch { /* écran de lancement remontré */ } location.reload(); };
  const accord = () => { accorde = true; recharger(); };
  // Saisie, feuille ouverte ou écran de formulaires : la version attend ; dès que plus rien ne peut se perdre, elle s'applique.
  const guetter = (/** @type {() => void} */ f) => { clearInterval(guet); guet = setInterval(() => { if (libre()) { clearInterval(guet); f(); } }, o.attente ?? 2000); };
  // Version active changée (par cette page ou par un autre onglet) : rechargée seulement si rien ne peut se perdre à cet instant, ou sur accord.
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (!controlee) return; if (accorde || libre()) recharger(); else { annoncer(accord); guetter(recharger); } });
  const prete = (/** @type {ServiceWorker | null} */ sw) => {
    if (!sw || !controlee) return;
    const appliquer = () => sw.postMessage("appliquer");
    if (libre()) appliquer(); else { annoncer(() => { accorde = true; appliquer(); }); guetter(appliquer); }
  };
  navigator.serviceWorker.register("sw.js", { scope: "./" }).then((r) => {
    prete(r.waiting);
    r.addEventListener("updatefound", () => { const sw = r.installing; sw?.addEventListener("statechange", () => { if (sw.state === "installed") prete(r.waiting); }); });
  }).catch(() => { /* l'application reste utilisable en ligne */ });
}
