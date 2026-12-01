import type { EstimadorConfig, ZonaMicro } from "./types";

const RADIO_TIERRA_M = 6371000;
const aRad = (g: number) => (g * Math.PI) / 180;
type Punto = { lat: number; lng: number };

/** Distancia en metros entre dos puntos (fórmula de haversine). */
export function distanciaM(a: Punto, b: Punto): number {
  const dLat = aRad(b.lat - a.lat);
  const dLng = aRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(aRad(a.lat)) * Math.cos(aRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * RADIO_TIERRA_M * Math.asin(Math.sqrt(h));
}

/** La zona se delimita con un contorno (si no, es un círculo). */
export function tieneContorno(z: ZonaMicro): z is ZonaMicro & { poligono: [number, number][] } {
  return (z.poligono?.length ?? 0) >= 3;
}

/** ¿El punto cae dentro del contorno? Regla par-impar sobre los lados. */
export function dentroDelContorno(p: Punto, vertices: [number, number][]): boolean {
  let dentro = false;
  for (let i = 0, j = vertices.length - 1; i < vertices.length; j = i++) {
    const [latI, lngI] = vertices[i];
    const [latJ, lngJ] = vertices[j];
    if ((latI > p.lat) !== (latJ > p.lat) && p.lng < ((lngJ - lngI) * (p.lat - latI)) / (latJ - latI) + lngI) dentro = !dentro;
  }
  return dentro;
}

/** Superficie en m², para saber cuál de dos zonas superpuestas es más específica. */
export function areaM2(z: ZonaMicro): number {
  if (!tieneContorno(z)) return Math.PI * z.radioM ** 2;
  const porLat = aRad(1) * RADIO_TIERRA_M;
  const porLng = porLat * Math.cos(aRad(z.poligono[0][0]));
  let suma = 0;
  z.poligono.forEach(([lat, lng], i) => {
    const [lat2, lng2] = z.poligono[(i + 1) % z.poligono.length];
    suma += lng * porLng * (lat2 * porLat) - lng2 * porLng * (lat * porLat);
  });
  return Math.abs(suma / 2);
}

/** Zonas activas definidas para un barrio. */
export function zonasDelBarrio(config: EstimadorConfig, barrio: string): ZonaMicro[] {
  return (config.zonas ?? []).filter((z) => z.activa && z.barrio === barrio);
}

/** Valor del m² en la zona: el propio si lo tiene; si no, el del barrio por el coeficiente. */
export function precioDeZona(z: ZonaMicro, precioBarrio: number): number {
  return z.precio && z.precio > 0 ? z.precio : precioBarrio * z.coef;
}

/**
 * La zona del barrio que contiene al punto. Si cae en más de una (una chica
 * dentro de una grande), gana la más chica: la más específica.
 */
export function zonaDelPunto(config: EstimadorConfig, barrio: string, punto: Punto): ZonaMicro | null {
  const candidatas = zonasDelBarrio(config, barrio).filter((z) =>
    tieneContorno(z) ? dentroDelContorno(punto, z.poligono) : distanciaM(punto, z) <= z.radioM,
  );
  return candidatas.sort((a, b) => areaM2(a) - areaM2(b))[0] ?? null;
}
