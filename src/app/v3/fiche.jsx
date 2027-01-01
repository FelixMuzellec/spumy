// V3, phase 10 (reprise de conformité, 11 déc. 2026) — fiche d'un spot (P3, UX-V3 § 9, prototype validé spot.jsx) et
// « Pourquoi ? » (02 § 6). Du général au spécifique (V3-029) : sécurité et ses raisons au premier écran (SEC-04,
// AC-P3-01), note et Confiance, indicateurs du jour avec leur source et leur heure (AC-P3-02), marée phase par phase et
// fenêtres de la fiche (T-FIC-01, T-FIC-02), approche, stratégie, « Pourquoi ? » dans l'ordre du contrat (T-FIC-04),
// réglementation règle par règle avec source et date (T-FIC-03), sources. Rien n'est inventé : une rubrique sans donnée
// dit « non documenté » et sa raison (PF-01, PF-02).
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import * as A from "../presentation/index.js";
import { lune } from "../../core/lune.js";
import { conditions, heuresDuJour, jourHeure, mareeA, ventPendant } from "./meteo-donnees.js";
import { Icon } from "./icones.jsx";
import { enDanger, raisonRang } from "./journee.js";
import { sourceTrajets } from "./journee-vue.js";
import { dateLongue } from "./jours.js";
import { conditionsHeure } from "./ecrans.jsx";
import { NIVEAUX, PHASES, champsRegle, comparer, debutCreneau, decalage, fenetresFiche, garderNiveau, mareeDuJour, niveauDe, reglementationCourte, statutInfo } from "./fiche-donnees.js";

const NOMS = { fenetre: "Fenêtre de marée", coef: "Coefficient", vent: "Vent et mer", lumiere: "Lumière" };
/** Courbe de marée du jour (SPOT-09, prototype validé TideCurve) : nuit grisée, « maintenant », BM et PM avec coefficient,
 * heures favorables coloriées au palier de leur Favorabilité et écrites à côté ; modèle de marée local, sans réseau. */
