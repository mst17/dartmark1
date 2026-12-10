import { createHash, randomUUID } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { promises as fs, constants } from 'node:fs';
import { resolve, dirname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateCatalogue } from '../../scripts/validate-artworks.mjs';

const exec = promisify(execFile);
export const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
export const MAX_PDF_BYTES = 20 * 1024 * 1024;
export class ManagerError extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
}
const digest = text => createHash('sha256').update(text).digest('hex');

export function createThumbnailGenerator(root = projectRoot) {
  const cache = resolve(root, '.artwork-manager/swift-cache');
  const script = resolve(projectRoot, 'scripts/generate-pdf-thumbnail.swift');
  let swift;
  let ready;
  function check() {
    ready ??= (async () => {
      if (process.platform !== 'darwin') throw new Error('PDFKit requires macOS.');
      await fs.mkdir(resolve(root, '.artwork-manager'), { recursive: true });
      if (await fs.realpath(resolve(root, '.artwork-manager')) !== resolve(root, '.artwork-manager')) throw new Error('Unsafe manager working directory.');
      await fs.mkdir(cache, { recursive: true });
      if (await fs.realpath(cache) !== cache) throw new Error('Unsafe Swift cache directory.');
      swift = (await exec('/usr/bin/xcrun', ['--find', 'swift'], { timeout: 10000 })).stdout.trim();
      await exec(swift, ['-module-cache-path', cache, script, '--check'], { timeout: 120000, maxBuffer: 1024 * 1024 });
    })();
    return ready;
  }
  async function generate(input, output) {
    try { await check(); }
    catch (error) {
      console.error('Thumbnail prerequisite check failed:', error.message);
      throw new ManagerError('Generarea miniaturilor nu este disponibilă. Este necesar macOS cu instrumentele Xcode Command Line Tools și Swift/PDFKit funcționale. Vezi instrucțiunile din README.', 503);
    }
    try {
      await exec(swift, ['-module-cache-path', cache, script, input, output], { timeout: 120000, maxBuffer: 1024 * 1024 });
      const png = await fs.readFile(output);
      if (!png.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) throw new Error('Invalid PNG output.');
    } catch (error) {
      console.error('Thumbnail generation failed:', error.message);
      throw new ManagerError('Miniatura nu a putut fi generată. PDF-ul poate fi deteriorat, protejat prin parolă sau fără pagini. Nicio modificare nu a fost salvată.');
    }
  }
  return { check, generate };
}

