// V3, phase 10 — onglet Météo, la vue conditions (P5 ; MET-01, MET-03 à MET-05 ; C-27 à C-29 ; V3-028, V3-029). Du général au
// spécifique : la carte du vent au premier écran (jour et heure choisis), puis le panneau du spot touché (sécurité d'abord),
// puis, sous la carte, comment chaque élément a pesé dans la note, avec la formule, la règle sourcée et son niveau de
// preuve. Chaque valeur a sa source et son heure ; une donnée absente est dite inconnue. Mise en page du prototype validé
// (carte6.jsx Meteo, Panel, MeteoSections), données réelles.
import { formateurDate } from "../../core/formateur.js";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ILLUSTRATION as IL } from "../../design/v3/tokens.js";
import { lireVent } from "../../core/meteo/openmeteo.js";
import { km } from "../../core/routage/routage.js";
import { heuresSoleil } from "../../core/soleil.js";
import * as A from "../presentation/index.js";
import { Vigilance } from "./base.jsx";
import { Carte, PW, Pastille, basVisible } from "./carte.jsx";
import { mareeDuJour } from "./fiche-donnees.js";
import { securiteHeure } from "../../bord/v3/index.js";
import { Icon } from "./icones.jsx";
import { jourPlus, midi } from "./jours.js";
import { autourDesSpots, lieuxDuVent, avertissement, champ, ciel, conditions, couvre, explication, grille, heuresDuJour, jourHeure, mareeA, sansEffet } from "./meteo-donnees.js";
import { CoucheVent } from "./vent.jsx";
import { Effet, Niveau, Regle } from "./regle.jsx";

export { Effet, Niveau, Regle }; // sans Leaflet, pour la fiche (regle.jsx ; CT-74)

const JOURS = /** @type {const} */ ([["aujourdhui", "Aujourd'hui"], ["demain", "Demain"], ["semaine", "7 jours"]]);
const COURT = formateurDate("fr-FR", { timeZone: "Europe/Paris", weekday: "short", day: "numeric" });
const deux = (/** @type {number} */ h) => String(h).padStart(2, "0");
const hhmm = (/** @type {number} */ h) => { const t = Math.round(h * 60); return `${deux(Math.floor(t / 60) % 24)}:${deux(t % 60)}`; };
const ptsTexte = (/** @type {number} */ x) => A.nombre(x, x % 1 ? 1 : 0);



/** Vent de la zone affichée : grille demandée quand la vue sort de la précédente, une fois par heure au plus. */
function useVent({ enLigne, maintenant }) {
  const [etat, setEtat] = useState(/** @type {{ g: any, parId: Record<string, any>, echec: boolean } | null} */ (null));
  const cache = useRef(new Map()), g0 = useRef(/** @type {any} */ (null)), vue = useRef(/** @type {any} */ (null)), attente = useRef(/** @type {any} */ (null));
  const demander = useCallback(async () => {
    const b = vue.current; if (!b) return;
    if (couvre(g0.current?.g, b) && Date.now() - g0.current.at < 36e5) return;
    if (!navigator.onLine) return;
    const g = grille(b); if (!g) return;
    const marque = { g, at: Date.now() }; g0.current = marque;
    const r = await lireVent(g.points, { fetch: (u, i) => fetch(u, i), maintenantMs: Date.now(), cache: cache.current });
    if (g0.current !== marque) return; // une vue plus récente a été demandée
    const recu = Object.values(r.parId).some(Boolean);
    if (!recu) g0.current = null; else if (r.erreurs.length) marque.at -= 55 * 6e4; // une partie n'a pas répondu : nouvel essai dans 5 minutes
    setEtat((x) => (recu ? { g, parId: r.parId, echec: false } : x ? { ...x, echec: true } : { g, parId: {}, echec: true }));
  }, []);
  const surCadre = useCallback((/** @type {any} */ b) => { vue.current = b; clearTimeout(attente.current); attente.current = setTimeout(demander, 350); }, [demander]);
  useEffect(() => () => clearTimeout(attente.current), []);
  useEffect(() => { if (enLigne) demander(); }, [enLigne, maintenant, demander]);
  return { vent: etat, surCadre };
}

