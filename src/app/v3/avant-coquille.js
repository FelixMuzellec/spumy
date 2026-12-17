// V3, phase 10 — pose la coquille de l'écran demandé, avant le premier affichage : elle attend dans une balise <template>, donc la photo de
// Home n'est pas téléchargée quand l'adresse ouvre un autre écran (T-PERF-01, T-PERF-05).
(() => {
  const h = document.documentElement, ecran = h.dataset.ecran, app = document.getElementById("app");
  const t = /** @type {HTMLTemplateElement | null} */ (document.getElementById(ecran === "home" ? "coquille-home" : "coquille-autre"));
  if (!app || !t) return;
  app.append(t.content.cloneNode(true));
  const racine = app.firstElementChild;
  if (racine && ecran !== "home") {
    racine.className = `app page-v3-${ecran}${ecran === "carte" ? " page-carte" : ecran === "meteo" ? " page-carte page-meteo" : ""}`;
    racine.querySelector(`.nav a[href="#${ecran}"]`)?.setAttribute("aria-current", "page");
    if (ecran === "spot" || ecran === "comparer" || ecran === "ajouter") racine.querySelector(".navwrap")?.remove();
  }
})();
