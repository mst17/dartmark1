# DartMark

Internal project name. The public placeholder is **Artwork Catalogue**.
This repository is independent of Outwhere.

## Milestone 2.0

The catalogue reads `data/artworks.json` in file order. Each reusable artwork
card links to `/artworks/<slug>/`. One route template generates all artwork
pages, including title/description metadata, catalogue navigation, a native PDF
preview and a separate original-PDF link that opens in a new tab.

The homepage never embeds or loads full PDFs. An omitted thumbnail shows a
neutral placeholder. Supplied thumbnails are served locally with unoptimized
Next.js Image, without an image optimization server. No custom Client Components,
external requests, databases or extra packages are used.

## Local development

Use the existing installation, or run `npm ci` to restore it from
`package-lock.json`. Then:

```bash
npm run dev
```

Open http://localhost:3001. Stop the server with Ctrl+C. Data validation runs
before the development server and before production builds.

## Checks

```bash
npm run lint
npm run typecheck
npm run validate:data
npm run build
```

Next.js 16.4.6, React 19.3.0, Tailwind CSS 4.3.3 and TypeScript 5.9.3
are retained (Node 26.11.1 / npm 11.20.0). The lockfile is unchanged.
Fonts use the local system font stack; no accounts or environment variables
are needed.

`npm run build` currently produces the normal Next.js build in `.next/`.
`npm start` serves that build on port 3001, after stopping the dev server.
Static export configuration and verification remain scheduled for Milestone 4.0.
Routes already use `generateStaticParams()`, trailing slashes and
`dynamicParams = false`. Cache Components and Partial Prefetching are disabled
because the installed Next.js version does not support `dynamicParams` with
Cache Components. Unknown artwork slugs have no generated route; `notFound()`
also guards both the page and metadata functions.

Never commit `.next/`, `out/` or `node_modules/`.

## Data and assets

- `data/artworks.json`: central records, in display order.
- `lib/artworks.ts`: artwork type, list access and slug lookup.
- `components/ArtworkCard.tsx`: one keyboard-accessible link per card.
- `app/artworks/[slug]/page.tsx`: shared detail page and route generation.
- `app/not-found.tsx`: minimal missing-page UI and return link.
- `public/pdfs/`: original documents, served at `/pdfs/<filename>.pdf`.
- `public/images/`: optional thumbnails; create this folder when needed.
- `scripts/validate-artworks.mjs`: development/build-time data and asset checks.

Required record fields: `id`, `slug`, `title`, `description`, `pdf`.
`thumbnail` is optional: omit the field when there is no image, rather than
supplying null, an empty string or a nonexistent path. IDs and slugs must be
unique. Slugs use lowercase letters/digits separated by hyphens; keep published
slugs stable to preserve URLs.

PDF paths start with `/pdfs/`; thumbnail paths start with `/images/`. Use
letters, numbers, underscores and hyphens in file/directory names, with a normal
file extension. Remote URLs, query strings and traversal paths are rejected.
Supported thumbnail formats: PNG, JPG/JPEG, WebP, AVIF, SVG and GIF.

The validator rejects missing required fields, duplicate identifiers, invalid
slugs/paths and missing/empty assets. It checks PDF headers and end markers;
this is a basic signature check, not a complete PDF parser. A provided thumbnail
path must resolve to a file; the placeholder handles the omitted field. Missing
or corrupt image files should be corrected before building.

To add an artwork, add its PDF (and optional thumbnail), append a JSON record
with a new ID/slug, validate and rebuild. No component or route changes are
needed. Sample PDFs are fictional original geometric illustrations.

## Verification status

The user verified the Milestone 1.0 production build, dev server and local
browser access independently.

For Milestone 2.0:

- ESLint, TypeScript, data/asset validation and Git whitespace checks passed.
- Isolated server-render checks exercised the real page/card components,
  catalogue order, links, metadata, PDF fallback markup, missing thumbnails,
  unknown-slug `notFound()` exceptions and custom 404 markup.
- A temporary fourth JSON record, copied sample PDF and SVG thumbnail produced
  a fourth card, `generateStaticParams()` entry, detail-page render and metadata
  without component changes. Temporary records, assets and check harnesses were
  removed; the original JSON and PDFs are unchanged.
- Negative validation checks rejected duplicate IDs/slugs, missing titles,
  invalid slugs, remote/traversal paths, missing assets, invalid/empty PDFs and
  missing/empty thumbnail paths.
- The production build was attempted once and blocked by socket permissions
  (`EPERM`) in Turbopack's CSS worker. Dev startup was attempted once and also
  blocked from binding port 3001. No workarounds were attempted.

Isolated rendering does not verify Next.js prerender output, HTTP responses,
client navigation, native PDF behaviour or responsive browser layout. Those
checks remain pending locally for this milestone.

## Local browser verification

1. Run the checks above, then `npm run dev`.
2. Open http://localhost:3001 and confirm the three records remain in JSON order,
   with placeholders and a PDF availability label.
3. Tab to each card and press Enter. Confirm its title, full description and
   PDF link on the matching page. Use Back to catalogue and browser Back/Forward.
4. Open `/artworks/artwork-001/`, `/artworks/artwork-002/` and
   `/artworks/artwork-003/` directly, and refresh each page. Check its tab title.
5. Open every original PDF link. A native preview may vary in Safari/mobile;
   the separate link must work regardless of preview support.
6. Visit `/artworks/unknown-artwork/` and `/unknown-page/`; confirm the missing-page
   UI and a 404 response in the browser's network inspector.
7. Check 320, 375, 390, 768px and desktop widths for readable text, visible focus
   outlines and no horizontal overflow. Check Safari/mobile PDF access.
8. For production verification, stop dev, run `npm run build` then `npm start`,
   and repeat direct URL/refresh/404 checks.

## Next milestones

3.0: visual design and responsive refinement after review and website inspiration.

4.0: full artwork management documentation, static export and VPS/Nginx instructions.
Publishing requires explicit approval. Review each milestone before continuing;
no automatic commits or pushes.
