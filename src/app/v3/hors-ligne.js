// V3, phase 10 — copie hors ligne de l'application (OFF-01, 06 § 7 ; CT-05) : enregistre le service worker de la V3 une fois la page au repos.
// Une version prête avant le premier geste remplace tout de suite l'ancienne ; ensuite, c'est la personne qui choisit quand recharger.
// La page ne se recharge jamais d'elle-même après un geste, ni parce que l'application du bateau (dont la copie couvre toute l'adresse) ou un
// autre onglet a changé de version : une saisie ou une position choisie seraient perdues.
/** @param {(appliquer: () => void) => void} annoncer reçoit de quoi passer à la nouvelle version */
export function installerHorsLigne(annoncer) {
  if (!("serviceWorker" in navigator) || !isSecureContext) return;
  const script = new URL("sw.js", location.href).href, controlee = navigator.serviceWorker.controller?.scriptURL === script;
  let recharge = false, geste = false, choisi = false, auto = false;
  const marquer = () => { geste = true; }; addEventListener("pointerdown", marquer, { once: true }); addEventListener("keydown", marquer, { once: true });
  const recharger = () => { if (!recharge) { recharge = true; location.reload(); } };
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (!controlee) return; if (choisi || (auto && !geste)) recharger(); else annoncer(recharger); });
  const prete = (/** @type {ServiceWorker | null} */ sw) => { if (!sw || !controlee) return; if (geste) annoncer(() => { choisi = true; sw.postMessage("appliquer"); }); else { auto = true; sw.postMessage("appliquer"); } };
  navigator.serviceWorker.register("sw.js", { scope: "./" }).then((r) => {
    prete(r.waiting);
    r.addEventListener("updatefound", () => { const sw = r.installing; sw?.addEventListener("statechange", () => { if (sw.state === "installed") prete(r.waiting); }); });
  }).catch(() => { /* l'application reste utilisable en ligne */ });
}
