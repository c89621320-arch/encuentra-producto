"use client";

/** Reemplaza la página de error en inglés de Next.js cuando falla toda la aplicación. */
export default function GlobalError() {
  return (
    <html lang="es-GT" translate="no">
      <body style={{ fontFamily: "system-ui, sans-serif", background: "#f3f4f6", color: "#111827", padding: "2rem", textAlign: "center" }}>
        <title>Algo salió mal</title>
        <h1>Algo salió mal</h1>
        <p>Revisa que la aplicación siga abierta en la computadora e intenta de nuevo.</p>
        <button type="button" onClick={() => window.location.reload()} style={{ fontSize: "1.1rem", padding: "0.8rem 1.4rem" }}>
          Volver a intentar
        </button>
      </body>
    </html>
  );
}
