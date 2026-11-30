"use client";

import { useEffect, useRef } from "react";
import { enviarEventoMeta } from "@/lib/meta/pixel";

/**
 * Le avisa a Meta qué propiedad se está viendo, para que los anuncios del
 * catálogo puedan volver a mostrarla. No dibuja nada.
 *
 * `content_ids` tiene que ser el mismo valor que el catálogo manda como
 * `home_listing_id` (ver lib/meta/catalogo.ts): el id de la propiedad, no el
 * código corto de la dirección.
 */
export default function VistaPropiedadMeta({ propertyId }: { propertyId: string }) {
  const enviada = useRef<string | null>(null);

  useEffect(() => {
    if (enviada.current === propertyId) return;
    enviada.current = propertyId;
    enviarEventoMeta("ViewContent", { content_type: "home_listing", content_ids: [propertyId] });
  }, [propertyId]);

  return null;
}
