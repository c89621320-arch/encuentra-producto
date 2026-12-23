import { getProduct, prisma } from "@/lib/db";
import { removeUnusedImage } from "@/lib/images";
import { denyUnlessAdmin, fail, saveProduct } from "@/lib/save";

type Context = { params: Promise<{ id: string }> };

export async function PUT(req: Request, { params }: Context) {
  const { id } = await params;
  if (!/^\d{1,9}$/.test(id)) return fail("Producto no encontrado.", 404);
  return saveProduct(req, Number(id));
}

export async function DELETE(req: Request, { params }: Context) {
  const denied = await denyUnlessAdmin(req);
  if (denied) return denied;
  const product = await getProduct((await params).id);
  // Si ya no existe, el resultado es el que se quería.
  if (product) {
    await prisma.product.deleteMany({ where: { id: product.id } });
    await removeUnusedImage(product.image);
  }
  return Response.json({ ok: true });
}
