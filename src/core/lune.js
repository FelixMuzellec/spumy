// Lune à un instant : part éclairée et sens, calculés sur l'appareil (J. Meeus, « Astronomical Algorithms », chap. 48,
// élongation moyenne et principaux termes). Affichage seulement : la lune n'entre dans aucune note.
const R = Math.PI / 180;
/** @param {number} ms @returns {{ eclairee: number, croissante: boolean, nom: string }} part éclairée de 0 à 1 */
export function lune(ms) {
  const T = (ms / 864e5 + 2440587.5 - 2451545) / 36525;
  const D = 297.8501921 + 445267.1114034 * T, M = 357.5291092 + 35999.0502909 * T, m = 134.9633964 + 477198.8675055 * T;
  const i = 180 - D - 6.289 * Math.sin(m * R) + 2.1 * Math.sin(M * R) - 1.274 * Math.sin((2 * D - m) * R) - 0.658 * Math.sin(2 * D * R) - 0.214 * Math.sin(2 * m * R) - 0.11 * Math.sin(D * R);
  const eclairee = (1 + Math.cos(i * R)) / 2, croissante = ((((180 - i) % 360) + 360) % 360) < 180;
  const nom = eclairee < 0.02 ? "nouvelle lune" : eclairee > 0.98 ? "pleine lune" : croissante ? "lune croissante" : "lune décroissante";
  return { eclairee, croissante, nom };
}
