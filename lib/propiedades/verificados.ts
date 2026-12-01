import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Marca en cada propiedad de un listado si la identidad de su dueño está
 * validada, para que la tarjeta muestre el sello.
 *
 * Es una sola consulta a profiles por listado (los dueños distintos, no
 * uno por tarjeta). Va aparte del SELECT de propiedades a propósito, como
 * en la ficha: si la consulta falla, el listado se muestra igual y solo
 * se apaga el sello, en vez de romper la página entera.
 *
 * Usa el service role porque la base no deja leer perfiles ajenos: solo se
 * piden los ids con la identidad aprobada (ver lib/propiedades/dueno.ts).
 */
export async function conPropietarioVerificado<T extends { owner_id: string }>(
  propiedades: T[]
): Promise<(T & { propietario_verificado: boolean })[]> {
  const duenos = [...new Set(propiedades.map(p => p.owner_id))];
  let verificados = new Set<string>();

  if (duenos.length) {
    const { data, error } = await createAdminClient()
      .from("profiles")
      .select("id")
      .in("id", duenos)
      .eq("identidad_estado", "aprobada");
    if (error) console.error("Sello de propietario:", error.message);
    if (!error && data) verificados = new Set(data.map(d => d.id as string));
  }

  return propiedades.map(p => ({ ...p, propietario_verificado: verificados.has(p.owner_id) }));
}