export function CourbeMaree({ v, spot, registre, jour, maintenant, aujourdhui = jour, serie = null, info = null }) {
  const [lu, setLu] = useState(/** @type {number | null} */ (null)); // minute lue en glissant sur la courbe (C-41, 04 § 8)
  // Heures écrites à la taille du texte (CT-70) : 13 px × corps / 16, jamais moins de 12 px ; elles suivent le réglage de taille du texte.
  const dessin = useRef(/** @type {SVGSVGElement | null} */ (null)), [vue, setVue] = useState({ larg: 340, corps: 16 });
  // Calculée une fois par jour et par spot : la mesure de la largeur du dessin ne la refait pas (T-PERF-04).
  const m = useMemo(() => (spot ? mareeDuJour({ spot, registre, jour, creneaux: v.creneaux, ajustement: v.ajustement }) : null), [spot, registre, jour, v.creneaux, v.ajustement]);
  const dessine = !!m && m.courbe.length >= 2;
  const vueLue = useRef(vue); vueLue.current = vue;
  useLayoutEffect(() => { const e = dessin.current; if (!e) return undefined;
    // Rien n'est rendu de nouveau tant que la largeur et la taille du texte ne changent pas (la page grandit sans cesse au chargement ; T-PERF-04).
    const lire = () => { const larg = e.clientWidth || 340, corps = parseFloat(getComputedStyle(document.body).fontSize) || 16, a = vueLue.current; if (a.larg !== larg || a.corps !== corps) setVue({ larg, corps }); };
    // Mesure laissée au premier rappel de l'observateur, après la mise en page du navigateur : la lire ici forçait une mise en page de toute la fiche
    // dans la même tâche (63 ms à 4 × de ralentissement ; T-PERF-04).
    const o = new ResizeObserver(lire); o.observe(e); const titre = e.closest("section")?.querySelector("h2"); if (titre) o.observe(titre); /* le titre change de hauteur avec la taille du texte */ return () => o.disconnect(); }, [dessine]);
  if (!m || m.courbe.length < 2) return <section className="card" aria-labelledby="t-courbe"><h2 id="t-courbe" className="h3">Marée</h2><p className="meta">Port de marée du spot inconnu : aucune courbe.</p></section>;
  const W = 340, hs = m.courbe.map((p) => p.height), lo = Math.min(...hs), hi = Math.max(...hs);
  const x = (/** @type {number} */ t) => 12 + (t / 24) * (W - 24), y = (/** @type {number} */ h) => 100 - ((h - lo) / Math.max(0.1, hi - lo)) * 72;
  const courbe = `M${m.courbe.map((p) => `${x(p.hour).toFixed(1)},${y(p.height).toFixed(1)}`).join(" L")}`, aire = `${courbe} L${x(24)},100 L${x(0)},100 Z`;
  const ici = A.heure(maintenant).split(":").map(Number), now = ici[0] + ici[1] / 60;
  const pm = m.extremes.filter((e) => e.type === "PM"), bm = m.extremes.filter((e) => e.type === "BM");
  const minute = lu ?? Math.round((jour === aujourdhui ? now : Math.max(0, v.retenu?.debutDec ?? 12)) * 60), hl = minute / 60, pt = hauteurA(m.courbe, hl), sens = mareeA(m, hl + 0.001);
  const cl = serie && info ? conditions({ serie, detail: null, info, ms: heuresDuJour(jour).find((t) => jourHeure(t).h === Math.floor(hl)) ?? NaN }) : null;
  const lecture = `${fmt(hl)} · ${pt == null ? "hauteur inconnue" : `${A.nombre(pt, 1)} m`}, marée ${sens?.sens ?? "inconnue"}`, meteoLue = cl ? `${A.vent({ ms: cl.vent, deg: cl.dir, rafalesMs: cl.rafales })} · ${cl.houle == null ? "houle inconnue" : `houle ${A.houle({ m: cl.houle })}`}` : "vent et houle inconnus";
  // Heures écrites hors du tracé : pleines mers au-dessus de la courbe, basses mers dessous (CT-29).
  const ancre = (/** @type {number} */ d) => (x(d) < 34 ? "start" : x(d) > W - 34 ? "end" : "middle"), borne = (/** @type {number} */ d) => Math.min(W - 4, Math.max(4, x(d)));
  // Taille en unités du dessin pour que le texte rendu fasse 13 px × (corps / 16), 12 px au moins, quelle que soit la largeur (avant : 9 px à 320 px, 41 px à l'ordinateur). Si les heures des pleines ou des basses
  // mers ne tiennent plus côte à côte (texte agrandi sur un écran étroit), elles passent sous le dessin, en texte ordinaire.
  const f = Math.max(12, 13 * (vue.corps / 16)) * (W / vue.larg), largeur = (/** @type {string} */ s) => f * 0.66 * s.length;
  const etendue = (/** @type {any} */ e, /** @type {string} */ s) => { const a = ancre(e.dec), b = borne(e.dec), l = largeur(s); return a === "start" ? [b, b + l] : a === "end" ? [b - l, b] : [b - l / 2, b + l / 2]; };
  const tient = (/** @type {any[]} */ l, /** @type {string} */ t) => l.map((e) => etendue(e, `${t} ${e.heure}`)).every(([g, d], i, r) => g >= 0 && d <= W && (i === 0 || g > r[i - 1][1] + 4));
  const dedans = tient(pm, "PM") && tient(bm, "BM"), yBM = 100 + f + 4, yH = (dedans ? yBM : 100) + f + 6, haut = f + 8, bas = yH + f * 0.3 + 4;
  const etiquette = `Marée ${jour === aujourdhui ? "du jour" : `du ${dateLongue(jour)}`} à ${m.port} : ${m.extremes.map((e) => `${e.type === "PM" ? "pleine mer" : "basse mer"} ${e.heure}${e.coef ? `, coefficient ${e.coef}` : ""}`).join(" ; ")}. Heures favorables : ${m.favorables.map((f) => f.creneau).join(", ") || "aucune"}.`;
  return (
    <section className="card tide" aria-labelledby="t-courbe"><h2 id="t-courbe" className="h3">Marée et heures favorables{jour === aujourdhui ? "" : `, ${dateLongue(jour)}`}</h2>
      <div className="courbe6"><svg ref={dessin} viewBox={`0 ${-haut} ${W} ${haut + bas}`} role="img" aria-label={etiquette} className="courbe-maree">
        <defs><clipPath id={`sous-${v.id}`}><path d={aire} /></clipPath></defs>
        {m.lever != null && <rect x={x(0)} y="6" width={x(m.lever) - x(0)} height="94" fill="var(--surface-sunken)" />}
        {m.coucher != null && <rect x={x(m.coucher)} y="6" width={x(24) - x(m.coucher)} height="94" fill="var(--surface-sunken)" />}
        {m.favorables.map((f) => <rect key={f.creneau} className="favorable" x={x(f.debut)} y="0" width={x(f.fin) - x(f.debut)} height="100" clipPath={`url(#sous-${v.id})`} fill={f.palier ? `var(--tier-${f.palier.id})` : "var(--text-muted)"} />)}
        <path d={courbe} fill="none" stroke="var(--text-primary)" strokeWidth="2.5" />
        <line x1={x(0)} x2={x(24)} y1="100" y2="100" stroke="var(--border-strong)" />
        {jour === aujourdhui && <line x1={x(now)} x2={x(now)} y1="4" y2="100" stroke="var(--gauge-index)" strokeWidth="2" strokeDasharray="4 3" />}
        {lu != null && <g><line x1={x(hl)} x2={x(hl)} y1="4" y2="100" stroke="var(--text-primary)" strokeWidth="1.5" />{pt != null && <circle cx={x(hl)} cy={y(pt)} r="5" fill="var(--surface-card)" stroke="var(--text-primary)" strokeWidth="2.5" />}</g>}
        {dedans && pm.map((e) => <text key={`p${e.dec}`} x={borne(e.dec)} y="-4" fontSize={f} fontWeight="700" textAnchor={ancre(e.dec)} fill="var(--text-primary)">PM {e.heure}</text>)}
        {dedans && bm.map((e) => <text key={`b${e.dec}`} x={borne(e.dec)} y={yBM} fontSize={f} fontWeight="700" textAnchor={ancre(e.dec)} fill="var(--text-primary)">BM {e.heure}</text>)}
        {[0, 6, 12, 18, 24].map((t) => <text key={t} x={x(t)} y={yH} fontSize={f} fill="var(--text-muted)" textAnchor={t === 0 ? "start" : t === 24 ? "end" : "middle"}>{String(t).padStart(2, "0")}</text>)}
      </svg>
        <input type="range" className="courbe-lire" min="0" max="1439" step="10" value={minute} aria-label="Heure à lire sur la courbe de marée" aria-valuetext={`${lecture}, ${meteoLue}`} onChange={(e) => setLu(Number(e.target.value))} /></div>
      {!dedans && <p className="courbe-extremes num" aria-hidden="true">{m.extremes.map((e) => `${e.type}\u00a0${e.heure}`).join(" · ")}</p>}
      <p className="courbe-lu"><b className="num">{lecture}</b><br /><span className="meta">{meteoLue}{lu == null ? (jour === aujourdhui ? " · maintenant (trait pointillé) ; glisse sur la courbe pour une autre heure" : " · glisse sur la courbe pour une autre heure") : ""}</span></p>
      <div className="row">{m.favorables.map((f) => <span key={f.creneau} className="badge info"><i className="sw" style={{ background: f.palier ? `var(--tier-${f.palier.id})` : "var(--text-muted)" }} /><span className="num">{f.creneau} · {f.texte}</span></span>)}
        {v.creneaux.filter(enDanger).map((/** @type {any} */ c) => <span key={c.creneau} className="badge danger retire"><Icon name="stop" size={16} /><span className="num">{c.creneau} · non recommandé</span></span>)}
        {!m.favorables.length && <span className="meta">Aucune heure favorable vérifiée ce jour-là{v.raisons[0] ? ` : ${v.raisons[0]}` : ""}.</span>}</div>
      <p className="meta">Port de référence : {m.port} ({m.methode === "harmonic" ? "modèle harmonique" : "interpolé entre ses pleines et basses mers"}), calculé sur l'appareil. {pm[0]?.coef ? `${pm.length > 1 ? "Coefficients du jour, un par pleine mer" : "Coefficient du jour"} : ${pm.filter((e) => e.coef).map((e) => `${e.coef} (${e.heure})`).join(", ")} ; chaque créneau est noté avec celui de sa marée. ` : ""}Grisé : nuit{m.lever != null && m.coucher != null ? ` (lever ${fmt(m.lever)}, coucher ${fmt(m.coucher)})` : ""}. Coloriées : heures favorables, à la couleur de leur palier.</p>
    </section>
  );
}
/** Hauteur d'eau à une heure décimale, interpolée entre les points de la courbe. @param {{ hour: number, height: number }[]} c @param {number} h */
const hauteurA = (c, h) => { const k = c.findIndex((p) => p.hour >= h); if (k < 0) return c[c.length - 1]?.height ?? null; const b = c[k], a = c[Math.max(0, k - 1)]; return a === b ? b.height : a.height + ((b.height - a.height) * (h - a.hour)) / (b.hour - a.hour); };
/** Heure décimale → « HH:MM ». @param {number} h */
const fmt = (h) => `${String(Math.floor(h)).padStart(2, "0")}:${String(Math.round((h % 1) * 60) % 60).padStart(2, "0")}`;

