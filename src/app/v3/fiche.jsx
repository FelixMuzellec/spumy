// V3, phase 10 (reprise de conformité, 11 déc. 2026) — fiche d'un spot (P3, UX-V3 § 9, prototype validé spot.jsx) et
// « Pourquoi ? » (02 § 6). Du général au spécifique (V3-029) : sécurité et ses raisons au premier écran (SEC-04,
// AC-P3-01), note et Confiance, indicateurs du jour avec leur source et leur heure (AC-P3-02), marée phase par phase et
// fenêtres de la fiche (T-FIC-01, T-FIC-02), approche, stratégie, « Pourquoi ? » dans l'ordre du contrat (T-FIC-04),
// réglementation règle par règle avec source et date (T-FIC-03), sources. Rien n'est inventé : une rubrique sans donnée
// dit « non documenté » et sa raison (PF-01, PF-02).
import * as A from "../presentation/index.js";
import { lune } from "../../core/lune.js";
import { conditions } from "./meteo-donnees.js";
import { Icon } from "./icones.jsx";
import { conditionsHeure } from "./ecrans.jsx";
import { PHASES, champsRegle, comparer, debutCreneau, decalage, fenetresFiche, mareeDuJour, statutInfo } from "./fiche-donnees.js";

const NOMS = { fenetre: "Fenêtre de marée", coef: "Coefficient", vent: "Vent et mer", lumiere: "Lumière" };
/** Courbe de marée du jour (SPOT-09, prototype validé TideCurve) : nuit grisée, « maintenant », BM et PM avec coefficient,
 * heures favorables coloriées au palier de leur Favorabilité et écrites à côté ; modèle de marée local, sans réseau. */
