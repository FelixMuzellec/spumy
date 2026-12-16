// V3, phase 10 — Profil : Aide et règles, À propos (01 § arborescence ; UX-V3 § 3 ; CR-09). Du général au spécifique : la note,
// la sécurité, la Confiance, les règles, les données gardées. Aucun chiffre écrit ici à la main : paliers et seuil des
// « Favorables » viennent de la présentation unique ; aucune règle de pêche recopiée, elles sont dans la fiche de chaque spot,
// avec leur source et leur date.
import * as A from "../presentation/index.js";
import { brandSrc } from "./base.jsx";
import { Icon } from "./icones.jsx";

const lien = (/** @type {string} */ href, /** @type {string} */ t) => <a href={href} target="_blank" rel="noopener noreferrer">{t}</a>;

export function Aide() {
  return (
    <>
      <details className="card aide-v3"><summary className="row between"><b>Aide et règles</b><Icon name="down" /></summary>
        <h2 className="h3">La note (Favorabilité)</h2>
        <p>De 0 à 100, elle dit si les conditions du créneau sont bonnes pour le bar à cet endroit : marée, coefficient, lumière, vent et mer, présence selon la saison. Elle ne prédit pas une prise.</p>
        <ul className="list paliers-v3">{A.PALIERS.map((p) => <li key={p.id} className="row"><span className="pal" style={{ background: `var(--tier-${p.id})` }} aria-hidden="true" /><span><b>{p.word}</b> <span className="num meta">de {p.min} à {p.max}</span></span></li>)}</ul>
        <p>Le filtre « Favorables » garde les spots notés {A.SEUIL_FAVORABLE} ou plus, sans alerte de sécurité connue et sans rien à vérifier.</p>
        <h2 className="h3">La sécurité passe avant la note</h2>
        <p>Un spot « Non recommandé » n'est jamais proposé, même bien noté. « À vérifier » veut dire qu'une information manque ou appelle la prudence : la fiche dit laquelle. « Aucune alerte connue » n'est pas une promesse : regarde la mer et l'accès sur place, et consulte la vigilance de {lien("https://vigilance.meteofrance.fr/", "Météo-France")}. En mer ou sur la côte, les secours répondent au 196, ou au 112.</p>
        <h2 className="h3">La Confiance</h2>
        <p>Elle dit ce que vaut l'information (âge de la prévision, accord des modèles, état de la fiche). Elle ne change ni la note ni l'ordre des spots.</p>
        <h2 className="h3">Règles de pêche</h2>
        <p>Taille, quota, période et interdictions locales sont dans la fiche de chaque spot, avec leur source et leur date de vérification. Si une règle locale n'a pas été lue, la fiche le dit.</p>
        <h2 className="h3">Ta position et tes sorties</h2>
        <p>Ta position n'est pas enregistrée. Tes sorties, tes spots et tes réglages restent sur cet appareil ; « Mes données » permet de les exporter ou de les effacer.</p>
      </details>
      <section className="card apropos-v3" aria-labelledby="apr"><b id="apr">À propos</b>
        <div className="about-logo"><img src={brandSrc("spumy-logo-960.webp")} alt="SPUMY" width="960" height="802" loading="lazy" /></div>
        <p className="meta">Sources des données : vent, air, pluie, houle et température de l'eau, {lien("https://open-meteo.com/", "Open-Meteo")} (CC BY 4.0 ; modèles AROME et ECMWF) ; recherche de lieu, temps de route et fond de carte, {lien("https://www.ign.fr/", "IGN, Géoplateforme")} ; marée, calculée sur l'appareil (constantes TICON-4, CC BY 4.0) ; spots, sources citées dans chaque fiche.</p>
      </section>
    </>
  );
}