/** Marée phase par phase : approche et fenêtres lues dans la fiche (tide_approaches.<phase>), sinon « non documentée ». */
export function MareeFiche({ fiche }) {
  const ta = fiche?.tide_approaches ?? {};
  const fenetres = fenetresFiche(fiche);
  return (
    <section className="card" aria-labelledby="t-maree"><h2 id="t-maree" className="h3">Marée : approche selon le moment de la marée</h2>
      <ul className="list">{PHASES.map(([k, nom]) => { const p = ta[k];
        return <li key={k} className="maree-phase" data-phase={k}><b>{nom}</b> : {p && p.statut !== "INCONNU" ? <>{A.texteFiche(p.texte)} <span className="meta">({statutInfo(p)})</span></> : <>non documentée{p?.raison ? ` : ${A.texteFiche(p.raison)}` : ""}</>}</li>; })}</ul>
      <h3 className="h4">Fenêtres de la fiche</h3>
      {fenetres.length ? <ul className="list">{fenetres.map((w) => <li key={w.id} className="fenetre-fiche"><span className="num">{decalage(w)}</span> · {A.texteFiche(w.libelle)}{w.priorite === "prime" ? " · la meilleure" : ""} <span className="meta">({statutInfo(w)})</span></li>)}</ul>
        : <p className="fenetre-fiche">Fenêtre non déterminable : aucune fenêtre de marée documentée pour ce poste{ta.coefficients?.raison ? ` (${A.texteFiche(ta.coefficients.raison)})` : ""}.</p>}
      <p className="meta">Heures du jour : « Créneaux du jour », calculés depuis la marée du port de référence.</p>
    </section>
  );
}

