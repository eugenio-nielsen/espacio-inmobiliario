/**
 * Carga los precios por m² (barrios y zonas) y actualiza la nota del blog que
 * los lista. La base que toca es la de producción.
 *
 * Sin `--aplicar` no escribe nada: muestra qué cambiaría y deja la nota nueva
 * en exports/ para leerla.
 *
 * Con `--aplicar` primero guarda en exports/ una copia de lo que va a pisar.
 * Antes hay que correr supabase/migrations/add_precios_historial.sql, así el
 * historial arranca con los valores anteriores.
 *
 * Uso:  node scripts/cargar-precios.mjs [scripts/datos/precios-2026-10.json] [--aplicar] [--sin-nota]
 */
import { createClient } from "@supabase/supabase-js";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { DEFAULT_CONFIG } from "../lib/estimador/config.default.ts";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const aplicar = process.argv.includes("--aplicar");
const sinNota = process.argv.includes("--sin-nota");
const archivo = process.argv.slice(2).find((a) => !a.startsWith("--")) ?? join(raiz, "scripts/datos/precios-2026-10.json");
const datos = JSON.parse(readFileSync(archivo, "utf8"));
const SLUG_NOTA = "valor-del-metro-cuadrado-en-caba";

const env = Object.fromEntries(
  readFileSync(join(raiz, ".env.local"), "utf8")
    .split("\n").map((l) => l.trim()).filter((l) => l && !l.startsWith("#"))
    .map((l) => { const i = l.indexOf("="); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")]; }),
);
const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });

const fmt = (n) => new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0, useGrouping: "always" }).format(n);
const leer = async (consulta) => { const { data, error } = await consulta; if (error) throw new Error(error.message); return data; };

// ── Valores nuevos ───────────────────────────────────────────────
const { porcentaje, barrios: destacados } = datos.ajuste;
const ajustar = (barrio, precio) => (destacados.includes(barrio) ? Math.round((precio * (100 + porcentaje)) / 100) : precio);
const precios = Object.fromEntries(Object.entries(datos.barrios).map(([b, p]) => [b, ajustar(b, p)]));
const zonas = datos.zonas.map((z) => ({
  id: z.id, barrio: z.barrio, nombre: z.nombre, lat: z.lat, lng: z.lng, radioM: z.radioM ?? 0, coef: 1,
  precio: ajustar(z.barrio, z.precioPublicado), ...(z.poligono && { poligono: z.poligono }), activa: true,
}));

// ── Lo que hay hoy ───────────────────────────────────────────────
const actuales = await leer(supabase.from("barrio_precios").select("*").order("barrio"));
const filaConfig = await leer(supabase.from("estimador_config").select("*").eq("id", 1).maybeSingle());
const nota = await leer(supabase.from("posts").select("*").eq("slug", SLUG_NOTA).maybeSingle());
const historial = await supabase.from("precios_historial").select("id").limit(1);

const sobran = actuales.map((a) => a.barrio).filter((b) => !(b in precios));
const faltan = Object.keys(precios).filter((b) => !actuales.some((a) => a.barrio === b));
if (sobran.length || faltan.length) throw new Error(`Los barrios no coinciden. Sin valor nuevo: ${sobran}. No están en la base: ${faltan}.`);
const sueltas = zonas.filter((z) => !(z.barrio in precios));
if (sueltas.length) throw new Error(`Zonas de barrios desconocidos: ${sueltas.map((z) => z.nombre)}`);

console.log(`Fuente: ${datos.fuente.nombre}, ${datos.fuente.periodo}. +${porcentaje}% en: ${destacados.join(", ")}.\n`);
console.log("Barrio".padEnd(22), "actual".padStart(7), "nuevo".padStart(7), "cambio".padStart(7));
for (const a of actuales) {
  const n = precios[a.barrio], d = Math.round((n / a.precio_m2_usd - 1) * 100);
  console.log(a.barrio.padEnd(22), fmt(a.precio_m2_usd).padStart(7), fmt(n).padStart(7), `${d > 0 ? "+" : ""}${d}%`.padStart(7), destacados.includes(a.barrio) ? " *" : "");
}
console.log("\nZonas (precio nuevo):");
for (const z of zonas) console.log(`  ${z.barrio} / ${z.nombre}: ${fmt(z.precio)}${destacados.includes(z.barrio) ? " *" : ""}`);

// ── Config del estimador: las zonas y la fuente, sin tocar los ajustes ──
const guardada = filaConfig?.config;
const base = guardada?.version === DEFAULT_CONFIG.version ? guardada : DEFAULT_CONFIG;
const otras = (guardada?.zonas ?? []).filter((v) => !zonas.some((z) => z.barrio === v.barrio && z.nombre === v.nombre));
const config = { ...base, zonas: [...otras, ...zonas], fuentePrecios: datos.fuente };

