import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { promises as fs } from 'node:fs';
import { pipeline } from 'node:stream/promises';
import { dirname, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const mimeTypes = {
  '.html':'text/html; charset=utf-8', '.txt':'text/plain; charset=utf-8',
  '.js':'text/javascript; charset=utf-8', '.mjs':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8', '.json':'application/json; charset=utf-8',
  '.svg':'image/svg+xml', '.png':'image/png', '.jpg':'image/jpeg', '.jpeg':'image/jpeg',
  '.gif':'image/gif', '.webp':'image/webp', '.avif':'image/avif', '.ico':'image/x-icon',
  '.pdf':'application/pdf', '.woff':'font/woff', '.woff2':'font/woff2',
  '.ttf':'font/ttf', '.otf':'font/otf', '.webmanifest':'application/manifest+json',
};

// null means the server ignores an unsupported range (e.g. multiple ranges).
// false means an unsatisfiable/malformed byte range.
export function byteRange(header, size) {
  if (!header || !header.startsWith('bytes=') || header.includes(',')) return null;
  const match = /^bytes=(\d*)-(\d*)$/.exec(header);
  if (!match || (!match[1] && !match[2]) || size === 0) return false;
  let start, end;
  if (!match[1]) {
    const suffix=Number(match[2]);
    if (!Number.isSafeInteger(suffix) || suffix <= 0) return false;
    start=Math.max(0,size-suffix);end=size-1;
  } else {
    start=Number(match[1]);end=match[2]?Number(match[2]):size-1;
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start >= size || start > end) return false;
    end=Math.min(end,size-1);
  }
  return {start,end};
}

export async function createPreviewServer(directory = resolve(root, 'out')) {
  const exportRoot=await fs.realpath(directory);
  for (const required of ['index.html','404.html']) {
    if (!(await fs.stat(resolve(exportRoot,required))).isFile()) throw new Error(`Missing ${required}. Run npm run build first.`);
  }
  async function safeFile(path) {
    const actual=await fs.realpath(path);
    if (actual!==exportRoot && !actual.startsWith(exportRoot+sep)) {
      const error=new Error('Outside export directory');error.status=403;throw error;
    }
    return {path:actual,stat:await fs.stat(actual)};
  }
  function text(req,res,code,message) {
    res.writeHead(code,{'Content-Type':'text/plain; charset=utf-8','Content-Length':Buffer.byteLength(message)});
    res.end(req.method==='HEAD'?undefined:message);
  }
  async function notFound(req,res) {
    const page=await safeFile(resolve(exportRoot,'404.html'));
    res.writeHead(404,{'Content-Type':mimeTypes['.html'],'Content-Length':page.stat.size});
    if (req.method==='HEAD') return res.end();
    await pipeline(createReadStream(page.path),res);
  }
  return createServer(async(req,res)=>{
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Cache-Control','no-cache');
    try {
      if (!['GET','HEAD'].includes(req.method)) {res.setHeader('Allow','GET, HEAD');return text(req,res,405,'Metodă nepermisă.');}
      if (req.url.includes('\\')) return text(req,res,400,'Adresă invalidă.');
      const url=new URL(req.url,'http://static-preview.local');
      let pathname;
      try {pathname=decodeURIComponent(url.pathname);} catch {return text(req,res,400,'Adresă invalidă.');}
      if (pathname.includes('\0') || pathname.split('/').some(part=>part.startsWith('.'))) return text(req,res,403,'Acces interzis.');
      let target=await safeFile(resolve(exportRoot,'.'+pathname));
      if (target.stat.isDirectory()) {
        if (!pathname.endsWith('/')) {
          res.writeHead(308,{Location:url.pathname+'/'+url.search,'Content-Length':'0'});return res.end();
        }
        target=await safeFile(resolve(target.path,'index.html'));
      }
      if (!target.stat.isFile()) return await notFound(req,res);
      // Preserve Range semantics only if an optional date validator still matches.
      const ifRange=req.headers['if-range'];
      const canRange=!ifRange || (Number.isFinite(Date.parse(ifRange)) && Date.parse(ifRange)>=Math.floor(target.stat.mtimeMs/1000)*1000);
      const range=canRange?byteRange(req.headers.range,target.stat.size):null;
      res.setHeader('Accept-Ranges','bytes');
      res.setHeader('Last-Modified',target.stat.mtime.toUTCString());
      if (range===false) {
        res.writeHead(416,{'Content-Range':`bytes */${target.stat.size}`,'Content-Length':'0'});return res.end();
      }
      const length=range?range.end-range.start+1:target.stat.size;
      const headers={'Content-Type':mimeTypes[extname(target.path).toLowerCase()]||'application/octet-stream','Content-Length':length};
      if (range) headers['Content-Range']=`bytes ${range.start}-${range.end}/${target.stat.size}`;
      res.writeHead(range?206:200,headers);
      if (req.method==='HEAD') return res.end();
      await pipeline(createReadStream(target.path,range||undefined),res);
    } catch (error) {
      if (res.destroyed || req.aborted || error.code==='ERR_STREAM_PREMATURE_CLOSE') return;
      if (res.headersSent) {res.destroy();return;}
      if (error.status===403) return text(req,res,403,'Acces interzis.');
      if (['ENOENT','ENOTDIR'].includes(error.code)) {
        try {await notFound(req,res);} catch {if(!res.headersSent)text(req,res,404,'Pagina nu a fost găsită.');else res.destroy();}
        return;
      }
      console.error('Static preview request failed:',error.message);
      text(req,res,500,'Fișierul nu a putut fi citit.');
    }
  });
}

if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  try {
    const args=process.argv.slice(2);
    if (args.some(arg=>arg!=='--lan')) throw new Error('Usage: npm run preview [-- --lan]');
    const lan=args.includes('--lan');
    const server=await createPreviewServer();
    server.on('error',error=>{console.error(error.code==='EADDRINUSE'?'Port 3003 is already in use. Stop the other preview first.':error.message);process.exitCode=1;});
    server.listen(3003,lan?'0.0.0.0':'127.0.0.1',()=>{
      console.log('Static export preview: http://localhost:3003 (out/ only). Stop with Ctrl+C.');
      if (lan) console.log('LAN mode enabled: other devices on this network can view the export at http://<this-computer-LAN-IP>:3003.');
      else console.log('Listening exclusively on 127.0.0.1:3003.');
    });
  } catch(error) {console.error(`Cannot start static preview: ${error.message}`);process.exitCode=1;}
}
