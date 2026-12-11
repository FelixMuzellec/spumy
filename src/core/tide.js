// Marée du guide V2 : les fonctions de `maree.js`, liées aux ports du guide (SITE_CONFIG). Mêmes exports qu'avant la
// phase 10 ; les exports déclarés ici l'emportent sur ceux de `export *` (même nom).
import { SITE } from "SITE_CONFIG";
import { portExtremes as extremesDe, portLag as retardDe, tideDay as jourDe } from "./maree.js";
export * from "./maree.js";

export const portExtremes = (key, ms0, ms1) => extremesDe(key, ms0, ms1, SITE.tide.ports);
export const portLag = (key) => retardDe(key, SITE.tide.ports);
/** Marée d'une journée au port `key` du guide (voir `maree.js`, tideDay). */
export const tideDay = (dateISO, key, coefOverride) => jourDe(dateISO, key, coefOverride, SITE.tide.ports);