// ── La nota del blog ─────────────────────────────────────────────
function armarNota(texto) {
  const orden = Object.entries(precios).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "es"));
  const [caro, ...siguientes] = orden;
  const barato = orden[orden.length - 1];
  const mitad = orden.length / 2;
  const mediana = Math.round((orden[mitad - 1][1] + orden[mitad][1]) / 2);
  const desde3000 = orden.filter(([, v]) => v >= 3000).length;
  const bajoMil = orden.filter(([b, v]) => v < 1000 && b !== barato[0]).reverse();
  const unir = (v) => new Intl.ListFormat("es-AR", { type: "conjunction" }).format(v);
  const conZonas = [...new Set(zonas.map((z) => z.barrio))].sort((a, b) => precios[b] - precios[a]);
  const mes = new Date().toLocaleDateString("es-AR", { month: "long", year: "numeric", timeZone: "America/Argentina/Buenos_Aires" });
  const f = datos.fuente;

  // Cada patrón reconoce el texto original y el que deja este mismo script,
  // para que sirva también en las próximas actualizaciones
  let t = texto;
  const cambiar = (patron, nuevo) => {
    const veces = t.match(new RegExp(patron.source, `${patron.flags.replace("g", "")}g`))?.length ?? 0;
    if (veces !== 1) throw new Error(`La nota cambió: ${patron} aparece ${veces} veces. No se escribe nada (con --sin-nota se cargan solo los precios).`);
    t = t.replace(patron, () => nuevo);
  };

  cambiar(/Estos son los valores de referencia del metro cuadrado[^\n]*/,
    `Estos son los valores de referencia del metro cuadrado en los 48 barrios de CABA, los mismos que usa nuestro estimador. Parten del [${f.nombre}](${f.url}) de ${f.periodo}, con ajustes propios.`);
  cambiar(/- [^\n]* encabeza con US\$[^\n]*/, `- ${caro[0]} encabeza con US$ ${fmt(caro[1])} por metro cuadrado; ${barato[0]} cierra con US$ ${fmt(barato[1])}.`);
  const enLetras = ["ninguno", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez"][desde3000] ?? desde3000;
  cambiar(/- La mitad de los barrios[^\n]*/, `- La mitad de los barrios está por debajo de US$ ${fmt(mediana)}, y solo ${enLetras} ${desde3000 === 1 ? "llega" : "llegan"} a US$ 3.000 o más.`);
  cambiar(/Valores de referencia en dólares por metro cuadrado[^\n]*/, "Valores de referencia en dólares por metro cuadrado, ordenados de mayor a menor.");
  cambiar(/\| \| Barrio \| US\$ por m² \|\n\| --- \| --- \| --- \|\n(?:\| \d+ \|[^\n]*\n)+/,
    `| | Barrio | US$ por m² |\n| --- | --- | --- |\n${orden.map(([b, v], i) => `| ${i + 1} | ${b} | ${fmt(v)} |`).join("\n")}\n`);
  cambiar(/\*(?:Valores de referencia del tasador|Fuente: )[^\n]*/,
    `*Fuente: [${f.nombre}](${f.url}), datos de ${f.periodo} ([${f.licencia}](${f.licenciaUrl})), con ajustes propios. Son precios de publicación, no de cierre. Actualizado en ${mes}.*`);
  cambiar(/:::dato\nUS\$ [\d.]+\n/, `:::dato\nUS$ ${fmt(mediana)}\n`);
  cambiar(/(?:## Barrios donde el valor cambia según la zona[\s\S]*?)?## Cómo leer estos valores/,
    `## Barrios donde el valor cambia según la zona

En ${unir(conZonas)}, el metro cuadrado cambia de una zona a otra. Estos son los valores por zona:

| Barrio | Zona | US$ por m² |
| --- | --- | --- |
${conZonas.flatMap((b) => zonas.filter((z) => z.barrio === b).sort((x, y) => y.precio - x.precio).map((z) => `| ${b} | ${z.nombre} | ${fmt(z.precio)} |`)).join("\n")}

El valor del barrio y el de cada zona se calculan por separado, así que las zonas no tienen por qué promediar el del barrio. Si cargás tu dirección en el [estimador](/estimador), usa el de tu zona.

## Cómo leer estos valores`);
  cambiar(/\*\*(?:Son para departamentos usados|Son precios de publicación)\.\*\*[^\n]*/,
    "**Son precios de publicación.** Salen de avisos de venta, que mezclan propiedades usadas y a estrenar; el precio al que se cierra una operación suele quedar por debajo del publicado.");
  cambiar(/\*\*(?:Son por metro cubierto|El balcón y la terraza no pesan igual)\.\*\*[^\n]*?(?:en el cálculo del tasador,|no a valor pleno:)(?= cada)/,
    "**El balcón y la terraza no pesan igual.** En el cálculo del estimador se suman a la superficie cubierta, pero no a valor pleno:");
  cambiar(/\*\*Son un (?:promedio|valor) del barrio, no el precio de tu unidad\.\*\*/, "**Son un valor del barrio, no el precio de tu unidad.**");
  cambiar(/(?:del promedio|de ese valor) \(piso, estado/, "de ese valor (piso, estado");
  cambiar(/(?<=\*\*¿Cuál es el barrio con el metro cuadrado más caro de CABA\?\*\*\n)[^\n]+/,
    `${caro[0]}, con un valor de referencia de US$ ${fmt(caro[1])} por metro cuadrado. Le siguen ${unir(siguientes.slice(0, 3).map(([b, v]) => `${b} (US$ ${fmt(v)})`))}.`);
  cambiar(/(?<=\*\*¿Y el más barato\?\*\*\n)[^\n]+/,
    `${barato[0]}, con US$ ${fmt(barato[1])} por metro cuadrado.${bajoMil.length ? ` Por debajo de los US$ 1.000 también ${bajoMil.length > 1 ? "están" : "está"} ${unir(bajoMil.map(([b, v]) => `${b} (US$ ${fmt(v)})`))}.` : ""}`);
  cambiar(/(?<=\*\*¿Sirven para casas o PH\?\*\*\n)[^\n]+/,
    "Las usamos para estimar departamentos. Para una casa o un PH conviene mirarlo aparte: [escribinos](/contacto?motivo=vender) y lo vemos.");

  return {
    contenido: t,
    resumen: "Los valores de referencia del metro cuadrado en los 48 barrios porteños y en zonas de algunos, cómo leerlos y un estimador para calcular el de tu departamento.",
    meta_description: `Cuánto vale el metro cuadrado en los 48 barrios de CABA: de US$ ${fmt(barato[1])} en ${barato[0]} a US$ ${fmt(caro[1])} en ${caro[0]}. Tabla por barrio y zona.`,
  };
}
const notaNueva = sinNota ? null : armarNota(nota.contenido);

mkdirSync(join(raiz, "exports"), { recursive: true });
if (!aplicar) {
  if (notaNueva) {
    const vista = join(raiz, "exports/vista-previa-nota-precios.md");
    writeFileSync(vista, `# ${nota.titulo}\n\n> ${notaNueva.resumen}\n>\n> ${notaNueva.meta_description}\n\n${notaNueva.contenido}\n`);
    console.log(`\nNota nueva para leer: ${vista}`);
  }
  console.log("\nNo se escribió nada en la base.");
  console.log(historial.error ? "Falta correr la migración del historial antes de aplicar." : "El historial ya está creado.");
  process.exit(0);
}

// ── Aplicar ──────────────────────────────────────────────────────
if (historial.error) throw new Error(`Primero corré supabase/migrations/add_precios_historial.sql (${historial.error.message}).`);
const inicio = new Date().toISOString();
const copia = join(raiz, `exports/precios-antes-${inicio.slice(0, 16).replace(/[:T]/g, "-")}.json`);
writeFileSync(copia, JSON.stringify({ barrio_precios: actuales, estimador_config: filaConfig, nota }, null, 2));
console.log(`\nCopia de lo anterior: ${copia}`);

await leer(supabase.from("barrio_precios").upsert(Object.entries(precios).map(([barrio, precio_m2_usd]) => ({ barrio, precio_m2_usd, updated_at: inicio }))));
await leer(supabase.from("estimador_config").upsert({ id: 1, config, updated_at: inicio }));
if (notaNueva) await leer(supabase.from("posts").update({ ...notaNueva, updated_at: inicio }).eq("id", nota.id));
await leer(supabase.from("precios_historial")
  .update({ fuente: `${datos.fuente.nombre}, ${datos.fuente.periodo} (+${porcentaje}% en destacados)` })
  .is("fuente", null).gte("registrado_at", new Date(Date.parse(inicio) - 60000).toISOString()));

// ── Verificar ────────────────────────────────────────────────────
const despues = await leer(supabase.from("barrio_precios").select("barrio, precio_m2_usd"));
const mal = despues.filter((d) => d.precio_m2_usd !== precios[d.barrio]);
const cfg = await leer(supabase.from("estimador_config").select("config").eq("id", 1).single());
const registros = await leer(supabase.from("precios_historial").select("barrio, zona, fuente"));
console.log(`Barrios: ${despues.length - mal.length}/${despues.length} con el valor nuevo.`);
console.log(`Zonas en la config: ${cfg.config.zonas.length}. Fuente: ${cfg.config.fuentePrecios?.nombre}.`);
console.log(`Historial: ${registros.length} registros (${registros.filter((r) => r.zona).length} de zonas).`);
if (mal.length) process.exit(1);
