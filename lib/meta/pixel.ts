/**
 * Eventos del píxel de Meta, en un solo lugar. El código base está en
 * components/analytics/PixelMeta.tsx.
 *
 *   PageView      cada página (lo manda la librería, también al navegar)
 *   ViewContent   ficha publicada (<VistaPropiedadMeta>)
 *   Search        listado de propiedades con filtros (<BusquedaMeta>)
 *   Contact       formulario de contacto enviado: consulta o visita desde una
 *                 ficha, /contacto y asesoría
 */

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
    colaPixel?: unknown[][];
  }
}

/**
 * Manda un evento estándar al píxel. Solo corre en el navegador.
 *
 * El píxel carga "afterInteractive" y puede llegar después que la página: si
 * fbq todavía no existe, el evento queda en una cola que PixelMeta vacía
 * apenas arranca. No se puede crear fbq acá: el código base de Meta, si ya lo
 * encuentra, no carga la librería.
 */
export function enviarEventoMeta(nombre: string, params: Record<string, unknown> = {}): void {
  if (typeof window === "undefined") return;

  // En desarrollo el píxel no se carga: queda el rastro en la consola
  if (process.env.NODE_ENV !== "production") console.debug("[Meta]", nombre, params);

  if (window.fbq) window.fbq("track", nombre, params);
  else (window.colaPixel ??= []).push(["track", nombre, params]);
}
