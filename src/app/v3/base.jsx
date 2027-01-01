// V3, phase 10 — composants de base de l'application BORD (Design System § 7, classes du prototype validé) : photo, statut,
// disque de score, jauge. Partagés par Home (premier écran) et la fiche (chargée à part).
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import catalogue from "../../../data/photos/catalogue.json";
import derives from "../../../data/photos/derives.json";
import { TIER_INK } from "../../design/v3/tokens.js";
import * as A from "../presentation/index.js";
import { Icon } from "./icones.jsx";

/* global PHOTO_BASE, BRAND_BASE, PHOTOS_DISPONIBLES */
const photoSrc = (/** @type {string} */ id, size = 1600) => `${typeof PHOTO_BASE === "string" ? PHOTO_BASE : "photos/"}${id}-${size}.webp`;
// Photo du haut de Home (CT-109) : l'élément de la coquille, déjà chargé, est gardé et remis en place quand Home s'affiche, au lieu d'un nouvel
// élément qui redemandait le fichier (deux fois 167 Ko en CI, cache du navigateur coupé). Gardé tant que Home la montre (avec ou sans position).
const garde = /** @type {{ id: string, picture: HTMLElement | null }} */ ({ id: "", picture: null });
/** Lit la photo de la coquille avant que l'application la remplace (main.jsx). @param {Element | null} racine */
export function garderPhotoCoquille(racine) {
  const p = /** @type {HTMLElement | null} */ (racine?.querySelector(".heroc6 > picture") ?? null), m = /([\w-]+)-1600\.webp$/.exec(p?.querySelector("img")?.getAttribute("src") ?? "");
  if (p && m) { garde.id = m[1]; garde.picture = p; }
}
export const brandSrc = (/** @type {string} */ f) => `${typeof BRAND_BASE === "string" ? BRAND_BASE : "brand/"}${f}`;
/**
 * Photo (T-PERF-07) : AVIF puis WebP en repli, tailles 720, 1 200 et 1 600 avec leurs largeurs réelles (derives.json) ;
 * le navigateur prend la plus petite qui couvre la largeur affichée × la densité de l'écran.
 * Sur grand écran, l'AVIF ne sert que s'il existe en 1 600 px : jamais une image plus petite pour un fichier plus léger (PF-43).
 * Sans lui, la largeur d'écran admise est la moitié de la plus grande image AVIF : une photo en hauteur (670 px) ne suffit pas à 390 px.
 * `tete` : image principale de l'écran, la seule en priorité haute (T-PERF-06).
 * `sizes` : texte, ou fonction du rapport largeur / hauteur de la photo (cadre « cover » plus haut que large, T-PERF-07).
 * @param {{ id: string, sizes: string | ((r: number) => string), lazy?: boolean, tete?: boolean }} p
 */