/** Indicateurs du jour à l'heure du créneau retenu, chacun avec sa source et l'heure de réception (AC-P3-02). */
export function Indicateurs({ v, serie, info, jour, detail = null, aujourdhui = jour }) {
  const debut = v.retenu ? debutCreneau(v.retenu.creneau, serie, jour, v.retenu.debutMs) : null;
  const c = serie && debut != null ? conditionsHeure(serie, debut) : null;
  if (!c || !info) return <section className="card" aria-labelledby="t-ind"><h2 id="t-ind" className="h3">Indicateurs du jour</h2><p className="meta">Météo inconnue à ce spot : sécurité « à vérifier ».</p></section>;
  const d = conditions({ serie, detail, info, ms: /** @type {number} */ (debut) }), L = lune(/** @type {number} */ (debut));
  const src = d.source ?? info.source;
  return (
    <section className="card" aria-labelledby="t-ind"><h2 id="t-ind" className="h3">Indicateurs du jour{jour === aujourdhui ? "" : ` (${dateLongue(jour)})`}, à {c.heure}</h2>
      <ul className="list ind-v3">
        <li><b>Vent</b> : {c.vent} <span className="meta">— {src}</span></li>
        <li><b>Vagues</b> : {c.houle} <span className="meta">— Open-Meteo Marine, reçue à {A.heure(info.marineLe ?? info.recupereLe)}</span></li>
        <li><b>Ciel</b> : {c.ciel} <span className="meta">— {src}</span></li>
        <li><b>Eau</b> : {c.eau} <span className="meta">— Open-Meteo Marine, reçue à {A.heure(info.marineLe ?? info.recupereLe)}</span></li>
        <li><b>Pression</b> : {A.pression(d.pression, d.tendance)} <span className="meta">— {src}</span></li>
        <li className="calcule"><b>Lune</b> : {L.nom}, éclairée à {Math.round(100 * L.eclairee)} % <span className="meta">— calculée sur l'appareil ; sans effet sur la note</span></li>
      </ul>
    </section>
  );
}
/** « Pourquoi ? » dans l'ordre du contrat (02 § 6) ; aucune part attribuée à un critère non calculé (T-FIC-04). */
export function Pourquoi({ v, alternatives = [] }) {
  const r = v.retenu;
  if (!r) return <details className="card"><summary className="row between"><b>Pourquoi ?</b><Icon name="down" /></summary><p className="meta">Aucun créneau notable ce jour-là : rien à détailler.</p></details>;
  const ev = r.ev, f = ev.favorabilite, p = f.presence;
  const connus = f.criteres.filter((c) => typeof c.pts === "number"), inconnus = f.criteres.filter((c) => typeof c.pts !== "number");
  const somme = inconnus.length === 0 ? connus.reduce((a, c) => a + c.pts, 0) : null;
  const dims = Object.entries(ev.confiance.dims ?? {});
  return (
    <details className="card pourquoi-v3"><summary className="row between"><b>Pourquoi ?</b><Icon name="down" /></summary>
      <ol className="list">
        <li data-etape="regle"><b>Règle générale</b> : la Favorabilité dit, de 0 à 100, si le créneau est bon pour le bar du bord ; c'est la somme des critères (fenêtre de marée, coefficient, vent et mer, lumière), multipliée par la présence du bar selon la saison ou l'eau. La sécurité est jugée à part et ne se compense jamais.</li>
        <li data-etape="securite"><b>Sécurité</b> : {ev.securite.libelle}{ev.securite.raisons.length > 0 && <> — {ev.securite.raisons.map((x) => `${A.raisonAVerifier(x.texte)} (${A.texteSource(x.source)})`).join(" ; ")}</>}
          {ev.securite.prudences.map((x, i) => <span key={i}> ; prudence : {x.texte} ({A.texteSource(x.source)})</span>)} ; non évalués : {A.texteSource(ev.securite.nonEvalues.join(", "))}</li>
        <li data-etape="fenetre"><b>Fenêtre</b> : créneau retenu <span className="num">{r.creneau}</span></li>
        <li data-etape="presence"><b>Présence du bar</b> : {p ? <>facteur de {A.nombre(p.bas, 2)}{p.haut !== p.bas ? ` à ${A.nombre(p.haut, 2)}` : ""} ({p.par === "eau" ? "température de l'eau" : "saison"}{p.plancherAbri ? ", plancher de l'abri" : ""})</> : "inconnue"}</li>
        {connus.map((c) => <li key={c.cle} data-etape="critere"><b>{NOMS[c.cle] ?? c.cle}</b> : {A.nombre(c.pts, c.pts % 1 ? 1 : 0)} / {c.max} — {A.texteSource(c.raison)}</li>)}
        <li data-etape="manquants"><b>Critères manquants</b> : {inconnus.length ? inconnus.map((c) => `${NOMS[c.cle] ?? c.cle} (inconnu, 0 à ${c.max})`).join(" ; ") : "aucun"}</li>
        <li data-etape="publication"><b>Note publiée</b> : {v.ajustement?.applique ? `${v.ajustement.noteModele}/100 par le modèle seul` : v.fav.texte}{v.fav.niveau === "classe" ? " · Confiance trop faible pour publier un chiffre" : somme != null && p ? <> · calcul : <span className="num">arrondi({A.nombre(p.bas, 2)} × {A.nombre(somme, 1)}) = {f.valeur ?? "—"}</span></> : " · critères connus et inconnus listés ci-dessus, sans somme inventée"}</li>
        {v.ajustement?.applique && <li data-etape="ajustement"><b>Tes sorties</b> : la note théorique {v.ajustement.noteModele} est multipliée par {A.nombre(v.ajustement.multiplicateur, 2)} = {v.fav.nombre}. Environ {Math.round(100 * v.ajustement.part)} % du chiffre vient de tes {v.ajustement.sorties} sorties ici{v.ajustement.limiteParBorne ? " ; limité par la borne de prudence (0,8 à 1,25)" : ""}.</li>}
        <li data-etape="confiance"><b>Confiance par dimension</b> : {dims.map(([k, x]) => `${k === ev.confiance.limitante.dimension ? ev.confiance.limitante.nom : k === ev.confiance.deuxieme.dimension ? ev.confiance.deuxieme.nom : k} ${x}`).join(" · ")} ; la plus basse, {ev.confiance.limitante.nom}, fait la Confiance ({ev.confiance.score}) · elle ne change pas le rang</li>
        <li data-etape="rang"><b>Rang</b> : {typeof v.rang === "number" ? `n° ${v.rang} des spots vérifiés à 1 h de route ou moins` : v.aVerifier ? "hors du classement des spots vérifiés : à vérifier" : "hors du classement"}</li>
        <li data-etape="alternatives"><b>Alternatives</b> : {alternatives.length ? alternatives.map((x) => `${x.nom} (${x.fav.texte})`).join(" ; ") : "aucune autre à 1 h de route ou moins"}</li>
      </ol>
    </details>
  );
}

