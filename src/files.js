/* قراءة الملفات: كل مصدر يعطي {n, draw(i,width) -> canvas, text(i)} */
const Files=(()=>{
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=Math.round(w);c.height=Math.round(h);const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);return c};
const UI='"IBM Plex Sans Arabic",Tahoma,sans-serif';

async function pdf(buf){
 pdfjsLib.GlobalWorkerOptions.workerSrc='pdf.worker.min.js';
 const d=await pdfjsLib.getDocument({data:buf.slice(0),isEvalSupported:false}).promise;
 return{n:d.numPages,
  async draw(i,w){const p=await d.getPage(i+1),v=p.getViewport({scale:1}),vp=p.getViewport({scale:w/v.width}),c=mk(vp.width,vp.height);await p.render({canvasContext:c.getContext('2d'),viewport:vp}).promise;return c},
  async text(i){const t=await(await d.getPage(i+1)).getTextContent();return t.items.map(x=>x.str+(x.hasEOL?'\n':'')).join(' ').replace(/[ \t]+/g,' ').trim()},
  async part(i,s){const p=await d.getPage(i+1),v=p.getViewport({scale:1}),t=await p.getTextContent();return t.items.filter(x=>{const[a,b]=v.convertToViewportPoint(x.transform[4],x.transform[5]),l=a/v.width,r=l+x.width/v.width,y=b/v.height;return r>s.x&&l<s.x+s.w&&y>s.y&&y-.02<s.y+s.h}).map(x=>x.str+(x.hasEOL?'\n':'')).join(' ').trim()},
  close(){d.destroy()}}}

async function images(bufs){
 const im=[];for(const b of bufs){const u=URL.createObjectURL(new Blob([b])),x=new Image();x.src=u;await x.decode();im.push(x)}
 return{n:im.length,async draw(i,w){const x=im[i],c=mk(w,w*x.naturalHeight/x.naturalWidth);c.getContext('2d').drawImage(x,0,0,c.width,c.height);return c},async text(){return''},close(){im.forEach(x=>URL.revokeObjectURL(x.src))}}}

/* رسم سلايد من عناصر نص وصور بمقاسات نسبية */
function deck(slides){return{n:slides.length,close(){},
 async part(i,s){const q=slides[i];return q.items.filter(t=>t.lines&&t.x/q.w<s.x+s.w&&(t.x+t.w)/q.w>s.x&&t.y/q.h<s.y+s.h&&(t.y+t.h)/q.h>s.y).map(t=>t.lines.map(l=>l.t).join('\n')).join('\n')},
 async text(i){return slides[i].items.filter(t=>t.lines).map(t=>t.lines.map(l=>l.t).join('\n')).join('\n').trim()},
 async draw(i,w){const s=slides[i],c=mk(w,w*s.h/s.w),g=c.getContext('2d'),k=w/s.w;
  if(s.band){g.fillStyle='#12606a';g.fillRect(0,0,w,s.band*k)}
  for(const t of s.items){const x=t.x*k,y=t.y*k,W=t.w*k,H=t.h*k;
   if(t.im){g.drawImage(t.im,x,y,W,H);continue}
   let f=1,rows;const lay=()=>{rows=[];let h=0;for(const l of t.lines){const z=l.size*k*f;g.font=`${l.bold?700:400} ${z}px ${UI}`;let cur='';for(const word of l.t.split(/\s+/)){const nx=cur?cur+' '+word:word;if(cur&&g.measureText(nx).width>W*.96){rows.push([cur,l,z]);h+=z*1.45;cur=word}else cur=nx}rows.push([cur,l,z]);h+=z*1.45}return h};
   while(lay()>H&&f>.35)f*=.9;
   let yy=y;for(const[r,l,z]of rows){const rtl=/[\u0590-\u08ff]/.test(l.t);g.font=`${l.bold?700:400} ${z}px ${UI}`;g.fillStyle=l.color||'#0c2a2e';g.direction=rtl?'rtl':'ltr';g.textAlign=l.mid?'center':rtl?'right':'left';g.textBaseline='top';g.fillText(r,l.mid?x+W/2:rtl?x+W*.98:x+W*.02,yy+z*.15);yy+=z*1.45}}
  return c}}}