export function Photo({ id, sizes: tailles, lazy = false, tete = false }) {
  const d = /** @type {Record<string, { w: number, h?: number }>} */ (/** @type {any} */ (derives.photos)[id] ?? {});
  const g = d["1600.webp"] ?? d["1200.webp"], r = g?.h ? g.w / g.h : 1, couvre = typeof tailles === "function";
  // Cadre « cover » (haut de Home) : sa hauteur dépend de son texte (phrase, n° 1, danger à venir, texte agrandi). Une photo en largeur le couvre par sa
  // hauteur et s'affiche plus large que l'écran : la largeur affichée est mesurée, et c'est elle qui choisit le fichier ; l'AVIF de 1 200 px ne sert
  // que si l'écran n'en demande pas plus, densité comprise (T-PERF-07). Avant la mesure, la hauteur du haut de Home sans position (HAUT_HERO).
  const ref = useRef(/** @type {HTMLImageElement | null} */ (null)), [mesure, setMesure] = useState(0), hote = useRef(/** @type {HTMLSpanElement | null} */ (null));
  const repris = tete && !!garde.picture && garde.id === id;
  useLayoutEffect(() => { if (repris && hote.current && garde.picture) { hote.current.append(garde.picture); ref.current = garde.picture.querySelector("img"); } }, [repris]);
  useLayoutEffect(() => {
    const pic = ref.current?.parentElement, cadre = !couvre ? null : pic?.parentElement?.hasAttribute("data-reprise") ? pic.parentElement.parentElement : pic?.parentElement; if (!cadre) return undefined;
    const f = () => { const b = cadre.getBoundingClientRect(), m = Math.ceil(Math.max(b.width, b.height * r)); if (b.width > 0) setMesure((x) => (Math.abs(x - m) > 8 ? m : x)); };
    f(); const ro = new ResizeObserver(f); ro.observe(cadre); return () => ro.disconnect();
  }, [couvre, r]);
  const sizes = couvre ? (mesure ? `${mesure}px` : /** @type {(r: number) => string} */ (tailles)(r)) : /** @type {string} */ (tailles);
  const large = couvre ? mesure || (r > 1 ? Math.ceil(HAUT_HERO * r) : 0) : 0, w12 = d["1200.avif"]?.w ?? 0;
  const media = d["1600.avif"] ? undefined : `(max-width: ${Math.floor(w12 / 2)}px)${large ? ` and (max-resolution: ${Math.floor((w12 / large) * 100) / 100}dppx)` : ""}`;
  const liste = (/** @type {string} */ ext) => [720, 1200, 1600].filter((t) => d[`${t}.${ext}`]).map((t) => `${photoSrc(id, t).replace(/\.webp$/, `.${ext}`)} ${d[`${t}.${ext}`].w}w`).join(", ");
  const avif = liste("avif"), webp = liste("webp");
  // Photo reprise : ses tailles suivent la mesure seulement si le fichier reçu ne couvre pas la largeur mesurée × la densité (jamais une image trop petite,
  // PF-43). Sinon rien n'est réécrit : toute nouvelle sélection faisait redemander le même fichier au Chromium de la CI (CT-109, run du 29 déc. 2026).
  const [recue, setRecue] = useState(0);
  useLayoutEffect(() => {
    const p = repris ? garde.picture : null, s = p?.querySelector("source"), i = p?.querySelector("img");
    if (!p || !i || !mesure) return undefined;
    // Fichier pas encore choisi ni reçu (élément déplacé dans l'application, machine chargée) : rien n'est décidé avant sa réception, sinon une
    // nouvelle sélection était faite alors que le fichier en route suffisait (CT-109, contrôle instable du 31 déc. 2026, P12-B11).
    if (!i.complete || !i.currentSrc) { const f = () => setRecue((x) => x + 1); i.addEventListener("load", f, { once: true }); i.addEventListener("error", f, { once: true }); return () => { i.removeEventListener("load", f); i.removeEventListener("error", f); }; }
    // Le fichier reçu suffit, ou c'est déjà le plus grand de toutes les tailles : une nouvelle sélection ne donnerait rien de mieux.
    const nom = i.currentSrc.split("/").pop() ?? "", tous = [s?.getAttribute("srcset"), i.getAttribute("srcset")].flatMap((l) => (l ?? "").split(",")).map((c) => c.trim().split(/\s+/)).map(([u, w]) => ({ u, w: Number.parseInt(w ?? "", 10) || 0 }));
    const recu = tous.find((c) => nom && c.u.endsWith(`/${nom}`));
    if (recu && (recu.w >= mesure * (window.devicePixelRatio || 1) || recu.w >= Math.max(...tous.map((c) => c.w)))) return undefined;
    const mettre = (/** @type {Element | null | undefined} */ e, /** @type {string} */ k, /** @type {string | undefined} */ v) => { if (!e || e.getAttribute(k) === (v ?? null)) return; if (v == null) e.removeAttribute(k); else e.setAttribute(k, v); };
    mettre(s, "sizes", sizes); mettre(s, "media", media); mettre(i, "sizes", sizes);
    return undefined;
  }, [repris, sizes, media, mesure, recue]);
  // Photo « lazy » (cartes, fiche) : demandée seulement quand elle approche de l'écran (P11-PERF-POS ; Félix, 28 déc. 2026, 21 h 28) ; le chargement
  // différé du navigateur, lui, la demande dès qu'elle est à moins d'un ou deux écrans, donc pendant le premier affichage. Son cadre garde sa taille.
  const [proche, setProche] = useState(!lazy || typeof IntersectionObserver === "undefined");
  useEffect(() => {
    if (proche || !ref.current) return undefined;
    const io = new IntersectionObserver((l) => { if (l.some((e) => e.isIntersecting)) { setProche(true); io.disconnect(); } }, { rootMargin: "0px 0px 200px 0px" });
    io.observe(ref.current); return () => io.disconnect();
  }, [proche]);
  if (repris) return <span ref={hote} className="reprise-v3" data-reprise="" />;
  if (!proche) return <picture><img ref={ref} alt="" width={d["1600.webp"]?.w} height={d["1600.webp"]?.h} data-attente="" /></picture>;
  return (
    <picture>
      {avif && <source type="image/avif" srcSet={avif} sizes={sizes} media={media} />}
      <img ref={ref} src={photoSrc(id, 1600)} srcSet={webp || undefined} sizes={sizes} alt="" width={d["1600.webp"]?.w} height={d["1600.webp"]?.h} {...(lazy ? { loading: "lazy" } : {})} {...(tete ? { fetchpriority: "high" } : {})} decoding="async" />
    </picture>
  );
}
/** Haut de Home : avant la mesure de son cadre, la hauteur du haut sans position (256 px à 320 et 390 px, mesurée) ; une photo en largeur le couvre
 * par sa hauteur. @param {number} r largeur / hauteur de la photo */
