import type { Metadata } from "next";
import { AdminList } from "@/components/AdminList";
import { requireAdmin } from "@/lib/auth";
import { listProducts } from "@/lib/db";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Administrar" };

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  await requireAdmin("/admin");
  const { ok } = await searchParams;
  const notice = ok === "creado" ? "Producto creado." : ok === "guardado" ? "Cambios guardados." : "";
  return <AdminList products={await listProducts()} notice={notice} />;
}
