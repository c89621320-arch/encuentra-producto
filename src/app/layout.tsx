import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { AutoRefresh } from "@/components/AutoRefresh";
import { Header } from "@/components/Header";
import { countPending } from "@/lib/access";
import { isAdmin } from "@/lib/auth";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Catálogo de productos", template: "%s · Catálogo" },
  description: "Busca un producto, revisa sus datos y cópialos para enviarlos por WhatsApp.",
  robots: { index: false, follow: false },
  // El navegador no debe ofrecer traducir la página: cambiaría nombres y datos de productos.
  other: { google: "notranslate" },
};

export const viewport: Viewport = { themeColor: "#000000", viewportFit: "cover" };

export default async function RootLayout({ children }: { children: ReactNode }) {
  const pending = (await isAdmin()) ? await countPending() : null;
  return (
    <html lang="es-GT" translate="no">
      <body>
        <Header pending={pending} />
        <AutoRefresh />
        <main className="mx-auto w-full max-w-5xl px-3 py-4 sm:px-6 sm:py-6">{children}</main>
      </body>
    </html>
  );
}
