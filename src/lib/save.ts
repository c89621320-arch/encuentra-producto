import { Prisma } from "@prisma/client";
import { isAdmin } from "./auth";
import { prisma } from "./db";
import { detectImage, removeUnusedImage, saveImage } from "./images";
import { MAX_IMAGE_BYTES, validateProduct, type FieldErrors, type ProductData, type RawProduct } from "./validate";

/** Rechaza cambios enviados desde otro sitio web abierto en el mismo navegador. */
export function isForeignRequest(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host !== req.headers.get("host");
  } catch {
    return true;
  }
}

const MAX_JSON_BYTES = 16 * 1024;

/**
 * Lee un cuerpo JSON pequeño. Deja de leer al pasar el límite: sin él, cualquier equipo de la
 * red podría agotar la memoria. Devuelve {} si es demasiado grande o no es un objeto JSON.
 */
export async function readJson(req: Request): Promise<Record<string, unknown>> {
  const reader = req.body?.getReader();
  if (!reader) return {};
  const parts: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_JSON_BYTES) {
        await reader.cancel();
        return {};
      }
      parts.push(value);
    }
    const body = JSON.parse(Buffer.concat(parts).toString("utf8"));
    return body && typeof body === "object" ? body : {};
  } catch {
    return {};
  }
}

export const fail = (message: string, status = 400, errors: FieldErrors = {}) =>
  Response.json({ message, errors }, { status });

/** Respuesta de rechazo, o null si puede seguir. Todo cambio es solo del administrador. */
export async function denyUnlessAdmin(req: Request): Promise<Response | null> {
  if (isForeignRequest(req)) return fail("Solicitud no permitida.", 403);
  if (await isAdmin()) return null;
  return fail("Tu sesión terminó o no tienes permiso. Abre esta página en otra pestaña, entra e intenta de nuevo aquí.", 401);
}

export function toColumns({ specs, ...data }: ProductData) {
  return { ...data, specs: { create: specs.map((s, position) => ({ ...s, position })) } };
}

const text = (v: unknown) => (typeof v === "string" ? v : "");

function toRaw(value: unknown): RawProduct {
  const v = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
  const specs = Array.isArray(v.specs) ? v.specs : [];
  return {
    sku: text(v.sku),
    name: text(v.name),
    price: text(v.price),
    finalPrice: text(v.finalPrice),
    stock: text(v.stock),
    description: text(v.description),
    category: text(v.category),
    image: text(v.image),
    specs: specs.map((s) => ({ name: text(s?.name), value: text(s?.value) })),
  };
}

/** Crea (id = null) o actualiza un producto. Recibe "data" (JSON) y "file" (opcional). */
export async function saveProduct(req: Request, id: number | null): Promise<Response> {
  const denied = await denyUnlessAdmin(req);
  if (denied) return denied;
  let raw: RawProduct;
  let file: File | null;
  try {
    const form = await req.formData();
    raw = toRaw(JSON.parse(String(form.get("data"))));
    const f = form.get("file");
    file = f instanceof File && f.size > 0 ? f : null;
  } catch {
    return fail("No se pudieron leer los datos. Intenta de nuevo.");
  }

  const before = id === null ? null : await prisma.product.findUnique({ where: { id } });
  if (id !== null && !before) return fail("Este producto ya no existe. Es posible que alguien lo haya eliminado.", 404);

  const result = validateProduct(file ? { ...raw, image: "" } : raw);
  const errors: FieldErrors = result.ok ? {} : result.errors;

  let bytes: Uint8Array | null = null;
  let ext: string | null = null;
  if (file) {
    if (file.size > MAX_IMAGE_BYTES) errors.image = "La imagen pesa más de 8 MB. Elige una más liviana.";
    else {
      bytes = new Uint8Array(await file.arrayBuffer());
      ext = detectImage(bytes);
      if (!ext) errors.image = "El archivo no es una imagen válida. Usa JPG, PNG, WEBP, GIF o AVIF.";
    }
  }

  const duplicate = async (skuKey: string) => {
    const other = await prisma.product.findUnique({ where: { skuKey } });
    return other && other.id !== id ? `Ya existe un producto con ese modelo o SKU: ${other.name}.` : null;
  };
  if (!errors.sku) {
    const message = await duplicate(raw.sku.replace(/\s+/g, " ").trim().toLowerCase());
    if (message) errors.sku = message;
  }
  if (!result.ok || Object.keys(errors).length) {
    return fail("No se guardó. Revisa los campos marcados en rojo.", 422, errors);
  }

  const data = result.data;
  if (bytes && ext) data.image = await saveImage(bytes, ext);
  try {
    const columns = toColumns(data);
    const saved =
      id === null
        ? await prisma.product.create({ data: columns })
        : await prisma.product.update({
            where: { id },
            data: { ...columns, specs: { deleteMany: {}, ...columns.specs } },
          });
    if (before && before.image !== saved.image) await removeUnusedImage(before.image);
    return Response.json({ id: saved.id, sku: saved.sku });
  } catch (e) {
    if (bytes) await removeUnusedImage(data.image);
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return fail("No se guardó. Revisa los campos marcados en rojo.", 422, {
        sku: "Ya existe un producto con ese modelo o SKU.",
      });
    }
    console.error(e);
    return fail("No se pudo guardar por un problema interno. Tus datos siguen aquí: intenta de nuevo.", 500);
  }
}
