import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Artwork Catalogue",
  description: "A simple catalogue of artworks and their PDF documents.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