async function pptx(buf){
 const z=await JSZip.loadAsync(buf),xml=async p=>{const f=z.file(p);return f?new DOMParser().parseFromString(await f.async('string'),'application/xml'):null};
 const all=(e,n)=>e?[...e.getElementsByTagNameNS('*',n)]:[],one=(e,n)=>all(e,n)[0];
 const RID='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
 const rels=async p=>{const x=await xml(p.replace(/([^/]+)$/,'_rels/$1.rels')),o={};for(const r of all(x,'Relationship')){const base=p.split('/').slice(0,-1),t=r.getAttribute('Target');const parts=t[0]==='/'?[]:base;for(const s of t.replace(/^\//,'').split('/'))s==='..'?parts.pop():s!=='.'&&parts.push(s);o[r.getAttribute('Id')]={p:parts.join('/'),type:r.getAttribute('Type')||''}}return o};
 const pres=await xml('ppt/presentation.xml');if(!pres)throw{code:'format'};
 const sz=one(pres,'sldSz'),Wd=+sz?.getAttribute('cx')||9144000,Hd=+sz?.getAttribute('cy')||6858000,pr=await rels('ppt/presentation.xml'),out=[];
 const box=e=>{const x=one(e,'xfrm'),o=one(x,'off'),t=one(x,'ext');return o&&t?{x:+o.getAttribute('x'),y:+o.getAttribute('y'),w:+t.getAttribute('cx'),h:+t.getAttribute('cy')}:null};
 const ph=e=>{const p=one(e,'ph');return p?{type:p.getAttribute('type')||'body',idx:p.getAttribute('idx')}:null};
 const cache={},parent=async p=>cache[p]??=(await xml(p));
 for(const id of all(pres,'sldId')){
  const path=pr[id.getAttributeNS(RID,'id')]?.p;if(!path)continue;const x=await xml(path);if(!x)continue;
  const r=await rels(path),lp=Object.values(r).find(v=>v.type.endsWith('/slideLayout'))?.p,L=lp&&await parent(lp),mp=lp&&Object.values(await rels(lp)).find(v=>v.type.endsWith('/slideMaster'))?.p,M=mp&&await parent(mp);
  const inherit=q=>{for(const d of[L,M])for(const s of all(d,'sp')){const h=ph(s);if(h&&(q.idx&&h.idx===q.idx||h.type.replace('ctrT','t')===q.type.replace('ctrT','t'))){const b=box(s);if(b)return b}}return null};
  const items=[];
  for(const e of all(x,'*').filter(e=>['sp','pic','graphicFrame'].includes(e.localName))){
   const q=ph(e);if(q&&['dt','ftr','sldNum'].includes(q.type))continue;const title=/title/i.test(q?.type||'');
   const b=box(e)||(q&&inherit(q))||(title?{x:Wd*.06,y:Hd*.05,w:Wd*.88,h:Hd*.16}:{x:Wd*.06,y:Hd*.26,w:Wd*.88,h:Hd*.66});
   if(e.localName==='pic'){const f=z.file(r[one(e,'blip')?.getAttributeNS(RID,'embed')]?.p||'');if(!f)continue;try{const ext=f.name.split('.').pop().toLowerCase(),im=new Image();im.src=URL.createObjectURL(new Blob([await f.async('arraybuffer')],{type:ext==='svg'?'image/svg+xml':'image/'+ext.replace('jpg','jpeg')}));await im.decode();items.push({...b,im})}catch{}continue}
   const rows=all(e,'tr'),src=rows.length?rows.map(t=>({t:all(t,'tc').map(c=>all(c,'t').map(n=>n.textContent).join('')).join(' | ')})):all(e,'p').map(p=>({t:all(p,'t').map(n=>n.textContent).join(''),z:+(all(p,'rPr').find(n=>n.getAttribute('sz'))?.getAttribute('sz')||0)}));
   const lines=src.filter(l=>l.t.trim()).map(l=>({t:l.t,size:(l.z?l.z/100:title?38:22)*12700,bold:title}));if(lines.length)items.push({...b,lines})}
  out.push({w:Wd,h:Hd,items})}
 if(!out.length)throw{code:'format'};return deck(out)}

return{pdf,pptx,images,async open(kind,bufs){return kind==='pdf'?pdf(bufs[0]):kind==='pptx'?pptx(bufs[0]):kind==='img'?images(bufs):null}}
})();

/* تخزين على هذا الجهاز */
const Store=(()=>{let db;const op=()=>db??=new Promise((ok,no)=>{const r=indexedDB.open('sabbora',2);r.onupgradeneeded=()=>{for(const[n,k]of[['docs','id'],['files','id']])if(!r.result.objectStoreNames.contains(n))r.result.createObjectStore(n,{keyPath:k})};r.onsuccess=()=>{r.result.onversionchange=()=>r.result.close();ok(r.result)};r.onerror=()=>no(r.error)});
const tx=async(s,m,f)=>{const d=await op();return new Promise((ok,no)=>{const t=d.transaction(s,m),r=f(...s.map(n=>t.objectStore(n)));t.oncomplete=()=>ok(r?.result);t.onerror=t.onabort=()=>no(t.error)})};
/* محتوى الملف ينحفظ مرة وحدة، والتقدم والملاحظات سجل خفيف لحاله */
return{all:()=>tx(['docs'],'readonly',s=>s.getAll()),put:d=>tx(['docs'],'readwrite',s=>s.put(d)),putFile:(id,bufs)=>tx(['files'],'readwrite',s=>s.put({id,bufs})),file:id=>tx(['files'],'readonly',s=>s.get(id)).then(r=>r?.bufs||[]),del:id=>tx(['docs','files'],'readwrite',(s,q)=>{s.delete(id);return q.delete(id)}),clear:()=>tx(['docs','files'],'readwrite',(s,q)=>{s.clear();return q.clear()})}})();
