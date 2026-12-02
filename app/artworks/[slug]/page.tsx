import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getArtworkBySlug, getArtworks } from "@/lib/artworks";

type ArtworkPageProps = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return getArtworks().map((artwork) => ({ slug: artwork.slug }));
}

export async function generateMetadata({
  params,
}: ArtworkPageProps): Promise<Metadata> {
  const { slug } = await params;
  const artwork = getArtworkBySlug(slug);
  if (!artwork) notFound();

  return {
    title: `${artwork.title} | Artwork Catalogue`,
    description: artwork.description,
  };
}

export default async function ArtworkPage({ params }: ArtworkPageProps) {
  const { slug } = await params;
  const artwork = getArtworkBySlug(slug);
  if (!artwork) notFound();

  return (
    <main>
      <nav aria-label="Catalogue navigation">
        <Link href="/">← Back to catalogue</Link>
      </nav>
      <header className="artwork-header">
        <h1>{artwork.title}</h1>
        <p>{artwork.description}</p>
      </header>
      <section aria-labelledby="document-heading">
        <h2 id="document-heading">PDF document</h2>
        <p>
          <a
            className="pdf-link"
            href={artwork.pdf}
            target="_blank"
            rel="noopener noreferrer"
          >
            Open original PDF (new tab)
          </a>
        </p>
        <p className="preview-help">
          If the preview is unavailable or difficult to use, open the original
          PDF above. Preview support varies between browsers and devices.
        </p>
        <object
          className="pdf-preview"
          data={artwork.pdf}
          type="application/pdf"
          aria-label={`PDF preview: ${artwork.title}`}
        >
          <p>
            This browser cannot display the preview.{" "}
            <a href={artwork.pdf} target="_blank" rel="noopener noreferrer">
              Open the original PDF (new tab)
            </a>
            .
          </p>
        </object>
      </section>
    </main>
  );
}
