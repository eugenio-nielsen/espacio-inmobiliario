"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import type { InquiryStatus } from "@/lib/types";
import { sendInquiryToOwner, sendInquiryConfirmation } from "@/lib/email";
import { contactoBloqueado } from "@/lib/auditoria";
import { checkRateLimit, RATE_LIMIT_MSG } from "@/lib/utils/rateLimit";
import { validarContacto } from "@/lib/utils/validarContacto";
import { contactoDelDueno } from "@/lib/propiedades/dueno";

export async function sendInquiry(propertyId: string, formData: FormData) {
  // Honeypot: campo invisible que solo completan los bots → simular éxito
  if ((formData.get("website") as string)?.trim()) return { ok: true };

  // Se valida antes del límite por IP: un número mal escrito no gasta intentos
  const contacto = validarContacto({
    nombre: formData.get("nombre"),
    email: formData.get("email"),
    telefono: formData.get("telefono"),
  });
  if (!contacto.ok) return { error: contacto.error };
  const { nombre, email, telefono } = contacto;

  const mensaje = (formData.get("mensaje") as string)?.trim();
  if (!mensaje) return { error: "Escribí tu consulta." };

  // Máx. 5 consultas por hora por IP (protege DB y cuota de emails)
  if (!(await checkRateLimit("inquiry", 5, 3600))) {
    return { error: RATE_LIMIT_MSG };
  }

  // Contactos bloqueados por el admin: simular éxito sin guardar ni mandar mails
  if (await contactoBloqueado(email, telefono)) return { ok: true };

  const supabase = await createClient();
  const { error } = await supabase.from("inquiries").insert({
    property_id: propertyId,
    nombre, email, telefono, mensaje,
    status: "nuevo", favorito: false,
  });

  if (error) return { error: "No se pudo enviar la consulta. Intentá nuevamente." };

  // Obtener datos de la propiedad y del dueño para los emails
  try {
    const { data: property } = await supabase
      .from("properties")
      .select("titulo, operacion, barrio, tipo, short_id, owner_id")
      .eq("id", propertyId)
      .single();

    if (property) {
      const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://espacio-inmobiliario-one.vercel.app";
      const { slugifyUbicacion } = await import("@/lib/ubicaciones");
      const barrioSlug = slugifyUbicacion(property.barrio || "sin-ubicacion");
      const propertyUrl = `${siteUrl}/propiedades/${property.operacion}/${barrioSlug}/${property.tipo}/${property.short_id}`;

      // El dueño sale de la propiedad que quien consulta puede ver; su email
      // se lee en el servidor porque la base no lo deja leer desde afuera
      const owner = await contactoDelDueno(property.owner_id);

      // Email al dueño + copia al admin
      if (owner?.email) {
        await sendInquiryToOwner({
          ownerEmail: owner.email,
          ownerNombre: owner.nombre,
          propertyTitulo: property.titulo,
          propertyUrl,
          interesadoNombre: nombre,
          interesadoEmail: email,
          interesadoTelefono: telefono,
          mensaje,
        });
      }

      // Confirmación al interesado
      await sendInquiryConfirmation({
        interesadoEmail: email,
        interesadoNombre: nombre,
        propertyTitulo: property.titulo,
        propertyUrl,
      });
    }
  } catch (emailError) {
    // El email falla silenciosamente — la consulta ya fue guardada
    console.error("Error enviando email de consulta:", emailError);
  }

  revalidatePath("/panel");
  return { ok: true };
}

export async function updateInquiryStatus(id: string, status: InquiryStatus) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "No autenticado" };

  // Verificar que la consulta pertenece a una propiedad del usuario
  const { data: inquiry } = await supabase
    .from("inquiries")
    .select("property_id, properties(owner_id)")
    .eq("id", id)
    .single();

  if (!inquiry) return { error: "Consulta no encontrada" };

  await supabase
    .from("inquiries")
    .update({ status, leida: status !== "nuevo" })
    .eq("id", id);

  revalidatePath("/panel");
  return { ok: true };
}

export async function toggleFavorito(id: string, current: boolean) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "No autenticado" };

  // RLS ya limita el update a las propiedades del usuario
  const { error } = await supabase
    .from("inquiries")
    .update({ favorito: !current })
    .eq("id", id);

  if (error) return { error: "No se pudo marcar la consulta." };

  revalidatePath("/panel");
  return { ok: true };
}

/**
 * Guarda qué falta hacer con un lead y para cuándo.
 * Vaciar el texto borra también la fecha: no tiene sentido una
 * fecha suelta sin acción asociada.
 */
export async function actualizarProximaAccion(
  id: string,
  texto: string,
  fecha: string | null
) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "No autenticado" };

  const limpio = texto.trim().slice(0, 200);

  const { error } = await supabase
    .from("inquiries")
    .update({
      proxima_accion: limpio || null,
      proxima_accion_fecha: limpio ? (fecha || null) : null,
    })
    .eq("id", id);

  if (error) return { error: "No se pudo guardar la próxima acción." };

  revalidatePath("/panel");
  return { ok: true };
}

export async function markPropertyInquiriesVisto(propertyId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  await supabase
    .from("inquiries")
    .update({ status: "visto", leida: true })
    .eq("property_id", propertyId)
    .eq("status", "nuevo");

  revalidatePath("/panel");
}
