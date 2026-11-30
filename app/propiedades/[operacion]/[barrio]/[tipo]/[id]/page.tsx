import { SITE } from "@/lib/site";
import { cache } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentUser } from "@/lib/auth/user";
import { esAdminEmail } from "@/lib/admin";
import { notFound } from "next/navigation";
import PropertyMapWrapper from "@/components/map/PropertyMapWrapper";
import { geocodeProperty } from "@/lib/utils/geocode";
import { buildPropertyUrl } from "@/lib/utils/urls";
import { getBarrioPage } from "@/lib/barrios";
import { slugifyUbicacion } from "@/lib/ubicaciones";
import type { Metadata } from "next";
import { PROPERTY_CARD_COLS, type Property, type Profile, type PropertyCardData } from "@/lib/types";
import Footer from "@/components/Footer";
import StickyPropertyBar from "@/components/properties/StickyPropertyBar";
import PropertyGallery from "@/components/properties/PropertyGallery";
import ContactoPropiedad from "@/components/properties/ContactoPropiedad";
import RegistrarVista from "@/components/properties/RegistrarVista";
import VistaPropiedadMeta from "@/components/analytics/VistaPropiedadMeta";
import { SelloPropietario, SelloDominio } from "@/components/properties/SellosVerificacion";
import CostosCompra from "@/components/properties/CostosCompra";
import { getCostosConfig } from "@/lib/catedra/data";
import DescripcionExpandible from "@/components/properties/DescripcionExpandible";
import ShareButtons from "@/components/blog/ShareButtons";
import TarjetaPropiedad from "@/components/properties/TarjetaPropiedad";
import { conPropietarioVerificado } from "@/lib/propiedades/verificados";
import VolverAResultados from "@/components/properties/VolverAResultados";
import Navbar from "@/components/Navbar";
import { getPreciosBarrios } from "@/lib/estimador/data";
import { leerConfig, proximosDias } from "@/lib/utils/agenda";
import { MapPin, BedDouble, Bath, Ruler, Car, Home, Building2, Trees, Store, Briefcase, SquareParking, LayoutGrid, Compass, AlignCenter, BadgeCheck, Eye, CalendarDays, Layers, Sparkles, Banknote } from "lucide-react";

export const revalidate = 60;

const TIPO_LABEL: Record<string, string> = {
  casa: "Casa", departamento: "Departamento", terreno: "Terreno",
  local: "Local", oficina: "Oficina", cochera: "Cochera",
};
const TIPO_ICON: Record<string, React.ReactNode> = {
  casa:         <Home size={18} strokeWidth={1.75} />,
  departamento: <Building2 size={18} strokeWidth={1.75} />,
  terreno:      <Trees size={18} strokeWidth={1.75} />,
  local:        <Store size={18} strokeWidth={1.75} />,
  oficina:      <Briefcase size={18} strokeWidth={1.75} />,
  cochera:      <SquareParking size={18} strokeWidth={1.75} />,
};

type PageProps = { params: Promise<{ operacion: string; barrio: string; tipo: string; id: string }> };

/**
 * Consulta cacheada por request: generateMetadata y el componente de página
 * la comparten, así la propiedad se pide una sola vez en lugar de dos.
 *
 * El público solo ve las activas. Una pausada o vendida la pueden abrir su
 * dueño y el administrador (el botón "Ver" de sus paneles), como vista
 * privada; para el resto no existe.
 */
const getPropiedad = cache(async (shortId: string) => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("properties")
    .select("*, profiles(nombre, email)")
    .eq("short_id", shortId).eq("status", "activa").maybeSingle();
  if (error) console.error("Property fetch error:", error);
  const publica = data as (Property & { profiles: Profile }) | null;
  return publica ?? getPropiedadNoPublicada(shortId);
});