/** Pictogramme du ciel : soleil ou lune, nuages et pluie selon les données ; rien si le ciel est inconnu. */
function PictoCiel({ c, nuit }) {
  const inconnu = c.nuages == null && c.pluie == null;
  if (inconnu) return <span className="sky6 inconnu6"><Icon name="help" size={36} dashed /></span>;
  const pluie = c.pluie != null && c.pluie >= 0.1, nuage = pluie || (c.nuages ?? 0) >= 20, astre = !pluie && (c.nuages ?? 0) < 90;
  return (
    <svg className="sky6" viewBox="0 0 96 72" aria-hidden="true">
      <defs><radialGradient id="sol6"><stop offset="0" stopColor={IL.sunCore} /><stop offset="1" stopColor={IL.sunEdge} /></radialGradient>
        <linearGradient id="nua6" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={IL.cloudTop} /><stop offset="1" stopColor={IL.cloudBottom} /></linearGradient></defs>
      {astre && (nuit ? <path d="M46 10a17 17 0 1 0 8 30A19 19 0 0 1 46 10z" fill={IL.cloudBottom} />
        : <><g stroke={IL.sunRay} strokeWidth="3" strokeLinecap="round">{[0, 45, 90, 135, 180, 225, 270, 315].map((a) => { const r = (a * Math.PI) / 180, x = nuage ? 38 : 48, y = nuage ? 24 : 36; return <line key={a} x1={x + Math.cos(r) * 17} y1={y + Math.sin(r) * 17} x2={x + Math.cos(r) * 23} y2={y + Math.sin(r) * 23} />; })}</g>
          <circle cx={nuage ? 38 : 48} cy={nuage ? 24 : 36} r="13" fill="url(#sol6)" /></>)}
      {nuage && <path d="M30 52h44a12 12 0 0 0 0-24 16 16 0 0 0-30-4 11 11 0 0 0-14 28z" fill="url(#nua6)" stroke="var(--v6-line-2)" />}
      {pluie && <g stroke={IL.rain} strokeWidth="2.6" strokeLinecap="round">{[40, 50, 60, 70].map((x, i) => <line key={x} x1={x} y1={58 + (i % 2) * 2} x2={x - 3} y2={66 + (i % 2) * 2} />)}</g>}
    </svg>
  );
}

