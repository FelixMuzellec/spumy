// SPUMY V3 — application BORD (phase 10) : Home, fiche avec « Pourquoi ? », feuille de position. Données réelles :
// 98 fiches, moteur BORD V3, Open-Meteo, Géoplateforme IGN. Composants et classes du prototype 6.2 validé (V3-028),
// sur les jetons du Design System (src/design/v3) : aucun langage visuel parallèle. Chaque texte de score, de statut,
// d'unité ou de temps vient de la présentation unique (src/app/presentation). Le mode BATEAU reste l'application
// actuelle, inchangée : la carte « Offshore » y mène.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import catalogue from "../../../data/photos/catalogue.json";
import derives from "../../../data/photos/derives.json";
import { pickPhoto } from "../../design/ds/ambiance.js";
import { TIER_INK } from "../../design/v3/tokens.js";
import { lireFiche, serieOpenMeteo } from "../../bord/v3/index.js";
import { cacheMemoire, lireArchive } from "../../core/meteo/openmeteo.js";
import { lireVigilance, vigilanceDe } from "../../core/meteo/vigilance.js";
import { etatPosition, lireCoordonnees, positionAppareil, positionManuelle } from "../../core/position/position.js";
import * as A from "../presentation/index.js";
import { favorabiliteAffichee, journeeBord } from "./journee.js";
import { accesDe, chercherLieu, meteoDesSpots, trajetsEstimes, trajetsIgn } from "./services.js";
import { Icon } from "./icones.jsx";
import { Barre, EnTete, POLES, ecrireOrdre, lireAdresse, lireOrdre } from "./nav.jsx";
import { Carte } from "./carte.jsx";
import { AjoutSpot, MesSpots } from "./ajout-spot.jsx";
import { Epingle } from "./epingle.jsx";
import { ficheDe } from "./mes-spots.js";
import { Leurres, Terrain6 } from "./terrain.jsx";
import { Grammage, Profil } from "./ecrans.jsx";
import { mareeDuJour } from "./fiche-donnees.js";
import { Ajustements, ApresSorties, Journal, MesDonnees, Statistiques } from "./journal.jsx";
import * as J from "./journal.js";
import { charger, modifier } from "./journal-stock.js";
import { jourHeure, prevuesAu } from "./meteo-donnees.js";
import { Meteo } from "./meteo.jsx";
import { Comparaison, CourbeMaree, Indicateurs, MareeFiche, Pourquoi, Reglementation, Sources, Terrain } from "./fiche.jsx";

/* global PHOTO_BASE, BRAND_BASE, PHOTOS_DISPONIBLES */
const photoSrc = (/** @type {string} */ id, size = 1600) => `${typeof PHOTO_BASE === "string" ? PHOTO_BASE : "photos/"}${id}-${size}.webp`;
const brandSrc = (/** @type {string} */ f) => `${typeof BRAND_BASE === "string" ? BRAND_BASE : "brand/"}${f}`;
const CANDIDATS_MIN = 90; // météo demandée pour les spots à 90 min estimées au plus (budget d'appels, 06 § 3)
/**
 * Photo (T-PERF-07) : AVIF puis WebP en repli, tailles 720, 1 200 et 1 600 avec leurs largeurs réelles (derives.json) ;
 * le navigateur prend la plus petite qui couvre la largeur affichée × la densité de l'écran.
 * @param {{ id: string, sizes: string, lazy?: boolean }} p
 */
function Photo({ id, sizes, lazy }) {
  const d = /** @type {Record<string, { w: number }>} */ (/** @type {any} */ (derives.photos)[id] ?? {});
  const liste = (/** @type {string} */ ext) => [720, 1200, 1600].filter((t) => d[`${t}.${ext}`]).map((t) => `${photoSrc(id, t).replace(/\.webp$/, `.${ext}`)} ${d[`${t}.${ext}`].w}w`).join(", ");
  const avif = liste("avif"), webp = liste("webp");
  return (
    <picture>
      {avif && <source type="image/avif" srcSet={avif} sizes={sizes} />}
      <img src={photoSrc(id, 1600)} srcSet={webp || undefined} sizes={sizes} alt="" {...(lazy ? { loading: "lazy" } : {})} decoding="async" />
    </picture>
  );
}
const TAILLES_HERO = "(min-width: 1024px) min(1280px, 100vw), min(560px, 100vw)";
const TAILLES_CARTE = "(min-width: 1024px) 420px, min(560px, 100vw)";

// Photos publiées dans assets/photos (liste fixée à la construction) : jamais une photo absente.
const DISPO = new Set(typeof PHOTOS_DISPONIBLES === "string" ? PHOTOS_DISPONIBLES.split(",") : []);
const PHOTOS = catalogue.photos.filter((p) => !p.remplacee_par && DISPO.has(p.id));

/** Date du jour à Paris (AAAA-MM-JJ). @param {number} ms */
const jourParis = (ms) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date(ms));

/** Nom du pêcheur de l'appareil, porté par ses sorties ; son identifiant ne change jamais (06 § 7). @param {J.Etat} e @param {string} nom @returns {J.Etat} */
const signer = (e, nom) => ({ ...e, nomDemande: true, ...(nom ? { pecheur: { ...e.pecheur, nom }, sorties: e.sorties.map((s) => (s.pecheur.id === e.pecheur.id && !s.importeDe ? { ...s, pecheur: { ...s.pecheur, nom } } : s)) } : {}) });

/** Adresse (nav.jsx) : une ancre inconnue ramène à Home (01 § 3) ; ancienne adresse d'un guide : OPS-04. */
const lireAncre = () => lireAdresse(location.hash);

// ——— Composants de base (Design System § 7, classes du prototype) ———

/** Statut de sécurité : toujours un pictogramme et un mot ; jamais de vert (04 § 4). */
function Statut({ s }) {
  const cls = s.ton === "rouge" ? "danger" : s.ton === "ambre" ? "verify" : s.ton === "ambre-clair" ? "warn" : "neutre";
  const ic = s.signe === "octogone" ? "stop" : s.signe === "question" ? "help" : s.signe ? "warn" : "info";
  return <span className={`badge ${cls}`}><Icon name={ic} size={16} dashed={s.signe === "question"} />{s.libelle}{s.alerte && <b aria-hidden="true"> !</b>}</span>;
}

/** Disque de score : le seul chiffre publié, sur la couleur de son palier ; sinon neutre (04 § 2.1). */
function Disque({ fav }) {
  const p = fav.palier;
  const style = p && fav.niveau === "nombre" ? { background: `var(--tier-${p.id})`, color: `var(--palette-${TIER_INK[/** @type {0|1|2|3|4|5} */ (p.id)] === "navy" ? "navy" : "off-white"})` }
    : { background: "var(--surface-sunken)", color: "var(--text-primary)" };
  return <span className={`disc${fav.pastille.barre ? " barre" : ""}`} style={style} role="img" aria-label={`Favorabilité : ${fav.aria.nom}`}>{fav.pastille.texte}</span>;
}

