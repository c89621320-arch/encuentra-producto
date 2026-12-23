import Link from "next/link";

export default function NotFound() {
  return (
    <div className="card p-8 text-center">
      <h1 className="text-2xl font-bold">No encontramos esta página</h1>
      <p className="mt-2 text-gray-700">Es posible que el producto se haya eliminado.</p>
      <Link href="/" className="btn btn-dark mt-6">
        Ir al catálogo
      </Link>
    </div>
  );
}
