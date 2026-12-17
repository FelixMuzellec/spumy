// Phase 10 V3 — aide au grammage (src/app/v3/grammage.js ; spécification docs/specifications-v3/09-AIDE-GRAMMAGE.md, AG-01 à AG-09).
// Usage : node tests/grammage-v3.mjs
import { noter } from "./controles.mjs";
import { COURANT, SOURCE, grammage } from "../src/app/v3/grammage.js";

let pass = 0, fail = 0;
const t = (nom, ok, detail = "") => { noter(nom, ok); if (ok) pass++; else { fail++; console.log(`✗ ${nom}${detail ? ` — ${detail}` : ""}`); } };
const g = (x) => grammage({ profondeurM: 3, courantKn: 0.5, technique: "lineaire", vent: "calme", volume: "moyen", ...x });

t("AG-01 : sans profondeur ni courant, aucun repère : ce qui manque est dit", grammage({}).etat === "incomplet" && grammage({}).manque.length === 2 && grammage({}).reperes.length === 0);
t("AG-02 : bord, 1 à 4 m, courant faible : départ 5 g en linéaire, plage 3 à 10 g", g({}).etat === "repere" && g({}).reperes[0].depart === 5 && g({}).reperes[0].bas === 3 && g({}).reperes[0].haut === 10);
t("AG-02 : grattage 2 g de plus (7 g), slug à la volée 2 g de moins (3 g)", g({ technique: "grattage" }).reperes[0].depart === 7 && g({ technique: "slug" }).reperes[0].depart === 3);
t("AG-03 : au-delà de 4 m, seule la base « 1 g par mètre » (6 m → 6 g), sans plage inventée", g({ profondeurM: 6 }).reperes[0].depart === 6 && g({ profondeurM: 6 }).reperes[0].bas === null);
const e = g({ courantKn: 1.5 });
t("AG-04 : entre 1 et 2 nœuds : les deux repères montrés, mention « entre les deux », aucune valeur intermédiaire", e.etat === "entre" && e.reperes.length === 2 && e.reperes.map((r) => r.depart).join() === "5,20" && /entre le courant faible/.test(e.explication.join()) && /INFÉRÉ/.test(e.explication.join()));
t("AG-04 : bornes : 0,99 nœud faible ; 1 nœud entre ; 1,99 entre ; 2 soutenu ; 4 soutenu ; 4,01 aucun", g({ courantKn: 0.99 }).etat === "repere" && g({ courantKn: 0.99 }).reperes[0].depart === 5
  && g({ courantKn: 1 }).etat === "entre" && g({ courantKn: 1.99 }).etat === "entre" && g({ courantKn: 2 }).reperes[0].depart === 20 && g({ courantKn: 4 }).etat === "repere" && g({ courantKn: 4.01 }).etat === "aucun");
t("AG-05 : au-delà de 4 nœuds, aucun repère, et l'écran le dit", g({ courantKn: 5 }).reperes.length === 0 && /Au-delà de 4 nœuds/.test(g({ courantKn: 5 }).explication.join()));
t("AG-06 : courant soutenu : repère bateau 10 m dit comme tel ; grattage 25 g, volée 20 g", /bateau, sur 10 m de fond/.test(g({ courantKn: 3 }).reperes[0].libelle) && g({ courantKn: 3, technique: "grattage" }).reperes[0].depart === 25 && g({ courantKn: 3 }).reperes[0].depart === 20);
t("AG-07 : « le haut de la plage » seulement quand une plage est donnée (CT-30)", /haut de la plage, vers 10 g/.test(g({ vent: "vent" }).remarques[0]) && [{ courantKn: 3 }, { profondeurM: 8 }].every((x) => !/plage/.test(g({ vent: "vent", ...x }).remarques[0]) && g({ vent: "vent", ...x }).reperes.every((r) => r.haut == null)));
t("AG-07 : vent et gros volume : vers le haut de la plage, sans gramme inventé", g({ vent: "vent", volume: "gros" }).remarques.length === 3 && g({ vent: "vent", volume: "gros" }).reperes[0].depart === g({}).reperes[0].depart);
t("AG-08 : source primaire citée (auteur, éditeur, date, lien)", SOURCE.auteur === "Thierry Cendrier" && SOURCE.date === "2024-06-06" && /^https:\/\/www\.peche\.com\/article\/34833\//.test(SOURCE.url));
t("AG-09 : explication de la règle générale au cas présent", /^Règle générale/.test(g({}).explication[0]) && g({}).explication.length >= 2);
t("bornes du courant de la source : faible < 1, soutenu de 2 à 4", COURANT.faibleSous === 1 && COURANT.soutenuDe === 2 && COURANT.soutenuA === 4);
t("profondeur hors repères (sous 1 m) : aucun repère", g({ profondeurM: 0.5 }).etat === "aucun");
console.log(`[grammage-v3] ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
