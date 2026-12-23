"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ListProduct } from "@/lib/db";
import { formatPrice } from "@/lib/format";
import { CLEAR_SEARCH_EVENT, isTyping, markOpenedFromApp, rememberSearch } from "@/lib/nav";
import { buildIndex, search } from "@/lib/search";
import { ProductImage } from "./ProductImage";
import { StockBadge } from "./StockBadge";

const PAGE = 60;

export function Catalog({ products }: { products: ListProduct[] }) {
  const router = useRouter();
  const params = useSearchParams();
  const [query, setQuery] = useState(params.get("q") ?? "");
  const [active, setActive] = useState(query ? 0 : -1);
  const [limit, setLimit] = useState(PAGE);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);

  const index = useMemo(() => buildIndex(products), [products]);
  const results = useMemo(() => search(index, query), [index, query]);
  const shown = results.slice(0, limit);
  const current = Math.min(active, shown.length - 1);

  function change(text: string) {
    setQuery(text);
    setActive(text.trim() ? 0 : -1);
    setLimit(PAGE);
  }

  useEffect(() => {
    input.current?.focus({ preventScroll: true });
    // Conserva lo que se haya escrito antes de que la página terminara de cargar.
    if (input.current?.value) setQuery(input.current.value);
    const clear = () => change("");
    window.addEventListener(CLEAR_SEARCH_EVENT, clear);
    return () => window.removeEventListener(CLEAR_SEARCH_EVENT, clear);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => rememberSearch(query), 250);
    return () => clearTimeout(timer);
  }, [query]);

  function beforeOpen() {
    rememberSearch(query);
    markOpenedFromApp();
  }

  function move(step: number) {
    if (!shown.length) return;
    const next = Math.max(0, Math.min(shown.length - 1, current + step));
    setActive(next);
    list.current?.children[next]?.scrollIntoView({ block: "nearest" });
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
      const inSearch = e.target === input.current;
      if (e.key === "/" && !isTyping(e.target)) {
        e.preventDefault();
        input.current?.focus();
        input.current?.select();
      } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        move(e.key === "ArrowDown" ? 1 : -1);
      } else if (e.key === "Escape") {
        change("");
        input.current?.focus();
      } else if (e.key === "Enter" && (inSearch || e.target === document.body) && shown[current]) {
        e.preventDefault();
        beforeOpen();
        router.push(`/producto/${shown[current].id}`);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <>
      <h1 className="sr-only">Catálogo de productos</h1>
      <div className="sticky top-16 z-10 -mx-3 bg-gray-100 px-3 pt-1 pb-3 sm:-mx-6 sm:px-6">
        <div className="relative">
          <svg
            viewBox="0 0 24 24"
            className="pointer-events-none absolute top-1/2 left-4 size-7 -translate-y-1/2 text-gray-600"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            aria-hidden
          >
            <circle cx="10.500" cy="10.500" r="6.500" />
            <path d="m15.500 15.500 5 5" />
          </svg>
          <input
            ref={input}
            type="text"
            inputMode="search"
            enterKeyHint="search"
            autoFocus
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            value={query}
            onChange={(e) => change(e.target.value)}
            aria-label="Buscar por modelo, nombre o categoría"
            aria-controls="resultados"
            placeholder="Modelo, nombre o categoría"
            className="h-16 w-full rounded-2xl border-2 border-gray-900 bg-white pr-14 pl-13 text-xl placeholder-shown:pr-3 font-medium placeholder:text-lg placeholder:font-normal placeholder:text-gray-500 sm:placeholder:text-2xl focus:border-green-700 focus:ring-4 focus:ring-green-700/25 focus:outline-none sm:text-2xl"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                change("");
                input.current?.focus();
              }}
              aria-label="Borrar búsqueda"
              className="absolute top-1/2 right-2 flex size-12 -translate-y-1/2 items-center justify-center rounded-xl text-gray-700 hover:bg-gray-100"
            >
              <svg viewBox="0 0 24 24" className="size-6" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden>
                <path d="m6 6 12 12M18 6 6 18" />
              </svg>
            </button>
          )}
        </div>
        <div className="mt-2 flex justify-between px-1 text-base text-gray-700">
          <p role="status">
            {results.length === 1 ? "1 producto" : `${results.length} productos`}
          </p>
          <p className="hidden md:block">/ buscar · ↑ ↓ moverse · Enter abrir · Esc borrar</p>
        </div>
      </div>

      {products.length === 0 ? (
        <div className="card p-8 text-center">
          <p className="text-xl font-semibold">Todavía no hay productos</p>
          <Link href="/admin/nuevo" className="btn btn-primary mt-4">
            Agregar el primero
          </Link>
        </div>
      ) : results.length === 0 ? (
        <div className="card p-8 text-center">
          <p className="text-xl font-semibold break-words">No hay resultados para “{query.trim()}”</p>
          <p className="mt-1 text-gray-700">Prueba con una parte del modelo o con otra palabra.</p>
        </div>
      ) : (
        <ul ref={list} id="resultados" className="space-y-2.5">
          {shown.map((p, i) => (
            <li key={p.id} className="scroll-mt-48 scroll-mb-4">
              <Link
                href={`/producto/${p.id}`}
                prefetch={false}
                onClick={beforeOpen}
                data-active={i === current || undefined}
                className="card flex gap-3 p-3 hover:ring-gray-400 data-active:ring-3 data-active:ring-green-700 sm:gap-5 sm:p-4"
              >
                <ProductImage src={p.image} alt="" lazy className="size-24 shrink-0 rounded-xl sm:size-28" />
                <span className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:items-center sm:gap-5">
                  <span className="min-w-0 flex-1">
                    <span className="block text-base font-bold tracking-wide break-words text-gray-700">{p.sku}</span>
                    <span className="block text-xl leading-snug font-semibold break-words">{p.name}</span>
                    {p.category && <span className="block text-base text-gray-600">{p.category}</span>}
                  </span>
                  <span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 sm:flex-col sm:items-end">
                    <span className="sm:text-right">
                      <span className="block text-2xl font-bold whitespace-nowrap text-green-700">{formatPrice(p.price)}</span>
                      {p.finalPrice != null && (
                        <span className="block text-sm whitespace-nowrap text-gray-700">
                          Precio final: {formatPrice(p.finalPrice)}
                        </span>
                      )}
                    </span>
                    <StockBadge stock={p.stock} />
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {results.length > limit && (
        <button type="button" className="btn btn-light mt-4 w-full" onClick={() => setLimit(limit + PAGE)}>
          Mostrar más productos
        </button>
      )}
    </>
  );
}
