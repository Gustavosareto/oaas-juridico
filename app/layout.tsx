import type { Metadata } from "next";
import { IBM_Plex_Mono, Inter } from "next/font/google";
import { Suspense } from "react";
import { AvisosUrl } from "@/components/avisos-url";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const plexMono = IBM_Plex_Mono({ variable: "--font-plex-mono", subsets: ["latin"], weight: ["500"] });

export const metadata: Metadata = {
  title: "Andamento",
  description: "Monitoramento de processos com alertas no WhatsApp",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body className={`${inter.variable} ${plexMono.variable} font-sans antialiased`}>
        {children}
        <Toaster theme="light" position="top-right" richColors closeButton />
        <Suspense><AvisosUrl /></Suspense>
      </body>
    </html>
  );
}
