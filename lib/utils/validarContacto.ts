/**
 * Datos obligatorios para mandar cualquier contacto: nombre, email y
 * WhatsApp. Lo usan la consulta de la ficha, el pedido de visita y los
 * formularios de asesoría y contacto, así la regla es una sola.
 */

import { normalizarTelefono } from "@/lib/utils/telefono";

const EMAIL_VALIDO = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/;

export type ResultadoContacto =
  | { ok: true; nombre: string; email: string; telefono: string }
  | { ok: false; error: string };

/** Llega del navegador: puede faltar cualquier campo o no ser texto. */
const texto = (v: unknown) => (typeof v === "string" ? v.trim() : "");

export function validarContacto(datos: {
  nombre?: unknown;
  email?: unknown;
  telefono?: unknown;
}): ResultadoContacto {
  const nombre = texto(datos.nombre);
  if (!nombre) return { ok: false, error: "Ingresá tu nombre." };

  const email = texto(datos.email);
  if (!EMAIL_VALIDO.test(email)) return { ok: false, error: "Ingresá un email válido." };

  const tel = normalizarTelefono(texto(datos.telefono));
  if (!tel.ok) return { ok: false, error: tel.error };

  return { ok: true, nombre, email, telefono: tel.valor };
}
