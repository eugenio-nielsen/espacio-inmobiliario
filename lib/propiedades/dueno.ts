import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Lecturas del perfil de OTRA persona que necesita el sitio público.
 *
 * La base solo deja que cada cuenta lea su propia fila de `profiles` (tiene
 * emails, teléfonos y datos de la validación de identidad), así que estas van
 * con el service role, que no pasa por esas reglas. Por eso: solo en el
 * servidor, nunca desde un archivo "use server" (quedarían expuestas como
 * endpoint), pidiendo las columnas justas y con un id que salió de una
 * propiedad que quien visita ya podía ver, nunca de lo que mande el navegador.
 */

/** Lo que muestra la ficha de quien publica: nombre y sello. Nada de contacto. */
export async function duenoEnFicha(ownerId: string): Promise<{ nombre: string | null; verificado: boolean }> {
  const { data, error } = await createAdminClient()
    .from("profiles").select("nombre, identidad_estado")
    .eq("id", ownerId).maybeSingle();
  if (error) console.error("Dueño de la ficha:", error.message);
  return { nombre: data?.nombre || null, verificado: data?.identidad_estado === "aprobada" };
}

/**
 * Adónde avisarle al dueño una consulta. El email es para mandar el aviso: no
 * puede terminar en una página ni en la respuesta de una acción.
 */
export async function contactoDelDueno(ownerId: string): Promise<{ nombre: string; email: string } | null> {
  const { data, error } = await createAdminClient()
    .from("profiles").select("nombre, email")
    .eq("id", ownerId).maybeSingle();
  // Sin este dato la consulta queda guardada pero el dueño no se entera
  if (error || !data) console.error("No se pudo leer el contacto del dueño:", error?.message ?? ownerId);
  return data;
}
