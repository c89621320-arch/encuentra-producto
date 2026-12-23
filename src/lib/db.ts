import { PrismaClient } from "@prisma/client";

const store = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = store.prisma ?? new PrismaClient();
if (process.env.NODE_ENV !== "production") store.prisma = prisma;

const listFields = {
  id: true,
  sku: true,
  name: true,
  category: true,
  price: true,
  finalPrice: true,
  stock: true,
  image: true,
} as const;

export type ListProduct = {
  id: number;
  sku: string;
  name: string;
  category: string;
  price: number;
  finalPrice: number | null;
  stock: number;
  image: string;
};

export function listProducts(): Promise<ListProduct[]> {
  return prisma.product.findMany({ select: listFields, orderBy: [{ name: "asc" }, { id: "asc" }] });
}

/** Acepta el id tal como llega en la dirección. */
export async function getProduct(id: string) {
  if (!/^\d{1,9}$/.test(id)) return null;
  return prisma.product.findUnique({
    where: { id: Number(id) },
    include: { specs: { orderBy: { position: "asc" }, select: { name: true, value: true } } },
  });
}

export async function listCategories(): Promise<string[]> {
  const rows = await prisma.product.findMany({
    where: { category: { not: "" } },
    distinct: ["category"],
    select: { category: true },
  });
  return rows.map((r) => r.category);
}
