// V3, phase 10 — navigation de l'application BORD : barre d'onglets défilante (UX-05, UX-08), en-tête des onglets autres
// que Home (marque, bascule Shore / Offshore, V3-028), adresses et anciennes adresses des guides (OPS-04, MIGRATION-V3 § 2).
// Barre reprise du prototype validé (src/prototype-v3/app.jsx `Nav`, classes `.navwrap`, `.nav`) : même dessin, même geste.
import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { Icon } from "./icones.jsx";

/** Onglets dans l'ordre par défaut (UX-05). */
export const ONGLETS = /** @type {const} */ (["home", "carte", "meteo", "profil", "journal"]);
/** @typedef {typeof ONGLETS[number]} Onglet */
export const LIBELLE = { home: "Home", carte: "Carte", meteo: "Météo", profil: "Profil", journal: "Journal" };
const ICONE = /** @type {const} */ ({ home: "home", carte: "map", meteo: "wind", profil: "user", journal: "book" });
const CLE_ORDRE = "spumy:v3:onglets";

/** Ordre enregistré (préférence légère, sur l'appareil) ; inconnu ou abîmé : ordre par défaut, onglets nouveaux ajoutés à la fin. */
export function lireOrdre() {
  try {
    const o = JSON.parse(localStorage.getItem(CLE_ORDRE) ?? "null");
    if (!Array.isArray(o)) return [...ONGLETS];
    const connus = o.filter((x, i) => ONGLETS.includes(x) && o.indexOf(x) === i);
    return [...connus, ...ONGLETS.filter((x) => !connus.includes(x))];
  } catch { return [...ONGLETS]; }
}
/** @param {string[]} ordre */
export function ecrireOrdre(ordre) { try { localStorage.setItem(CLE_ORDRE, JSON.stringify(ordre)); } catch { /* stockage indisponible : l'ordre vaut pour la visite */ } }

/** Anciennes ancres des guides (barre V2 « Décision, Carte, Journal, Matériel, Plus ») → écrans V3. */
const ANCRES = { synthese: "home", spots: "carte", journal: "journal", leurres: "home", plus: "profil", maree: "meteo", meteo: "meteo", saison: "meteo", regles: "home", photos: "home" };
/** Pôles des 7 guides, recopiés de data/sites/*.config.js (contrôlé par tests/bord-v3.mjs) : position proposée, à confirmer (MIGRATION-V3 § 2). */
export const POLES = Object.freeze({
  "pirou": { lat: 49.1748, lon: -1.5902, label: "Pirou Plage" }, "logonna": { lat: 48.3352, lon: -4.2868, label: "Logonna-Daoulas" },
  "audierne": { lat: 48.0215, lon: -4.5376, label: "Audierne" }, "carantec": { lat: 48.672222, lon: -3.923333, label: "Carantec" },
  "concarneau": { lat: 47.873549, lon: -3.907207, label: "Concarneau" }, "crozon": { lat: 48.2234656, lon: -4.4975814, label: "Crozon" },
  "plouguerneau": { lat: 48.6078, lon: -4.5042, label: "Plouguerneau" },
});

/**
 * Adresse → écran. `#home`, `#carte`, `#carte=<id>` (spot choisi sur la carte), `#spot=<id>`, `#meteo`, `#profil`,
 * `#journal` ; `#guide=<g>&ancre=<a>` : ancienne adresse `<g>.html#<a>` (OPS-04). Inconnue : Home.
 * @param {string} hash @returns {{ page: Onglet | "spot", arg: string | null, guide: string | null }}
 */
