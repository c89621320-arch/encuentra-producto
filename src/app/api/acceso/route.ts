import { myAccess, requestAccess } from "@/lib/access";
import { fail, isForeignRequest, readJson } from "@/lib/save";

export const dynamic = "force-dynamic";

/** Estado de este dispositivo. */
export async function GET() {
  return Response.json({ device: await myAccess() }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  if (isForeignRequest(req)) return fail("Solicitud no permitida.", 403);
  const { name } = await readJson(req);
  const result = await requestAccess(typeof name === "string" ? name : "");
  return typeof result === "string" ? fail(result) : Response.json({ device: result });
}
