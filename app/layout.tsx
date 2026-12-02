import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Catalog de artă",
  description: "Un catalog de lucrări de artă și documentele PDF asociate.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ro">
      <body>{children}</body>
    </html>
  );
}
