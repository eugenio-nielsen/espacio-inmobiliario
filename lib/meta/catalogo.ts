/**
 * Catálogo de inmuebles ("home listings") de Meta. Meta lee
 * /catalogo/meta.xml cada tanto y deja su catálogo igual a lo que encuentra:
 * entran todas las propiedades activas, y las pausadas, vendidas o borradas
 * salen solas en la lectura siguiente.
 *
 * Campos y valores:
 * https://developers.facebook.com/documentation/ads-commerce/marketing-api/real-estate-ads/get-started
 *
 * `home_listing_id` es el id de la propiedad. Los eventos del píxel tienen que
 * mandar ese mismo valor en `content_ids` para que Meta los relacione.
 */
import { createPublicClient } from "@/lib/supabase/publico";
import { SITE, SITE_NOMBRE } from "@/lib/site";
import { buildPropertyUrl } from "@/lib/utils/urls";
import { codigoPostal } from "@/lib/meta/codigos-postales";
import { urlFotoCatalogo } from "@/lib/meta/fotos";
import type { Property, PropertyTipo } from "@/lib/types";

const COLUMNAS =
  "id, owner_id, descripcion, tipo, operacion, precio, moneda, provincia, ciudad, barrio, direccion, lat, lng, fotos, ambientes, dormitorios, banos, superficie_total";

type PropiedadCatalogo = Pick<
  Property,
  | "id" | "owner_id" | "descripcion" | "tipo" | "operacion" | "precio" | "moneda"
  | "provincia" | "ciudad" | "barrio" | "direccion" | "lat" | "lng" | "fotos"
  | "ambientes" | "dormitorios" | "banos" | "superficie_total"
>;

const TIPO_META: Record<PropertyTipo, string> = {
  departamento: "apartment", casa: "house", terreno: "land",
  local: "other", oficina: "other", cochera: "other",
};

/** Cuenta ficticia de pruebas del sitio: lo que tenga publicado nunca se anuncia. */
const DUENOS_DE_PRUEBA = new Set(["17296223-d655-4969-8482-606444ed5910"]);

const TIPO_NOMBRE: Record<PropertyTipo, string> = {
  casa: "Casa", departamento: "Departamento", terreno: "Terreno",
  local: "Local", oficina: "Oficina", cochera: "Cochera",
};

/** Partidos que la gente nombra por su ciudad. Solo cambia el nombre del aviso. */
const ZONA_EN_EL_NOMBRE: Record<string, string> = { "General Pueyrredón": "Mar del Plata" };

const MAX_FOTOS = 20;
const MAX_DESCRIPCION = 5000;
/** Filas por consulta: es el tope que devuelve Supabase de una vez. */
const PAGINA = 1000;

/** Todas las activas. Si una consulta falla, lanza: nunca devuelve una lista a medias. */
export async function propiedadesDelCatalogo(): Promise<PropiedadCatalogo[]> {
  const supabase = createPublicClient();
  const todas: PropiedadCatalogo[] = [];
  for (let desde = 0; ; desde += PAGINA) {
    const { data, error } = await supabase
      .from("properties")
      .select(COLUMNAS)
      .eq("status", "activa")
      .order("created_at", { ascending: false })
      .order("id")
      .range(desde, desde + PAGINA - 1);
    if (error) throw new Error(error.message);
    todas.push(...(data as unknown as PropiedadCatalogo[]));
    if (data.length < PAGINA) return todas;
  }
}

// Caracteres que XML no admite (de control o sueltos): rompen el archivo entero
const NO_XML = /[^\t\n\r\u{20}-\u{D7FF}\u{E000}-\u{FFFD}\u{10000}-\u{10FFFF}]/gu;

