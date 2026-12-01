import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import {
  Tag, MessageCircle, CalendarDays, Sparkles, ShieldCheck, LineChart, LayoutDashboard, FileCheck, ArrowRight, Plus,
} from "lucide-react";
import { getCurrentUser, getCurrentProfile } from "@/lib/auth/user";
import SelloEN from "@/components/SelloEN";
import Guilloche from "@/components/ui/Guilloche";
import Secuencia from "@/components/ui/Secuencia";
import Indice, { type ItemIndice } from "@/components/ui/Indice";
import RegistroDueno from "@/components/propietarios/RegistroDueno";
import PanelPorDentro from "@/components/propietarios/PanelPorDentro";

import { SITE } from "@/lib/site";
import { ACLARATORIO } from "@/lib/estimador/aclaratorio";
const PAGINA = "/propietarios/publicar";

export const metadata: Metadata = {
  title: "Publicá tu propiedad gratis y sin comisión",
  description:
    "Publicá gratis tu departamento, casa o terreno en Espacio Inmobiliario: sin comisión, con las consultas de los interesados llegándote a tu email y a tu panel, y cada publicación revisada antes de salir.",
  alternates: { canonical: `${SITE}${PAGINA}` },
  openGraph: {
    title: "Publicá tu propiedad gratis · Espacio Inmobiliario",
    description: "Sin costo, sin comisión y con contacto directo con los interesados. Creá tu cuenta en un minuto.",
    type: "website",
  },
};

const PASOS = [
  { t: "Creá tu cuenta", d: "Nombre, teléfono y email. Lleva un minuto." },
  { t: "Cargá tu propiedad", d: "Fotos, datos y la ubicación con un pin en el mapa. La descripción, si querés, te ayudamos a escribirla." },
  { t: "La revisamos", d: "Cada publicación pasa por Eugenio antes de salir al portal." },
  { t: "Recibí a los interesados", d: "Te llegan sus consultas a tu email y a tu panel, o piden una visita en los horarios que elijas." },
] as const;

const INCLUYE: ItemIndice[] = [
  { icon: Tag, t: "Sin comisión", d: "No somos intermediarios: si vendés por tu cuenta, el trato es directo con el comprador." },
  { icon: MessageCircle, t: "Consultas al instante", d: "Los interesados te escriben desde la ficha y cada consulta te llega a tu email y a tu panel, sin intermediarios." },
  { icon: CalendarDays, t: "Agenda de visitas", d: "Elegís tus horarios, los interesados piden turno online y vos confirmás." },
  { icon: Sparkles, t: "Descripción asistida", d: "Te ayudamos a escribir la descripción a partir de los datos que cargás." },
  { icon: ShieldCheck, t: "Sellos de verificación", d: "Validá tu identidad y tu escritura: la ficha lo muestra y el comprador llega con más confianza." },
  { icon: FileCheck, t: "Revisión previa", d: "Ninguna publicación sale al portal sin haber sido revisada, una por una." },
  { icon: LineChart, t: "Estimador gratis", d: `Estimá el valor de tu departamento antes de ponerle precio. ${ACLARATORIO}`, cta: "Usar el estimador", href: "/estimador" },
  { icon: LayoutDashboard, t: "Tu panel", d: "Consultas, visitas y publicaciones en un solo lugar. Pausás o editás cuando quieras." },
];

const PREGUNTAS = [
  {
    q: "¿Hay comisión al vender?",
    a: "No. No somos intermediarios: el trato es entre vos y el comprador, y nosotros te acompañamos.",
  },
  {
    q: "¿Qué propiedades puedo publicar?",
    a: "Departamentos, casas, terrenos, locales, oficinas y cocheras, en venta, en la Ciudad y la Provincia de Buenos Aires.",
  },
  {
    q: "¿Cómo me contactan los interesados?",
    a: "Desde la ficha de tu propiedad: te dejan una consulta, que te llega por email y la ves en tu panel, o te piden una visita en los horarios que elegiste. Tu teléfono no se muestra en la publicación.",
  },
  {
    q: "¿Tengo que validar mi identidad?",
    a: "Para empezar, no: podés publicar hasta cinco propiedades sin validarla. Si la validás, tu ficha muestra el sello de Propietario verificado.",
  },
  {
    q: "¿Puedo pausar o editar la publicación?",
    a: "Sí, cuando quieras, desde tu panel: editás los datos y las fotos, y la marcás como pausada o vendida.",
  },
  {
    q: "¿Y si prefiero no ocuparme de la venta?",
    a: "Te acompañamos en toda la operación, de la definición del precio a la escritura. Sin comisión: no somos intermediarios.",
  },
] as const;