/** Réglementation règle par règle : contenu, source et date de vérification (T-FIC-03, AC-P3-03). */
export function Reglementation({ fiche, sources }) {
  const r = Array.isArray(fiche?.regulations) ? fiche.regulations : [];
  return (
    <details className="card" open><summary className="row between"><b>Réglementation</b><Icon name="down" /></summary>
      {r.length === 0 ? <p className="regle-v3">Réglementation locale non lue : sécurité « à vérifier ».</p> : <ul className="list">{r.map((x, i) => {
        const champs = champsRegle(x);
        return <li key={i} className="regle-v3">{A.texteFiche(x.texte)}{champs.length > 0 && <span className="meta"> ({champs.join(" ; ")})</span>}
          <span className="meta src-v3"> — source : {(x.sources ?? []).map((s) => A.texteFiche(sources?.[s]?.texte ?? s)).join(", ") || "non citée"} · {statutInfo(x)}</span></li>; })}</ul>}
    </details>
  );
}

/** Sources de la fiche, avec leur éditeur (registre des sources). */
export function Sources({ fiche, sources }) {
  const ids = [...new Set(JSON.stringify(fiche ?? {}).match(/"src-[\w-]+"/g)?.map((x) => x.slice(1, -1)) ?? [])];
  return (
    <details className="card"><summary className="row between"><b>Sources ({ids.length})</b><Icon name="down" /></summary>
      <ul className="list">{ids.map((id) => { const s = sources?.[id]; return <li key={id} className="meta">{s?.url ? <a href={s.url} rel="noopener noreferrer" target="_blank">{A.texteFiche(s.texte)}</a> : A.texteFiche(s?.texte ?? id)}</li>; })}</ul>
    </details>
  );
}

