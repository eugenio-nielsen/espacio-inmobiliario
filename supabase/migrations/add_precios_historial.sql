-- ============================================================
-- Historial de precios de referencia por m² (barrios y zonas)
-- Correr en: Supabase Dashboard → SQL Editor, ANTES de cargar precios nuevos.
-- Se puede correr más de una vez sin duplicar nada.
-- ============================================================

create table if not exists public.precios_historial (
  id            bigint generated always as identity primary key,
  barrio        text not null,
  zona          text,                        -- null = valor del barrio entero
  precio_m2_usd integer not null,
  fuente        text,                        -- de dónde salió; null = cargado a mano
  registrado_at timestamptz not null default now()
);

create index if not exists precios_historial_lugar
  on public.precios_historial (barrio, zona, registrado_at desc);

-- Sin policies: solo el service role lee y escribe (los triggers corren como dueños).
alter table public.precios_historial enable row level security;

-- ── Barrios: cada alta o cambio de precio queda registrado ───
create or replace function public.registrar_precio_barrio() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    insert into precios_historial (barrio, precio_m2_usd) values (new.barrio, new.precio_m2_usd);
  elsif new.precio_m2_usd is distinct from old.precio_m2_usd then
    insert into precios_historial (barrio, precio_m2_usd) values (new.barrio, new.precio_m2_usd);
  end if;
  return new;
end $$;

drop trigger if exists barrio_precios_historial on public.barrio_precios;
create trigger barrio_precios_historial
  after insert or update on public.barrio_precios
  for each row execute function public.registrar_precio_barrio();

-- ── Zonas: viven en la config del estimador; se registra la que cambió de precio ───
create or replace function public.registrar_precios_zonas() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into precios_historial (barrio, zona, precio_m2_usd)
  select z->>'barrio', z->>'nombre', round((z->>'precio')::numeric)::int
  from jsonb_array_elements(coalesce(new.config->'zonas', '[]'::jsonb)) as t(z)
  where z->>'precio' is not null
    and coalesce((z->>'activa')::boolean, true)
    and round((z->>'precio')::numeric)::int is distinct from (
      select h.precio_m2_usd from precios_historial h
      where h.barrio = z->>'barrio' and h.zona = z->>'nombre'
      order by h.registrado_at desc, h.id desc
      limit 1
    );
  return new;
end $$;

drop trigger if exists estimador_config_historial on public.estimador_config;
create trigger estimador_config_historial
  after insert or update on public.estimador_config
  for each row execute function public.registrar_precios_zonas();

-- ── Foto inicial: los valores vigentes al activar el historial ───
insert into public.precios_historial (barrio, precio_m2_usd, fuente, registrado_at)
select b.barrio, b.precio_m2_usd, 'Valores anteriores (criterio propio)', b.updated_at
from public.barrio_precios b
where not exists (
  select 1 from public.precios_historial h where h.barrio = b.barrio and h.zona is null
);
