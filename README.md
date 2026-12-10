# DartMark

Internal project name. The public identity is **TETELU — Dragoș Mușat**. This
repository is independent of Outwhere. The website is entirely static; the
artwork manager is a separate local authoring utility.

## Commands and requirements

Use Node.js **26.x** (verified locally with 26.11.1 / npm 11.20.0). Restore the
committed dependency versions with `npm ci`; no environment variables, accounts
or external font/image services are required. Next.js 16.4.6, React 19.3.0,
Tailwind CSS 4.3.3 and the existing lockfile/dependencies are retained.

| Command | Purpose | Address/output |
| --- | --- | --- |
| `npm run dev` | Next.js development with data validation | http://localhost:3001 |
| `npm run artworks:manage` | Local artwork authoring | http://127.0.0.1:3002 |
| `npm run build` | Validate, prerender and audit the complete static website | `out/` |
| `npm run preview` | Read-only static production preview | http://localhost:3003 |
| `npm start` | Alias for the static production preview | http://localhost:3003 |

Stop each server with Ctrl+C in its terminal. The preview needs a successful
build first. It serves only `out/`, without a running Next.js application server.
Development, authoring and preview use different ports.

## Static production export — Milestone 4.3

`next.config.ts` uses `output: "export"` and `trailingSlash: true`. Each permanent
artwork route is emitted as `out/artworks/<slug>/index.html`, using the existing
`generateStaticParams()`. `dynamicParams = false` and `notFound()` guard unknown
artworks. Cache Components and Partial Prefetching remain disabled to preserve
the installed version's route compatibility.

The build recreates `out/`; deleted pages and obsolete public assets disappear
from the next successful export. Do not copy a new export over an old hosted
directory without removing stale destination files. Deploy the complete current
`out/` contents, including `_next/` and Next.js `.txt` navigation payloads.
A conventional static host needs directory indexes, trailing-slash handling,
correct MIME types and `404.html` with HTTP status 404. Do not use a blanket
homepage/SPA fallback for missing paths. URL queries must remain available to
the browser. The site assumes hosting at the domain root.

PDFs and thumbnails are copied from `public/`; production builds never invoke
Swift, PDFKit or a thumbnail renderer. macOS tools are needed only when locally
importing/replacing PDFs or manually creating thumbnails. Public pages use
local assets and system fonts. The native PDF pane varies by browser; the
prominent original-PDF link remains available independently.

The `postbuild` audit checks the actual output for private/development paths,
symlinks, missing artwork routes/assets, stale artwork route directories,
Romanian document language, and byte-for-byte copies of public assets. It
reports total file size, PDF size and image size. Rerun it with
`npm run check:export`. Keep private files out of `public/`: everything there is
intended for publication. The manager, its backups, source files, credentials,
Git metadata and node modules are not exported. `out/`, `.next/`, manager working
files and `node_modules/` are ignored by Git.

### Rebuild and preview

After changing artworks through the manager, editing JSON/content, updating
branding or replacing a public asset:

```bash
npm run build
npm run preview
```

Open http://localhost:3003. Refresh an artwork's direct URL, use pagination,
visit a detail page and return to the catalogue, and open the original PDF.
Editing source or using the manager does not update an existing export until
another build succeeds. The manager does not build, commit or publish.
Use HTTP preview rather than opening exported HTML via `file://`.

For optional future iPhone testing on the same local Wi-Fi network:

```bash
npm run preview -- --lan
```

Open `http://<Mac-local-network-IP>:3003` on the phone. This explicitly binds the
preview to `0.0.0.0`; the default binds only to `127.0.0.1`. Only the generated
website is exposed; the manager stays loopback-only. Stop LAN preview after
testing. No router, firewall or network settings are changed by the script.

The built-in Node preview supports directory indexes, query URLs, GET/HEAD,
correct asset MIME types, single/suffix PDF byte ranges (206/416), custom 404
responses, path containment and no directory listing. It is a local preview,
not a production hosting service.

### Future Vercel settings

For an explicitly static deployment from this repository, use the following
settings when deployment is authorized:

| Setting | Recommended value |
| --- | --- |
| Framework preset | **Other** (deliberately serve the exported directory) |
| Root directory | Repository root (`.`) |
| Node.js version | **26.x** |
| Install command | `npm ci` |
| Build command | `npm run build` |
| Output directory | `out` |
| Environment variables | None required |

Commit all source changes and required `public/` assets before deploying.
Do not commit build output or local recovery files. No `vercel.json` is needed;
the same output can be served on a VPS or another static host. Nothing has been
connected, published or configured externally.

These recommendations apply Vercel's documented build/output overrides and
supported Node.js versions:
- https://vercel.com/docs/builds/configure-a-build
- https://vercel.com/docs/functions/runtimes/node-js/node-js-versions

## Catalogue and pagination

