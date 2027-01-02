// V3, phase 10 — Home (P1, UX-09 ; maquette de Félix, V3-028) : premier écran de l'application. Rendu aussi à la construction
// (coquille.jsx) : la marque et la photo s'affichent avant l'application (T-PERF-01, T-PERF-02).
import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { pickPhoto } from "../../design/ds/ambiance.js";
import * as A from "../presentation/index.js";
import { Bande, Disque, PHOTOS, Photo, Statut, TAILLES_CARTE, TAILLES_HERO, Vigilance, brandSrc } from "./base.jsx";
import { dangersAVenir, prochainCreneau, raisonRang, raisonsDanger, sourceTrajets } from "./journee-vue.js";
import { Icon } from "./icones.jsx";
import { LIEN_OFFSHORE, OFFSHORE_V3 } from "./nav.jsx";

// ——— Home ———

/** Jours (C-04) : Aujourd'hui, Demain, 7 jours ; le choix est gardé entre les onglets. */
export const JOURS_C04 = /** @type {const} */ ([["aujourdhui", "Aujourd'hui"], ["demain", "Demain"], ["semaine", "7 jours"]]);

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
      <div className={`htop6${pos ? " connu" : ""}`}>
        <Marque />
        <div className="modes6" role="group" aria-label="Mode">
          <a className="modecard6" aria-current="page" href="#home"><img src={brandSrc("inshore-256.webp")} alt="" width="96" height="96" /><b lang="en">Shore</b><span>Du bord · Bar</span></a>
          <a className="modecard6" href={LIEN_OFFSHORE}><img src={brandSrc("offshore-256.webp")} alt="" width="96" height="96" /><b lang="en">Offshore</b><span>{OFFSHORE_V3 ? "En bateau · Toutes espèces" : "En bateau · mode actuel"}</span></a>
        </div>
        <div className="place6 home">
          <button className="place6-f" onClick={ouvrirPosition} aria-label={`Position de référence : ${pos ? `${pos.label}, ${pos.source === "MANUAL" ? "manuelle" : "automatique"}` : "aucune"} ; modifier`}>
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
          <a className="mode6-l" aria-current="page" href="#home"><img src={brandSrc("inshore-128.webp")} alt="" width="22" height="22" /><span lang="en" className="mot-mode">Shore</span></a>
          <a className="mode6-l" href={LIEN_OFFSHORE}><img src={brandSrc("offshore-128.webp")} alt="" width="22" height="22" /><span lang="en" className="mot-mode">Offshore</span></a>
        </div>
        <button className="hbar6-place" onClick={ouvrirPosition}><Icon name="pin" size={18} /><span>{pos ? pos.label : "Position"}</span></button>
        <button className="hbar6-day" onClick={() => setJour(suivant)} aria-label={`Jour : ${JOURS_C04.find(([k]) => k === jour)?.[1]} ; passer à ${JOURS_C04.find(([k]) => k === suivant)?.[1]}`}>{JOURS_C04.find(([k]) => k === jour)?.[1]}</button>
      </div>
    </>
  );
}

/** Vue « 7 jours » (C-04) : pour chaque jour couvert par la prévision, le meilleur spot vérifié et son créneau ; sinon ce
 * qui manque, et le mieux noté des spots non vérifiés, nommé comme tel. Aucune journée n'est inventée au-delà de la prévision. */
