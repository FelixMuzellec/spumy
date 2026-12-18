// Lune à un instant : part éclairée et sens, calculés sur l'appareil (J. Meeus, « Astronomical Algorithms », chap. 48,
// élongation moyenne et principaux termes). La lune n'entre dans aucune note ; levée et
// bien éclairée par ciel clair, elle baisse seulement la Confiance d'un créneau de nuit (02, AP-08).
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
/**
 * Hauteur de la lune au-dessus de l'horizon, en degrés (position à environ 1° près : termes principaux de Meeus, chap. 47 ; parallaxe
 * et réfraction négligées). Sert seulement à dire si la lune est levée (Confiance, AP-08).
 * @param {number} ms @param {number} lat @param {number} lon est positif
 */
export function hauteurLune(ms, lat, lon) {
  const j = ms / 864e5 + 2440587.5 - 2451545, T = j / 36525;
  const L = 218.3165 + 481267.8813 * T, m = 134.9634 + 477198.8675 * T, D = 297.8502 + 445267.1114 * T, M = 357.5291 + 35999.0503 * T, F = 93.2721 + 483202.0175 * T;
  const l = (L + 6.289 * Math.sin(m * R) + 1.274 * Math.sin((2 * D - m) * R) + 0.658 * Math.sin(2 * D * R) + 0.214 * Math.sin(2 * m * R) - 0.186 * Math.sin(M * R) - 0.114 * Math.sin(2 * F * R)) * R;
  const b = (5.128 * Math.sin(F * R) + 0.281 * Math.sin((m + F) * R) + 0.278 * Math.sin((m - F) * R) + 0.173 * Math.sin((2 * D - F) * R)) * R, e = 23.4393 * R;
  const dec = Math.asin(Math.sin(b) * Math.cos(e) + Math.cos(b) * Math.sin(e) * Math.sin(l)), ra = Math.atan2(Math.sin(l) * Math.cos(e) - Math.tan(b) * Math.sin(e), Math.cos(l));
  const H = (280.46062 + 360.98564737 * j + lon) * R - ra;
  return Math.asin(Math.sin(lat * R) * Math.sin(dec) + Math.cos(lat * R) * Math.cos(dec) * Math.cos(H)) / R;
}
