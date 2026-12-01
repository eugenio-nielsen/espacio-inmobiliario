"use client";

import { useState, useTransition } from "react";
import dynamic from "next/dynamic";
import { Plus, Trash2, MapPin, PencilLine } from "lucide-react";
import { ubicarParaZona } from "@/lib/actions/estimador";
import { BARRIOS_CABA } from "@/lib/ubicaciones";
import { precioDeZona, tieneContorno } from "@/lib/estimador/zonas";
import type { ZonaMicro } from "@/lib/estimador/types";
import type { Enfoque } from "@/components/map/MapaSelector";
import "@/components/panel/ubicacion.css";

const MapaSelector = dynamic(() => import("@/components/map/MapaSelector"), {
  ssr: false,
  loading: () => <div className="ub-mapa ub-cargando" style={{ height: 280 }}>Cargando mapa…</div>,
});

const inp: React.CSSProperties = {
  border: "1px solid var(--line-200)", borderRadius: "var(--radius-sm)",
  padding: "8px 10px", fontSize: 13.5, fontFamily: "var(--font-sans)", outline: "none", width: "100%",
};
const lbl: React.CSSProperties = {
  display: "block", fontFamily: "var(--font-sans)", fontSize: 12, fontWeight: 600, color: "var(--ink-600)", marginBottom: 5,
};
const botonSec: React.CSSProperties = {
  display: "inline-flex", alignItems: "center", gap: 5, fontFamily: "var(--font-sans)", fontSize: 12.5, fontWeight: 600,
  color: "var(--navy-700)", background: "var(--navy-50)", border: "none", borderRadius: "var(--radius-sm)", padding: "8px 12px", cursor: "pointer",
};

const CENTRO_CABA: Enfoque = { lat: -34.6037, lng: -58.4, zoom: 12, n: 0 };
const usd = (n: number) => new Intl.NumberFormat("es-AR").format(Math.round(n));

/**
 * Zonas dentro de los barrios: áreas donde el m² vale distinto que en el
 * resto del barrio. Si la dirección que cargó la persona cae adentro, se usa
 * el precio de la zona (o el del barrio por su coeficiente). Se guardan junto
 * con el resto de la config del estimador.
 */
