import { aJpgDeCatalogo, urlFotoGuardada } from "@/lib/meta/fotos";

const error = (status: number) => new Response(null, { status, headers: { "Cache-Control": "no-store" } });

/** GET /catalogo/foto/<usuario>/<archivo>.jpg — una foto publicada, en el formato que pide Meta. */
export async function GET(_request: Request, { params }: { params: Promise<{ usuario: string; archivo: string }> }) {
  const { usuario, archivo } = await params;
  const origen = urlFotoGuardada(usuario, archivo);
  if (!origen) return error(404);

  try {
    const respuesta = await fetch(origen, { cache: "no-store" });
    // El almacén contesta 400 cuando el archivo no existe
    if (respuesta.status === 400 || respuesta.status === 404) return error(404);
    if (!respuesta.ok) return error(502);

    const jpg = await aJpgDeCatalogo(Buffer.from(await respuesta.arrayBuffer()));
    return new Response(new Uint8Array(jpg), {
      headers: {
        "Content-Type": "image/jpeg",
        // Cada foto subida tiene un nombre nuevo y nunca se pisa: la copia
        // convertida puede quedar guardada en la red de Vercel
        "Cache-Control": "public, max-age=86400, s-maxage=31536000",
      },
    });
  } catch (e) {
    console.error("Foto del catálogo de Meta:", origen, e);
    return error(502);
  }
}
