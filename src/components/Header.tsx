"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { CLEAR_SEARCH_EVENT } from "@/lib/nav";

/** pending es null si quien mira no es el administrador: entonces no se muestran el panel ni la salida. */
export function Header({ pending }: { pending: number | null }) {
  const path = usePathname();
  const [error, setError] = useState(false);

  async function logOut() {
    setError(false);
    try {
      const res = await fetch("/api/sesion", { method: "DELETE" });
      if (!res.ok) throw new Error();
      // Carga completa: descarta las páginas guardadas con permiso.
      window.location.assign("/");
    } catch {
      setError(true);
    }
  }

  const panel = /^\/admin\/(accesos|clave)/.test(path);
  const admin = !panel && /^\/(admin|entrar)/.test(path);
  const link = (active: boolean) => ({
    "aria-current": active ? ("page" as const) : undefined,
    className: `flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-base font-semibold whitespace-nowrap sm:gap-2 sm:px-4 sm:text-lg ${
      active ? "bg-white text-black" : "text-white hover:bg-white/15"
    }`,
  });
  return (
    <header className="sticky top-0 z-20 bg-black">
      <nav aria-label="Principal" className="mx-auto flex h-16 max-w-5xl items-center gap-0.5 px-2 sm:gap-2 sm:px-6">
        <Link href="/" {...link(!admin && !panel)} onClick={() => window.dispatchEvent(new Event(CLEAR_SEARCH_EVENT))}>
          Catálogo
        </Link>
        <Link href="/admin" {...link(admin)}>
          Administrar
        </Link>
        {pending !== null && (
          <Link
            href="/admin/accesos"
            {...link(panel)}
            aria-label={`Panel de control${pending ? `, ${pending} ${pending === 1 ? "solicitud" : "solicitudes"} en espera` : ""}`}
          >
            <span>
              Panel<span className="hidden sm:inline"> de control</span>
            </span>
            {pending > 0 && <span className="rounded-full bg-amber-400 px-2 text-base font-bold text-black">{pending}</span>}
          </Link>
        )}
        {pending !== null && (
          <button type="button" {...link(false)} onClick={logOut}>
            <span className="sm:hidden">Salir</span>
            <span className="hidden sm:inline">Cerrar sesión</span>
          </button>
        )}
      </nav>
      {error && (
        <p role="alert" className="bg-red-100 px-4 py-2 text-center text-base font-semibold text-red-900">
          No se pudo cerrar la sesión. Revisa la conexión e intenta de nuevo.
        </p>
      )}
    </header>
  );
}
