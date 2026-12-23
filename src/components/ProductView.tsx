"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { copyText } from "@/lib/clipboard";
import { buildCopyText, formatPrice, type CopyableProduct } from "@/lib/format";
import { goBack, isTyping } from "@/lib/nav";
import { Lightbox } from "./Lightbox";
import { ProductImage } from "./ProductImage";
import { StockBadge } from "./StockBadge";

type Product = CopyableProduct & { id: number; category: string; stock: number; image: string };

export function ProductView({ product, admin }: { product: Product; admin: boolean }) {
  const router = useRouter();
  const [zoom, setZoom] = useState(false);
  const [copied, setCopied] = useState(false);
  const [manualText, setManualText] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  async function copy() {
    const text = buildCopyText(product);
    if (await copyText(text)) {
      setManualText("");
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 2500);
    } else setManualText(text);
  }

  useEffect(() => () => clearTimeout(timer.current), []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      if (e.key === "Escape") {
        e.preventDefault();
        if (zoom) setZoom(false);
        else goBack(router);
      } else if (e.key.toLowerCase() === "c" && !zoom && !isTyping(e.target)) {
        e.preventDefault();
        void copy();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <div className="pb-28 md:pb-0">
      <div className="mb-3 flex items-center justify-between">
        <button type="button" onClick={() => goBack(router)} className="btn btn-light">
          <span aria-hidden>←</span> Volver
        </button>
        {admin && (
          <Link href={`/admin/editar/${product.id}`} className="btn text-gray-700 underline underline-offset-4">
            Editar
          </Link>
        )}
      </div>

      <article className="grid gap-4 md:grid-cols-2 md:items-start md:gap-6">
        {product.image ? (
          <button
            type="button"
            onClick={() => setZoom(true)}
            aria-label="Ver imagen en pantalla completa"
            className="card block w-full cursor-zoom-in overflow-hidden p-2 md:sticky md:top-20"
          >
            <ProductImage src={product.image} alt={product.name} className="h-[28dvh] w-full rounded-xl md:aspect-square md:h-auto" />
          </button>
        ) : (
          <div className="card overflow-hidden p-2">
            <ProductImage src="" alt="" className="aspect-video w-full rounded-xl md:aspect-square" />
          </div>
        )}

        <div className="space-y-4">
          <section className="card p-5 sm:p-6">
            <p className="text-lg font-bold tracking-wide break-words text-gray-700">{product.sku}</p>
            <h1 className="mt-1 text-3xl leading-tight font-bold break-words">{product.name}</h1>
            {product.category && <p className="mt-1 text-lg text-gray-600">{product.category}</p>}

            <div className="mt-4">
              {product.finalPrice != null ? (
                <>
                  <p className="text-lg text-gray-700">Precio normal</p>
                  <p className="text-4xl font-extrabold whitespace-nowrap text-green-700 sm:text-5xl">{formatPrice(product.price)}</p>
                  <p className="mt-2 text-xl text-gray-800">
                    Precio final: <span className="font-semibold whitespace-nowrap">{formatPrice(product.finalPrice)}</span>
                  </p>
                </>
              ) : (
                <>
                  <p className="text-lg text-gray-700">Precio</p>
                  <p className="text-4xl font-extrabold whitespace-nowrap text-green-700 sm:text-5xl">{formatPrice(product.price)}</p>
                </>
              )}
            </div>
            <div className="mt-4">
              <StockBadge stock={product.stock} />
            </div>

            <div className="fixed inset-x-0 bottom-0 z-10 border-t border-gray-200 bg-white p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:static md:mt-5 md:border-0 md:p-0">
              <button type="button" onClick={copy} className={`btn min-h-14 w-full text-xl ${copied ? "btn-dark" : "btn-primary"}`}>
                {copied ? "✓ Información copiada" : "Copiar información"}
              </button>
              <span role="status" className="sr-only">
                {copied && "Copiado al portapapeles"}
              </span>
              <p className="mt-2 hidden text-center text-base text-gray-600 md:block">Tecla C para copiar · Esc para volver</p>
            </div>
          </section>

          {manualText && (
            <section className="card p-5" role="alert">
              <p className="font-semibold">El navegador no permitió copiar. Mantén presionado el texto y elige “Copiar”.</p>
              <textarea
                readOnly
                rows={10}
                value={manualText}
                onFocus={(e) => e.target.select()}
                aria-label="Información del producto"
                className="input mt-3"
              />
            </section>
          )}

          {product.description && (
            <section className="card p-5 sm:p-6">
              <h2 className="text-xl font-bold">Descripción</h2>
              <p className="mt-2 leading-relaxed break-words whitespace-pre-line">{product.description}</p>
            </section>
          )}

          {product.specs.length > 0 && (
            <section className="card p-5 sm:p-6">
              <h2 className="text-xl font-bold">Especificaciones</h2>
              <dl className="mt-2 divide-y divide-gray-200">
                {product.specs.map((s, i) => (
                  <div key={i} className="grid grid-cols-[2fr_3fr] gap-3 py-2.5">
                    <dt className="break-words text-gray-600">{s.name}</dt>
                    <dd className="font-medium break-words">{s.value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
        </div>
      </article>

      {zoom && <Lightbox src={product.image} alt={product.name} onClose={() => setZoom(false)} />}
    </div>
  );
}
