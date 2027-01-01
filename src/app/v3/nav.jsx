// V3, phase 10 — navigation de l'application BORD : barre d'onglets défilante (UX-05, UX-08), en-tête des onglets autres
// que Home (marque, bascule Shore / Offshore, V3-028), adresses et anciennes adresses des guides (OPS-04, MIGRATION-V3 § 2).
// Barre reprise du prototype validé (src/prototype-v3/app.jsx `Nav`, classes `.navwrap`, `.nav`) : même dessin, même geste.
import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { Icon } from "./icones.jsx";
import { POLES } from "./poles.js";

export { POLES };

/** Onglets dans l'ordre par défaut (UX-05) ; « Grammage » : ajout demandé par Félix (7 et 10 déc. 2026), après Journal. */
export const ONGLETS = /** @type {const} */ (["home", "carte", "meteo", "profil", "journal", "grammage"]);
/** @typedef {typeof ONGLETS[number]} Onglet */
export const LIBELLE = { home: "Home", carte: "Carte", meteo: "Météo", profil: "Profil", journal: "Journal", grammage: "Grammage" };
const ICONE = /** @type {const} */ ({ home: "home", carte: "map", meteo: "wind", profil: "user", journal: "book", grammage: "gauge" });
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
const ANCRES = { synthese: "home", spots: "carte", journal: "journal", leurres: "grammage", plus: "profil", maree: "meteo", meteo: "meteo", saison: "meteo", regles: "home", photos: "home" };

/**
 * Adresse → écran. `#home`, `#carte`, `#carte=<id>` (spot choisi sur la carte), `#spot=<id>`, `#meteo`, `#profil`,
 * `#journal`, `#grammage` ; `#guide=<g>&ancre=<a>` : ancienne adresse `<g>.html#<a>` (OPS-04). Inconnue : Home.
 * @param {string} hash @returns {{ page: Onglet | "spot", arg: string | null, guide: string | null }}
 */
export function lireAdresse(hash) {
  const h = String(hash || "").replace(/^#/, "");
  // Ouverture sans adresse : le dernier mode ouvert (bascule persistante, P12-N01) ; une adresse donnée l'emporte toujours.
  if (!h && OFFSHORE_V3) { let m = null; try { m = localStorage.getItem(CLE_MODE_APP); } catch { /* stockage fermé : Home */ } if (m === "bateau") return { page: /** @type {any} */ ("bateau"), arg: null, guide: null }; }
  if (h.startsWith("guide=")) {
    const q = new URLSearchParams(h), g = q.get("guide") ?? "", a = q.get("ancre") ?? "";
    const guide = Object.hasOwn(POLES, g) ? g : null;
    if (a.startsWith("spot=")) return { page: "spot", arg: a.slice(5), guide };
    return { page: /** @type {Onglet} */ (ANCRES[/** @type {keyof typeof ANCRES} */ (a)] ?? "home"), arg: null, guide };
  }
  if (h.startsWith("spot=")) return { page: "spot", arg: decodeURIComponent(h.slice(5)), guide: null };
  if (h.startsWith("carte=")) return { page: "carte", arg: decodeURIComponent(h.slice(6)), guide: null };
  if (h === "ajouter") return { page: /** @type {any} */ ("ajouter"), arg: null, guide: null };
  // Mode BATEAU V3 (P12-D05) : écran construit, relié à l'onglet Offshore quand le verdict est publié (AC-P11-02, OFFSHORE_V3).
  if (h === "bateau") return { page: /** @type {any} */ ("bateau"), arg: null, guide: null };
  // Météo BATEAU, couches Vent et Mer (P12-D05, MET-02) : ouverte depuis « Sortir aujourd'hui ? », comme dans le prototype validé.
  if (h === "bateau-carte") return { page: /** @type {any} */ ("bateau-carte"), arg: null, guide: null };
  if (h.startsWith("zone=")) return { page: /** @type {any} */ ("zone"), arg: decodeURIComponent(h.slice(5)), guide: null };
  if (h === "bateau-meteo") return { page: /** @type {any} */ ("bateau-meteo"), arg: null, guide: null };
  if (h.startsWith("comparer=")) return { page: /** @type {any} */ ("comparer"), arg: decodeURIComponent(h.slice(9)), guide: null };
  return { page: /** @type {Onglet} */ (ONGLETS.includes(/** @type {Onglet} */ (h)) ? h : "home"), arg: null, guide: null };
}

/** Amène un onglet dans la barre en ne faisant défiler qu'elle : `scrollIntoView` faisait aussi défiler la page, et Home s'ouvrait sans sa marque ni son slogan (CT-10). @param {HTMLElement} n @param {HTMLElement} a */
const amener = (n, a) => { const g = a.offsetLeft, d = g + a.offsetWidth; if (g < n.scrollLeft) n.scrollLeft = g; else if (d > n.scrollLeft + n.clientWidth) n.scrollLeft = d - n.clientWidth; };

/** Barre d'onglets (UX-05, UX-08) : 4 visibles, défilement par onglet entier, repère de suite, onglet actif toujours visible. */
export function Barre({ ordre, page }) {
  const ref = useRef(/** @type {HTMLElement | null} */ (null)), wrap = useRef(/** @type {HTMLDivElement | null} */ (null));
  const drag = useRef(/** @type {{ x: number, left: number, moved: boolean } | null} */ (null));
  const [bord, setBord] = useState({ l: false, r: true });
  const mesurer = useCallback(() => { const n = ref.current; if (n) setBord({ l: n.scrollLeft > 2, r: n.scrollLeft + n.clientWidth < n.scrollWidth - 2 }); }, []);
  useLayoutEffect(() => {
    const a = ref.current?.querySelector('[aria-current="page"]');
    if (a && ref.current && ref.current.scrollWidth > ref.current.clientWidth) amener(ref.current, /** @type {HTMLElement} */ (a));
    mesurer();
  }, [page, ordre, mesurer]);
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
          <a key={t} href={`#${t}`} draggable="false" aria-current={page === t ? "page" : undefined} onFocus={(e) => { if (ref.current) amener(ref.current, e.currentTarget); mesurer(); }}>
            <Icon name={ICONE[/** @type {Onglet} */ (t)]} size={22} />{LIBELLE[/** @type {Onglet} */ (t)]}</a>
        ))}
      </nav>
      {/* Chevrons : simple signe qu'il reste des onglets, jamais une cible (CT-68 : posés sur 26 px de l'onglet Profil, ils prenaient
          ses touchers). La barre défile au doigt, à la souris (glisser, molette) et au clavier. */}
      {bord.l && <span className="more l" aria-hidden="true"><Icon name="left" size={20} /></span>}
      {bord.r && <span className="more r" aria-hidden="true"><Icon name="right" size={20} /></span>}
    </div>
  );
}