export function CourbeMaree({ v, spot, registre, jour, maintenant }) {
  const m = spot ? mareeDuJour({ spot, registre, jour, creneaux: v.creneaux, ajustement: v.ajustement }) : null;
  if (!m || m.courbe.length < 2) return <section className="card" aria-labelledby="t-courbe"><h2 id="t-courbe" className="h3">Marée du jour</h2><p className="meta">Port de marée du spot inconnu : aucune courbe.</p></section>;
  const W = 340, H = 130, hs = m.courbe.map((p) => p.height), lo = Math.min(...hs), hi = Math.max(...hs);
  const x = (/** @type {number} */ t) => 12 + (t / 24) * (W - 24), y = (/** @type {number} */ h) => 100 - ((h - lo) / Math.max(0.1, hi - lo)) * 82;
  const courbe = `M${m.courbe.map((p) => `${x(p.hour).toFixed(1)},${y(p.height).toFixed(1)}`).join(" L")}`, aire = `${courbe} L${x(24)},100 L${x(0)},100 Z`;
  const ici = A.heure(maintenant).split(":").map(Number), now = ici[0] + ici[1] / 60;
  const pm = m.extremes.filter((e) => e.type === "PM"), bm = m.extremes.filter((e) => e.type === "BM");
  const etiquette = `Marée du jour à ${m.port} : ${m.extremes.map((e) => `${e.type === "PM" ? "pleine mer" : "basse mer"} ${e.heure}${e.coef ? `, coefficient ${e.coef}` : ""}`).join(" ; ")}. Heures favorables : ${m.favorables.map((f) => f.creneau).join(", ") || "aucune"}.`;
  return (
    <section className="card tide" aria-labelledby="t-courbe"><h2 id="t-courbe" className="h3">Marée et heures favorables</h2>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={etiquette} className="courbe-maree">
        <defs><clipPath id={`sous-${v.id}`}><path d={aire} /></clipPath></defs>
        {m.lever != null && <rect x={x(0)} y="6" width={x(m.lever) - x(0)} height="94" fill="var(--surface-sunken)" />}
        {m.coucher != null && <rect x={x(m.coucher)} y="6" width={x(24) - x(m.coucher)} height="94" fill="var(--surface-sunken)" />}
        {m.favorables.map((f) => <rect key={f.creneau} className="favorable" x={x(f.debut)} y="0" width={x(f.fin) - x(f.debut)} height="100" clipPath={`url(#sous-${v.id})`} fill={f.palier ? `var(--tier-${f.palier.id})` : "var(--text-muted)"} />)}
        <path d={courbe} fill="none" stroke="var(--text-primary)" strokeWidth="2.5" />
        <line x1={x(0)} x2={x(24)} y1="100" y2="100" stroke="var(--border-strong)" />
        <line x1={x(now)} x2={x(now)} y1="4" y2="100" stroke="var(--gauge-index)" strokeWidth="2" strokeDasharray="4 3" />
        <text x={Math.max(x(now) - 4, 60)} y="12" fontSize="12" textAnchor="end" fill="var(--text-secondary)">maintenant</text>
        {pm.map((e) => <text key={`p${e.dec}`} x={Math.min(x(e.dec) + 4, W - 70)} y={Math.max(y(e.h) - 4, 22)} fontSize="12" fontWeight="700" fill="var(--text-primary)">PM {e.heure}</text>)}
        {bm.map((e) => <text key={`b${e.dec}`} x={Math.min(x(e.dec) + 4, W - 70)} y="96" fontSize="12" fontWeight="700" fill="var(--text-primary)">BM {e.heure}</text>)}
        {[0, 6, 12, 18, 24].map((t) => <text key={t} x={x(t)} y="115" fontSize="12" fill="var(--text-muted)" textAnchor={t === 0 ? "start" : t === 24 ? "end" : "middle"}>{String(t).padStart(2, "0")}</text>)}
      </svg>
      <div className="row">{m.favorables.map((f) => <span key={f.creneau} className="badge info"><i className="sw" style={{ background: f.palier ? `var(--tier-${f.palier.id})` : "var(--text-muted)" }} /><span className="num">{f.creneau} · {f.texte}</span></span>)}
        {!m.favorables.length && <span className="meta">Aucune heure favorable vérifiée aujourd'hui{v.raisons[0] ? ` : ${v.raisons[0]}` : ""}.</span>}</div>
      <p className="meta">Port de référence : {m.port} ({m.methode === "harmonic" ? "modèle harmonique" : "interpolé entre ses pleines et basses mers"}), calculé sur l'appareil. {pm[0]?.coef ? `Coefficient ${pm.map((e) => e.coef).filter(Boolean).join(" et ")}. ` : ""}Grisé : nuit{m.lever != null && m.coucher != null ? ` (lever ${fmt(m.lever)}, coucher ${fmt(m.coucher)})` : ""}. Coloriées : heures favorables, à la couleur de leur palier.</p>
    </section>
  );
}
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
export function Indicateurs({ v, serie, info, jour, detail = null }) {
  const debut = v.retenu ? debutCreneau(v.retenu.creneau, serie, jour) : null;
  const c = serie && debut != null ? conditionsHeure(serie, debut) : null;
  if (!c || !info) return <section className="card" aria-labelledby="t-ind"><h2 id="t-ind" className="h3">Indicateurs du jour</h2><p className="meta">Météo inconnue à ce spot : sécurité « à vérifier ».</p></section>;
  const d = conditions({ serie, detail, info, ms: /** @type {number} */ (debut) }), L = lune(/** @type {number} */ (debut));
  const src = `${info.source}, reçue à ${A.heure(info.recupereLe)}`;
  return (
    <section className="card" aria-labelledby="t-ind"><h2 id="t-ind" className="h3">Indicateurs du jour, à {c.heure}</h2>
      <ul className="list ind-v3">
        <li><b>Vent</b> : {c.vent} <span className="meta">— {src}</span></li>
        <li><b>Vagues</b> : {c.houle} <span className="meta">— Open-Meteo Marine, reçue à {A.heure(info.recupereLe)}</span></li>
        <li><b>Ciel</b> : {c.ciel} <span className="meta">— {src}</span></li>
        <li><b>Eau</b> : {c.eau} <span className="meta">— Open-Meteo Marine, reçue à {A.heure(info.recupereLe)}</span></li>
        <li><b>Pression</b> : {A.pression(d.pression, d.tendance)} <span className="meta">— {src}</span></li>
        <li className="calcule"><b>Lune</b> : {L.nom}, éclairée à {Math.round(100 * L.eclairee)} % <span className="meta">— calculée sur l'appareil ; sans effet sur la note</span></li>
      </ul>
    </section>
  );
}
/** « Pourquoi ? » dans l'ordre du contrat (02 § 6) ; aucune part attribuée à un critère non calculé (T-FIC-04). */
export function Pourquoi({ v, alternatives = [] }) {
  const r = v.retenu;
  if (!r) return <details className="card"><summary className="row between"><b>Pourquoi ?</b><Icon name="down" /></summary><p className="meta">Aucun créneau notable aujourd'hui : rien à détailler.</p></details>;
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
        <li data-etape="publication"><b>Note publiée</b> : {v.ajustement?.applique ? `${v.ajustement.noteModele}/100 par le modèle seul` : v.fav.texte}{somme != null && p ? <> · calcul : <span className="num">arrondi({A.nombre(p.bas, 2)} × {A.nombre(somme, 1)}) = {f.valeur ?? "—"}</span></> : " · critères connus et inconnus listés ci-dessus, sans somme inventée"}</li>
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

/** Approche et stratégie de la fiche, chacune avec son statut. */
export function Terrain({ fiche }) {
  const a = fiche?.access ?? {}, st = Array.isArray(fiche?.strategies) ? fiche.strategies : [];
  const lignes = [["Stationnement", a.stationnement], ["Approche", a.approche], ["Marche", a.marche_min], ["Difficulté", a.difficulte], ["Restrictions", a.restrictions]];
  return (
    <>
      <details className="card" open><summary className="row between"><b>Approche</b><Icon name="down" /></summary>
        <ul className="list">{lignes.map(([nom, x]) => <li key={nom}><b>{nom}</b> : {x && x.statut !== "INCONNU" ? <>{A.texteFiche(x.texte)} <span className="meta">({statutInfo(x)})</span></> : <>non documenté{x?.raison ? ` : ${A.texteFiche(x.raison)}` : ""}</>}</li>)}</ul></details>
      <details className="card"><summary className="row between"><b>Stratégie</b><Icon name="down" /></summary>
        {st.length ? <ul className="list">{st.map((x, i) => <li key={i}>{A.texteFiche(x.texte)} <span className="meta">({statutInfo(x)})</span></li>)}</ul> : <p className="meta">Stratégie non documentée pour ce poste.</p>}</details>
    </>
  );
}

/** Comparaison de deux spots (P6, prototype validé Comparaison) : tableau, puis l'écart ou « Avantage non établi » et sa raison. */
export function Comparaison({ a, b, autres, choisirAutre, retour }) {
  if (!a || !b) return <div className="screen"><p role="alert">Comparaison impossible : spot introuvable.</p><button className="btn" onClick={retour}>Retour</button></div>;
  const c = comparer(a, b);
  const lignes = /** @type {[string, (v: any) => any][]} */ ([["Sécurité", (v) => v.securite.libelle], ["Favorabilité", (v) => v.fav.texte], ["Confiance", (v) => v.confiance.texte],
    ["Horaires", (v) => v.fenetre], ["Route", (v) => v.trajet], ["À vérifier", (v) => v.raisons.join(" · ") || "—"]]);
  return (
    <div className="screen comparer-v3">
      <div className="row"><button className="btn small" onClick={retour}><Icon name="left" size={18} />Retour</button></div>
      <h1>Comparer</h1>
      <p className="meta">Référence : {a.nom} · alternative : {b.nom} · même journée.</p>
      {autres.length > 0 && <label className="row">Autre spot : <select value={b.id} onChange={(e) => choisirAutre(e.target.value)}>{autres.map((x) => <option key={x.id} value={x.id}>{x.nom}</option>)}</select></label>}
      <div style={{ overflowX: "auto" }}>
        <table className="cmp">
          <thead><tr><th scope="col"><span className="vh">Critère</span></th><th scope="col">{a.nom}</th><th scope="col">{b.nom}</th></tr></thead>
          <tbody>{lignes.map(([k, f]) => <tr key={k}><th scope="row">{k}</th><td className="num">{f(a)}</td><td className="num">{f(b)}</td></tr>)}</tbody>
        </table>
      </div>
      {c.etabli ? <div className="card cmp-res"><b className="num">{c.texte}</b><span className="meta">Même fenêtre ({a.fenetre}), deux notes complètes, sécurité vérifiée des deux côtés.</span></div>
        : <div className="card zone-verify cmp-res"><b>{c.texte}</b><ul className="list">{c.raisons.map((r) => <li key={r} className={/^fenêtres différentes/.test(r) ? "fen-diff" : ""}>{r}</li>)}</ul></div>}
      <p className="meta">Aucun verdict automatique, aucun seuil de détour. La sécurité, la réglementation et l'accès ne se compensent pas.</p>
    </div>
  );
}
