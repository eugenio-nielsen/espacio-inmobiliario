import Link from "next/link";
import { ArrowRight } from "lucide-react";
import SelloEN from "@/components/SelloEN";
import FirmaTrazo from "@/components/FirmaTrazo";
import Guilloche from "@/components/ui/Guilloche";
import Reveal from "@/components/como-funciona/Reveal";
import { BARRIO_PAGES, TIPO_PAGES } from "@/lib/barrios";
import { HERRAMIENTAS } from "@/lib/herramientas";
import "./footer.css";

import { WHATSAPP, TELEFONO_TEXTO } from "@/lib/contacto";
const EMAIL = "eugenio@espacioinmobiliario.com.ar";


// El tercer dato es el nombre para lectores de pantalla, cuando el texto solo
// no alcanza para distinguir el destino de otro enlace igual
const ESPACIO: [string, string, string?][] = [
  ["Quiénes somos", "/sobre-nosotros"],
  ["Cómo funciona", "/como-funciona"],
  ["Vender mi propiedad", "/vender"],
  ["Comprar con respaldo", "/comprar"],
  ["Blog", "/blog"],
  ["Tertulia Inmobiliaria (foro)", "/foro"],
  ["Cátedra Inmobiliaria", "/catedra"],
  ["Publicar gratis", "/auth/registro", "Publicar gratis: crear mi cuenta"],
  ["Ingresar", "/auth/login"],
];

function IconoWhatsapp({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
    </svg>
  );
}

/**
 * Footer: el cierre de cada página, firmado.
 *
 * Es la versión nocturna del documento de Respaldo de la home: el mismo
 * idioma notarial (sello EN sobre guilloché, firma que se dibuja,
 * cláusulas en números romanos) grabado en oro sobre navy, como la tapa
 * de una escritura. Es lo único que se ve en TODAS las páginas, así que
 * es donde la identidad y la promesa trabajan la recordación.
 *
 * Cuatro bandas:
 *   1. Cierre      · invitación a hablar, con sello, firma y contacto.
 *   2. Ayuda       · cómo podemos ayudarte: compraventa, asesoramiento
 *                    e inversiones, cada una con su puerta de entrada.
 *   3. Directorio  · contacto directo + navegación del sitio.
 *   4. Legales     · y la marca grabada a todo el ancho, cortada al pie.
 *
 * Estilos en footer.css (prefijo .pie-), fuera de globals.css por el
 * cache de Tailwind que no ve los cambios en Windows.
 */
/** Lo que hacemos, en una línea cada uno, con la página que lo cuenta. */
const AYUDA = [
  { n: "I", t: "Compraventa", d: "Comprar o vender, hasta la escritura", href: "/como-funciona" },
  { n: "II", t: "Asesoramiento", d: "Entender la operación antes de decidir", href: "/contacto" },
  { n: "III", t: "Inversiones", d: "Cuándo conviene comprar o vender", href: "/contacto?motivo=invertir" },
] as const;

