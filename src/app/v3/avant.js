// V3, phase 10 — avant le premier affichage : thème choisi dans Profil (jamais d'éclair du mauvais thème) et coquille de Home
// retirée quand l'adresse ouvre un autre écran ou quand une autre photo est choisie. Petit, sans dépendance, bloquant.
(() => {
  let r = /** @type {{ theme?: string, photo?: string }} */ ({}), soleil = false;
  try { r = JSON.parse(localStorage.getItem("spumy:v3:reglages") ?? "{}") ?? {}; soleil = localStorage.getItem("spumy:v3:soleil") === "1"; } catch { /* défauts */ }
  const clair = soleil || r.theme === "clair" || (r.theme !== "sombre" && !matchMedia("(prefers-color-scheme: dark)").matches), h = location.hash;
  document.documentElement.setAttribute("data-theme", clair ? "light" : "dark");
  if (soleil) document.documentElement.setAttribute("data-soleil", "");
  if ((h && h !== "#home") || (r.photo && r.photo !== "auto")) document.documentElement.setAttribute("data-sans-coquille", "");
})();