/** Una propiedad que no está activa, solo si quien mira es su dueño o el administrador. */
async function getPropiedadNoPublicada(shortId: string) {
  const user = await getCurrentUser();
  if (!user) return null;
  const { data, error } = await createAdminClient()
    .from("properties")
    .select("*, profiles(nombre, email)")
    .eq("short_id", shortId).neq("status", "activa").maybeSingle();
  if (error) console.error("Property fetch error (no publicada):", error);
  const p = data as (Property & { profiles: Profile }) | null;
  return p && (p.owner_id === user.id || esAdminEmail(user.email)) ? p : null;
}

/** Corta en el último espacio antes del límite, sin dejar palabras a medias. */
function recortar(texto: string, max: number): string {
  const limpio = texto.replace(/\s+/g, " ").trim();
  if (limpio.length <= max) return limpio;
  const corte = limpio.slice(0, max - 1);
  return corte.slice(0, corte.lastIndexOf(" ") > 40 ? corte.lastIndexOf(" ") : max - 1).replace(/[,;:.\s]+$/, "") + "…";
}

/**
 * Título y descripción pensados para la búsqueda: tipo, ambientes, zona y
 * precio, que es lo que alguien escribe en Google, en vez de depender del
 * título libre que cargó cada dueño (que sigue mostrándose en la ficha).
 */
function seoDeFicha(d: Property) {
  const tipo = TIPO_LABEL[d.tipo] || "Propiedad";
  const zona = d.barrio || d.ciudad;
  const precio = `${d.moneda === "USD" ? "US$" : "$"} ${new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 }).format(d.precio)}`;
  const amb = d.tipo !== "cochera" && d.ambientes ? ` ${d.ambientes} amb.` : "";
  const enOperacion = d.operacion === "alquiler" ? "en alquiler" : "en venta";
  const title = `${tipo}${amb} ${enOperacion} en ${zona} · ${precio}`;
  const datos = [
    d.superficie_total ? `${d.superficie_total} m²` : null,
    d.tipo !== "cochera" && d.dormitorios ? `${d.dormitorios} dorm.` : null,
    d.tipo !== "cochera" && d.banos ? `${d.banos} baño${d.banos > 1 ? "s" : ""}` : null,
    d.apto_credito ? "apto crédito" : null,
  ].filter(Boolean).join(", ");
  const base = `${tipo}${amb} en ${zona}, ${d.provincia}${datos ? ` (${datos})` : ""}. ${precio}. Dueño directo, sin comisión inmobiliaria.`;
  const extra = d.descripcion ? " " + d.descripcion : "";
  return { title, description: recortar(base + extra, 158) };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const data = await getPropiedad(id);

  if (!data) return { title: "Propiedad no encontrada", robots: { index: false } };
  const { title, description } = seoDeFicha(data);
  const canonicalUrl = `${SITE}${buildPropertyUrl({ operacion: data.operacion, barrio: data.barrio, ciudad: data.ciudad, tipo: data.tipo, id })}`;
  const imagen = data.fotos?.[0];

  return {
    title,
    description,
    alternates: { canonical: canonicalUrl },
    // La vista privada de una pausada o vendida no se indexa
    ...(data.status !== "activa" && { robots: { index: false, follow: false } }),
    openGraph: {
      title, description, url: canonicalUrl, type: "website",
      ...(imagen && { images: [{ url: imagen, width: 1200, height: 630, alt: data.titulo }] }),
    },
    twitter: { card: "summary_large_image", title, description, ...(imagen && { images: [imagen] }) },
  };
}

