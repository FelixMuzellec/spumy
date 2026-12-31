// V3, phase 12 — rubrique « Mes bateaux » du Profil (P12-D01, T-BAT-08 ; prototype validé, misc.jsx Profil « Mes bateaux ») : le bateau
// enregistré, ses caractéristiques en mots, modifier ou retirer (avec confirmation). « Sortir aujourd'hui ? » le propose par défaut ;
// sans lui, la saisie pour la sortie reste possible. Aucun verdict ici. Gardé sur l'appareil seulement.
import { useState } from "react";
import { CATEGORIES, ARMEMENT_MILLES } from "../../bateau/v3/parametres.js";
import { ARMEMENTS, effacerProfil, garderProfil, lirePoint, lireProfil, resumeBateau } from "./bateau-profil.js";

/** @param {{ annoncer?: (t: string) => void }} p */
export function MesBateaux({ annoncer = () => {} }) {
  const [profil, setProfil] = useState(lireProfil), [edition, setEdition] = useState(false), [retrait, setRetrait] = useState(false);
  const [f, setF] = useState({ categorie: "", armement: "", port: "", vitesse: "", tempsMax: "" });
  const ouvrir = () => { setF({ categorie: profil?.categorie ?? "", armement: profil?.armement ?? "", port: profil?.port ? `${profil.port.lat}, ${profil.port.lon}` : "", vitesse: profil?.vitesseNoeuds ? String(profil.vitesseNoeuds) : "", tempsMax: profil?.tempsMaxMin ? String(profil.tempsMaxMin) : "" }); setEdition(true); };
  const maj = (/** @type {string} */ k) => (/** @type {any} */ e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const p = { categorie: f.categorie, armement: f.armement, port: lirePoint(f.port), vitesseNoeuds: Number(f.vitesse.replace(",", ".")) || null, tempsMaxMin: Number(f.tempsMax) || null };
  // Une saisie illisible n'est jamais perdue en silence : l'enregistrement est refusé et le champ nommé (revue R2).
  const illisibles = [f.port.trim() && !p.port ? "port (latitude, longitude)" : null, f.vitesse.trim() && !(p.vitesseNoeuds && p.vitesseNoeuds > 0) ? "vitesse" : null, f.tempsMax.trim() && !(p.tempsMaxMin && p.tempsMaxMin > 0) ? "temps de route" : null].filter(Boolean);
  const garder = () => { if (illisibles.length) { annoncer(`Bateau non enregistré : ${illisibles.join(", ")} illisible.`); return; } if (garderProfil(p)) { setProfil(p); setEdition(false); annoncer("Bateau enregistré sur cet appareil."); } else annoncer("Bateau non enregistré : catégorie et armement sont nécessaires."); };
  return (
    <section className="card mes-bateaux-v3" aria-labelledby="h-bateaux"><b id="h-bateaux">Mes bateaux</b>
      {profil ? <p className="meta" data-bateau="">Mon bateau (par défaut) : {resumeBateau(profil)}</p> : <p className="meta">Aucun bateau enregistré. Le mode Offshore te le demandera, ou tu peux le saisir pour une sortie.</p>}
      {!edition && <div className="row"><button className="btn" onClick={ouvrir}>{profil ? "Modifier" : "Ajouter mon bateau"}</button>
        {profil && !retrait && <button className="btn ghost" onClick={() => setRetrait(true)}>Retirer</button>}</div>}
      {retrait && <div className="row" role="group" aria-label="Confirmer le retrait"><span className="meta">Retirer ce bateau de l'appareil ?</span>
        <button className="btn" onClick={() => { if (effacerProfil()) { setProfil(null); annoncer("Bateau retiré de cet appareil."); } setRetrait(false); }}>Oui, retirer</button>
        <button className="btn ghost" onClick={() => setRetrait(false)}>Annuler</button></div>}
      {edition && <div className="mes-bateaux-form">
        <label className="field">Catégorie de conception (plaque du constructeur)<select value={f.categorie} onChange={maj("categorie")}><option value="">Choisir</option>{Object.keys(CATEGORIES).map((c) => <option key={c} value={c}>{c}</option>)}</select></label>
        <label className="field">Armement de sécurité<select value={f.armement} onChange={maj("armement")}><option value="">Choisir</option>{Object.keys(ARMEMENT_MILLES).map((a) => <option key={a} value={a}>{ARMEMENTS[/** @type {keyof typeof ARMEMENTS} */ (a)]}</option>)}</select></label>
        <label className="field">Port ou cale de départ (latitude, longitude)<input value={f.port} onChange={maj("port")} inputMode="decimal" placeholder="48.38, -4.49" /></label>
        <label className="field">Vitesse de croisière (nœuds)<input value={f.vitesse} onChange={maj("vitesse")} inputMode="decimal" /></label>
        <label className="field">Temps de route maximal (minutes)<input value={f.tempsMax} onChange={maj("tempsMax")} inputMode="numeric" /></label>
        {illisibles.length > 0 && <p className="meta" role="status">Illisible : {illisibles.join(", ")}. Corrige-le pour enregistrer.</p>}
        <div className="row"><button className="btn primary" disabled={!f.categorie || !f.armement || illisibles.length > 0} onClick={garder}>Enregistrer</button><button className="btn ghost" onClick={() => setEdition(false)}>Annuler</button></div>
      </div>}
    </section>
  );
}
