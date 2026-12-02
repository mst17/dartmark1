# DartMark

Internal project name. The public placeholder is **Catalog de artă**.
This repository is independent of Outwhere.

## Current functionality

The catalogue reads `data/artworks.json` in file order. Each reusable artwork
card links to `/artworks/<slug>/`. One route template generates all artwork
pages, including title/description metadata, catalogue navigation, a native PDF
preview and a separate original-PDF link that opens in a new tab.

The homepage never embeds or loads full PDFs. An omitted thumbnail shows a
neutral placeholder. Supplied thumbnails are served locally with unoptimized
Next.js Image, without an image optimization server. No custom Client Components,
external requests, databases or extra packages are used.

## Catalogue pagination — Milestone 4.2.1

The public catalogue uses client-side pagination with **12, 24, 48 or 96**
artworks per page (12 by default). The selector, visible range and total count
remain available for a single page or an empty catalogue. First, previous,
numbered, next and last controls appear only when there is more than one page.
Numbered controls use a bounded window with ellipses for longer catalogues.

Pagination is stored in URL parameters, for example `/?page=2&pageSize=24`.
Changing page size starts at page 1. Page changes move focus and scroll to the
catalogue's main content; browser Back/Forward also follow URL state. Artwork
links carry the two parameters, and the detail page's **Înapoi la catalog** link
returns to that page and size. Direct artwork URLs without these parameters
return to the default catalogue. No session storage or global preference is used.

Invalid, repeated, negative or unsupported parameters are normalized without
adding history entries. Out-of-range pages clamp to the current last page after
a catalogue change. Empty catalogues show `0 din 0 lucrări`, `Pagina 0 din 0`
and the page-size selector, with no navigation buttons.

`components/Catalogue.tsx` contains the interactive grid/controls;
`components/CatalogueBackLink.tsx` handles the stateful return link. Page templates,
metadata, PDF previews and the local artwork manager keep their existing roles.
Both query-reading components are enclosed by Suspense boundaries, as required
for prerendering with the installed Next.js version. Native History API updates
integrate with `useSearchParams` without fetching a new server-rendered page.

Only the selected slice of cards is rendered. The initial prerendered fallback
contains no artwork images, preventing an incorrect default page's thumbnails
from loading before a direct query URL hydrates. Artwork link prefetching is
disabled. Other pages' thumbnails/PDFs are not embedded; all catalogue text/data
is still sent to the browser, as expected for this small local JSON catalogue.
The paginated grid requires JavaScript. No server pagination, extra packages,
backend routes or export configuration were added.

Run the pagination logic checks with:

```bash
npm run test:pagination
```

These cover catalogue sizes 0, 1, 24, 25, 96, 97 and 137 with all supported
page sizes, invalid/duplicate parameters, shrinking totals and page-window
boundaries. Browser verification uses temporary records and assets, preserving
the working catalogue and its uncommitted artwork changes.

Milestone verification passed with temporary **0, 1, 24, 25, 96, 97 and 137**
record catalogues, including production builds and browser checks at each size.
Checks covered all page-size options, first/previous/numbered/next/last controls,
disabled boundaries, one-item last pages, size-reset behaviour, empty/single-page
controls, URL normalization, direct URLs, refreshes, keyboard activation and
Back/Forward navigation. Artwork visits and both browser Back and the explicit
return link retained page and size. Restoring the smaller working catalogue
also checks that a formerly valid later page clamps to its new last page.
No horizontal overflow was found at 320, 375, 390, 768 or 1280px; representative
mobile and desktop pagination layouts and focus outlines were visually inspected.

All temporary fixture records and images were removed, and the original
10-record working JSON was restored byte-for-byte, including the user's existing
uncommitted changes. Lint, TypeScript, data validation and production builds
passed. The development server encountered an environment FSEvent watcher
restriction; browser verification used `npm start` after production builds
without changing bundlers or configuration. Static export remains Milestone 4.3.

## Local artwork manager — Milestone 4.1

From the project directory, run:

```bash
npm run artworks:manage
```

Open **http://127.0.0.1:3002** (or http://localhost:3002) in Safari or another
browser. Stop it with Ctrl+C in that terminal. It is an independent Node.js
utility under `tools/artwork-manager/`, not a Next.js route. Its interface,
server, working files and recovery copies are not public assets and are not
included in the site's static output. Do not run this utility on a public server.
No additional npm dependencies are required.

### Requirements