/** Panneau du spot touché (C-28, AC-P5-01) : sécurité, ciel, air, eau, vent, rafales, houle, pression, marée ; puis la note. */
function Panneau({ v, fermer, c, S, X, maree, nuit, versPourquoi, haut, caches = [] }) {
  const raison = S?.raisons.filter((/** @type {any} */ r) => r.etat === S.etat).map((/** @type {any} */ r) => A.raisonAVerifier(r.texte))[0];
  const rs = S ? A.securite(S.etat, { prudences: S.prudences.length, alerte: S.signe }) : null;
  const lignes = /** @type {[any, string, string, number | null][]} */ ([
    ["thermo", "Air", c.air == null ? "inconnu" : `${A.nombre(c.air, 1)} °C`, null],
    ["waves", "Eau", c.eau == null ? "inconnue" : A.eau(c.eau), null],
    ["arrow", "Vent", c.vent == null ? "inconnu" : `${A.noeuds(c.vent)} nœuds${c.dir == null ? "" : ` de ${A.cardinal(c.dir)}`}`, c.dir],
    ["wind", "Rafales", c.rafales == null ? "inconnues" : c.vent != null && c.rafales < c.vent ? `lue plus faible que le vent (${A.noeuds(c.rafales)} nœuds), écartée` : `${A.noeuds(c.rafales)} nœuds`, null],
    ["waves", "Houle", c.houle == null ? "inconnue" : A.houle({ m: c.houle }), null],
    ["gauge", "Pression", c.pression == null ? "inconnue" : A.pression(c.pression, c.tendance), null],
    ["tide", "Marée", maree ? `${maree.sens}${maree.suivante ? `, ${maree.suivante}` : ""}` : "inconnue", null],
  ]);
  // Carte plus haute que la partie vue (paysage, texte agrandi) : le panneau s'arrête au-dessus de la barre d'onglets et défile dans son cadre (contrôle n° 5, CT-106).
  const moi = useRef(/** @type {HTMLElement | null} */ (null)), [bas, setBas] = useState(/** @type {number | null} */ (null)), [serre, setSerre] = useState(false);
  useLayoutEffect(() => {
    const cadre = /** @type {HTMLElement | null} */ (moi.current?.offsetParent ?? null); if (!cadre) return;
    const c = cadre.getBoundingClientRect(), vu = basVisible(c.top) - c.top;
    const b = vu < c.height - 48 ? Math.round(c.height - vu + 8) : null; if (b !== bas) setBas(b);
    // Très peu de place (paysage et texte doublé) : la sécurité passe avant le nom, qui reste dans le nom lu du panneau (Félix, 24 déc. 2026 : moins d'éléments).
    const s = b != null && vu - (moi.current?.offsetTop ?? 0) < 200; if (s !== serre) setSerre(s);
  });
  return (
    <aside className="panel6" ref={moi} tabIndex={-1} style={{ width: PW, top: haut, ...(bas != null ? { bottom: bas } : {}) }} aria-label={`Conditions à ${v.nom}, à ${c.heure}`} onKeyDown={(e) => e.key === "Escape" && fermer()}>
      {!serre && <div className="panel6-h"><b>{v.nom}</b><Pastille v={v} choisi={false} surChoix={() => {}} decor /></div>}
      <p className="p6-sec"><Icon name="shield" size={17} /><span><b>Sécurité à {c.heure}</b> : {rs ? <>{rs.libelle.toLowerCase()}{rs.alerte && <b aria-hidden="true"> !</b>}<br /><span className="meta">{raison ?? rs.aide}</span></> : "inconnue"}</span></p>
      {caches.length > 0 && <p className="p6-caches"><b className="bang-lg" aria-hidden="true">!</b> Danger avéré aussi sous ce panneau : {caches.length > 3 ? `${caches.slice(0, 3).join(", ")} et ${caches.length - 3} autre${caches.length > 4 ? "s" : ""}` : caches.join(", ")}. Ferme le panneau pour les voir.</p>}
      {serre && <div className="panel6-h"><b>{v.nom}</b><Pastille v={v} choisi={false} surChoix={() => {}} decor /></div>}
      <PictoCiel c={c} nuit={nuit} />
      <p className="sky6-t">{ciel(c)}</p>
      <p className="sky6-s num">{c.heure} · pluie {c.pluie == null ? "inconnue" : `${A.nombre(c.pluie, 1)} mm/h`}</p>
      <ul className="p6-rows">{lignes.map(([ic, l, val, deg]) => (
        <li key={l}><span className="p6-ic" style={deg != null ? { transform: `rotate(${deg + 180}deg)` } : undefined}><Icon name={ic} size={17} /></span><span><span className="p6-l">{l}</span> : <span className="p6-v num">{val}</span></span></li>))}</ul>
      {X && (
        <div className="why6p">
          <b className="why6p-t">{X.formule ? `Pourquoi ${X.formule.note}` : "Ce qui pèse"}, de <span className="num">{X.creneau}</span></b>
          <p className="why6p-s">Ce créneau : {v.securite.libelle.toLowerCase()}.</p>
          <ul>{X.criteres.map((x) => (
            <li key={x.cle} className={x.pts == null ? "ex" : ""}><span>{x.nom}</span><span className="num">{x.pts == null ? "inconnu" : `${ptsTexte(x.pts)}/${x.max}`}</span>{x.pts != null && <i className="bar6" aria-hidden="true"><i style={{ width: `${(x.pts / x.max) * 100}%` }} /></i>}</li>))}</ul>
          {X.formule && <p className="why6p-f">Somme <b className="num">{ptsTexte(X.formule.somme)}</b> × présence <b className="num">{A.nombre(X.formule.presence, 2)}</b> = <b className="num">{X.formule.note}</b></p>}
          <button className="why6p-more" onClick={versPourquoi}>Pourquoi ces points<Icon name="down" size={16} /></button>
        </div>
      )}
      <p className="p6-src">{c.source ? <>Pour {c.heure}. {c.source} ; eau et houle : {c.sourceMer}. Marée : calculée sur l'appareil.</> : "Aucune prévision reçue pour ce spot."}</p>
      <button className="p6-fermer" onClick={fermer}>Fermer</button>
    </aside>
  );
}

/** Sous la carte : « Comment la météo a pesé » (C-29, MET-05, AC-P5-02). */
function Pese({ v, X, c }) {
  return (
    <section className="sec6" aria-labelledby="h-meteo">
      <div className="sec6-head">
        <span className="eyebrow6">La note · {v.nom}</span>
        <h2 id="h-meteo" tabIndex={-1}>Comment la météo a pesé</h2>
        <p className="intro6">Règle générale : quatre critères donnent chacun des points au meilleur créneau du jour (100 au plus), puis leur somme est multipliée par la présence du bar en cette saison. Un critère est dit favorable à partir des deux tiers de ses points, défavorable à un tiers ou moins. La sécurité est jugée à part et ne se compense jamais.</p>
        {!X ? <p className="why">{v.fenetre}. Aucune note à détailler pour ce jour.</p> : (
          <div className="formula6" data-formule={X.formule ? X.formule.note : "sans-somme"}>
            <p className="f6-eq"><b className="num">{v.fav.texte}</b> · créneau <b className="num">{X.creneau}</b></p>
            <div className="f6-bar" aria-hidden="true">{X.criteres.map((x) => <span key={x.cle} className={`f6-seg${x.pts == null ? " out" : ""}`} style={{ flexGrow: x.max }}><i style={{ width: `${((x.pts ?? 0) / x.max) * 100}%` }} /></span>)}</div>
            <ul className="f6-legend num">{X.criteres.map((x) => <li key={x.cle} style={{ flexGrow: x.max }}><em><b>{x.pts == null ? "–" : ptsTexte(x.pts)}</b>/{x.max}</em><span>{x.cle === "coef" ? "Coef." : x.nom}</span></li>)}</ul>
            {v.ajustement?.applique && <p className="f6-eq" data-ajustement="">Puis tes sorties : note théorique <b className="num">{v.ajustement.noteModele}</b> × <b className="num">{A.nombre(v.ajustement.multiplicateur, 2)}</b> = <b className="num">{v.fav.nombre}</b>/100.</p>}
            {X.formule ? <p className="f6-eq">Somme des points : <b className="num">{ptsTexte(X.formule.somme)}</b> sur 100.<br />Favorabilité : arrondi de <b className="num">{A.nombre(X.formule.presence, 2)}</b> (présence) × <b className="num">{ptsTexte(X.formule.somme)}</b> = <b className="num">{X.formule.note}</b>/100.</p>
              : X.classe ? <p className="f6-eq">Confiance trop faible pour publier un chiffre : seul le mot est donné. Les points de chaque critère restent lisibles ci-dessous.</p>
              : <p className="f6-eq">Connus : {X.criteres.filter((x) => x.pts != null).map((x) => `${x.nom} ${ptsTexte(x.pts)}/${x.max}`).join(", ") || "aucun"}. Inconnus : {X.inconnus.map((x) => `${x.nom} (0 à ${x.max})`).join(", ") || (X.presence ? "présence du bar" : "aucun")}. Aucune somme n'est écrite tant qu'il en manque un.</p>}
          </div>)}
      </div>
      {X && <ol className="w6">
        {X.criteres.map((x) => (
          <li key={x.cle} className="w6-row" data-critere={x.cle}>
            <div className="w6-h"><h3>{x.nom}</h3><span className="w6-n num">{x.pts == null ? "inconnu" : <><b>{ptsTexte(x.pts)}</b>/{x.max}</>}</span></div>
            <Effet e={x.sens} />
            {x.pts != null && <span className="bar6 lg" aria-hidden="true"><i style={{ width: `${(x.pts / x.max) * 100}%` }} /></span>}
            <p><b>Ce jour-là.</b> {x.jour[0].toUpperCase() + x.jour.slice(1)}{x.pts == null ? ` : le critère peut valoir de 0 à ${x.max}.` : ` : ${ptsTexte(x.pts)} sur ${x.max}.`}</p>
            <p><b>Pourquoi ce critère compte.</b> {x.poids[0].toUpperCase() + x.poids.slice(1)}</p>
            <details className="why6"><summary>Barème et règle sourcée</summary><p><b>Barème</b> (hypothèse de départ, à éprouver sur tes sorties). {x.bareme}.</p><Regle regle={x.regle} /></details>
          </li>))}
        {X.presence && <li className="w6-row" data-critere="presence">
          <div className="w6-h"><h3>Présence du bar</h3><span className="w6-n num">× <b>{A.nombre(X.presence.bas, 2)}{X.presence.haut !== X.presence.bas ? ` à ${A.nombre(X.presence.haut, 2)}` : ""}</b></span></div>
          <p><b>Ce jour-là.</b> {X.presence.haut !== X.presence.bas ? "La température de l'eau est inconnue : la présence reste une fourchette." : `C'est ${X.presence.par} qui limite${c.eau != null ? ` (eau à ${A.eau(c.eau)})` : ""}${X.presence.abri ? " ; plancher d'hiver d'un abri" : ""}.`}</p>
          <p><b>Pourquoi elle multiplie la note.</b> Une partie des bars quitte la côte l'hiver pour frayer au large, et l'eau froide ralentit ceux qui restent : sans poisson, de bonnes conditions n'y changent rien. On retient le plus bas des deux, saison ou eau.</p>
          <details className="why6"><summary>Barème et règles sourcées</summary><p><b>Barème.</b> {X.bareme}.</p><Regle regle={X.presence.saison} /><Regle regle={X.presence.regle} /></details>
        </li>}
      </ol>}
    </section>
  );
}
/** Éléments affichés sans effet sur la note : jamais un effet sans règle qui l'établisse (MET-05). */
function SansEffet({ c, K }) {
  return (
    <div className="ctx6" data-sans-effet=""><h3>Affichés, sans effet sur la note</h3>
      {sansEffet(c, K).map((i) => <div key={i.cle}><p><b>{i.nom} · <span className="num">{i.valeur}</span>.</b> {i.pourquoi}</p>{i.regle && <details className="why6"><summary>Ce qu'on en sait</summary><Regle regle={i.regle} /></details>}</div>)}
      <p className="src6">{c.source ? `Pour ${c.heure}. ${c.source} ; houle : ${c.sourceMer}.` : "Aucune prévision reçue."}</p>
    </div>
  );
}

/** Résumé du lieu (MET-04) : conditions au poste connu le plus proche de la position, courbes du jour, soleil et vigilance. */
function Resume({ v, dist, serie, c, jour, ms, vigilance }) {
  const sol = heuresSoleil(jour, v.lat, v.lon), hs = heuresDuJour(jour);
  const val = (/** @type {any} */ col) => hs.map((t) => { const i = serie ? serie.t.indexOf(t / 1000) : -1; return i >= 0 && typeof col?.[i] === "number" ? A.noeuds(col[i]) : null; });
  const vent = val(serie?.principal.vent), raf = val(serie?.principal.rafales), W = 340, H = 120;
  const connus = [...vent, ...raf].filter((x) => x != null), max = Math.max(10, Math.ceil(Math.max(0, .../** @type {number[]} */ (connus)) / 10) * 10);
  const x = (/** @type {number} */ i) => 26 + (i / Math.max(1, hs.length - 1)) * (W - 34), y = (/** @type {number} */ k) => 90 - (k / max) * 78;
  const trace = (/** @type {(number | null)[]} */ l) => { let d = ""; l.forEach((k, i) => { if (k != null) d += `${d && l[i - 1] != null ? "L" : "M"}${x(i).toFixed(1)},${y(k).toFixed(1)} `; }); return d; };
  const ici = hs.findIndex((t) => t === ms);
  return (
    <section className="sec6 resume6" aria-labelledby="h-lieu">
      <div className="sec6-head"><span className="eyebrow6">Autour de ta position</span><h2 id="h-lieu">Conditions à {c.heure}, {COURT.format(ms)}</h2>
        <p className="intro6">Prises au poste connu le plus proche : {v.nom}, à {A.nombre(dist, 1)} km de ta position.</p></div>
      <ul className="res6 num">
        <li><b>Vent</b>{A.vent({ ms: c.vent, deg: c.dir, rafalesMs: c.rafales })}</li>
        <li><b>Mer</b>{A.houle({ m: c.houle })}</li>
        <li><b>Eau</b>{A.eau(c.eau)}</li>
        <li><b>Air</b>{c.air == null ? "température inconnue" : `${A.nombre(c.air, 1)} °C`}</li>
        <li><b>Pression</b>{A.pression(c.pression, c.tendance)}</li>
        <li><b>Pluie</b>{c.pluie == null ? "inconnue" : `${A.nombre(c.pluie, 1)} mm dans l'heure`}</li>
        <li><b>Soleil</b>{sol.sunrise == null || sol.sunset == null ? "inconnu" : `lever ${hhmm(sol.sunrise)}, coucher ${hhmm(sol.sunset)}`}</li>
        <li><b>Vigilance</b><Vigilance v={vigilance} court /></li>
      </ul>
      {connus.length > 1 ? (
        <figure className="fig6"><figcaption>Vent et rafales du jour, en nœuds</figcaption>
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Vent moyen de ${Math.min(...vent.filter((k) => k != null))} à ${Math.max(...vent.filter((k) => k != null))} nœuds, rafales jusqu'à ${Math.max(...raf.filter((k) => k != null), 0)} nœuds.`}>
            {[0, max / 2, max].map((k) => <g key={k}><line x1="26" x2={W - 8} y1={y(k)} y2={y(k)} stroke="var(--v6-line-2)" /><text x="22" y={y(k) + 4} fontSize="12" textAnchor="end" fill="var(--v6-ink-2)">{k}</text></g>)}
            <path d={trace(raf)} fill="none" stroke="var(--v6-ink-3)" strokeWidth="2" strokeDasharray="4 3" /><path d={trace(vent)} fill="none" stroke="var(--v6-ink)" strokeWidth="2.5" />
            {ici >= 0 && <line x1={x(ici)} x2={x(ici)} y1="8" y2="90" stroke="var(--v6-orange)" strokeWidth="2" />}
            {[0, 6, 12, 18, 23].map((k) => <text key={k} x={x(k)} y="108" fontSize="12" textAnchor={k === 23 ? "end" : "middle"} fill="var(--v6-ink-2)">{deux(k)}</text>)}
          </svg><p className="src6">Trait plein : vent moyen ; pointillé : rafales ; trait orange : heure choisie.</p></figure>) : <p className="meta">Aucune prévision de vent pour ce jour.</p>}
      <p className="src6">{c.source ? `${c.source} ; mer et eau : ${c.sourceMer}. Soleil : calculé sur l'appareil.` : "Aucune prévision reçue."}</p>
    </section>
  );
}

/** @type {WeakMap<object, Map<string, { serie: any, registre: any, S: any }>>} */
const SECURITES = new WeakMap();
/**
 * Sécurité d'un spot à l'heure affichée : le moteur tel quel (securiteHeure), gardé pour les mêmes entrées exactes (même spot, même série, même registre,
 * même heure, même vigilance) : un temps de route reçu ne fait pas tout recalculer (T-PERF-04). Aucune règle n'est changée.
 * @param {any} spot @param {Parameters<typeof securiteHeure>[1]} o
 */
function securiteGardee(spot, o) {
  const cle = `${o.ms}|${o.dateISO}|${o.heure}|${o.maintenantMs}|${JSON.stringify(o.vigilance ?? null)}`;
  let m = SECURITES.get(spot); if (!m) { m = new Map(); SECURITES.set(spot, m); }
  const g = m.get(cle); if (g && g.serie === o.serie && g.registre === o.registre) return g.S;
  const S = securiteHeure(spot, o); if (m.size >= 48) m.delete(/** @type {string} */ (m.keys().next().value)); m.set(cle, { serie: o.serie, registre: o.registre, S });
  return S;
}

/**
 * Onglet Météo. @param {any} p jour : « aujourdhui », « demain » ou « semaine » ; rang : jour de la semaine choisi (0 à 6) ;
 * heure : heure de Paris choisie (null : l'heure en cours), gardée d'un jour et d'un onglet à l'autre (MET-01).
 */
export function Meteo({ journee, meteo, pos, enLigne, maintenant, jour, setJour, rang, setRang, heure, setHeure, aller, ouvrirPosition, cibleDe, Champ, surVue, spots, registre, connaissances: K, vigilancePour, vigilance = null }) {
  const { vent, surCadre: demanderVent } = useVent({ enLigne, maintenant });
  // Zone affichée, pour l'avertissement de vent fort (Félix, 26 déc. 2026 : il disparaît quand la zone et les spots affichés ne sont pas concernés).
  const [cadreVu, setCadreVu] = useState(/** @type {{ sud: number, nord: number, ouest: number, est: number } | null} */ (null));
  const surCadre = useCallback((/** @type {any} */ b) => { setCadreVu(b); demanderVent(b); }, [demanderVent]);
  const [choisi, setChoisi] = useState(/** @type {string | null} */ (null));
  const decal = jour === "demain" ? 1 : jour === "semaine" ? rang : 0;
  const jourISO = jourPlus(jourHeure(maintenant).jour, decal);
  const heures = useMemo(() => heuresDuJour(jourISO), [jourISO]);
  const h = heure ?? jourHeure(maintenant).h;
  const ms = heures.find((t) => jourHeure(t).h === h) ?? heures[0];
  const f = useMemo(() => (vent ? champ(vent.g, vent.parId, ms) : null), [vent, ms]);
  const points = vent ? Object.values(vent.parId).filter(Boolean) : [];
  // Avertissement de vent fort : lu seulement aux nœuds de la grille qui entourent les spots montrés dans la zone affichée (ceux à 1 h de
  // route ou moins, « Non recommandés » compris) ; sans position, ou sans spot dans la vue, aucun avertissement. La sécurité de chaque spot reste dite par sa pastille (« ! »).
  const proches0 = lieuxDuVent(journee, pos, spots); // ceux que la carte montre d'office ; pendant la préparation, tout le catalogue (CT-118)
  const concernes = vent && cadreVu ? autourDesSpots(vent.g, vent.parId, proches0.filter((v) => v.lat >= cadreVu.sud && v.lat <= cadreVu.nord && v.lon >= cadreVu.ouest && v.lon <= cadreVu.est)) : [];
  const auVent = (/** @type {"vent" | "rafales"} */ k) => concernes.map((p) => { const i = p.t.indexOf(ms / 1000); return i >= 0 ? p[k][i] : null; });
  const alerte = avertissement(auVent("vent"), auVent("rafales"));
  const modeles = [...new Set(points.map((p) => p.modele[p.t.indexOf(ms / 1000)]).filter(Boolean))];
  const recu = points.length ? Math.max(...points.map((p) => p.recupereLe)) : null;
  const attribution = modeles.length ? `Vent : ${modeles.join(", ")}, ${A.age((maintenant - (recu ?? maintenant)) / 6e4)}` : vent?.echec || !enLigne ? "Vent : aucune donnée reçue" : "Vent : en cours de lecture";
  const vues = useMemo(() => (journee ? [...journee.top, ...journee.documentes, ...journee.aVerifier, ...journee.nonRecommandes, ...journee.exclus] : []), [journee]);
  const proches = journee ? [...journee.top, ...journee.documentes, ...journee.aVerifier] : [];
  const foyer = vues.find((v) => v.id === choisi) ?? proches[0] ?? null;
  const donnees = (/** @type {any} */ v) => {
    const c = conditions({ serie: meteo?.series?.[v.id] ?? null, detail: meteo?.details?.[v.id] ?? null, info: meteo?.infos?.[v.id] ?? null, ms });
    const spot = spots.find((/** @type {any} */ s) => s.spot.id === v.id)?.spot;
    const m = spot && registre ? mareeDuJour({ spot, registre, jour: jourISO, creneaux: [] }) : null;
    const S = spot && registre ? securiteGardee(spot, { ms, dateISO: jourISO, heure: h, registre, serie: meteo?.series?.[v.id] ?? null, maintenantMs: maintenant, vigilance: vigilancePour(v) }) : null;
    return { c, S, maree: m ? mareeA(m, h + 0.001) : null, nuit: m?.lever != null && m?.coucher != null ? h < m.lever || h > m.coucher : false };
  };
  const X = foyer ? explication(foyer, K) : null;
  // Danger à l'heure affichée (vent, houle, marée) : la pastille le dit par « ! », sa note reste celle du meilleur créneau (CT-51).
  const danger = useMemo(() => { const ids = new Set(), raisons = /** @type {Map<string, string>} */ (new Map()), lus = new Map(spots.map((/** @type {any} */ s) => [s.spot.id, s.spot]));
    for (const v of registre ? vues : []) { const serie = meteo?.series?.[v.id], spot = lus.get(v.id); if (!serie || !spot) continue; const S = securiteGardee(spot, { ms, dateISO: jourISO, heure: h, registre, serie, maintenantMs: maintenant, vigilance: vigilancePour(v) }); if (S.signe && (S.etat === "DANGER" || S.etat === "BLOCKED")) { ids.add(v.id); const r = S.raisons.find((/** @type {any} */ x) => x.etat === S.etat); if (r) raisons.set(v.id, A.raisonAVerifier(r.texte)); } }
    return { ids, raisons, heure: `${deux(h)}:00` }; }, [vues, spots, registre, meteo, ms, jourISO, h, maintenant, vigilance]); // eslint-disable-line react-hooks/exhaustive-deps -- `vigilancePour` change à chaque affichage ; `vigilance` (l'objet reçu) le remplace : une vigilance reçue refait le calcul (CT-119)
  const pres = useMemo(() => { if (!pos || !vues.length) return null; let b = null; for (const v of vues) { if (!meteo?.series?.[v.id]) continue; const d = km(pos, v); if (!b || d < b.d) b = { v, d }; } return b; }, [pos, vues, meteo]);
  const versPourquoi = () => { const e = document.getElementById("h-meteo"); e?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }); e?.focus({ preventScroll: true }); };
  const couche = (/** @type {any} */ p) => <CoucheVent m={p.m} w={p.w} h={p.h} cle={p.vue} ox={p.ox} oy={p.oy} champ={f} />;
  const entete = (
    <>
      <div className="chips6" role="group" aria-label="Jour">{JOURS.map(([k, l]) => <button key={k} className="chip6 day" aria-pressed={jour === k} onClick={() => setJour(k)}>{l}</button>)}</div>
      {jour === "semaine" && <div className="chips6 jours7" role="group" aria-label="Jour de la semaine">{Array.from({ length: 7 }, (_, k) => <button key={k} className="chip6" aria-pressed={rang === k} onClick={() => setRang(k)}>{COURT.format(midi(jourPlus(jourHeure(maintenant).jour, k)))}</button>)}</div>}
      <div className="heure6"><label htmlFor="h-vent"><span className="vh">Heure affichée : </span><b className="num">{deux(h)}:00</b></label>
        <input id="h-vent" type="range" min="0" max="23" step="1" value={h} style={/** @type {any} */ ({ "--lu": `${(h / 23) * 100}%` })} aria-valuetext={`${deux(h)} heures`} onChange={(e) => setHeure(Number(e.target.value))} />
        {heure != null && <button className="heure6-now" onClick={() => setHeure(null)}>Maintenant</button>}</div>
      {alerte && <p className="rule6 alerte6 alerte6-haut" role="status"><Icon name="warn" size={18} /> {alerte}</p>}
    </>
  );
  const D = foyer ? donnees(foyer) : null;
  return (
    <Carte journee={journee} pos={pos} enLigne={enLigne} choisi={choisi} setChoisi={setChoisi} aller={aller} ouvrirPosition={ouvrirPosition} cibleDe={cibleDe} Champ={Champ} surVue={surVue}
      meteo={{ couche, entete, danger, attribution, surCadre, panneau: (/** @type {any} */ v, /** @type {() => void} */ fermer, /** @type {number} */ haut, /** @type {string[]} */ caches) => <Panneau v={v} fermer={fermer} haut={haut} caches={caches} X={explication(v, K)} versPourquoi={versPourquoi} {...donnees(v)} /> }}
      dessous={<>
        {/* Petit téléphone ou texte agrandi (Félix, 24 déc. 2026) : le bandeau quitte le haut de la carte et se lit juste dessous ; chaque spot en danger garde son « ! » (CT-95). */}
        {alerte && <p className="rule6 alerte6 alerte6-bas" role="status"><Icon name="warn" size={18} /> {alerte}</p>}
        {journee && (
        <>
          {foyer && D && <Pese v={foyer} X={X} c={D.c} />}
          {foyer && D && <div className="sec6 suite6"><SansEffet c={D.c} K={K} /></div>}
          {pres && <Resume v={pres.v} dist={pres.d} serie={meteo?.series?.[pres.v.id] ?? null} c={donnees(pres.v).c} jour={jourISO} ms={ms} vigilance={vigilancePour(pres.v)} />}
        </>)}</>} />
  );
}
