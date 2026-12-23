import { readFile } from "node:fs/promises";
import path from "node:path";
import { canView } from "@/lib/access";
import { IMAGE_TYPES, UPLOADS_DIR } from "@/lib/images";

export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const type = IMAGE_TYPES[/^[A-Za-z0-9_-]+\.([a-z0-9]+)$/.exec(name)?.[1] ?? ""];
  if (!type) return new Response(null, { status: 404 });
  if (!(await canView())) return new Response(null, { status: 403 });
  try {
    return new Response(new Uint8Array(await readFile(path.join(UPLOADS_DIR, name))), {
      headers: {
        "Content-Type": type,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, max-age=31536000, immutable",
      },
    });
  } catch {
    return new Response(null, { status: 404 });
  }
}
