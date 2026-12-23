import { saveProduct } from "@/lib/save";

export const POST = (req: Request) => saveProduct(req, null);
