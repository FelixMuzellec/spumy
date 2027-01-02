// MOTEUR BATEAU V3 — tes zones (marques) et ce qu'en disent tes sorties, pour la Carte BATEAU et la fiche de zone (UX-V3 § 2 B4 et B6,
// § 4 « fiche de zone » ; P12-D03, P12-D05, BAT-01, BAT-06). Indicateurs agrégés seulement (nombre de sorties, prises par espèce,
// dernière date) : jamais une note, jamais une Pertinence ; présentés « d'après tes sorties » (PF-26). Module pur.

/**
 * Bilan d'une zone d'après tes sorties : sorties notées sur cette zone, prises par espèce (somme), sorties sans prise, dernière date.
 * Une sortie d'une autre zone, ou d'une zone inconnue, n'est jamais comptée ici.
 * @param {{ id: string }} zone @param {{ zoneId: string, date: string, prises: Record<string, number> }[]} sorties
 */
export function bilanZone(zone, sorties) {
  const ici = (sorties ?? []).filter((t) => t && t.zoneId === zone.id);
  /** @type {Record<string, number>} */
  const prises = {};
  for (const t of ici) for (const [sp, n] of Object.entries(t.prises ?? {})) if (Number.isFinite(n) && n > 0) prises[sp] = (prises[sp] ?? 0) + n;
  const dates = ici.map((t) => t.date).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(String(d))).sort();
  return { sorties: ici.length, capots: ici.filter((t) => !Object.values(t.prises ?? {}).some((n) => n > 0)).length, prises, derniere: dates.at(-1) ?? null };
}

/** Heures d'un tableau de 7 jours (UX-V3 B3, BAT-01 « conditions sur 7 jours ») : chaque jour aux heures données, heure locale de Paris. */
export const HEURES_TABLEAU = Object.freeze([6, 9, 12, 15, 18]);
