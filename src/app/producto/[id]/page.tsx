import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductView } from "@/components/ProductView";
import { canView, requireViewer } from "@/lib/access";
import { isAdmin } from "@/lib/auth";
import { getProduct } from "@/lib/db";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  // El título también es información del producto.
  if (!(await canView())) return { title: "Producto" };
  const product = await getProduct((await params).id);
  return { title: product ? `${product.name} (${product.sku})` : "Producto no encontrado" };
}

export default async function ProductPage({ params }: Props) {
  const { id: requested } = await params;
  await requireViewer(`/producto/${requested}`);
  const product = await getProduct(requested);
  if (!product) notFound();
  const { id, sku, name, category, description, price, finalPrice, stock, image, specs } = product;
  return (
    <ProductView product={{ id, sku, name, category, description, price, finalPrice, stock, image, specs }} admin={await isAdmin()} />
  );
}
