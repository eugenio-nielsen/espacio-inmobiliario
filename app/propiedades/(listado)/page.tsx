import { SITE } from "@/lib/site";
import { Fragment, Suspense } from "react";
import Link from "next/link";
import RecordarBusqueda from "@/components/properties/RecordarBusqueda";
import BusquedaMeta from "@/components/analytics/BusquedaMeta";
import { createClient } from "@/lib/supabase/server";
import type { Metadata } from "next";
import { PROPERTY_CARD_COLS, type PropertyCardData } from "@/lib/types";
import TarjetaPropiedad from "@/components/properties/TarjetaPropiedad";
import { conPropietarioVerificado } from "@/lib/propiedades/verificados";
import ListadoFilters from "@/components/properties/ListadoFilters";
import SortSelect from "@/components/properties/SortSelect";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export const revalidate = 60;

const DESCRIPCION = "Buscá casas, departamentos, terrenos, locales, oficinas y cocheras en venta directamente de sus dueños en Buenos Aires. Sin comisiones.";

/**
 * Listado general. Las búsquedas filtradas (tipo, precio, texto, orden…) son
 * combinaciones casi infinitas de la misma lista: no se indexan, pero sí se
 * siguen los links. Cada página de la paginación es su propia URL canónica,
 * y los filtros por tipo tienen su landing propia en /propiedades/venta/<tipo>.
 */
export async function generateMetadata({ searchParams }: { searchParams: Promise<SearchParams> }): Promise<Metadata> {
  const sp = await searchParams;
  const filtrada = Object.entries(sp).some(([k, v]) => k !== "pagina" && !!v);
  const pagina = Math.max(1, Number(sp.pagina) || 1);
  return {
    title: pagina > 1 ? `Propiedades en venta · Página ${pagina}` : "Propiedades en venta",
    description: DESCRIPCION,
    alternates: { canonical: pagina > 1 && !filtrada ? `${SITE}/propiedades?pagina=${pagina}` : `${SITE}/propiedades` },
    ...(filtrada && { robots: { index: false, follow: true } }),
  };
}

const PAGE_SIZE = 12;

const pagBtn: React.CSSProperties = {
  height: 36, padding: "0 14px", borderRadius: "var(--radius-sm)",
  display: "flex", alignItems: "center", justifyContent: "center",
  fontFamily: "var(--font-sans)", fontSize: 13.5, fontWeight: 500,
  textDecoration: "none", background: "#fff", color: "var(--ink-600)",
  border: "1.5px solid var(--line-200)", whiteSpace: "nowrap",
};

type SearchParams = {
  tipo?: string; operacion?: string; provincia?: string;
  dormitorios?: string; precio_min?: string; precio_max?: string;
  apto_credito?: string; orden?: string;
  pagina?: string; q?: string;
};

/** Lo que cuenta como buscar: el orden y la página no. */
const FILTROS = ["q", "tipo", "operacion", "provincia", "dormitorios", "precio_min", "precio_max", "apto_credito"] as const;

