import { prisma } from "@/lib/db";
import { denyUnlessAdmin, fail, readJson } from "@/lib/save";

type Context = { params: Promise<{ id: string }> };

const parseId = (id: string) => (/^\d{1,9}$/.test(id) ? Number(id) : -1);

/** El administrador aprueba o bloquea un dispositivo. */
export async function PATCH(req: Request, { params }: Context) {
  const denied = await denyUnlessAdmin(req);
  if (denied) return denied;
  const { status } = await readJson(req);
  if (status !== "approved" && status !== "rejected") return fail("Acción no válida.");
  const { count } = await prisma.access.updateMany({ where: { id: parseId((await params).id) }, data: { status } });
  return count ? Response.json({ ok: true }) : fail("Esta solicitud ya no existe.", 404);
}

/** Borra el registro: ese dispositivo podrá volver a pedir acceso. */
export async function DELETE(req: Request, { params }: Context) {
  const denied = await denyUnlessAdmin(req);
  if (denied) return denied;
  await prisma.access.deleteMany({ where: { id: parseId((await params).id) } });
  return Response.json({ ok: true });
}
