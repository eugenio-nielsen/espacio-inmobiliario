// Genera las versiones livianas de las imágenes que el sitio sirve en cada
// visita. El optimizador de Next está apagado (ver next.config.ts), así que
// lo que está en el repo es exactamente lo que descarga el navegador.
//
// Los originales (public/logo.png, public/hero-bg.png y el póster .jpg, que
// además usan los mails) quedan como fuente: si cambia alguno, correr
//   node scripts/optimizar-imagenes.mjs
import { mkdir, stat } from "node:fs/promises";
import sharp from "sharp";

const webp = (quality) => ({ quality, effort: 6, smartSubsample: true });

const SALIDAS = [
  // Foto de portada (home y /propietarios/publicar). Calidad alta: el CSS la
  // levanta con brightness y eso delata la compresión.
  ["public/hero-bg.png", "public/img/portada.webp", (s) => s.webp(webp(90))],
  // Logo de la barra: se ve a 48–64 px de alto, 240 px de ancho cubre pantallas 3x
  ["public/logo.png", "public/img/logo.webp", (s) => s.resize({ width: 240 }).webp(webp(90))],
  // Ícono del sitio (pestaña, buscadores, datos estructurados)
  ["public/logo.png", "app/icon.png", (s) => s.resize({ width: 256 }).png({ palette: true, quality: 90, compressionLevel: 9 })],
  // Póster del video de la home
  ["public/video/explainer-poster.jpg", "public/video/explainer-poster.webp", (s) => s.resize({ width: 1280 }).webp(webp(80))],
];

await mkdir("public/img", { recursive: true });

for (const [origen, destino, procesar] of SALIDAS) {
  await procesar(sharp(origen)).toFile(destino);
  const kb = async (f) => Math.round((await stat(f)).size / 1024);
  console.log(`${destino}: ${await kb(destino)} KB (desde ${await kb(origen)} KB)`);
}
