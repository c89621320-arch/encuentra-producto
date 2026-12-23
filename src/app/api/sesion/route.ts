import { keepViewingAfterLogOut } from "@/lib/access";
import { changePassword, logIn, logOut } from "@/lib/auth";
import { denyUnlessAdmin, fail, isForeignRequest, readJson } from "@/lib/save";

const text = (v: unknown) => (typeof v === "string" ? v : "");

export async function POST(req: Request) {
  if (isForeignRequest(req)) return fail("Solicitud no permitida.", 403);
  const { password } = await readJson(req);
  if (!text(password).trim()) return fail("Escribe la contraseña.");
  const error = await logIn(text(password));
  return error ? fail(error, 401) : Response.json({ ok: true });
}

/** Cambia la contraseña: exige sesión y la contraseña actual. */
export async function PUT(req: Request) {
  const denied = await denyUnlessAdmin(req);
  if (denied) return denied;
  const { current, next } = await readJson(req);
  if (!text(current).trim()) return fail("Escribe la contraseña actual del administrador.");
  if (!text(next).trim()) return fail("Escribe la clave nueva.");
  try {
    const error = await changePassword(text(current), text(next));
    return error ? fail(error, 422) : Response.json({ ok: true });
  } catch (e) {
    console.error(e);
    return fail("No se pudo guardar. La clave anterior sigue funcionando. Intenta de nuevo.", 500);
  }
}

export async function DELETE(req: Request) {
  if (isForeignRequest(req)) return fail("Solicitud no permitida.", 403);
  try {
    await keepViewingAfterLogOut();
  } catch (e) {
    console.error(e); // Cerrar la sesión es lo más importante: se hace de todos modos.
  }
  await logOut();
  return Response.json({ ok: true });
}