/** Jauge (C-10) : remplie au palier pour un nombre ; bornes sans couleur pour une fourchette ; `meter` seulement si un nombre est publié. */
function Jauge({ fav, label = "Favorabilité" }) {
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

/** Bande de 24 h (C-17) : heures au palier, hachurées (fourchette) ou neutres ; horaires écrits à côté. */
function Bande({ bande }) {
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

// ——— Home ———

/** Jours (C-04) : Aujourd'hui, Demain, 7 jours ; le choix est gardé entre les onglets. */
const JOURS_C04 = /** @type {const} */ ([["aujourdhui", "Aujourd'hui"], ["demain", "Demain"], ["semaine", "7 jours"]]);

/**
 * Haut de Home (maquette de Félix, V3-028 ; prototype validé HomeTop) : logo, SPUMY et slogan, cartes Shore et Offshore,
 * lieu, jours. En faisant défiler, il se resserre en une bande fixe (mode, lieu, jour) et reprend sa taille en remontant
 * (UX-09).
 */
function HomeTop({ pos, ouvrirPosition, jour, setJour }) {
  const fin = useRef(/** @type {HTMLSpanElement | null} */ (null));
  const [serre, setSerre] = useState(false);
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined" || !fin.current) return undefined;
    const io = new IntersectionObserver(([e]) => setSerre(!e.isIntersecting && e.boundingClientRect.top < 0));
    io.observe(fin.current); return () => io.disconnect();
  }, []);
  const suivant = JOURS_C04[(JOURS_C04.findIndex(([k]) => k === jour) + 1) % 3][0];
  return (
    <>
      <div className="htop6">
        <div className="hbrand6">
          <img src={brandSrc("spumy-symbole-256.png")} alt="" width="60" height="60" />
          <span className="word6">SPUMY</span><span className="sep6" aria-hidden="true" />
          <p className="slogan6" lang="en"><span>Read the sea.</span><span className="o">Fish the moment.</span></p>
        </div>
        <div className="modes6" role="group" aria-label="Mode">
          <a className="modecard6" aria-current="page" href="#home"><img src={brandSrc("inshore-256.webp")} alt="" width="96" height="96" /><b lang="en">Shore</b><span>Du bord · Bar</span></a>
          <a className="modecard6" href="../index.html"><img src={brandSrc("offshore-256.webp")} alt="" width="96" height="96" /><b lang="en">Offshore</b><span>En bateau · mode actuel</span></a>
        </div>
        <div className="place6 home">
          <button className="place6-f" onClick={ouvrirPosition} aria-label={`Position de référence : ${pos ? pos.label : "aucune"} ; modifier`}>
            <Icon name="pinTarget" size={24} /><span className={pos ? "" : "ph"}>{pos ? pos.label : "Choisir une position"}</span>
          </button>
        </div>
        <div className="chips6 days6" role="group" aria-label="Jour">
          {JOURS_C04.map(([k, l]) => <button key={k} className="chip6 day" aria-pressed={jour === k} onClick={() => setJour(k)}>{l}</button>)}
        </div>
        <span ref={fin} className="htop6-end" aria-hidden="true" />
      </div>
      <div className={`hbar6${serre ? " on" : ""}`} aria-hidden={!serre} inert={serre ? undefined : ""}>
        <div className="mode6 sm" role="group" aria-label="Mode">
          <a className="mode6-l" aria-current="page" href="#home"><img src={brandSrc("inshore-128.webp")} alt="" width="22" height="22" /><span lang="en">Shore</span></a>
          <a className="mode6-l" href="../index.html"><img src={brandSrc("offshore-128.webp")} alt="" width="22" height="22" /><span lang="en">Offshore</span></a>
        </div>
        <button className="hbar6-place" onClick={ouvrirPosition}><Icon name="pin" size={18} /><span>{pos ? pos.label : "Position"}</span></button>
        <button className="hbar6-day" onClick={() => setJour(suivant)} aria-label={`Jour : ${JOURS_C04.find(([k]) => k === jour)?.[1]} ; passer à ${JOURS_C04.find(([k]) => k === suivant)?.[1]}`}>{JOURS_C04.find(([k]) => k === jour)?.[1]}</button>
      </div>
    </>
  );
}

/** Vue « 7 jours » (C-04) : pour chaque jour couvert par la prévision, le meilleur spot vérifié et son créneau ; sinon ce
 * qui manque, et le mieux noté des spots non vérifiés, nommé comme tel. Aucune journée n'est inventée au-delà de la prévision. */
function Semaine({ semaine, aller }) {
  return (
    <section className="sect" aria-labelledby="h-sem"><div><h2 className="sect-h" id="h-sem">7 jours</h2>
      <p className="sect-sub">Le meilleur spot vérifié de chaque jour, à moins d'1 h de route ; la prévision s'affine en approchant du jour.</p></div>
      <ul className="list semaine-v3">{semaine.map((d) => {
        const v = d.journee?.verifies[0] ?? null, c = d.journee?.candidats[0] ?? null;
        return (
          <li key={d.date} className="card jour-v3"><b>{d.libelle}</b>
            {!d.journee ? <span className="meta">Prévision non disponible pour ce jour : aucune note.</span>
              : v ? <span><a href={`#spot=${encodeURIComponent(v.id)}`} onClick={() => aller("spot", v.id)}>{v.nom}</a> · <span className="num">{v.fenetre}</span> · {v.fav.texte}</span>
                : <span>Aucun spot vérifié{c ? <> · le mieux noté, <b>non vérifié</b> : <a href={`#spot=${encodeURIComponent(c.id)}`} onClick={() => aller("spot", c.id)}>{c.nom}</a> ({c.fav.texte}) — {c.raisons[0] ?? "vérifie sur place"}</> : ""}</span>}
          </li>
        );
      })}</ul>
    </section>
  );
}

/** Champ de lieu des onglets Carte et Météo (C-02) : loupe et bouton de visée (maquette Carte). */
function Champ({ pos, ouvrirPosition }) {
  return (
    <div className="place6">
      <button className="place6-f" onClick={ouvrirPosition} aria-label={`Position de référence : ${pos ? pos.label : "aucune"} ; modifier`}>
        <Icon name="search" size={22} /><span className={pos ? "" : "ph"}>{pos ? pos.label : "Choisir une position"}</span>
      </button>
      <button className="place6-loc" onClick={ouvrirPosition} aria-label="Me géolocaliser ou saisir une position"><Icon name="locate" size={24} /></button>
    </div>
  );
}

