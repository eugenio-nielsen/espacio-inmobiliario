import Link from "next/link";
import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Reveal from "@/components/como-funciona/Reveal";
import BloqueContacto from "@/components/como-funciona/BloqueContacto";
import Metodo from "@/components/como-funciona/Metodo";
import Cinta from "@/components/como-funciona/Cinta";
import Motas from "@/components/como-funciona/Motas";
import PalabraRotativa from "@/components/como-funciona/PalabraRotativa";
import ExplainerVideo from "@/components/home/ExplainerVideo";
import { ArrowRight, Plus } from "lucide-react";
import "@/components/como-funciona/como-funciona.css";

import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Cómo funciona · Comprar y vender con acompañamiento",
  description:
    "Cómo funciona Espacio Inmobiliario paso a paso, para quien vende y para quien compra, con el acompañamiento de Eugenio Nielsen en cada operación.",
  alternates: { canonical: `${SITE}/como-funciona` },
  openGraph: {
    title: "Cómo funciona · Espacio Inmobiliario",
    description:
      "Sin comisiones: no somos intermediarios. Acompañamos a dueños y compradores en cada operación.",
    type: "website",
  },
};

const CINTA = [
  "Sin comisiones",
  "Trato directo con el dueño",
  "Sin intermediarios",
  "Acompañamiento en cada paso",
  "Cada publicación, revisada",
];

