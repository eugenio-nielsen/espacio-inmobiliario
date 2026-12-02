import Form from "next/form";
import { Search } from "lucide-react";

/**
 * El buscador de la barra. Lleva al listado con ?q=, la misma búsqueda por
 * texto de sus filtros (título, barrio, ciudad y dirección). Vacío, muestra
 * todas las propiedades. Estilos en nav.css (prefijo .nv-busca).
 */
export default function BuscadorPropiedades() {
  return (
    <Form action="/propiedades" role="search" className="nv-busca">
      <input
        type="search"
        name="q"
        className="nv-busca-campo"
        placeholder="Barrio o dirección"
        aria-label="Buscar propiedades por barrio o dirección"
        enterKeyHint="search"
      />
      <button type="submit" className="nv-busca-btn" aria-label="Buscar propiedades">
        <Search size={16} strokeWidth={1.8} aria-hidden="true" />
      </button>
    </Form>
  );
}
