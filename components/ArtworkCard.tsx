import Image from "next/image";
import Link from "next/link";
import type { Artwork } from "@/lib/artworks";

export default function ArtworkCard({ artwork }: { artwork: Artwork }) {
  return (
    <article>
      <Link
        href={`/artworks/${artwork.slug}/`}
        className="artwork-card"
        aria-label={`View artwork: ${artwork.title}`}
      >
        <div className="artwork-thumbnail">
          {artwork.thumbnail ? (
            <Image
              src={artwork.thumbnail}
              alt={`Preview of ${artwork.title}`}
              fill
              sizes="(max-width: 599px) calc(100vw - 40px), 160px"
              unoptimized
            />
          ) : (
            <span className="thumbnail-placeholder">No thumbnail</span>
          )}
        </div>
        <div className="artwork-summary">
          <h2>{artwork.title}</h2>
          <p>{artwork.description}</p>
          <p className="document-label">PDF document available</p>
          <span className="card-action">View artwork →</span>
        </div>
      </Link>
    </article>
  );
}