/**
 * Approche et stratégie de la fiche (C-43, CT-17), en trois niveaux : « Vue rapide » dit quoi faire, « Détails » tout ce que la fiche
 * documente ou non, « Expert » ajoute le statut et les sources de chaque ligne. Le choix est gardé par spot ; une restriction d'accès
 * connue est toujours montrée.
 */
export function Terrain({ fiche, sources = null }) {
  const id = String(fiche?.id ?? ""), [niveau, setNiveau] = useState(() => niveauDe(id)), onglets = useRef(/** @type {(HTMLButtonElement | null)[]} */ ([]));
  const choisir = (/** @type {typeof niveau} */ n) => { setNiveau(n); garderNiveau(id, n); };
  const clavier = (/** @type {React.KeyboardEvent} */ e, /** @type {number} */ i) => { const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (!d) return; e.preventDefault(); const k = (i + d + 3) % 3; choisir(NIVEAUX[k][0]); onglets.current[k]?.focus(); };
  const a = fiche?.access ?? {}, st = Array.isArray(fiche?.strategies) ? fiche.strategies : [], connu = (/** @type {any} */ x) => x && x.statut !== "INCONNU", expert = niveau === "expert";
  const lignes = /** @type {[string, any][]} */ ([["Stationnement", a.stationnement], ["Approche", a.approche], ["Marche", a.marche_min], ["Difficulté", a.difficulte], ["Restrictions", a.restrictions]]);
  const montrees = niveau === "rapide" ? lignes.filter(([nom, x]) => nom === "Approche" || (nom === "Marche" && connu(x)) || (nom === "Restrictions" && connu(x))) : lignes;
  const Origine = (/** @type {{ x: any }} */ { x }) => (expert ? <span className="meta"> ({statutInfo(x)}{(x.sources ?? []).length ? ` ; ${x.sources.map((/** @type {string} */ s) => A.texteFiche(sources?.[s]?.texte ?? s)).join(", ")}` : x.source_texte ? ` ; ${A.texteFiche(x.source_texte)}` : ""})</span> : null);
  const texte = (/** @type {string} */ nom, /** @type {any} */ x) => (niveau === "rapide" && nom === "Marche" && typeof x.valeur === "number" ? `${x.valeur} min à pied depuis le stationnement` : A.texteFiche(x.texte));
  return (
    <section className="card niveaux-v3" aria-labelledby="t-app"><h2 id="t-app" className="h3">Approche et stratégie</h2>
      <div className="seg2" role="tablist" aria-label="Niveau de lecture">{NIVEAUX.map(([k, l], i) => <button key={k} id={`niv-${k}`} role="tab" aria-selected={niveau === k} aria-controls="niv-corps" tabIndex={niveau === k ? 0 : -1} ref={(e) => { onglets.current[i] = e; }} onKeyDown={(e) => clavier(e, i)} onClick={() => choisir(k)}>{l}</button>)}</div>
      <div id="niv-corps" role="tabpanel" aria-labelledby={`niv-${niveau}`} data-niveau={niveau}>
        <h3 className="h4">Approche</h3>
        <ul className="list">{montrees.map(([nom, x]) => <li key={nom}><b>{nom}</b> : {connu(x) ? <>{texte(nom, x)}<Origine x={x} /></> : <>non documenté{niveau !== "rapide" && x?.raison ? ` : ${A.texteFiche(x.raison)}` : ""}</>}</li>)}</ul>
        <h3 className="h4">Stratégie</h3>
        {st.length ? <ul className="list">{(niveau === "rapide" ? st.slice(0, 1) : st).map((/** @type {any} */ x, /** @type {number} */ i) => <li key={i}>{A.texteFiche(x.texte)}<Origine x={x} /></li>)}</ul> : <p className="meta">Stratégie non documentée pour ce poste.</p>}
        {niveau === "rapide" && <p className="meta">{st.length > 1 ? `${st.length - 1} autre${st.length > 2 ? "s" : ""} point${st.length > 2 ? "s" : ""} de stratégie et le stationnement : « Détails ».` : "Stationnement et le reste : « Détails »."}</p>}
      </div>
    </section>
  );
}

