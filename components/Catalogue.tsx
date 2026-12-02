"use client";

import { useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import ArtworkCard from "@/components/ArtworkCard";
import type { Artwork } from "@/lib/artworks";
import { getPagination, pageNumbers, PAGE_SIZES, paginationQuery, type PageSize } from "@/lib/pagination";

export default function Catalogue({ artworks }: { artworks: readonly Artwork[] }) {
  const searchParams = useSearchParams();
  const query = searchParams.toString();
  const { page, pageSize, pageCount, offset, start, end } = getPagination(searchParams, artworks.length);
  const previous = useRef<string | null>(null);

  useEffect(() => {
    const restoration = window.history.scrollRestoration;
    window.history.scrollRestoration = "manual";
    return () => { window.history.scrollRestoration = restoration; };
  }, []);

  useEffect(() => {
    // Replace invalid or obsolete parameters without adding a history entry.
    const normalized = new URLSearchParams(query);
    if (normalized.has("page") || normalized.has("pageSize")) {
      normalized.set("page", String(page));
      normalized.set("pageSize", String(pageSize));
      if (normalized.toString() !== query) window.history.replaceState(null, "", `/?${normalized}`);
    }
    const current = `${page}:${pageSize}`;
    if (previous.current !== null && previous.current !== current) {
      const main = document.getElementById("main-content");
      main?.scrollIntoView({ block: "start", behavior: "instant" });
      main?.focus({ preventScroll: true });
    }
    previous.current = current;
  }, [query, page, pageSize]);

  function navigate(nextPage: number, nextSize: PageSize = pageSize) {
    const params = new URLSearchParams(query);
    params.set("page", String(nextPage));
    params.set("pageSize", String(nextSize));
    window.history.pushState(null, "", `/?${params}`);
  }

  function pageButton(number: number, label: string, text: string, disabled: boolean) {
    return (
      <button type="button" aria-label={label} aria-controls="artwork-grid" disabled={disabled} onClick={() => navigate(number)}>
        <span aria-hidden="true">{text}</span>
      </button>
    );
  }

  return (
    <>
      {artworks.length === 0 && <p className="catalogue-empty">Catalogul nu conține lucrări.</p>}
      <ul id="artwork-grid" className="artwork-list" aria-label="Lucrări de artă">
        {artworks.slice(offset, offset + pageSize).map(artwork => (
          <li key={artwork.id}>
            <ArtworkCard artwork={artwork} catalogueQuery={paginationQuery(page, pageSize)} />
          </li>
        ))}
      </ul>
      <section className="catalogue-pagination" aria-label="Paginarea catalogului">
        <div className="pagination-summary">
          <div className="page-size-label">
            <label htmlFor="page-size">Lucrări pe pagină</label>
            <select id="page-size" value={pageSize} aria-controls="artwork-grid" onChange={event => navigate(1, Number(event.target.value) as PageSize)}>
              {PAGE_SIZES.map(size => <option key={size} value={size}>{size}</option>)}
            </select>
          </div>
          <div className="pagination-count" role="status" aria-live="polite" aria-atomic="true">
            <p>{artworks.length ? `${start}–${end}` : "0"} din {artworks.length} {artworks.length === 1 ? "lucrare" : "lucrări"}</p>
            <p>Pagina {pageCount ? page : 0} din {pageCount}</p>
          </div>
        </div>
        {pageCount > 1 && (
          <nav className="pagination-navigation" aria-label="Navigare între paginile catalogului">
            <div className="pagination-direction">
              {pageButton(1, "Prima pagină", "«", page === 1)}
              {pageButton(page - 1, "Pagina precedentă", "‹", page === 1)}
            </div>
            <div className="pagination-pages">
              {pageNumbers(page, pageCount).map((number, index) => number === "ellipsis" ? (
                <span key={`ellipsis-${index}`} className="pagination-ellipsis" aria-hidden="true">…</span>
              ) : (
                <button key={number} type="button" aria-label={`Pagina ${number}`} aria-current={page === number ? "page" : undefined} aria-controls="artwork-grid" onClick={() => navigate(number)}>
                  {number}
                </button>
              ))}
            </div>
            <div className="pagination-direction">
              {pageButton(page + 1, "Pagina următoare", "›", page === pageCount)}
              {pageButton(pageCount, "Ultima pagină", "»", page === pageCount)}
            </div>
          </nav>
        )}
      </section>
    </>
  );
}