export function lireAdresse(hash) {
  const h = String(hash || "").replace(/^#/, "");
  if (h.startsWith("guide=")) {
    const q = new URLSearchParams(h), g = q.get("guide") ?? "", a = q.get("ancre") ?? "";
    const guide = Object.hasOwn(POLES, g) ? g : null;
    if (a.startsWith("spot=")) return { page: "spot", arg: a.slice(5), guide };
    return { page: /** @type {Onglet} */ (ANCRES[/** @type {keyof typeof ANCRES} */ (a)] ?? "home"), arg: null, guide };
  }
  if (h.startsWith("spot=")) return { page: "spot", arg: decodeURIComponent(h.slice(5)), guide: null };
  if (h.startsWith("carte=")) return { page: "carte", arg: decodeURIComponent(h.slice(6)), guide: null };
  return { page: /** @type {Onglet} */ (ONGLETS.includes(/** @type {Onglet} */ (h)) ? h : "home"), arg: null, guide: null };
}

/** Barre d'onglets (UX-05, UX-08) : 4 visibles, défilement par onglet entier, repère de suite, onglet actif toujours visible. */
export function Barre({ ordre, page }) {
  const ref = useRef(/** @type {HTMLElement | null} */ (null)), wrap = useRef(/** @type {HTMLDivElement | null} */ (null));
  const drag = useRef(/** @type {{ x: number, left: number, moved: boolean } | null} */ (null));
  const [bord, setBord] = useState({ l: false, r: true });
  const mesurer = useCallback(() => { const n = ref.current; if (n) setBord({ l: n.scrollLeft > 2, r: n.scrollLeft + n.clientWidth < n.scrollWidth - 2 }); }, []);
  useLayoutEffect(() => {
    const a = ref.current?.querySelector('[aria-current="page"]');
    if (a && ref.current && ref.current.scrollWidth > ref.current.clientWidth) a.scrollIntoView({ inline: "nearest", block: "nearest" });
    mesurer();
  }, [page, ordre, mesurer]);
  const pas = (/** @type {number} */ d) => { const n = ref.current; if (n) n.scrollBy({ left: (d * n.clientWidth) / 4, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); };
  const down = (/** @type {React.PointerEvent} */ e) => { if (e.pointerType === "mouse" && ref.current) drag.current = { x: e.clientX, left: ref.current.scrollLeft, moved: false }; };
  const move = (/** @type {React.PointerEvent} */ e) => { const d = drag.current, n = ref.current; if (!d || !n) return; const dx = e.clientX - d.x; if (Math.abs(dx) > 4) { d.moved = true; n.classList.add("dragging"); } n.scrollLeft = d.left - dx; };
  const up = () => {
    const d = drag.current, n = ref.current, w0 = wrap.current; drag.current = null; if (!d || !n || !w0) return; n.classList.remove("dragging");
    const w = n.clientWidth / 4; n.scrollTo({ left: Math.round(n.scrollLeft / w) * w });
    if (d.moved) { const stop = (/** @type {Event} */ ev) => { ev.preventDefault(); ev.stopPropagation(); }; w0.addEventListener("click", stop, { capture: true, once: true }); setTimeout(() => w0.removeEventListener("click", stop, { capture: true }), 0); }
  };
  const molette = (/** @type {React.WheelEvent} */ e) => { const n = ref.current; if (n && Math.abs(e.deltaY) > Math.abs(e.deltaX) && n.scrollWidth > n.clientWidth) n.scrollLeft += e.deltaY; };
  return (
    <div className="navwrap" ref={wrap} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerLeave={up} onWheel={molette}>
      <nav className="nav" ref={ref} onScroll={mesurer} aria-label="Onglets (faire glisser la barre pour voir les autres)">
        {ordre.map((t) => (
          <a key={t} href={`#${t}`} draggable="false" aria-current={page === t ? "page" : undefined} onFocus={(e) => e.currentTarget.scrollIntoView({ inline: "nearest", block: "nearest" })}>
            <Icon name={ICONE[/** @type {Onglet} */ (t)]} size={22} />{LIBELLE[/** @type {Onglet} */ (t)]}</a>
        ))}
      </nav>
      {bord.l && <button className="more l" tabIndex={-1} aria-hidden="true" onClick={() => pas(-1)}><Icon name="left" size={20} /></button>}
      {bord.r && <button className="more r" tabIndex={-1} aria-hidden="true" onClick={() => pas(1)}><Icon name="right" size={20} /></button>}
    </div>
  );
}

/** En-tête des onglets autres que Home : marque et bascule Shore / Offshore (V3-028). Offshore : l'application actuelle, intacte. */
export function EnTete({ brandSrc }) {
  return (
    <header className="hdr6">
      <a className="brand6" href="#home" aria-label="SPUMY, accueil"><img src={brandSrc("spumy-symbole-256.png")} alt="" width="60" height="60" /><span className="word6">SPUMY</span></a>
      <nav className="mode6" aria-label="Mode">
        <a className="mode6-l" href="#home" aria-current="page" lang="en">Shore</a>
        <a className="mode6-l" href="../index.html" lang="en">Offshore</a>
      </nav>
    </header>
  );
}
