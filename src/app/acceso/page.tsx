import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AccessGate } from "@/components/AccessGate";
import { canView, myAccess } from "@/lib/access";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Pedir acceso" };

export default async function AccessPage({ searchParams }: { searchParams: Promise<{ volver?: string | string[] }> }) {
  const { volver } = await searchParams;
  const returnTo = typeof volver === "string" && /^\/producto\/\d{1,9}$/.test(volver) ? volver : "/";
  if (await canView()) redirect(returnTo);
  return <AccessGate initial={await myAccess()} returnTo={returnTo} />;
}