/** Comparaison de deux spots (P6, prototype validé Comparaison) : tableau, puis l'écart ou « Avantage non établi » et sa raison. */
/** `sourceNotes` : source et heure de la météo des notes ; `majA` : heure du calcul des notes (PF-02, P12-B04). */
export function Comparaison({ a, b, autres, choisirAutre, retour, serieDe = () => null, ficheDe = () => null, quand = "aujourd'hui", sourceNotes = /** @type {string | null} */ (null), majA = /** @type {string | null} */ (null) }) {
  if (!a || !b) return <div className="screen"><p role="alert">Comparaison impossible : spot introuvable.</p><button className="btn" onClick={retour}>Retour</button></div>;
  const c = comparer(a, b);
  const lignes = /** @type {[string, (v: any) => any][]} */ ([["Sécurité", (v) => v.securite.libelle], ["Favorabilité", (v) => v.fav.texte], ["Confiance", (v) => v.confiance.texte],
    ["Horaires", (v) => v.fenetre], ["Vent pendant la fenêtre", (v) => (v.retenu ? ventPendant(serieDe(v.id), v.retenu) : "fenêtre inconnue")],
    ["Route", (v) => { const s = sourceTrajets([v]); return s ? `${v.trajet} (${s.replace(/^Temps de route : /, "").replace(/\.$/, "")})` : v.trajet; }], ["Kilomètres", (v) => (typeof v.km === "number" ? `${A.nombre(v.km, 1)} km` : "inconnus tant que l'itinéraire n'est pas reçu")], ["Réglementation", (v) => reglementationCourte(ficheDe(v.id))], ["Raison du rang", (v) => raisonRang(v, [a, b]) ?? "—"], ["À vérifier", (v) => v.raisons.join(" · ") || "—"]]);
  return (
    <div className="screen comparer-v3">
      <div className="row"><button className="btn small" onClick={retour}><Icon name="left" size={18} />Retour</button></div>
      <h1>Comparer</h1>
      <p className="meta">Référence : {a.nom} · alternative : {b.nom} · même journée, {quand}.</p>
      {autres.length > 0 && <label className="row">Autre spot : <select value={b.id} onChange={(e) => choisirAutre(e.target.value)}>{autres.map((x) => <option key={x.id} value={x.id}>{x.nom}</option>)}</select></label>}
      <div style={{ overflowX: "auto" }}>
        <table className="cmp">
          <thead><tr><th scope="col"><span className="vh">Critère</span></th><th scope="col">{a.nom}</th><th scope="col">{b.nom}</th></tr></thead>
          <tbody>{lignes.map(([k, f]) => <tr key={k}><th scope="row">{k}</th><td className="num">{f(a)}</td><td className="num">{f(b)}</td></tr>)}</tbody>
        </table>
      </div>
      {c.etabli ? <div className="card cmp-res"><b className="num">{c.texte}</b><span className="meta">{c.km ? `Soit ${c.km} (itinéraires IGN). ` : "Kilomètres inconnus tant que les deux itinéraires ne sont pas reçus. "}Même fenêtre ({a.fenetre}), deux notes complètes, sécurité vérifiée des deux côtés.</span></div>
        : <div className="card zone-verify cmp-res"><b>{c.texte}</b><ul className="list">{c.raisons.map((r) => <li key={r} className={/^fenêtres différentes/.test(r) ? "fen-diff" : ""}>{r}</li>)}</ul></div>}
      <p className="meta">Aucun verdict automatique, aucun seuil de détour. La sécurité, la réglementation et l'accès ne se compensent pas.</p>
      <p className="meta src6 src-cmp-v3">{sourceNotes ? `Vent et notes : météo ${sourceNotes}` : "Vent et notes : aucune prévision reçue"}{majA ? ` ; notes calculées sur l'appareil à ${majA}` : ""} ; horaires : marée calculée sur l'appareil.</p>
    </div>
  );
}
