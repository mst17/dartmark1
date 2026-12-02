import type { Metadata } from "next";
import Header from "@/components/Header";
import "./globals.css";

export const metadata: Metadata = {
  title: "Catalog de artă",
  description: "Un catalog de lucrări de artă și documentele PDF asociate.",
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
