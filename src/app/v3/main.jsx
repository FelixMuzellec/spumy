// SPUMY V3 — application BORD (phase 10) : Home, fiche avec « Pourquoi ? », feuille de position. Données réelles :
// 123 fiches, moteur BORD V3, Open-Meteo, Géoplateforme IGN. Composants et classes du prototype 6.2 validé (V3-028),
// sur les jetons du Design System (src/design/v3) : aucun langage visuel parallèle. Chaque texte de score, de statut,
// d'unité ou de temps vient de la présentation unique (src/app/presentation). Le mode BATEAU reste l'application
// actuelle, inchangée : la carte « Offshore » y mène.
import { Suspense, lazy, startTransition, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { pickPhoto } from "../../design/ds/ambiance.js";
import { VALIDITE_MS, lireArchive } from "../../core/meteo/openmeteo.js";
import { lireVigilance, vigilanceCreneau, vigilanceDe } from "../../core/meteo/vigilance.js";
import { cleCache, etatPosition, positionAppareil, positionManuelle } from "../../core/position/position.js";
import * as A from "../presentation/index.js";
import { PHOTOS, brandSrc, garderPhotoCoquille } from "./base.jsx";
import { Champ, HautOffshore, Home } from "./home.jsx";
import { Icon } from "./icones.jsx";
import { Barriere } from "./barriere.jsx";
import { Barre, CLE_MODE_APP, EnTete, POLES, ecrireOrdre, lireAdresse, lireOrdre } from "./nav.jsx";
import { ficheDe } from "./mes-spots.js";
import { garderPosition, lirePositionAppareil, lirePositions, nommer as nommerPosition, sansNom } from "./positions.js";
import * as J from "./journal.js";
import { charger, modifier } from "./journal-stock.js";
import { installerHorsLigne } from "./hors-ligne.js";
import { dateLongue, jourParis, jourPlus, quandDe } from "./jours.js";
import { cacheAppareil } from "./meteo-cache.js";
import { garderVisite, lireVisite, positionGardee } from "./visite.js";
import { communeDe } from "./commune.js";

// Écrans chargés à part : le premier écran (Home) ne les attend pas (T-PERF-05). Ils sont lus d'avance une fois la page au
// repos, ou dès le premier geste : ils sont donc là si le réseau tombe ensuite (P13).
const MODULES = { carte: () => import("./carte.jsx"), terrain: () => import("./terrain.jsx"), meteo: () => import("./meteo.jsx"), fiche: () => import("./fiche-ecran.jsx"), journal: () => import("./journal.jsx"), ecrans: () => import("./ecrans.jsx"), spot: () => import("./ajout-spot.jsx"), bateau: () => import("./bateau.jsx"), mer: () => import("./meteo-bateau.jsx"), marques: () => import("./carte-bateau.jsx"), feuille: () => import("./feuille.jsx") };
/** Écran nommé d'un module, chargé à la demande. @param {keyof typeof MODULES} m @param {string} nom @returns {any} */
const ecran = (m, nom) => lazy(() => /** @type {Promise<any>} */ (MODULES[m]()).then((x) => ({ default: x[nom] })));
const Bateau = ecran("bateau", "Bateau"), MeteoBateau = ecran("mer", "MeteoBateau"), CarteBateau = ecran("marques", "CarteBateau"), ZoneBateau = ecran("marques", "ZoneBateau"), Carte = ecran("carte", "Carte"), Terrain6 = ecran("terrain", "Terrain6"), Meteo = ecran("meteo", "Meteo"), Fiche = ecran("fiche", "Fiche"), Comparaison = ecran("fiche", "Comparaison"), ApresSorties = ecran("journal", "ApresSorties"), Journal = ecran("journal", "Journal"),
  Ajustements = ecran("journal", "Ajustements"), MesDonnees = ecran("journal", "MesDonnees"), Statistiques = ecran("journal", "Statistiques"), Grammage = ecran("ecrans", "Grammage"), Profil = ecran("ecrans", "Profil"), AjoutSpot = ecran("spot", "AjoutSpot"), MesSpots = ecran("spot", "MesSpots"), FeuillePosition = ecran("feuille", "FeuillePosition");
/** @typedef {typeof import("./moteur.js")} Moteur */
/** Calcul des notes et ce qui le sert (moteur.js) : demandé une seule fois, après la photo d'en-tête sur Home, avec l'écran ailleurs (T-PERF-01). */
let moteurDemande = /** @type {Promise<Moteur> | null} */ (null);
const chargerMoteur = () => (moteurDemande ??= import("./moteur.js").catch((e) => { moteurDemande = null; throw e; }));
const CANDIDATS_MIN = 90; // météo demandée pour les spots à 90 min estimées au plus (budget d'appels, 06 § 3)
const CACHE_METEO = typeof indexedDB === "undefined" ? null : cacheAppareil(); // dernière météo de l'appareil (OFF-01), lue dès l'ouverture

/** Nom du pêcheur de l'appareil, porté par ses sorties ; son identifiant ne change jamais (06 § 7). @param {J.Etat} e @param {string} nom @returns {J.Etat} */
const signer = (e, nom) => ({ ...e, nomDemande: true, ...(nom ? { pecheur: { ...e.pecheur, nom }, sorties: e.sorties.map((s) => (s.pecheur.id === e.pecheur.id && !s.importeDe ? { ...s, pecheur: { ...s.pecheur, nom } } : s)) } : {}) });

/** Adresse (nav.jsx) : une ancre inconnue ramène à Home (01 § 3) ; ancienne adresse d'un guide : OPS-04. */
const lireAncre = () => lireAdresse(location.hash);
const rien = () => {}; // repli du chargement de Home Offshore : jours montrés, inactifs le temps du chargement
/** Écrans du mode BATEAU V3 : aucun appel IGN ni temps de route depuis eux (P12-D06, T-RTE-03). @param {string} p */
const estBateau = (p) => p === "bateau" || p === "bateau-meteo" || p === "bateau-carte" || p === "zone";

/** Photo du haut de Home reçue, ou 1,2 s au plus (P11-PERF-POS). @returns {Promise<null>} */
const apresPhotoTete = () => new Promise((f) => {
  const i = /** @type {HTMLImageElement | null} */ (document.querySelector(".heroc6 img")); if (!i || i.complete) { f(null); return; }
  const fin = () => f(null); i.addEventListener("load", fin, { once: true }); i.addEventListener("error", fin, { once: true }); setTimeout(fin, 1200);
});
/** Temps de route reçus regroupés pendant ce délai avant d'être affichés (T-PERF-04). */
const PAQUET_MS = 150;
/** Rend la main à l'écran entre deux tranches de calcul. */
const souffle = () => new Promise((f) => setTimeout(f, 0));
/** Liste JSON écrite un élément par ligne : lue par tranches, l'écran répond entre deux (T-PERF-04) ; autre mise en forme : lue d'un bloc. @param {string} x @returns {Promise<any[]>} */
const lireTranches = async (x) => {
  const l = x.trim().split("\n"); if (l.length < 3 || l[0] !== "[" || l[l.length - 1] !== "]") return JSON.parse(x);
  const out = []; for (let i = 1; i < l.length - 1; i++) { if (i % 20 === 0) await souffle(); out.push(JSON.parse(l[i].replace(/,$/, ""))); }
  return out;
};
/** Météo relue ajoutée à celle de l'écran. @param {any} x @param {any} r */
const fusionner = (x, r) => (x ? { series: { ...x.series, ...r.series }, infos: { ...x.infos, ...r.infos }, details: { ...x.details, ...r.details } } : x);
/** Météo d'un spot à relire : prévision ou mer absente, ou lue il y a plus d'une heure (chacune a son âge, CT-34). @param {any} i @param {number} ms */
const aRelire = (i, ms) => !i || ms - Math.min(i.recupereLe, i.merVueLe ?? 0) >= VALIDITE_MS;
/** Instant du dernier essai ; quota atteint (429) : aucun nouvel essai avant une heure (06 § 3). @param {{ erreurs?: { code?: string }[] }} r */
const quotaJusqua = (r) => Date.now() + (r.erreurs?.some((e) => e.code === "SERVICE_QUOTA") ? 55 * 6e4 : 0);

/** Fait que la position du téléphone a déjà été demandée sur cet appareil (AC-P14-01 : une seule fois). */
const CLE_DEMANDE = "spumy:v3:position-demandee";
/** Mode de la position choisi dans la feuille : « auto » (le téléphone, relu à chaque ouverture) ou « manuel » ; jamais une coordonnée. */
const CLE_MODE = "spumy:v3:mode-position";
/** @returns {"auto" | "manuel" | null} */
const lireModePosition = () => { try { const m = localStorage.getItem(CLE_MODE); return m === "auto" || m === "manuel" ? m : null; } catch { return null; } };
const ecrireModePosition = (/** @type {"auto" | "manuel"} */ m) => { try { localStorage.setItem(CLE_MODE, m); } catch { /* mode de la visite */ } };


// ——— Application ———

/** Largeur d'écran du cadre large (même seuil que TAILLES_FICHE). */
const LARGE_MEDIA = "(min-width: 1024px)";
function App() {
  // Photo de la fiche (P12-P02, revue R5) : sur ordinateur (1 024 px et plus), cadre large de 1 248 px : jamais une photo étroite agrandie ;
  // au téléphone, le choix ordinaire reste (893 px y suffisent) et la diversité des photos n'est pas réduite.
  const [ordinateur, setOrdinateur] = useState(() => { try { return matchMedia(LARGE_MEDIA).matches; } catch { return false; } });
  useEffect(() => { let m; try { m = matchMedia(LARGE_MEDIA); } catch { return undefined; } const f = () => setOrdinateur(m.matches); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, []);
  const [nav, setNav] = useState(lireAncre);
  const [catalogue, setCatalogue] = useState(/** @type {{ spots: { spot: any, fiche: any, acces: any }[], registre: any, sources: Record<string, { texte: string, url: string | null }> | null } | null} */ (null));
  const [visite] = useState(lireVisite); // état de cet onglet : jour et cadrage ; position au retour du mode Offshore seulement (01 § 3)
  // Position à l'ouverture (P11-POS ; Félix, 26 déc. 2026, 12 h 00) : au retour du mode Offshore, celle de la visite ; en mode
  // Manuelle, la dernière choisie à la main (arrondie à 100 m), sans aucune question ; en mode Automatique, voir l'effet plus bas.
  const [pos, setPos] = useState(() => {
    if (visite.position && visite.position !== "appareil") return positionManuelle(visite.position, Date.now(), "prompt");
    const r = visite.position !== "appareil" && lireModePosition() === "manuel" ? lirePositions()[0] : null;
    return r ? positionManuelle(r, Date.now(), "prompt") : /** @type {any} */ (null);
  });
  const [permission, setPermission] = useState(/** @type {"granted" | "denied" | "prompt" | "unavailable"} */ ("prompt"));
  const [attente, setAttente] = useState(false); // demande d'autorisation du système en cours (état « premier », POS-07)
  const [feuille, setFeuille] = useState(false);
  const [trajets, setTrajets] = useState(/** @type {Record<string, any>} */ ({}));
  const [meteo, setMeteo] = useState(/** @type {{ series: Record<string, any>, infos: Record<string, any>, details: Record<string, any> } | null} */ (null));
  const [enLigne, setEnLigne] = useState(typeof navigator === "undefined" ? true : navigator.onLine);
  const [maintenant, setMaintenant] = useState(() => Date.now());
  const [annonce, setAnnonce] = useState("");
  // Fiches des spots ou calcul des notes non reçus (P12-B11) : dit à l'écran, pas seulement aux aides techniques ; la page se recharge d'un geste.
  const [echecFiches, setEchecFiches] = useState(false);
  const cache = useRef(CACHE_METEO ?? cacheAppareil());
  const [majPrete, setMajPrete] = useState(/** @type {(() => void) | null} */ (null));
  useEffect(() => { installerHorsLigne((f) => setMajPrete(() => f)); }, []);
  // Écran de lancement (C-05) : effacé au premier rendu de l'application, jamais avant 1,2 s (puis 0,32 s de fondu : 1,5 s comme le prototype).
  useEffect(() => { const l = document.getElementById("lancement"); if (!l) return undefined; const id = setTimeout(() => l.classList.add("fin"), Math.max(0, 1200 - performance.now())); return () => clearTimeout(id); }, []);
  const cacheVigilance = useRef(/** @type {import("../../core/meteo/vigilance.js").Cache} */ (new Map()));
  const [vigilance, setVigilance] = useState(/** @type {import("../../core/meteo/vigilance.js").Carte | null} */ (null));
  const [ordre, setOrdreEtat] = useState(lireOrdre);
  const setOrdre = useCallback((/** @type {string[]} */ o) => { setOrdreEtat(o); ecrireOrdre(o); }, []);
  const [soleil, setSoleilEtat] = useState(() => { try { return localStorage.getItem("spumy:v3:soleil") === "1"; } catch { return false; } });
  const setSoleil = useCallback((/** @type {boolean} */ b) => { setSoleilEtat(b); try { localStorage.setItem("spumy:v3:soleil", b ? "1" : "0"); } catch { /* préférence de la visite */ } }, []);
  const [choisi, setChoisiEtat] = useState(/** @type {string | null} */ (null));
  const [jour, setJour] = useState(/** @type {"aujourdhui" | "demain" | "semaine"} */ (visite.jour ?? "aujourdhui"));
  const [rang, setRang] = useState(visite.rang ?? 0), [heure, setHeure] = useState(/** @type {number | null} */ (visite.heure ?? null)); // Météo : jour de la semaine et heure choisis, gardés (MET-01)
  const [connaissances, setConnaissances] = useState(/** @type {Record<string, any> | null} */ (null));
  // Réglages du Profil (PRO-03, T-PRO-01) : gardés sur l'appareil, rétablis au rechargement ; une valeur illisible reprend le défaut.
  const [reglages, setReglages] = useState(() => { try { const r = JSON.parse(localStorage.getItem("spumy:v3:reglages") ?? "{}"); return { pecheur: typeof r.pecheur === "string" ? r.pecheur : "", theme: ["systeme", "clair", "sombre"].includes(r.theme) ? r.theme : "systeme", photo: typeof r.photo === "string" ? r.photo : "auto" }; } catch { return { pecheur: "", theme: "systeme", photo: "auto" }; } });
  const setReglage = useCallback((/** @type {"pecheur" | "theme" | "photo"} */ k, /** @type {string} */ v) => setReglages((r) => { const x = { ...r, [k]: v }; try { localStorage.setItem("spumy:v3:reglages", JSON.stringify(x)); } catch { /* réglage de la visite */ } return x; }), []);

  // Journal de l'appareil (JRN-01 à JRN-06) : lu une fois, changé par `agir`, relu à chaque changement dans sa transaction.
  const [journal, setJournal] = useState(/** @type {J.Etat | null} */ (null)), [journalErreur, setJournalErreur] = useState(""), [journalDit, setJournalDit] = useState(""), [reprise, setReprise] = useState({ reprises: 0, illisibles: /** @type {string[]} */ ([]), ecartees: 0 });
  const rechargerJournal = useCallback(() => charger().then((r) => { setJournal(r.etat); setReprise({ reprises: r.reprises, illisibles: r.illisibles, ecartees: r.ecartees }); setJournalErreur(""); }).catch((e) => { setJournal(null); setJournalErreur(e.message); }), []);
  useEffect(() => { rechargerJournal(); }, [rechargerJournal]);
  const agir = useCallback(async (/** @type {(e: J.Etat, ms: number) => J.Etat} */ f, /** @type {string} */ message) => {
    try { const ms = Date.now(); setJournal(await modifier((e) => J.versionner(f(e, ms), ms))); setJournalErreur(""); setJournalDit(message); return true; }
    catch (e) { setJournalErreur(`Non enregistré. ${/** @type {Error} */ (e).message}`); setJournalDit(""); return false; }
  }, []);
  // Calcul des notes (moteur.js), reçu avec la liste des spots : rien de ce qui en dépend n'existe sans lui (la liste `donnees` l'attend).
  const [M, setM] = useState(/** @type {Moteur | null} */ (null));
  // Spots ajoutés par la personne (SPOT-06) : mêmes fiches, même moteur, même classement que les autres.
  const persos = journal?.spots ?? null, clePersos = JSON.stringify(persos ?? []);
  const donnees = useMemo(() => {
    if (!catalogue || !M) return null;
    const connus = catalogue.spots.map((x) => x.spot);
    return { ...catalogue, spots: [...catalogue.spots, ...(persos ?? []).map((s) => { const f = ficheDe(s, connus, catalogue.registre); return { spot: M.lireFiche(f), fiche: f, acces: null, perso: true }; })] };
  }, [catalogue, clePersos, M]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { const f = () => setNav(lireAncre()); addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); }, []);
  // Thème du système, posé en attribut comme dans le prototype validé (les variables V6 suivent [data-theme]).
  // Mode plein soleil (AC-UX-11) : thème clair, texte de 16 px au moins, contraste de 7:1 au moins (app.css, [data-soleil]).
  useEffect(() => {
    const m = matchMedia("(prefers-color-scheme: dark)"), f = () => document.documentElement.setAttribute("data-theme", soleil || reglages.theme === "clair" || (reglages.theme === "systeme" && !m.matches) ? "light" : "dark");
    if (soleil) document.documentElement.setAttribute("data-soleil", ""); else document.documentElement.removeAttribute("data-soleil");
    f(); m.addEventListener("change", f); return () => m.removeEventListener("change", f);
  }, [soleil, reglages.theme]);
  // Taille du texte changée pendant l'usage : la mise en page « grand texte » suit tout de suite, sans recharger (avant.js, CT-38).
  useEffect(() => {
    const e = document.createElement("span"), d = document.documentElement; e.setAttribute("aria-hidden", "true"); Object.assign(e.style, { position: "absolute", visibility: "hidden", width: "1rem", height: "0" }); document.body.append(e);
    const o = new ResizeObserver(() => d.toggleAttribute("data-grand-texte", parseFloat(getComputedStyle(d).fontSize) >= 20)); o.observe(e); return () => { o.disconnect(); e.remove(); };
  }, []);
  // Ancienne adresse d'un guide (OPS-04) : la position proposée est le pôle du guide, à confirmer ; l'adresse devient celle de la V3.
  useEffect(() => {
    if (!nav.guide) return;
    const P = POLES[/** @type {keyof typeof POLES} */ (nav.guide)];
    setPos((x) => x ?? positionManuelle({ ...P, label: `${P.label} · position proposée, à confirmer` }, Date.now(), "prompt"));
    history.replaceState(null, "", `#${nav.page === "spot" ? `spot=${encodeURIComponent(String(nav.arg))}` : nav.page}`);
  }, [nav]);
  useEffect(() => { if (nav.page === "carte") setChoisiEtat(nav.arg); }, [nav]);
  // Bascule persistante (P12-N01) : le mode de l'écran ouvert est gardé sur l'appareil ; une ouverture sans adresse y revient (nav.jsx).
  // Profil est commun aux deux modes (écart d'écran n° 4, prototype validé) : ouvert depuis le BATEAU, il garde le mode, son en-tête et sa barre.
  const [modeApp, setModeApp] = useState(() => { try { return localStorage.getItem(CLE_MODE_APP) === "bateau" ? "bateau" : "bord"; } catch { return "bord"; } });
  useEffect(() => { setModeApp((m) => (estBateau(nav.page) ? "bateau" : nav.page === "profil" ? m : "bord")); }, [nav.page]);
  useEffect(() => { try { localStorage.setItem(CLE_MODE_APP, modeApp); } catch { /* stockage fermé : rien de gardé */ } }, [modeApp]);
  const [reseau, setReseau] = useState(0), essai = useRef({ at: 0, reseau: 0 }); // retours du réseau comptés ; dernier essai de lecture de la météo
  useEffect(() => { const on = () => { setEnLigne(true); setReseau((n) => n + 1); }, off = () => setEnLigne(false); addEventListener("online", on); addEventListener("offline", off); return () => { removeEventListener("online", on); removeEventListener("offline", off); }; }, []);
  // L'heure avance toutes les 5 minutes, et tout de suite quand on revient sur l'application (un téléphone suspend les minuteries).
  useEffect(() => { const f = () => { if (!document.hidden) setMaintenant(Date.now()); }, id = setInterval(f, 5 * 6e4); document.addEventListener("visibilitychange", f); addEventListener("online", f); return () => { clearInterval(id); document.removeEventListener("visibilitychange", f); removeEventListener("online", f); }; }, []);
  useEffect(() => { garderVisite({ position: null, jour, rang, heure }); }, [jour, rang, heure]);
  // Bascule vers Offshore : la position est gardée le temps de l'aller-retour, puis oubliée (01 § 3, T-NAV-02) ; jamais à un simple rechargement (PRV-01).
  useEffect(() => {
    const f = (/** @type {MouseEvent} */ e) => { if (/** @type {Element | null} */ (e.target)?.closest?.('a[href="../index.html"]')) garderVisite({ position: positionGardee(pos) }); };
    const retour = (/** @type {PageTransitionEvent} */ e) => { if (e.persisted) garderVisite({ position: null }); }; // page retrouvée par « Précédent » : la position est déjà à l'écran
    document.addEventListener("click", f, true); addEventListener("pageshow", retour); return () => { document.removeEventListener("click", f, true); removeEventListener("pageshow", retour); };
  }, [pos]);
  // Fiches, ports et sources : lus dès qu'on en a besoin (position, feuille ouverte, autre écran), ou une fois la page au repos.
  const [repos, setRepos] = useState(false), lues = useRef(false), 
    // Fiche d'une adresse partagée : sa fiche seule et les ports sont lus d'abord, pour l'ouvrir sans attendre les 123 autres (T-PERF-01).
    [avance, setAvance] = useState(/** @type {{ id: string, fini: boolean, spots: any[], registre: any, sources: null } | null} */ (() => (nav.page === "spot" && nav.arg ? { id: nav.arg, fini: false, spots: [], registre: null, sources: null } : null))),
    // Écrans BATEAU (P12-B15, BAT-08) : les fiches du BORD (62 Ko) et son calcul ne leur servent pas ; lus seulement une fois la page au repos,
    // pour ne pas disputer le réseau à la carte et à la météo BATEAU (plus grand affichage de la Météo BATEAU à 2 524 ms en CI, 1er janv. 2027).
    besoin = estBateau(nav.page) ? repos : !!pos || feuille || ((!avance || avance.fini) && (nav.page !== "home" || repos));
  useEffect(() => {
    if (!avance) return undefined;
    const finir = () => setAvance((x) => x && { ...x, fini: true }), lire = (/** @type {string} */ u) => fetch(u).then((x) => (x.ok ? x.json() : Promise.reject(new Error(u)))), i = setTimeout(finir, 4000); // météo lente : la suite part quand même
    Promise.all([lire(`fiches/${encodeURIComponent(avance.id)}.json`), lire("ports.json"), chargerMoteur()]).then(([f, registre, m]) => { setM(m); setAvance((x) => x && { ...x, registre, spots: [{ spot: m.lireFiche(f), fiche: f, acces: m.accesDe(f) }] }); }).catch(finir);
    return () => clearTimeout(i);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const deFiche = donnees ?? (avance?.spots.length && nav.page === "spot" && nav.arg === avance.id ? avance : null);
  useEffect(() => {
    let i = /** @type {any} */ (0);
    const f = () => { clearTimeout(i); removeEventListener("pointerdown", f); removeEventListener("keydown", f); setRepos(true); for (const m of Object.values(MODULES)) m().catch(() => null); };
    const attendre = () => { i = setTimeout(f, 5000); };
    addEventListener("pointerdown", f); addEventListener("keydown", f);
    if (document.readyState === "complete") attendre(); else addEventListener("load", attendre, { once: true });
    return () => { clearTimeout(i); removeEventListener("pointerdown", f); removeEventListener("keydown", f); removeEventListener("load", attendre); };
  }, []);
  useEffect(() => {
    if (!besoin || lues.current) return;
    lues.current = true;
    // Liste allégée (P11-PERF-POS) : les parties lues par le moteur ; la fiche complète vient à part (`completes`), jamais confondue avec elle.
    // Sur Home, la photo du haut passe d'abord (1,2 s au plus) : la liste et le calcul des notes ne lui disputent pas le réseau au premier affichage (T-PERF-01, P11-PERF-POS).
    (nav.page === "home" ? apresPhotoTete() : Promise.resolve(null)).then(() => Promise.all([fetch("fiches-moteur.json").then((r) => r.text()).then((x) => lireTranches(x)), fetch("ports.json").then((r) => r.json()), chargerMoteur()])).then(async ([fiches, registre, m]) => {
      const spots = /** @type {{ spot: any, fiche: any, acces: any }[]} */ ([]); // par tranches : l'écran répond pendant la lecture (T-PERF-04)
      for (let i = 0; i < fiches.length; i += 20) { await souffle(); for (const f of fiches.slice(i, i + 20)) spots.push({ spot: m.lireFiche(f), fiche: null, acces: m.accesDe(f) }); }
      setM(m); setCatalogue({ spots, registre, sources: null }); setEchecFiches(false); // sources : lues à part (`sourcesLues`), pour les écrans qui les citent
    }).catch(() => { lues.current = false; setEchecFiches(true); setAnnonce("Fiches des spots ou calcul des notes non lus : recharge la page."); });
  }, [besoin]);

  // Fiches complètes (P11-PERF-POS ; Félix, 28 déc. 2026, 21 h 28) : celle d'un spot montré est lue seule (fiches/<id>.json) ; toutes, une fois
  // la page au repos (copiées pour le hors-ligne), ou pour le Grammage. Sans réseau, la liste entière gardée par l'appareil prend le relais.
  const [completes, setCompletes] = useState(/** @type {Record<string, any>} */ ({})), demandees = useRef(new Set()), toutesLues = useRef(false);
  const lireToutes = useCallback(() => {
    if (toutesLues.current) return; toutesLues.current = true;
    fetch("fiches.json").then((r) => r.text()).then((x) => lireTranches(x)).then((l) => setCompletes((c) => ({ ...Object.fromEntries(l.map((f) => [f.id, f])), ...c }))).catch(() => { toutesLues.current = false; });
  }, []);
  const vouloirFiche = useCallback((/** @type {string | null | undefined} */ id) => {
    if (!id || demandees.current.has(id)) return; demandees.current.add(id);
    fetch(`fiches/${encodeURIComponent(id)}.json`).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); }).then((f) => setCompletes((c) => (c[id] ? c : { ...c, [id]: f }))).catch(() => { demandees.current.delete(id); lireToutes(); });
  }, [lireToutes]);
  useEffect(() => { if (repos) lireToutes(); }, [repos, lireToutes]);
  // Textes des sources (fiche, terrain) : jamais cités par Home ; lus pour un autre écran, ou une fois la page au repos (P11-PERF-POS).
  const [sourcesLues, setSourcesLues] = useState(/** @type {Record<string, { texte: string, url: string | null }> | null} */ (null)), sourcesDemandees = useRef(false);
  useEffect(() => {
    if (sourcesDemandees.current || ((nav.page === "home" || estBateau(nav.page)) && !repos)) return;
    sourcesDemandees.current = true; fetch("sources.json").then((r) => r.json()).then(setSourcesLues).catch(() => { sourcesDemandees.current = false; });
  }, [nav.page, repos]);
  /** Fiche complète d'un spot : lue à part, ou celle d'un spot ajouté par la personne ; null tant qu'elle n'est pas là. @param {string | null | undefined} id */
  const ficheComplete = useCallback((id) => (!id ? null : completes[id] ?? donnees?.spots.find((x) => x.spot.id === id && x.perso)?.fiche ?? (avance?.id === id ? avance.spots[0]?.fiche : null) ?? null), [completes, donnees, avance]);

  // Connaissances sourcées (MET-05, MAP-09) : lues à l'ouverture de la Météo ou de la Carte seulement.
  useEffect(() => {
    if (connaissances || (nav.page !== "meteo" && nav.page !== "carte")) return;
    fetch("connaissances.json").then((r) => r.json()).then(setConnaissances).catch(() => null);
  }, [nav.page, connaissances]);

  // Position → trajets estimés tout de suite, puis IGN ; météo des spots proches (≤ 90 min estimées).
  useEffect(() => {
    if (!pos || !donnees || !M) return;
    const ctrl = new AbortController();
    const est = M.trajetsEstimes(donnees.spots, pos);
    setTrajets(est); setMeteo(null); essai.current = { at: Date.now(), reseau };
    const proches = donnees.spots.filter(({ spot }) => (est[spot.id]?.minutes ?? Infinity) <= CANDIDATS_MIN).map(({ spot }) => spot);
    cache.current.pret.then(() => M.meteoDesSpots(proches, { fetch: (u, i) => fetch(u, i), maintenantMs: Date.now(), cache: cache.current, signal: ctrl.signal })).then((m) => { if (!ctrl.signal.aborted) { essai.current = { at: quotaJusqua(m), reseau }; setMeteo(m); } });
    setAnnonce(`Position : ${pos.label}. Liste mise à jour.`);
    return () => ctrl.abort();
  }, [pos, donnees, M]); // eslint-disable-line react-hooks/exhaustive-deps
  // Temps de route IGN : à chaque position, et de nouveau au retour du réseau s'ils n'ont pas abouti (AC-P13-02, CT-08).
  // Seuls les itinéraires manquants sont redemandés : trois essais au plus par position et par retour du réseau, à 5 minutes d'écart.
  const routes = useRef(/** @type {{ pos: any, donnees: any, ctrl: AbortController, at: number, reseau: number, essais: number, fini: boolean, restent: Set<string> | null, paquet: Record<string, any>, minuteur: any } | null} */ (null));
  useEffect(() => {
    const r = routes.current, meme = !!r && r.pos === pos && r.donnees === donnees;
    if (r && !meme) { r.ctrl.abort(); routes.current = null; }
    // Écran BATEAU (P12-D06, T-RTE-03) : aucun appel à l'IGN, ni seuil routier ; les temps de route du BORD attendent le retour au BORD.
    if (estBateau(nav.page) || !pos || !donnees || !M || !enLigne || (meme && (r.fini || (r.reseau === reseau && (r.essais >= 3 || Date.now() - r.at < 5 * 6e4 - 5000))))) return;
    if (meme) r.ctrl.abort();
    const n = { pos, donnees, ctrl: new AbortController(), at: Date.now(), reseau, essais: meme && r.reseau === reseau ? r.essais + 1 : 1, fini: false, restent: meme ? r.restent : null, paquet: /** @type {Record<string, any>} */ ({}), minuteur: /** @type {any} */ (0) }; routes.current = n; // `paquet` : temps reçus pas encore affichés, propres à cette demande
    M.trajetsIgn(n.restent ? donnees.spots.filter((x) => n.restent?.has(x.spot.id)) : donnees.spots, pos, { fetch: (u, i) => fetch(u, i), signal: n.ctrl.signal, maintenantMs: Date.now(),
      // Réponses reçues à quelques millisecondes d'écart : regroupées, l'écran est refait une fois par paquet (T-PERF-04) ; aucune n'est perdue.
      surTrajet: (id, t) => { if (n.ctrl.signal.aborted) return; n.paquet[id] = t; if (!n.minuteur) n.minuteur = setTimeout(() => { n.minuteur = 0; const l = n.paquet; n.paquet = {}; if (!n.ctrl.signal.aborted) startTransition(() => setTrajets((x) => ({ ...x, ...l }))); }, PAQUET_MS); } })
      .then((x) => { if (x.ok && !n.ctrl.signal.aborted) { n.restent = new Set(x.manquants); n.fini = n.restent.size === 0; } });
  }, [pos, donnees, M, enLigne, maintenant, reseau, nav.page]);
  useEffect(() => () => { routes.current?.ctrl.abort(); routes.current = null; }, []);
  // Météo relue dès qu'un spot n'en a pas ou que la sienne a plus d'une heure, et au retour du réseau (OFF-03, AC-P13-01, CT-07, CT-08) : l'écran
  // garde les valeurs d'avant, avec leur âge, jusqu'à la réponse. Un essai toutes les 5 minutes au plus ; quota atteint : une heure (06 § 3).
  useEffect(() => {
    if (!meteo || !donnees || !M || !enLigne) return;
    const ids = new Set(Object.keys(meteo.series)), perime = [...ids].some((id) => aRelire(meteo.infos[id], maintenant));
    if (!perime || (essai.current.reseau === reseau && Date.now() - essai.current.at < 5 * 6e4 - 5000)) return;
    essai.current = { at: Date.now(), reseau };
    M.meteoDesSpots(donnees.spots.map((x) => x.spot).filter((sp) => ids.has(sp.id)), { fetch: (u, i) => fetch(u, i), maintenantMs: Date.now(), cache: cache.current, margeMs: 10 * 6e4 }).then((r) => {
      essai.current = { at: quotaJusqua(r), reseau }; setMeteo((x) => fusionner(x, r)); setMaintenant(Date.now()); });
  }, [meteo, donnees, M, enLigne, maintenant, reseau]);
  // Fiche ouverte sans position (adresse partagée, page rechargée) : le spot est montré quand même, sans temps de route (01 § 3, CT-15).
  // Fiche d'un spot lointain, sans météo encore : elle est demandée à l'ouverture.
  const idLoin = pos && meteo && nav.page === "spot" && nav.arg && !(nav.arg in meteo.series) ? nav.arg : null;
  useEffect(() => {
    const sp = idLoin && enLigne && donnees?.spots.find((x) => x.spot.id === idLoin)?.spot; if (!sp || !M) return;
    M.meteoDesSpots([sp], { fetch: (u, i) => fetch(u, i), maintenantMs: Date.now(), cache: cache.current }).then((r) => setMeteo((x) => fusionner(x, r)));
  }, [idLoin, enLigne, donnees, M]);
  const [seul, setSeul] = useState(/** @type {{ id: string, meteo: any } | null} */ (null)), idSeul = !pos && nav.page === "spot" ? nav.arg : null;
  const perimeSeul = seul && seul.id === idSeul && aRelire(seul.meteo.infos[seul.id], maintenant) ? Math.floor(maintenant / 3e5) : 0; // relue après une heure, puis toutes les 5 minutes (CT-07)
  useEffect(() => {
    const sp = idSeul && deFiche?.spots.find((x) => x.spot.id === idSeul)?.spot; if (!sp || !M) return undefined;
    let fini = false; cache.current.pret.then(() => M.meteoDesSpots([sp], { fetch: (u, i) => fetch(u, i), maintenantMs: Date.now(), cache: cache.current })).then((m) => { if (!fini) { setSeul({ id: sp.id, meteo: m }); setAvance((x) => x && { ...x, fini: true }); } });
    return () => { fini = true; };
  }, [idSeul, deFiche, M, enLigne, perimeSeul]);

  // Nom de la commune d'une position du téléphone ou d'une épingle (UX-V3 § 5, point 2) : change le libellé, jamais le calcul.
  const [commune, setCommune] = useState(/** @type {{ pos: any, nom: string } | null} */ (null));
  // Un nom déjà trouvé pour la même position arrondie à 100 m est repris sans redemander (position prise à l'ouverture, puis « Me géolocaliser »).
  const nomsConnus = useRef(/** @type {Map<string, string>} */ (new Map()));
  useEffect(() => {
    if (!pos || !sansNom(pos) || estBateau(nav.page)) return undefined; // aucun géocodage IGN depuis l'écran BATEAU (P12-D06)
    const k = `${pos.source}:${cleCache(pos)}`, connu = nomsConnus.current.get(k);
    if (connu) { setCommune({ pos, nom: connu }); return undefined; }
    if (!enLigne) return undefined;
    const ctrl = new AbortController();
    communeDe(pos, { fetch: (u, i) => fetch(u, i), signal: ctrl.signal }).then((nom) => { if (nom && !ctrl.signal.aborted) { nomsConnus.current.set(k, nom); setCommune({ pos, nom }); garderPosition({ ...pos, label: nommerPosition(pos, nom) }); } });
    return () => ctrl.abort();
  }, [pos, enLigne, nav.page]);
  // Nom déjà connu pour la même position arrondie : montré tout de suite, sans repasser par « Ma position » (aucun clignement).
  const posVue = useMemo(() => {
    const nom = pos && commune?.pos === pos ? commune.nom : pos && sansNom(pos) ? nomsConnus.current.get(`${pos.source}:${cleCache(pos)}`) : null;
    return pos && nom ? { ...pos, label: nommerPosition(pos, nom), cle: pos.label } : pos;
  }, [pos, commune]);

  // Vigilance Météo-France (PF-23) : relais lu au plus une fois par heure ; sans relais ou en échec, « non lue » partout.
  useEffect(() => {
    let fini = false;
    lireVigilance({ fetch: (u, i) => fetch(u, i), maintenantMs: maintenant, cache: cacheVigilance.current })
      .then((r) => { if (!fini) setVigilance(r.ok ? r.value : null); });
    return () => { fini = true; };
  }, [maintenant]);

  // Carte dézoomée (Félix, 11 déc. 2026) : météo des spots de la vue qui n'en ont pas encore, 50 au plus par demande.
  const enCours = useRef(/** @type {Set<string>} */ (new Set()));
  const surVue = useCallback((/** @type {{ sud: number, nord: number, ouest: number, est: number }} */ b) => {
    if (!donnees || !M || !meteo || !navigator.onLine) return;
    const manquants = donnees.spots.map((x) => x.spot).filter((sp) => sp.lat >= b.sud && sp.lat <= b.nord && sp.lon >= b.ouest && sp.lon <= b.est
      && !(sp.id in meteo.series) && !enCours.current.has(sp.id)).slice(0, 50);
    if (!manquants.length) return;
    for (const sp of manquants) enCours.current.add(sp.id);
    M.meteoDesSpots(manquants, { fetch: (u, i) => fetch(u, i), maintenantMs: Date.now(), cache: cache.current }).then((r) => {
      setMeteo((x) => fusionner(x, r));
    }).finally(() => { for (const sp of manquants) enCours.current.delete(sp.id); });
  }, [donnees, M, meteo]);
  // Spot que l'itinéraire IGN fait entrer à 1 h de route ou moins, au-delà de l'estimation : sa météo est demandée aussi, sinon Home le montrerait sans
  // son danger (SEC-01). Les réponses arrivent une à une : on attend qu'elles se posent ; un essai toutes les 5 minutes par spot.
  const entres = useRef(/** @type {Map<string, number>} */ (new Map()));
  useEffect(() => {
    if (!donnees || !M || !meteo || !enLigne) return undefined;
    const l = donnees.spots.map((x) => x.spot).filter((sp) => (trajets[sp.id]?.minutes ?? Infinity) <= 60 && !(sp.id in meteo.series) && !enCours.current.has(sp.id) && Date.now() - (entres.current.get(sp.id) ?? 0) > 5 * 6e4).slice(0, 50);
    if (!l.length) return undefined;
    const i = setTimeout(() => { for (const sp of l) { enCours.current.add(sp.id); entres.current.set(sp.id, Date.now()); }
      M.meteoDesSpots(l, { fetch: (u, o) => fetch(u, o), maintenantMs: Date.now(), cache: cache.current }).then((r) => setMeteo((x) => fusionner(x, r))).finally(() => { for (const sp of l) enCours.current.delete(sp.id); }); }, 1500);
    return () => clearTimeout(i);
  }, [donnees, M, meteo, trajets, enLigne]);

  // Adresse « #carte=<inconnu> » : corrigée dès que les fiches sont lues, même sans position (01 § 3, CT-51).
  useEffect(() => { if (nav.page === "carte" && nav.arg && donnees && !donnees.spots.some((x) => x.spot.id === nav.arg)) setChoisi(null); }, [nav, donnees]); // eslint-disable-line react-hooks/exhaustive-deps
  const page = nav.page;
  // Nom saisi dans Profil : porté par les sorties de l'appareil, une fois la saisie finie.
  useEffect(() => {
    if (!journal || !reglages.pecheur.trim() || reglages.pecheur.trim() === journal.pecheur.nom) return undefined;
    const i = setTimeout(() => agir((e) => signer(e, reglages.pecheur.trim()), ""), 800); return () => clearTimeout(i);
  }, [reglages.pecheur, journal, agir]);
  const ajustements = useMemo(() => (journal ? J.ajustements(journal) : {}), [journal]);
  const aujourdhui = jourParis(maintenant);
  // Marées calculées par petites tranches avant la journée : l'écran reste réactif (T-PERF-04, K-22).
  const [finie, setFinie] = useState(false); // plus aucun créneau aujourd'hui : Home montre ceux de demain
  const [marees, setMarees] = useState(/** @type {Record<string, boolean>} */ ({})), datesVoulues = pos && donnees ? (jour === "semaine" ? Array.from({ length: 7 }, (_, k) => jourPlus(aujourdhui, k)) : [jourPlus(aujourdhui, jour === "demain" ? 1 : 0), ...(finie ? [jourPlus(aujourdhui, 1)] : [])]).filter((d) => !marees[d]).join() : "";
  useEffect(() => {
    if (!datesVoulues || !donnees || !M) return undefined;
    const R = donnees.registre, ports = [...new Set(donnees.spots.map((x) => M.portDe(x.spot, R)?.cle).filter(Boolean))], jours = datesVoulues.split(",");
    const voisins = [...new Set(jours.flatMap((d) => [jourPlus(d, -1), d, jourPlus(d, 1)]))]; // la veille et le lendemain : un créneau passe minuit, l'étale voisine compte (creneaux.js)
    const file = [...voisins.flatMap((d) => ports.map((p) => () => { M.mareeDuPort(d, String(p), R); })), ...jours.flatMap((d) => donnees.spots.map((x) => () => { M.creneauxGardes(x.spot, d, R); }))]; // les créneaux ensuite : ils lisent ces marées
    let i = 0, t = /** @type {any} */ (0);
    const tranche = () => { const fin = performance.now() + 12; while (i < file.length && performance.now() < fin) { file[i](); i++; } if (i < file.length) t = setTimeout(tranche, 0); else setMarees((m) => ({ ...m, ...Object.fromEntries(jours.map((d) => [d, true])) })); };
    t = setTimeout(tranche, 0); return () => clearTimeout(t);
  }, [datesVoulues, donnees, M]);
  const decal = jour === "demain" ? 1 : jour === "semaine" && page !== "home" ? rang : 0; // jours entre aujourd'hui et le jour noté, le même de Home à la fiche (CT-04)
  const jourNote = jourPlus(aujourdhui, decal), quand = quandDe(jourNote, aujourdhui);
  // Home, aujourd'hui : seulement les créneaux en cours ou à venir (Félix, 17 déc. 2026, 13 h 47) ; la Carte, la Météo et la fiche gardent la journée entière.
  const depuisMs = page === "home" && decal === 0 ? maintenant : null;
  const entrees = useMemo(() => {
    if (!pos || !donnees || !meteo || !marees[jourNote]) return null;
    return /** @type {Parameters<Moteur["journeeBord"]>[0]} */ ({ spots: donnees.spots.map((x) => x.spot), dateISO: jourNote, joursAvant: decal, registre: donnees.registre, series: meteo.series,
      trajets, maintenantMs: maintenant, vigilanceDe: (spot, c) => vigilanceCreneau(vigilance, spot, maintenant, c), quand, ajustements, depuisMs, garde: { vigilance } });
  }, [pos, donnees, meteo, trajets, maintenant, vigilance, decal, jourNote, quand, ajustements, marees, depuisMs]);
  // Journée préparée par tranches de 12 ms, spot par spot, hors de l'affichage (T-PERF-04) : mêmes entrées, même moteur, même résultat. Pendant
  // la préparation, l'écran garde la journée précédente du même jour (données reçues un peu plus tôt, jamais un autre jour) ; sans elle, « calcul ».
  const [preparee, setPreparee] = useState(/** @type {{ e: Parameters<Moteur["journeeBord"]>[0], pos: any, j: ReturnType<Moteur["journeeBord"]> } | null} */ (null));
  // Une seule préparation à la fois : des entrées nouvelles (un temps de route reçu) la font reprendre au début, sans l'abandonner ; les spots déjà
  // évalués avec les mêmes entrées sont repris de la mémoire (evaluerSpot), seuls les autres sont recalculés.
  const cible = useRef(/** @type {{ e: Parameters<Moteur["journeeBord"]>[0], pos: any } | null} */ (null)), prepEnCours = useRef(false);
  // Erreur du moteur pendant la préparation : la journée est retirée et l'erreur rendue à la barrière (CT-112), jamais perdue dans un minuteur.
  const [echecMoteur, setEchecMoteur] = useState(/** @type {{ e: unknown } | null} */ (null));
  useEffect(() => {
    cible.current = entrees ? { e: entrees, pos } : null;
    if (!entrees || !M || prepEnCours.current) return;
    prepEnCours.current = true;
    M.preparerParTranches({ cible: () => cible.current, publier: (fait, j) => startTransition(() => setPreparee({ ...fait, j })), finir: () => { prepEnCours.current = false; },
      echouer: (e) => { setPreparee(null); setEchecMoteur({ e }); } });
  }, [entrees]); // eslint-disable-line react-hooks/exhaustive-deps -- `pos` va avec les entrées
  // Pendant la préparation, l'ancienne journée ne reste que si la sécurité n'a pas pu changer (même vigilance, aucune prévision remplacée : CT-111).
  const journee = M ? M.journeeAffichable(preparee, entrees, pos) : null;
  useEffect(() => { setFinie(journee?.finie === true); }, [journee]);
  // Ce que l'écran attend quand la journée manque (« calcul en cours ») : écrit sur la page, lu par la sonde des essais (AC-P13-04, instable en CI).
  const manque = journee ? "" : [!pos && "position", !donnees && "fiches", !M && "moteur", !meteo && "meteo", !!pos && !!donnees && !marees[jourNote] && "marees",
    !!entrees && !preparee && "preparation", !!entrees && !!preparee && "preparation-autre-entree", !!entrees && !prepEnCours.current && "preparation-arretee"].filter(Boolean).join(" ");
  useEffect(() => { document.documentElement.setAttribute("data-attente", manque); }, [manque]);
  // À la fin d'un créneau, Home est refaite tout de suite, sans attendre le rafraîchissement des 5 minutes.
  useEffect(() => { const d = (journee?.finSuivanteMs ?? Infinity) - Date.now(); if (!(d < 5 * 6e4)) return undefined; const id = setTimeout(() => setMaintenant(Date.now()), Math.max(500, d + 500)); return () => clearTimeout(id); }, [journee]);
  const jourSuivant = jourPlus(aujourdhui, 1), suite = useMemo(() => {
    if (!journee?.finie || !pos || !donnees || !M || !meteo || !marees[jourSuivant]) return null;
    return M.journeeBord({ spots: donnees.spots.map((x) => x.spot), dateISO: jourSuivant, joursAvant: 1, registre: donnees.registre, series: meteo.series,
      trajets, maintenantMs: maintenant, vigilanceDe: (spot, c) => vigilanceCreneau(vigilance, spot, maintenant, c), quand: "demain", ajustements, garde: { vigilance } });
  }, [journee, pos, donnees, M, meteo, trajets, maintenant, vigilance, jourSuivant, ajustements, marees]);
  // « 7 jours » (C-04) : une journée par jour couvert par la prévision reçue ; au-delà, « prévision non disponible ».
  const semaine = useMemo(() => {
    if (jour !== "semaine" || !pos || !donnees || !M || !meteo || datesVoulues) return null;
    const fin = Math.max(0, ...Object.values(meteo.series).filter(Boolean).map((x) => x.t[x.t.length - 1] ?? 0)) * 1000;
    return Array.from({ length: 7 }, (_, k) => {
      const date = jourPlus(jourParis(maintenant), k);
      const couvert = fin >= Date.parse(`${date}T20:00:00Z`);
      return { date, libelle: k === 0 ? "Aujourd'hui" : k === 1 ? "Demain" : dateLongue(date), journee: couvert ? M.journeeBord({ spots: donnees.spots.map((x) => x.spot), dateISO: date, joursAvant: k, registre: donnees.registre,
        series: meteo.series, trajets, maintenantMs: maintenant, vigilanceDe: (spot, c) => vigilanceCreneau(vigilance, spot, maintenant, c), ajustements, depuisMs: k === 0 ? maintenant : null, garde: { vigilance } }) : null };
    });
  }, [jour, pos, donnees, M, meteo, trajets, maintenant, vigilance, ajustements, datesVoulues]);

  const infoMeteo = useMemo(() => {
    // Âges différents d'un spot à l'autre : le plus ancien est écrit, jamais le plus flatteur.
    const i = meteo ? Object.values(meteo.infos).filter(Boolean).reduce((a, x) => (!a || x.recupereLe < a.recupereLe ? x : a), null) : null;
    return i ? `${i.source}, ${A.age(Math.max(0, maintenant - i.recupereLe) / 6e4)}` : meteo ? "indisponible : sécurité « à vérifier »" : null;
  }, [meteo, maintenant]);

  // Hors ligne signalé en permanence (AC-P13-01, AC-P13-04, PT9-14) : sur chaque écran, avec l'heure des dernières données
  // reçues ; au-delà de 12 h, le moteur met la sécurité « à vérifier » (âge de la prévision, PT9-01, T-MOT-17).
  const derniereDonnee = useMemo(() => {
    const t = meteo ? Object.values(meteo.infos).filter(Boolean).flatMap((i) => [i.recupereLe, i.marineLe]).filter((x) => typeof x === "number") : [];
    return t.length ? Math.min(...t) : null;
  }, [meteo]);
  // Hauteur du bandeau : l'en-tête, la bande de Home et la carte se placent dessous (CT-13).
  const observe = useRef(/** @type {ResizeObserver | null} */ (null));
  const mesurerBandeau = useCallback((/** @type {HTMLElement | null} */ el) => {
    observe.current?.disconnect(); const h = document.documentElement.style; if (!el) { h.removeProperty("--hl"); return; }
    observe.current = new ResizeObserver(() => h.setProperty("--hl", `${el.offsetHeight}px`)); observe.current.observe(el);
  }, []);
  // Échec des fiches (P12-B11) : sous l'en-tête sur chaque écran du BORD ; sur Home, sous la marque et la bascule (revue R1).
  const bandeauEchec = echecFiches && !estBateau(page) ? (<p className="rule6 alerte6 echec-fiches-v3" role="alert"><Icon name="warn" size={16} /> <span>Fiches des spots ou calcul des notes non lus ({enLigne ? "réseau interrompu, ou nouvelle version publiée entre-temps" : "réseau coupé"}) : aucune note n'est montrée ; recharge la page. <button className="btn small" onClick={() => location.reload()}>Recharger</button></span></p>) : null;
  const horsLigne = !enLigne && (
    <p className="horsligne6" role="status" ref={mesurerBandeau}><Icon name="offline" size={16} /> <span>Hors ligne : {derniereDonnee != null
      ? <>données de <span className="num">{A.heure(derniereDonnee)}</span>{maintenant - derniereDonnee > 12 * 3.6e6 ? " (plus de 12 h : sécurité « à vérifier »)" : ""}</>
      : "aucune donnée météo reçue"} ; carte et météo ont besoin du réseau.</span></p>);

  // Mode de la position, dissocié de la position elle-même (Félix, 27 déc. 2026 : « les parties manuelles et automatiques ne sont pas
  // dissociées ») : « Automatique » relit le téléphone à chaque ouverture ; « Manuelle » ne le lit jamais d'office. Gardé sur l'appareil.
  const [modePos, setModePosEtat] = useState(lireModePosition);
  const lecture = useRef(0);
  const setModePos = useCallback((/** @type {"auto" | "manuel"} */ m) => { setModePosEtat(m); ecrireModePosition(m); }, []);
  // `ouverture` : demande faite par l'application à l'ouverture ; « relecture » : autorisation déjà donnée, aucune fenêtre du système, donc
  // aucun état « demande d'autorisation » affiché. Dans les deux cas, un refus n'ouvre rien (aucune insistance, AC-P14-01) et une position
  // choisie entre-temps à la main n'est jamais remplacée. Un toucher (« Automatique », « Me géolocaliser ») passe en mode automatique.
  const demanderAppareil = useCallback((/** @type {unknown} */ ouverture) => {
    if (!("geolocation" in navigator)) { setPermission("unavailable"); return; }
    const seul = ouverture === "ouverture" || ouverture === "relecture";
    if (!seul) setModePos("auto");
    if (ouverture !== "relecture") setAttente(true);
    const n = ++lecture.current; // une lecture plus récente l'emporte : l'affinage d'une ancienne ne la remplace jamais
    lirePositionAppareil(navigator.geolocation, (p) => {
      const P = positionAppareil(p.coords, Date.now(), p.coords.accuracy > 1000 ? "Ma position (approximative)" : "Ma position");
      // Accordée à la demande de l'ouverture, même « une seule fois » : mode Automatique, redemandée à chaque ouverture (Félix, 29 déc. 2026, 11 h 03, CT-114).
      // Sauf si « Manuelle » a été choisi pendant que la fenêtre du système était ouverte : ce choix reste (décision du 27 déc. ; relecture de CT-114).
      if (ouverture === "ouverture" && lireModePosition() !== "manuel") setModePos("auto");
      setAttente(false); setPermission("granted"); if (P) setPos((x) => (seul && x ? x : P)); if (!seul) setFeuille(false);
    }, (p) => { // position plus précise reçue ensuite : remplace seulement une position du téléphone encore affichée
      const P = positionAppareil(p.coords, Date.now(), p.coords.accuracy > 1000 ? "Ma position (approximative)" : "Ma position");
      if (P && n === lecture.current) setPos((x) => (x && x.source === "DEVICE" ? P : x));
    }, (e) => { setAttente(false); setPermission(e.code === 1 ? "denied" : "unavailable"); if (!seul) setFeuille(true); });
  }, [setModePos]);
  // Position du téléphone à l'ouverture (AC-P14-01 ; 06 § 5 ; Félix, 26 et 27 déc. 2026) : mode manuel, jamais lue d'office ; autorisation
  // déjà donnée, relue sans rien demander ; mode automatique choisi, ou accordée à la demande de l'ouverture (même
  // « une seule fois », CT-114), demandée à chaque ouverture ; mode jamais choisi et jamais accordée, demandée une seule fois sur l'appareil ; refusée, plus rien n'est demandé. Jamais stockée (POS-04) : seuls le mode et le fait de l'avoir demandée le sont.
  // Une position choisie à la main et gardée par l'onglet (retour du mode Offshore) reste celle-là.
  useEffect(() => {
    if (pos || !("geolocation" in navigator) || modePos === "manuel") return;
    let deja = false; try { deja = localStorage.getItem(CLE_DEMANDE) === "1"; } catch { /* stockage fermé : demandée comme la première fois */ }
    const demander = (/** @type {string} */ etat) => {
      if (etat === "denied") { setPermission("denied"); return; }
      if (etat !== "granted" && deja && modePos !== "auto") return;
      try { localStorage.setItem(CLE_DEMANDE, "1"); } catch { /* rien */ }
      demanderAppareil(etat === "granted" ? "relecture" : "ouverture");
    };
    if (!navigator.permissions?.query) { demander("prompt"); return; }
    navigator.permissions.query({ name: "geolocation" }).then((p) => demander(p.state), () => demander("prompt"));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const choisir = useCallback((/** @type {{ lat: number, lon: number, label: string }} */ l) => { const P = positionManuelle(l, Date.now(), permission); if (P) { setModePos("manuel"); garderPosition(P); setPos(P); setFeuille(false); } }, [permission, setModePos]);
  const aller = useCallback((/** @type {string} */ page, /** @type {string | null} */ arg) => { location.hash = page === "spot" ? `spot=${encodeURIComponent(String(arg))}` : page; }, []);
  // Spot choisi sur la carte : gardé dans l'adresse (#carte=<id>) pour le retour depuis la fiche.
  const setChoisi = useCallback((/** @type {string | null} */ id) => { setChoisiEtat(id); history.replaceState(null, "", id ? `#carte=${encodeURIComponent(id)}` : "#carte"); }, []);
  const cibleDe = useCallback((/** @type {string} */ id) => { const x = donnees?.spots.find((d) => d.spot.id === id); return x ? x.acces ?? { lat: x.spot.lat, lon: x.spot.lon } : null; }, [donnees]);

  // Départ d'une sortie (P7) : la note affichée et les valeurs prévues de l'heure sont figées maintenant (JRN-06).
  const figer = useCallback((/** @type {string} */ spotId, /** @type {any} */ serie, /** @type {any} */ info, /** @type {number} */ ms, /** @type {"depart" | "archive"} */ origine) => {
    const spot = donnees?.spots.find((x) => x.spot.id === spotId)?.spot;
    if (!spot || !donnees || !M) return { instantane: null, prevues: null };
    const jourS = M.jourHeure(ms).jour, j = M.journeeBord({ spots: [spot], dateISO: jourS, registre: donnees.registre, series: { [spotId]: serie }, trajets: { [spotId]: trajets[spotId] ?? null }, maintenantMs: ms, vigilanceDe: M.vigilanceFigee(vigilance, origine, ms), ajustements: origine === "depart" ? ajustements : {} });
    const v = [...j.top, ...j.aVerifier, ...j.nonRecommandes, ...j.exclus][0], f = v?.retenu?.ev.favorabilite, nombre = v?.fav.niveau === "nombre";
    return { instantane: v ? { favorabiliteAffichee: v.fav.nombre, favorabiliteModele: nombre ? f?.valeur ?? null : null, publication: v.fav.niveau, confiance: v.confiance.nombre, versionModele: J.VERSION_MODELE, versionAjustement: v.ajustement?.applique ? journal?.versionsAjustement.filter((x) => x.spotId === spotId).length ?? null : null, creneau: v.retenu?.creneau ?? null, origine } : null,
      prevues: M.prevuesAu({ serie, info, maree: M.mareeDuJour({ spot, registre: donnees.registre, jour: jourS, creneaux: [] }), ms }) };
  }, [donnees, M, trajets, vigilance, ajustements, journal]);
  const demarrerSortie = useCallback((/** @type {string | null} */ spotId) => {
    const ms = Date.now(), x = spotId ? figer(spotId, meteo?.series?.[spotId] ?? null, meteo?.infos?.[spotId] ?? null, ms, "depart") : { instantane: null, prevues: null };
    agir((e, t) => J.demarrer(e, { spotId, zone: donnees?.spots.find((q) => q.spot.id === spotId)?.spot.nom ?? "Autre endroit", ...x }, t), "Sortie démarrée, enregistrée sur cet appareil.").then((ok) => { if (ok) location.hash = "journal"; });
  }, [figer, meteo, agir, donnees]);
  const sortiePassee = useCallback(async (/** @type {string} */ spotId, /** @type {number} */ ms) => {
    const spot = donnees?.spots.find((x) => x.spot.id === spotId)?.spot; if (!spot || !M || !navigator.onLine) return null;
    const r = await lireArchive(spot, M.jourHeure(ms).jour, { fetch: (u, i) => fetch(u, i) }).catch(() => null); if (!r) return null;
    const serie = M.serieOpenMeteo({ principal: r.principal ?? {}, second: r.second, marine: r.marine, poste: { lat: spot.lat, lon: spot.lon }, recupereLe: ms });
    return figer(spotId, serie, { source: r.source, recupereLe: ms }, ms, "archive");
  }, [donnees, M, figer]);

  // Changement de jour annoncé (T-ACC-06), une fois la journée recalculée.
  const jourDit = useRef(jour);
  useEffect(() => { if (jourDit.current !== jour) { jourDit.current = jour; setAnnonce(`Jour : ${{ aujourdhui: "Aujourd'hui", demain: "Demain", semaine: "7 jours" }[jour]}. Liste mise à jour.`); } }, [jour]);
  // Feuille fermée : le clavier revient au bouton qui l'a ouverte (WCAG 2.4.3).
  const ouvreur = useRef(/** @type {HTMLElement | null} */ (null));
  useEffect(() => { if (feuille) { ouvreur.current = /** @type {HTMLElement | null} */ (document.activeElement); return; } const o = ouvreur.current; ouvreur.current = null; if (o) (o.isConnected ? o : /** @type {HTMLElement | null} */ (document.querySelector(".place6-f")))?.focus({ preventScroll: true }); }, [feuille]);
  const majA = useMemo(() => A.heure(Date.now()), [journee]); // eslint-disable-line react-hooks/exhaustive-deps
  const posEtat = etatPosition({ position: posVue, permission, premierLancement: attente && !pos, maintenantMs: maintenant, enLigne, aucunSpot: !!journee && journee.top.length + journee.aVerifier.length + journee.documentes.length + journee.termines.length === 0 });
  const journeeSeule = useMemo(() => {
    const sp = seul && seul.id === idSeul ? deFiche?.spots.find((x) => x.spot.id === seul.id)?.spot : null; if (!sp || !deFiche || !seul || !M) return null;
    return M.journeeBord({ spots: [sp], dateISO: jourNote, joursAvant: decal, registre: deFiche.registre, series: seul.meteo.series, trajets: {}, maintenantMs: maintenant, vigilanceDe: (spot, c) => vigilanceCreneau(vigilance, spot, maintenant, c), quand, ajustements });
  }, [seul, idSeul, deFiche, M, jourNote, decal, maintenant, vigilance, quand, ajustements]);
  const tous = journee ? [...journee.top, ...journee.documentes, ...journee.aVerifier, ...journee.nonRecommandes, ...journee.exclus] : [];
  const vue = nav.page === "spot" ? (journee ? tous : journeeSeule ? [...journeeSeule.aVerifier, ...journeeSeule.nonRecommandes, ...journeeSeule.exclus, ...journeeSeule.top] : []).find((v) => v.id === nav.arg) ?? null : null;
  const inconnuSpot = nav.page === "spot" && !!donnees && !donnees.spots.some((x) => x.spot.id === nav.arg);
  const meteoVue = journee ? meteo : seul && seul.id === idSeul ? seul.meteo : null;
  const fiche = nav.page === "spot" ? ficheComplete(nav.arg) : null;
  // Écrans qui montrent une fiche : celle-ci est demandée (spot, comparaison, spot choisi sur la Carte) ; le Grammage les lit toutes.
  const aComparer = page === "comparer" ? String(nav.arg ?? "").split(",") : [];
  useEffect(() => { if (page === "spot") vouloirFiche(nav.arg); else if (page === "carte") vouloirFiche(choisi); else if (page === "grammage") lireToutes(); for (const id of aComparer) vouloirFiche(id); }, [page, nav.arg, choisi, aComparer.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  // Alternatives (02 § 6) : les deux premiers spots vérifiés autres que celui-ci, sinon les deux mieux notés à vérifier.
  const alternatives = vue && journee ? [...journee.top, ...journee.documentes, ...journee.aVerifier].filter((x) => x.id !== vue.id).slice(0, 2) : [];

  const champ = <Champ pos={posVue} ouvrirPosition={() => setFeuille(true)} />;
  // Météo : l'élément est gardé tant que rien de ce qu'il lit ne change ; un temps de route reçu (la journée affichée restant celle préparée) ne la fait
  // pas refaire (T-PERF-04). Liste complète de ce qu'il lit : ci-dessous.
  const ecranMeteo = useMemo(() => (page !== "meteo" ? null : <Meteo journee={journee} meteo={meteo} pos={pos} enLigne={enLigne} maintenant={maintenant} jour={jour} setJour={setJour} rang={rang} setRang={setRang} heure={heure} setHeure={setHeure}
    aller={aller} ouvrirPosition={() => setFeuille(true)} cibleDe={cibleDe} Champ={<Champ pos={posVue} ouvrirPosition={() => setFeuille(true)} />} surVue={surVue} spots={donnees?.spots ?? []} registre={donnees?.registre ?? null} connaissances={connaissances} vigilancePour={(/** @type {any} */ v) => vigilanceDe(vigilance, v, maintenant, jourNote)} vigilance={vigilance} />),
    [page, journee, meteo, pos, enLigne, maintenant, jour, rang, heure, aller, cibleDe, posVue, surVue, donnees, connaissances, vigilance, jourNote]); // eslint-disable-line react-hooks/exhaustive-deps -- les autres sont des fonctions d'état, stables
  // Lieux proposés au Journal : les spots proches dans l'ordre du classement, puis les autres par nom.
  const proposes = tous.filter((v) => v.groupe !== "exclu"), dedans = new Set(proposes.map((v) => v.id));
  const lieux = page !== "journal" ? [] : [...proposes.map((v) => ({ id: v.id, nom: v.nom })), ...(donnees?.spots ?? []).map((x) => ({ id: x.spot.id, nom: x.spot.nom })).filter((x) => !dedans.has(x.id)).sort((a, b) => a.nom.localeCompare(b.nom, "fr"))];
  const nommer = (/** @type {string} */ nom) => { if (nom) setReglage("pecheur", nom); agir((e) => signer(e, nom), nom ? "Nom enregistré." : ""); };
  let corps;
  if (page === "spot") corps = <Fiche v={fiche ? vue : null} introuvable={inconnuSpot} fiche={fiche} spot={deFiche?.spots.find((x) => x.spot.id === nav.arg)?.spot ?? null} registre={deFiche?.registre ?? null} maintenant={maintenant} aujourdhui={aujourdhui} sansPosition={!pos} ouvrirPosition={() => setFeuille(true)} serie={meteoVue?.series?.[nav.arg] ?? null} info={meteoVue?.infos?.[nav.arg] ?? null} detail={meteoVue?.details?.[nav.arg] ?? null} photo={pickPhoto(PHOTOS, { usage: "hero", mode: "bord", ...(ordinateur ? { cadre: "large" } : {}), cle: String(nav.arg), spotNomme: true })?.id ?? null} jour={jourNote} vigilance={vue ? vigilanceDe(vigilance, vue, maintenant, jourNote) : null} sources={sourcesLues} alternatives={alternatives} apres={<ApresSorties etat={journal} v={vue} demarrer={demarrerSortie} enCours={journal ? J.enCours(journal) : null} />} retour={() => (history.length > 1 ? history.back() : aller("home", null))} />;
  else if (page === "comparer") {
    const [ia, ib] = String(nav.arg ?? "").split(",");
    const proches = journee ? [...journee.top, ...journee.documentes, ...journee.aVerifier] : [];
    // Réglementation et accès lus dans les fiches complètes : rien n'est montré avant elles (jamais « inconnue » le temps du chargement).
    corps = ![ia, ib].filter(Boolean).every((id) => ficheComplete(id)) ? <div className="screen" aria-busy="true"><p className="vh" role="status">Chargement de la comparaison…</p><div className="skel" style={{ height: 320 }} /></div> : <Comparaison quand={quand} sourceNotes={infoMeteo} majA={majA} serieDe={(/** @type {string} */ id) => meteo?.series?.[id] ?? null} ficheDe={ficheComplete} a={tous.find((x) => x.id === ia) ?? null} b={tous.find((x) => x.id === ib) ?? null} autres={proches.filter((x) => x.id !== ia)}
      choisirAutre={(id) => history.replaceState(null, "", `#comparer=${encodeURIComponent(`${ia},${id}`)}`) || setNav(lireAncre())} retour={() => (history.length > 1 ? history.back() : aller("home", null))} />;
  }
  else if (page === "carte") corps = <Carte journee={journee} pos={pos} enLigne={enLigne} sourceNotes={infoMeteo} vise={nav.arg} choisi={choisi} setChoisi={setChoisi} aller={aller} ouvrirPosition={() => setFeuille(true)} cibleDe={cibleDe} Champ={champ} surVue={surVue} journal={(/** @type {string} */ id) => J.auSpot(journal, id)} dessous={(/** @type {any} */ v) => v && ficheComplete(v.id) && <Terrain6 v={v} fiche={ficheComplete(v.id)} K={connaissances} sources={sourcesLues} serie={meteo?.series?.[v.id] ?? null} info={meteo?.infos?.[v.id] ?? null} jour={jourNote} />} jourDit={decal ? `Notes pour ${quand}${decal === 1 ? `, ${dateLongue(jourNote)}` : ""}.` : null} />;
  else if (page === "meteo") corps = ecranMeteo;
  else if (page === "journal") corps = <Journal etat={journal} erreur={journalErreur} dit={journalDit} agir={agir} spots={lieux} demarrer={demarrerSortie} passee={sortiePassee} enLigne={enLigne} nommer={nommer} reprises={reprise.reprises} illisibles={reprise.illisibles} ecartees={reprise.ecartees} recharger={rechargerJournal} />;
  else if (page === "ajouter") corps = <AjoutSpot pos={pos} enLigne={enLigne} garder={(/** @type {any} */ s) => agir((e) => ({ ...e, spots: [...e.spots, s] }), "").then((ok) => { if (ok) { setAnnonce(`${s.nom} : spot enregistré sur cet appareil.`); location.hash = pos ? `carte=${encodeURIComponent(s.id)}` : "profil"; } return ok; })} retour={() => (history.length > 1 ? history.back() : aller("profil", null))} />;
  else if (page === "bateau") corps = <Bateau />;
  else if (page === "bateau-meteo") corps = <MeteoBateau />;
  else if (page === "bateau-carte") corps = <CarteBateau />;
  else if (page === "zone") corps = <ZoneBateau key={String(nav.arg ?? "")} id={String(nav.arg ?? "")} />;
  else if (page === "grammage") corps = (journee ? [...journee.top, ...journee.documentes, ...journee.aVerifier] : []).some((v) => !ficheComplete(v.id)) ? <div className="screen" aria-busy="true"><p className="vh" role="status">Chargement du grammage…</p><div className="skel" style={{ height: 320 }} /></div> : <Grammage vues={journee ? [...journee.top, ...journee.documentes, ...journee.aVerifier] : []} fiches={Object.fromEntries((donnees?.spots ?? []).map((x) => [x.spot.id, ficheComplete(x.spot.id)]))} />;
  else if (page === "profil") corps = <Profil ordre={ordre} setOrdre={setOrdre} soleil={soleil} setSoleil={setSoleil} reglages={reglages} setReglage={setReglage} photos={PHOTOS.filter((p) => p.mode === "bord")}
    statistiques={<><Statistiques etat={journal} noms={Object.fromEntries((donnees?.spots ?? []).map((x) => [x.spot.id, x.spot.nom]))} /><MesSpots spots={journal?.spots ?? []} retirer={(/** @type {string} */ id) => agir((e) => J.retirerSpot(e, id), "")} /></>}
    apres={<><Ajustements etat={journal} noms={Object.fromEntries((donnees?.spots ?? []).map((x) => [x.spot.id, x.spot.nom]))} agir={agir} /><MesDonnees etat={journal} agir={agir} recharger={rechargerJournal} /></>} mode={estBateau(page) || modeApp === "bateau" ? "bateau" : "bord"} />;
  else corps = <Home echec={echecFiches} bandeau={bandeauEchec} etat={annonce} pos={posVue} vigilance={pos ? vigilanceDe(vigilance, pos, maintenant, jourNote) : null} posEtat={posEtat} journee={journee} suite={suite} semaine={semaine} choisirRang={setRang} jour={jour} setJour={setJour} chargement={!!pos && !meteo} infoMeteo={infoMeteo} ouvrirPosition={() => setFeuille(true)} aller={aller} photoChoisie={reglages.photo === "auto" ? null : reglages.photo} sortie={journal ? J.enCours(journal) : null} majA={majA} maintenant={maintenant} />;

  if (echecMoteur) throw echecMoteur.e; // barrière d'erreur de l'application (CT-112)
  // Mode de l'écran : BATEAU pour ses écrans, celui du moment pour Profil (commun), BORD pour les autres (BAT-08 : aucun mélange).
  const modeEcran = estBateau(page) || (page === "profil" && modeApp === "bateau") ? "bateau" : "bord";
  return (
    <div data-pret="" data-hors-ligne={enLigne ? undefined : ""} data-mise-a-jour={journee?.miseAJour ? "" : undefined} className={`app page-v3-${page}${page === "carte" ? " page-carte" : page === "meteo" ? " page-carte page-meteo" : page === "bateau-meteo" ? " page-carte page-mer" : page === "bateau-carte" ? " page-carte" : ""}`}>
      {horsLigne}
      {page !== "home" && page !== "bateau" && <EnTete brandSrc={brandSrc} mode={modeEcran} />}
      {majPrete && <p className="maj6" role="status">Nouvelle version prête. <button className="btn small" onClick={majPrete}>Recharger</button></p>}
      <main id="contenu">{page !== "home" && bandeauEchec}
        <Barriere cle={`${page}:${nav.arg ?? ""}`} revenir={() => { if (page === "home") location.reload(); else location.hash = modeEcran === "bateau" ? "bateau" : "home"; }}><Suspense fallback={<>{page === "bateau" && <HautOffshore jour="aujourdhui" setJour={rien} />}<div className="screen" aria-busy="true"><p className="vh" role="status">Chargement de l'écran…</p><div className="skel" style={{ height: 320 }} /></div></>}>{corps}</Suspense></Barriere></main>
      {page !== "spot" && page !== "comparer" && page !== "ajouter" && page !== "zone" && <Barre ordre={ordre} page={page} mode={modeEcran} />}
      {feuille && <Suspense fallback={null}><FeuillePosition fermer={() => setFeuille(false)} choisir={choisir} demanderAppareil={demanderAppareil} mode={modePos ?? (pos ? (pos.source === "DEVICE" ? "auto" : "manuel") : null)} enLigne={enLigne} pos={posVue} permission={permission} attente={attente} /></Suspense>}
      <p className="vh" role="status">{annonce}</p>
    </div>
  );
}

const el = document.getElementById("app");
garderPhotoCoquille(el); // CT-109 : la photo du haut de la coquille n'est jamais redemandée
if (el) createRoot(el).render(<Barriere cle="app" revenir={() => { history.replaceState(null, "", "#home"); location.reload(); }}><App /></Barriere>);
