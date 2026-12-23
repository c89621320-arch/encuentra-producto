"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import type { ImportResult } from "@/lib/import";
import { CSV_COLUMNS } from "@/lib/csv";

export function ImportForm() {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<ImportResult | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setResult(null);
    if (!file) return setError("Primero elige un archivo CSV.");
    setBusy(true);
    try {
      const body = new FormData();
      body.set("file", file);
      const res = await fetch("/api/csv", { method: "POST", body });
      const json = await res.json();
      if (res.ok) {
        setResult(json);
        router.refresh();
      } else setError(json.message);
    } catch {
      // También ocurre si el archivo cambió después de elegirlo.
      setError("No se pudo enviar el archivo. Vuelve a elegirlo y revisa que la aplicación siga abierta.");
    }
    setBusy(false);
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Link href="/admin" className="btn btn-light">
        <span aria-hidden>←</span> Volver a productos
      </Link>

      <section className="card p-5 sm:p-6">
        <h1 className="text-2xl font-bold">Importar productos</h1>
        <p className="mt-2 text-gray-700">
          Si el SKU ya existe, el producto se actualiza. Si no existe, se crea. Ningún producto se borra.
        </p>
        <form onSubmit={submit} className="mt-4 space-y-4">
          <input
            ref={input}
            type="file"
            accept=".csv,text/csv"
            aria-label="Archivo CSV"
            tabIndex={-1}
            className="sr-only"
            onChange={(e) => {
              const chosen = e.target.files?.[0];
              e.target.value = "";
              if (!chosen) return;
              setFile(chosen);
              setResult(null);
              setError("");
            }}
          />
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-gray-400 p-2">
            <button type="button" className="btn btn-dark" onClick={() => input.current?.click()}>
              Elegir archivo
            </button>
            <span className="min-w-0 text-base break-all">{file ? file.name : "Ningún archivo elegido"}</span>
          </div>
          <button type="submit" disabled={busy} className="btn btn-primary w-full sm:w-auto">
            {busy ? "Importando…" : "Importar archivo"}
          </button>
        </form>

        {error && (
          <p role="alert" className="mt-4 rounded-xl bg-red-100 px-4 py-3 font-semibold text-red-900">
            {error}
          </p>
        )}
        {result && (
          <div role="status" className="mt-4 space-y-3">
            <p className="rounded-xl bg-green-100 px-4 py-3 font-semibold text-green-900">
              Creados: {result.created} · Actualizados: {result.updated} · Con error: {result.errors.length}
            </p>
            {result.errors.length > 0 && (
              <div className="rounded-xl bg-red-50 p-4 ring-1 ring-red-200">
                <h2 className="font-bold text-red-900">Filas que no se importaron</h2>
                <ul className="mt-2 space-y-2 text-base">
                  {result.errors.map((e) => (
                    <li key={e.row} className="break-words">
                      <strong>
                        Fila {e.row}
                        {e.sku && ` (${e.sku})`}:
                      </strong>{" "}
                      {e.message}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        <details className="mt-5">
          <summary className="font-semibold">Cómo preparar el archivo</summary>
          <ul className="mt-2 list-disc space-y-1.5 pl-6 text-base text-gray-800">
            <li>
              La primera fila lleva los títulos: <span className="break-words">{CSV_COLUMNS.join(", ")}</span>.
            </li>
            <li>Lo más fácil es exportar el catálogo, cambiarlo en Excel y volver a subirlo.</li>
            <li>Especificaciones: Clave: Valor | Clave: Valor</li>
            <li>Una celda vacía borra ese dato opcional. Si quitas la columna completa, el dato se conserva.</li>
            <li>Existencias vacías no cambian las que ya tiene el producto.</li>
          </ul>
        </details>
      </section>

      <section className="card p-5 sm:p-6">
        <h2 className="text-2xl font-bold">Exportar productos</h2>
        <p className="mt-2 text-gray-700">Descarga todo el catálogo en un archivo que se abre en Excel.</p>
        <a href="/api/csv" download className="btn btn-dark mt-4 w-full sm:w-auto">
          Exportar CSV
        </a>
        <p className="mt-4 text-base text-gray-700">
          ¿Excel muestra todo en una sola columna?{" "}
          <a href="/api/csv?sep=puntoycoma" download className="font-semibold text-green-800 underline">
            Descargar con punto y coma
          </a>
        </p>
      </section>
    </div>
  );
}