export default async function PropiedadPage({ params }: PageProps) {
  const { id } = await params;
  const supabase = await createClient();

  // Reusa la consulta ya hecha por generateMetadata (React cache)
  const property = await getPropiedad(id);
  if (!property) notFound();

  // Las visitas ya no se cuentan acá, al armar la página (la armaban también
  // los robots y el propio dueño): las pide el navegador con <RegistrarVista>,
  // salvo que mire el dueño o el administrador. getUser va antes del
  // Promise.all de abajo: el adaptador de cookies de Supabase falla si corre
  // en paralelo con otras consultas.
  const user = await getCurrentUser();
  const sumaVista = !(user && (user.id === property.owner_id || esAdminEmail(user.email)));

  const p = property;
  // Una cochera no tiene ambientes, dormitorios ni baños, ni "incluye
  // cochera": esos datos no se muestran aunque hayan quedado cargados.
  const esCochera = p.tipo === "cochera";
  const esAlquiler = p.operacion === "alquiler";
  // false: vista privada de una pausada o vendida (dueño o administrador)
  const publicada = p.status === "activa";
  // Los parámetros de costos son los mismos de la calculadora de la Cátedra
  const costosConfig = await getCostosConfig();

  const fmtNum = (n: number) => new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 }).format(Math.round(n));
  const precio = `${p.moneda === "USD" ? "US$" : "$"} ${fmtNum(p.precio)}`;
  const precioPorM2 = p.superficie_total && p.superficie_total > 0 ? p.precio / p.superficie_total : null;
  const usaRefBarrio = !!(!esAlquiler && precioPorM2 && p.moneda === "USD" && p.tipo === "departamento" && p.barrio);

  // Agenda de visitas: las franjas se calculan en el servidor para que el
  // horario no dependa de la zona horaria de quien mira la página.
  const agendaConfig = leerConfig(p.visitas_config);

  // Todo esto depende solo de `p`, así que va en paralelo en vez de en cascada
  const [geoResult, simBarrio, simTipo, precios, ocupadas, validacionDueno] = await Promise.all([
    // Coordenadas guardadas al crear/editar; fallback a Nominatim solo para
    // propiedades viejas que aún no fueron re-guardadas
    p.lat != null && p.lng != null
      ? Promise.resolve({ lat: p.lat, lng: p.lng, aproximada: p.geo_aproximada ?? true })
      : geocodeProperty({
          direccion: p.direccion,
          barrio: p.barrio,
          ciudad: p.ciudad,
          provincia: p.provincia,
        }),
    p.barrio
      ? supabase
          .from("properties").select(PROPERTY_CARD_COLS)
          .eq("status", "activa").eq("operacion", p.operacion).neq("id", p.id).eq("barrio", p.barrio)
          .order("created_at", { ascending: false }).limit(3)
      : Promise.resolve({ data: [] }),
    supabase
      .from("properties").select(PROPERTY_CARD_COLS)
      .eq("status", "activa").eq("operacion", p.operacion).neq("id", p.id).eq("tipo", p.tipo)
      .order("created_at", { ascending: false }).limit(3),
    usaRefBarrio ? getPreciosBarrios() : Promise.resolve({} as Record<string, number>),
    // Las visitas no son públicas (RLS): se leen con el admin client y solo
    // viaja al navegador el instante ocupado, sin datos de nadie.
    agendaConfig.activa
      ? createAdminClient()
          .from("visitas").select("inicio")
          .eq("property_id", p.id).eq("status", "confirmada")
          .gte("inicio", new Date().toISOString())
      : Promise.resolve({ data: [] }),
    // Aparte del join de arriba a propósito: si la columna todavía no
    // existe (migración sin correr), PostgREST falla la consulta entera
    // y la ficha daría 404. Acá el error solo apaga el sello.
    supabase
      .from("profiles").select("identidad_estado")
      .eq("id", p.owner_id).maybeSingle(),
  ]);

  const propietarioVerificado =
    (validacionDueno.data as { identidad_estado?: string } | null)?.identidad_estado === "aprobada";

  const diasAgenda = proximosDias(
    agendaConfig,
    ((ocupadas.data as { inicio: string }[]) || []).map(v => v.inicio)
  );

  // Similares: primero las del mismo barrio, después las del mismo tipo. Máx. 3, sin repetir.
  const similares: PropertyCardData[] = [];
  for (const s of [
    ...((simBarrio.data as PropertyCardData[]) || []),
    ...((simTipo.data as PropertyCardData[]) || []),
  ]) {
    if (similares.length >= 3) break;
    if (!similares.some(x => x.id === s.id)) similares.push(s);
  }
  const similaresConSello = await conPropietarioVerificado(supabase, similares);

  // Comparación contra la referencia del barrio (estimador)
  let comparacionBarrio: { pct: number; ref: number } | null = null;
  if (usaRefBarrio) {
    const ref = precios[p.barrio!];
    if (ref > 0) comparacionBarrio = { pct: Math.round(((precioPorM2! - ref) / ref) * 100), ref };
  }

  const diasPublicada = Math.max(0, Math.floor((Date.now() - new Date(p.created_at).getTime()) / 86400000));
  const siteUrl = SITE;
  const urlFicha = `${siteUrl}${buildPropertyUrl({ operacion: p.operacion, barrio: p.barrio, ciudad: p.ciudad, tipo: p.tipo, id })}`;

  const jsonLd = {
    "@context": "https://schema.org", "@type": "RealEstateListing",
    name: p.titulo, description: p.descripcion || p.titulo,
    url: urlFicha,
    datePosted: p.created_at,
    dateModified: p.updated_at,
    image: p.fotos,
    offers: { "@type": "Offer", businessFunction: esAlquiler ? "http://purl.org/goodrelations/v1#LeaseOut" : "http://purl.org/goodrelations/v1#Sell", price: p.precio, priceCurrency: p.moneda, availability: "https://schema.org/InStock", url: urlFicha },
    address: { "@type": "PostalAddress", streetAddress: p.direccion || "", addressLocality: p.barrio || p.ciudad, addressRegion: p.provincia, addressCountry: "AR" },
    ...(geoResult && { geo: { "@type": "GeoCoordinates", latitude: geoResult.lat, longitude: geoResult.lng } }),
    ...(p.superficie_total && { floorSize: { "@type": "QuantitativeValue", value: p.superficie_total, unitCode: "MTK" } }),
    ...(p.dormitorios && !esCochera && { numberOfBedrooms: p.dormitorios }),
    ...(p.ambientes && !esCochera && { numberOfRooms: p.ambientes }),
    ...(p.banos && !esCochera && { numberOfBathroomsTotal: p.banos }),
    provider: { "@type": "Organization", name: "Espacio Inmobiliario", url: SITE },
  };
  const breadcrumbLd = {
    "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Inicio", item: SITE },
      { "@type": "ListItem", position: 2, name: "Propiedades", item: `${SITE}/propiedades` },
      ...(!esAlquiler && getBarrioPage(slugifyUbicacion(p.barrio || p.ciudad))
        ? [{ "@type": "ListItem", position: 3, name: p.barrio || p.ciudad, item: `${SITE}/propiedades/venta/${slugifyUbicacion(p.barrio || p.ciudad)}` }]
        : []),
      { "@type": "ListItem", position: !esAlquiler && getBarrioPage(slugifyUbicacion(p.barrio || p.ciudad)) ? 4 : 3, name: p.titulo, item: urlFicha },
    ],
  };

  type Feat = [React.ReactNode, string];

  // A · Lo principal: tipo, ambientes, dormitorios, baños, superficies
  const featsPrincipal: Feat[] = [
    [TIPO_ICON[p.tipo], TIPO_LABEL[p.tipo]],
    ...(p.ambientes != null && !esCochera ? [[<LayoutGrid key="amb" size={18} strokeWidth={1.75} />, `${p.ambientes} ${p.ambientes === 1 ? "ambiente" : "ambientes"}`] as Feat] : []),
    ...(!esCochera ? [
      [<BedDouble key="bed" size={18} strokeWidth={1.75} />, `${p.dormitorios ?? "—"} ${p.dormitorios === 1 ? "dormitorio" : "dormitorios"}`] as Feat,
      [<Bath key="bath" size={18} strokeWidth={1.75} />, `${p.banos ?? "—"} ${p.banos === 1 ? "baño" : "baños"}`] as Feat,
    ] : []),
    [<Ruler key="ruler" size={18} strokeWidth={1.75} />, p.superficie_total ? `${p.superficie_total} m² totales` : "— m²"],
    ...(p.superficie_cubierta ? [[<Ruler key="cub" size={18} strokeWidth={1.75} />, `${p.superficie_cubierta} m² cubiertos`] as Feat] : []),
    ...(p.superficie_balcon ? [[<Ruler key="bal" size={18} strokeWidth={1.75} />, `${p.superficie_balcon} m² de balcón`] as Feat] : []),
    ...(p.superficie_descubierta ? [[<Ruler key="desc" size={18} strokeWidth={1.75} />, `${p.superficie_descubierta} m² descubiertos`] as Feat] : []),
  ];

  // B · Características del edificio/unidad
  const featsCaracteristicas: Feat[] = [
    ...(!esCochera ? [[<Car key="car" size={18} strokeWidth={1.75} />, p.cochera ? "Cochera incluida" : "Sin cochera"] as Feat] : []),
    ...(p.piso ? [[<Layers key="piso" size={18} strokeWidth={1.75} />, `Piso ${p.piso}`] as Feat] : []),
    ...(p.antiguedad != null ? [[<CalendarDays key="ant" size={18} strokeWidth={1.75} />, p.antiguedad === 0 ? "A estrenar" : `${p.antiguedad} años de antigüedad`] as Feat] : []),
    ...(p.estado ? [[<Sparkles key="est" size={18} strokeWidth={1.75} />, `Estado: ${p.estado}`] as Feat] : []),
    ...(p.orientacion ? [[<Compass key="ori" size={18} strokeWidth={1.75} />, p.orientacion] as Feat] : []),
    ...(p.disposicion ? [[<AlignCenter key="dis" size={18} strokeWidth={1.75} />, `Disposición ${p.disposicion}`] as Feat] : []),
  ];

  // C · Costos y financiación
  const featsCostos: Feat[] = [
    ...(p.expensas ? [[<Banknote key="exp" size={18} strokeWidth={1.75} />, `Expensas: $ ${fmtNum(p.expensas)}/mes`] as Feat] : []),
    ...(p.apto_credito ? [[<BadgeCheck key="cred" size={18} strokeWidth={1.75} />, "Apto crédito hipotecario"] as Feat] : []),
  ];

  const gruposSpecs: { titulo: string; items: Feat[] }[] = [
    { titulo: "Lo principal", items: featsPrincipal },
    { titulo: "Características", items: featsCaracteristicas },
    { titulo: "Costos y financiación", items: featsCostos },
  ].filter(g => g.items.length > 0);

  return (
    <>
      {publicada && (
        <>
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }} />
        </>
      )}
      {sumaVista && <RegistrarVista propertyId={p.id} />}
      {/* Para los anuncios de Meta: solo las publicadas están en el catálogo */}
      {sumaVista && publicada && <VistaPropiedadMeta propertyId={p.id} />}
      <div className="property-page-pad" style={{ minHeight: "100vh", background: "var(--cream)" }}>
        <Navbar />

        <main style={{ maxWidth: "var(--container)", margin: "0 auto", padding: "clamp(16px,4vw,28px) 20px clamp(40px,6vw,64px)" }}>
          {!publicada && (
            <div role="status" style={{ marginBottom: 18, padding: "12px 16px", borderRadius: "var(--radius-sm)", background: "#FFFBEB", border: "1px solid #FDE68A", fontFamily: "var(--font-sans)", fontSize: 13.5, lineHeight: 1.6, color: "#92400E" }}>
              <strong>Vista privada.</strong> Esta publicación está {p.status === "vendida" ? "marcada como vendida" : "pausada"}: solo
              la ven su dueño y el administrador. Para el público no existe.{" "}
              <Link href={`/panel/propiedades/${p.slug}/editar`} style={{ color: "#92400E", fontWeight: 700 }}>
                Editarla
              </Link>
            </div>
          )}

          {/* Breadcrumb */}
          <div style={{ fontFamily: "var(--font-sans)", fontSize: 12, color: "var(--ink-500)", marginBottom: 18, display: "flex", alignItems: "center", flexWrap: "wrap", gap: "2px 0", overflow: "hidden" }}>
            <Link href="/" style={{ color: "var(--ink-500)", textDecoration: "none" }}>Inicio</Link>
            <span style={{ color: "var(--gold-500)", margin: "0 8px" }}>/</span>
            <Link href="/propiedades" style={{ color: "var(--ink-500)", textDecoration: "none" }}>Propiedades</Link>
            {p.barrio && (
              <>
                <span style={{ color: "var(--gold-500)", margin: "0 8px" }}>/</span>
                <Link
                  href={
                    !esAlquiler && getBarrioPage(slugifyUbicacion(p.barrio))
                      ? `/propiedades/venta/${slugifyUbicacion(p.barrio)}`
                      : `/propiedades?provincia=${encodeURIComponent(p.provincia)}`
                  }
                  style={{ color: "var(--ink-500)", textDecoration: "none" }}
                >
                  {p.barrio}
                </Link>
              </>
            )}
            <span style={{ color: "var(--gold-500)", margin: "0 8px" }}>/</span>
            <span style={{ color: "var(--ink-800)", fontWeight: 500 }}>
              {p.titulo.slice(0, 45)}{p.titulo.length > 45 ? "…" : ""}
            </span>
          </div>

          {/* Vuelta al listado conservando filtros */}
          <div style={{ marginBottom: 16 }}>
            <VolverAResultados />
          </div>

          {/* Gallery (incluye el plano como último ítem, con chips Fotos/Plano) */}
          <PropertyGallery fotos={p.fotos} titulo={p.titulo} plano={p.plano} />

          {/* 2-column layout */}
          <div className="grid-detail">
            {/* Left — content */}
            <div>
              {/* Badges */}
              <div style={{ display: "flex", gap: 10, marginBottom: 14 }}>
                <span style={{ fontFamily: "var(--font-sans)", fontWeight: 600, fontSize: 11.5, padding: "6px 11px", borderRadius: 999, background: "rgba(14,44,80,.08)", color: "var(--navy-800)" }}>
                  {TIPO_LABEL[p.tipo]}
                </span>
                <span style={{
                  fontFamily: "var(--font-sans)", fontWeight: 600, fontSize: 11.5,
                  padding: "6px 11px", borderRadius: 999,
                  background: "var(--navy-800)", color: "#fff",
                }}>
                  {esAlquiler ? "Alquiler" : "Venta"}
                </span>
              </div>

              {/* Title */}
              <h1 style={{
                fontFamily: "var(--font-display)", fontWeight: 600,
                fontSize: "clamp(22px,4vw,34px)",
                lineHeight: 1.15, letterSpacing: "-.02em", color: "var(--navy-800)", margin: "0 0 10px",
              }}>
                {p.titulo}
              </h1>

              {/* Location */}
              <div style={{ display: "flex", alignItems: "center", gap: 6, fontFamily: "var(--font-sans)", fontSize: 15, color: "var(--ink-600)", marginBottom: 10 }}>
                <MapPin size={17} strokeWidth={1.75} color="var(--gold-600)" />
                {/* `ciudad` guarda la provincia en la mayoría de las publicaciones:
                    sin descartar repetidos quedaba "Provincia de Buenos Aires,
                    Provincia de Buenos Aires" */}
                {[...new Set([p.barrio, p.ciudad, p.provincia].filter(Boolean))].join(", ")}
                {p.direccion && ` · ${p.direccion}`}
              </div>

              {/* Social proof: vistas + antigüedad de la publicación */}
              <div style={{ display: "flex", alignItems: "center", gap: 16, fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--ink-400)", marginBottom: 28 }}>
                {(p.views ?? 0) >= 20 && (
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                    <Eye size={14} strokeWidth={1.75} /> {fmtNum(p.views!)} visitas
                  </span>
                )}
                <span>
                  {diasPublicada === 0 ? "Publicada hoy" : diasPublicada === 1 ? "Publicada ayer" : `Publicada hace ${diasPublicada} días`}
                </span>
              </div>

              {/* Specs agrupadas */}
              <div className="specs-blocks">
                {gruposSpecs.map((grupo) => (
                  <div key={grupo.titulo} className="specs-block">
                    <p className="specs-group-label">{grupo.titulo}</p>
                    <div className="grid-specs-group">
                      {grupo.items.map(([icon, text], i) => (
                        <div key={i} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <span style={{
                            width: 38, height: 38, borderRadius: "var(--radius-sm)",
                            background: "var(--navy-50)", display: "flex",
                            alignItems: "center", justifyContent: "center", flexShrink: 0,
                            color: "var(--navy-700)",
                          }}>
                            {icon}
                          </span>
                          <span style={{ fontFamily: "var(--font-sans)", fontSize: 14, color: "#3b362e", fontWeight: 500 }}>
                            {text}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {/* Costos estimados de compra */}
              {!esAlquiler && <CostosCompra precio={p.precio} moneda={p.moneda} provincia={p.provincia} aptoCredito={p.apto_credito} config={costosConfig} />}

              {/* Mapa */}
              {geoResult && (
                <div style={{ marginBottom: 32 }}>
                  <h3 style={{
                    fontFamily: "var(--font-display)", fontWeight: 600,
                    fontSize: 22, color: "var(--navy-800)", margin: "0 0 14px",
                  }}>
                    Ubicación
                  </h3>
                  <PropertyMapWrapper
                    lat={geoResult.lat}
                    lng={geoResult.lng}
                    titulo={p.titulo}
                    aproximada={geoResult.aproximada}
                  />
                </div>
              )}

              {/* Description */}
              {p.descripcion && (
                <>
                  <h3 style={{ fontFamily: "var(--font-display)", fontWeight: 600, fontSize: 22, color: "var(--navy-800)", margin: "0 0 12px" }}>
                    Descripción
                  </h3>
                  <DescripcionExpandible texto={p.descripcion} />
                </>
              )}

              {/* Publisher tag + compartir */}
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 26, marginBottom: 18 }}>
                <span style={{ height: 1.5, width: 60, background: "var(--gold-500)", display: "block" }} />
                <span style={{ fontFamily: "var(--font-sans)", fontSize: 11.5, color: "var(--ink-400)" }}>
                  Publicado por el propietario
                </span>
              </div>
              {publicada && <ShareButtons url={urlFicha} title={`${p.titulo} · Espacio Inmobiliario`} />}
            </div>

            {/* Right — sticky sidebar */}
            <div className="detail-sidebar" id="consultar">
              <div style={{
                background: "#fff", border: "1px solid var(--line-200)",
                borderRadius: "var(--radius-lg)", boxShadow: "var(--shadow-md)", padding: 24,
              }}>
                {/* Price label */}
                <div style={{ fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--ink-500)", marginBottom: 4 }}>
                  {esAlquiler ? "Alquiler mensual" : "Precio de venta"}
                </div>

                {/* Price */}
                <div style={{ fontFamily: "var(--font-sans)", fontWeight: 700, fontSize: 34, color: "var(--gold-700)", letterSpacing: "-.01em", marginBottom: precioPorM2 ? 6 : 18 }}>
                  {precio}
                </div>

                {/* Precio por m² + comparación con el barrio */}
                {precioPorM2 && (
                  <div style={{ fontFamily: "var(--font-sans)", marginBottom: 18 }}>
                    <span style={{ fontSize: 14, color: "var(--ink-500)" }}>
                      {p.moneda === "USD" ? "US$" : "$"} {fmtNum(precioPorM2)}/m²
                    </span>
                    {comparacionBarrio && Math.abs(comparacionBarrio.pct) >= 2 && (
                      <span style={{
                        display: "inline-block", marginLeft: 8, fontSize: 12, fontWeight: 600,
                        padding: "3px 9px", borderRadius: 999,
                        background: comparacionBarrio.pct < 0 ? "#F0FDF4" : "#FFF7ED",
                        color: comparacionBarrio.pct < 0 ? "#15803D" : "#C2410C",
                        border: `1px solid ${comparacionBarrio.pct < 0 ? "#BBF7D0" : "#FED7AA"}`,
                      }}>
                        {Math.abs(comparacionBarrio.pct)}% {comparacionBarrio.pct < 0 ? "debajo" : "sobre"} el promedio de {p.barrio}
                      </span>
                    )}
                  </div>
                )}

                {/* Dominio verificado — es de esta propiedad */}
                {p.dominio_estado === "aprobada" && <SelloDominio />}

                {/* Owner */}
                <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 0", borderTop: "1px solid var(--line-100)", marginBottom: 18 }}>
                  <span style={{
                    width: 44, height: 44, borderRadius: 999,
                    background: "var(--navy-800)", color: "#fff",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontFamily: "var(--font-display)", fontWeight: 600, fontSize: 17, flexShrink: 0,
                  }}>
                    {p.profiles?.nombre?.[0]?.toUpperCase() || "D"}
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontFamily: "var(--font-sans)", fontWeight: 600, fontSize: 14.5, color: "var(--ink-900)" }}>
                      {p.profiles?.nombre || "Propietario"}
                    </div>
                    {propietarioVerificado ? (
                      <div style={{ marginTop: 3 }}><SelloPropietario compacto /></div>
                    ) : (
                      <div style={{ fontFamily: "var(--font-sans)", fontSize: 12.5, color: "var(--ink-500)" }}>
                        Propietario directo
                      </div>
                    )}
                  </div>
                </div>

                {/* Inquiry form */}
                {publicada ? (
                  <ContactoPropiedad propertyId={p.id} dias={diasAgenda} ga={{ operacion: p.operacion, tipo: p.tipo }} />
                ) : (
                  <p style={{ fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--ink-500)", margin: 0 }}>
                    El formulario de contacto y la agenda de visitas se muestran cuando la publicación está activa.
                  </p>
                )}
              </div>

              {/* Reference */}
              <div style={{ fontFamily: "var(--font-sans)", fontSize: 12, color: "var(--ink-400)", textAlign: "center" }}>
                Ref: {p.id.slice(0, 8).toUpperCase()} · Publicado {new Date(p.created_at).toLocaleDateString("es-AR", { day: "numeric", month: "long", year: "numeric" })}
              </div>
            </div>
          </div>

          {/* Propiedades similares */}
          {similares.length > 0 && (
            <section style={{ marginTop: "clamp(40px,6vw,64px)" }}>
              <h2 style={{
                fontFamily: "var(--font-display)", fontWeight: 600,
                fontSize: "clamp(20px,3.5vw,28px)", letterSpacing: "-.01em",
                color: "var(--navy-800)", margin: "0 0 20px",
              }}>
                Otras propiedades que te pueden interesar
              </h2>
              <div className="grid-properties">
                {similaresConSello.map((s) => (
                  <TarjetaPropiedad key={s.id} property={s} />
                ))}
              </div>
            </section>
          )}
        </main>

        <Footer />
      </div>

      {/* Barra fija mobile con precio + contacto */}
      {publicada && (
        <StickyPropertyBar
          precio={precio}
          datos={{
            precioPorM2: precioPorM2
              ? `${p.moneda === "USD" ? "US$" : "$"} ${fmtNum(precioPorM2)}`
              : null,
            ambientes: esCochera ? null : p.ambientes,
            dormitorios: esCochera ? null : p.dormitorios,
            banos: esCochera ? null : p.banos,
            superficieTotal: p.superficie_total,
          }}
        />
      )}
    </>
  );
}