The catalogue reads `data/artworks.json` in file order. Reusable cards link to
one static route template per artwork, with Romanian title/description metadata,
PDF preview, original-PDF access and catalogue navigation. The homepage loads
only thumbnails, never full PDFs. Missing optional thumbnails show a neutral
Romanian placeholder.

Lightweight client components isolate the paginated grid and stateful return
link. Supported page sizes are **12, 24, 48 and 96**, with 12 by default.
First/previous/numbered/next/last controls use a bounded page window; unnecessary
navigation is hidden for a single page or empty catalogue, while the selector
and total remain visible. Empty catalogues show `0 din 0 lucrări` and
`Pagina 0 din 0`.

State lives in URL queries, for example `/?page=2&pageSize=24`. Page-size changes
reset to page 1. Page changes scroll/focus the catalogue, and browser Back/Forward
restore URL state. Artwork links carry the same query to the detail page's
**Înapoi la catalog** link. Direct artwork URLs without queries return to the
default catalogue. Invalid/repeated parameters normalize without adding history;
out-of-range pages clamp to the current last page after catalogue changes.

Both `useSearchParams` components remain inside Suspense boundaries, compatible
with static export. History API updates avoid server requirements. Only the
selected slice is rendered, artwork prefetching is disabled, and the initial
fallback includes no artwork images. The catalogue requires JavaScript; the
small JSON catalogue's text/data is still supplied to the browser. There is no
server pagination, database, authentication or public administration route.

## Local artwork manager — Milestone 4.2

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
   Choose **Disponibil** or **Indisponibil** in the availability selector. New
   artworks default to Disponibil; either state may be selected before saving.
   Leave the PDF field empty to keep the current document. Availability-only
   edits do not render or replace thumbnails. IDs, permanent slugs
   and catalogue order are preserved.
3. **Replace:** while editing, choose another PDF. Its thumbnail is regenerated
   automatically; the artwork URL remains unchanged.
4. **Delete:** select **Șterge** and explicitly accept the confirmation. Assets
   still referenced by another record are retained. Other obsolete assets are
   moved into the local recovery directory rather than permanently deleted.
5. **Preview:** use the public site separately with `npm run dev` on port 3001.
   Refresh it after changes; restart dev if needed. For a production preview,
   run `npm run build`, then `npm run preview` on port 3003. The manager does not rebuild,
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

### PDF thumbnails on the homepage

Artwork records can have PNG thumbnails generated from the first PDF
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

### Branding configuration

Edit `lib/site-branding.ts` to populate `title`, `logoSrc` and `logoAlt`.
The title is TETELU; logo fields remain empty. The shared `components/Header.tsx` renders the title only, without an empty logo slot. The branding links back to the catalogue.

Place a web-compatible logo asset in `public/` and use its local URL as `logoSrc`,
for example `/images/logo.svg`. Use SVG, PNG or WebP; convert a supplied PDF to an
appropriate web image before adding it. Logo rendering is unoptimized, so it
does not require a runtime image service. The catalogue heading remains Catalog de artă; page metadata uses the final identity.

## Data and assets

- `data/artworks.json`: central records, in display order.
- `lib/artworks.ts`: artwork type, list access and slug lookup.
- `components/ArtworkCard.tsx`: one keyboard-accessible link per card.
- `app/artworks/[slug]/page.tsx`: shared detail page and route generation.
- `app/not-found.tsx`: minimal missing-page UI and return link.
- `public/pdfs/`: original documents, served at `/pdfs/<filename>.pdf`.
- `public/images/`: optional thumbnails; create this folder when needed.
- `scripts/validate-artworks.mjs`: development/build-time data and asset checks.

Required record fields: `id`, `slug`, `title`, `description`, `pdf`, `available`.
`available` is a boolean, never a string. All 14 current artworks start as `true`.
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
needed.

## Verification

```bash
npm run lint
npm run typecheck
npm run validate:data
npm run test:pagination
npm run test:preview
npm run build
npm run check:export
git diff --check
```

`test:pagination` covers totals 0, 1, 24, 25, 96, 97 and 137, all page sizes,
invalid queries, clamping and bounded page numbers. `test:preview` uses disposable
fixtures under the ignored manager directory and actual loopback HTTP requests
to check static routes, MIME types, queries, HEAD, PDF ranges, 404s, method
restrictions and path/symlink containment. `test:manager` additionally requires
the documented macOS authoring prerequisites.

For browser verification, build and preview, then check catalogue/detail links,
direct artwork URLs and refreshes, all page controls, page-size reset, browser
Back/Forward and the explicit return link. Check desktop/mobile widths, keyboard
focus, loaded thumbnails, PDF access and an unknown route's custom 404/status.
Native PDF viewing should also be checked in Safari and on an actual iPhone.

