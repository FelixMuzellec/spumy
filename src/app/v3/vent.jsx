// V3, phase 10 — couche de vent animée de l'onglet Météo (C-27, MET-01, V3-028) : nappe de couleurs (force) et traînées
// (sens du vent), dessinées en points d'écran d'après la grille reçue. Reprise du prototype validé (carte6.jsx WindLayer),
// sur la vraie carte. Mouvement réduit : traits fixes ; écran caché : animation en pause (AC-P5-04, T-ACC-04).
// Là où la grille n'a pas de donnée, rien n'est dessiné.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ILLUSTRATION as IL } from "../../design/v3/tokens.js";
import { couleurVent } from "./meteo-donnees.js";
import { NOEUDS_PAR_MS } from "../presentation/index.js";

const PAS = 16; // une case de champ tous les 16 points d'écran

/**
 * @param {{ m: any, w: number, h: number, cle: string, ox?: number, oy?: number, champ: ((lat: number, lon: number) => { u: number, v: number, ms: number } | null) | null }} p
 * `cle` change avec le zoom, l'heure ou les données : le champ d'écran est alors recalculé. `ox`, `oy` : coin de la carte en points du
 * monde, qui suit chaque déplacement.
 * Fluidité (Félix, 27 déc. 2026) : pendant qu'on déplace la carte, rien n'est recalculé ni animé ; les deux couches glissent avec elle (une
 * translation, rien de redessiné) et se recalculent une fois la carte arrêtée ; pendant un zoom, elles s'effacent. La nappe est floutée une
 * fois pour toutes dans sa toile, en petite définition (elle est floue), au lieu d'un flou du navigateur refait à chaque image.
 */
export function CoucheVent({ m, w, h, cle, ox = 0, oy = 0, champ }) {
  const nappe = useRef(/** @type {HTMLCanvasElement | null} */ (null)), traits = useRef(/** @type {HTMLCanvasElement | null} */ (null));
  const grille = useRef(/** @type {{ cols: number, rows: number, U: Float32Array, V: Float32Array, ok: Uint8Array } | null} */ (null));
  const redessiner = useRef(/** @type {(() => void) | null} */ (null));
  // Carte en mouvement : `bouge` arrête l'animation ; `repos` change à l'arrêt, ce qui recalcule le champ ; `dessine` : coin et zoom du dernier calcul.
  const bouge = useRef(false), [repos, setRepos] = useState(0), dessine = useRef({ x: ox, y: oy, cle }), pause = useRef(/** @type {(() => void) | null} */ (null)), reprise = useRef(/** @type {(() => void) | null} */ (null));
  useEffect(() => {
    if (!m) return undefined;
    const debut = () => { bouge.current = true; pause.current?.(); }, fin = () => { bouge.current = false; setRepos((n) => n + 1); };
    const zoom = () => { for (const c of [nappe.current, traits.current]) if (c) c.style.opacity = "0"; };
    m.on("movestart", debut); m.on("zoomstart", zoom); m.on("moveend", fin);
    return () => { m.off("movestart", debut); m.off("zoomstart", zoom); m.off("moveend", fin); };
  }, [m]);
  // Pendant le déplacement : les couches suivent la carte par une simple translation depuis leur dernier calcul.
  useLayoutEffect(() => {
    const d = dessine.current, dx = Math.round(d.x - ox), dy = Math.round(d.y - oy), t = d.cle === cle && (dx || dy) ? `translate(${dx}px, ${dy}px)` : "";
    if (traits.current) traits.current.style.transform = t;
    if (nappe.current) nappe.current.style.translate = t ? t.replace(/translate\(|\)|,/g, "") : "";
  });
  useEffect(() => {
    const c = nappe.current; if (!c || !m || !w || !h || bouge.current) return;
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
    // Une toile au quart de la définition de l'écran suffit à une nappe floue ; le flou y est fait une fois (le navigateur qui ne sait pas
    // flouter une toile garde le flou de la feuille de styles, classe `flou-css`).
    const q = 0.25, flou = "filter" in ctx;
    c.width = Math.ceil(w * q); c.height = Math.ceil(h * q);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
    if (flou) ctx.filter = `blur(${14 * q}px)`;
    ctx.drawImage(petit, (-PAS / 2) * q, (-PAS / 2) * q, cols * PAS * q, rows * PAS * q);
    if (flou) ctx.filter = "none";
    c.classList.toggle("flou-css", !flou);
    c.dataset.calculs = String(Number(c.dataset.calculs ?? 0) + 1); // nombre de calculs du champ (contrôle de fluidité)
    grille.current = { cols, rows, U, V, ok };
    dessine.current = { x: ox, y: oy, cle };
    for (const k of [c, traits.current]) if (k) { k.style.opacity = ""; k.style.transform = ""; k.style.translate = ""; }
    redessiner.current?.();
    reprise.current?.();
  }, [m, w, h, cle, champ, repos]); // eslint-disable-line react-hooks/exhaustive-deps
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
    // Carte déplacée : l'animation s'arrête (les traînées glissent avec la carte) ; elle repart, effacée, une fois le champ recalculé.
    pause.current = () => cancelAnimationFrame(raf);
    reprise.current = () => { if (!doux.matches) lancer(); };
    const lancer = () => {
      cancelAnimationFrame(raf); ctx.globalCompositeOperation = "source-over"; ctx.clearRect(0, 0, w, h);
      c.dataset.vent = doux.matches ? "fixe" : "anime";
      if (doux.matches) { redessiner.current = fixe; fixe(); }
      else { P = Array.from({ length: Math.round((w * h) / 760) }, graine); redessiner.current = () => { ctx.globalCompositeOperation = "source-over"; ctx.clearRect(0, 0, w, h); }; raf = requestAnimationFrame(image); }
    };
    lancer(); doux.addEventListener("change", lancer);
    return () => { cancelAnimationFrame(raf); doux.removeEventListener("change", lancer); redessiner.current = null; pause.current = null; reprise.current = null; };
  }, [w, h]);
  return <><canvas className="wind-field" ref={nappe} aria-hidden="true" /><canvas className="wind-parts" ref={traits} aria-hidden="true" /></>;
}