function CarteReco({ v, photo, aller, nonVerifie = false }) {
  const rang = nonVerifie ? (v.placeReservee ? "Non vérifié · Le plus proche" : "Non vérifié") : v.placeReservee ? `${v.rang} · Le plus proche` : v.exAequo ? `${v.rang} · ex æquo` : String(v.rang);
  return (
    <article className={`rc${nonVerifie ? " nv" : ""}`} aria-label={nonVerifie ? `${v.nom}, sécurité non vérifiée` : `${v.rang}. ${v.nom}`}>
      <div className="rc-media">
        {photo && <Photo id={photo} sizes={TAILLES_CARTE} lazy />}
        <div className="rc-tags"><span className={`rc-rank${v.placeReservee ? " near" : ""}`}>{rang}</span><span className="rc-illus">Illustration</span></div>
        <div className="rc-over">
          <div className="rc-id">
            <span className="rc-time">{v.fenetre}</span>
            <span className="rc-name"><a href={`#spot=${encodeURIComponent(v.id)}`} onClick={() => aller("spot", v.id)}>{v.nom}</a></span>
          </div>
          <div className="rc-score"><Disque fav={v.fav} /></div>
        </div>
      </div>
      <div className="rc-body">
        <div className="rc-facts num">{nonVerifie && !v.securite.alerte ? <span className="rc-nv">Non vérifié</span> : <Statut s={v.securite} />}<span>{v.trajet}</span><span>Confiance {v.confiance.mot ? v.confiance.mot.toLowerCase() : "inconnue"}</span></div>
        {nonVerifie ? <span className="rc-meta">Non vérifié : {v.raisons.length ? v.raisons.map((r, i) => (i ? r[0].toLowerCase() + r.slice(1) : r)).join(", ") : "sécurité du poste"}. Vérifie sur place avant de pêcher.</span>
          : v.securite.aide && <span className="rc-meta">{v.securite.aide[0].toUpperCase() + v.securite.aide.slice(1)}.</span>}
      </div>
    </article>
  );
}

function LigneSpot({ v, aller }) {
  return (
    <li className="lrow">
      <span><b>{v.nom}</b> <span className="num">· {v.fav.texte}</span><br /><span className="meta">{v.trajet} · {v.fenetre}</span><br />
        <span className="meta">{v.raisons.join(" · ") || "vérifie sur place avant de pêcher"}</span></span>
      <a className="btn small" href={`#spot=${encodeURIComponent(v.id)}`} onClick={() => aller("spot", v.id)} aria-label={`Fiche de ${v.nom}`}>Fiche</a>
    </li>
  );
}

function Home({ etat, pos, posEtat, journee, semaine, jour, setJour, chargement, infoMeteo, ouvrirPosition, aller, photoChoisie, sortie, majA }) {
  const auto = useMemo(() => pickPhoto(PHOTOS, { usage: "hero", mode: "bord", cle: pos?.label ?? "" })?.id ?? null, [pos?.label]);
  const hero = photoChoisie && PHOTOS.some((p) => p.id === photoChoisie) ? photoChoisie : auto;
  const top = <HomeTop pos={pos} ouvrirPosition={ouvrirPosition} jour={jour} setJour={setJour} />;
  const quand = jour === "demain" ? "demain" : "aujourd'hui";
  if (!pos) {
    return (
      <div className="screen flush home6">{top}
        <section className="heroc6" aria-label="Synthèse du jour">{hero && <Photo id={hero} sizes={TAILLES_HERO} />}<span className="illus6">Illustration</span>
          <div className="heroc6-in"><h1>{posEtat.quoi}</h1><p className="heroc6-sub">Aucune position n'est devinée : ni adresse IP, ni région par défaut.</p>
            <button className="btn primary" onClick={ouvrirPosition}><Icon name="pin" size={18} />Choisir une position</button></div>
        </section>
      </div>
    );
  }
  const j = journee;
  return (
    <div className="screen flush home6">
      {top}
      <section className="heroc6" aria-label="Synthèse du jour">
        {hero && <Photo id={hero} sizes={TAILLES_HERO} />}<span className="illus6">Illustration</span>
        <div className="heroc6-in">
          <h1 aria-live="polite">{chargement || !j ? "Calcul des spots autour de ta position…" : j.phrase}</h1>
          <p className="heroc6-sub">{A.vigilance(null)}</p>
          {infoMeteo && <p className="heroc6-sub">Météo : {infoMeteo}</p>}
          {j && <Bande bande={j.bande} />}
        </div>
      </section>
      <div className="screen home">
        {sortie ? <a className="card lrow encours-v3" href="#journal"><b>Sortie en cours · {sortie.zone || "Autre endroit"}</b><span className="meta">Depuis {A.heure(sortie.debut)} <Icon name="right" size={16} /></span></a>
          : <a className="btn noter-v3" href="#journal"><Icon name="plus" size={18} />Noter une sortie</a>}
        {posEtat.cle !== "ok" && <p className="why" role="status"><Icon name="info" size={16} /> {posEtat.quoi} : {posEtat.queFaire}.</p>}
        {jour === "semaine" && semaine ? <Semaine semaine={semaine} aller={aller} /> : !j ? <div className="cards2" aria-busy="true" aria-label="Calcul en cours">{[0, 1, 2].map((i) => <div key={i} className="skel" style={{ height: 290 }} />)}</div> : (
          <>
            <section className="sect" aria-labelledby="h-reco">
              <div><h2 className="sect-h" id="h-reco">Où pêcher</h2>
                <p className="sect-sub">{j.verifies.length === 0 ? `Aucun spot vérifié à moins d'1 h de route ${quand}` : `${j.verifies.length} spot${j.verifies.length > 1 ? "s" : ""} vérifié${j.verifies.length > 1 ? "s" : ""} à moins d'1 h de route, classés par Favorabilité ; l'un très proche s'il en existe`}</p></div>
              {j.verifies.length > 0 && <div className="cards2">{j.verifies.map((v) => <CarteReco key={v.id} v={v} photo={pickPhoto(PHOTOS, { usage: "hero", mode: "bord", cle: v.id, exclure: hero ? [hero] : [] })?.id ?? null} aller={aller} />)}</div>}
              {j.autresAEgalite.length > 0 && <p className="meta">+ {j.autresAEgalite.length} autres à égalité</p>}
              {j.candidats.length > 0 && (
                <>
                  <div className="nv-tete"><h3 className="sect-h" id="h-nv">Sécurité non vérifiée</h3>
                    <p className="sect-sub">Les mieux notés, en attendant des spots vérifiés : vérifie sur place avant de pêcher. Les autres sont sur la Carte.</p></div>
                  <div className="cards2" aria-labelledby="h-nv">{j.candidats.map((v) => <CarteReco key={v.id} v={v} nonVerifie photo={pickPhoto(PHOTOS, { usage: "hero", mode: "bord", cle: v.id, exclure: hero ? [hero] : [] })?.id ?? null} aller={aller} />)}</div>
                </>
              )}
            </section>
            {j.nonRecommandes.length > 0 && (
              <section className="sect" aria-labelledby="h-nr">
                <details className="card"><summary className="row between"><b id="h-nr">Non recommandés ({j.nonRecommandes.length})</b><Icon name="down" /></summary>
                  <ul className="list">{j.nonRecommandes.map((v) => <LigneSpot key={v.id} v={v} aller={aller} />)}</ul></details>
              </section>
            )}
            <p className="meta maj-v3">Liste mise à jour à <span className="num">{majA}</span>, depuis {pos.label}.</p>
            <p className="meta">Plus de spots : la Carte montre tous ceux à 1 h de route ou moins ; dézoome pour voir plus loin.</p>
          </>
        )}
      </div>
      <p className="vh" role="status">{etat}</p>
    </div>
  );
}

