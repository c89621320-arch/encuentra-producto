"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import type { ListProduct } from "@/lib/db";
import { formatPrice } from "@/lib/format";
import { markOpenedFromApp } from "@/lib/nav";
import { buildIndex, search } from "@/lib/search";
import { ProductImage } from "./ProductImage";
import { StockBadge } from "./StockBadge";

const PAGE = 100;

type Props = { products: ListProduct[]; notice: string };

export function AdminList({ products, notice }: Props) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const [message, setMessage] = useState(notice);
  const [target, setTarget] = useState<ListProduct | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);

  const index = useMemo(() => buildIndex(products), [products]);
  const results = useMemo(() => search(index, query), [index, query]);

  function ask(p: ListProduct) {
    setTarget(p);
    setError("");
    dialog.current?.showModal();
  }

  async function remove() {
    if (!target) return;
    setDeleting(true);
    setError("");
    try {
      const res = await fetch(`/api/products/${target.id}`, { method: "DELETE" });
      if (!res.ok) return setError((await res.json()).message);
      setMessage(`Se eliminó “${target.name}”.`);
      dialog.current?.close();
      router.refresh();
    } catch {
      setError("No se pudo eliminar. Revisa que la aplicación siga abierta e intenta de nuevo.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">Administrar productos</h1>
        <div className="flex w-full flex-wrap gap-2 sm:w-auto">
          <Link href="/admin/nuevo" className="btn btn-primary flex-1 whitespace-nowrap">
            Nuevo producto
          </Link>
          <Link href="/admin/importar" className="btn btn-light flex-1 whitespace-nowrap">
            Importar / Exportar
          </Link>
        </div>
      </div>

      {message && (
        <p role="status" className="mt-4 rounded-xl bg-green-100 px-4 py-3 font-semibold text-green-900">
          {message}
        </p>
      )}

      <input
        type="text"
        inputMode="search"
        autoComplete="off"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setLimit(PAGE);
        }}
        aria-label="Filtrar productos"
        placeholder="Filtrar por modelo, nombre o categoría"
        className="input mt-4"
      />
      <p className="mt-2 mb-3 px-1 text-base text-gray-700">
        {results.length} de {products.length} productos
      </p>

      {results.length === 0 ? (
        <p className="card p-8 text-center text-xl font-semibold">
          {products.length ? "Ningún producto coincide con el filtro" : "Todavía no hay productos"}
        </p>
      ) : (
        <ul className="space-y-2.5">
          {results.slice(0, limit).map((p) => (
            <li key={p.id} className="card flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:p-4">
              <div className="flex min-w-0 flex-1 gap-3">
                <ProductImage src={p.image} alt="" lazy className="size-20 shrink-0 rounded-xl" />
                <div className="min-w-0 flex-1">
                  <p className="text-base font-bold tracking-wide break-words text-gray-700">{p.sku}</p>
                  <Link
                    href={`/producto/${p.id}`}
                    prefetch={false}
                    onClick={markOpenedFromApp}
                    className="block text-lg leading-snug font-semibold break-words hover:underline"
                  >
                    {p.name}
                  </Link>
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-base">
                    <span className="font-bold text-green-700">{formatPrice(p.price)}</span>
                    {p.finalPrice != null && <span className="text-gray-700">Final: {formatPrice(p.finalPrice)}</span>}
                    <StockBadge stock={p.stock} />
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <Link
                  href={`/admin/editar/${p.id}`}
                  prefetch={false}
                  aria-label={`Editar ${p.name}`}
                  className="btn btn-light flex-1"
                >
                  Editar
                </Link>
                <button
                  type="button"
                  onClick={() => ask(p)}
                  aria-label={`Eliminar ${p.name}`}
                  className="btn btn-light flex-1 text-red-700"
                >
                  Eliminar
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {results.length > limit && (
        <button type="button" className="btn btn-light mt-4 w-full" onClick={() => setLimit(limit + PAGE)}>
          Mostrar más productos
        </button>
      )}

      <dialog
        ref={dialog}
        aria-labelledby="titulo-eliminar"
        className="w-[calc(100%-2rem)] max-w-md rounded-2xl bg-white p-6 shadow-xl backdrop:bg-black/60"
      >
        <h2 id="titulo-eliminar" className="text-2xl font-bold">
          ¿Eliminar este producto?
        </h2>
        <p className="mt-3 break-words">
          <strong>{target?.name}</strong> ({target?.sku}) se borrará del catálogo. No se puede deshacer.
        </p>
        {error && (
          <p role="alert" className="mt-3 font-semibold text-red-700">
            {error}
          </p>
        )}
        <div className="mt-6 flex gap-3">
          <button type="button" className="btn btn-light flex-1" onClick={() => dialog.current?.close()}>
            Cancelar
          </button>
          <button type="button" className="btn btn-danger flex-1" disabled={deleting} onClick={remove}>
            {deleting ? "Eliminando…" : "Sí, eliminar"}
          </button>
        </div>
      </dialog>
    </>
  );
}