function escapar(texto: string): string {
  return texto
    .replace(NO_XML, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** `<nombre>valor</nombre>`, o nada si no hay valor. El cero cuenta como valor. */
function campo(nombre: string, valor: string | number | null | undefined): string {
  return valor === null || valor === undefined || valor === "" ? "" : `<${nombre}>${escapar(String(valor))}</${nombre}>`;
}

const enUnaLinea = (texto?: string | null) => (texto ?? "").replace(/\s+/g, " ").trim();
const positivo = (n?: number | null) => (n && n > 0 ? n : null);

/**
 * Nombre parejo para todos los avisos ("Departamento 3 ambientes en
 * Caballito"), armado con los datos cargados y no con el título del dueño, que
 * suele llegar en mayúsculas, con un precio viejo o con una sola palabra.
 *
 * Una vivienda sin ambientes cargados usa los dormitorios; un terreno, su
 * superficie. Sin ese dato queda el tipo y la zona.
 */
function nombreDelAviso(p: PropiedadCatalogo, zona: string): string {
  const vivienda = p.tipo === "casa" || p.tipo === "departamento";
  const ambientes = vivienda ? positivo(p.ambientes) : null;
  const dormitorios = vivienda ? positivo(p.dormitorios) : null;
  const superficie = p.tipo === "terreno" ? positivo(Math.round(Number(p.superficie_total ?? 0))) : null;
  const monoambiente = p.tipo === "departamento" && ambientes === 1;

  const dato = monoambiente ? null
    : ambientes ? `${ambientes} ${ambientes === 1 ? "ambiente" : "ambientes"}`
    : dormitorios ? `${dormitorios} ${dormitorios === 1 ? "dormitorio" : "dormitorios"}`
    : superficie ? `de ${new Intl.NumberFormat("es-AR").format(superficie)} m²`
    : null;

  return [
    monoambiente ? "Monoambiente" : TIPO_NOMBRE[p.tipo] ?? "Propiedad",
    dato,
    // La venta se sobreentiende; un alquiler tiene que decirlo
    p.operacion === "alquiler" ? "en alquiler" : null,
    `en ${ZONA_EN_EL_NOMBRE[zona] ?? zona}`,
  ].filter(Boolean).join(" ");
}

/** El aviso en XML, o el motivo por el que Meta lo rechazaría. */
function aviso(p: PropiedadCatalogo): { xml: string } | { motivo: string } {
  const fotos = (p.fotos ?? []).map(urlFotoCatalogo).filter((u): u is string => !!u).slice(0, MAX_FOTOS);
  if (!fotos.length) return { motivo: "sin fotos" };
  if (p.lat == null || p.lng == null) return { motivo: "sin ubicación en el mapa" };
  if (!(Number(p.precio) > 0)) return { motivo: "sin precio" };

  const zona = enUnaLinea(p.barrio) || enUnaLinea(p.ciudad);
  const nombre = nombreDelAviso(p, zona);
  const alquiler = p.operacion === "alquiler";
  const vivienda = p.tipo === "casa" || p.tipo === "departamento";
  const superficie = positivo(Math.round(Number(p.superficie_total ?? 0)));
  // En CABA la ciudad es la propia CABA; en la provincia, la zona elegida
  const ciudad = p.provincia === "Ciudad Autónoma de Buenos Aires" ? p.provincia : zona;
  const direccion = [
    ["addr1", enUnaLinea(p.direccion) || zona],
    ["city", ciudad],
    ["region", p.provincia],
    ["country", "Argentina"],
    ["postal_code", codigoPostal(p.provincia, zona)],
  ]
    .map(([clave, valor]) => (valor ? `<component name="${clave}">${escapar(valor)}</component>` : ""))
    .join("");

  const lineas = [
    campo("home_listing_id", p.id),
    campo("name", nombre),
    campo("availability", alquiler ? "for_rent" : "for_sale"),
    campo("description", p.descripcion?.trim().slice(0, MAX_DESCRIPCION) || nombre),
    `<address format="simple">${direccion}</address>`,
    campo("latitude", p.lat),
    campo("longitude", p.lng),
    campo("neighborhood", zona),
    ...fotos.map((url) => `<image>${campo("url", url)}</image>`),
    campo("listing_type", alquiler ? "for_rent_by_owner" : "for_sale_by_owner"),
    campo("property_type", TIPO_META[p.tipo] ?? "other"),
    campo("price", `${Number(p.precio)} ${p.moneda}`),
    campo("url", `${SITE}${buildPropertyUrl(p)}`),
    // Un terreno o una cochera no tienen dormitorios ni baños, aunque hayan quedado cargados
    campo("num_beds", vivienda ? p.dormitorios : null),
    campo("num_rooms", vivienda ? positivo(p.ambientes) : null),
    campo("num_baths", p.tipo === "terreno" || p.tipo === "cochera" ? null : positivo(p.banos)),
    campo("area_size", superficie),
    campo("area_unit", superficie ? "sq_m" : null),
  ];

  return { xml: `<listing>\n${lineas.filter(Boolean).map((l) => `  ${l}`).join("\n")}\n</listing>` };
}

export function armarFeed(propiedades: PropiedadCatalogo[]) {
  const avisos: string[] = [];
  const omitidas: string[] = [];
  for (const p of propiedades) {
    if (DUENOS_DE_PRUEBA.has(p.owner_id)) continue;
    const resultado = aviso(p);
    if ("xml" in resultado) avisos.push(resultado.xml);
    else omitidas.push(`${p.id.slice(0, 8)} (${resultado.motivo})`);
  }

  const xml = [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<listings>`,
    `<title>${escapar(SITE_NOMBRE)}</title>`,
    `<link rel="self" href="${SITE}/catalogo/meta.xml"/>`,
    ...avisos,
    `</listings>`,
  ].join("\n");

  return { xml, cantidad: avisos.length, omitidas };
}
