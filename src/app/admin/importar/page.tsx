import type { Metadata } from "next";
import { ImportForm } from "@/components/ImportForm";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Importar y exportar" };

export default async function ImportPage() {
  await requireAdmin("/admin/importar");
  return <ImportForm />;
}
