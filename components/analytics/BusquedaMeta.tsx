"use client";

import { useEffect } from "react";
import { enviarEventoMeta } from "@/lib/meta/pixel";

/** La última búsqueda vista, mientras dure la visita al sitio. */
let ultima = "";

/** Meta pide los primeros resultados de la búsqueda, no la lista entera. */
const PRIMEROS = 10;

const CABA = "Ciudad Autónoma de Buenos Aires";

/**
 * Le avisa a Meta que alguien buscó en el listado de propiedades.
 *
 * Cuenta una vez por combinación de filtros: cambiar de orden o de página no
 * es una búsqueda nueva, y tampoco volver desde una ficha a los mismos
 * resultados. Sin filtros, o sin resultados, no se manda.
 */
export default function BusquedaMeta({
  filtros,
  ids,
  provincia,
}: {
  /** Los filtros elegidos, en un texto estable; vacío si no hay ninguno. */
  filtros: string;
  /** Ids de las propiedades encontradas, los mismos que usa el catálogo. */
  ids: string[];
  provincia?: string;
}) {
  useEffect(() => {
    if (filtros === ultima) return;
    ultima = filtros;
    if (!filtros || !ids.length) return;

    enviarEventoMeta("Search", {
      content_type: "home_listing",
      content_ids: ids.slice(0, PRIMEROS),
      country: "Argentina",
      // La zona, solo si se eligió; en CABA la ciudad es la propia CABA, como en el catálogo
      ...(provincia && { region: provincia }),
      ...(provincia === CABA && { city: CABA }),
    });
  }, [filtros, ids, provincia]);

  return null;
}