export default async function PropiedadesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const pagina = Math.max(1, Number(sp.pagina) || 1);
  const from = (pagina - 1) * PAGE_SIZE;

  const supabase = await createClient();
  let query = supabase
    .from("properties")
    .select(PROPERTY_CARD_COLS, { count: "exact" })
    .eq("status", "activa")
    .range(from, from + PAGE_SIZE - 1);

  if (sp.orden === "precio_asc")       query = query.order("precio", { ascending: true });
  else if (sp.orden === "precio_desc") query = query.order("precio", { ascending: false });
  else                                 query = query.order("created_at", { ascending: false });

  if (sp.tipo)       query = query.eq("tipo", sp.tipo);
  if (sp.operacion)  query = query.eq("operacion", sp.operacion);
  if (sp.provincia)  query = query.eq("provincia", sp.provincia);
  if (sp.dormitorios) query = query.gte("dormitorios", Number(sp.dormitorios));
  if (sp.precio_min) query = query.gte("precio", Number(sp.precio_min));
  if (sp.precio_max) query = query.lte("precio", Number(sp.precio_max));
  if (sp.apto_credito) query = query.eq("apto_credito", true);

  if (sp.q) {
    // comas y paréntesis rompen la sintaxis de .or() de PostgREST
    const q = sp.q.replace(/[,()]/g, " ").trim();
    if (q) {
      query = query.or(
        `titulo.ilike.%${q}%,barrio.ilike.%${q}%,ciudad.ilike.%${q}%,direccion.ilike.%${q}%`
      );
    }
  }

  const { data: properties, count } = await query;
  const lista = await conPropietarioVerificado((properties ?? []) as PropertyCardData[]);
  const totalPages = Math.ceil((count || 0) / PAGE_SIZE);
  const filtros = FILTROS.flatMap((k) => {
    const valor = String(sp[k] ?? "").trim();
    return valor ? [`${k}=${valor}`] : [];
  }).join("&");

  return (
    <div style={{ minHeight: "100vh", background: "var(--cream)" }}>
      <Suspense fallback={null}><RecordarBusqueda /></Suspense>
      <BusquedaMeta filtros={filtros} ids={lista.map((p) => p.id)} provincia={sp.provincia} />
      <Navbar />

      <main style={{ maxWidth: "var(--container)", margin: "0 auto", padding: "clamp(20px,4vw,32px) 20px clamp(40px,6vw,64px)" }}>
        {/* Breadcrumb */}
        <div style={{
          fontFamily: "var(--font-sans)", fontSize: 13,
          color: "var(--ink-500)", marginBottom: 18,
        }}>
          <Link href="/" style={{ color: "var(--ink-500)", textDecoration: "none" }}>Inicio</Link>
          <span style={{ color: "var(--gold-500)", margin: "0 6px" }}>/</span>
          Propiedades en venta
        </div>

        {/* Title + count */}
        <div style={{
          display: "flex", alignItems: "flex-end",
          justifyContent: "space-between", marginBottom: 22,
        }}>
          <h1 style={{
            fontFamily: "var(--font-display)", fontWeight: 600,
            fontSize: "clamp(22px,4vw,34px)",
            letterSpacing: "-.02em", color: "var(--navy-800)", margin: 0,
          }}>
            Propiedades en venta
          </h1>
        </div>

        {/* Filters */}
        {/* La key reinicia los campos cuando la búsqueda cambia desde afuera (el buscador de la barra) */}
        <ListadoFilters key={filtros} current={sp} />

        {/* Result count + sort */}
        <div style={{
          display: "flex", alignItems: "center",
          justifyContent: "space-between", margin: "26px 0 18px",
        }}>
          <p style={{ fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--ink-600)", margin: 0 }}>
            <b style={{ color: "var(--navy-800)" }}>{count ?? 0} propiedad{count !== 1 ? "es" : ""}</b> encontrada{count !== 1 ? "s" : ""}
          </p>
          <SortSelect current={sp} />
        </div>

        {/* Grid */}
        {!properties?.length ? (
          <div style={{
            textAlign: "center", padding: "64px 24px", background: "#fff",
            borderRadius: "var(--radius-lg)", border: "1px solid var(--line-200)",
          }}>
            <p style={{ fontFamily: "var(--font-sans)", color: "var(--ink-500)", marginBottom: 12 }}>
              No encontramos propiedades con esos filtros.
            </p>
            <Link href="/propiedades" style={{
              fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--gold-700)",
              textDecoration: "underline",
            }}>
              Ver todas las propiedades
            </Link>
          </div>
        ) : (
          <div className="grid-properties">
            {lista.map((p, i) => (
              // Las 3 primeras entran arriba del pliegue: se cargan con prioridad
              <TarjetaPropiedad key={p.id} property={p} priority={i < 3} />
            ))}
          </div>
        )}

        {/* Paginación · 1 … 4 5 6 … 20, con Anterior/Siguiente */}
        {totalPages > 1 && (
          <nav aria-label="Paginación" style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 8, marginTop: 40, flexWrap: "wrap" }}>
            {(() => {
              const hrefFor = (n: number) => {
                const params = new URLSearchParams(sp as Record<string, string>);
                params.set("pagina", String(n));
                return `/propiedades?${params.toString()}`;
              };
              // Siempre: primera, última, la actual y sus vecinas
              const visibles = [...new Set([1, totalPages, pagina - 1, pagina, pagina + 1])]
                .filter(n => n >= 1 && n <= totalPages)
                .sort((a, b) => a - b);

              return (
                <>
                  {pagina > 1 && (
                    <Link href={hrefFor(pagina - 1)} style={pagBtn} rel="prev">← Anterior</Link>
                  )}
                  {visibles.map((n, i) => (
                    <Fragment key={n}>
                      {i > 0 && n - visibles[i - 1] > 1 && (
                        <span style={{ fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--ink-400)", padding: "0 2px" }}>…</span>
                      )}
                      <Link
                        href={hrefFor(n)}
                        aria-current={n === pagina ? "page" : undefined}
                        style={{
                          width: 36, height: 36, borderRadius: "var(--radius-sm)",
                          display: "flex", alignItems: "center", justifyContent: "center",
                          fontFamily: "var(--font-sans)", fontSize: 14, fontWeight: 500,
                          textDecoration: "none",
                          background: n === pagina ? "var(--navy-800)" : "#fff",
                          color: n === pagina ? "#fff" : "var(--ink-600)",
                          border: `1.5px solid ${n === pagina ? "var(--navy-800)" : "var(--line-200)"}`,
                        }}
                      >
                        {n}
                      </Link>
                    </Fragment>
                  ))}
                  {pagina < totalPages && (
                    <Link href={hrefFor(pagina + 1)} style={pagBtn} rel="next">Siguiente →</Link>
                  )}
                </>
              );
            })()}
          </nav>
        )}
      </main>

      <Footer />
    </div>
  );
}
