"use server";

import { sendAsesoriaLead, sendAsesoriaAcuse } from "@/lib/email";
import { checkRateLimit, checkRateLimitClave, RATE_LIMIT_MSG } from "@/lib/utils/rateLimit";
import { etiquetaMotivo } from "@/lib/motivos";
import { validarContacto } from "@/lib/utils/validarContacto";

/** Los únicos datos de origen que entran al mail, con su rótulo. */
const ORIGEN = [
  ["pagina", "Página"],
  ["utm_source", "Fuente"],
  ["utm_medium", "Medio"],
  ["utm_campaign", "Campaña"],
  ["utm_content", "Anuncio"],
  ["utm_term", "Término"],
  ["referrer", "Llegó desde"],
] as const;

/** Llega del navegador: solo claves conocidas, texto y con tope de largo. */
function origenLegible(origen?: Record<string, string>): [string, string][] {
  return ORIGEN.flatMap(([clave, rotulo]) => {
    const v = origen?.[clave];
    return typeof v === "string" && v.trim() ? [[rotulo, v.trim().slice(0, 120)] as [string, string]] : [];
  });
}

export async function enviarConsultaAsesoria(data: {
  nombre: string;
  email: string;
  telefono: string;
  mensaje: string;
  /** Id del motivo (ver lib/motivos.ts). Opcional: los formularios
      viejos siguen enviando sin él. */
  motivo?: string;
  website?: string; // honeypot
  /** Página y campaña desde la que escribe (ver lib/origen.ts). */
  origen?: Record<string, string>;
}): Promise<{ ok: boolean; error?: string }> {
  // Honeypot: solo los bots lo completan → simular éxito
  if (data.website?.trim()) return { ok: true };

  // Se valida antes del límite por IP: un número mal escrito no gasta intentos
  const contacto = validarContacto(data);
  if (!contacto.ok) return { ok: false, error: contacto.error };
  const mensaje = data.mensaje?.trim();
  if (!mensaje) return { ok: false, error: "Escribí tu consulta." };

  if (!(await checkRateLimit("asesoria", 3, 3600))) {
    return { ok: false, error: RATE_LIMIT_MSG };
  }

  try {
    await sendAsesoriaLead({
      nombre: contacto.nombre,
      email: contacto.email,
      telefono: contacto.telefono,
      mensaje,
      // Se traduce a etiqueta acá y no en el cliente: lo que llega del
      // navegador no es de fiar, y etiquetaMotivo cae en "Otra consulta"
      // ante cualquier valor inventado.
      motivo: data.motivo ? etiquetaMotivo(data.motivo) : undefined,
      origen: origenLegible(data.origen),
    });
    // Acuse a quien escribió. El email lo tipea cualquiera: tope por dirección
    // para que el formulario no sirva para mandarle mails a un tercero.
    const email = contacto.email.toLowerCase();
    if (await checkRateLimitClave(`asesoria-mail:${email}`, 2, 86400)) {
      try {
        await sendAsesoriaAcuse({
          para: email,
          nombre: contacto.nombre,
          mensaje,
          motivo: data.motivo ? etiquetaMotivo(data.motivo) : undefined,
        });
      } catch (e) {
        console.error("Error enviando el acuse de asesoría:", e);
      }
    }
    return { ok: true };
  } catch (e) {
    console.error("Error enviando consulta de asesoría:", e);
    return { ok: false, error: "No se pudo enviar el mensaje. Probá de nuevo." };
  }
}
