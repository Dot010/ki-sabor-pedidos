import "@fontsource/bagel-fat-one/400.css";
import "@fontsource-variable/bricolage-grotesque/index.css";
import "./globals.css";

import type { Metadata } from "next";

import { Toaster } from "@/components/ui/sonner";

export const metadata: Metadata = {
  title: { default: "Mundo Ki Sabor", template: "%s | Mundo Ki Sabor" },
  description:
    "Sorvetes, açaí e milkshakes em Sant'Ana do Livramento e Rivera. Monta o teu pedido no celular e recebe em casa ou retira na loja.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body className="antialiased">
        {children}
        <Toaster position="top-center" richColors />
      </body>
    </html>
  );
}
