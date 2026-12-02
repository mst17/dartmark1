import { promises as fs } from 'node:fs';
import { resolve,dirname,relative,sep,extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');

async function walk(directory) {
  const files=[];
  for(const entry of await fs.readdir(directory,{withFileTypes:true})) {
    const path=resolve(directory,entry.name);
    if(entry.isSymbolicLink())throw new Error(`Unexpected symlink in production assets: ${path}`);
    if(entry.isDirectory())files.push(...await walk(path));else if(entry.isFile())files.push(path);else throw new Error(`Unexpected file type: ${path}`);
  }
  return files;
}
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
export async function auditExport(project=root) {
  const output=resolve(project,'out');
  if((await fs.lstat(output)).isSymbolicLink())throw new Error('out/ must not be a symlink.');
  const files=await walk(output);
  for(const file of files) {
    const name=relative(output,file).split(sep).join('/');
    const parts=name.split('/');
    if(parts.some(part=>part.startsWith('.') || ['node_modules','.git','.artwork-manager'].includes(part)) || ['tools','scripts','data','app','components','lib','docs'].includes(parts[0]) || ['.ts','.tsx','.swift','.pem','.key','.p12'].includes(extname(file)) || ['AGENTS.md','README.md','package.json','package-lock.json','next.config.ts'].includes(parts.at(-1))) throw new Error(`Private/development file in export: ${name}`);
  }
  for(const path of ['index.html','404.html']) await fs.access(resolve(output,path));
  const records=JSON.parse(await fs.readFile(resolve(project,'data/artworks.json'),'utf8'));
  for(const artwork of records) {
    const html=await fs.readFile(resolve(output,'artworks',artwork.slug,'index.html'),'utf8');
    if(!html.includes('lang="ro"'))throw new Error(`Missing Romanian document language: ${artwork.slug}`);
    for(const url of [artwork.pdf,artwork.thumbnail].filter(Boolean)) await fs.access(resolve(output,'.'+url));
  }
  // Every public file is intentional production input. Check exact exported bytes.
  for(const source of await walk(resolve(project,'public'))) {
    const destination=resolve(output,relative(resolve(project,'public'),source));
    if(sha(await fs.readFile(source))!==sha(await fs.readFile(destination)))throw new Error(`Changed public asset: ${relative(project,source)}`);
  }
  const routes=new Set(records.map(a=>a.slug));
  const artworkDir=resolve(output,'artworks');
  try {for(const entry of await fs.readdir(artworkDir,{withFileTypes:true}))if(entry.isDirectory()&&!routes.has(entry.name))throw new Error(`Obsolete artwork route in export: ${entry.name}`);}
  catch(error){if(error.code!=='ENOENT')throw error;}
  const totals={files:files.length,bytes:0,pdfBytes:0,thumbnailBytes:0};
  for(const file of files) {
    const size=(await fs.stat(file)).size;totals.bytes+=size;
    if(file.startsWith(resolve(output,'pdfs')+sep))totals.pdfBytes+=size;
    if(file.startsWith(resolve(output,'images')+sep))totals.thumbnailBytes+=size;
  }
  return totals;
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  try {
    const result=await auditExport();
    console.log(`Static export audit passed: ${result.files} files, ${result.bytes} bytes (${(result.bytes/1024/1024).toFixed(2)} MiB); PDFs ${result.pdfBytes} bytes, images ${result.thumbnailBytes} bytes.`);
  }catch(error){console.error(`Static export audit failed: ${error.message}`);process.exitCode=1;}
}
