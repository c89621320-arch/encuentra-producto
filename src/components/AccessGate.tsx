"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { Device } from "@/lib/access";

/** Pide el nombre y espera a que el administrador decida. */
export function AccessGate({ initial, returnTo }: { initial: Device | null; returnTo: string }) {
  const [device, setDevice] = useState(initial);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const waiting = device !== null;

  useEffect(() => {
    if (!waiting) return;
    const timer = setInterval(async () => {
      try {
        const res = await fetch("/api/acceso", { cache: "no-store" });
        if (!res.ok) return;
        const next: Device | null = (await res.json()).device;
        if (next?.status === "approved") window.location.replace(returnTo);
        else setDevice(next);
      } catch {
        // Sin conexión por ahora: se intenta de nuevo en unos segundos.
      }
    }, 3000);
    return () => clearInterval(timer);
  }, [waiting, returnTo]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/acceso", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const json = await res.json();
      if (res.ok) setDevice(json.device);
      else setError(json.message);
    } catch {
      setError("No hay conexión con la aplicación. Intenta de nuevo.");
    }
    setBusy(false);
  }

  return (
    <section className="card mx-auto mt-4 max-w-md p-6">
      {device === null ? (
        <form onSubmit={submit}>
          <h1 className="text-2xl font-bold">Pedir acceso al catálogo</h1>
          <p className="mt-2 text-gray-700">El administrador debe aprobar este dispositivo. Solo se hace una vez.</p>
          <label htmlFor="name" className="mt-4 mb-1.5 block font-semibold">
            Tu nombre
          </label>
          <input
            id="name"
            autoComplete="name"
            maxLength={60}
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-invalid={error ? true : undefined}
            className="input"
          />
          {error && (
            <p role="alert" className="mt-2 font-semibold text-red-700">
              {error}
            </p>
          )}
          <button type="submit" disabled={busy} className="btn btn-primary mt-4 w-full">
            {busy ? "Enviando…" : "Pedir acceso"}
          </button>
        </form>
      ) : device.status === "rejected" ? (
        <div role="status">
          <h1 className="text-2xl font-bold">Sin acceso</h1>
          <p className="mt-2 text-gray-800">El administrador no permite el acceso de este dispositivo. Si es un error, habla con esa persona.</p>
          <p className="mt-3 text-gray-700">
            {device.name} · código {device.code}
          </p>
        </div>
      ) : (
        <div role="status">
          <h1 className="text-2xl font-bold">Esperando aprobación</h1>
          <p className="mt-2 text-gray-800">{device.name}, dile este código al administrador:</p>
          <p className="my-4 text-center text-5xl font-extrabold tracking-widest">{device.code}</p>
          <p className="text-gray-700">El catálogo se abrirá solo cuando te aprueben.</p>
        </div>
      )}
      {/* Carga completa, para no reutilizar páginas guardadas sin permiso. */}
      <a href="/entrar?volver=/" className="btn mt-4 w-full text-gray-700 underline underline-offset-4">
        Soy el administrador
      </a>
    </section>
  );
}
