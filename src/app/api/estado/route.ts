export const dynamic = "force-dynamic";

/** Lo usa scripts/iniciar.mjs para saber si la aplicación ya está abierta. */
export const GET = () => Response.json({ app: "catalogo-productos" });
