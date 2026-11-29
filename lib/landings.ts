/**
 * Landings de compra para campañas: /comprar/<slug>.
 *
 * Cada una muestra todas las propiedades activas en venta que cumplen su
 * criterio. Para sumar una: agregar una entrada acá y listo — la ruta y
 * el sitemap la levantan sola.
 *
 * El `slug` queda escrito en los anuncios: cambiarlo rompe campañas ya
 * publicadas.
 */

export interface LandingCompra {
  slug: string;
  /** Titular en dos partes: la segunda va destacada. */
  titulo: string;
  destacado: string;
  /** Una frase bajo el titular. */
  bajada: string;
  /** Título y descripción para buscadores y al compartir. */
  seoTitulo: string;
  seoDescripcion: string;
  /** Criterio, además de "activa" y "en venta". */
  filtro: {
    provincia?: "Ciudad Autónoma de Buenos Aires" | "Provincia de Buenos Aires";
    barrio?: string;
    /** Tope de precio en dólares; deja fuera lo publicado en pesos. */
    maxUsd?: number;
  };
}

export const LANDINGS_COMPRA: LandingCompra[] = [
  {
    slug: "propiedad-caba",
    titulo: "Propiedades en venta en",
    destacado: "Capital Federal",
    bajada: "Publicadas por sus dueños. Hablás con quien vende y no pagás comisión.",
    seoTitulo: "Propiedades en venta en Capital Federal · Dueño directo",
    seoDescripcion:
      "Departamentos y más en venta en la Ciudad de Buenos Aires, publicados por sus dueños. Sin comisión inmobiliaria.",
    filtro: { provincia: "Ciudad Autónoma de Buenos Aires" },
  },
  {
    slug: "propiedad-provincia",
    titulo: "Propiedades en venta en",
    destacado: "Provincia de Buenos Aires",
    bajada: "Casas, terrenos y departamentos publicados por sus dueños, sin comisión.",
    seoTitulo: "Propiedades en venta en Provincia de Buenos Aires · Dueño directo",
    seoDescripcion:
      "Casas, terrenos y departamentos en venta en la Provincia de Buenos Aires, publicados por sus dueños. Sin comisión inmobiliaria.",
    filtro: { provincia: "Provincia de Buenos Aires" },
  },
  {
    slug: "propiedad-escobar",
    titulo: "Propiedades en venta en",
    destacado: "Escobar",
    bajada: "Casas, terrenos y departamentos publicados por sus dueños, sin comisión.",
    seoTitulo: "Propiedades en venta en Escobar · Dueño directo",
    seoDescripcion:
      "Casas, terrenos y departamentos en venta en Escobar, publicados por sus dueños. Sin comisión inmobiliaria.",
    filtro: { barrio: "Escobar" },
  },
  {
    slug: "hasta-100-mil",
    titulo: "Propiedades en venta",
    destacado: "hasta US$ 100.000",
    bajada: "Publicadas por sus dueños. Hablás con quien vende y no pagás comisión.",
    seoTitulo: "Propiedades en venta hasta US$ 100.000 · Dueño directo",
    seoDescripcion:
      "Propiedades en venta de hasta US$ 100.000 en CABA y Provincia de Buenos Aires, publicadas por sus dueños. Sin comisión inmobiliaria.",
    filtro: { maxUsd: 100_000 },
  },
];

export function getLandingCompra(slug: string): LandingCompra | undefined {
  return LANDINGS_COMPRA.find((l) => l.slug === slug);
}
