import type { FuentePrecios as Fuente } from "@/lib/estimador/types";

const enlace: React.CSSProperties = { color: "inherit", textDecoration: "underline", textUnderlineOffset: 2 };

/**
 * Cita de la fuente de los precios por m², igual en todos los lugares donde se
 * muestran. La licencia de los datos pide nombrar la fuente, enlazarla y
 * avisar que hubo cambios.
 */
export default function FuentePrecios({ fuente }: { fuente: Fuente }) {
  return (
    <>
      Fuente de los precios:{" "}
      <a href={fuente.url} target="_blank" rel="noopener" style={enlace}>{fuente.nombre}</a>, datos de {fuente.periodo}
      {fuente.licencia && (
        <>
          {" "}(
          {fuente.licenciaUrl
            ? <a href={fuente.licenciaUrl} target="_blank" rel="noopener" style={enlace}>{fuente.licencia}</a>
            : fuente.licencia}
          )
        </>
      )}
      , con ajustes propios. Son precios de publicación, no de cierre.
    </>
  );
}
