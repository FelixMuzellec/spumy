// Phase 10 V3 — heure des suites d'écran (CT-75, CT-77, CT-83 ; contrôle n° 4, 18 déc. 2026) : aucune preuve ne dépend de
// l'heure ni de la date du passage. Les réponses simulées et l'horloge du navigateur partent du même instant, fixé ici.
//   - par défaut : 23 déc. 2026, 11 h 23 à Paris (heure du passage de la CI rouge sur d16ae61, CT-75) ;
//   - E2E_DATE=aujourdhui (CI, couverture des dates) : la date du jour, à 21 h 40 à Paris (le soir) ;
//   - SPUMY_HEURE=AAAA-MM-JJTHH:MM:SSZ : un autre instant (essais à plusieurs heures, dont la nuit et le soir).

const FIXE = "2026-12-23T10:23:00Z";

/** Instant UTC (ms) d'une date de Paris et d'une heure de Paris, changement d'heure compris. */
export function parisVersMs(jour, hh, mm = 0) {
  const approx = Date.parse(`${jour}T${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}:00Z`);
  const decalage = (ms) => { const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(ms).map((x) => [x.type, x.value]));
    return Date.parse(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:00Z`) - ms; };
  return approx - decalage(approx - decalage(approx));
}

function choisir() {
  const h = process.env.SPUMY_HEURE;
  if (h) { const ms = Date.parse(h); if (Number.isNaN(ms)) throw new Error(`SPUMY_HEURE illisible : ${h}`); return ms; }
  if (process.env.E2E_DATE === "aujourdhui") return parisVersMs(new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date()), 21, 40);
  return Date.parse(FIXE);
}

/** Instant de référence du passage (ms UTC). */
export const MAINTENANT = choisir();
/** Pose l'horloge du navigateur à `ms` ; le temps s'écoule ensuite normalement (ou à la main, par `clock.runFor`). */
export const figer = (ctx, ms = MAINTENANT) => ctx.clock.install({ time: new Date(ms) });
