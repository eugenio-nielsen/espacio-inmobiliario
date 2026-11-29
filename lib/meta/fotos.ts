import sharp from "sharp";
import { SITE } from "@/lib/site";

/**
 * Fotos para el catálogo de Meta, que acepta JPG, GIF o PNG desde 500×500 px.
 * El formulario de carga las guarda en WebP, así que el catálogo apunta a
 * /catalogo/foto/<usuario>/<archivo>.jpg, que convierte la original al pedirla.
 * Las guardadas no se tocan.
 */
const ALMACEN = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/property-photos/`;
// "<id de usuario>/<id de archivo>.<extensión>", como las guarda la carga. Nada
// más: la ruta pública no puede usarse para pedir otra cosa.
const OBJETO = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.[a-z0-9]{1,8}$/i;
const LADO_MINIMO = 500;
const LADO_MAXIMO = 1600;

/** Dirección de la versión para Meta de una foto guardada; `null` si no es del almacén del sitio. */
export function urlFotoCatalogo(urlGuardada: string): string | null {
  if (!urlGuardada.startsWith(ALMACEN)) return null;
  const objeto = urlGuardada.slice(ALMACEN.length);
  return OBJETO.test(objeto) ? `${SITE}/catalogo/foto/${objeto}.jpg` : null;
}

/** El camino inverso: de lo que pide la ruta a la foto guardada; `null` si el pedido no es válido. */
export function urlFotoGuardada(usuario: string, archivo: string): string | null {
  if (!archivo.endsWith(".jpg")) return null;
  const objeto = `${usuario}/${archivo.slice(0, -4)}`;
  return OBJETO.test(objeto) ? ALMACEN + objeto : null;
}

/**
 * JPG de hasta 1600 px de lado, derecho según los datos de la cámara. Una foto
 * a la que le falta algún lado para llegar a 500 px se agranda y se recorta lo
 * justo para llegar.
 */
export async function aJpgDeCatalogo(original: Buffer): Promise<Buffer> {
  const { width, height, orientation } = await sharp(original).metadata();
  if (!width || !height) throw new Error("Imagen sin medidas");

  // Con orientación 5 a 8 la foto está acostada: ancho y alto van al revés
  const [ancho, alto] = (orientation ?? 1) >= 5 ? [height, width] : [width, height];
  const escala = Math.min(1, LADO_MAXIMO / Math.max(ancho, alto));

  return sharp(original)
    .rotate()
    .resize({
      width: Math.max(LADO_MINIMO, Math.round(ancho * escala)),
      height: Math.max(LADO_MINIMO, Math.round(alto * escala)),
      fit: "cover",
    })
    .flatten({ background: "#ffffff" })
    .jpeg({ quality: 82, mozjpeg: true })
    .toBuffer();
}
