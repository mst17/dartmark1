import { readFileSync, realpathSync, statSync } from "node:fs";
import { dirname, extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function fail(message) {
  throw new Error(`Artwork data: ${message}`);
}

function validateAsset(value, folder, extensions, label, publicRoot, assetOverrides) {
  // A deliberately simple URL format keeps paths portable on static hosting.
  if (
    typeof value !== "string" ||
    !new RegExp(`^/${folder}/[a-zA-Z0-9_-]+(?:/[a-zA-Z0-9_-]+)*\\.[a-zA-Z0-9]+$`).test(value) ||
    !extensions.includes(extname(value).toLowerCase())
  ) {
    fail(`${label} must be a local /${folder}/ path with a supported extension`);
  }

  const staged = assetOverrides.get(value);
  const path = staged || resolve(publicRoot, `.${value}`);
  let actual;
  try {
    actual = realpathSync(path);
  } catch (error) {
    fail(`${label} is missing or unreadable (${value}): ${error.message}`);
  }
  if (!staged && !actual.startsWith(publicRoot + sep)) {
    fail(`${label} must remain inside public/: ${value}`);
  }
  const stat = statSync(actual);
  if (!stat.isFile() || stat.size === 0) {
    fail(`${label} must reference a non-empty file: ${value}`);
  }
  return actual;
}

export function validateCatalogue(records, { projectRoot = root, assetOverrides = new Map() } = {}) {
  const publicRoot = realpathSync(resolve(projectRoot, "public"));
  if (!Array.isArray(records)) fail("expected an array of artwork records");

  const ids = new Set();
  const slugs = new Set();
  for (const [index, artwork] of records.entries()) {
    const label = `record ${index + 1}`;
    if (!artwork || typeof artwork !== "object" || Array.isArray(artwork)) {
      fail(`${label} must be an object`);
    }
    for (const field of ["id", "slug", "title", "description", "pdf"]) {
      if (typeof artwork[field] !== "string" || !artwork[field].trim()) {
        fail(`${label}: ${field} must be a non-empty string`);
      }
    }
    if (typeof artwork.available !== "boolean") {
      fail(`${label}: available must be a boolean`);
    }
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(artwork.slug)) {
      fail(`${label}: slug must contain lowercase words or digits separated by hyphens`);
    }
    if (ids.has(artwork.id)) fail(`duplicate id: ${artwork.id}`);
    if (slugs.has(artwork.slug)) fail(`duplicate slug: ${artwork.slug}`);
    ids.add(artwork.id);
    slugs.add(artwork.slug);

    const pdfPath = validateAsset(artwork.pdf, "pdfs", [".pdf"], `${label}: pdf`, publicRoot, assetOverrides);
    const pdf = readFileSync(pdfPath);
    if (
      !/^%PDF-(?:1\.[0-7]|2\.0)$/.test(pdf.subarray(0, 8).toString("ascii")) ||
      !pdf.subarray(-1024).toString("ascii").includes("%%EOF")
    ) {
      fail(`${label}: pdf is missing a PDF header or end marker`);
    }
    if (artwork.thumbnail !== undefined) {
      validateAsset(
        artwork.thumbnail,
        "images",
        [".png", ".jpg", ".jpeg", ".webp", ".avif", ".svg", ".gif"],
        `${label}: thumbnail`, publicRoot, assetOverrides,
      );
    }
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const records = JSON.parse(readFileSync(resolve(root, "data/artworks.json"), "utf8"));
  validateCatalogue(records);
  console.log(`Validated ${records.length} artwork records, unique IDs/slugs and local assets (including basic PDF signatures).`);
}