function Semaine({ semaine, aller, choisirRang }) {
  return (
    <section className="sect" aria-labelledby="h-sem"><div><h2 className="sect-h" id="h-sem">7 jours</h2>
      <p className="sect-sub">Le meilleur spot vérifié de chaque jour, à moins d'1 h de route ; la prévision s'affine en approchant du jour.</p></div>
      <ul className="list semaine-v3">{semaine.map((d, k) => {
        const v = d.journee?.verifies[0] ?? null, c = d.journee?.candidats[0] ?? null;
        return (
          <li key={d.date} className="card jour-v3"><span className="jour-t"><b>{phraseCap(d.libelle)}</b>{d.journee && !d.journee.finie && (v || c) ? <EtatSpot v={v ?? c} nonVerifie={!v} /> : null}</span>
            {!d.journee ? <span className="meta">Prévision non disponible pour ce jour : aucune note.</span>
              : d.journee.finie ? <span>{d.journee.phrase}.</span>
              : v ? <span><a href={`#spot=${encodeURIComponent(v.id)}`} onClick={() => { choisirRang(k); aller("spot", v.id); }}>{v.nom}</a> · <span className="num">{v.fenetre}</span> · {v.fav.texte}</span>
                : <span>Aucun spot vérifié{c ? <> · le mieux noté, <b>à vérifier</b> : <a href={`#spot=${encodeURIComponent(c.id)}`} onClick={() => { choisirRang(k); aller("spot", c.id); }}>{c.nom}</a> ({c.fav.texte}) — {c.raisons[0] ?? "vérifie sur place"}</> : ""}</span>}
          </li>
        );
      })}</ul>
    </section>
  );
}

/** Marque BRAND de Home (médaillon, SPUMY et le seul slogan de l'application, PF-11), commune au haut de Home BORD et Offshore. */
function Marque() {
  return (
    <div className="hbrand6">
      <img src={brandSrc("spumy-symbole-256.webp")} srcSet={`${brandSrc("spumy-symbole-128.webp")} 128w, ${brandSrc("spumy-symbole-256.webp")} 256w`} sizes="60px" fetchpriority="low" alt="" width="60" height="60" />
      <span className="word6">SPUMY</span><span className="sep6" aria-hidden="true" />
      <p className="slogan6" lang="en"><span>Read the sea.</span><span className="o">Fish the moment.</span></p>
    </div>
  );
}

/**
 * Haut de Home en mode Offshore (prototype validé HomeBateau, qui reprend HomeTop ; P12-L01, matrice des usages de
 * docs/design/BRAND-MANIFEST.md § 6) : marque BRAND (médaillon, SPUMY, slogan de Home), puis cartes Shore et Offshore avec leurs logos,
 * Offshore choisi : le logo OFFSHORE marque l'entrée du mode BATEAU, comme INSHORE celle du BORD. Lieu et jour (écart d'écran n° 3,
 * prototype validé) : posés par l'écran « Sortir aujourd'hui ? » (bateau.jsx) ; le lieu est le départ de la sortie, le port du bateau
 * choisi (jamais la position du BORD : aucun mélange, BAT-08) ; le jour, aujourd'hui, demain ou les 7 jours. Sans eux (coquille), la marque
 * et les modes seulement.
 * @param {{ depart?: string | null, changerDepart?: (() => void) | null, jour?: string, setJour?: (j: string) => void }} p
 */
export function HautOffshore({ depart = null, changerDepart = null, jour, setJour } = {}) {
  return (
    <div className="htop6 bateau6">
      <Marque />
      <div className="modes6" role="group" aria-label="Mode">
        <a className="modecard6" href="#home"><img src={brandSrc("inshore-256.webp")} alt="" width="96" height="96" /><b lang="en">Shore</b><span>Du bord · Bar</span></a>
        <a className="modecard6" aria-current="page" href="#bateau"><img src={brandSrc("offshore-256.webp")} alt="" width="96" height="96" /><b lang="en">Offshore</b><span>En bateau · Toutes espèces</span></a>
      </div>
      {setJour && <>
        <div className="place6 home depart-b6">
          {changerDepart
            ? <button className="place6-f" onClick={changerDepart} aria-label={`Départ de la sortie : ${depart ?? "inconnu"}, port du bateau ; changer de bateau ou de port`}><Icon name="pinTarget" size={24} /><span>{depart ? `Départ : ${depart}` : "Départ inconnu"}</span></button>
            : <p className="place6-f"><Icon name="pinTarget" size={24} /><span className="ph">Départ : port du bateau choisi ci-dessous</span></p>}
        </div>
        <div className="chips6 days6" role="group" aria-label="Jour">
          {JOURS_C04.map(([k, l]) => <button key={k} className="chip6 day" aria-pressed={jour === k} onClick={() => setJour(k)}>{l}</button>)}
        </div>
      </>}
    </div>
  );
}

