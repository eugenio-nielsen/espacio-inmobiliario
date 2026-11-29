import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import BloqueContacto from "@/components/como-funciona/BloqueContacto";
import TarjetaPropiedad from "@/components/properties/TarjetaPropiedad";
import { conPropietarioVerificado } from "@/lib/propiedades/verificados";
import { createClient } from "@/lib/supabase/server";
import { PROPERTY_CARD_COLS, type PropertyCardData } from "@/lib/types";
import { LANDINGS_COMPRA, getLandingCompra } from "@/lib/landings";
import { SITE } from "@/lib/site";
import "./landing.css";

/** Landing de campaña: hero, las propiedades del criterio y contacto. */

export const revalidate = 300;

// Solo existen las landings de lib/landings.ts: lo demás es un 404
export const dynamicParams = false;

type PageProps = { params: Promise<{ landing: string }> };

export function generateStaticParams() {
  return LANDINGS_COMPRA.map((l) => ({ landing: l.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const l = getLandingCompra((await params).landing);
  if (!l) return { title: "Página no encontrada", robots: { index: false } };
  const url = `${SITE}/comprar/${l.slug}`;
  return {
    title: l.seoTitulo,
    description: l.seoDescripcion,
    alternates: { canonical: url },
    openGraph: { title: l.seoTitulo, description: l.seoDescripcion, url, type: "website" },
  };
}

export default async function LandingCompraPage({ params }: PageProps) {
  const l = getLandingCompra((await params).landing);
  if (!l) notFound();

  const supabase = await createClient();
  let consulta = supabase
    .from("properties")
    .select(PROPERTY_CARD_COLS)
    .eq("status", "activa")
    .eq("operacion", "venta");
  const { provincia, barrio, maxUsd } = l.filtro;
  if (provincia) consulta = consulta.eq("provincia", provincia);
  if (barrio) consulta = consulta.eq("barrio", barrio);
  if (maxUsd) consulta = consulta.eq("moneda", "USD").lte("precio", maxUsd);

  const { data } = await consulta.order("created_at", { ascending: false }).limit(96);
  const lista = await conPropietarioVerificado(supabase, (data ?? []) as PropertyCardData[]);
  const nombre = `${l.titulo} ${l.destacado}`;

  return (
    <div className="cf-page ld-page">
      <Navbar />

      <header className="ld-hero">
        <div className="ld-hero-in">
          <p className="ld-eyebrow">Dueño directo · Sin comisión</p>
          <h1 className="ld-t">
            {l.titulo} <em>{l.destacado}</em>
          </h1>
          <p className="ld-bajada">{l.bajada}</p>
          <div className="ld-ctas">
            {lista.length > 0 && (
              <a href="#propiedades" className="ld-btn ld-btn-oro">
                {lista.length === 1 ? "Ver la propiedad" : `Ver las ${lista.length} propiedades`}
              </a>
            )}
            <a href="#contacto" className="ld-btn ld-btn-linea">
              Consultar
              <ArrowRight size={14} strokeWidth={1.9} />
            </a>
          </div>
        </div>
      </header>

      <main id="propiedades" className="ld-lista" aria-label={nombre}>
        {lista.length > 0 ? (
          <div className="grid-properties ld-grid">
            {lista.map((p, i) => (
              <TarjetaPropiedad key={p.id} property={p} priority={i < 3} />
            ))}
          </div>
        ) : (
          <div className="ld-vacio">
            <p>En este momento no hay propiedades publicadas con este criterio.</p>
            <Link href="/propiedades">Ver todas las propiedades</Link>
          </div>
        )}
      </main>

      <BloqueContacto
        motivo="comprar"
        titulo="¿No encontraste lo que buscás?"
        bajada="Contame qué estás buscando y te ayudo a encontrarlo. Sin compromiso."
        placeholder="Zona, tipo de propiedad, ambientes y presupuesto aproximado *"
        whatsappTexto={`Hola Eugenio, vi la página "${nombre}" y quiero hacer una consulta.`}
      />

      <Footer />
    </div>
  );
}
