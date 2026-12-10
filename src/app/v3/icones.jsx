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
