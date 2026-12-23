import { toCsv } from "@/lib/csv";
import { exportRows, importCsv } from "@/lib/import";
import { denyUnlessAdmin, fail } from "@/lib/save";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const denied = await denyUnlessAdmin(req);
  if (denied) return denied;
  const semicolon = new URL(req.url).searchParams.get("sep") === "puntoycoma";
  const rows = await exportRows(semicolon ? "," : ".");
  const date = new Date().toLocaleDateString("en-CA", { timeZone: "America/Guatemala" });
  return new Response(toCsv(rows, semicolon ? ";" : ","), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="catalogo-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}

export async function POST(req: Request) {
  const denied = await denyUnlessAdmin(req);
  if (denied) return denied;
  let file: FormDataEntryValue | null;
  try {
    file = (await req.formData()).get("file");
  } catch {
    return fail("No se pudo leer el archivo. Intenta de nuevo.");
  }
  if (!(file instanceof File) || !file.size) return fail("Elige un archivo CSV que no esté vacío.");
  if (file.size > 20 * 1024 * 1024) return fail("El archivo pesa más de 20 MB. Divídelo en partes.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (bytes[0] === 0x50 && bytes[1] === 0x4b) {
    return fail("Ese es un archivo de Excel (.xlsx). En Excel usa Guardar como → CSV UTF-8 y sube ese archivo.");
  }
  try {
    const result = await importCsv(bytes);
    return "fatal" in result ? fail(result.fatal) : Response.json(result);
  } catch (e) {
    console.error(e);
    return fail("No se importó nada por un problema interno. Intenta de nuevo.", 500);
  }
}