// ——— Fiche spot et « Pourquoi ? » ———


function Fiche({ v, fiche, spot, registre, maintenant, serie, info, jour, sources, alternatives, retour, apres, detail, photo }) {
  if (!v) return <div className="screen"><p role="alert">Spot introuvable.</p><button className="btn" onClick={retour}>Retour</button></div>;
  return (
    <div className="screen fiche-v3">
      <div className="row between"><button className="btn ghost small" onClick={retour}><Icon name="left" size={18} />Retour</button>
        {alternatives.length > 0 && <a className="btn small" href={`#comparer=${encodeURIComponent(`${v.id},${alternatives[0].id}`)}`}>Comparer</a>}</div>
      <h1>{v.nom}</h1>
      <div className="row"><Statut s={v.securite} /><span className="meta">{v.securite.aide}</span></div>
      {v.raisons.length > 0 && <ul className="list">{v.raisons.map((r) => <li key={r} className="meta"><Icon name="warn" size={14} /> {r}</li>)}</ul>}
      <div className="card">
        <Jauge fav={v.fav} />
        <div className="gauge thin"><div className="lbl"><span>Confiance</span><span className="val">{v.confiance.texte}</span></div><p className="meta">{v.confiance.aide}</p></div>
        <p><b>Fenêtre</b> : <span className="num">{v.fenetre}</span></p>
        <p><b>Route</b> : {v.trajet}</p>
      </div>
      {photo && <figure className="photo-fiche"><Photo id={photo} sizes={TAILLES_CARTE} lazy /><figcaption className="rc-illus">Illustration</figcaption></figure>}
      <CourbeMaree v={v} spot={spot} registre={registre} jour={jour} maintenant={maintenant} />
      <Indicateurs v={v} serie={serie} info={info} jour={jour} detail={detail} />
      <MareeFiche fiche={fiche} />
      <details className="card"><summary className="row between"><b>Créneaux du jour ({v.creneaux.length})</b><Icon name="down" /></summary>
        <ul className="list">{v.creneaux.map((c) => {
          const n = A.niveauPublication({ affichage: c.ev.affichage, horsPlage: c.ev.favorabilite.horsPlage, securite: c.ev.securite.etat });
          const f = A.favorabilite({ niveau: n, valeur: favorabiliteAffichee(c.ev, v.ajustement).valeur ?? c.ev.favorabilite.bas, bas: c.ev.favorabilite.bas, haut: c.ev.favorabilite.haut });
          return <li key={c.creneau} className="lrow"><span className="num">{c.creneau}</span><span>{f.texte} · {c.ev.securite.libelle}</span></li>;
        })}</ul></details>
      <Terrain fiche={fiche} />
      <Leurres v={v} fiche={fiche} spot={spot} serie={serie} info={info} jour={jour} />
      {apres}
      <Pourquoi v={v} alternatives={alternatives} />
      <Reglementation fiche={fiche} sources={sources} />
      <Sources fiche={fiche} sources={sources} />
    </div>
  );
}

// ——— Feuille de position (C-21) ———

