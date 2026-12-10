import type { Metadata } from "next";
import { Suspense } from "react";
import ArtworkAvailability from "@/components/ArtworkAvailability";
import { siteBranding } from "@/lib/site-branding";
import CatalogueBackLink from "@/components/CatalogueBackLink";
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
    title: `${artwork.title.replace(/^\d+\.\s+/, "")} | ${siteBranding.title}`,
    description: artwork.description,
    alternates: { canonical: `/artworks/${artwork.slug}/` },
  };
}

export default async function ArtworkPage({ params }: ArtworkPageProps) {
  const { slug } = await params;
  const artwork = getArtworkBySlug(slug);
  if (!artwork) notFound();

  return (
    <main id="main-content" className="page-shell artwork-page" tabIndex={-1}>
      <nav className="catalogue-navigation" aria-label="Navigare în catalog">
        <Suspense fallback={<span aria-busy="true">← Înapoi la catalog</span>}>
          <CatalogueBackLink total={getArtworks().length} />
        </Suspense>
      </nav>
      <div className="artwork-layout">
        <div className="artwork-information">
          <header className="artwork-header">
            <h1>{artwork.title}</h1>
            <p>{artwork.description}</p>
            <div className="artwork-detail-availability"><ArtworkAvailability available={artwork.available} /></div>
          </header>
          <section className="document-information" aria-labelledby="document-heading">
            <h2 id="document-heading">Document PDF</h2>
            <p>
              <a
                className="pdf-link"
                href={artwork.pdf}
                target="_blank"
                rel="noopener noreferrer"
              >
                Deschide documentul PDF original (filă nouă)
              </a>
            </p>
            <p className="preview-help">
              Dacă previzualizarea nu este disponibilă sau este dificil de utilizat,
              deschide documentul PDF original folosind linkul de mai sus. Afișarea
              previzualizării poate varia în funcție de browser și dispozitiv.
            </p>
          </section>
        </div>
        <div className="document-viewer">
          <object
            className="pdf-preview"
            data={artwork.pdf}
            type="application/pdf"
            aria-label={`Previzualizare PDF: ${artwork.title}`}
          >
            <p>
              Acest browser nu poate afișa previzualizarea.{" "}
              <a href={artwork.pdf} target="_blank" rel="noopener noreferrer">
                Deschide documentul PDF original (filă nouă)
              </a>
              .
            </p>
          </object>
        </div>
      </div>
    </main>
  );
}
