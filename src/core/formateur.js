// Formateur de dates ou de nombres créé au premier usage, puis gardé : en créer un coûte plusieurs millisecondes sur un téléphone, et l'ancien
// code en créait un à chaque heure écrite (T-PERF-04). Même résultat qu'Intl, mêmes options.
/** @param {string} langue @param {Intl.DateTimeFormatOptions} options */
export function formateurDate(langue, options) {
  /** @type {Intl.DateTimeFormat | null} */
  let f = null;
  const lire = () => (f ??= new Intl.DateTimeFormat(langue, options));
  return { format: (/** @type {number | Date} */ x) => lire().format(x), formatToParts: (/** @type {number | Date} */ x) => lire().formatToParts(x) };
}