The manager uses the same Node installation as the project. PDF imports and
replacements additionally require **macOS, PDFKit/AppKit and Apple's Swift
command-line tools**. The manager checks `/usr/bin/xcrun --find swift` and runs
the existing Swift renderer in prerequisite-check mode at startup. The status
appears above the form; the first compilation may take up to two minutes.
The local Swift module cache is retained to make later runs faster.

If the tools are missing, install Apple's Command Line Tools yourself with
`xcode-select --install`, complete the Apple installation, and restart the
manager. SDK/compiler problems are logged in the terminal; use a compatible
Apple toolchain. The manager never installs software. If rendering is unavailable,
text edits and deletions still work; imports/replacements are rejected with a
Romanian explanation and leave existing data intact.

### Using the interface

1. **Add:** enter a title and description, choose a PDF from any folder on your
   computer, then select **Salvează lucrarea**. The utility copies the PDF into
   `public/pdfs/`, renders its first page into `public/images/` and adds the JSON
   record. No manual filename, slug, ID or thumbnail entry is needed.
2. **Edit:** select **Editează** on an existing record. Change its text and save.
   Leave the PDF field empty to keep the current document. IDs, permanent slugs
   and catalogue order are preserved.
3. **Replace:** while editing, choose another PDF. Its thumbnail is regenerated
   automatically; the artwork URL remains unchanged.
4. **Delete:** select **Șterge** and explicitly accept the confirmation. Assets
   still referenced by another record are retained. Other obsolete assets are
   moved into the local recovery directory rather than permanently deleted.
5. **Preview:** use the public site separately with `npm run dev` on port 3001.
   Refresh it after changes; restart dev if needed. For a production preview,
   stop dev, run `npm run build`, then `npm start`. The manager does not rebuild,
   publish, commit or push anything automatically.

Titles and descriptions are required (maximum 200 and 10,000 characters).
Uploads are limited to **20 MiB per PDF**. Input filenames are never used as
destination paths: generated UUID filenames avoid overwriting existing files,
even when two selected documents have the same name. PDF signatures and actual
PDFKit readability/page rendering are checked; corrupted, empty or unreadable
documents are rejected. The complete catalogue uses the shared existing validator.

### Save safety and local recovery

Changes are serialized and protected by a filesystem lock. A catalogue version
check rejects stale forms instead of silently overwriting another tab's changes.
New assets are staged outside `public/`; proposed records are validated before
installation. New files are copied exclusively, and the JSON is replaced with
an atomic rename only after validation. Caught thumbnail, validation or commit
failures roll back the new files and preserve the original catalogue.

Ignored working files live under `.artwork-manager/`. Each successful operation
keeps its previous JSON in `.artwork-manager/recovery/<operation-id>/`; assets
removed by replacement/deletion are retained there with their original relative
`pdfs/` or `images/` path. These recovery copies accumulate locally and are not
part of Git or deployment. Review them before removing any that you no longer
need. Restoration is a manual recovery procedure: inspect the snapshot and
restore the affected assets/records, then validate. Do not overwrite newer edits
with an entire older catalogue without reviewing the differences.

An abrupt process kill or power loss can leave a stale lock, staging directory
or unreferenced new files. The catalogue itself is replaced atomically. If the
lock warning persists, stop all manager processes before removing only
`data/.artworks-manager-lock` and relaunching. Inspect abandoned transaction or
unreferenced files against the current JSON before cleaning them up. Avoid
manually editing JSON while a save is in progress; the manager detects edits
before committing, but it cannot coordinate with unrelated external editors.

The server binds exclusively to `127.0.0.1:3002`. Host checks, exact-origin
checks, an in-memory request token, JSON-only mutation requests and restrictive
browser headers protect modification endpoints. No permissive CORS is enabled.
The token is a local cross-origin protection, not an account/authentication
system. Requests can only read assets referenced by the validated catalogue.

### Verification

```bash
npm run test:manager
npm run lint
npm run typecheck
npm run validate:data
npm run build
```

`test:manager` uses disposable fixtures inside the ignored manager directory and
real PDFKit rendering. It checks creation, text edits, replacement, deletion,
stable URLs, duplicate upload names, shared assets, stale versions, invalid
PDFs/paths/JSON/IDs and rollback after rendering, validation and commit failures.
It requires the same macOS thumbnail prerequisites and does not change the live
catalogue.

For this milestone, browser checks also imported a temporary PDF, displayed its
thumbnail, edited its text and deleted it through the confirmation dialog.
A production build and browser check confirmed the imported fourth record
appeared on the public homepage and generated its individual artwork page.
Temporary live records/assets and their recovery copies were removed afterwards;
the original catalogue was restored byte-for-byte. HTTP checks rejected missing
or invalid tokens, cross-origin/cross-site requests, an untrusted Host, malformed
JSON and foreign CORS preflight without modifying data. The listener was verified
as loopback-only. Public layout, routes and dependencies are unchanged.

