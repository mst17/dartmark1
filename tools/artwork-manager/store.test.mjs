import test from 'node:test';
import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import { resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import { createStore, createThumbnailGenerator, projectRoot, ManagerError } from './store.mjs';

// A disposable project under the ignored manager directory isolates every test
// from the user's catalogue and original assets. Real PDFKit renders are used.
test('local artwork transactions and real PDF thumbnails', { timeout: 240000 }, async () => {
  const root=resolve(projectRoot,'.artwork-manager',`test-${randomUUID()}`);
  const dataPath=resolve(root,'data/artworks.json');
  const original=JSON.parse(await fs.readFile(resolve(projectRoot,'data/artworks.json'),'utf8'));
  const fixture=structuredClone(original);
  fixture[1].pdf=fixture[0].pdf;fixture[1].thumbnail=fixture[0].thumbnail;
  const renderer=createThumbnailGenerator();
  await fs.mkdir(resolve(root,'data'),{recursive:true});
  for(const folder of ['pdfs','images']) await fs.cp(resolve(projectRoot,'public',folder),resolve(root,'public',folder),{recursive:true});
  await fs.writeFile(dataPath,JSON.stringify(fixture,null,2)+'\n');
  const store=createStore({root,generateThumbnail:renderer.generate});
  const sample=await fs.readFile(resolve(projectRoot,'public'+original[0].pdf));
  const pdf={name:'same-upload.pdf',base64:sample.toString('base64')};
  const files=async()=>JSON.stringify([await fs.readdir(resolve(root,'public/pdfs')),await fs.readdir(resolve(root,'public/images'))]);
  const snapshot=async()=>({json:await fs.readFile(dataPath,'utf8'),files:await files()});
  async function unchanged(operation) {const before=await snapshot();await assert.rejects(operation);assert.deepEqual(await snapshot(),before);}
  try {
    await renderer.check();
    const initial=await store.read();
    const first=await store.mutate({action:'create',version:initial.version,title:'Știință și artă',description:'Temporary transaction test',pdf});
    const a=first.artworks.at(-1);
    assert.equal(a.available,true);
    assert.match(a.slug,/^stiinta-si-arta-/);assert.match(a.id,/^artwork-/);
    const png=await fs.readFile(resolve(root,'public'+a.thumbnail));
    assert.ok(png.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])));
    assert.ok(png.readUInt32BE(16)>0 && png.readUInt32BE(20)>0);
    const second=await store.mutate({action:'create',version:first.version,title:'Știință și artă',description:'Duplicate filename test',available:false,pdf});
    const b=second.artworks.at(-1);assert.equal(b.available,false);assert.notEqual(a.id,b.id);assert.notEqual(a.slug,b.slug);assert.notEqual(a.pdf,b.pdf);
    assert.ok((await fs.readFile(resolve(root,'public'+a.pdf))).equals(sample));
    const edited=await store.mutate({action:'edit',id:a.id,version:second.version,title:'Titlu nou',description:'Descriere nouă',available:false});
    const edit=edited.artworks.find(x=>x.id===a.id);assert.equal(edit.available,false);assert.equal(edit.slug,a.slug);assert.equal(edit.pdf,a.pdf);assert.equal(edit.thumbnail,a.thumbnail);
    await unchanged(()=>store.mutate({action:'edit',id:a.id,version:first.version,title:'Stale',description:'Stale'}));
    const replacement=await store.mutate({action:'edit',id:a.id,version:edited.version,title:'Înlocuit',description:'PDF înlocuit',pdf:{...pdf,base64:(await fs.readFile(resolve(projectRoot,'public'+original[1].pdf))).toString('base64')}});
    const replaced=replacement.artworks.find(x=>x.id===a.id);assert.equal(replaced.available,false);assert.equal(replaced.slug,a.slug);assert.notEqual(replaced.pdf,a.pdf);
    await assert.rejects(()=>fs.access(resolve(root,'public'+a.pdf)));
    await unchanged(()=>store.mutate({action:'delete',id:a.id,version:replacement.version}));
    for(const bad of [{name:'a.pdf',base64:Buffer.from('not a PDF').toString('base64')},{...pdf,name:'../escape.pdf'},{name:'a.pdf',base64:Buffer.from('%PDF-1.4\nNot a real PDF\n%%EOF\n').toString('base64')}]) {
      await unchanged(()=>store.mutate({action:'create',version:replacement.version,title:'Invalid',description:'Invalid',pdf:bad}));
    }
    for(const available of ['false',null,0,{}]) {
      await unchanged(()=>store.mutate({action:'edit',id:a.id,version:replacement.version,title:'Invalid',description:'Invalid',available}));
      await unchanged(()=>store.mutate({action:'create',version:replacement.version,title:'Invalid',description:'Invalid',available,pdf}));
    }
    const failed=createStore({root,generateThumbnail:async(_input,output)=>{await fs.writeFile(output,'partial');throw new ManagerError('Forced thumbnail failure');}});
    await unchanged(()=>failed.mutate({action:'create',version:replacement.version,title:'Failure',description:'Failure',pdf}));
    const invalidated=createStore({root,generateThumbnail:async(input,output)=>{await renderer.generate(input,output);await fs.writeFile(input,'broken');}});
    await unchanged(()=>invalidated.mutate({action:'create',version:replacement.version,title:'Invalidated',description:'Invalidated',pdf}));
    const rename=fs.rename;
    try {
      fs.rename=async(source,target)=>{if(target===dataPath)throw new Error('Simulated commit failure');return rename(source,target);};
      await unchanged(()=>store.mutate({action:'create',version:replacement.version,title:'Commit failure',description:'Commit failure',pdf}));
    } finally {fs.rename=rename;}
    await assert.rejects(()=>store.asset('/pdfs/../../package.json'));
    let state=await store.read();
    state=await store.mutate({action:'delete',id:fixture[0].id,version:state.version,confirm:true});
    await fs.access(resolve(root,'public'+fixture[0].pdf)); // shared by fixture[1]
    state=await store.mutate({action:'delete',id:fixture[1].id,version:state.version,confirm:true});
    await assert.rejects(()=>fs.access(resolve(root,'public'+fixture[0].pdf)));
    for(const id of [a.id,b.id]) state=await store.mutate({action:'delete',id,version:state.version,confirm:true});
    assert.equal(state.artworks.length,fixture.length-2);
    assert.equal((await fs.readdir(resolve(root,'.artwork-manager'))).filter(name=>name.startsWith('transaction-')).length,0);
    // Availability-only edits must never call the thumbnail renderer or touch assets.
    const noRenderer=createStore({root,generateThumbnail:async()=>{throw new Error('Renderer must not run for availability edits');}});
    const assetsBefore=await files();
    const remaining=state.artworks[0];
    const statusChange=await noRenderer.mutate({action:'edit',id:remaining.id,version:state.version,title:remaining.title,description:remaining.description,available:false});
    const changed=statusChange.artworks.find(x=>x.id===remaining.id);
    assert.equal(changed.available,false);assert.equal(changed.slug,remaining.slug);
    assert.equal(changed.pdf,remaining.pdf);assert.equal(changed.thumbnail,remaining.thumbnail);
    assert.equal(await files(),assetsBefore);
    assert.equal((await noRenderer.read()).artworks.find(x=>x.id===remaining.id).available,false);
    const valid=await fs.readFile(dataPath,'utf8');
    for(const available of [undefined,null,'true',1]) {
      await fs.writeFile(dataPath,JSON.stringify([{...remaining,available}]));
      await assert.rejects(()=>store.read());
    }
    await fs.writeFile(dataPath,'{broken');await assert.rejects(()=>store.read());assert.equal(await fs.readFile(dataPath,'utf8'),'{broken');
    await fs.writeFile(dataPath,JSON.stringify([fixture[2],fixture[2]]));await assert.rejects(()=>store.read());
    await fs.writeFile(dataPath,valid);
    console.log('Verified add/edit/replace/delete, real PNG rendering, duplicate upload names, stable URLs, shared assets, invalid PDFs/paths/JSON/IDs, stale edits, generation/validation/commit failures and rollback.');
  } finally {await fs.rm(root,{recursive:true,force:true});}
});
