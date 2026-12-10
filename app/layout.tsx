import type { Metadata } from "next";
import { siteBranding } from "@/lib/site-branding";
import Header from "@/components/Header";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteBranding.origin),
  title: "TETELU – Dragoș Mușat | Catalog de artă",
  description: "Descoperă catalogul de artă al lui Dragoș Mușat – TETELU. Picturi, desene și lucrări originale. Informații despre lucrări, disponibilitate și rezervări.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ro">
      <body>
        <a className="skip-link" href="#main-content">Sari la conținut</a>
        <Header />
        {children}
      </body>
    </html>
  );
}
