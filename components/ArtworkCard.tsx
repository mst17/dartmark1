import Image from "next/image";
import Link from "next/link";
import type { Artwork } from "@/lib/artworks";

export default function ArtworkCard({ artwork }: { artwork: Artwork }) {
  return (
    <article>
      <Link
        href={`/artworks/${artwork.slug}/`}
        className="artwork-card"
        aria-label={`Vezi lucrarea: ${artwork.title}`}
      >
        <div className="artwork-thumbnail">
          {artwork.thumbnail ? (
            <Image
              src={artwork.thumbnail}
              alt={`Previzualizarea lucrării: ${artwork.title}`}
              fill
              sizes="(max-width: 599px) calc(100vw - 40px), 160px"
              unoptimized
            />
          ) : (
            <span className="thumbnail-placeholder">Imagine indisponibilă</span>
          )}
        </div>
        <div className="artwork-summary">
          <h2>{artwork.title}</h2>
          <p>{artwork.description}</p>
          <p className="document-label">Document PDF disponibil</p>
          <span className="card-action">Vezi lucrarea →</span>
        </div>
      </Link>
    </article>
  );
}