/**
 * La ficha del alta. Sin sesión, el formulario para crear la cuenta; con
 * la sesión iniciada, el acceso directo a cargar la propiedad. Aparece dos
 * veces en la página (apertura y cierre), cada una con su ancla.
 */
function FichaAlta({ conSesion, nombre, ancla }: { conSesion: boolean; nombre?: string; ancla: string }) {
  if (!conSesion) return <RegistroDueno pagina={PAGINA} ancla={ancla} />;
  return (
    <div className="pr-alta pr-alta-lista" id={ancla}>
      <header className="pr-alta-cab">
        <span className="pr-alta-k">Tu cuenta está lista</span>
        <h2 className="pr-alta-t">{nombre ? `${nombre}, ` : ""}<em>publicá tu propiedad</em></h2>
        <p className="pr-alta-sub">Fotos, datos y ubicación. Antes de salir al portal, la revisamos.</p>
      </header>
      <div className="pr-doble" aria-hidden="true" />
      <Link href="/panel/propiedades/nueva" className="pr-boton">
        <Plus size={16} strokeWidth={2} />
        Publicar mi propiedad
      </Link>
      <p className="pr-ya"><Link href="/panel">Ir a mi panel</Link></p>
    </div>
  );
}

/**
 * Publicá tu propiedad: la primera página del espacio para propietarios.
 *
 * Su único objetivo es que un dueño cree su cuenta y cargue su
 * propiedad. Por eso el alta está en la apertura (sin un clic de más),
 * lleva directo al formulario de carga, y vuelve a aparecer al final de
 * todo para quien llegó hasta ahí convencido. Todo lo que promete es
 * algo que la plataforma hace hoy; la muestra del panel usa datos de
 * ejemplo pero con la estructura del panel real.
 *
 * Con la sesión iniciada, en lugar del alta se ofrece publicar.
 */
