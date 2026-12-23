"use client";

import { useState, type FormEvent } from "react";

/** ready: ya existe una contraseña. */
export function LoginForm({ returnTo, ready }: { returnTo: string; ready: boolean }) {
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/sesion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (res.ok) {
        // Carga completa: descarta páginas guardadas de antes de entrar.
        window.location.replace(returnTo);
        return;
      }
      setError((await res.json()).message);
    } catch {
      setError("No hay conexión con la aplicación. Intenta de nuevo.");
    }
    setBusy(false);
  }

  return (
    <>
      <h1 className="text-2xl font-bold">Entrar como administrador</h1>
      {!ready ? (
        <p className="mt-3 text-gray-800">
          Todavía no hay contraseña. En la computadora del catálogo, abre <strong>Cambiar contrasena.bat</strong>, crea una y
          vuelve a cargar esta página.
        </p>
      ) : (
        <form onSubmit={submit} className="mt-4">
          <label htmlFor="password" className="mb-1.5 block font-semibold">
            Contraseña
          </label>
          <input
            id="password"
            type={visible ? "text" : "password"}
            autoComplete="current-password"
            autoCapitalize="none"
            autoFocus
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "password-error" : undefined}
            className="input"
          />
          <label className="mt-2 flex min-h-11 items-center gap-3 text-base">
            <input type="checkbox" className="size-5 accent-green-700" checked={visible} onChange={(e) => setVisible(e.target.checked)} />
            Mostrar contraseña
          </label>
          {error && (
            <p id="password-error" role="alert" className="mt-1 font-semibold text-red-700">
              {error}
            </p>
          )}
          <button type="submit" disabled={busy} className="btn btn-primary mt-4 w-full">
            {busy ? "Entrando…" : "Entrar"}
          </button>
        </form>
      )}
    </>
  );
}
