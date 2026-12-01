# Estimador de Precios de Deptos en CABA

Herramienta que estima un rango de valor de venta orientativo para departamentos en Capital Federal.

> ⚠️ No es una tasación profesional. Es una estimación orientativa basada en datos de mercado.

## Arquitectura

| Capa | Archivo |
|---|---|
| Página pública (wizard 3 pasos) | `app/estimador/page.tsx` + `components/estimador/EstimadorWizard.tsx` |
| API REST | `app/api/estimador/route.ts` (`POST /api/estimador`) |
| Motor de cálculo (puro) | `lib/estimador/engine.ts` |
| Tipos | `lib/estimador/types.ts` |
| Config por defecto | `lib/estimador/config.default.ts` |
| Lectura de datos | `lib/estimador/data.ts` |
| Lead + admin (server actions) | `lib/actions/estimador.ts` |
| Panel de admin | `app/panel/estimador/page.tsx` + `components/panel/EstimadorAdmin.tsx` |
| Email al admin       | `sendEstimacionLead` en `lib/email.ts` |
| Esquema SQL | `supabase/migrations/estimador.sql` |

## Modelo de cálculo

```
valorBase = m²Cubiertos × precioBarrio + m²Descubiertos × precioBarrio × factorDescubierto
índiceAjuste = producto de todos los coeficientes aplicables (topeado entre topeMin y topeMax)
valorEstimado = valorBase × índiceAjuste
rango = valorEstimado ± spread(confianza)
```

## Cómo actualizar los precios por barrio

**Opción A — Panel de admin (recomendado):**
1. Iniciá sesión con `eugenio@espacioinmobiliario.com.ar`
2. Entrá a `/panel/estimador` → pestaña **Precios por barrio**
3. Editá el valor y tocá guardar en cada barrio.

**Opción B — Directo en Supabase:**
- Tabla `barrio_precios`, columna `precio_m2_usd`.

**Opción C — Un corte completo (barrios, zonas, fuente y la nota del blog):**
1. Copiar `scripts/datos/precios-2026-10.json` con el mes nuevo y actualizar valores y `fuente.periodo`.
2. `node scripts/cargar-precios.mjs <archivo>` muestra los cambios sin escribir nada.
3. Con `--aplicar` guarda una copia en `exports/` y escribe en la base.

La nota `valor-del-metro-cuadrado-en-caba` se actualiza reemplazando frases puntuales. Si alguien la reescribió a mano y no coinciden, el script avisa y no escribe nada; con `--sin-nota` carga solo precios y zonas.

## Zonas dentro de los barrios

Viven en `config.zonas` y se editan en `/panel/estimador` → **Coeficientes**. Cada una tiene un contorno (o un círculo) y un precio propio (o un coeficiente sobre el barrio). Si la dirección cae en dos, gana la más chica. Solo se asigna zona si el mapa encuentra la altura exacta. Las zonas activas se muestran en `/precios-m2` y en la página del barrio.

## Fuente e historial

- `config.fuentePrecios` cita el origen de los valores en el sitio, el informe y el mail (hoy, Índice Roomix, CC BY 4.0, con ajustes propios).
- `precios_historial` guarda cada cambio de barrio o zona (`supabase/migrations/add_precios_historial.sql`).

## Cómo modificar / sumar / quitar coeficientes

En `/panel/estimador` → pestaña **Coeficientes**:
- Editá cualquier coeficiente, los topes y los rangos de confianza.
- Activá/desactivá factores (checkbox **Activo**) o eliminálos (🗑).
- En factores de tipo *rango* podés agregar/quitar tramos.
- **Guardar configuración** persiste todo en `estimador_config` (no requiere deploy).

Si la tabla `estimador_config` está vacía, el sistema usa `lib/estimador/config.default.ts`.

## Setup inicial

Correr `supabase/migrations/estimador.sql` en el SQL Editor de Supabase (crea tablas, RLS y seedea los 48 barrios).

## Futuras mejoras (IA + comparables reales)

1. **Comparables reales**: integrar avisos recientes (propios + scraping/feeds de Zonaprop/Argenprop) y ajustar por superficie/estado como define el método de comparables. El motor ya está preparado (mismo `índiceAjuste`).
2. **Modelo ML**: con suficientes operaciones cerradas, entrenar un regresor (gradient boosting) y combinarlo con el modelo de reglas (ensemble).
3. **Ajuste temporal**: índice de evolución de precios por barrio (mensual) para corregir comparables antiguos.
4. **Confianza basada en densidad de comparables** por barrio/tipología.
5. **Geolocalización fina**: ajustar por sub-zona dentro del barrio (cercanía a subte, parques, corredores premium).