function FeuillePosition({ fermer, choisir, demanderAppareil, enLigne, pos, permission }) {
  const [q, setQ] = useState("");
  const [lieux, setLieux] = useState(/** @type {{ label: string, detail: string, lat: number, lon: number, precis: boolean }[]} */ ([]));
  const [aConfirmer, setAConfirmer] = useState(/** @type {{ label: string, lat: number, lon: number } | null} */ (null)), [carte, setCarte] = useState(false), demande = useRef(0);
  const [msg, setMsg] = useState("");
  const titre = useRef(/** @type {HTMLHeadingElement | null} */ (null));
  useEffect(() => { titre.current?.focus(); const f = (/** @type {KeyboardEvent} */ e) => { if (e.key === "Escape") fermer(); }; addEventListener("keydown", f); return () => removeEventListener("keydown", f); }, [fermer]);
  const chercher = async (/** @type {boolean} */ frappe) => {
    const c = lireCoordonnees(q);
    if (c && frappe) return;
    if (c) { choisir({ ...c, label: `${A.nombre(c.lat, 3)} ; ${A.nombre(c.lon, 3)}` }); return; }
    if (!enLigne) { setMsg("Hors ligne : la recherche de lieu est indisponible ; colle des coordonnées (par exemple 48.39, -4.49)."); return; }
    const n = ++demande.current; setMsg("Recherche…");
    const r = await chercherLieu(q, { fetch: (u, i) => fetch(u, i) });
    if (n !== demande.current) return; // une frappe plus récente a sa propre réponse
    setLieux(r.lieux); setMsg(!r.ok ? "Aucun lieu trouvé : reformule, colle des coordonnées ou pose l'épingle." : r.lieux.length > 1 ? `${r.lieux.length} lieux possibles : touche le bon.` : "Touche le lieu pour le confirmer.");
  };
  // Propositions pendant la frappe (UX-V3 § 5), après une pause de 400 ms et 3 caractères.
  useEffect(() => { if (q.trim().length < 3 || !enLigne) { setLieux([]); return undefined; } const i = setTimeout(() => chercher(true), 400); return () => clearTimeout(i); }, [q, enLigne]); // eslint-disable-line react-hooks/exhaustive-deps
  // Commune ou rue entière : le point est son centre ; il se confirme tel quel ou se précise à l'épingle (POS-03).
  const toucher = (/** @type {typeof lieux[number]} */ l) => { if (l.precis) choisir(l); else { setAConfirmer(l); setCarte(false); } };
  return (
    <>
      <div className="scrim" onClick={fermer} />
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="t-pos">
        <span className="grip" aria-hidden="true" />
        <div className="row between" style={{ flexWrap: "nowrap" }}><h2 id="t-pos" tabIndex={-1} ref={titre}>Position</h2><button className="iconbtn" aria-label="Fermer" onClick={fermer}><Icon name="x" size={20} /></button></div>
        <button className="optrow" onClick={demanderAppareil}>
          <span className="optic"><Icon name="locate" size={20} /></span>
          <span className="grow"><b>Me géolocaliser</b><br /><span className="meta">Position du téléphone, avec sa précision</span></span><Icon name="right" size={18} />
        </button>
        {permission === "denied" && <p className="meta">Position refusée par le téléphone : saisis un lieu ou pose l'épingle. Pour l'autoriser : réglages du navigateur, autorisations du site, Position.</p>}
        <form onSubmit={(e) => { e.preventDefault(); chercher(false); }}>
          <label className="searchf"><Icon name="search" size={20} /><span className="vh">Ville, adresse, code postal ou coordonnées</span>
            <input value={q} onChange={(e) => { setQ(e.target.value); setAConfirmer(null); }} placeholder="Ville, adresse, code postal ou coordonnées" autoComplete="off" /></label>
          <button className="btn" type="submit">Chercher</button>
        </form>
        {msg && <p className="meta" role="status">{msg}</p>}
        {aConfirmer ? (
          <div className="card confirme-v3" role="group" aria-label="Confirmer la position"><b>{aConfirmer.label}</b><span className="meta">Le point est le centre du lieu : précise-le si tu pars d'ailleurs.</span>
            <div className="row"><button className="btn primary" onClick={() => choisir({ lat: aConfirmer.lat, lon: aConfirmer.lon, label: aConfirmer.label })}>Partir du centre</button><button className="btn" onClick={() => setCarte(true)}>Préciser à l'épingle</button></div></div>)
          : lieux.length > 0 && <div className="suggest" role="group" aria-label="Propositions">{lieux.map((l) => (
            <button key={`${l.label}|${l.detail}`} onClick={() => toucher(l)}><Icon name="pin" size={18} /><span><b>{l.label}</b>{l.detail && <><br /><span className="meta">{l.detail}</span></>}</span></button>))}</div>}
        {carte ? <Epingle depart={aConfirmer ?? pos ?? { lat: 48.45, lon: -3.2 }} zoom={aConfirmer || pos ? 13 : 7} aPlacer={!aConfirmer && !pos} enLigne={enLigne} action="Partir d'ici" valider={(p) => choisir({ ...p, label: aConfirmer ? `${aConfirmer.label}, épingle` : "Épingle" })} />
          : !aConfirmer && <button className="optrow" onClick={() => setCarte(true)}><span className="optic"><Icon name="pin" size={20} /></span><span className="grow"><b>Poser l'épingle sur la carte</b><br /><span className="meta">Déplace la carte sous l'épingle</span></span><Icon name="right" size={18} /></button>}
        <p className="meta">La position reste sur ton appareil ; seule une position arrondie à 100 m sert au calcul des trajets.</p>
      </div>
    </>
  );
}

// ——— Application ———

function App() {
  const [nav, setNav] = useState(lireAncre);
  const [catalogue, setCatalogue] = useState(/** @type {{ spots: { spot: any, fiche: any, acces: any }[], registre: any, sources: Record<string, { texte: string, url: string | null }> | null } | null} */ (null));
  const [pos, setPos] = useState(/** @type {any} */ (null));
  const [permission, setPermission] = useState(/** @type {"granted" | "denied" | "prompt" | "unavailable"} */ ("prompt"));
  const [feuille, setFeuille] = useState(false);
  const [trajets, setTrajets] = useState(/** @type {Record<string, any>} */ ({}));
  const [meteo, setMeteo] = useState(/** @type {{ series: Record<string, any>, infos: Record<string, any>, details: Record<string, any> } | null} */ (null));
  const [enLigne, setEnLigne] = useState(typeof navigator === "undefined" ? true : navigator.onLine);
  const [maintenant, setMaintenant] = useState(() => Date.now());
  const [annonce, setAnnonce] = useState("");
  const cache = useRef(cacheMemoire());
  const cacheVigilance = useRef(/** @type {import("../../core/meteo/vigilance.js").Cache} */ (new Map()));
  const [vigilance, setVigilance] = useState(/** @type {import("../../core/meteo/vigilance.js").Carte | null} */ (null));
  const [ordre, setOrdreEtat] = useState(lireOrdre);
  const setOrdre = useCallback((/** @type {string[]} */ o) => { setOrdreEtat(o); ecrireOrdre(o); }, []);
  const [soleil, setSoleilEtat] = useState(() => { try { return localStorage.getItem("spumy:v3:soleil") === "1"; } catch { return false; } });
  const setSoleil = useCallback((/** @type {boolean} */ b) => { setSoleilEtat(b); try { localStorage.setItem("spumy:v3:soleil", b ? "1" : "0"); } catch { /* préférence de la visite */ } }, []);
  const [choisi, setChoisiEtat] = useState(/** @type {string | null} */ (null));
  const [jour, setJour] = useState(/** @type {"aujourdhui" | "demain" | "semaine"} */ ("aujourdhui"));
  const [rang, setRang] = useState(0), [heure, setHeure] = useState(/** @type {number | null} */ (null)); // Météo : jour de la semaine et heure choisis, gardés (MET-01)
  const [connaissances, setConnaissances] = useState(/** @type {Record<string, any> | null} */ (null));
  // Réglages du Profil (PRO-03, T-PRO-01) : gardés sur l'appareil, rétablis au rechargement ; une valeur illisible reprend le défaut.
  const [reglages, setReglages] = useState(() => { try { const r = JSON.parse(localStorage.getItem("spumy:v3:reglages") ?? "{}"); return { pecheur: typeof r.pecheur === "string" ? r.pecheur : "", theme: ["systeme", "clair", "sombre"].includes(r.theme) ? r.theme : "systeme", photo: typeof r.photo === "string" ? r.photo : "auto" }; } catch { return { pecheur: "", theme: "systeme", photo: "auto" }; } });
  const setReglage = useCallback((/** @type {"pecheur" | "theme" | "photo"} */ k, /** @type {string} */ v) => setReglages((r) => { const x = { ...r, [k]: v }; try { localStorage.setItem("spumy:v3:reglages", JSON.stringify(x)); } catch { /* réglage de la visite */ } return x; }), []);

  // Journal de l'appareil (JRN-01 à JRN-06) : lu une fois, changé par `agir`, relu à chaque changement dans sa transaction.
  const [journal, setJournal] = useState(/** @type {J.Etat | null} */ (null)), [journalErreur, setJournalErreur] = useState(""), [journalDit, setJournalDit] = useState(""), [reprise, setReprise] = useState({ reprises: 0, illisibles: /** @type {string[]} */ ([]) });
  const rechargerJournal = useCallback(() => charger().then((r) => { setJournal(r.etat); setReprise({ reprises: r.reprises, illisibles: r.illisibles }); setJournalErreur(""); }).catch((e) => { setJournal(null); setJournalErreur(e.message); }), []);
  useEffect(() => { rechargerJournal(); }, [rechargerJournal]);
  const agir = useCallback(async (/** @type {(e: J.Etat, ms: number) => J.Etat} */ f, /** @type {string} */ message) => {
    try { const ms = Date.now(); setJournal(await modifier((e) => J.versionner(f(e, ms), ms))); setJournalErreur(""); setJournalDit(message); return true; }
    catch (e) { setJournalErreur(`Non enregistré. ${/** @type {Error} */ (e).message}`); setJournalDit(""); return false; }
  }, []);
  // Spots ajoutés par la personne (SPOT-06) : mêmes fiches, même moteur, même classement que les autres.
  const persos = journal?.spots ?? null, clePersos = JSON.stringify(persos ?? []);
  const donnees = useMemo(() => {
    if (!catalogue) return null;
    const connus = catalogue.spots.map((x) => x.spot);
    return { ...catalogue, spots: [...catalogue.spots, ...(persos ?? []).map((s) => { const f = ficheDe(s, connus, catalogue.registre); return { spot: lireFiche(f), fiche: f, acces: null }; })] };
  }, [catalogue, clePersos]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { const f = () => setNav(lireAncre()); addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); }, []);
  // Thème du système, posé en attribut comme dans le prototype validé (les variables V6 suivent [data-theme]).
  // Mode plein soleil (AC-UX-11) : thème clair, texte de 16 px au moins, contraste de 7:1 au moins (app.css, [data-soleil]).
  useEffect(() => {
    const m = matchMedia("(prefers-color-scheme: dark)"), f = () => document.documentElement.setAttribute("data-theme", soleil || reglages.theme === "clair" || (reglages.theme === "systeme" && !m.matches) ? "light" : "dark");
    if (soleil) document.documentElement.setAttribute("data-soleil", ""); else document.documentElement.removeAttribute("data-soleil");
    f(); m.addEventListener("change", f); return () => m.removeEventListener("change", f);
  }, [soleil, reglages.theme]);
  // Ancienne adresse d'un guide (OPS-04) : la position proposée est le pôle du guide, à confirmer ; l'adresse devient celle de la V3.
  useEffect(() => {
    if (!nav.guide) return;
    const P = POLES[/** @type {keyof typeof POLES} */ (nav.guide)];
    setPos((x) => x ?? positionManuelle({ ...P, label: `${P.label} · position proposée, à confirmer` }, Date.now(), "prompt"));
    history.replaceState(null, "", `#${nav.page === "spot" ? `spot=${encodeURIComponent(String(nav.arg))}` : nav.page}`);
  }, [nav]);
  useEffect(() => { if (nav.page === "carte") setChoisiEtat(nav.arg); }, [nav]);
  useEffect(() => { const on = () => setEnLigne(true), off = () => setEnLigne(false); addEventListener("online", on); addEventListener("offline", off); return () => { removeEventListener("online", on); removeEventListener("offline", off); }; }, []);
  useEffect(() => { const id = setInterval(() => setMaintenant(Date.now()), 5 * 6e4); return () => clearInterval(id); }, []);
  useEffect(() => {
    Promise.all([fetch("fiches.json").then((r) => r.json()), fetch("ports.json").then((r) => r.json()), fetch("sources.json").then((r) => r.json()).catch(() => null)]).then(([fiches, registre, sources]) => {
      setCatalogue({ spots: fiches.map((/** @type {any} */ f) => ({ spot: lireFiche(f), fiche: f, acces: accesDe(f) })), registre, sources });
    }).catch(() => setAnnonce("Fiches des spots indisponibles : recharge la page."));
  }, []);

  // Connaissances sourcées (MET-05, MAP-09) : lues à l'ouverture de la Météo ou de la Carte seulement.
  useEffect(() => {
    if (connaissances || (nav.page !== "meteo" && nav.page !== "carte")) return;
    fetch("connaissances.json").then((r) => r.json()).then(setConnaissances).catch(() => null);
  }, [nav.page, connaissances]);

  // Position → trajets estimés tout de suite, puis IGN ; météo des spots proches (≤ 90 min estimées).
  useEffect(() => {
    if (!pos || !donnees) return;
    const ctrl = new AbortController();
    const est = trajetsEstimes(donnees.spots, pos);
    setTrajets(est); setMeteo(null);
    const proches = donnees.spots.filter(({ spot }) => (est[spot.id]?.minutes ?? Infinity) <= CANDIDATS_MIN).map(({ spot }) => spot);
    meteoDesSpots(proches, { fetch: (u, i) => fetch(u, i), maintenantMs: Date.now(), cache: cache.current, signal: ctrl.signal }).then((m) => { if (!ctrl.signal.aborted) setMeteo(m); });
    if (navigator.onLine) {
      trajetsIgn(donnees.spots, pos, { fetch: (u, i) => fetch(u, i), signal: ctrl.signal, maintenantMs: Date.now(),
        surTrajet: (id, t) => setTrajets((x) => ({ ...x, [id]: t })) });
    }
    setAnnonce(`Position : ${pos.label}. Liste mise à jour.`);
    return () => ctrl.abort();
  }, [pos, donnees]);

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
    if (!donnees || !meteo || !navigator.onLine) return;
    const manquants = donnees.spots.map((x) => x.spot).filter((sp) => sp.lat >= b.sud && sp.lat <= b.nord && sp.lon >= b.ouest && sp.lon <= b.est
      && !(sp.id in meteo.series) && !enCours.current.has(sp.id)).slice(0, 50);
    if (!manquants.length) return;
    for (const sp of manquants) enCours.current.add(sp.id);
    meteoDesSpots(manquants, { fetch: (u, i) => fetch(u, i), maintenantMs: Date.now(), cache: cache.current }).then((r) => {
      setMeteo((x) => (x ? { series: { ...x.series, ...r.series }, infos: { ...x.infos, ...r.infos }, details: { ...x.details, ...r.details } } : x));
    }).finally(() => { for (const sp of manquants) enCours.current.delete(sp.id); });
  }, [donnees, meteo]);

  const page = nav.page;
  // Nom saisi dans Profil : porté par les sorties de l'appareil, une fois la saisie finie.
  useEffect(() => {
    if (!journal || !reglages.pecheur.trim() || reglages.pecheur.trim() === journal.pecheur.nom) return undefined;
    const i = setTimeout(() => agir((e) => signer(e, reglages.pecheur.trim()), ""), 800); return () => clearTimeout(i);
  }, [reglages.pecheur, journal, agir]);
  const ajustements = useMemo(() => (journal ? J.ajustements(journal) : {}), [journal]);
  const decal = jour === "demain" ? 1 : jour === "semaine" && page === "meteo" ? rang : 0; // jours entre aujourd'hui et le jour noté
  const journee = useMemo(() => {
    if (!pos || !donnees || !meteo) return null;
    return journeeBord({ spots: donnees.spots.map((x) => x.spot), dateISO: jourParis(maintenant + decal * 864e5), joursAvant: decal, registre: donnees.registre, series: meteo.series,
      trajets, maintenantMs: maintenant, vigilanceDe: (spot) => vigilanceDe(vigilance, spot, maintenant), quand: decal === 1 ? "demain" : "aujourd'hui", ajustements });
  }, [pos, donnees, meteo, trajets, maintenant, vigilance, decal, ajustements]);
  // « 7 jours » (C-04) : une journée par jour couvert par la prévision reçue ; au-delà, « prévision non disponible ».
  const semaine = useMemo(() => {
    if (jour !== "semaine" || !pos || !donnees || !meteo) return null;
    const fin = Math.max(0, ...Object.values(meteo.series).filter(Boolean).map((x) => x.t[x.t.length - 1] ?? 0)) * 1000;
    const libelle = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", weekday: "long", day: "numeric", month: "long" });
    return Array.from({ length: 7 }, (_, k) => {
      const ms = maintenant + k * 864e5, date = jourParis(ms);
      const couvert = fin >= Date.parse(`${date}T20:00:00Z`);
      return { date, libelle: k === 0 ? "Aujourd'hui" : k === 1 ? "Demain" : libelle.format(ms), journee: couvert ? journeeBord({ spots: donnees.spots.map((x) => x.spot), dateISO: date, joursAvant: k, registre: donnees.registre,
        series: meteo.series, trajets, maintenantMs: maintenant, vigilanceDe: (spot) => vigilanceDe(vigilance, spot, maintenant), ajustements }) : null };
    });
  }, [jour, pos, donnees, meteo, trajets, maintenant, vigilance, ajustements]);

  const infoMeteo = useMemo(() => {
    const i = meteo ? Object.values(meteo.infos).find(Boolean) : null;
    return i ? `${i.source}, ${A.age(i.ageMs / 6e4)}` : meteo ? "indisponible : sécurité « à vérifier »" : null;
  }, [meteo]);

  // Hors ligne signalé en permanence (AC-P13-01, AC-P13-04, PT9-14) : sur chaque écran, avec l'heure des dernières données
  // reçues ; au-delà de 12 h, le moteur met la sécurité « à vérifier » (âge de la prévision, PT9-01, T-MOT-17).
  const derniereDonnee = useMemo(() => {
    const t = meteo ? Object.values(meteo.infos).filter(Boolean).map((i) => i.recupereLe).filter((x) => typeof x === "number") : [];
    return t.length ? Math.max(...t) : null;
  }, [meteo]);
  const horsLigne = !enLigne && (
    <p className="horsligne6" role="status"><Icon name="offline" size={16} /> Hors ligne : {derniereDonnee != null
      ? <>données de <span className="num">{A.heure(derniereDonnee)}</span>{maintenant - derniereDonnee > 12 * 3.6e6 ? " (plus de 12 h : sécurité « à vérifier »)" : ""}</>
      : "aucune donnée météo reçue"} ; carte et météo ont besoin du réseau.</p>);

  const demanderAppareil = useCallback(() => {
    if (!("geolocation" in navigator)) { setPermission("unavailable"); return; }
    navigator.geolocation.getCurrentPosition((p) => {
      const P = positionAppareil(p.coords, Date.now(), p.coords.accuracy > 1000 ? "Ma position (approximative)" : "Ma position");
      setPermission("granted"); if (P) setPos(P); setFeuille(false);
    }, (e) => { setPermission(e.code === 1 ? "denied" : "unavailable"); setFeuille(true); }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
  }, []);
  const choisir = useCallback((/** @type {{ lat: number, lon: number, label: string }} */ l) => { const P = positionManuelle(l, Date.now(), permission); if (P) { setPos(P); setFeuille(false); } }, [permission]);
  const aller = useCallback((/** @type {string} */ page, /** @type {string | null} */ arg) => { location.hash = page === "spot" ? `spot=${encodeURIComponent(String(arg))}` : page; }, []);
  // Spot choisi sur la carte : gardé dans l'adresse (#carte=<id>) pour le retour depuis la fiche.
  const setChoisi = useCallback((/** @type {string | null} */ id) => { setChoisiEtat(id); history.replaceState(null, "", id ? `#carte=${encodeURIComponent(id)}` : "#carte"); }, []);
  const cibleDe = useCallback((/** @type {string} */ id) => { const x = donnees?.spots.find((d) => d.spot.id === id); return x ? x.acces ?? { lat: x.spot.lat, lon: x.spot.lon } : null; }, [donnees]);

  // Départ d'une sortie (P7) : la note affichée et les valeurs prévues de l'heure sont figées maintenant (JRN-06).
  const figer = useCallback((/** @type {string} */ spotId, /** @type {any} */ serie, /** @type {any} */ info, /** @type {number} */ ms, /** @type {"depart" | "archive"} */ origine) => {
    const spot = donnees?.spots.find((x) => x.spot.id === spotId)?.spot;
    if (!spot || !donnees) return { instantane: null, prevues: null };
    const jourS = jourHeure(ms).jour, j = journeeBord({ spots: [spot], dateISO: jourS, registre: donnees.registre, series: { [spotId]: serie }, trajets: { [spotId]: trajets[spotId] ?? null }, maintenantMs: ms, vigilanceDe: () => vigilanceDe(origine === "depart" ? vigilance : null, spot, ms), ajustements: origine === "depart" ? ajustements : {} });
    const v = [...j.top, ...j.aVerifier, ...j.nonRecommandes, ...j.exclus][0], f = v?.retenu?.ev.favorabilite, nombre = v?.fav.niveau === "nombre";
    return { instantane: v ? { favorabiliteAffichee: v.fav.nombre, favorabiliteModele: nombre ? f?.valeur ?? null : null, publication: v.fav.niveau, confiance: v.confiance.nombre, versionModele: J.VERSION_MODELE, versionAjustement: v.ajustement?.applique ? journal?.versionsAjustement.filter((x) => x.spotId === spotId).length ?? null : null, creneau: v.retenu?.creneau ?? null, origine } : null,
      prevues: prevuesAu({ serie, info, maree: mareeDuJour({ spot, registre: donnees.registre, jour: jourS, creneaux: [] }), ms }) };
  }, [donnees, trajets, vigilance, ajustements, journal]);
  const demarrerSortie = useCallback((/** @type {string | null} */ spotId) => {
    const ms = Date.now(), x = spotId ? figer(spotId, meteo?.series?.[spotId] ?? null, meteo?.infos?.[spotId] ?? null, ms, "depart") : { instantane: null, prevues: null };
    agir((e, t) => J.demarrer(e, { spotId, zone: donnees?.spots.find((q) => q.spot.id === spotId)?.spot.nom ?? "Autre endroit", ...x }, t), "Sortie démarrée, enregistrée sur cet appareil.").then((ok) => { if (ok) location.hash = "journal"; });
  }, [figer, meteo, agir, donnees]);
  const sortiePassee = useCallback(async (/** @type {string} */ spotId, /** @type {number} */ ms) => {
    const spot = donnees?.spots.find((x) => x.spot.id === spotId)?.spot; if (!spot || !navigator.onLine) return null;
    const r = await lireArchive(spot, jourHeure(ms).jour, { fetch: (u, i) => fetch(u, i) }).catch(() => null); if (!r) return null;
    const serie = serieOpenMeteo({ principal: r.principal ?? {}, second: r.second, marine: r.marine, poste: { lat: spot.lat, lon: spot.lon }, recupereLe: ms });
    return figer(spotId, serie, { source: r.source, recupereLe: ms }, ms, "archive");
  }, [donnees, figer]);

  const majA = useMemo(() => A.heure(Date.now()), [journee]); // eslint-disable-line react-hooks/exhaustive-deps
  const posEtat = etatPosition({ position: pos, permission, maintenantMs: maintenant, enLigne, aucunSpot: !!journee && journee.top.length + journee.aVerifier.length + journee.documentes.length === 0 });
  const tous = journee ? [...journee.top, ...journee.documentes, ...journee.aVerifier, ...journee.nonRecommandes, ...journee.exclus] : [];
  const vue = nav.page === "spot" ? tous.find((v) => v.id === nav.arg) ?? null : null;
  const fiche = nav.page === "spot" ? donnees?.spots.find((x) => x.spot.id === nav.arg)?.fiche : null;
  // Alternatives (02 § 6) : les deux premiers spots vérifiés autres que celui-ci, sinon les deux mieux notés à vérifier.
  const alternatives = vue && journee ? [...journee.top, ...journee.documentes, ...journee.aVerifier].filter((x) => x.id !== vue.id).slice(0, 2) : [];

  const champ = <Champ pos={pos} ouvrirPosition={() => setFeuille(true)} />;
  // Lieux proposés au Journal : les spots proches dans l'ordre du classement, puis les autres par nom.
  const proposes = tous.filter((v) => v.groupe !== "exclu"), dedans = new Set(proposes.map((v) => v.id));
  const lieux = page !== "journal" ? [] : [...proposes.map((v) => ({ id: v.id, nom: v.nom })), ...(donnees?.spots ?? []).map((x) => ({ id: x.spot.id, nom: x.spot.nom })).filter((x) => !dedans.has(x.id)).sort((a, b) => a.nom.localeCompare(b.nom, "fr"))];
  const nommer = (/** @type {string} */ nom) => { if (nom) setReglage("pecheur", nom); agir((e) => signer(e, nom), nom ? "Nom enregistré." : ""); };
  let corps;
  if (page === "spot") corps = <Fiche v={vue} fiche={fiche} spot={donnees?.spots.find((x) => x.spot.id === nav.arg)?.spot ?? null} registre={donnees?.registre ?? null} maintenant={maintenant} serie={meteo?.series?.[nav.arg] ?? null} info={meteo?.infos?.[nav.arg] ?? null} detail={meteo?.details?.[nav.arg] ?? null} photo={pickPhoto(PHOTOS, { usage: "hero", mode: "bord", cle: String(nav.arg) })?.id ?? null} jour={jourParis(maintenant)} sources={donnees?.sources ?? null} alternatives={alternatives} apres={<ApresSorties etat={journal} v={vue} demarrer={demarrerSortie} enCours={journal ? J.enCours(journal) : null} />} retour={() => (history.length > 1 ? history.back() : aller("home", null))} />;
  else if (page === "comparer") {
    const [ia, ib] = String(nav.arg ?? "").split(",");
    const proches = journee ? [...journee.top, ...journee.documentes, ...journee.aVerifier] : [];
    corps = <Comparaison a={tous.find((x) => x.id === ia) ?? null} b={tous.find((x) => x.id === ib) ?? null} autres={proches.filter((x) => x.id !== ia)}
      choisirAutre={(id) => history.replaceState(null, "", `#comparer=${encodeURIComponent(`${ia},${id}`)}`) || setNav(lireAncre())} retour={() => (history.length > 1 ? history.back() : aller("home", null))} />;
  }
  else if (page === "carte") corps = <Carte journee={journee} pos={pos} enLigne={enLigne} choisi={choisi} setChoisi={setChoisi} aller={aller} ouvrirPosition={() => setFeuille(true)} cibleDe={cibleDe} Champ={champ} surVue={surVue} journal={(/** @type {string} */ id) => J.auSpot(journal, id)} dessous={(/** @type {any} */ v) => v && <Terrain6 v={v} fiche={donnees?.spots.find((x) => x.spot.id === v.id)?.fiche} K={connaissances} sources={donnees?.sources ?? null} serie={meteo?.series?.[v.id] ?? null} info={meteo?.infos?.[v.id] ?? null} jour={jourParis(maintenant + decal * 864e5)} />} />;
  else if (page === "meteo") corps = <Meteo journee={journee} meteo={meteo} pos={pos} enLigne={enLigne} maintenant={maintenant} jour={jour} setJour={setJour} rang={rang} setRang={setRang} heure={heure} setHeure={setHeure}
    aller={aller} ouvrirPosition={() => setFeuille(true)} cibleDe={cibleDe} Champ={champ} surVue={surVue} spots={donnees?.spots ?? []} registre={donnees?.registre ?? null} connaissances={connaissances} vigilancePour={(/** @type {any} */ v) => vigilanceDe(vigilance, v, maintenant)} />;
  else if (page === "journal") corps = <Journal etat={journal} erreur={journalErreur} dit={journalDit} agir={agir} spots={lieux} demarrer={demarrerSortie} passee={sortiePassee} enLigne={enLigne} nommer={nommer} reprises={reprise.reprises} illisibles={reprise.illisibles} recharger={rechargerJournal} />;
  else if (page === "ajouter") corps = <AjoutSpot pos={pos} enLigne={enLigne} garder={(/** @type {any} */ s) => agir((e) => ({ ...e, spots: [...e.spots, s] }), "").then((ok) => { if (ok) { setAnnonce(`${s.nom} : spot enregistré sur cet appareil.`); location.hash = pos ? `carte=${encodeURIComponent(s.id)}` : "profil"; } return ok; })} retour={() => (history.length > 1 ? history.back() : aller("profil", null))} />;
  else if (page === "grammage") corps = <Grammage vues={journee ? [...journee.top, ...journee.documentes, ...journee.aVerifier] : []} fiches={Object.fromEntries((donnees?.spots ?? []).map((x) => [x.spot.id, x.fiche]))} />;
  else if (page === "profil") corps = <Profil ordre={ordre} setOrdre={setOrdre} soleil={soleil} setSoleil={setSoleil} reglages={reglages} setReglage={setReglage} photos={PHOTOS.filter((p) => p.mode === "bord")}
    statistiques={<><Statistiques etat={journal} noms={Object.fromEntries((donnees?.spots ?? []).map((x) => [x.spot.id, x.spot.nom]))} /><MesSpots spots={journal?.spots ?? []} retirer={(/** @type {string} */ id) => agir((e) => ({ ...e, spots: e.spots.filter((x) => x.id !== id) }), "")} /></>}
    apres={<><Ajustements etat={journal} noms={Object.fromEntries((donnees?.spots ?? []).map((x) => [x.spot.id, x.spot.nom]))} agir={agir} /><MesDonnees etat={journal} agir={agir} recharger={rechargerJournal} /></>} />;
  else corps = <Home etat={annonce} pos={pos} posEtat={posEtat} journee={journee} semaine={semaine} jour={jour} setJour={setJour} chargement={!!pos && !meteo} infoMeteo={infoMeteo} ouvrirPosition={() => setFeuille(true)} aller={aller} photoChoisie={reglages.photo === "auto" ? null : reglages.photo} sortie={journal ? J.enCours(journal) : null} majA={majA} />;

  return (
    <div className={`app page-v3-${page}${page === "carte" ? " page-carte" : page === "meteo" ? " page-carte page-meteo" : ""}`}>
      {page !== "home" && <EnTete brandSrc={brandSrc} />}
      {horsLigne}
      <main id="contenu">{corps}</main>
      {page !== "spot" && page !== "comparer" && page !== "ajouter" && <Barre ordre={ordre} page={page} />}
      {feuille && <FeuillePosition fermer={() => setFeuille(false)} choisir={choisir} demanderAppareil={demanderAppareil} enLigne={enLigne} pos={pos} permission={permission} />}
      <p className="vh" role="status">{annonce}</p>
    </div>
  );
}

const el = document.getElementById("app");
if (el) createRoot(el).render(<App />);