export default function ZonasEditor({
  zonas,
  precios,
  onChange,
}: {
  zonas: ZonaMicro[];
  precios: { barrio: string; precio: number }[];
  onChange: (fn: (z: ZonaMicro[]) => void) => void;
}) {
  const [abierta, setAbierta] = useState<string | null>(null);

  function agregar() {
    const id = `z${Date.now().toString(36)}`;
    onChange(z => {
      z.push({ id, nombre: "Nueva zona", barrio: BARRIOS_CABA[0], lat: CENTRO_CABA.lat, lng: CENTRO_CABA.lng, radioM: 500, coef: 1, activa: true });
    });
    setAbierta(id);
  }

  return (
    <div style={{ background: "#fff", border: "1px solid var(--line-200)", borderRadius: "var(--radius-lg)", padding: "clamp(18px,3vw,28px)", marginBottom: 20 }}>
      <h2 style={{ fontFamily: "var(--font-display)", fontWeight: 600, fontSize: 18, color: "var(--navy-800)", margin: "0 0 4px" }}>
        Zonas dentro de los barrios
      </h2>
      <p style={{ fontFamily: "var(--font-sans)", fontSize: 12.5, color: "var(--ink-500)", margin: "0 0 14px", lineHeight: 1.6 }}>
        Cada zona es un contorno o un círculo. Si la dirección que cargó la persona cae adentro, se usa el precio de la zona; si no
        tiene precio propio, el del barrio multiplicado por el coeficiente. Si cae en dos zonas, gana la más chica. Fuera de toda
        zona, o sin dirección, se usa el valor del barrio. Las zonas activas también se muestran en la tabla de precios por barrio.
      </p>

      {zonas.length === 0 && (
        <p style={{ fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--ink-400)", margin: "0 0 14px" }}>
          Todavía no hay zonas: hoy la dirección se ubica y se registra, pero no cambia el valor.
        </p>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {zonas.map((z, i) => {
          const base = precios.find(p => p.barrio === z.barrio)?.precio;
          const valor = z.precio || base ? precioDeZona(z, base ?? 0) : null;
          const dif = valor && base ? Math.round((valor / base - 1) * 100) : null;
          return (
            <div key={z.id} style={{ border: "1px solid var(--line-200)", borderRadius: "var(--radius-md)", padding: 14, opacity: z.activa ? 1 : 0.55 }}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px,1fr))", gap: 10, alignItems: "end" }}>
                <div>
                  <label style={lbl}>Nombre de la zona</label>
                  <input style={inp} value={z.nombre} onChange={e => onChange(l => { l[i].nombre = e.target.value; })} />
                </div>
                <div>
                  <label style={lbl}>Barrio</label>
                  <select style={inp} value={z.barrio} onChange={e => onChange(l => { l[i].barrio = e.target.value; })}>
                    {BARRIOS_CABA.map(b => <option key={b} value={b}>{b}</option>)}
                  </select>
                </div>
                <div>
                  <label style={lbl}>Precio US$/m² (propio)</label>
                  <input type="number" step={10} style={inp} value={z.precio ?? ""} placeholder="Usa el coeficiente"
                    onChange={e => onChange(l => { l[i].precio = e.target.value === "" ? undefined : Number(e.target.value); })} />
                </div>
                <div>
                  <label style={lbl}>Coeficiente (1,10 = +10%)</label>
                  <input type="number" step={0.01} style={{ ...inp, opacity: z.precio ? 0.5 : 1 }} value={z.coef} disabled={!!z.precio}
                    onChange={e => onChange(l => { l[i].coef = Number(e.target.value); })} />
                </div>
                {!z.poligono && (
                  <div>
                    <label style={lbl}>Radio (metros)</label>
                    <input type="number" step={50} style={inp} value={z.radioM} onChange={e => onChange(l => { l[i].radioM = Number(e.target.value); })} />
                  </div>
                )}
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap", marginTop: 10 }}>
                <span style={{ fontFamily: "var(--font-sans)", fontSize: 12.5, color: "var(--ink-600)" }}>
                  {valor
                    ? <>Valor: <b>US$ {usd(valor)}/m²</b>{base ? <> ({dif! > 0 ? "+" : ""}{dif}% sobre el barrio, US$ {usd(base)})</> : null}</>
                    : "Este barrio no tiene precio base cargado"}
                  {" · "}{tieneContorno(z) ? `contorno de ${z.poligono.length} puntos` : z.poligono ? "contorno sin terminar" : "círculo"}
                </span>
                <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontFamily: "var(--font-sans)", fontSize: 12.5, color: "var(--ink-600)" }}>
                  <input type="checkbox" checked={z.activa} onChange={e => onChange(l => { l[i].activa = e.target.checked; })} /> Activa
                </label>
                <button type="button" onClick={() => setAbierta(abierta === z.id ? null : z.id)} style={botonSec}>
                  <MapPin size={13} /> {abierta === z.id ? "Cerrar mapa" : "Ver en el mapa"}
                </button>
                <button
                  type="button"
                  onClick={() => onChange(l => { l.splice(i, 1); })}
                  title="Quitar zona"
                  style={{ background: "none", border: "none", cursor: "pointer", color: "#DC2626", padding: 4, marginLeft: "auto" }}
                >
                  <Trash2 size={15} />
                </button>
              </div>

              {abierta === z.id && <ZonaMapa zona={z} onCambio={fn => onChange(l => fn(l[i]))} />}
            </div>
          );
        })}
      </div>

      <button type="button" onClick={agregar} style={{ ...botonSec, marginTop: 14 }}>
        <Plus size={13} /> Agregar zona
      </button>
    </div>
  );
}