export default function ComoFuncionaPage() {
  return (
    <div className="cf-page">
      <Navbar />

      {/* ══ Apertura ═══════════════════════════════════════════
          Titular a la izquierda y el recorrido en video (el mismo de la
          home) a la derecha; en el celular, uno debajo del otro. */}
      <section
        className="cf-grain cf-hero"
        style={{
          position: "relative",
          background: "var(--navy-950)",
          padding: "clamp(64px,7vw,104px) 24px clamp(56px,7vw,92px)",
          overflow: "hidden",
        }}
      >
        {/* Luz cenital con deriva permanente */}
        <div
          className="cf-drift"
          style={{
            background:
              "radial-gradient(120% 80% at 50% -20%, rgba(185,159,102,.22), transparent 58%)",
          }}
        />
        <div
          className="cf-drift cf-drift-slow"
          style={{
            background:
              "radial-gradient(80% 60% at 20% 110%, rgba(35,76,122,.55), transparent 62%)",
          }}
        />
        <Motas />
        <div style={{
          position: "absolute", inset: 0, pointerEvents: "none",
          boxShadow: "inset 0 0 180px 40px rgba(3,10,20,.75)",
        }} />

        <div className="cf-apertura" style={{ position: "relative", maxWidth: "var(--container)", margin: "0 auto" }}>
          <div>
            <Reveal>
              <span className="cf-label">Transparencia en cada paso</span>
            </Reveal>

            <Reveal delay={120}>
              <h1 className="cf-h1" style={{ margin: "30px 0 0", maxWidth: "16ch" }}>
                Un mercado
                <br />
                inmobiliario
                <br />
                <span className="cf-italic">abierto</span>
                <br />
                <PalabraRotativa
                  palabras={["sin comisiones", "con acompañamiento", "sin sorpresas"]}
                  style={{ fontStyle: "italic", color: "var(--gold-300)" }}
                />
              </h1>
            </Reveal>

            <Reveal delay={240}>
              <div style={{ maxWidth: 520, marginTop: "clamp(28px,3.4vw,40px)" }}>
                <div className="cf-sweep is-in" style={{ marginBottom: 22 }} />
                <p className="cf-lead" style={{ color: "rgba(255,255,255,.66)", margin: 0 }}>
                  Espacio Inmobiliario conecta a dueños con compradores de manera directa,
                  sin comisiones. Detrás no hay un algoritmo: hay una persona,{" "}
                  <strong style={{ color: "var(--gold-300)", fontWeight: 500 }}>Eugenio Nielsen</strong>,
                  que revisa cada publicación y acompaña cada operación.
                </p>
              </div>
            </Reveal>

            <Reveal delay={360}>
              <div style={{
                display: "flex", gap: 14, flexWrap: "wrap",
                marginTop: "clamp(30px,3.6vw,44px)", alignItems: "center",
              }}>
                <Link href="/auth/registro" style={ctaGold}>
                  <Plus size={15} strokeWidth={2.2} />
                  Publicar mi propiedad gratis
                </Link>
                <Link href="/vender" style={ctaLine}>
                  Quiero vender
                  <ArrowRight size={14} strokeWidth={1.8} />
                </Link>
              </div>
            </Reveal>
          </div>

          <Reveal delay={200}>
            <ExplainerVideo />
          </Reveal>
        </div>
      </section>

      {/* ══ Cinta en movimiento permanente ═════════════════════ */}
      <Cinta frases={CINTA} />

      {/* ══ El método · un solo bloque conmutable ══════════════ */}
      <section
        className="cf-grain cf-sect"
        style={{
          position: "relative",
          background: "var(--navy-900)",
          padding: "clamp(64px,9vw,116px) 24px",
          overflow: "hidden",
        }}
      >
        <div
          className="cf-drift"
          style={{ background: "radial-gradient(70% 50% at 100% 0%, rgba(185,159,102,.12), transparent 60%)" }}
        />

        <div style={{ position: "relative", maxWidth: "var(--container)", margin: "0 auto" }}>
          <Reveal>
            <header style={{ textAlign: "center", maxWidth: 640, margin: "0 auto clamp(32px,4vw,48px)" }}>
              <span className="cf-label cf-label-center">El método</span>
              <h2 className="cf-h2" style={{ color: "#fff", margin: "26px 0 18px" }}>
                Elegí tu <span className="cf-italic">recorrido</span>
              </h2>
              <p className="cf-lead" style={{ color: "rgba(255,255,255,.58)", margin: 0 }}>
                El camino no es el mismo si venís a vender o a comprar.
                Mirá el que te toca.
              </p>
            </header>
          </Reveal>

          <Reveal delay={120}>
            <Metodo />
          </Reveal>
        </div>
      </section>

      {/* ══ Quién está detrás, y cómo escribirle ═══════════════
          Un solo bloque: Eugenio a la izquierda y el formulario a la derecha.
          El ancla #precios queda porque hubo links externos apuntando a esta
          altura de la página (el comparador de comisión vive en /vender). */}
      <span id="precios" aria-hidden="true" style={{ display: "block", scrollMarginTop: 80 }} />
      <BloqueContacto />

      {/* ══ Cierre ═════════════════════════════════════════════ */}
      <section
        className="cf-grain cf-sect"
        style={{
          position: "relative",
          background: "var(--navy-950)",
          padding: "clamp(64px,10vw,120px) 24px",
          textAlign: "center",
          overflow: "hidden",
        }}
      >
        <div
          className="cf-drift"
          style={{ background: "radial-gradient(100% 70% at 50% 110%, rgba(185,159,102,.20), transparent 60%)" }}
        />
        <Motas />

        <div style={{ position: "relative", maxWidth: 680, margin: "0 auto" }}>
          <Reveal>
            <span className="cf-label cf-label-center">Empezá ahora</span>
          </Reveal>
          <Reveal delay={120}>
            <h2 className="cf-h2" style={{ color: "#fff", margin: "28px 0 20px" }}>
              ¿Listo para dar el <span className="cf-italic">primer paso</span>?
            </h2>
          </Reveal>
          <Reveal delay={200}>
            <p className="cf-lead" style={{ color: "rgba(255,255,255,.6)", margin: "0 auto 38px", maxWidth: 470 }}>
              Publicar tu propiedad es sin compromisos y lleva menos de 5 minutos.
              Y tenés a Eugenio disponible ante cualquier consulta.
            </p>
          </Reveal>
          <Reveal delay={280}>
            <div style={{ display: "flex", gap: 14, justifyContent: "center", flexWrap: "wrap" }}>
              <Link href="/auth/registro" style={ctaGold}>
                <Plus size={15} strokeWidth={2.2} />
                Publicar mi propiedad gratis
              </Link>
              <Link href="/propiedades" style={ctaLine}>
                Ver propiedades
                <ArrowRight size={14} strokeWidth={1.8} />
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      <Footer />
    </div>
  );
}

/* ── Botones: rectos, finos, sin sombras — registro "ejecutivo" ── */
const ctaGold: React.CSSProperties = {
  display: "inline-flex", alignItems: "center", gap: 9,
  fontFamily: "var(--font-sans)", fontWeight: 600, fontSize: 13.5,
  letterSpacing: ".02em",
  background: "var(--gold-500)", color: "var(--navy-950)",
  padding: "15px 30px", borderRadius: 2, textDecoration: "none",
  border: "1px solid var(--gold-500)",
};
const ctaLine: React.CSSProperties = {
  display: "inline-flex", alignItems: "center", gap: 9,
  fontFamily: "var(--font-sans)", fontWeight: 500, fontSize: 13.5,
  letterSpacing: ".02em",
  background: "transparent", color: "rgba(255,255,255,.86)",
  border: "1px solid rgba(255,255,255,.24)",
  padding: "15px 30px", borderRadius: 2, textDecoration: "none",
};
