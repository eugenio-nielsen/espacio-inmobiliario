"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight, Building2, CalendarClock, Check, ChevronDown, Edit2, ExternalLink, Eye, FileCheck2,
  Lock, Mail, MessageSquare, Pencil, Phone, Search, ShieldCheck, BadgeCheck, Star, UserRound, X,
  type LucideIcon,
} from "lucide-react";
import "./panel-por-dentro.css";

/**
 * "Así se ve tu panel": una muestra del panel del propietario, para que
 * quien llega a /propietarios/publicar vea qué le espera del otro lado de
 * crear la cuenta.
 *
 * No son capturas: es el panel rehecho con datos de ejemplo, con los mismos
 * estados, botones y textos que el real (components/panel). Así pesa poco,
 * se ve nítido en cualquier pantalla y no queda viejo si cambia un dato. Si
 * el panel cambia de verdad (un estado nuevo, un botón), hay que acordarse
 * de actualizar acá: lo que se muestra tiene que ser algo que hoy existe.
 *
 * Cuatro vistas en pestañas (consultas, agenda, propiedades y perfil).
 * Todas están siempre en el HTML y se superponen en la misma celda de la
 * grilla: la altura es la de la más alta, así que al cambiar de pestaña la
 * página no salta, y el texto sigue ahí para buscadores y lectores.
 *
 * La ventana es ilustrativa: va como imagen (role="img") con su descripción,
 * y nada de lo que hay adentro se puede tocar ni enfocar.
 *
 * Estilos en panel-por-dentro.css (prefijo .pp-).
 */

type IdVista = "consultas" | "agenda" | "publicaciones" | "perfil";

type Vista = {
  id: IdVista;
  tab: string;
  icon: LucideIcon;
  /** Lo que muestra la barra de direcciones de la ventana. */
  url: string;
  titulo: React.ReactNode;
  lead: string;
  puntos: string[];
  /** Descripción de la ventana para lectores de pantalla. */
  alt: string;
};

const VISTAS: Vista[] = [
  {
    id: "consultas",
    tab: "Consultas",
    icon: MessageSquare,
    url: "espacioinmobiliario.com.ar/panel",
    titulo: <>Cada interesado, <em>en su lugar</em></>,
    lead: "Cada consulta te llega por email y queda ordenada en tu panel, con su estado y su próximo paso.",
    puntos: [
      "Seguí a cada contacto: nuevo, visto, contactado o cerrado.",
      "Marcá a los prioritarios con una estrella y anotá la próxima acción, con fecha. Si se vence, se resalta.",
      "Respondé por mail o por WhatsApp con un clic: el saludo ya viene escrito.",
    ],
    alt: "Ejemplo de la sección Consultas recibidas del panel: una tabla con cinco consultas, el estado de cada una, su próxima acción y los botones para responder por mail o WhatsApp.",
  },
  {
    id: "agenda",
    tab: "Agenda",
    icon: CalendarClock,
    url: "espacioinmobiliario.com.ar/panel",
    titulo: <>Mostrás tu propiedad <em>cuando vos podés</em></>,
    lead: "Elegís tus horarios y los interesados piden turno online desde la ficha.",
    puntos: [
      "Marcá los días y franjas en que podés recibir, y cuánto dura cada visita: 30, 45 o 60 minutos.",
      "Cada pedido llega con los datos del interesado: confirmás o avisás que no podés, con un mensaje opcional.",
      "Solo se ofrecen horarios libres: uno ya confirmado no se vuelve a ofrecer.",
    ],
    alt: "Ejemplo de la sección Agenda de visitas del panel: los horarios en que el propietario puede mostrar la propiedad y dos pedidos de visita, uno por confirmar y otro ya confirmado.",
  },
  {
    id: "publicaciones",
    tab: "Propiedades",
    icon: Building2,
    url: "espacioinmobiliario.com.ar/panel",
    titulo: <>Todo lo que publicás, <em>de un vistazo</em></>,
    lead: "Al entrar ves cuánto se movió tu aviso: vistas, consultas y qué te falta responder.",
    puntos: [
      "Las vistas y las consultas de cada propiedad, con las nuevas resaltadas.",
      "Pausá, editá o marcá como vendida cuando quieras.",
      "Cargá otra propiedad desde el mismo lugar.",
    ],
    alt: "Ejemplo de la portada del panel: el resumen con publicaciones activas, vistas, consultas y visitas por confirmar, y dos propiedades con su estado, sus vistas y sus consultas.",
  },
  {
    id: "perfil",
    tab: "Perfil",
    icon: UserRound,
    url: "espacioinmobiliario.com.ar/panel/perfil",
    titulo: <>Un perfil que <em>da confianza</em></>,
    lead: "Tus datos de contacto y las validaciones que ve quien te consulta.",
    puntos: [
      "Validá tu identidad y tus publicaciones muestran el sello «Propietario verificado».",
      "Subí la escritura de una propiedad y suma el sello «Dominio verificado».",
      "Podés empezar sin validar nada: hasta cinco propiedades.",
    ],
    alt: "Ejemplo de la página Mis datos del panel: la identidad confirmada con el sello de propietario verificado, el estado de la escritura de cada propiedad y los datos de contacto.",
  },
];

