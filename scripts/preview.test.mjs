import test from 'node:test';
import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import { resolve,dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createPreviewServer,byteRange } from './preview.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');

test('range parser: closed, open, suffix, invalid and unsupported ranges',()=>{
  assert.deepEqual(byteRange('bytes=0-9',100),{start:0,end:9});
  assert.deepEqual(byteRange('bytes=20-',100),{start:20,end:99});
  assert.deepEqual(byteRange('bytes=-20',100),{start:80,end:99});
  assert.deepEqual(byteRange('bytes=0-999',100),{start:0,end:99});
  for (const range of ['bytes=100-','bytes=9-1','bytes=-0','bytes=abc','bytes=-','bytes=99999999999999999999-']) assert.equal(byteRange(range,100),false);
  assert.equal(byteRange('bytes=0-0',0),false);
  assert.equal(byteRange('bytes=0-9,20-29',100),null);
  assert.equal(byteRange('items=0-9',100),null);
});
test('read-only static server: directory indexes, queries, MIME, ranges, HEAD, 404 and path isolation',async()=>{
  await fs.mkdir(resolve(root,'.artwork-manager'),{recursive:true});
  const dir=await fs.mkdtemp(resolve(root,'.artwork-manager/preview-test-'));
  let server;
  try {
    await fs.mkdir(resolve(dir,'artworks/example'),{recursive:true});
    await fs.writeFile(resolve(dir,'index.html'),'<html lang="ro">Catalog</html>');
    await fs.writeFile(resolve(dir,'404.html'),'<html lang="ro">Pagina nu a fost găsită</html>');
    await fs.writeFile(resolve(dir,'artworks/example/index.html'),'<h1>Lucrare</h1>');
    await fs.writeFile(resolve(dir,'index.txt'),'RSC payload');
    const bytes=Buffer.from('%PDF-1.4\n'+ '0123456789'.repeat(100)+'\n%%EOF');
    await fs.writeFile(resolve(dir,'sample.pdf'),bytes);
    await fs.symlink(resolve(root,'README.md'),resolve(dir,'private-link'));
    server=await createPreviewServer(dir);
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    const base=`http://127.0.0.1:${server.address().port}`;
    assert.equal(server.address().address,'127.0.0.1');
    const home=await fetch(base+'/?page=2&pageSize=24');assert.equal(home.status,200);assert.match(home.headers.get('content-type'),/text\/html/);
    const redirect=await fetch(base+'/artworks/example?page=2',{redirect:'manual'});assert.equal(redirect.status,308);assert.equal(redirect.headers.get('location'),'/artworks/example/?page=2');
    assert.equal((await fetch(base+'/artworks/example/?page=2')).status,200);
    assert.match((await fetch(base+'/index.txt?_rsc=test')).headers.get('content-type'),/text\/plain/);
    const whole=await fetch(base+'/sample.pdf');assert.equal(whole.headers.get('content-type'),'application/pdf');assert.deepEqual(Buffer.from(await whole.arrayBuffer()),bytes);
    const head=await fetch(base+'/sample.pdf',{method:'HEAD'});assert.equal(head.headers.get('content-length'),String(bytes.length));assert.equal((await head.arrayBuffer()).byteLength,0);
    const partial=await fetch(base+'/sample.pdf',{headers:{Range:'bytes=0-9'}});assert.equal(partial.status,206);assert.equal(partial.headers.get('content-range'),`bytes 0-9/${bytes.length}`);assert.deepEqual(Buffer.from(await partial.arrayBuffer()),bytes.subarray(0,10));
    const suffix=await fetch(base+'/sample.pdf',{headers:{Range:'bytes=-10'}});assert.equal(suffix.status,206);assert.deepEqual(Buffer.from(await suffix.arrayBuffer()),bytes.subarray(-10));
    assert.equal((await fetch(base+'/sample.pdf',{headers:{Range:'bytes=99999-'}})).status,416);
    assert.equal((await fetch(base+'/sample.pdf',{headers:{Range:'bytes=0-9','If-Range':'Thu, 01 Jan 1970 00:00:00 GMT'}})).status,200);
    const missing=await fetch(base+'/artworks/deleted/');assert.equal(missing.status,404);assert.match(await missing.text(),/Pagina nu a fost găsită/);
    for (const path of ['/.git/config','/%2e%2e%2fREADME.md','/private-link']) assert.equal((await fetch(base+path)).status,403);
    assert.equal((await fetch(base+'/%zz')).status,400);
    assert.equal((await fetch(base+'/',{method:'POST'})).status,405);
  } finally {if(server){server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}await fs.rm(dir,{recursive:true,force:true});}
});