/**
 * Bascule Shore / Offshore (P12-N01, T-NAV-02, BAT-08) : l'onglet Offshore mène au mode BATEAU V3 quand son verdict est publié
 * (`VERDICT_PUBLIE` de src/bateau/v3/parametres.js, recopié ici pour ne pas charger le moteur BATEAU avec Home ; égalité contrôlée par
 * tests/bateau-v3.mjs), sinon au mode actuel. Le mode actuel reste joignable depuis le BATEAU V3 pour ajouter une marque et noter une sortie.
 */
export const OFFSHORE_V3 = true;
export const LIEN_OFFSHORE = OFFSHORE_V3 ? "#bateau" : "../index.html";
/** Mode ouvert en dernier (BORD ou BATEAU), gardé sur l'appareil : une ouverture sans adresse y revient (bascule persistante). */
export const CLE_MODE_APP = "spumy:v3:mode-app";

/**
 * Haut de Home en mode Offshore (prototype validé HomeBateau, qui reprend HomeTop ; P12-L01, matrice des usages de
 * docs/design/BRAND-MANIFEST.md § 6) : marque BRAND (médaillon, SPUMY, slogan de Home), puis cartes Shore et Offshore avec leurs logos,
 * Offshore choisi : le logo OFFSHORE marque l'entrée du mode BATEAU, comme INSHORE celle du BORD. Ni lieu ni jour : le BATEAU part du
 * port du bateau et lit la journée en cours (écart au prototype consigné au périmètre).
 */
export function HautOffshore({ brandSrc }) {
  return (
    <div className="htop6 bateau6">
      <div className="hbrand6">
        <img src={brandSrc("spumy-symbole-256.webp")} srcSet={`${brandSrc("spumy-symbole-128.webp")} 128w, ${brandSrc("spumy-symbole-256.webp")} 256w`} sizes="60px" alt="" width="60" height="60" />
        <span className="word6">SPUMY</span><span className="sep6" aria-hidden="true" />
        <p className="slogan6" lang="en"><span>Read the sea.</span><span className="o">Fish the moment.</span></p>
      </div>
      <div className="modes6" role="group" aria-label="Mode">
        <a className="modecard6" href="#home"><img src={brandSrc("inshore-256.webp")} alt="" width="96" height="96" /><b lang="en">Shore</b><span>Du bord · Bar</span></a>
        <a className="modecard6" aria-current="page" href="#bateau"><img src={brandSrc("offshore-256.webp")} alt="" width="96" height="96" /><b lang="en">Offshore</b><span>En bateau · Toutes espèces</span></a>
      </div>
    </div>
  );
}

/** En-tête des onglets autres que Home : marque et bascule Shore / Offshore (V3-028). Offshore : l'application actuelle, intacte. */
export function EnTete({ brandSrc, mode = "bord" }) {
  return (
    <header className="hdr6">
      <a className="brand6" href="#home" aria-label="SPUMY, accueil"><img src={brandSrc("spumy-symbole-256.webp")} srcSet={`${brandSrc("spumy-symbole-128.webp")} 128w, ${brandSrc("spumy-symbole-256.webp")} 256w`} sizes="60px" alt="" width="60" height="60" /><span className="word6">SPUMY</span></a>
      <nav className="mode6" aria-label="Mode">
        <a className="mode6-l" href="#home" aria-current={mode === "bord" ? "page" : undefined} lang="en">Shore</a>
        <a className="mode6-l" href={LIEN_OFFSHORE} aria-current={mode === "bateau" ? "page" : undefined} lang="en">Offshore</a>
      </nav>
    </header>
  );
}
