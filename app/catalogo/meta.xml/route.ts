import { armarFeed, propiedadesDelCatalogo } from "@/lib/meta/catalogo";

// Se arma en cada lectura: Meta lee como mucho una vez por hora, y una copia
// guardada le haría ver precios y estados atrasados
export const dynamic = "force-dynamic";

/**
 * GET /catalogo/meta.xml — la fuente de datos programada del catálogo de Meta.
 * Va fuera de /api/ porque robots.txt cierra esa carpeta a los rastreadores.
 */
export async function GET() {
  try {
    const { xml, cantidad, omitidas } = armarFeed(await propiedadesDelCatalogo());
    if (omitidas.length) console.warn("Catálogo de Meta, quedaron afuera:", omitidas.join(", "));
    if (!cantidad) throw new Error("no hay ninguna propiedad para publicar");
    return new Response(xml, {
      headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "no-store" },
    });
  } catch (error) {
    // Un error y no una lista vacía: Meta reemplaza su catálogo por lo que lee,
    // así que una lista vacía lo borraría
    console.error("Catálogo de Meta:", error);
    return new Response("El catálogo no está disponible en este momento.", {
      status: 503,
      headers: { "Cache-Control": "no-store" },
    });
  }
}
