import Reveal from "@/components/como-funciona/Reveal";
import FirmaEugenio from "@/components/como-funciona/FirmaEugenio";
import AsesoriaContacto from "@/components/precios/AsesoriaContacto";
import { WHATSAPP } from "@/lib/contacto";
import "./como-funciona.css";

/**
 * Quién está detrás, y cómo escribirle: Eugenio a la izquierda y el
 * formulario a la derecha. Lo comparten /como-funciona, /vender y las
 * landings de compra.
 * `motivo`: id de lib/motivos.ts para etiquetar la consulta. Los textos
 * vienen pensados para quien vende; las landings los cambian.
 */
export default function BloqueContacto({
  motivo,
  titulo = "No te vendemos nada. Hablemos de tu propiedad",
  bajada = "Escribime y te cuento cómo podemos ayudarte a vender. Sin compromiso.",
  placeholder,
  whatsappTexto,
}: {
  motivo?: string;
  titulo?: string;
  bajada?: string;
  placeholder?: string;
  /** Mensaje que aparece escrito al abrir WhatsApp. */
  whatsappTexto?: string;
} = {}) {
  return (
    <section
      id="contacto"
      className="cf-sect"
      style={{
        background: "var(--cream)",
        padding: "clamp(64px,9vw,110px) 24px",
        scrollMarginTop: 80,
      }}
    >
      <div className="cf-persona" style={{ maxWidth: "var(--container)", margin: "0 auto" }}>
        <div>
          <Reveal>
            <FirmaEugenio />
          </Reveal>

          <Reveal delay={140}>
            <blockquote className="cf-persona-cita">
              <p>
                &ldquo;Reviso personalmente cada publicación antes de que salga. Si algo no
                cierra, lo hablamos. Prefiero una propiedad menos publicada que un
                comprador desorientado.&rdquo;
              </p>
            </blockquote>
          </Reveal>

          <Reveal delay={220}>
            <div className="cf-persona-enlaces">
              <a
                href={`https://wa.me/${WHATSAPP}${whatsappTexto ? `?text=${encodeURIComponent(whatsappTexto)}` : ""}`}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: "inline-flex", alignItems: "center", gap: 9,
                  fontFamily: "var(--font-sans)", fontWeight: 500, fontSize: 13.5,
                  background: "var(--navy-800)", color: "#fff",
                  padding: "13px 24px", borderRadius: 2, textDecoration: "none",
                }}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                </svg>
                Escribirle a Eugenio
              </a>
              <a
                href="mailto:eugenio@espacioinmobiliario.com.ar"
                style={{
                  display: "inline-flex", alignItems: "center", gap: 8,
                  fontFamily: "var(--font-sans)", fontWeight: 500, fontSize: 13.5,
                  color: "var(--navy-800)", border: "1px solid var(--gold-300)",
                  padding: "13px 24px", borderRadius: 2, textDecoration: "none",
                }}
              >
                <span className="cf-mail-largo">eugenio@espacioinmobiliario.com.ar</span>
                <span className="cf-mail-corto">Enviar un mail</span>
              </a>
            </div>
          </Reveal>
        </div>

        <Reveal delay={120}>
          <div className="cf-persona-form">
            <header>
              <span className="cf-label cf-label-dark">Conversemos</span>
              <h2 className="cf-h2">{titulo}</h2>
              <p className="cf-lead">{bajada}</p>
            </header>
            {/* El botón de WhatsApp ya está al lado, junto a la firma */}
            <AsesoriaContacto motivo={motivo} conWhatsApp={false} placeholder={placeholder} />
          </div>
        </Reveal>
      </div>
    </section>
  );
}