export default async function PublicarPage() {
  const user = await getCurrentUser();
  const perfil = user ? await getCurrentProfile() : null;
  const nombre = perfil?.nombre?.trim().split(" ")[0];

  const faq = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: PREGUNTAS.map(p => ({ "@type": "Question", name: p.q, acceptedAnswer: { "@type": "Answer", text: p.a } })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faq) }} />

      {/* ── Apertura: la promesa y el alta, juntas ─────────────── */}
      <section className="pr-apertura" aria-labelledby="pr-titulo">
        <div className="pr-fondo" aria-hidden="true">
          <Image src="/img/portada.webp" alt="" fill loading="eager" fetchPriority="high" sizes="100vw" className="pr-foto" />
        </div>
        <div className="pr-velo" aria-hidden="true" />
        <Guilloche id="pr-gq" className="pr-gq" />

        <div className="pr-apertura-in">
          <div className="pr-texto">
            <p className="pr-eyebrow">Para propietarios</p>
            <h1 id="pr-titulo" className="pr-t">
              <span className="pr-corte"><span>Publicá tu propiedad.</span></span>{" "}
              <span className="pr-corte"><em>Sin comisión.</em></span>
            </h1>
            <p className="pr-lead">
              Las consultas de los interesados te llegan directo a tu email y a tu panel, sin intermediarios.
              Y cada publicación la revisa Eugenio Nielsen antes de salir al portal.
            </p>
            <ul className="pr-promesas">
              <li>Sin comisión</li>
              <li>Sin intermediarios</li>
              <li>Consultas a tu email y a tu panel</li>
              <li>Agenda de visitas online</li>
            </ul>
          </div>

          <div className="pr-alta-col">
            <SelloEN size={104} tono="claro" etiqueta="" className="pr-sello" />
            <FichaAlta conSesion={!!user} nombre={nombre} ancla="registro" />
          </div>
        </div>
      </section>

      {/* ── Cómo se publica ───────────────────────────────────── */}
      <section className="pr-seccion">
        <div className="pr-in">
          <header className="pr-cab">
            <p className="pr-cab-k">Cómo funciona</p>
            <h2 className="pr-cab-t">De la cuenta a la primera consulta, <em>en cuatro pasos</em></h2>
          </header>
          <Secuencia pasos={PASOS} tono="claro" />
        </div>
      </section>

      {/* ── Tu panel por dentro: qué hay del otro lado de la cuenta ─ */}
      <section className="pr-tour" aria-labelledby="pr-tour-t">
        <div className="pr-in">
          <header className="pr-cab">
            <p className="pr-cab-k">Tu panel de propietario</p>
            <h2 id="pr-tour-t" className="pr-cab-t">Así se ve tu panel <em>por dentro</em></h2>
            <p className="pr-cab-lead">
              Un vistazo a lo que vas a encontrar: consultas, visitas, propiedades y perfil.
            </p>
          </header>
          <PanelPorDentro
            cta={user
              ? { href: "/panel", texto: "Ir a mi panel" }
              : { href: "#registro-final", texto: "Crear mi cuenta gratis" }}
          />
        </div>
      </section>

      {/* ── Qué incluye ───────────────────────────────────────── */}
      <section className="pr-seccion pr-seccion-papel">
        <div className="pr-in">
          <header className="pr-cab">
            <p className="pr-cab-k">Qué incluye</p>
            <h2 className="pr-cab-t">Todo para vender <em>por tu cuenta</em></h2>
          </header>
          <Indice items={INCLUYE} tono="claro" columnas={4} />
        </div>
      </section>

      {/* ── Delegar ───────────────────────────────────────────── */}
      <section className="pr-delegar">
        <div className="pr-in pr-delegar-in">
          <div>
            <p className="pr-cab-k">¿Preferís no ocuparte?</p>
            <h2 className="pr-delegar-t">Te acompañamos, <em>sin comisión</em></h2>
          </div>
          <div>
            <p className="pr-delegar-d">
              Si no querés atender consultas ni visitas, te acompañamos en toda la
              operación, del valor a la escritura. No somos intermediarios, así que no hay comisión.
            </p>
            <Link href="/vender" className="pr-enlace">
              Cómo funciona la venta acompañada
              <ArrowRight size={15} strokeWidth={1.8} />
            </Link>
          </div>
        </div>
      </section>

      {/* ── Preguntas ─────────────────────────────────────────── */}
      <section className="pr-seccion">
        <div className="pr-in pr-in-angosto">
          <header className="pr-cab">
            <p className="pr-cab-k">Preguntas frecuentes</p>
            <h2 className="pr-cab-t">Antes de <em>publicar</em></h2>
          </header>
          <div className="pr-faq">
            {PREGUNTAS.map((p, i) => (
              <details key={p.q} className="pr-faq-item" open={i === 0}>
                <summary>
                  <span className="pr-faq-n" aria-hidden="true">{["I", "II", "III", "IV", "V", "VI"][i]}</span>
                  {p.q}
                </summary>
                <p>{p.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ── Cierre: el alta otra vez, al final de todo ─────────── */}
      <section className="pr-cierre" aria-labelledby="pr-cierre-t">
        <Guilloche id="pr-gq-cierre" className="pr-gq" />
        <div className="pr-in pr-cierre-in">
          <div className="pr-cierre-texto">
            <p className="pr-cab-k">Tu primera publicación</p>
            <h2 id="pr-cierre-t" className="pr-cierre-t">Tu propiedad, <em>frente a quienes buscan.</em></h2>
            <p className="pr-cierre-d">
              Creá tu cuenta, cargá tu propiedad y la revisamos antes de que salga al portal.
              Sin costo y sin comisión.
            </p>
            <ul className="pr-promesas">
              <li>Sin comisión</li>
              <li>Revisión previa</li>
              <li>Consultas a tu email y a tu panel</li>
              <li>Agenda de visitas online</li>
            </ul>
          </div>
          <div className="pr-alta-col">
            <FichaAlta conSesion={!!user} nombre={nombre} ancla="registro-final" />
          </div>
        </div>
      </section>
    </>
  );
}
