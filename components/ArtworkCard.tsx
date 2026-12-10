import Image from "next/image";
import Link from "next/link";
import ArtworkAvailability from "@/components/ArtworkAvailability";
import type { Artwork } from "@/lib/artworks";

export default function ArtworkCard({ artwork, catalogueQuery = "" }: { artwork: Artwork; catalogueQuery?: string }) {
  return (
    <article>
      <Link
        href={`/artworks/${artwork.slug}/${catalogueQuery}`}
        prefetch={false}
        className="artwork-card"
        aria-label={`Vezi lucrarea: ${artwork.title}`}
      >
        <div className="artwork-thumbnail">
          {artwork.thumbnail ? (
            <Image
              src={artwork.thumbnail}
              alt={`Previzualizarea lucrării: ${artwork.title}`}
              fill
              sizes="(max-width: 639px) calc(100vw - 40px), (max-width: 959px) calc((100vw - 96px) / 2), 352px"
              unoptimized
            />
          ) : (
            <span className="thumbnail-placeholder">
              <svg width="32" height="32" viewBox="0 0 32 32" fill="none" aria-hidden="true">
                <rect x="4.5" y="4.5" width="23" height="23" stroke="currentColor" />
                <circle cx="11" cy="11" r="2" stroke="currentColor" />
                <path d="m5 24 7-7 5 5 4-4 6 6" stroke="currentColor" />
              </svg>
              <span>Imagine indisponibilă</span>
            </span>
          )}
        </div>
        <div className="artwork-summary">
          <h2>{artwork.title}</h2>
          <p className="artwork-description">{artwork.description}</p>
          <div className="card-meta">
            <ArtworkAvailability available={artwork.available} />
            <span className="card-action">Vezi lucrarea <span aria-hidden="true">↗</span></span>
          </div>
        </div>
      </Link>
    </article>
  );
}