Milestone 4.3 verification passed lint, TypeScript, data/PDF validation,
pagination/preview/manager tests, Git whitespace checks and production export.
A fresh `npm ci` installation and build succeeded in a disposable copy without
the manager or Swift renderer. Exact-case local imports, tracked source assets,
Linux native lockfile packages, and absence of public localhost/environment
requirements were checked. No Linux runtime/container is available here, so an
actual clean Linux execution remains unverified.

A temporary fifteenth artwork was created, edited, given a replacement PDF and
deleted through the manager's transaction code, with a successful build after
each stage. Generated PNG signatures, permanent IDs/slugs, changed HTML and
removal of superseded assets/deleted pages were verified. The original catalogue
was restored byte-for-byte; test assets/recovery copies were removed. Leftover,
unreferenced pagination test images from the preceding milestone were also
removed after a file-copy timeout. The final export contains **124 files,
21,338,593 bytes (20.35 MiB)**, including **5,527,613 bytes of PDFs** and
**14,745,169 bytes of images**. These sizes change with content/build output.

Actual static-preview browser/HTTP checks covered all artwork routes, direct
URLs, refresh, query normalization, all page-size/navigation controls, keyboard
activation, Back/Forward, the detail return link, thumbnails, PDF bytes/ranges,
custom 404s and inaccessible management/private paths. Desktop and mobile views
retained the existing design with no observed horizontal overflow. Valid page
navigation produced no browser console errors. The test browser's native PDF
pane remained blank; PDF HTTP access passed, while native Safari/iPhone viewing
still needs a device check. The manager regression test was updated to use the
current catalogue's PDFs rather than removed original sample filenames.

Production export was completed in Milestone 4.3. Publication and infrastructure
changes require explicit authorization; there are no automatic commits or pushes.

## Final branding and artwork content — Milestone 4.7

The shared header displays TETELU on the left and the reservation email on the
right, using the existing page margins, font and secondary text colour. Mobile
layouts wrap naturally. Optional local logo configuration remains supported;
no logo slot is rendered while `logoSrc` is empty.

The 14 final titles/descriptions are matched through the original L-number
identifiers/slugs and unchanged asset associations. IDs, slugs, order, PDFs and
thumbnails are preserved. Catalogue counts use `14 Lucrări`, `1 Lucrare` or
`0 Lucrări`. Each card and detail page shows a small green/red dot plus
Disponibil/Indisponibil text; availability never prevents viewing documents.

`Artwork.available` and the shared validator require a boolean. The manager
selector submits a boolean. Omitted availability defaults to true for creation
and preserves the current value for edits, while malformed values are rejected.
Manager tests cover both states, default creation, invalid values, persistence,
and availability-only edits with a renderer that must never be called.

Native Next.js metadata uses the final homepage title and description. Artwork
metadata omits only the leading display sequence number and appends `| TETELU`.
Descriptions come from the corresponding records. The verified bare-domain
redirect resolves to **https://www.tetelu.ro/**; that origin is used in
`metadataBase`, with a separate canonical path per page and no pagination query.
Public artwork/home pages have no noindex directive; missing-page behaviour is
left to Next.js. The Romanian document language remains `ro`.

`app/icon.svg` and the 16/32/48px `app/favicon.ico` provide a local black T on
white, using a simple sans-serif outline. Native file conventions add the icon
metadata and export both files. No runtime font service, image generation,
tracking, extra packages or SEO library is required.

Rebuild and review with `npm run build` then `npm run preview`. Changes remain
local until explicitly committed and published in a separate step. Domain,
DNS, Vercel and security settings are not changed by this milestone.

Milestone 4.7 verification passed lint, TypeScript, data validation, manager,
pagination and static preview tests, production builds, export audit and Git
whitespace checks. Generated HTML was checked for every artwork's title,
description, canonical, availability and PDF association, plus homepage metadata,
indexability, `lang="ro"` and native favicon links/assets. All original PDF and
thumbnail bytes, identifiers, URLs and record order were preserved.

Local static-preview browser checks confirmed header margins and mailto target,
mobile stacking/no overlap at 320/375/768px, both coloured dots with text,
manager availability-only editing, persistence after builds, pagination, direct
artwork refresh and catalogue return/Back/Forward state. All 14 records were
restored to Disponibil, and temporary availability recovery copies were removed.
All artwork/asset/favicon HTTP requests and PDF byte ranges passed. Public and
manager browser console checks returned no errors. Native PDF rendering still
varies by browser; actual Safari/iPhone viewing was not verified in this run.

The first TypeScript run encountered old duplicate generated `.next` type files;
those ignored duplicates were removed. The favicon was corrected to RGBA after
Next.js rejected RGB ICO data. Final checks passed with both issues resolved.
No dependencies, production configuration, security headers, DNS or hosting
settings were changed, and no commit, push or deployment was performed.
