"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { Device, Status } from "@/lib/access";

/** to = null borra el registro. */
type Action = { label: string; style: string; to: Exclude<Status, "pending"> | null };

const SECTIONS: { status: Status; title: string; note?: string; empty: string; actions: Action[] }[] = [
  {
    status: "pending",
    title: "Esperan aprobación",
    note: "Antes de aprobar, confirma que el código sea el mismo que ve la persona en su pantalla.",
    empty: "No hay solicitudes nuevas.",
    actions: [
      { label: "Aprobar", style: "btn-primary", to: "approved" },
      { label: "Rechazar", style: "btn-light text-red-700", to: "rejected" },
    ],
  },
  {
    status: "approved",
    title: "Pueden entrar",
    note: "Pueden buscar, ver y copiar productos. Solo tú puedes editarlos.",
    empty: "No hay nadie en esta lista.",
    actions: [{ label: "Bloquear", style: "btn-light text-red-700", to: "rejected" }],
  },
  {
    status: "rejected",
    title: "Bloqueados",
    empty: "No hay nadie bloqueado.",
    actions: [
      { label: "Desbloquear", style: "btn-light", to: "approved" },
      { label: "Borrar", style: "btn-light", to: null },
    ],
  },
];

export function AccessList({ devices }: { devices: Device[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(0);
  const [error, setError] = useState("");

  // Muestra solicitudes nuevas sin tener que recargar.
  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, 5000);
    return () => clearInterval(timer);
  }, [router]);

  async function act(id: number, status: Action["to"]) {
    setBusy(id);
    setError("");
    try {
      const res = await fetch(`/api/acceso/${id}`, {
        method: status ? "PATCH" : "DELETE",
        headers: { "Content-Type": "application/json" },
        body: status ? JSON.stringify({ status }) : undefined,
      });
      if (!res.ok) setError((await res.json()).message);
      router.refresh();
    } catch {
      setError("No se pudo guardar el cambio. Revisa que la aplicación siga abierta.");
    }
    setBusy(0);
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <h1 className="text-3xl font-bold">Panel de control</h1>
      {error && (
        <p role="alert" className="rounded-xl bg-red-100 px-4 py-3 font-semibold text-red-900">
          {error}
        </p>
      )}
      {SECTIONS.map(({ status, title, note, empty, actions }) => {
        const list = devices.filter((d) => d.status === status);
        return (
          <section key={status} aria-label={title} className="card p-5">
            <h2 className="text-xl font-bold">
              {title} ({list.length})
            </h2>
            {(list.length === 0 || note) && <p className="mt-1 text-base text-gray-700">{list.length ? note : empty}</p>}
            <ul className="divide-y divide-gray-200">
              {list.map((d) => (
                <li key={d.id} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center">
                  <p className="min-w-0 flex-1 break-words">
                    <strong>{d.name}</strong>
                    <span className="block text-base text-gray-700">
                      Código <strong className="tracking-wider">{d.code}</strong>
                    </span>
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {actions.map((a) => (
                      <button
                        key={a.label}
                        type="button"
                        disabled={busy === d.id}
                        aria-label={`${a.label}: ${d.name}`}
                        className={`btn flex-1 whitespace-nowrap ${a.style}`}
                        onClick={() => act(d.id, a.to)}
                      >
                        {a.label}
                      </button>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      <section className="card flex flex-col gap-3 p-5 sm:flex-row sm:items-center">
        <div className="flex-1">
          <h2 className="text-xl font-bold">Contraseña del administrador</h2>
          <p className="mt-1 text-base text-gray-700">Quien la tenga puede abrir este panel. No se la des a tus empleados.</p>
        </div>
        <Link href="/admin/clave" className="btn btn-dark whitespace-nowrap">
          Cambiar contraseña
        </Link>
      </section>
    </div>
  );
}
