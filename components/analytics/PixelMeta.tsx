import Script from "next/script";

/**
 * Conjuntos de datos (píxeles) de Meta, de dos cuentas distintas. Los dos
 * reciben exactamente lo mismo.
 */
const PIXEL_IDS = [
  "2144796183091423", // Espacio Inmobiliario
  "2898793853586689", // segunda cuenta
];

/**
 * Píxel de Meta: el código base que entrega Meta, para medir los anuncios y
 * armar públicos.
 *
 * Para varios píxeles va un solo código base con un `init` por cada uno: cada
 * `fbq('track', …)` les llega a todos. Pegar el código de otro píxel aparte
 * contaría dos veces las visitas del primero.
 *
 * Solo hay que montarlo una vez: las navegaciones dentro del sitio las cuenta
 * solo (fbevents.js escucha los cambios de historial y manda otro PageView),
 * así que no hay que llamarlo en cada página.
 *
 * Los demás eventos se mandan con enviarEventoMeta (lib/meta/pixel.ts); los
 * que llegan antes que este código esperan en `window.colaPixel`.
 *
 * No carga en /foro/avisos: el enlace del mail trae en la dirección un código
 * personal, y el píxel le mandaría a Meta la dirección completa.
 */
export default function PixelMeta() {
  return (
    <>
      <Script id="meta-pixel" strategy="afterInteractive">
        {`
          if (location.pathname !== '/foro/avisos') {
            !function(f,b,e,v,n,t,s)
            {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
            n.callMethod.apply(n,arguments):n.queue.push(arguments)};
            if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
            n.queue=[];t=b.createElement(e);t.async=!0;
            t.src=v;s=b.getElementsByTagName(e)[0];
            s.parentNode.insertBefore(t,s)}(window, document,'script',
            'https://connect.facebook.net/en_US/fbevents.js');
            ${PIXEL_IDS.map((id) => `fbq('init', '${id}');`).join(" ")}
            fbq('track', 'PageView');
            (window.colaPixel || []).forEach(function (e) { fbq.apply(null, e); });
          }
        `}
      </Script>
      {/* Para navegadores sin JavaScript */}
      <noscript>
        {PIXEL_IDS.map((id) => (
          <img
            key={id}
            height="1"
            width="1"
            style={{ display: "none" }}
            alt=""
            src={`https://www.facebook.com/tr?id=${id}&ev=PageView&noscript=1`}
          />
        ))}
      </noscript>
    </>
  );
}
