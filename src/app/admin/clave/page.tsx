import type { Metadata } from "next";
import { PasswordForm } from "@/components/PasswordForm";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Cambiar contraseña" };

export default async function PasswordPage() {
  await requireAdmin("/admin/clave");
  return <PasswordForm />;
}
