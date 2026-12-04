// Cifras escritas a mano (montos y superficies). En Argentina "47.500" son
// cuarenta y siete mil quinientos, pero Number() lo lee como 47,5. Lo usan
// los formularios (para mostrar lo que entendieron) y el servidor.

/** Entero, solo o separado en miles con el mismo signo en todo el número. */
const ENTERO = /^(\d+|\d{1,3}([.,])\d{3}(\2\d{3})*)$/;

/**
 * Un punto o una coma seguidos de tres cifras separan miles; con una o dos
 * cifras, al final, son los decimales. Devuelve null si no se entiende, para
 * que se pida de nuevo en lugar de guardar otra cifra.
 */
export function leerMonto(texto: string): number | null {
  const limpio = texto.replace(/\s|US\$|U\$S|USD|ARS|\$|[.,]-$/gi, "");
  if (ENTERO.test(limpio)) return Number(limpio.replace(/[.,]/g, ""));

  const m = limpio.match(/^(.+)([.,])(\d{1,2})$/);
  if (!m || !ENTERO.test(m[1]) || m[1].includes(m[2])) return null;
  return Number(`${m[1].replace(/[.,]/g, "")}.${m[3]}`);
}

/** Por debajo de esto, un precio de venta es casi seguro un error de carga. */
export const precioInverosimil = (precio: number, moneda: string) =>
  precio < (moneda === "ARS" ? 1_000_000 : 1_000);