export const TAILLES_HERO = (r) => `(min-width: 1024px) min(1280px, 100vw), ${r > 1 ? `max(min(560px, 100vw), ${Math.ceil(HAUT_HERO * r)}px)` : "min(560px, 100vw)"}`;
const HAUT_HERO = 256;
export const TAILLES_CARTE = "(min-width: 1024px) 420px, min(560px, 100vw)";
/** Photo de la fiche : toute la largeur du contenu, jusqu'à 1 248 px sur ordinateur (mesuré, phase 12, P12-P02) ; avant, la taille des cartes (420 px) faisait servir un fichier trop petit. */
export const TAILLES_FICHE = "(min-width: 1024px) min(1248px, 100vw), min(560px, 100vw)";

// Photos publiées dans assets/photos (liste fixée à la construction) : jamais une photo absente.
const DISPO = new Set(typeof PHOTOS_DISPONIBLES === "string" ? PHOTOS_DISPONIBLES.split(",") : []);
export const PHOTOS = catalogue.photos.filter((p) => !p.remplacee_par && DISPO.has(p.id));

// ——— Composants de base (Design System § 7, classes du prototype) ———

/** Statut de sécurité : toujours un pictogramme et un mot ; jamais de vert (04 § 4). */
export function Statut({ s }) {
  const cls = s.ton === "rouge" ? "danger" : s.ton === "ambre" ? "verify" : s.ton === "ambre-clair" ? "warn" : "neutre";
  const ic = s.signe === "octogone" ? "stop" : s.signe === "question" ? "help" : s.signe ? "warn" : "info";
  return <span className={`badge ${cls}`}><Icon name={ic} size={16} dashed={s.signe === "question"} />{s.libelle}{s.alerte && <b aria-hidden="true"> !</b>}</span>;
}

/** Vigilance Météo-France (SEC-03, AC-P1-07) : couleur et heure si elle est lue ; sinon « non lue », avec le lien du site. @param {{ v: { lue?: boolean, couleur?: string | null, at?: string | null } | null, court?: boolean }} p `court` : sous un titre « Vigilance », le mot n'est pas répété. */
export function Vigilance({ v, court = false }) {
  const [avant, apres] = A.vigilance(v).replace(/^Vigilance /, court ? "" : "Vigilance ").split(SITE_VIGILANCE);
  return <span className="vigilance-v3">{avant}{apres !== undefined && <a href={`https://${SITE_VIGILANCE}/`} target="_blank" rel="noopener noreferrer">{SITE_VIGILANCE}</a>}{apres}</span>;
}
const SITE_VIGILANCE = "vigilance.meteofrance.fr";