export function createStore({ root = projectRoot, generateThumbnail = createThumbnailGenerator(root).generate } = {}) {
  const cataloguePath = resolve(root, 'data/artworks.json');
  const workRoot = resolve(root, '.artwork-manager');
  const publicRoot = resolve(root, 'public');
  let queue = Promise.resolve();

  async function safePath(path, folder) {
    const absolute = resolve(root, path);
    const actual = await fs.realpath(absolute);
    const base = await fs.realpath(resolve(root, folder));
    if (!actual.startsWith(base + sep)) throw new ManagerError('Calea fișierului nu este permisă.');
    return actual;
  }
  async function read() {
    try {
      const text = await fs.readFile(cataloguePath, 'utf8');
      const artworks = JSON.parse(text);
      validateCatalogue(artworks, { projectRoot: root });
      return { text, artworks, version: digest(text) };
    } catch (error) {
      console.error('Catalogue read/validation failed:', error.message);
      throw new ManagerError('Catalogul nu poate fi citit sau nu este valid. Fișierele existente nu au fost modificate. Verifică npm run validate:data.', 409);
    }
  }
  async function asset(url) {
    const { artworks } = await read();
    if (!artworks.some(a => a.pdf === url || a.thumbnail === url)) throw new ManagerError('Fișierul nu a fost găsit.', 404);
    return safePath('public' + url, 'public');
  }
  function mutate(input) {
    const operation = queue.then(() => apply(input));
    queue = operation.catch(() => {});
    return operation;
  }
  async function apply(input) {
    if (!input || !['create','edit','delete'].includes(input.action)) throw new ManagerError('Operațiune necunoscută.');
    // Reject symlinked storage directories before any write.
    for (const folder of ['data', 'public', 'public/pdfs', 'public/images']) {
      await fs.mkdir(resolve(root, folder), { recursive: true });
      const actual = await fs.realpath(resolve(root, folder));
      if (actual !== resolve(root, folder)) throw new ManagerError('Directoarele de stocare nu pot fi legături simbolice.');
    }
    if ((await fs.lstat(cataloguePath)).isSymbolicLink()) throw new ManagerError('Catalogul nu poate fi o legătură simbolică.');
    await fs.mkdir(workRoot, { recursive: true });
    if (await fs.realpath(workRoot) !== workRoot) throw new ManagerError('Directorul de lucru nu poate fi o legătură simbolică.');
    const lockPath = resolve(root, 'data/.artworks-manager-lock');
    let lock;
    try { lock = await fs.open(lockPath, 'wx', 0o600); }
    catch { throw new ManagerError('Catalogul este utilizat de o altă operațiune. Dacă mesajul persistă după o întrerupere, oprește managerul și consultă instrucțiunile de recuperare din README.', 409); }
    const created = [];
    let stage;
    let jsonTemp;
    let committed = false;
    try {
      const before = await read();
      if (input.version !== before.version) throw new ManagerError('Catalogul s-a modificat între timp. Reîncarcă lista înainte de a salva.', 409);
      const index = before.artworks.findIndex(a => a.id === input.id);
      if (input.action !== 'create' && index < 0) throw new ManagerError('Lucrarea nu a fost găsită.', 404);
      if (input.action === 'delete' && input.confirm !== true) throw new ManagerError('Ștergerea trebuie confirmată explicit.');
      if (input.action !== 'delete') {
        if (input.available !== undefined && typeof input.available !== 'boolean') throw new ManagerError('Disponibilitatea trebuie să fie Disponibil sau Indisponibil.');
        if (typeof input.title !== 'string' || !input.title.trim() || input.title.length > 200) throw new ManagerError('Titlul este obligatoriu și poate avea cel mult 200 de caractere.');
        if (typeof input.description !== 'string' || !input.description.trim() || input.description.length > 10000) throw new ManagerError('Descrierea este obligatorie și poate avea cel mult 10.000 de caractere.');
      }
      if (input.action === 'create' && !input.pdf) throw new ManagerError('Selectează un document PDF.');
      const candidate = structuredClone(before.artworks);
      const previous = index < 0 ? undefined : candidate[index];
      const token = randomUUID();
      let record;
      if (input.action === 'create') {
        const stem = input.title.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60).replace(/-$/, '') || 'lucrare';
        record = { id: `artwork-${token}`, slug: `${stem}-${token}`, title: input.title.trim(), description: input.description.trim(), available: input.available ?? true };
        candidate.push(record);
      } else if (input.action === 'delete') candidate.splice(index, 1);
      else {
        record = { ...previous, title: input.title.trim(), description: input.description.trim(), available: input.available ?? previous.available };
        candidate[index] = record;
      }
      stage = await fs.mkdtemp(resolve(workRoot, 'transaction-'));
      const overrides = new Map();
      const newAssets = [];
      if (input.action !== 'delete' && input.pdf) {
        if (typeof input.pdf.name !== 'string' || !/\.pdf$/i.test(input.pdf.name) || /[/\\\0]/.test(input.pdf.name)) throw new ManagerError('Fișierul selectat trebuie să aibă extensia .pdf.');
        const encoded = input.pdf.base64;
        if (typeof encoded !== 'string' || encoded.length > Math.ceil(MAX_PDF_BYTES / 3) * 4 || encoded.length % 4 !== 0 || !/^[A-Za-z0-9+/]*={0,2}$/.test(encoded)) throw new ManagerError('Fișierul PDF nu este valid sau depășește limita de 20 MB.');
        const pdf = Buffer.from(encoded, 'base64');
        if (pdf.toString('base64') !== encoded || !pdf.length || pdf.length > MAX_PDF_BYTES || !/^%PDF-(?:1\.[0-7]|2\.0)$/.test(pdf.subarray(0,8).toString('ascii')) || !pdf.subarray(-1024).toString('ascii').includes('%%EOF')) throw new ManagerError('Fișierul selectat nu este un document PDF valid.');
        const pdfStage = resolve(stage, 'document.pdf');
        const pngStage = resolve(stage, 'thumbnail.png');
        await fs.writeFile(pdfStage, pdf, { flag: 'wx' });
        await generateThumbnail(pdfStage, pngStage);
        record.pdf = `/pdfs/artwork-${token}.pdf`;
        record.thumbnail = `/images/artwork-${token}.png`;
        overrides.set(record.pdf, pdfStage);
        overrides.set(record.thumbnail, pngStage);
        newAssets.push([record.pdf,pdfStage], [record.thumbnail,pngStage]);
      }
      try { validateCatalogue(candidate, { projectRoot: root, assetOverrides: overrides }); }
      catch (error) {
        console.error('Proposed catalogue validation failed:', error.message);
        throw new ManagerError('Catalogul rezultat nu este valid. Nicio modificare nu a fost salvată.');
      }
      // Retain a private recovery copy before committing changes.
      const recoveryRoot = resolve(workRoot, 'recovery');
      await fs.mkdir(recoveryRoot, { recursive: true });
      if (await fs.realpath(recoveryRoot) !== recoveryRoot) throw new ManagerError('Directorul de recuperare nu poate fi o legătură simbolică.');
      const recovery = resolve(recoveryRoot, token);
      await fs.mkdir(recovery);
      await fs.writeFile(resolve(recovery, 'artworks-before.json'), before.text, { flag: 'wx', mode: 0o600 });
      for (const [url, source] of newAssets) {
        const destination = resolve(publicRoot, '.' + url);
        await fs.copyFile(source, destination, constants.COPYFILE_EXCL);
        created.push(destination);
      }
      validateCatalogue(candidate, { projectRoot: root });
      const nextText = JSON.stringify(candidate, null, 2) + '\n';
      jsonTemp = resolve(root, `data/.artworks-manager-${token}.json`);
      await fs.writeFile(jsonTemp, nextText, { flag: 'wx' });
      if (await fs.readFile(cataloguePath, 'utf8') !== before.text) throw new ManagerError('Catalogul a fost modificat din alt program. Reîncarcă lista.', 409);
      await fs.rename(jsonTemp, cataloguePath);
      committed = true;
      const warnings = [];
      // Move only unreferenced assets to recovery; shared assets remain in place.
      for (const url of new Set([previous?.pdf,previous?.thumbnail].filter(Boolean))) {
        if (candidate.some(a => a.pdf === url || a.thumbnail === url)) continue;
        try {
          const source = await safePath('public' + url, 'public');
          const destination = resolve(recovery, url.slice(1));
          await fs.mkdir(dirname(destination), { recursive: true });
          await fs.copyFile(source, destination, constants.COPYFILE_EXCL);
          await fs.unlink(source);
        } catch (error) {
          console.error('Unused asset recovery failed:', error.message);
          warnings.push('Modificarea a fost salvată, dar un fișier vechi nu a putut fi mutat în directorul local de recuperare.');
        }
      }
      return { artworks: candidate, version: digest(nextText), warnings, savedId: record?.id };
    } finally {
      if (!committed) for (const path of created) await fs.unlink(path).catch(error => console.error('Asset rollback failed:', error.message));
      if (jsonTemp) await fs.unlink(jsonTemp).catch(() => {});
      if (stage) await fs.rm(stage, { recursive: true, force: true }).catch(error => console.error('Staging cleanup failed:', error.message));
      await lock.close().catch(error => console.error('Lock close failed:', error.message));
      await fs.unlink(lockPath).catch(error => console.error('Lock cleanup failed:', error.message));
    }
  }
  return { read, asset, mutate };
}
