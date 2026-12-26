// V3, phase 10 — couche de vent animée de l'onglet Météo (C-27, MET-01, V3-028) : nappe de couleurs (force) et traînées
// (sens du vent), dessinées en points d'écran d'après la grille reçue. Reprise du prototype validé (carte6.jsx WindLayer),
// sur la vraie carte. Mouvement réduit : traits fixes ; écran caché : animation en pause (AC-P5-04, T-ACC-04).
// Là où la grille n'a pas de donnée, rien n'est dessiné.
import { useEffect, useRef } from "react";
import { ILLUSTRATION as IL } from "../../design/v3/tokens.js";
import { couleurVent } from "./meteo-donnees.js";
import { NOEUDS_PAR_MS } from "../presentation/index.js";

const PAS = 16; // une case de champ tous les 16 points d'écran

/**
 * @param {{ m: any, w: number, h: number, cle: string, champ: ((lat: number, lon: number) => { u: number, v: number, ms: number } | null) | null }} p
 * `cle` change avec la vue, l'heure ou les données : le champ d'écran est alors recalculé.
 */
export function CoucheVent({ m, w, h, cle, champ }) {
  const nappe = useRef(/** @type {HTMLCanvasElement | null} */ (null)), traits = useRef(/** @type {HTMLCanvasElement | null} */ (null));
  const grille = useRef(/** @type {{ cols: number, rows: number, U: Float32Array, V: Float32Array, ok: Uint8Array } | null} */ (null));
  const redessiner = useRef(/** @type {(() => void) | null} */ (null));
  useEffect(() => {
    const c = nappe.current; if (!c || !m || !w || !h) return;
    const cols = Math.ceil(w / PAS) + 1, rows = Math.ceil(h / PAS) + 1, U = new Float32Array(cols * rows), V = new Float32Array(cols * rows), ok = new Uint8Array(cols * rows);
    const petit = document.createElement("canvas"); petit.width = cols; petit.height = rows;
    const o = petit.getContext("2d"), ctx = c.getContext("2d"); if (!o || !ctx) return;
    const img = o.createImageData(cols, rows);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const ll = m.containerPointToLatLng([i * PAS, j * PAS]), x = champ ? champ(ll.lat, ll.lng) : null, q = j * cols + i;
      if (!x) continue;
      U[q] = x.u; V[q] = x.v; ok[q] = 1;
      const rgb = couleurVent(x.ms * NOEUDS_PAR_MS);
      img.data.set([rgb[0], rgb[1], rgb[2], 255], q * 4);
    }
    o.putImageData(img, 0, 0);
    const dpr = Math.min(2, devicePixelRatio || 1);
    c.width = w * dpr; c.height = h * dpr;
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
    ctx.drawImage(petit, (-PAS / 2) * dpr, (-PAS / 2) * dpr, cols * PAS * dpr, rows * PAS * dpr);
    grille.current = { cols, rows, U, V, ok };
    redessiner.current?.();
  }, [m, w, h, cle, champ]);
  useEffect(() => {
    const c = traits.current, ctx = c?.getContext("2d"); if (!c || !ctx || !w || !h) return undefined;
    const dpr = Math.min(2, devicePixelRatio || 1);
    c.width = w * dpr; c.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const en = (/** @type {number} */ x, /** @type {number} */ y) => { const g = grille.current; if (!g) return null; const i = Math.round(x / PAS), j = Math.round(y / PAS); if (i < 0 || j < 0 || i >= g.cols || j >= g.rows) return null; const q = j * g.cols + i; return g.ok[q] ? [g.U[q], -g.V[q]] : null; };
    const K = 0.162; // points d'écran par image et par m/s : même allure que le prototype (0,045 par km/h)
    const doux = matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0, /** @type {{ x: number, y: number, age: number }[]} */ P = [];
    const fixe = () => {
      ctx.clearRect(0, 0, w, h); ctx.strokeStyle = IL.trail; ctx.lineWidth = 1.2; ctx.lineCap = "round"; ctx.beginPath();
      for (let y = 18; y < h; y += 30) for (let x = 18; x < w; x += 30) {
        const v = en(x, y); if (!v) continue;
        const n = Math.hypot(v[0], v[1]); if (n < 0.3) continue; // calme : aucun sens à montrer
        const L = Math.min(22, 6 + n * 1.4), ux = v[0] / n, uy = v[1] / n, ex = x + ux * L, ey = y + uy * L;
        ctx.moveTo(x, y); ctx.lineTo(ex, ey); ctx.moveTo(ex - ux * 5 - uy * 3, ey - uy * 5 + ux * 3); ctx.lineTo(ex, ey); ctx.lineTo(ex - ux * 5 + uy * 3, ey - uy * 5 - ux * 3); // flèche fixe (MET-01)
      }
      ctx.stroke();
    };
    const graine = () => ({ x: Math.random() * w, y: Math.random() * h, age: Math.random() * 40 });
    const image = () => {
      raf = requestAnimationFrame(image);
      if (document.hidden) return; // en pause quand l'écran est caché
      ctx.globalCompositeOperation = "destination-in"; ctx.fillStyle = IL.fade; ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = "source-over"; ctx.strokeStyle = IL.trail; ctx.lineWidth = 1.1; ctx.lineCap = "round"; ctx.beginPath();
      for (const p of P) {
        const v = en(p.x, p.y), ex = v ? p.x + v[0] * K : -1, ey = v ? p.y + v[1] * K : -1;
        if (++p.age > 40 || !v || ex < 0 || ey < 0 || ex > w || ey > h) Object.assign(p, graine(), { age: 0 });
        else { ctx.moveTo(p.x, p.y); ctx.lineTo(ex, ey); p.x = ex; p.y = ey; }
      }
      ctx.stroke();
    };
    const lancer = () => {
      cancelAnimationFrame(raf); ctx.globalCompositeOperation = "source-over"; ctx.clearRect(0, 0, w, h);
      c.dataset.vent = doux.matches ? "fixe" : "anime";
      if (doux.matches) { redessiner.current = fixe; fixe(); }
      else { P = Array.from({ length: Math.round((w * h) / 760) }, graine); redessiner.current = () => { ctx.globalCompositeOperation = "source-over"; ctx.clearRect(0, 0, w, h); }; raf = requestAnimationFrame(image); }
    };
    lancer(); doux.addEventListener("change", lancer);
    return () => { cancelAnimationFrame(raf); doux.removeEventListener("change", lancer); redessiner.current = null; };
  }, [w, h]);
  return <><canvas className="wind-field" ref={nappe} aria-hidden="true" /><canvas className="wind-parts" ref={traits} aria-hidden="true" /></>;
}
