"use client";

export default function ErrorPage() {
  return (
    <div className="card p-8 text-center">
      <h1 className="text-2xl font-bold">Algo salió mal</h1>
      <p className="mt-2 text-gray-700">Revisa que la aplicación siga abierta en la computadora e intenta de nuevo.</p>
      <button type="button" className="btn btn-dark mt-6" onClick={() => window.location.reload()}>
        Volver a intentar
      </button>
    </div>
  );
}
