import { createServer } from 'node:http';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { promises as fs } from 'node:fs';
import { dirname, resolve, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createStore, createThumbnailGenerator, ManagerError, MAX_PDF_BYTES } from './store.mjs';

const directory = dirname(fileURLToPath(import.meta.url));
const token = randomBytes(32).toString('hex');
const hosts = new Set(['localhost:3002', '127.0.0.1:3002']);
const generator = createThumbnailGenerator();
const store = createStore({ generateThumbnail: generator.generate });
const prerequisites = { ready: false, checking: true, message: 'Se verifică Swift și PDFKit. Prima verificare poate dura până la două minute.' };
generator.check().then(() => Object.assign(prerequisites, {ready:true,checking:false,message:'Generarea automată a miniaturilor este disponibilă.'})).catch(error => {
  console.error('Thumbnail prerequisites unavailable:',error.message);
  Object.assign(prerequisites,{ready:false,checking:false,message:'Miniaturile necesită macOS și Xcode Command Line Tools cu Swift/PDFKit funcționale. Consultă README. Editarea textului și ștergerea rămân disponibile.'});
});

const types = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.avif':'image/avif','.svg':'image/svg+xml','.gif':'image/gif','.pdf':'application/pdf'};
function json(res, status, value) { res.writeHead(status, {'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(value)); }
async function readBody(req) {
  const chunks=[];let size=0;
  for await (const chunk of req) {
    size+=chunk.length;
    if(size>Math.ceil(MAX_PDF_BYTES*4/3)+100000) throw new ManagerError('Fișierul depășește limita de 20 MB.',413);
    chunks.push(chunk);
  }
  try {
    const value=JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Expected an object.');
    return value;
  } catch {throw new ManagerError('Cererea nu conține un obiect JSON valid.');}
}
function validToken(value) { return typeof value==='string' && Buffer.byteLength(value)===token.length && timingSafeEqual(Buffer.from(value),Buffer.from(token)); }

const server=createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
  res.setHeader('X-Frame-Options','DENY');
  try {
    if(!hosts.has(req.headers.host)) throw new ManagerError('Adresa cererii nu este permisă.',403);
    if(req.headers['sec-fetch-site']==='cross-site') throw new ManagerError('Accesul de pe alt site nu este permis.',403);
    const origin=`http://${req.headers.host}`;
    const url=new URL(req.url,origin);
    if(req.method==='POST' && url.pathname==='/api/artworks') {
      if(req.headers.origin!==origin || !validToken(req.headers['x-artwork-manager']) || req.headers['content-type']!=='application/json') throw new ManagerError('Cererea de modificare nu este autorizată. Reîncarcă pagina managerului.',403);
      const input=await readBody(req);
      if(input.pdf && !prerequisites.ready) throw new ManagerError(prerequisites.checking?'Verificarea miniaturilor este încă în curs. Încearcă din nou în câteva momente.':prerequisites.message,503);
      const result=await store.mutate(input);
      return json(res,200,{...result,message:input.action==='delete'?'Lucrarea a fost ștearsă.':'Lucrarea a fost salvată.'});
    }
    if(req.method!=='GET') throw new ManagerError('Metodă nepermisă.',405);
    if(url.pathname==='/api/state') {
      const state=await store.read();
      return json(res,200,{artworks:state.artworks,version:state.version,token,prerequisites});
    }
    let path;
    if(url.pathname.startsWith('/assets/')) path=await store.asset(url.pathname.slice('/assets'.length));
    else {
      const files={'/':'index.html','/manager.js':'manager.js','/manager.css':'manager.css'};
      if(!Object.hasOwn(files,url.pathname)) throw new ManagerError('Pagina nu a fost găsită.',404);
      path=resolve(directory,files[url.pathname]);
    }
    const bytes=await fs.readFile(path);
    res.writeHead(200,{'Content-Type':types[extname(path).toLowerCase()]||'application/octet-stream'});
    res.end(bytes);
  } catch(error) {
    if(!(error instanceof ManagerError)) console.error('Manager request failed:',error);
    json(res,error.status||500,{error:error instanceof ManagerError?error.message:'Operațiunea nu a putut fi finalizată. Verifică mesajele din terminal. Catalogul existent este păstrat.'});
  }
});
server.requestTimeout=180000;
server.headersTimeout=15000;
server.on('error',error=>{console.error(error.code==='EADDRINUSE'?'Port 3002 is already in use. Stop the other artwork manager first.':error.message);process.exitCode=1;});
server.listen(3002,'127.0.0.1',()=>console.log('Local artwork manager: http://127.0.0.1:3002 (loopback only). Stop with Ctrl+C.'));
