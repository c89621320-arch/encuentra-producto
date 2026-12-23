const gtq = new Intl.NumberFormat("es-GT", { style: "currency", currency: "GTQ" });

/** Centavos -> "Q 6,899.00". Siempre con un espacio normal después de la Q. */
export function formatPrice(cents: number): string {
  const number = gtq
    .formatToParts(cents / 100)
    .filter((p) => p.type !== "currency" && p.type !== "literal")
    .map((p) => p.value)
    .join("");
  return `Q ${number}`;
}

/** Centavos -> "6899.00", para formularios y CSV. */
export function centsToInput(cents: number | null | undefined): string {
  return cents == null ? "" : (cents / 100).toFixed(2);
}

export type CopyableProduct = {
  sku: string;
  name: string;
  price: number;
  finalPrice: number | null;
  description: string;
  specs: { name: string; value: string }[];
};

/** Texto para WhatsApp. A propósito no incluye las existencias. */
export function buildCopyText(p: CopyableProduct): string {
  const head = [`*${p.name}*`, `Modelo: ${p.sku}`];
  if (p.finalPrice == null) {
    head.push(`Precio: *${formatPrice(p.price)}*`);
  } else {
    head.push(`Precio normal: *${formatPrice(p.price)}*`);
    head.push(`Precio final: ${formatPrice(p.finalPrice)}`);
  }
  const blocks = [head.join("\n")];
  if (p.description.trim()) blocks.push(p.description.trim());
  if (p.specs.length) blocks.push(p.specs.map((s) => `• ${s.name}: ${s.value}`).join("\n"));
  return blocks.join("\n\n");
}