/** Disque de score : le seul chiffre publié, sur la couleur de son palier ; sinon neutre (04 § 2.1). */
export function Disque({ fav }) {
  const p = fav.palier;
  const style = p && fav.niveau === "nombre" ? { background: `var(--tier-${p.id})`, color: `var(--palette-${TIER_INK[/** @type {0|1|2|3|4|5} */ (p.id)] === "navy" ? "navy" : "off-white"})` }
    : { background: "var(--surface-sunken)", color: "var(--text-primary)" };
  return <span className={`disc${fav.pastille.barre ? " barre" : ""}`} style={style} role="img" aria-label={`Favorabilité : ${fav.aria.nom}`}>{fav.pastille.texte}</span>;
}

/** Jauge (C-10) : remplie au palier pour un nombre ; bornes sans couleur pour une fourchette ; `meter` seulement si un nombre est publié. */
export function Jauge({ fav, label = "Favorabilité" }) {
  const j = fav.jauge, a = fav.aria;
  return (
    <div className="gauge big">
      <div className="lbl"><span>{label}</span><span className="val">{fav.texte}</span></div>
      {j.forme !== "aucune" && (
        <div className={`track${j.forme === "bornes" || j.forme === "borne" ? " neutre" : ""}`} {...(a.meter ? { role: "meter", "aria-label": label, "aria-valuemin": 0, "aria-valuemax": 100, "aria-valuenow": a.valuenow ?? undefined, "aria-valuetext": a.valuetext ?? undefined } : { "aria-hidden": true })}>
          {j.forme === "remplie" && fav.palier && <><div className="fill" style={{ width: `${j.valeur}%`, background: `var(--tier-${fav.palier.id})` }} /><div className="index" style={{ left: `${j.valeur}%` }} /></>}
          {(j.forme === "bornes" || j.forme === "borne") && <span className="borne" style={{ left: `${j.bas}%` }} />}
          {j.forme === "bornes" && <span className="borne" style={{ left: `${j.haut}%` }} />}
        </div>
      )}
      {fav.raison && fav.niveau !== "nombre" && <p className="meta">{fav.raison}</p>}
    </div>
  );
}

/** Jauge fine de la Confiance (C-10, 04 § 3) : remplie à la couleur du palier numérique de sa valeur ; son mot n'est jamais celui du palier. @param {{ c: ReturnType<typeof A.confiance> }} p */
export function JaugeConfiance({ c }) {
  return (
    <div className="gauge thin" data-confiance={c.nombre ?? ""}><div className="lbl"><span>Confiance</span><span className="val">{c.texte}</span></div>
      {c.nombre != null && c.palier && <div className="track" role="meter" aria-label="Confiance" aria-valuemin={0} aria-valuemax={100} aria-valuenow={c.nombre} aria-valuetext={c.texte}><div className="fill" style={{ width: `${c.nombre}%`, background: `var(--tier-${c.palier.id})` }} /></div>}
      <p className="meta">{c.aide}</p></div>
  );
}

/** Bande de 24 h (C-17) : heures au palier, hachurées (fourchette) ou neutres ; horaires écrits à côté. */
export function Bande({ bande }) {
  const notees = bande.filter((h) => h.bande !== "neutre");
  return (
    <div className="band6">
      <div className="band6-bar" role="img" aria-label={notees.length ? `Heures notées : ${notees.map((h) => `${String(h.h).padStart(2, "0")} h (${h.texte})`).join(", ")}` : "Aucune heure notée : aucun spot documenté"}>
        {notees.map((h) => <span key={h.h} className={`fv${h.bande === "hachure" ? " hachure" : ""}`} style={{ left: `${(h.h / 24) * 100}%`, width: `${100 / 24}%`, ...(h.palier ? { background: `var(--tier-${h.palier.id})` } : {}) }} />)}
      </div>
      <div className="band6-h num" aria-hidden="true"><span>00</span><span>06</span><span>12</span><span>18</span><span>24</span></div>
    </div>
  );
}
