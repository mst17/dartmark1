import type { Metadata } from "next";
import { Suspense } from "react";
import Catalogue from "@/components/Catalogue";
import { getArtworks } from "@/lib/artworks";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Home() {
  const artworks = getArtworks();
  return (
    <main id="main-content" className="page-shell catalogue-page" tabIndex={-1}>
      <header className="catalogue-heading">
        <h1>Catalog de artă</h1>
        <p>{artworks.length} {artworks.length === 1 ? "Lucrare" : "Lucrări"}</p>
      </header>
      <Suspense fallback={<p role="status">Se încarcă lucrările…</p>}>
        <Catalogue artworks={artworks} />
      </Suspense>
    </main>
  );
}