export default function Footer() {
  const anio = new Date().getFullYear();

  return (
    <footer className="pie">
      {/* ══ 1 · Cierre ════════════════════════════════════════ */}
      <section className="pie-cierre" aria-labelledby="pie-titulo">
        <div className="pie-luz" aria-hidden="true" />
        <div className="pie-cierre-in">
          <div className="pie-medalla">
            <Guilloche id="pie-gq" className="pie-gq" />
            <SelloEN size={176} tono="oscuro" etiqueta="Fundador" className="pie-sello" />
          </div>

          <div className="pie-carta">
            <span className="pie-eyebrow">Atención personal</span>
            <h2 id="pie-titulo" className="pie-t">
              Hablemos de tu <em>próxima operación.</em>
            </h2>
            <p className="pie-lead">
              Vender, comprar, invertir o entender una operación antes de
              decidir: te responde Eugenio Nielsen en persona, sin
              intermediarios y sin compromiso.
            </p>

            <div className="pie-firma-fila">
              <Reveal className="cf-firma pie-firma">
                <FirmaTrazo height={48} grosor={3.6} color="var(--gold-400)" />
              </Reveal>
              <div>
                <p className="pie-nombre">Eugenio Nielsen</p>
                <p className="pie-rol">Fundador · Espacio Inmobiliario</p>
              </div>
            </div>

            <div className="pie-ctas">
              <a
                className="pie-cta pie-cta-oro"
                href={`https://wa.me/${WHATSAPP}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <IconoWhatsapp size={15} />
                Hablar con Eugenio
              </a>
              <Link className="pie-cta pie-cta-texto" href="/contacto">
                Escribir una consulta
                <ArrowRight size={15} strokeWidth={1.8} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ══ 2 · Ayuda ═════════════════════════════════════════
          En todas las páginas: qué hacemos, en una línea por punto,
          y cada punto lleva a donde se cuenta. */}
      <section className="pie-ayuda" aria-labelledby="pie-ayuda-t">
        <div className="pie-ayuda-in">
          <p id="pie-ayuda-t" className="pie-ayuda-t">
            Cómo podemos <em>ayudarte</em>
          </p>
          <ol className="pie-clausulas">
            {AYUDA.map(c => (
              <li key={c.n}>
                <Link href={c.href} className="pie-clausula">
                  <span className="pie-num" aria-hidden="true">{c.n}</span>
                  <span>
                    <strong>{c.t}</strong>
                    {c.d}
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ══ 3 · Directorio ════════════════════════════════════ */}
      <nav className="pie-nav" aria-label="Pie de página">
        {/* Contacto con formato de membrete: rótulo y dato */}
        <div className="pie-col pie-membrete">
          <h3 className="pie-h">Contacto directo</h3>
          <dl>
            <div>
              <dt>WhatsApp</dt>
              <dd>
                <a href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noopener noreferrer">
                  {TELEFONO_TEXTO}
                </a>
              </dd>
            </div>
            <div>
              <dt>Correo</dt>
              <dd>
                {/* Si no entra, que corte después de la arroba y no en ".com.ar" */}
                <a href={`mailto:${EMAIL}`}>
                  {EMAIL.split("@")[0]}@<wbr />{EMAIL.split("@")[1]}
                </a>
              </dd>
            </div>
            <div>
              <dt>Base</dt>
              <dd>Buenos Aires, Argentina</dd>
            </div>
          </dl>
        </div>

        <div className="pie-col">
          <h3 className="pie-h">Propiedades</h3>
          {TIPO_PAGES.map((t) => (
            <Link key={t.slug} className="pie-link" href={`/propiedades/venta/${t.slug}`}>
              {t.plural} en venta
            </Link>
          ))}
          <Link className="pie-link" href="/propiedades">Ver todas</Link>
        </div>

        <div className="pie-col">
          <h3 className="pie-h">Barrios</h3>
          {BARRIO_PAGES.filter(b => b.intro.length > 0).map(b => (
            <Link key={b.slug} className="pie-link" href={`/propiedades/venta/${b.slug}`}>
              {b.nombre}
            </Link>
          ))}
          <Link className="pie-link" href="/precios-m2">Todos los barrios</Link>
        </div>

        <div className="pie-col">
          <h3 className="pie-h">Herramientas</h3>
          {HERRAMIENTAS.map(h => (
            <Link key={h.href} className="pie-link" href={h.href}>
              {h.label}
            </Link>
          ))}
          <Link className="pie-link" href="/precios-m2">Precio del m² por barrio</Link>
        </div>

        <div className="pie-col">
          <h3 className="pie-h">Espacio</h3>
          {ESPACIO.map(([texto, href, nombre]) => (
            <Link key={href} className="pie-link" href={href} aria-label={nombre}>{texto}</Link>
          ))}
        </div>
      </nav>

      {/* ══ 4 · Legales + marca grabada ═══════════════════════ */}
      <div className="pie-legal">
        <div className="pie-legal-in">
          <span>
            © {anio} Espacio Inmobiliario
            <span className="pie-sep" aria-hidden="true">◆</span>
            Buenos Aires, Argentina
          </span>
          <span>
            <Link href="/terminos">Términos y condiciones</Link>
            <span className="pie-sep" aria-hidden="true">◆</span>
            <Link href="/privacidad">Privacidad</Link>
          </span>
        </div>
      </div>

      {/* El apellido, grabado y repetido sin fin a todo el ancho: una
          cinta que corre despacio. Son dos grupos idénticos y la
          animación avanza exactamente uno, así el corte no se nota.
          La última imagen de cada página es la marca. */}
      <p className="pie-marca" aria-hidden="true">
        <span className="pie-marca-pista">
          {[0, 1].map(g => (
            <span key={g} className="pie-marca-grupo">
              {Array.from({ length: 6 }, (_, i) => (
                <span key={i} className="pie-marca-item">Nielsen</span>
              ))}
            </span>
          ))}
        </span>
      </p>
    </footer>
  );
}
