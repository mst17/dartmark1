import { Suspense } from "react";
import Catalogue from "@/components/Catalogue";
import { getArtworks } from "@/lib/artworks";

export default function Home() {
  const artworks = getArtworks();
  return (
    <main id="main-content" className="page-shell catalogue-page" tabIndex={-1}>
      <header className="catalogue-heading">
        <h1>Catalog de artă</h1>
        <p>Lucrări fictive de exemplu: {artworks.length}</p>
      </header>
      <Suspense fallback={<p role="status">Se încarcă lucrările…</p>}>
        <Catalogue artworks={artworks} />
      </Suspense>
    </main>
  );
}
