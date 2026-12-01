import type { Metadata } from "next";
import { Fragment } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { SITE } from "@/lib/site";
import { BARRIOS_CABA, slugifyUbicacion } from "@/lib/ubicaciones";
import { COMUNA_DE_BARRIO } from "@/lib/barrios";
import { getPreciosConFecha, zonasConPrecio, fmtUsd, fmtDif } from "@/lib/mercado";
import { getEstimadorConfig } from "@/lib/estimador/data";
import { ArrowRight, Calculator } from "lucide-react";
import { ACLARATORIO } from "@/lib/estimador/aclaratorio";
import FuentePrecios from "@/components/precios/FuentePrecios";

export const revalidate = 3600;

const fmtFecha = (iso: string) =>
  new Date(iso).toLocaleDateString("es-AR", { day: "numeric", month: "long", year: "numeric", timeZone: "America/Argentina/Buenos_Aires" });

const lista = (nombres: string[]) => new Intl.ListFormat("es-AR", { style: "long", type: "conjunction" }).format(nombres);

// En el celular se va la comuna y la diferencia de cada zona baja de renglón:
// así el valor se ve sin deslizar la tabla de costado
const ESTILOS_TABLA = `
@media (max-width: 560px) {
  .pm2 .pm2-comuna { display: none; }
  .pm2 th, .pm2 td { padding-left: 8px !important; padding-right: 8px !important; }
  .pm2 td { white-space: nowrap; }
  .pm2 tr > :first-child { width: 26px !important; }
  .pm2 .pm2-zona { padding-left: 16px !important; }
  .pm2 .pm2-dif { display: block; margin-left: 0 !important; font-size: 12px !important; }
}`;

export async function generateMetadata(): Promise<Metadata> {
  const title = "Precio del metro cuadrado en CABA por barrio";
  const description = "Cuánto vale el m² en cada uno de los 48 barrios de la Ciudad de Buenos Aires, y por zona en algunos: ranking de más caro a más barato, con valores de referencia en dólares.";
  return {
    title,
    description,
    alternates: { canonical: `${SITE}/precios-m2` },
    openGraph: { title, description, url: `${SITE}/precios-m2`, type: "website" },
  };
}

