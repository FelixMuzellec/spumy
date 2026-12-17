// V3, phase 10 — copie hors ligne de l'application (OFF-01, 06 § 7 ; CT-05) : enregistre le service worker de la V3 une fois la page au repos.
// Une version prête avant le premier geste remplace tout de suite l'ancienne ; ensuite, c'est la personne qui choisit quand recharger.
/** @param {(appliquer: () => void) => void} annoncer reçoit de quoi passer à la nouvelle version */
export function installerHorsLigne(annoncer) {
  if (!("serviceWorker" in navigator) || !isSecureContext) return;
  const controlee = !!navigator.serviceWorker.controller; let recharge = false, geste = false;
  const marquer = () => { geste = true; }; addEventListener("pointerdown", marquer, { once: true }); addEventListener("keydown", marquer, { once: true });
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (controlee && !recharge) { recharge = true; location.reload(); } });
  const prete = (/** @type {ServiceWorker | null} */ sw) => { if (!sw || !controlee) return; const passer = () => sw.postMessage("appliquer"); if (geste) annoncer(passer); else passer(); };
  navigator.serviceWorker.register("sw.js", { scope: "./" }).then((r) => {
    prete(r.waiting);
    r.addEventListener("updatefound", () => { const sw = r.installing; sw?.addEventListener("statechange", () => { if (sw.state === "installed") prete(r.waiting); }); });
  }).catch(() => { /* l'application reste utilisable en ligne */ });
}
