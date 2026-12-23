import { Catalog } from "@/components/Catalog";
import { requireViewer } from "@/lib/access";
import { listProducts } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function Home() {
  await requireViewer("/");
  return <Catalog products={await listProducts()} />;
}
