export function StockBadge({ stock }: { stock: number }) {
  const [style, label] =
    stock <= 0
      ? ["bg-red-100 text-red-800 ring-red-300", "Agotado"]
      : stock <= 2
        ? ["bg-amber-100 text-amber-900 ring-amber-400", stock === 1 ? "Queda 1 unidad" : `Quedan ${stock} unidades`]
        : ["bg-green-100 text-green-900 ring-green-300", `${stock} disponibles`];
  return (
    <span className={`inline-block rounded-full px-3 py-0.5 text-base font-semibold whitespace-nowrap ring-1 ring-inset ${style}`}>
      {label}
    </span>
  );
}
