import { prisma } from "./db";
import { CSV_COLUMNS, cleanCell, decodeCsv, detectSeparator, normalizeHeader, parseCsv, specsToText, textToSpecs, type CsvColumn } from "./csv";
import { centsToInput } from "./format";
import { removeUnusedImage } from "./images";
import { toColumns } from "./save";
import { skuKey, validateProduct, type ProductData, type RawProduct } from "./validate";

export type ImportResult = {
  created: number;
  updated: number;
  errors: { row: number; sku: string; message: string }[];
};

/**
 * Crea o actualiza por SKU. Si falta una columna, el producto existente conserva ese dato.
 * Las filas con error se omiten; las demás se guardan todas juntas.
 */
export async function importCsv(bytes: Uint8Array): Promise<ImportResult | { fatal: string }> {
  const content = decodeCsv(bytes).replace(/^\ufeff/, "");
  // Excel a veces agrega una primera línea "sep=;".
  const declared = /^sep=(.)\r?\n/i.exec(content);
  const body = declared ? content.slice(declared[0].length) : content;
  const rows = parseCsv(body, declared?.[1] ?? detectSeparator(body));
  if (!rows) return { fatal: "El archivo tiene unas comillas (\") sin cerrar. Corrígelo e intenta de nuevo." };
  if (!rows.length) return { fatal: "El archivo está vacío." };

  const at = new Map<CsvColumn, number>();
  rows[0].forEach((h, i) => {
    const name = normalizeHeader(h) as CsvColumn;
    if (CSV_COLUMNS.includes(name) && !at.has(name)) at.set(name, i);
  });
  if (!at.has("sku")) {
    return { fatal: `No se encontró la columna "sku". La primera fila debe tener estos títulos: ${CSV_COLUMNS.join(", ")}.` };
  }

  const existing = new Map(
    (await prisma.product.findMany({ include: { specs: { orderBy: { position: "asc" } } } })).map((p) => [p.skuKey, p]),
  );
  const result: ImportResult = { created: 0, updated: 0, errors: [] };
  const seen = new Map<string, number>();
  const pending: { id: number | null; data: ProductData }[] = [];
  const oldImages: string[] = [];

  for (let i = 1; i < rows.length; i++) {
    const cells = rows[i];
    if (cells.every((c) => !c.trim())) continue;
    const row = i + 1 + (declared ? 1 : 0);
    const get = (c: CsvColumn) => (at.has(c) ? cleanCell(cells[at.get(c)!] ?? "") : undefined);
    const sku = (get("sku") ?? "").replace(/\s+/g, " ");
    const reject = (message: string) => result.errors.push({ row, sku, message });

    if (/^\d([.,]\d+)?E\+\d+$/i.test(sku)) {
      reject("Excel cambió el modelo a notación científica. Da formato de texto a esa columna.");
      continue;
    }
    const key = skuKey(sku);
    if (key && seen.has(key)) {
      reject(`El modelo está repetido en el archivo (ya aparece en la fila ${seen.get(key)}).`);
      continue;
    }
    if (key) seen.set(key, row);

    const old = existing.get(key);
    const specsText = get("especificaciones");
    const specs = specsText === undefined ? (old?.specs ?? []) : textToSpecs(specsText);
    const raw: RawProduct = {
      sku,
      name: get("nombre") ?? old?.name ?? "",
      price: get("precio") ?? centsToInput(old?.price),
      finalPrice: get("precio_final") ?? centsToInput(old?.finalPrice),
      stock: get("existencias") || String(old?.stock ?? 0),
      description: get("descripcion") ?? old?.description ?? "",
      category: get("categoria") ?? old?.category ?? "",
      image: get("imagen") ?? old?.image ?? "",
      specs: specs ?? [],
    };
    const checked = validateProduct(raw);
    const messages = checked.ok ? [] : Object.values(checked.errors);
    if (!specs) messages.push('Las especificaciones deben tener la forma "Clave: Valor | Clave: Valor".');
    if (!checked.ok || messages.length) {
      reject(messages.join(" "));
      continue;
    }
    pending.push({ id: old?.id ?? null, data: checked.data });
    if (old && old.image !== checked.data.image) oldImages.push(old.image);
  }

  await prisma.$transaction(
    async (tx) => {
      for (const { id, data } of pending) {
        const columns = toColumns(data);
        if (id === null) {
          await tx.product.create({ data: columns });
          result.created++;
        } else {
          await tx.product.update({
            where: { id },
            data: { ...columns, specs: { deleteMany: {}, ...columns.specs } },
          });
          result.updated++;
        }
      }
    },
    { timeout: 300_000, maxWait: 10_000 },
  );
  for (const image of oldImages) await removeUnusedImage(image);
  return result;
}

export async function exportRows(decimal: "." | ","): Promise<string[][]> {
  const products = await prisma.product.findMany({
    include: { specs: { orderBy: { position: "asc" } } },
    orderBy: { sku: "asc" },
  });
  const money = (c: number | null) => centsToInput(c).replace(".", decimal);
  return [
    [...CSV_COLUMNS],
    ...products.map((p) => [
      p.sku,
      p.name,
      p.description,
      p.category,
      money(p.price),
      money(p.finalPrice),
      String(p.stock),
      p.image,
      specsToText(p.specs),
    ]),
  ];
}
