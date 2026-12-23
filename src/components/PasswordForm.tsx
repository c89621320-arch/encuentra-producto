"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

const FIELDS = [
  ["current", "Contraseña actual", "current-password"],
  ["next", "Contraseña nueva (mínimo 8 caracteres)", "new-password"],
  ["repeat", "Repite la contraseña nueva", "new-password"],
] as const;
const EMPTY = { current: "", next: "", repeat: "" };

export function PasswordForm() {
  const [values, setValues] = useState(EMPTY);
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError("");
    setDone(false);
    if (values.next !== values.repeat) return setError("Las dos contraseñas nuevas no son iguales.");
    setBusy(true);
    try {
      const res = await fetch("/api/sesion", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ current: values.current, next: values.next }),
      });
      if (res.ok) {
        setValues(EMPTY);
        setDone(true);
      } else setError((await res.json()).message);
    } catch {
      setError("No hay conexión con la aplicación. Intenta de nuevo.");
    }
    setBusy(false);
  }

  return (
    <div className="mx-auto max-w-md space-y-4">
      <Link href="/admin/accesos" className="btn btn-light">
        <span aria-hidden>←</span> Volver al panel
      </Link>
      <form onSubmit={submit} className="card space-y-4 p-6">
        <h1 className="text-2xl font-bold">Cambiar contraseña</h1>
        <p className="text-base text-gray-700">Los demás dispositivos tendrán que entrar con la contraseña nueva.</p>
        {FIELDS.map(([name, label, autoComplete]) => (
          <div key={name}>
            <label htmlFor={name} className="mb-1.5 block font-semibold">
              {label}
            </label>
            <input
              id={name}
              type={visible ? "text" : "password"}
              autoComplete={autoComplete}
              autoCapitalize="none"
              value={values[name]}
              onChange={(e) => setValues((v) => ({ ...v, [name]: e.target.value }))}
              className="input"
            />
          </div>
        ))}
        <label className="flex min-h-11 items-center gap-3 text-base">
          <input type="checkbox" className="size-5 accent-green-700" checked={visible} onChange={(e) => setVisible(e.target.checked)} />
          Mostrar contraseñas
        </label>
        {error && (
          <p role="alert" className="font-semibold text-red-700">
            {error}
          </p>
        )}
        {done && (
          <p role="status" className="rounded-xl bg-green-100 px-4 py-3 font-semibold text-green-900">
            Contraseña cambiada.
          </p>
        )}
        <button type="submit" disabled={busy} className="btn btn-primary w-full">
          {busy ? "Guardando…" : "Cambiar contraseña"}
        </button>
      </form>
    </div>
  );
}