function ZonaMapa({ zona, onCambio }: { zona: ZonaMicro; onCambio: (fn: (z: ZonaMicro) => void) => void }) {
  const [direccion, setDireccion] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  // Mientras se dibuja, cada toque suma un vértice; `previo` permite cancelar
  const [dibujo, setDibujo] = useState<{ previo?: [number, number][] } | null>(null);
  // El mapa arranca en el centro de la zona (o en la ciudad, si es nueva) y solo se mueve al buscar
  const [enfoque, setEnfoque] = useState<Enfoque>({
    lat: zona.lat, lng: zona.lng, zoom: zona.lat === CENTRO_CABA.lat ? 12 : zona.poligono ? 14 : 15, n: 0,
  });

  function buscar() {
    if (!direccion.trim()) return;
    setMsg(null);
    startTransition(async () => {
      const r = await ubicarParaZona(direccion, zona.barrio);
      if (r.ok) {
        // En un contorno, buscar solo mueve el mapa; en un círculo, además lo centra ahí
        if (!zona.poligono) onCambio(z => { z.lat = r.lat; z.lng = r.lng; });
        setEnfoque(e => ({ lat: r.lat, lng: r.lng, zoom: 16, n: e.n + 1 }));
      } else {
        setMsg(r.error);
      }
    });
  }

  function empezar() {
    setDibujo({ previo: zona.poligono });
    onCambio(z => { z.poligono = []; });
  }

  function terminar() {
    const p = zona.poligono ?? [];
    if (p.length < 3) { setMsg("Un contorno necesita al menos 3 puntos."); return; }
    onCambio(z => {
      z.lat = p.reduce((s, v) => s + v[0], 0) / p.length;
      z.lng = p.reduce((s, v) => s + v[1], 0) / p.length;
    });
    setDibujo(null);
    setMsg(null);
  }

  function cancelar() {
    onCambio(z => { z.poligono = dibujo?.previo; });
    setDibujo(null);
    setMsg(null);
  }

  function alTocar(lat: number, lng: number) {
    if (dibujo) onCambio(z => { z.poligono = [...(z.poligono ?? []), [Number(lat.toFixed(5)), Number(lng.toFixed(5))]]; });
    // Con contorno ya hecho, un toque suelto no cambia nada
    else if (!zona.poligono) onCambio(z => { z.lat = lat; z.lng = lng; });
  }

  return (
    <div style={{ marginTop: 12 }}>
      <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
        <input
          style={inp}
          placeholder="Buscar una dirección de la zona (ej.: Honduras 5000)"
          value={direccion}
          onChange={e => setDireccion(e.target.value)}
          onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); buscar(); } }}
        />
        <button type="button" onClick={buscar} disabled={isPending} style={botonSec}>
          {isPending ? "Buscando…" : "Buscar"}
        </button>
      </div>
      <div style={{ display: "flex", gap: 8, marginBottom: 8, flexWrap: "wrap" }}>
        {dibujo ? (
          <>
            <button type="button" onClick={terminar} style={botonSec}>Listo</button>
            <button type="button" onClick={() => onCambio(z => { z.poligono = z.poligono?.slice(0, -1); })} style={botonSec}>Deshacer punto</button>
            <button type="button" onClick={cancelar} style={botonSec}>Cancelar</button>
          </>
        ) : (
          <>
            <button type="button" onClick={empezar} style={botonSec}>
              <PencilLine size={13} /> {zona.poligono ? "Redibujar contorno" : "Dibujar contorno"}
            </button>
            {zona.poligono && (
              <button type="button" onClick={() => onCambio(z => { delete z.poligono; z.radioM = z.radioM >= 50 ? z.radioM : 500; })} style={botonSec}>
                Usar un círculo
              </button>
            )}
          </>
        )}
      </div>
      {msg && <p style={{ fontFamily: "var(--font-sans)", fontSize: 12.5, color: "#DC2626", margin: "0 0 8px" }}>{msg}</p>}
      <MapaSelector
        pos={{ lat: zona.lat, lng: zona.lng }}
        aproximada={false}
        radio={zona.radioM}
        contorno={zona.poligono}
        enfoque={enfoque}
        onElegir={alTocar}
        height={280}
      />
      <p style={{ fontFamily: "var(--font-sans)", fontSize: 11.5, color: "var(--ink-400)", margin: "6px 0 0" }}>
        {dibujo
          ? "Tocá el mapa para ir marcando las esquinas, en orden, y después «Listo»."
          : zona.poligono
            ? "Este es el contorno de la zona. Para cambiarlo, redibujalo."
            : "Tocá el mapa o arrastrá el pin para marcar el centro. El círculo muestra el radio de la zona."}
        {" "}Los cambios se aplican con «Guardar configuración».
      </p>
    </div>
  );
}
