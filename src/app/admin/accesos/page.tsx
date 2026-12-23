import type { Metadata } from "next";
import { AccessList } from "@/components/AccessList";
import { listDevices } from "@/lib/access";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Panel de control" };

export default async function AccessAdminPage() {
  await requireAdmin("/admin/accesos");
  return <AccessList devices={await listDevices()} />;
}