export default function PanelPorDentro({ cta }: { cta: { href: string; texto: string } }) {
  const [activa, setActiva] = useState<IdVista>("consultas");
  const botones = useRef<(HTMLButtonElement | null)[]>([]);

  /** Flechas, Inicio y Fin entre pestañas, como en cualquier lista de pestañas. */
  function teclas(e: React.KeyboardEvent) {
    const i = VISTAS.findIndex(v => v.id === activa);
    let j = i;
    if (e.key === "ArrowRight") j = (i + 1) % VISTAS.length;
    else if (e.key === "ArrowLeft") j = (i - 1 + VISTAS.length) % VISTAS.length;
    else if (e.key === "Home") j = 0;
    else if (e.key === "End") j = VISTAS.length - 1;
    else return;
    e.preventDefault();
    setActiva(VISTAS[j].id);
    botones.current[j]?.focus();
  }

  return (
    <div className="pp">
      <div className="pp-tabs" role="tablist" aria-label="Secciones del panel" onKeyDown={teclas}>
        {VISTAS.map((v, i) => {
          const Icon = v.icon;
          const on = v.id === activa;
          return (
            <button
              key={v.id}
              ref={el => { botones.current[i] = el; }}
              type="button"
              role="tab"
              id={`pp-tab-${v.id}`}
              aria-selected={on}
              aria-controls={`pp-panel-${v.id}`}
              tabIndex={on ? 0 : -1}
              className="pp-tab"
              onClick={() => setActiva(v.id)}
            >
              <Icon size={15} strokeWidth={1.6} aria-hidden="true" />
              {v.tab}
            </button>
          );
        })}
      </div>

      <div className="pp-paneles">
        {VISTAS.map(v => (
          <div
            key={v.id}
            role="tabpanel"
            id={`pp-panel-${v.id}`}
            aria-labelledby={`pp-tab-${v.id}`}
            className={`pp-panel${v.id === activa ? " is-on" : ""}`}
          >
            <div className="pp-cab">
              <h3 className="pp-t">{v.titulo}</h3>
              <p className="pp-lead">{v.lead}</p>
            </div>

            <figure className="pp-fig">
              <div className="pp-ventana" role="img" aria-label={v.alt}>
                <div className="pp-barra" aria-hidden="true">
                  <span className="pp-luces"><i /><i /><i /></span>
                  <span className="pp-url"><Lock size={10} strokeWidth={2} />{v.url}</span>
                </div>
                <div className="pp-cuerpo" aria-hidden="true">
                  {v.id === "consultas" && <VentanaConsultas />}
                  {v.id === "agenda" && <VentanaAgenda />}
                  {v.id === "publicaciones" && <VentanaPublicaciones />}
                  {v.id === "perfil" && <VentanaPerfil />}
                </div>
              </div>
              <figcaption className="pp-nota">Datos de ejemplo.</figcaption>
            </figure>

            <ul className="pp-lista">
              {v.puntos.map(p => <li key={p}>{p}</li>)}
            </ul>
          </div>
        ))}
      </div>

      <div className="pp-cta">
        <p>Tu panel está listo apenas creás la cuenta.</p>
        <Link href={cta.href} className="pr-boton pr-boton-oro">
          {cta.texto}
          <ArrowRight size={16} strokeWidth={1.8} />
        </Link>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   Las ventanas. Datos inventados, estructura del panel real.
   ═══════════════════════════════════════════════════════════════ */

/** Cabecera de una sección del panel (la que se pliega): icono, título, resumen e insignia. */
function CabSeccion({
  icono, titulo, resumen, insignia,
}: { icono: React.ReactNode; titulo: string; resumen: string; insignia?: number }) {
  return (
    <div className="pp-sec-cab">
      <span className="pp-sec-ico">{icono}</span>
      <span className="pp-sec-txt">
        <span className="pp-sec-t">
          {titulo}
          {!!insignia && <span className="pp-insignia">{insignia}</span>}
        </span>
        <span className="pp-sec-r">{resumen}</span>
      </span>
      <ChevronDown size={16} strokeWidth={2} className="pp-chev" />
    </div>
  );
}

type Tono = "az" | "vi" | "am" | "ve" | "ro" | "gr";

function Chip({ tono, children }: { tono: Tono; children: React.ReactNode }) {
  return <span className={`pp-chip pp-chip-${tono}`}>{children}</span>;
}

/* ── Consultas ──────────────────────────────────────────────── */

const ESTADOS_CONSULTA = {
  nuevo: { label: "Nuevo", tono: "az" },
  visto: { label: "Visto", tono: "vi" },
  contactado: { label: "Contactado", tono: "am" },
  cerrado: { label: "Cerrado", tono: "gr" },
} as const;

type Consulta = {
  nombre: string;
  tel: string;
  prop: string;
  fecha: string;
  estado: keyof typeof ESTADOS_CONSULTA;
  prioritaria?: boolean;
  accion?: string;
  /** Fecha de la próxima acción; con `vencida` se marca en rojo. */
  cuando?: string;
  vencida?: boolean;
  /** Si está, la consulta se ve abierta con su mensaje. */
  mensaje?: string;
};

const CONSULTAS: Consulta[] = [
  {
    nombre: "Lucía Fernández", tel: "11 5555-0142", prop: "Depto 3 amb. con balcón", fecha: "1 dic",
    estado: "nuevo", prioritaria: true, accion: "Mandar plano", cuando: "2 dic",
    mensaje: "Hola, me interesa el departamento. ¿Acepta crédito hipotecario? Podría verlo este sábado.",
  },
  { nombre: "Martín Acosta", tel: "11 5555-0187", prop: "Depto 3 amb. con balcón", fecha: "30 nov", estado: "nuevo" },
  {
    nombre: "Sofía Ruiz", tel: "11 5555-0163", prop: "Casa con jardín y pileta", fecha: "29 nov",
    estado: "visto", accion: "Coordinar visita", cuando: "4 dic",
  },
  {
    nombre: "Diego Paredes", tel: "11 5555-0119", prop: "Casa con jardín y pileta", fecha: "27 nov",
    estado: "contactado", prioritaria: true, accion: "Llamar", cuando: "1 dic", vencida: true,
  },
  { nombre: "Carolina Vega", tel: "11 5555-0134", prop: "Depto 3 amb. con balcón", fecha: "22 nov", estado: "cerrado" },
];

function VentanaConsultas() {
  return (
    <div className="pp-tarjeta">
      <CabSeccion
        icono={<MessageSquare size={16} />}
        titulo="Consultas recibidas"
        resumen="5 en total"
        insignia={2}
      />
      <div className="pp-sec-cuerpo">
        <div className="pp-buscador">
          <Search size={13} />
          Buscar por nombre, mail o propiedad…
        </div>
        <div className="pp-filtros">
          <span className="pp-fil pp-fil-on">Todas (5)</span>
          <span className="pp-fil">★ Prioritarios (2)</span>
          <span className="pp-fil">Nuevo (2)</span>
          <span className="pp-fil">Visto (1)</span>
          <span className="pp-fil">Contactado (1)</span>
          <span className="pp-fil">Cerrado (1)</span>
        </div>

        <div className="pp-crm">
          <div className="pp-crm-fila pp-crm-cab">
            <span className="c-star" />
            <span className="c-who">Contacto</span>
            <span className="c-prop">Propiedad</span>
            <span className="c-fecha">Recibida</span>
            <span className="c-est">Estado</span>
            <span className="c-prox">Próxima acción</span>
            <span className="c-cont">Contactar</span>
          </div>
          {CONSULTAS.map(c => {
            const e = ESTADOS_CONSULTA[c.estado];
            return (
              <div key={c.nombre} className={`pp-crm-item${c.estado === "nuevo" ? " pp-crm-nueva" : ""}`}>
                <div className="pp-crm-fila">
                  <span className="c-star">
                    <Star size={14} strokeWidth={2} className={c.prioritaria ? "pp-estrella-on" : "pp-estrella"} />
                  </span>
                  <span className="c-who">
                    <b>
                      {c.nombre}
                      <ChevronDown size={11} className={c.mensaje ? "pp-giro" : ""} />
                    </b>
                    <small>{c.tel}</small>
                  </span>
                  <span className="c-prop">{c.prop}</span>
                  <span className="c-fecha">{c.fecha}</span>
                  <span className="c-est">
                    <span className={`pp-chip pp-chip-${e.tono} pp-chip-sel`}>
                      {e.label}<ChevronDown size={10} strokeWidth={2.4} />
                    </span>
                  </span>
                  <span className={`c-prox${c.accion ? "" : " c-prox-vacia"}`}>
                    {c.accion ? (
                      <>
                        <span className="pp-recorte">{c.accion}</span>
                        <span className={`pp-fecha${c.vencida ? " pp-fecha-vencida" : ""}`}>
                          <CalendarClock size={10} /> {c.cuando}
                        </span>
                      </>
                    ) : (
                      <span className="pp-agregar"><Pencil size={10} /> Agregar</span>
                    )}
                  </span>
                  <span className="c-cont">
                    <span className="pp-ico-btn"><Mail size={12} /></span>
                    <span className="pp-ico-btn pp-ico-btn-wa"><Phone size={12} /></span>
                  </span>
                </div>
                {c.mensaje && (
                  <div className="pp-crm-msg">
                    {c.mensaje}
                    <small>lucia.f@ejemplo.com · {c.tel}</small>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ── Agenda ─────────────────────────────────────────────────── */

function VentanaAgenda() {
  return (
    <div className="pp-tarjeta">
      <CabSeccion
        icono={<CalendarClock size={16} />}
        titulo="Agenda de visitas"
        resumen="1 pedido esperando tu confirmación"
        insignia={1}
      />
      <div className="pp-sec-cuerpo">
        <p className="pp-rotulo">Cuándo podés mostrar</p>
        <div className="pp-disp">
          <div className="pp-check">
            <span className="pp-caja-ok"><Check size={11} strokeWidth={3} /></span>
            <span>
              <b><CalendarClock size={13} /> Recibir visitas por agenda</b>
              <small>El interesado elige un horario de los que marques y vos confirmás.</small>
            </span>
          </div>
          <div className="pp-duracion">
            <span>Cada visita dura</span>
            <span className="pp-pill">30 min</span>
            <span className="pp-pill pp-pill-on">45 min</span>
            <span className="pp-pill">60 min</span>
          </div>
          <div className="pp-franja">
            <span className="pp-campo pp-campo-dia">Martes <ChevronDown size={11} /></span>
            <span>de</span><span className="pp-campo">18:00</span>
            <span>a</span><span className="pp-campo">20:00</span>
          </div>
          <div className="pp-franja">
            <span className="pp-campo pp-campo-dia">Sábado <ChevronDown size={11} /></span>
            <span>de</span><span className="pp-campo">10:00</span>
            <span>a</span><span className="pp-campo">13:00</span>
          </div>
        </div>

        <p className="pp-rotulo pp-rotulo-sep">Visitas pedidas</p>
        <div className="pp-visitas">
          <div className="pp-visita pp-visita-az">
            <div className="pp-visita-cab">
              <span>
                <b><CalendarClock size={13} /> Sábado 5 de diciembre, 10:30 h</b>
                <small>Depto 3 amb. con balcón · 45 min</small>
              </span>
              <Chip tono="az">A confirmar</Chip>
            </div>
            <div className="pp-visita-quien">
              <b>Lucía Fernández</b>
              <small>11 5555-0142 · lucia.f@ejemplo.com</small>
              <em>“¿Puedo ir con mi pareja?”</em>
            </div>
            <div className="pp-acciones">
              <span className="pp-btn pp-btn-ve"><Check size={12} /> Confirmar</span>
              <span className="pp-btn pp-btn-ro"><X size={12} /> No puedo</span>
              <span className="pp-btn pp-btn-wa"><Phone size={12} /> WhatsApp</span>
            </div>
          </div>
          <div className="pp-visita pp-visita-ve">
            <div className="pp-visita-cab">
              <span>
                <b><CalendarClock size={13} /> Martes 15 de diciembre, 18:45 h</b>
                <small>Casa con jardín y pileta · 45 min</small>
              </span>
              <Chip tono="ve">Confirmada</Chip>
            </div>
            <div className="pp-visita-quien pp-visita-quien-linea">
              <b>Diego Paredes</b>
              <small>11 5555-0119</small>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── Publicaciones ──────────────────────────────────────────── */

const KPIS = [
  { icono: Building2, valor: "2", etiqueta: "Publicaciones activas", sec: true },
  { icono: Eye, valor: "318", etiqueta: "Vistas de tus avisos", sec: true },
  { icono: MessageSquare, valor: "5", etiqueta: "Consultas recibidas" },
  { icono: MessageSquare, valor: "2", etiqueta: "Sin responder", destacado: true },
  { icono: CalendarClock, valor: "1", etiqueta: "Visitas a confirmar", destacado: true },
] as const;

const PROPIEDADES = [
  { titulo: "Departamento 3 ambientes con balcón", precio: "US$ 148.000", vistas: 212, consultas: 3, nuevas: 2, estado: 0 },
  { titulo: "Casa con jardín y pileta", precio: "US$ 235.000", vistas: 106, consultas: 2, nuevas: 0, estado: 0 },
] as const;

const ESTADOS_PROP = ["Activa", "Pausada", "Vendida"] as const;

function VentanaPublicaciones() {
  return (
    <div>
      <p className="pp-saludo">Hola, Marcela</p>
      <p className="pp-saludo-sub">Gestioná tus publicaciones, tus visitas y las consultas que recibís.</p>

      <div className="pp-kpis">
        {KPIS.map(k => {
          const Icon = k.icono;
          const destacado = "destacado" in k && k.destacado;
          return (
            <div key={k.etiqueta} className={`pp-kpi${destacado ? " pp-kpi-dest" : ""}${"sec" in k ? " pp-kpi-sec" : ""}`}>
              <Icon size={13} />
              <b>{k.valor}</b>
              <small>{k.etiqueta}</small>
            </div>
          );
        })}
      </div>

      <div className="pp-tarjeta">
        <CabSeccion
          icono={<Building2 size={16} />}
          titulo="Mis propiedades"
          resumen="2 publicaciones · 2 activas"
        />
        <div className="pp-sec-cuerpo">
          <div className="pp-props">
            {PROPIEDADES.map(p => (
              <article key={p.titulo} className="pp-prop">
                <div className="pp-foto">
                  <Building2 size={34} strokeWidth={1.1} />
                  <span className="pp-chip pp-chip-ve pp-foto-estado">Activa</span>
                </div>
                <div className="pp-prop-cuerpo">
                  <p className="pp-prop-nombre">{p.titulo}</p>
                  <p className="pp-precio">{p.precio}</p>
                  <div className="pp-prop-datos">
                    <span><Eye size={12} /> {p.vistas}</span>
                    <span className={p.nuevas ? "pp-azul" : ""}>
                      <MessageSquare size={12} /> {p.consultas}{p.nuevas ? ` · ${p.nuevas} nuevas` : ""}
                    </span>
                  </div>
                  <div className="pp-estados">
                    {ESTADOS_PROP.map((s, i) => (
                      <span key={s} className={i === p.estado ? "on" : ""}>{s}</span>
                    ))}
                  </div>
                  <div className="pp-prop-btns">
                    <span className="pp-btn pp-btn-ancho"><Edit2 size={12} /> Editar</span>
                    <span className="pp-btn"><ExternalLink size={12} /></span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── Perfil ─────────────────────────────────────────────────── */

function VentanaPerfil() {
  return (
    <div>
      <p className="pp-saludo">Mis datos</p>
      <p className="pp-saludo-sub">Tus datos de contacto y las validaciones que dan confianza a quien te consulta.</p>

      <div className="pp-tarjeta">
        <CabSeccion
          icono={<ShieldCheck size={16} />}
          titulo="Validaciones"
          resumen="Identidad confirmada · 1 dominio verificado"
        />
        <div className="pp-sec-cuerpo pp-validaciones">
          <div className="pp-caja">
            <div className="pp-caja-cab">
              <span className="pp-caja-ico"><ShieldCheck size={16} /></span>
              <b>Identidad confirmada</b>
              <Chip tono="ve">Aprobada</Chip>
            </div>
            <p>
              Tus publicaciones muestran el sello de <strong>Propietario verificado</strong> y ya no
              tenés límite para cargar propiedades.
            </p>
            <span className="pp-sello"><BadgeCheck size={12} strokeWidth={2.2} /> Propietario verificado</span>
          </div>

          <div className="pp-caja">
            <div className="pp-caja-cab">
              <span className="pp-caja-ico"><FileCheck2 size={16} /></span>
              <b>Dominio de tus propiedades</b>
            </div>
            <p>
              Subí la <strong>escritura donde figure tu nombre</strong>, una por propiedad. La que
              aprobemos muestra el sello de <strong>dominio verificado</strong> en su publicación.
            </p>
            <div className="pp-dominios">
              <div>
                <span className="pp-recorte">Departamento 3 ambientes con balcón</span>
                <Chip tono="ve">Aprobada</Chip>
              </div>
              <div>
                <span className="pp-recorte">Casa con jardín y pileta</span>
                <Chip tono="am">En revisión</Chip>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="pp-tarjeta pp-tarjeta-sep">
        <CabSeccion
          icono={<UserRound size={16} />}
          titulo="Datos de contacto"
          resumen="marcela@ejemplo.com · 11 5555-0123"
        />
      </div>
    </div>
  );
}