export default async function PreciosM2Page() {
  const [filas, config] = await Promise.all([getPreciosConFecha(), getEstimadorConfig()]);
  const ranking = filas
    .filter((f) => BARRIOS_CABA.includes(f.barrio))
    .sort((a, b) => b.precio - a.precio);

  const promedio = ranking.length ? ranking.reduce((s, f) => s + f.precio, 0) / ranking.length : 0;
  const masCaro = ranking[0];
  const masBarato = ranking[ranking.length - 1];
  const ultima = ranking.reduce((max, f) => (f.actualizado > max ? f.actualizado : max), "");
  const zonas = zonasConPrecio(config, Object.fromEntries(ranking.map((f) => [f.barrio, f.precio])));
  const abiertos = ranking.map((f) => f.barrio).filter((b) => zonas[b]);
  const fuente = config.fuentePrecios;

  const dataset = {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: "Precio de referencia del metro cuadrado en CABA, por barrio y zona",
    description: "Valor de referencia en dólares del m² en cada barrio de la Ciudad de Buenos Aires, y en zonas de algunos, usado por el estimador online de Espacio Inmobiliario.",
    url: `${SITE}/precios-m2`,
    inLanguage: "es-AR",
    spatialCoverage: "Ciudad Autónoma de Buenos Aires, Argentina",
    creator: { "@type": "Organization", name: "Espacio Inmobiliario", url: SITE },
    ...(fuente && { isBasedOn: fuente.url, ...(fuente.licenciaUrl && { license: fuente.licenciaUrl }) }),
    ...(ultima && { dateModified: ultima }),
    variableMeasured: "Precio del metro cuadrado (USD)",
  };
  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Inicio", item: SITE },
      { "@type": "ListItem", position: 2, name: "Precio del m² por barrio", item: `${SITE}/precios-m2` },
    ],
  };

  const celda: React.CSSProperties = { padding: "11px 14px", borderBottom: "1px solid var(--line-200)", fontSize: 14.5 };
  const celdaZona: React.CSSProperties = { ...celda, padding: "8px 14px", fontSize: 13.5, color: "var(--ink-600)", background: "var(--cream)" };

  return (
    <div style={{ minHeight: "100vh", background: "var(--cream)" }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(dataset) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }} />
      <Navbar />

      <main style={{ maxWidth: "var(--container)", margin: "0 auto", padding: "clamp(20px,4vw,32px) 20px clamp(40px,6vw,64px)", fontFamily: "var(--font-sans)" }}>
        <div style={{ fontSize: 13, color: "var(--ink-500)", marginBottom: 18 }}>
          <Link href="/" style={{ color: "var(--ink-500)", textDecoration: "none" }}>Inicio</Link>
          <span style={{ color: "var(--gold-500)", margin: "0 6px" }}>/</span>
          Precio del m² por barrio
        </div>

        <h1 style={{ fontFamily: "var(--font-display)", fontWeight: 600, fontSize: "clamp(26px,4.8vw,42px)", letterSpacing: "-.02em", color: "var(--navy-800)", margin: "0 0 14px" }}>
          Precio del metro cuadrado en CABA, barrio por barrio
        </h1>
        <p style={{ fontSize: 16, lineHeight: 1.75, color: "var(--ink-600)", maxWidth: 760, margin: "0 0 10px" }}>
          Cuánto vale el metro cuadrado en cada uno de los {ranking.length} barrios porteños, ordenados de más caro a más barato.
          {abiertos.length > 0 && <> En {lista(abiertos)} mostramos además el valor de cada zona.</>}{" "}
          Son los valores de referencia que usa nuestro estimador online
          {ultima ? <>, actualizados el {fmtFecha(ultima)}</> : null}.
        </p>
        {ranking.length > 0 && (
          <p style={{ fontSize: 16, lineHeight: 1.75, color: "var(--ink-600)", maxWidth: 760, margin: "0 0 26px" }}>
            El promedio de los barrios es de <b>US$ {fmtUsd(promedio)}/m²</b>. El barrio más caro es{" "}
            <b>{masCaro.barrio}</b> (US$ {fmtUsd(masCaro.precio)}/m²) y el más accesible,{" "}
            <b>{masBarato.barrio}</b> (US$ {fmtUsd(masBarato.precio)}/m²).
          </p>
        )}

        <style>{ESTILOS_TABLA}</style>
        <div style={{ background: "#fff", border: "1px solid var(--line-200)", borderRadius: "var(--radius-md)", boxShadow: "var(--shadow-sm)", overflowX: "auto", marginBottom: 14 }}>
          <table className="pm2" style={{ width: "100%", borderCollapse: "collapse" }}>
            <caption style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>
              Precio de referencia del m² por barrio de CABA{abiertos.length > 0 ? " y por zona" : ""}, en dólares
            </caption>
            <thead>
              <tr style={{ background: "var(--navy-50)", textAlign: "left", color: "var(--navy-800)" }}>
                <th scope="col" style={{ ...celda, fontWeight: 600, width: 56 }}>#</th>
                <th scope="col" style={{ ...celda, fontWeight: 600 }}>Barrio</th>
                <th scope="col" className="pm2-comuna" style={{ ...celda, fontWeight: 600 }}>Comuna</th>
                <th scope="col" style={{ ...celda, fontWeight: 600, textAlign: "right" }}>US$ por m²</th>
                <th scope="col" style={{ ...celda, fontWeight: 600, textAlign: "right" }}>Depto. de 50 m²</th>
              </tr>
            </thead>
            <tbody>
              {ranking.map((f, i) => (
                <Fragment key={f.barrio}>
                  <tr>
                    <td style={{ ...celda, color: "var(--ink-500)" }}>{i + 1}</td>
                    <th scope="row" style={{ ...celda, fontWeight: 500, textAlign: "left" }}>
                      <Link href={`/propiedades/venta/${slugifyUbicacion(f.barrio)}`} style={{ color: "var(--navy-800)", textDecoration: "none" }}>
                        {f.barrio}
                      </Link>
                    </th>
                    <td className="pm2-comuna" style={{ ...celda, color: "var(--ink-500)" }}>{COMUNA_DE_BARRIO[f.barrio] ?? "—"}</td>
                    <td style={{ ...celda, textAlign: "right", fontWeight: 600, color: "var(--navy-800)" }}>{fmtUsd(f.precio)}</td>
                    <td style={{ ...celda, textAlign: "right", color: "var(--ink-600)" }}>US$ {fmtUsd(f.precio * 50)}</td>
                  </tr>
                  {(zonas[f.barrio] ?? []).map((z) => (
                    <tr key={z.nombre}>
                      <td style={celdaZona} />
                      <th scope="row" className="pm2-zona" style={{ ...celdaZona, fontWeight: 400, textAlign: "left", paddingLeft: 30 }}>
                        {z.nombre}
                        <span className="pm2-dif" style={{ marginLeft: 8, fontSize: 12.5, color: "var(--ink-500)" }}>
                          {z.difPct === 0 ? "igual que el barrio" : `${fmtDif(z.difPct)} vs. el barrio`}
                        </span>
                      </th>
                      <td className="pm2-comuna" style={celdaZona} />
                      <td style={{ ...celdaZona, textAlign: "right", color: "var(--navy-800)" }}>{fmtUsd(z.precio)}</td>
                      <td style={{ ...celdaZona, textAlign: "right" }}>US$ {fmtUsd(z.precio * 50)}</td>
                    </tr>
                  ))}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
        <p style={{ fontSize: 13.5, lineHeight: 1.65, color: "var(--ink-500)", maxWidth: 760, margin: "0 0 10px" }}>
          Los valores son una referencia por metro cuadrado: el precio de una propiedad concreta depende del piso, el estado, la
          luz, la orientación, las amenities y la antigüedad.
          {abiertos.length > 0 && " El valor del barrio y el de cada zona se calculan por separado, así que las zonas no tienen por qué promediar el del barrio."}{" "}
          Para una estimación con esos factores, usá el estimador. {ACLARATORIO}
        </p>
        {fuente && (
          <p style={{ fontSize: 13.5, lineHeight: 1.65, color: "var(--ink-500)", maxWidth: 760, margin: 0 }}>
            <FuentePrecios fuente={fuente} />
          </p>
        )}

        <div style={{ background: "var(--navy-800)", borderRadius: "var(--radius-lg)", padding: "clamp(28px,4vw,40px)", textAlign: "center", marginTop: 36 }}>
          <h2 style={{ fontFamily: "var(--font-display)", fontWeight: 600, fontSize: "clamp(20px,3.5vw,28px)", color: "#fff", margin: "0 0 10px" }}>
            ¿Cuánto vale tu departamento?
          </h2>
          <p style={{ fontSize: 15, color: "rgba(255,255,255,.78)", maxWidth: 480, margin: "0 auto 22px", lineHeight: 1.6 }}>
            Estimalo gratis en cinco pasos: elegís el barrio y cargás los datos, y el estimador te devuelve un rango de valor.
          </p>
          <Link href="/estimador" className="esbtn esbtn-gold" style={{ fontWeight: 600, borderRadius: "var(--radius-sm)", border: "1.5px solid transparent", display: "inline-flex", alignItems: "center", gap: 8, fontSize: 14.5, padding: "13px 24px", background: "var(--gold-500)", color: "#26200f", textDecoration: "none" }}>
            <Calculator size={16} strokeWidth={2} /> Estimar mi departamento <ArrowRight size={15} />
          </Link>
        </div>
      </main>

      <Footer />
    </div>
  );
}
