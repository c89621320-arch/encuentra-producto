import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { prisma } from "./db";

export const UPLOADS_DIR = path.join(process.cwd(), "data", "uploads");

export const IMAGE_TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  avif: "image/avif",
};

/** Reconoce el formato por el contenido, no por el nombre del archivo. */
export function detectImage(b: Uint8Array): string | null {
  const ascii = (from: number, to: number) => String.fromCharCode(...b.subarray(from, to));
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b[0] === 0x89 && ascii(1, 8) === "PNG\r\n\x1a\n") return "png";
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "webp";
  if (ascii(0, 6) === "GIF87a" || ascii(0, 6) === "GIF89a") return "gif";
  if (ascii(4, 8) === "ftyp" && /avif|avis/.test(ascii(8, 40))) return "avif";
  return null;
}

export async function saveImage(bytes: Uint8Array, ext: string): Promise<string> {
  await mkdir(UPLOADS_DIR, { recursive: true });
  const name = `${randomUUID()}.${ext}`;
  await writeFile(path.join(UPLOADS_DIR, name), bytes);
  return `/uploads/${name}`;
}

/** Borra una imagen subida si ya ningún producto la usa. */
export async function removeUnusedImage(image: string): Promise<void> {
  const name = /^\/uploads\/([A-Za-z0-9_-]+\.[a-z0-9]+)$/.exec(image)?.[1];
  if (!name) return;
  if (await prisma.product.count({ where: { image } })) return;
  await unlink(path.join(UPLOADS_DIR, name)).catch(() => {});
}
