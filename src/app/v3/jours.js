// V3, phase 10 — jours du calendrier de Paris, sans jamais additionner des « 24 h » : une nuit de changement d'heure en compte
// 23 ou 25, et « Demain » devenait faux (CT-25). Pur.
import { formateurDate } from "../../core/formateur.js";
const JOUR = formateurDate("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" });
const LONG = formateurDate("fr-FR", { timeZone: "Europe/Paris", weekday: "long", day: "numeric", month: "long" });
/** Jour de Paris « AAAA-MM-JJ » d'un instant. @param {number} ms */
export const jourParis = (ms) => JOUR.format(new Date(ms));
/** Jour situé n jours après. @param {string} jour @param {number} n */
export const jourPlus = (jour, n) => new Date(Date.parse(`${jour}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
/** Milieu du jour : un instant sûr pour écrire sa date. @param {string} jour */
export const midi = (jour) => Date.parse(`${jour}T12:00:00Z`);
/** « vendredi 18 décembre ». @param {string} jour */
export const dateLongue = (jour) => LONG.format(midi(jour));
/** « aujourd'hui », « demain » ou la date, vu du jour en cours. @param {string} jour @param {string} aujourdhui */
export const quandDe = (jour, aujourdhui) => (jour === aujourdhui ? "aujourd'hui" : jour === jourPlus(aujourdhui, 1) ? "demain" : dateLongue(jour));
