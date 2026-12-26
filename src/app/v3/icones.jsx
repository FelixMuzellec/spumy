// V3, phase 10 — pictogrammes au trait (famille Lucide, licence ISC), repris tels quels du prototype validé
// (src/prototype-v3/ui.jsx, V3-028) : même dessin, même épaisseur, aucun langage visuel parallèle.
const P = {
  home: ["M3 10.5 12 3l9 7.5", "M5 9.5V21h14V9.5", "M9.5 21v-6h5v6"],
  map: ["M1 6v16l7-4 8 4 7-4V2l-7 4-8-4z", "M8 2v16", "M16 6v16"],
  pin: ["M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z", "M12 7a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"],
  pinTarget: ["M12 1.5v2.5", "M12 20v2.5", "M1.5 12H4", "M20 12h2.5", "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16z", "M12 7.2a3.2 3.2 0 0 0-3.2 3.2c0 2.5 3.2 5.6 3.2 5.6s3.2-3.1 3.2-5.6A3.2 3.2 0 0 0 12 7.2z"],
  locate: ["M12 2v3", "M12 19v3", "M2 12h3", "M19 12h3", "M12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14z", "M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"],
  search: ["M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z", "m21 21-4.3-4.3"],
  right: ["m9 18 6-6-6-6"], left: ["m15 18-6-6 6-6"], down: ["m6 9 6 6 6-6"],
  warn: ["m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z", "M12 9v4", "M12 17h.01"],
  stop: ["M7.86 2h8.28L22 7.86v8.28L16.14 22H7.86L2 16.14V7.86z", "M12 8v4", "M12 16h.01"],
  help: ["M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3", "M12 17h.01"],
  info: ["M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z", "M12 16v-4", "M12 8h.01"],
  x: ["M18 6 6 18", "m6 6 12 12"],
  clock: ["M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z", "M12 6v6l4 2"],
  offline: ["M2 2l20 20", "M8.5 16.5a5 5 0 0 1 7 0", "M2 8.82a15 15 0 0 1 4.17-2.65", "M10.66 5c4.01-.36 8.14.9 11.34 3.76", "M12 20h.01"],
  wind: ["M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2", "M9.6 4.6A2 2 0 1 1 11 8H2", "M12.6 19.4A2 2 0 1 0 14 16H2"],
  book: ["M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z", "M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"],
  user: ["M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1", "M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8z"],
  layers: ["m12 2 10 5-10 5L2 7z", "m2 17 10 5 10-5", "m2 12 10 5 10-5"],
  plus: ["M12 5v14", "M5 12h14"], minus: ["M5 12h14"], up: ["m18 15-6-6-6 6"],
  fit: ["M8 3H5a2 2 0 0 0-2 2v3", "M21 8V5a2 2 0 0 0-2-2h-3", "M3 16v3a2 2 0 0 0 2 2h3", "M16 21h3a2 2 0 0 0 2-2v-3"],
  fish: ["M3 12c2.5-3.5 6-5.5 10-5.5S20 9 22 12c-2 3-5 5.5-9 5.5S5.5 15.5 3 12Z", "M3 12 1 9v6Z", "M17 11h.01"],
  shield: ["M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10", "m9 12 2 2 4-4"],
  thermo: ["M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0z"],
  waves: ["M2 10c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0", "M2 15c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0"],
  tide: ["M2 19c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0", "M12 15V4", "m8 8 4-4 4 4"],
  arrow: ["M12 3 5 21l7-4 7 4Z"],
  gauge: ["M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z", "M12 12l4-4", "M12 12h.01"],
};
/** @param {{ name: keyof typeof P, size?: number, label?: string, dashed?: boolean }} p */
export function Icon({ name, size = 20, label, dashed }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round"
      aria-hidden={label ? undefined : true} role={label ? "img" : undefined} aria-label={label}>
      {dashed && <circle cx="12" cy="12" r="10" strokeDasharray="3 2.5" />}
      {(P[name] || []).map((d, i) => <path key={i} d={d} />)}
    </svg>
  );
}
