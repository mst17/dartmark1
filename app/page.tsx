import ArtworkCard from "@/components/ArtworkCard";
import { getArtworks } from "@/lib/artworks";

export default function Home() {
  const artworks = getArtworks();
  return (
    <main id="main-content" className="page-shell catalogue-page" tabIndex={-1}>
      <header className="catalogue-heading">
        <h1>Catalog de artă</h1>
        <p>Lucrări fictive de exemplu: {artworks.length}</p>
      </header>
      <ul className="artwork-list" aria-label="Lucrări de artă">
        {artworks.map((artwork) => (
          <li key={artwork.id}>
            <ArtworkCard artwork={artwork} />
          </li>
        ))}
      </ul>
    </main>
  );
}
