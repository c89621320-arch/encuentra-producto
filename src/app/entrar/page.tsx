import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/LoginForm";
import { hasPassword, isAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Entrar" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ volver?: string | string[] }> }) {
  const { volver } = await searchParams;
  // Solo se permite volver al catálogo o a páginas de administración.
  const returnTo = typeof volver === "string" && /^(\/|\/admin(\/[a-z0-9]+)*)$/.test(volver) ? volver : "/admin";
  if (await isAdmin()) redirect(returnTo);
  return (
    <section className="card mx-auto mt-4 max-w-md p-6">
      <LoginForm returnTo={returnTo} ready={await hasPassword()} />
    </section>
  );
}