### PDF thumbnails on the homepage

The three sample records now have PNG thumbnails generated from the first PDF
page. These are ordinary static images: the homepage does not render PDFs or
require a PDF library. Original PDFs and detail-page links are unchanged.

For a new PDF, generate its preview offline on macOS using the system PDFKit
framework and Swift command-line tools:

```bash
swift scripts/generate-pdf-thumbnail.swift public/pdfs/new-artwork.pdf public/images/new-artwork.png
```

Set `"thumbnail": "/images/new-artwork.png"` in that record in
`data/artworks.json`, then validate and rebuild. Run the command again when the
source PDF changes. On other platforms, export page one to PNG using an available
PDF application and use the same JSON field. The generator is a manual authoring
utility, not a build, hosting or runtime dependency. It preserves the full first
page and does not modify the source PDF. Without `thumbnail`, the card deliberately
shows “Imagine indisponibilă”.

## Milestone 3.0 visual design

The rendered [reference catalogue](https://dependentdearta.artmark.ro/ro/categories/arta-decorativa)
and its [Veșmânt detail page](https://dependentdearta.artmark.ro/ro/lot/vesmant-ro-133540)
were inspected before implementation. The design adapts their white background,
charcoal typography, thin dividers, generous spacing, three-column catalogue and
wide-preview/narrow-information detail layout. No reference branding, imagery,
commercial controls or source assets were copied.

Typography uses the locally installed Avenir Next/Avenir family, with Segoe UI
and Arial fallbacks. No fonts are downloaded or bundled. Font appearance can
vary by platform. Cards use square, uncropped image areas; missing thumbnails
retain the Romanian placeholder with a small decorative image outline.

The catalogue displays three columns above 959px, two at 640–959px and one below
640px. Detail information sits beside the native PDF preview on desktop and
above it on tablet/mobile, keeping the direct PDF link early in keyboard and
reading order. The shared header and 404 page use the same spacing and typography.
A keyboard-visible skip link targets the main content on every page.

### Future branding

Edit `lib/site-branding.ts` to populate `title`, `logoSrc` and `logoAlt`.
All three are intentionally empty. The shared `components/Header.tsx` reserves
space for the logo and title without displaying a provisional mark or creating
an empty focusable link. Once configured, the branding links back to the catalogue.

Place a web-compatible logo asset in `public/` and use its local URL as `logoSrc`,
for example `/images/logo.svg`. Use SVG, PNG or WebP; convert a supplied PDF to an
appropriate web image before adding it. Logo rendering is unoptimized, so it
does not require a runtime image service. The page heading and metadata retain
the neutral Romanian catalogue name until public naming is decided.

### Milestone 3.0 verification

- ESLint, TypeScript, data validation, production build and Git whitespace checks
  passed. The build prerendered the homepage, 404 and all three artwork routes.
- The production server ran on port 3001 for browser and HTTP verification.
- Catalogue and detail layouts were checked at 320, 375, 390, 768 and 1280px;
  document width did not exceed the viewport at any tested size. Representative
  desktop, tablet and mobile views were visually inspected.
- Browser checks confirmed card navigation, direct access to all artwork pages,
  an artwork refresh, the return link, custom 404 UI, empty branding slots,
  keyboard card activation, visible focus and skip-to-content behaviour.
- HTTP checks passed for all artwork pages, both unknown-artwork and unknown-page
  404 responses, and all three PDF URLs. PDF responses had the correct content
  type and exactly matched the existing local files. The homepage embeds no PDFs.
- Calculated text contrast exceeds 4.5:1 for normal text, muted text, placeholders
  and PDF button states.
- The automated browser's native PDF pane remained blank and did not expose a
  new tab after clicking the PDF link. The direct links and PDF responses are
  intact, but native preview/new-tab viewing still needs a Safari/mobile check.
  No PDF viewer library or workaround was introduced.

The Romanian artwork data, PDFs, route slugs, metadata, dependencies, lockfile
and Next.js configuration are unchanged in this milestone. No commit or push
was made. Static export configuration remains a later milestone.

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

Review Milestone 4.2.1 before Milestone 4.3 production export.
Static export and hosting configuration have not been changed in this milestone.
Publishing requires explicit approval. Review each milestone before continuing;
no automatic commits or pushes.
