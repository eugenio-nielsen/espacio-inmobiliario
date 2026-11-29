import Image from "next/image";

interface Props {
  className?: string;
}

export default function Logo({ className = "h-10 w-auto" }: Props) {
  return (
    <Image
      // Versión liviana de public/logo.png (scripts/optimizar-imagenes.mjs)
      src="/img/logo.webp"
      alt="Espacio Inmobiliario"
      width={240}
      height={209}
      className={className}
      // Siempre arriba del pliegue. Sin prioridad alta: es chico y no
      // tiene que competir con la foto principal de cada página.
      // (`priority` está deprecado en Next 16 y ya no hacía nada.)
      loading="eager"
    />
  );
}
