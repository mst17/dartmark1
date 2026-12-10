/* global document, fetch, window, FileReader */
const form=document.querySelector('#artwork-form');
const title=document.querySelector('#title');
const description=document.querySelector('#description');
const pdf=document.querySelector('#pdf');
const available=document.querySelector('#available');
const status=document.querySelector('#status');
const list=document.querySelector('#artworks');
let state;
let editing=null;
let busy=false;
function message(text,error=false) {status.textContent=text;status.className=error?'error':'';}
function reset() {
  editing=null;form.reset();pdf.required=true;
  document.querySelector('#form-heading').textContent='Adaugă o lucrare';
  document.querySelector('#pdf-note').textContent='(obligatoriu)';
  document.querySelector('#cancel').hidden=true;
}
function setBusy(value) {
  busy=value;
  for(const control of document.querySelectorAll('button,input,textarea,select'))control.disabled=value;
}
function draw() {
  list.replaceChildren();
  if(!state.artworks.length) {const item=document.createElement('li');item.textContent='Catalogul este gol. Adaugă prima lucrare.';list.append(item);}
  for(const artwork of state.artworks) {
    const item=document.createElement('li');
    if(artwork.thumbnail) {
      const img=document.createElement('img');img.src='/assets'+artwork.thumbnail;img.alt='Miniatură: '+artwork.title;item.append(img);
    } else {const fallback=document.createElement('span');fallback.textContent='Imagine indisponibilă';item.append(fallback);}
    const body=document.createElement('div');
    const heading=document.createElement('h3');heading.textContent=artwork.title;
    const text=document.createElement('p');text.textContent=artwork.description;
    const availability=document.createElement('p');availability.textContent=artwork.available?'Disponibil':'Indisponibil';
    const path=document.createElement('p');path.textContent='/artworks/'+artwork.slug+'/';
    const link=document.createElement('a');link.textContent='Deschide PDF-ul';link.href='/assets'+artwork.pdf;link.target='_blank';link.rel='noopener noreferrer';
    const actions=document.createElement('div');actions.className='actions';
    const edit=document.createElement('button');edit.type='button';edit.textContent='Editează';edit.className='secondary';edit.setAttribute('aria-label','Editează: '+artwork.title);
    edit.addEventListener('click',()=>{
      if(busy)return;
      editing=artwork.id;title.value=artwork.title;description.value=artwork.description;available.value=String(artwork.available);pdf.value='';pdf.required=false;
      document.querySelector('#form-heading').textContent='Editează lucrarea';document.querySelector('#pdf-note').textContent='(opțional: înlocuiește documentul)';document.querySelector('#cancel').hidden=false;
      title.focus();form.scrollIntoView({block:'start'});
    });
    const remove=document.createElement('button');remove.type='button';remove.textContent='Șterge';remove.className='secondary';remove.setAttribute('aria-label','Șterge: '+artwork.title);
    remove.addEventListener('click',async()=>{
      if(busy || !window.confirm(`Ștergi lucrarea „${artwork.title}”? Aceasta va dispărea din catalog. Fișierele care nu mai sunt folosite vor fi mutate în directorul local de recuperare.`))return;
      await save({action:'delete',id:artwork.id,confirm:true});
    });
    actions.append(edit,remove);body.append(heading,text,availability,path,link,actions);item.append(body);list.append(item);
  }
}
async function load(initial=false) {
  if(busy)return;
  setBusy(true);
  try {
    const response=await fetch('/api/state');const result=await response.json();
    if(!response.ok)throw new Error(result.error);
    state=result;draw();reset();
    document.querySelector('#prerequisites').textContent=state.prerequisites.message;
    message(initial?'Catalogul este pregătit.':'Lista a fost reîncărcată.');
  } catch(error){message(error.message,true);}finally{setBusy(false);}
}
function encode(file) {return new Promise((resolve,reject)=>{
  const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);reader.onerror=()=>reject(new Error('Fișierul nu a putut fi citit.'));reader.readAsDataURL(file);
});}
async function save(input) {
  if(busy || !state)return;
  setBusy(true);message('Se salvează. La importul unui PDF, generarea miniaturii poate dura până la două minute…');
  try {
    const response=await fetch('/api/artworks',{method:'POST',headers:{'Content-Type':'application/json','X-Artwork-Manager':state.token},body:JSON.stringify({...input,version:state.version})});
    const result=await response.json();if(!response.ok)throw new Error(result.error);
    state={...state,...result};draw();reset();message([result.message,...result.warnings,'Repornește previzualizarea locală dacă este necesar; pentru versiunea de producție, rulează npm run build.'].join(' '));
  }catch(error){message(error.message,true);}finally{setBusy(false);}
}
form.addEventListener('submit',async event=>{
  event.preventDefault();if(busy)return;
  try {
    const file=pdf.files[0];
    if(file && file.size>20*1024*1024)throw new Error('Fișierul depășește limita de 20 MB.');
    await save({action:editing?'edit':'create',id:editing,title:title.value,description:description.value,available:available.value==='true',pdf:file?{name:file.name,base64:await encode(file)}:undefined});
  }catch(error){message(error.message,true);}
});
document.querySelector('#cancel').addEventListener('click',reset);
document.querySelector('#refresh').addEventListener('click',()=>load());
load(true);
// Poll only prerequisite status while compilation is in progress; never discard a form.
const timer=window.setInterval(async()=>{
  if(!state || busy || !state.prerequisites.checking)return;
  try {const response=await fetch('/api/state');if(!response.ok)return;const result=await response.json();state.prerequisites=result.prerequisites;document.querySelector('#prerequisites').textContent=result.prerequisites.message;if(!result.prerequisites.checking)window.clearInterval(timer);}catch{ /* User can reload after restarting the local server. */ }
},3000);
