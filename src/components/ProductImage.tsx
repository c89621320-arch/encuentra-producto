"use client";

import { useEffect, useRef, useState } from "react";

type Props = { src: string; alt: string; className?: string; lazy?: boolean };

/** Imagen con un dibujo de reemplazo si falta o no carga. */
export function ProductImage({ src, alt, className = "", lazy }: Props) {
  const ref = useRef<HTMLImageElement>(null);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  // La imagen puede fallar antes de que React empiece a escuchar onError.
  useEffect(() => {
    const img = ref.current;
    if (img?.complete && img.naturalWidth === 0 && img.getAttribute("src")) setFailedSrc(src);
  }, [src]);

  if (!src || failedSrc === src) {
    return (
      <span
        role="img"
        aria-label={src ? "No se pudo cargar la imagen" : "Sin imagen"}
        className={`flex items-center justify-center bg-gray-100 text-gray-500 ${className}`}
      >
        <svg viewBox="0 0 24 24" className="h-1/2 max-h-20 w-1/2" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <circle cx="9" cy="10" r="1.8" />
          <path d="m4 18 5.5-5 3.5 3 3-2.500 4 4" />
        </svg>
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={ref}
      src={src}
      alt={alt}
      loading={lazy ? "lazy" : undefined}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailedSrc(src)}
      className={`bg-white object-contain ${className}`}
    />
  );
}
