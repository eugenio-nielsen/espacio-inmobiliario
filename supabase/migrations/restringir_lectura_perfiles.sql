-- ============================================================
-- Migración: cada cuenta lee solo su propio perfil
-- Correr en: Supabase Dashboard → SQL Editor
--
-- IMPORTANTE: correr DESPUÉS de publicar el código que la acompaña.
-- Con el código anterior, las fichas pierden el nombre de quien publica,
-- desaparecen los sellos y los dueños DEJAN DE RECIBIR LAS CONSULTAS.
--
-- La política "Perfiles visibles públicamente" (using true) dejaba leer
-- toda la tabla `profiles` (emails, teléfonos y datos de la validación de
-- identidad) a cualquiera con la clave pública del sitio, sin cuenta.
--
-- Después de esto:
--   · sin cuenta        → no lee ningún perfil
--   · con cuenta        → lee solo su fila
--   · service role      → lee todo (no pasa por RLS): lo usa el servidor
--                         para las fichas, los sellos, los avisos y el
--                         panel de administración
--
-- Todo va en una transacción: si encuentra otra política de lectura sobre
-- `profiles`, avisa cuál es y no cambia nada. Se puede correr más de una vez.
-- ============================================================

begin;

alter table public.profiles enable row level security;

drop policy if exists "Perfiles visibles públicamente" on public.profiles;
drop policy if exists "Cada cuenta lee su perfil" on public.profiles;

create policy "Cada cuenta lee su perfil"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

-- Las políticas se suman entre sí: con una sola más que deje leer, la tabla
-- podría seguir abierta aunque se haya quitado la de arriba.
do $$
declare
  otras text;
begin
  select string_agg(format('"%s" (%s, roles %s, using %s)', policyname, cmd, roles, qual), '; ')
    into otras
    from pg_policies
   where schemaname = 'public'
     and tablename = 'profiles'
     and cmd in ('SELECT', 'ALL')
     and policyname <> 'Cada cuenta lee su perfil'
     and roles <> array['service_role']::name[];
  if otras is not null then
    raise exception 'No se cambió nada. Hay otras políticas de lectura sobre profiles: %', otras;
  end if;
end $$;

commit;

-- Resultado: tiene que aparecer "Cada cuenta lee su perfil" como única
-- política de SELECT (además de la de edición, "Dueño edita su perfil").
select policyname, cmd, roles, qual, with_check
  from pg_policies
 where schemaname = 'public' and tablename = 'profiles'
 order by cmd, policyname;

-- ============================================================
-- VOLVER ATRÁS
-- Solo si algo se rompe y no se puede arreglar en el momento: vuelve a dejar
-- los datos personales a la vista. Copiar estas líneas sin los guiones.
-- ============================================================
-- begin;
-- drop policy if exists "Cada cuenta lee su perfil" on public.profiles;
-- drop policy if exists "Perfiles visibles públicamente" on public.profiles;
-- create policy "Perfiles visibles públicamente"
--   on public.profiles for select
--   using (true);
-- commit;
