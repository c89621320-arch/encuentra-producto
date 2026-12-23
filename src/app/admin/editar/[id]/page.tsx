import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductForm } from "@/components/ProductForm";
import { requireAdmin } from "@/lib/auth";
import { getProduct, listCategories } from "@/lib/db";
import { centsToInput } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Editar producto" };

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireAdmin(`/admin/editar/${id}`);
  const product = await getProduct(id);
  if (!product) notFound();
  return (
    <ProductForm
      key={product.id}
      id={product.id}
      categories={await listCategories()}
      initial={{
        sku: product.sku,
        name: product.name,
        price: centsToInput(product.price),
        finalPrice: centsToInput(product.finalPrice),
        stock: String(product.stock),
        description: product.description,
        category: product.category,
        image: product.image,
        specs: product.specs,
      }}
    />
  );
}
