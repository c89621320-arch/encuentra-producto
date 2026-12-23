export const MAX_DESCRIPTION = 2000;
export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const MAX_CENTS = 999_999_999; // Q 9,999,999.99
const MAX_STOCK = 999_999;

export type SpecInput = { name: string; value: string };

/** Lo que escribe la persona: todo es texto. */
export type RawProduct = {
  sku: string;
  name: string;
  price: string;
  finalPrice: string;
  stock: string;
  description: string;
  category: string;
  image: string;
  specs: SpecInput[];
};

export type ProductData = {
  sku: string;
  skuKey: string;
  name: string;
  price: number;
  finalPrice: number | null;
  stock: number;
  description: string;
  category: string;
  image: string;
  specs: SpecInput[];
};

export type Field = keyof RawProduct;
export type FieldErrors = Partial<Record<Field, string>>;

export const skuKey = (sku: string) => sku.trim().toLowerCase();

/** "6899", "6,899.00", "Q 6,899.00", "6899,50" o "6.899,50" -> centavos. null si no es válido. */
export function parsePrice(text: string): number | null {
  const t = text.trim().replace(/^(GTQ|Q)\.?/i, "").replace(/\s/g, "");
  let plain: string;
  if (/^\d+(\.\d{1,2})?$/.test(t)) plain = t;
  else if (/^\d{1,3}(,\d{3})+(\.\d{1,2})?$/.test(t)) plain = t.replace(/,/g, "");
  else if (/^\d+,\d{1,2}$/.test(t)) plain = t.replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+,\d{1,2}$/.test(t)) plain = t.replace(/\./g, "").replace(",", ".");
  else return null;
  const cents = Math.round(Number(plain) * 100);
  return cents > 0 && cents <= MAX_CENTS ? cents : null;
}

export function parseStock(text: string): number | null {
  const t = text.trim();
  if (t === "") return 0;
  let n: number;
  if (/^\d+$/.test(t)) n = Number(t);
  else if (/^\d{1,3}(,\d{3})+$/.test(t)) n = Number(t.replace(/,/g, ""));
  else if (/^\d+\.0{1,2}$/.test(t)) n = Number(t);
  else return null;
  return n <= MAX_STOCK ? n : null;
}

export function isValidImage(image: string): boolean {
  if (image === "") return true;
  if (image.length > 2000) return false;
  if (/^\/(uploads|muestras)\/[A-Za-z0-9_-]+\.[a-z0-9]+$/.test(image)) return true;
  try {
    const url = new URL(image);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

const oneLine = (s: string) => s.replace(/\s+/g, " ").trim();

export function validateProduct(
  raw: RawProduct,
): { ok: true; data: ProductData } | { ok: false; errors: FieldErrors } {
  const errors: FieldErrors = {};
  const sku = oneLine(raw.sku);
  const name = oneLine(raw.name);
  const category = oneLine(raw.category);
  const description = raw.description.replace(/\r\n?/g, "\n").trim();
  const image = raw.image.trim();

  if (!sku) errors.sku = "Escribe el modelo o SKU.";
  else if (sku.length > 80) errors.sku = "El modelo o SKU es demasiado largo (máximo 80 caracteres).";

  if (!name) errors.name = "Escribe el nombre del producto.";
  else if (name.length > 200) errors.name = "El nombre es demasiado largo (máximo 200 caracteres).";

  const price = parsePrice(raw.price);
  if (!raw.price.trim()) errors.price = "Escribe el precio normal.";
  else if (price === null) errors.price = "El precio normal no es válido. Ejemplo: 6899.00";

  const finalPrice = raw.finalPrice.trim() ? parsePrice(raw.finalPrice) : null;
  if (raw.finalPrice.trim() && finalPrice === null) {
    errors.finalPrice = "El precio final no es válido. Escribe un monto como 5999.00 o déjalo vacío.";
  }

  const stock = parseStock(raw.stock);
  if (stock === null) errors.stock = "Las existencias deben ser un número entero, de 0 en adelante.";

  if (category.length > 80) errors.category = "La categoría es demasiado larga (máximo 80 caracteres).";
  if (description.length > MAX_DESCRIPTION) {
    errors.description = `La descripción tiene ${description.length} caracteres. El máximo es ${MAX_DESCRIPTION}.`;
  }
  if (!isValidImage(image)) {
    errors.image = "La dirección de la imagen no es válida. Debe empezar con http:// o https://";
  }

  const specs = raw.specs
    .map((s) => ({ name: oneLine(s.name), value: oneLine(s.value) }))
    .filter((s) => s.value !== "");
  if (specs.some((s) => !s.name)) {
    errors.specs = "Hay una especificación con valor pero sin nombre. Escribe el nombre o borra la fila.";
  } else if (specs.length > 100) {
    errors.specs = "Hay demasiadas especificaciones (máximo 100).";
  }

  if (Object.keys(errors).length) return { ok: false, errors };
  return {
    ok: true,
    data: {
      sku,
      skuKey: skuKey(sku),
      name,
      price: price!,
      finalPrice,
      stock: stock!,
      description,
      category,
      image,
      specs,
    },
  };
}
