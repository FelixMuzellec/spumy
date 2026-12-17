// V3, phase 10 — pose la coquille de l'écran demandé, avant le premier affichage : elle attend dans une balise <template>, donc la photo de
// Home n'est pas téléchargée quand l'adresse ouvre un autre écran (T-PERF-01, T-PERF-05).
(() => {
  const h = document.documentElement, ecran = h.dataset.ecran, app = document.getElementById("app");
  // Celle de Home est un bloc de texte : le navigateur lit parfois d'avance les images d'un <template> et demandait sa photo (167 Ko) sur les autres écrans (CT-52).
  const t = document.getElementById(ecran === "home" ? "coquille-home" : "coquille-autre");
  // La feuille de styles est là (elle bloquait ce script) : les fichiers de l'écran demandé et ses données partent maintenant, avec l'application.
  const [morceaux, donnees] = /** @type {string[][]} */ (JSON.parse(h.dataset.morceaux ?? "[[],[]]")); h.removeAttribute("data-morceaux");
  const lien = (/** @type {Record<string, string>} */ a) => { const l = document.createElement("link"); for (const k in a) l.setAttribute(k, a[k]); document.head.append(l); };
  for (const href of morceaux) lien({ rel: "modulepreload", href });
  for (const href of donnees) lien({ rel: "preload", as: "fetch", crossorigin: "", href });
  if (!app || !t) return;
  if (t instanceof HTMLTemplateElement) app.append(t.content.cloneNode(true)); else app.innerHTML = t.textContent ?? "";
  const racine = app.firstElementChild;
  if (racine && ecran !== "home") {
    racine.className = `app page-v3-${ecran}${ecran === "carte" ? " page-carte" : ecran === "meteo" ? " page-carte page-meteo" : ""}`;
    racine.querySelector(`.nav a[href="#${ecran}"]`)?.setAttribute("aria-current", "page");
    if (ecran === "spot" || ecran === "comparer" || ecran === "ajouter") racine.querySelector(".navwrap")?.remove();
  }
})();
