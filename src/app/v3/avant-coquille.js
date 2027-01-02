// V3, phase 10 — pose la coquille de l'écran demandé, avant le premier affichage : elle attend en texte JSON dans la page, donc la photo de
// Home n'est pas téléchargée quand l'adresse ouvre un autre écran (T-PERF-01, T-PERF-05 ; CT-52 : ni <template>, ni bloc HTML, que la
// lecture anticipée du navigateur parcourt parfois).
(() => {
  const h = document.documentElement, ecran = h.dataset.ecran, app = document.getElementById("app");
  const bateau = ecran === "bateau" || ecran === "bateau-meteo" || ecran === "bateau-carte" || ecran === "zone"; // mode BATEAU : sa propre coquille (P12-B15)
  // Profil, commun aux deux modes (écart n° 4) : ouvert en mode BATEAU (clé CLE_MODE_APP de nav.jsx), la coquille du BATEAU, comme l'application.
  let profilBateau = false; try { profilBateau = ecran === "profil" && localStorage.getItem("spumy:v3:mode-app") === "bateau"; } catch { /* BORD */ }
  const t = document.getElementById(ecran === "home" ? "coquille-home" : ecran === "bateau" ? "coquille-offshore" : bateau || profilBateau ? "coquille-bateau" : "coquille-autre"); // #bateau : haut de Home en mode Offshore (P12-L01)
  // La feuille de styles est là (elle bloquait ce script) : les fichiers de l'écran demandé et ses données partent maintenant, avec l'application.
  const [morceaux, donnees] = /** @type {string[][]} */ (JSON.parse(h.dataset.morceaux ?? "[[],[]]")); h.removeAttribute("data-morceaux");
  const lien = (/** @type {Record<string, string>} */ a) => { const l = document.createElement("link"); for (const k in a) l.setAttribute(k, a[k]); document.head.append(l); };
  for (const href of morceaux) lien({ rel: "modulepreload", href });
  for (const href of donnees) lien({ rel: "preload", as: "fetch", crossorigin: "", href });
  // Écran de lancement (C-05) : un appui le passe ; retiré de la page une fois effacé.
  const l = document.getElementById("lancement");
  if (l) { const fin = () => l.remove(); l.addEventListener("click", fin, { once: true }); l.addEventListener("animationend", (e) => { if (e.animationName === "launch-out" || e.animationName === "lancement-fin") fin(); }); }
  if (!app || !t) return;
  app.innerHTML = JSON.parse(t.textContent ?? '""'); // écrite par la construction, jamais par une donnée reçue
  const racine = app.firstElementChild;
  if (racine && ecran !== "home") {
    racine.className = `app page-v3-${ecran}${ecran === "carte" ? " page-carte" : ecran === "meteo" ? " page-carte page-meteo" : ecran === "bateau-meteo" ? " page-carte page-mer" : ecran === "bateau-carte" ? " page-carte" : ""}`;
    racine.querySelector(`.nav a[href="#${ecran}"]`)?.setAttribute("aria-current", "page");
    if (ecran === "spot" || ecran === "comparer" || ecran === "ajouter" || ecran === "zone") racine.querySelector(".navwrap")?.remove(); // fiches : sans barre
  }
})();
