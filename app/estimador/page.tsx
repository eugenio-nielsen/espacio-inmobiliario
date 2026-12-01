import { SITE } from "@/lib/site";
import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Guilloche from "@/components/ui/Guilloche";
import Tasador from "@/components/estimador/Tasador";
import InfoTasador, { PREGUNTAS_TASADOR } from "@/components/estimador/InfoTasador";
import { getContextoTasador } from "@/lib/estimador/data";
import "@/components/estimador/tasador.css";
import { ACLARATORIO } from "@/lib/estimador/aclaratorio";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Estimá cuánto vale tu departamento en CABA, gratis",
  description: `Valor de venta de un departamento en CABA en cinco pasos, con referencias por barrio. ${ACLARATORIO}`,
  alternates: { canonical: `${SITE}/estimador` },
  openGraph: {
    title: "Estimá cuánto vale tu departamento en CABA · Espacio Inmobiliario",
    description: `¿Cuánto vale tu departamento? Estimalo gratis en cinco pasos. ${ACLARATORIO}`,
    type: "website",
  },
};

/**
 * El estimador. La página es un escenario nocturno donde los papeles
 * quedan iluminados: arriba la pregunta, y la mesa de trabajo (la
 * escena del formulario y la ficha que se va escribiendo) cruza el
 * límite entre el navy y el crema. Todo lo interactivo vive en
 * components/estimador/Tasador.tsx; estilos en tasador.css (.ts-).
 */
export default async function EstimadorPage() {
  const { barrios, barriosConZonas, actualizado, fuente } = await getContextoTasador();
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: "Estimador online de departamentos en CABA",
      url: `${SITE}/estimador`,
      applicationCategory: "FinanceApplication",
      operatingSystem: "Web",
      inLanguage: "es-AR",
      description: `Estimá gratis el valor de venta de un departamento en la Ciudad de Buenos Aires, con valores de referencia por barrio. ${ACLARATORIO}`,
      offers: { "@type": "Offer", price: "0", priceCurrency: "ARS" },
      provider: { "@type": "Organization", name: "Espacio Inmobiliario", url: SITE },
      ...(actualizado && { dateModified: actualizado }),
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: PREGUNTAS_TASADOR.map((p) => ({ "@type": "Question", name: p.q, acceptedAnswer: { "@type": "Answer", text: p.a } })),
    },
  ];


  return (
    <div className="ts-pagina">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Navbar />

      <section className="ts-escenario" aria-labelledby="ts-titulo">
        <div className="ts-escenario-luz" aria-hidden="true" />
        <Guilloche id="ts-gq-escenario" className="ts-escenario-gq" />

        <div className="ts-apertura">
          <p className="ts-eyebrow">Estimador · Departamentos en CABA</p>
          <h1 id="ts-titulo" className="ts-titulo">
            <span className="ts-corte"><span>¿Cuánto vale</span></span>{" "}
            <span className="ts-corte"><em>tu departamento?</em></span>
          </h1>
          <p className="ts-lead">
            Cinco pasos, con el valor de referencia de
            {" "}{barrios.length} barrios porteños. Y si querés, Eugenio la revisa con vos sin cargo.
          </p>
          <p className="ts-aclaratorio">{ACLARATORIO}</p>
        </div>
      </section>

      <main className="ts-principal">
        <Tasador barrios={barrios} barriosConZonas={barriosConZonas} />
        <InfoTasador actualizado={actualizado} fuente={fuente} />
      </main>

      <Footer />
    </div>
  );
}
