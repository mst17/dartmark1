# DartMark

Internal project name. The public placeholder is **Artwork Catalogue**.
This repository is independent of Outwhere.

## Milestone 1.0

A minimal Server Component homepage reads three fictional sample records from
`data/artworks.json` through the typed module `lib/artworks.ts`. Each record has
a valid local PDF under `public/pdfs/`. The optional `thumbnail` field may be
omitted; previews and individual artwork pages will follow in Milestone 2.0.

## Local development

Use the existing installation, or run `npm ci` to restore it from
`package-lock.json`. Then:

```bash
npm run dev
```

Open http://localhost:3001. Stop the server with Ctrl+C.

## Checks

```bash
npm run lint
npm run typecheck
npm run build
```

Next.js 16.4.6, React 19.3.0, Tailwind CSS 4.3.3 and TypeScript 5.9.3
were verified for the foundation milestone (Node 26.11.1 / npm 11.20.0).
No additional packages, environment variables, accounts or external services
are needed. Fonts use the local system font stack.

`npm run build` currently produces the normal Next.js build in `.next/`.
`npm start` serves that build on port 3001, after stopping the dev server.
Static export configuration and verification are scheduled for Milestone 4.0;
the foundation uses only local data and assets to stay compatible with that goal.
Never commit `.next/`, `out/` or `node_modules/`.

## Foundation verification

ESLint, TypeScript, data integrity and native PDF parsing/rendering checks passed.
In the restricted agent environment, both `npm run build` (Turbopack CSS worker)
and `npm run dev` were blocked by socket binding permissions (`EPERM`).
Build success, HTTP/PDF links and browser layout still require local verification
using the commands above. No dependency or bundler changes were made to bypass
that environment limitation.

## Source layout

- `app/`: homepage, document layout and basic styles.
- `data/artworks.json`: central artwork records; IDs and slugs must be unique.
- `lib/artworks.ts`: artwork type and simple data access.
- `public/pdfs/`: original PDF documents, served at `/pdfs/<filename>.pdf`.

No full PDF is embedded on the homepage. Sample PDFs contain original geometric
illustrations and are labelled fictional. Their slugs are reserved for later
individual pages; those routes are not implemented yet.

## Next milestones

2.0: reusable artwork cards, individual static artwork routes, PDF previews and
fallbacks, navigation and missing-artwork handling.

3.0: reviewed visual design and responsive browser checks.

4.0: artwork management documentation, static export and VPS/Nginx instructions.
Publishing requires explicit approval. Review each milestone before continuing;
commits and pushes are performed manually through GitHub Desktop.
