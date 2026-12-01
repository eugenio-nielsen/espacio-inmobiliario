"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { flushSync } from "react-dom";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import RevisaTuMail from "@/components/auth/RevisaTuMail";
import { signUp } from "@/lib/actions/auth";
import { completarOrigen } from "@/lib/origen";

/**
 * El alta de propietario, en la misma página donde se lo invita: una
 * ficha de papel con cuatro campos y un solo botón. Usa la misma acción
 * que /auth/registro (signUp) con dos datos más:
 *
 *   · destino="publicar": al crear la cuenta va directo a cargar la
 *     propiedad, que es el objetivo de estas páginas.
 *   · pagina, utm_* y referrer: de dónde vino, para medir qué página o
 *     anuncio trae dueños (queda en los metadatos del usuario). Los utm y
 *     el referrer se leen al enviar (lib/origen.ts): ya no están en la URL
 *     si la persona navegó antes de registrarse.
 *
 * Como el sitio pide confirmar el email, al crear la cuenta todavía no hay
 * sesión: la ficha pasa a explicar que hay que revisar el mail (el
 * formulario queda oculto, no desmontado, por si hay que corregir el email).
 *
 * La página puede mostrarlo más de una vez (en la apertura y de nuevo al
 * final): cada copia lleva su propia `ancla`, para que el id no se repita.
 */
export default function RegistroDueno({ pagina, ancla = "registro" }: { pagina: string; ancla?: string }) {
  const [error, setError] = useState<string | null>(null);
  const [verClave, setVerClave] = useState(false);
  const [pendiente, setPendiente] = useState<string | null>(null);
  const [enviando, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);

  function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const datos = new FormData(e.currentTarget);
    completarOrigen(datos);
    startTransition(async () => {
      const r = await signUp(datos);
      if (r && "error" in r) setError(r.error);
      else if (r && "pendiente" in r) setPendiente(r.email);
    });
  }

  function corregirEmail() {
    // La ficha vuelve con lo que ya había cargado: el foco va al email
    flushSync(() => setPendiente(null));
    formRef.current?.querySelector<HTMLInputElement>('input[name="email"]')?.focus();
  }

  return (
    <>
      {pendiente && (
        <RevisaTuMail email={pendiente} destino="publicar" pagina={pagina} variante="papel" onCorregir={corregirEmail} ancla={ancla} />
      )}
      <form
        ref={formRef}
        className="pr-alta"
        onSubmit={enviar}
        // El aviso lleva el ancla mientras el formulario está oculto
        id={pendiente ? undefined : ancla}
        hidden={!!pendiente}
      >
        <input type="hidden" name="destino" value="publicar" />
        <input type="hidden" name="pagina" value={pagina} />

        <header className="pr-alta-cab">
          <span className="pr-alta-k">Alta de propietario</span>
          <h2 className="pr-alta-t">Creá tu cuenta <em>y publicá</em></h2>
          <p className="pr-alta-sub">Lleva un minuto. Después cargás tu propiedad.</p>
        </header>
        <div className="pr-doble" aria-hidden="true" />

        <label className="pr-campo">
          <span>Nombre completo</span>
          <input name="nombre" required autoComplete="name" placeholder="Ej.: Juan García" />
        </label>
        <label className="pr-campo">
          <span>Teléfono o WhatsApp</span>
          <input name="telefono" type="tel" inputMode="tel" required autoComplete="tel" placeholder="+54 9 11 1234-5678" />
          <small>Es el número al que te van a escribir los interesados.</small>
        </label>
        <label className="pr-campo">
          <span>Email</span>
          <input name="email" type="email" required autoComplete="email" placeholder="tu@email.com" />
        </label>
        <label className="pr-campo">
          <span>Contraseña</span>
          <span className="pr-clave">
            <input
              name="password"
              type={verClave ? "text" : "password"}
              required
              minLength={6}
              autoComplete="new-password"
              placeholder="Mínimo 6 caracteres"
            />
            <button
              type="button"
              onClick={() => setVerClave(v => !v)}
              aria-label={verClave ? "Ocultar contraseña" : "Mostrar contraseña"}
            >
              {verClave ? <EyeOff size={16} strokeWidth={1.7} /> : <Eye size={16} strokeWidth={1.7} />}
            </button>
          </span>
        </label>

        {error && <p className="pr-error" role="alert">{error}</p>}

        <button type="submit" className="pr-boton" disabled={enviando}>
          {enviando ? "Creando tu cuenta…" : "Crear cuenta y publicar"}
          {!enviando && <ArrowRight size={16} strokeWidth={1.8} />}
        </button>

        <p className="pr-legal">
          Al crear tu cuenta aceptás los <Link href="/terminos">términos y condiciones</Link> y
          la <Link href="/privacidad">política de privacidad</Link>.
        </p>
        <p className="pr-ya">
          ¿Ya tenés cuenta? <Link href="/auth/login">Iniciá sesión</Link>
        </p>
      </form>
    </>
  );
}
