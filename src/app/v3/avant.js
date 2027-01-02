// V3, phase 10 — avant le premier affichage : thème choisi dans Profil (jamais d'éclair du mauvais thème) et écran
// demandé par l'adresse, dont les fichiers sont lus tout de suite (data-ecrans, écrit par la construction). Petit, sans dépendance, bloquant.
(() => {
  let r = /** @type {{ theme?: string, photo?: string }} */ ({}), soleil = false;
  try { r = JSON.parse(localStorage.getItem("spumy:v3:reglages") ?? "{}") ?? {}; soleil = localStorage.getItem("spumy:v3:soleil") === "1"; } catch { /* défauts */ }
  // iPhone : la taille de texte réglée dans le téléphone n'arrive au navigateur que par cette police système (17 px au réglage normal).
  if (CSS.supports("-webkit-touch-callout", "none")) { const d = document.documentElement, e = document.createElement("span"); e.style.font = "-apple-system-body"; d.append(e); const t = parseFloat(getComputedStyle(e).fontSize); e.remove(); if (t > 17.5) d.style.fontSize = `${Math.round((t / 17) * 100)}%`; }
  // Grand texte (réglage du navigateur ou du téléphone) : la mise en page passe à la ligne au lieu de couper (AC-UX-11, WCAG 1.4.4).
  if (parseFloat(getComputedStyle(document.documentElement).fontSize) >= 20) document.documentElement.setAttribute("data-grand-texte", "");
  // Premier usage des dates de Paris : la table des fuseaux se charge ici, pendant que la page attend ses styles, pas au premier geste (T-PERF-04).
  setTimeout(() => new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris" }).format(0), 0);
  const clair = soleil || r.theme === "clair" || (r.theme !== "sombre" && !matchMedia("(prefers-color-scheme: dark)").matches), h = location.hash;
  document.documentElement.setAttribute("data-theme", clair ? "light" : "dark");
  // Écran de lancement (C-05) : sauté seulement sur demande explicite de la page (essais automatiques), ou juste après une mise à jour.
  // Rechargement qui applique une nouvelle version (hors-ligne.js) : l'écran de lancement vient d'être vu, il n'est pas remontré.
  let maj = false; try { maj = sessionStorage.getItem("spumy:v3:maj") === "1"; if (maj) sessionStorage.removeItem("spumy:v3:maj"); } catch { /* écran montré */ }
  if (maj || /** @type {any} */ (window).__NO_LAUNCH__ === true) document.documentElement.setAttribute("data-sans-lancement", "");
  if (soleil) document.documentElement.setAttribute("data-soleil", "");
  // Écran demandé : sa coquille (avant-coquille.js), ses morceaux et ses données partent avec l'application, pas après elle.
  const listes = /** @type {Record<string, string[]>} */ (JSON.parse(document.currentScript?.getAttribute("data-ecrans") ?? "{}")), m = /^#([a-z]+(?:-[a-z]+)*)(?:=([\w-]+))?/.exec(h); // « bateau-meteo », « bateau-carte » : écrans à part (P12-B15)
  // Ouverture sans adresse, dernier mode ouvert BATEAU (P12-N01 ; clé CLE_MODE_APP de nav.jsx, égalité contrôlée) : la coquille et les fichiers du BATEAU.
  // Seulement si l'onglet Offshore mène au BATEAU V3 (data-offshore, posé par la construction d'après OFFSHORE_V3 ; revue R4), comme lireAdresse.
  let dernier = null; try { dernier = (!h || h === "#") && document.currentScript?.hasAttribute("data-offshore") ? localStorage.getItem("spumy:v3:mode-app") : null; } catch { /* Home */ }
  const ecran = m && m[1] !== "home" && (m[1] in listes) ? m[1] : dernier === "bateau" && "bateau" in listes ? "bateau" : "home", lien = (/** @type {Record<string, string>} */ a) => { const l = document.createElement("link"); for (const k in a) l.setAttribute(k, a[k]); document.head.append(l); };
  document.documentElement.setAttribute("data-ecran", ecran);
  // Les fichiers de l'écran sont demandés par avant-coquille.js, une fois la feuille de styles reçue : avant, ils retardaient le premier affichage (T-PERF-02).
  if (ecran !== "home") document.documentElement.setAttribute("data-morceaux", JSON.stringify([listes[ecran], ecran === "spot" && m?.[2] ? [`fiches/${m[2]}.json`, "ports.json"] : []]));
  if (ecran === "home") {
    const photo = JSON.parse(document.currentScript?.getAttribute("data-photo") ?? "null");
    if (r.photo && r.photo !== "auto") document.documentElement.setAttribute("data-sans-coquille", ""); else if (photo) lien(photo);
  }
})();
