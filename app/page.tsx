import { getArtworks } from "@/lib/artworks";

export default function Home() {
  const artworks = getArtworks();
  return (
    <main>
      <header>
        <h1>Artwork Catalogue</h1>
        <p>{artworks.length} fictional sample artworks</p>
      </header>
      <ul className="artwork-list" aria-label="Artworks">
        {artworks.map((artwork) => (
          <li key={artwork.id}>
            <article aria-labelledby={artwork.slug}>
              <p className="sample-label">Fictional sample · {artwork.id}</p>
              <h2 id={artwork.slug}>{artwork.title}</h2>
              <p>{artwork.description}</p>
              <a href={artwork.pdf}>Open sample PDF — {artwork.title}</a>
            </article>
          </li>
        ))}
      </ul>
    </main>
  );
}
