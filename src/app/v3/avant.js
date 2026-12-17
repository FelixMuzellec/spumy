// V3, phase 10 — avant le premier affichage : thème choisi dans Profil (jamais d'éclair du mauvais thème) et coquille de Home
// retirée quand l'adresse ouvre un autre écran ou quand une autre photo est choisie. Petit, sans dépendance, bloquant.
(() => {
  let r = /** @type {{ theme?: string, photo?: string }} */ ({}), soleil = false;
  try { r = JSON.parse(localStorage.getItem("spumy:v3:reglages") ?? "{}") ?? {}; soleil = localStorage.getItem("spumy:v3:soleil") === "1"; } catch { /* défauts */ }
  // iPhone : la taille de texte réglée dans le téléphone n'arrive au navigateur que par cette police système (17 px au réglage normal).
  if (CSS.supports("-webkit-touch-callout", "none")) { const d = document.documentElement, e = document.createElement("span"); e.style.font = "-apple-system-body"; d.append(e); const t = parseFloat(getComputedStyle(e).fontSize); e.remove(); if (t > 17.5) d.style.fontSize = `${Math.round((t / 17) * 100)}%`; }
  // Grand texte (réglage du navigateur ou du téléphone) : la mise en page passe à la ligne au lieu de couper (AC-UX-11, WCAG 1.4.4).
  if (parseFloat(getComputedStyle(document.documentElement).fontSize) >= 20) document.documentElement.setAttribute("data-grand-texte", "");
  const clair = soleil || r.theme === "clair" || (r.theme !== "sombre" && !matchMedia("(prefers-color-scheme: dark)").matches), h = location.hash;
  document.documentElement.setAttribute("data-theme", clair ? "light" : "dark");
  if (soleil) document.documentElement.setAttribute("data-soleil", "");
  if ((h && h !== "#home") || (r.photo && r.photo !== "auto")) document.documentElement.setAttribute("data-sans-coquille", "");
})();