/** Champ de lieu des onglets Carte et Météo (C-02) : loupe et bouton de visée (maquette Carte). */
export function Champ({ pos, ouvrirPosition }) {
  return (
    <div className="place6">
      <button className="place6-f" onClick={ouvrirPosition} aria-label={`Position de référence : ${pos ? `${pos.label}, ${pos.source === "MANUAL" ? "manuelle" : "automatique"}` : "aucune"} ; modifier`}>
        <Icon name="search" size={22} /><span className={pos ? "" : "ph"}>{pos ? pos.label : "Choisir une position"}</span>
      </button>
      <button className="place6-loc" onClick={ouvrirPosition} aria-label="Me géolocaliser ou saisir une position"><Icon name="locate" size={24} /></button>
    </div>
  );
}

/** Heure de l'application (`maintenant` de main.jsx), celle du calcul de la journée : jamais l'horloge lue à part (CT-84). */
const Maintenant = createContext(0);
/** Très petit écran (320 px de large) : la ligne du danger du n° 1 y est regroupée au-delà de quatre créneaux (P12-Q9, Félix, 1er janv. 2027, 15 h 50). */
export const PETIT_ECRAN = "(max-width: 359px)", REGROUPER_AU_DELA = 4;
function usePetitEcran() {
  const [p, setP] = useState(() => { try { return matchMedia(PETIT_ECRAN).matches; } catch { return false; } });
  useEffect(() => { let m; try { m = matchMedia(PETIT_ECRAN); } catch { return undefined; } const f = () => setP(m.matches); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, []);
  return p;
}
/** Créneaux « Non recommandé » en cours ou à venir d'un spot qui ne l'est pas tout entier, sur une ligne : jamais tus sur Home quand la fiche les dit
 * (04 § 4, SEC-01, CT-59 ; même liste que la fiche, `dangersAVenir`). Ligne du n° 1 (`un`) sur un très petit écran, au-delà de quatre créneaux :
 * « Non recommandé sur N créneaux, de HH:MM à HH:MM : raison ; heures dans la fiche » (P12-Q9, « Regrouper ») ; la fiche garde chaque créneau. */
export function DangerVenir({ v, un = false }) {
  const l = dangersAVenir(v, useContext(Maintenant)), petit = usePetitEcran(); if (!l.length) return null;
  const raisons = [...new Set(l.flatMap((c) => raisonsDanger(c).map((r) => r.replace(/ à \d\d:\d\d$/, ""))))], dites = raisons.length ? ` : ${raisons.map((r) => r[0].toLowerCase() + r.slice(1)).join(" ; ")}` : "";
  if (un && petit && l.length > REGROUPER_AU_DELA) {
    const de = l[0].creneau.split("–")[0], a = l[l.length - 1].creneau.split("–").pop();
    return <p className="danger-venir dv-court dv-groupe" data-creneaux={l.length}><Icon name="stop" size={18} /><span><b>Non recommandé</b> sur {l.length} créneaux, de <span className="num nowrap">{de}</span> à <span className="num nowrap">{a}</span>{dites} ; heures dans la fiche.</span></p>;
  }
  return <p className="danger-venir dv-court"><Icon name="stop" size={18} /><span><b>Non recommandé</b> {l.map((c, i) => <span key={c.creneau}>{i ? ", " : ""}<span className="num nowrap">{c.creneau}</span></span>)}{dites}.</span></p>;
}

/** Premier spot au premier écran (AC-P1-08, CT-10) : son nom et son libellé de sécurité sous la phrase, sans défiler. Jamais d'heure pour un spot non vérifié (AP-09). */
function Premier({ j, aller }) {
  const v = j.verifies[0] ?? j.candidats[0]; if (!v) return null;
  const nv = !j.verifies.length;
  return <><a className="un6" href={`#spot=${encodeURIComponent(v.id)}`} onClick={() => aller("spot", v.id)}><span><b>{nv ? "Le mieux noté" : "N° 1"}</b> · {v.nom}</span><EtatSpot v={v} nonVerifie={nv} /></a><DangerVenir v={v} un /></>;
}
/** État de sécurité d'un spot proposé, le même partout à Home : son statut, ou « À vérifier » quand rien n'est connu contre lui (04 § 4 ; un seul mot partout, Félix, 25 déc. 2026, CT-100). */
function EtatSpot({ v, nonVerifie }) {
  return nonVerifie && !v.securite.alerte ? <span className="badge verify"><Icon name="help" size={16} dashed />À vérifier</span> : <Statut s={v.securite} />;
}

/** Une photo par carte, jamais la même sur deux cartes du même écran tant qu'il en reste (CT-29). @param {string[]} ids @param {string | null} hero @returns {Record<string, string | null>} */
export function photosDe(ids, hero) {
  const prises = hero ? [hero] : [], r = /** @type {Record<string, string | null>} */ ({});
  // P12-P01 : une carte nommée peut recevoir une image reconnaissable ; l'en exclure alourdit le premier écran au-delà de 500 Ko (569 Ko mesurés,
  // T-PERF-05) : écart ouvert, avec le haut de Home, à trancher avec Félix (photos supplémentaires, ou cartes plus légères).
  for (const id of ids) { const o = /** @type {const} */ ({ usage: "hero", mode: "bord" }), p = pickPhoto(PHOTOS, { ...o, cle: id, exclure: prises }) ?? pickPhoto(PHOTOS, { ...o, cle: id }); r[id] = p?.id ?? null; if (p) prises.push(p.id); }
  return r;
}

function CarteReco({ v, photo, aller, autres, nonVerifie = false, un = false }) {
  const raison = raisonRang(v, autres), autre = autres.find((/** @type {any} */ x) => x.id !== v.id);
  const rang = nonVerifie ? (v.placeReservee ? "À vérifier · Le plus proche" : "À vérifier") : v.placeReservee ? `${v.rang} · Le plus proche` : v.exAequo ? `${v.rang} · ex æquo` : String(v.rang);
  return (
    <article className={`rc${nonVerifie ? " nv" : ""}`} aria-label={nonVerifie ? `${v.nom}, sécurité à vérifier` : `${v.rang}. ${v.nom}`}>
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
        <div className="rc-facts num">{nonVerifie && !v.securite.alerte ? <span className="rc-nv">À vérifier</span> : <Statut s={v.securite} />}<span>{v.trajet}</span><span>Confiance {v.confiance.mot ? v.confiance.mot.toLowerCase() : "inconnue"}</span></div>
        {nonVerifie ? <span className="rc-meta">À vérifier : {v.raisons.length ? v.raisons.map((r, i) => (i ? r[0].toLowerCase() + r.slice(1) : r)).join(", ") : "sécurité du poste"}. Vérifie sur place avant de pêcher.</span>
          : v.securite.aide && <span className="rc-meta">{v.securite.aide[0].toUpperCase() + v.securite.aide.slice(1)}.</span>}
        <DangerVenir v={v} un={un} />
        {raison && <span className="rc-meta rc-raison">{raison}.</span>}
        <div className="rc-act"><a className="btn small" href={`#carte=${encodeURIComponent(v.id)}`} aria-label={`${v.nom} sur la carte`}><Icon name="map" size={18} />Sur la carte</a>
          {autre && <a className="btn small" href={`#comparer=${encodeURIComponent(`${v.id},${autre.id}`)}`} aria-label={`Comparer ${v.nom} à ${autre.nom}`}>Comparer</a>}</div>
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

/** Majuscule en tête de phrase (états de position, POS-07 : ce qui se passe, pourquoi, que faire). @param {string} x */
const phraseCap = (x) => x.charAt(0).toUpperCase() + x.slice(1);

/** Cartes « Où pêcher » d'une journée : les spots vérifiés, puis les mieux notés non vérifiés, à part (Félix, 11 déc. 2026). `titre` : jour, quand ce n'est pas celui choisi. */
function Ou({ j, quand, images, aller, titre = "Où pêcher" }) {
  const cartes = [...j.verifies, ...j.candidats];
  return (
    <>
      <div><h2 className="sect-h" id="h-reco">{titre}</h2>
        <p className="sect-sub">{j.verifies.length === 0 ? `Aucun spot vérifié à moins d'1 h de route ${quand}` : `${j.verifies.length} spot${j.verifies.length > 1 ? "s" : ""} vérifié${j.verifies.length > 1 ? "s" : ""} à moins d'1 h de route, classés par Favorabilité ; l'un très proche s'il en existe`}</p></div>
      {j.verifies.length > 0 && <div className="cards2">{j.verifies.map((v, i) => <CarteReco key={v.id} v={v} un={i === 0} photo={images[v.id]} aller={aller} autres={cartes} />)}</div>}
      {j.autresAEgalite.length > 0 && <p className="meta">+ {j.autresAEgalite.length} autres à égalité</p>}
      {j.candidats.length > 0 && (
        <>
          <div className="nv-tete"><h3 className="sect-h" id="h-nv">Sécurité à vérifier</h3>
            <p className="sect-sub">Les mieux notés, en attendant des spots vérifiés : vérifie sur place avant de pêcher. Les autres sont sur la Carte.</p></div>
          <div className="cards2" aria-labelledby="h-nv">{j.candidats.map((v, i) => <CarteReco key={v.id} v={v} nonVerifie un={!j.verifies.length && i === 0} photo={images[v.id]} aller={aller} autres={cartes} />)}</div>
        </>
      )}
    </>
  );
}

/** Le prochain créneau, au premier écran, quand il n'en reste aucun aujourd'hui. */
function Prochain({ suite }) {
  const p = prochainCreneau(suite);
  return <p className="heroc6-sub prochain-v3">{p ? <>Prochain créneau : demain, <b className="num">{p.creneau}</b>, {p.v.nom}{p.verifie ? "" : " (sécurité à vérifier)"}</> : "Aucun créneau recommandé demain : vois « 7 jours »"}</p>;
}

/** Plus aucun créneau aujourd'hui (Félix, 17 déc. 2026, 13 h 47) : Home le dit, donne le prochain (`Prochain`) et montre les cartes de demain ; ouvrir l'une d'elles passe à « Demain ». */
function Suite({ suite, images, aller, setJour }) {
  return (
    <section className="sect suite-v3" aria-labelledby="h-reco" onClickCapture={(e) => { if (/** @type {HTMLElement} */ (e.target).closest("a")) setJour("demain"); }}>
      {suite ? <Ou j={suite} quand="demain" images={images} aller={aller} titre="Où pêcher demain" /> : <h2 className="sect-h" id="h-reco">Calcul de demain…</h2>}
    </section>
  );
}

export function Home({ echec = false, bandeau = /** @type {any} */ (null), etat, pos, vigilance, posEtat, journee, suite = null, semaine, choisirRang = () => {}, jour, setJour, chargement, infoMeteo, ouvrirPosition, aller, photoChoisie, sortie, majA, maintenant = 0 }) {
  // Photo du haut stable (Félix, 28 déc. 2026, 21 h 28, P11-PERF-POS) : celle de la coquille, lue d'avance par la page (avant.js) ; elle ne change plus
  // avec la position, qui arrive désormais dès l'ouverture : aucune seconde grande photo à télécharger (T-PERF-01, T-PERF-05).
  // P12-P01 : cette photo (reconnaissable : granit) porte le nom du n° 1 ; la changer touche le haut de Home validé (Félix, 28 déc. 2026) et la
  // photo candidate sans image reconnaissable n'a ni AVIF ni la netteté voulue : écart à montrer à Félix, jamais changé d'office.
  const auto = useMemo(() => pickPhoto(PHOTOS, { usage: "hero", mode: "bord", cadre: "large", cle: "" })?.id ?? null, []);
  const hero = photoChoisie && PHOTOS.some((p) => p.id === photoChoisie) ? photoChoisie : auto;
  const top = <HomeTop pos={pos} ouvrirPosition={ouvrirPosition} jour={jour} setJour={setJour} />;
  const quand = jour === "demain" ? "demain" : "aujourd'hui";
  if (!pos) {
    return (
      <div className="screen flush home6">{top}
        <section className="heroc6" aria-label="Synthèse du jour">{hero && <Photo id={hero} sizes={TAILLES_HERO} tete />}<span className="illus6">Illustration</span>
          <div className="heroc6-in"><h1>{phraseCap(posEtat.quoi)}</h1>{posEtat.cle !== "aucune" && <p className="heroc6-sub" role="status">{phraseCap(posEtat.pourquoi)} : {posEtat.queFaire}.</p>}<p className="heroc6-sub">Aucune position n'est devinée : ni adresse IP, ni région par défaut.</p>
            <button className="btn primary" onClick={ouvrirPosition}><Icon name="pin" size={18} />Choisir une position</button></div>
        </section>
      </div>
    );
  }
  const j = journee, vu = j?.finie ? suite : j, cartes = vu ? [...vu.verifies, ...vu.candidats] : [];
  const images = photosDe(cartes.map((/** @type {any} */ v) => v.id), hero);
  return (
    <Maintenant.Provider value={maintenant}>
    <div className="screen flush home6">
      {top}
      {bandeau}
      <section className="heroc6" aria-label="Synthèse du jour">
        {hero && <Photo id={hero} sizes={TAILLES_HERO} tete />}<span className="illus6">Illustration</span>
        {/* Journée gardée pendant son nouveau calcul, seule l'heure ayant avancé (Félix, 29 déc. 2026, 15 h 10) : grisée, « Mise à jour… » sur la photo. */}
        {j?.miseAJour && <span className="maj-pill-v3" role="status">Mise à jour…</span>}
        <div className="heroc6-in">
          <h1 aria-live="polite">{echec && !j ? "Spots non calculés : recharge la page" : chargement || !j ? "Calcul des spots autour de ta position…" : j.phrase}</h1>
          {j?.finie && suite && jour !== "semaine" && <Prochain suite={suite} />}
          {j && !j.finie && !chargement && <Premier j={j} aller={aller} />}
          <p className="heroc6-sub"><Vigilance v={vigilance} /></p>
          {infoMeteo && <p className="heroc6-sub">Météo : {infoMeteo}</p>}
          {j && <Bande bande={j.bande} />}
        </div>
      </section>
      <div className="screen home">
        {sortie ? <a className="card lrow encours-v3" href="#journal"><b>Sortie en cours · {sortie.zone || "Autre endroit"}</b><span className="meta">Depuis {A.heure(sortie.debut)} <Icon name="right" size={16} /></span></a>
          : <a className="btn noter-v3" href="#journal"><Icon name="plus" size={18} />Noter une sortie</a>}
        {posEtat.cle !== "ok" && <p className="why" role="status"><Icon name="info" size={16} /> {phraseCap(posEtat.quoi)} ({posEtat.pourquoi}) : {posEtat.queFaire}.</p>}
        {jour === "semaine" && semaine ? <Semaine semaine={semaine} aller={aller} choisirRang={choisirRang} /> : !j || jour === "semaine" ? <div className="cards2" aria-busy="true" aria-label="Calcul en cours">{[0, 1, 2].map((i) => <div key={i} className="skel" style={{ height: 290 }} />)}</div> : (
          <>
            {j.finie ? <Suite suite={suite} images={images} aller={aller} setJour={setJour} /> : <section className="sect" aria-labelledby="h-reco"><Ou j={j} quand={quand} images={images} aller={aller} /></section>}
            {j.nonRecommandes.length > 0 && (
              <section className="sect" aria-labelledby="h-nr">
                <details className="card"><summary className="row between"><b id="h-nr">Non recommandés ({j.nonRecommandes.length})</b><Icon name="down" /></summary>
                  <ul className="list">{j.nonRecommandes.map((v) => <LigneSpot key={v.id} v={v} aller={aller} />)}</ul></details>
              </section>
            )}
            <p className="meta maj-v3">Liste mise à jour à <span className="num">{majA}</span>, depuis {pos.label}.</p>
            {/* Source et heure de chaque chiffre des cartes (PF-02, P12-B04) : la météo est dite sous la photo ; ici les temps de route et la marée. */}
            <p className="meta src6 src-trajets-v3">{sourceTrajets(j) ?? "Temps de route : aucun reçu."} Marée et coefficients : calculés sur l'appareil.</p>
            <p className="meta">Plus de spots : la Carte montre tous ceux à 1 h de route ou moins ; dézoome pour voir plus loin.</p>
          </>
        )}
      </div>
      <p className="vh" role="status">{etat}</p>
    </div>
    </Maintenant.Provider>
  );
}
