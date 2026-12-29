(()=>{const A=window.Android,J=p=>JSON.parse(A.read(p)),el=(t,p,x={})=>{const e=Object.assign(document.createElement(t),x);p.appendChild(e);return e};
const b=el('button',document.body,{textContent:'✨ Memorizar IA'});
b.style.cssText='position:fixed;right:10px;bottom:130px;z-index:50;padding:12px 16px;border-radius:24px;border:0;background:#f08030;color:#fff;font-weight:bold';
b.onclick=()=>{const cfg=A.exists('.data.json')?J('.data.json'):{},dir=(cfg.dataFolder||'KMind Palace')+'/';
if(!A.exists(dir+'index.json'))return alert('Primero espera a que cargue tu casa.');
const o=el('div',document.body);o.style.cssText='position:fixed;inset:0;z-index:99;background:#fff;color:#222;padding:14px;display:flex;flex-direction:column;gap:8px;overflow:auto';
el('b',o,{textContent:'Memorizar con IA'});const casa=el('select',o);for(const p of J(dir+'index.json').palaces)el('option',casa,{value:p.id,textContent:p.name});
const tema=el('input',o,{placeholder:'Tema (ej. Hidrología: ciclo del agua)'}),txt=el('textarea',o,{placeholder:'Pega aquí todo lo que quieres memorizar',rows:10});
const P={gemini:['Gemini','gemini-3.5-flash-lite'],groq:['Groq','openai/gpt-oss-120b']};
let st=A.exists('.ia.json')?J('.ia.json'):{p:'groq',keys:{},models:{}};
const sel=el('select',o);for(const k in P)el('option',sel,{value:k,textContent:P[k][0]});sel.value=st.p;
const key=el('input',o,{type:'password',autocomplete:'off'}),model=el('input',o),info=el('div',o);
const show=()=>{key.value='';key.placeholder=st.keys[sel.value]?'✓ Clave guardada (escribe otra para cambiarla)':'Pega tu clave API';model.value=st.models[sel.value]||P[sel.value][1]};sel.onchange=()=>{info.textContent='';show()};show();
async function ask(sys,user){const p=sel.value,k=key.value.trim()||st.keys[p],m=model.value.trim();if(!k)throw new Error('Falta la clave API');
const g=p==='gemini';const res=await fetch(g?'https://generativelanguage.googleapis.com/v1beta/models/'+m+':generateContent':'https://api.groq.com/openai/v1/chat/completions',{method:'POST',
headers:g?{'Content-Type':'application/json','x-goog-api-key':k}:{'Content-Type':'application/json',Authorization:'Bearer '+k},
body:JSON.stringify(g?{systemInstruction:{parts:[{text:sys}]},contents:[{role:'user',parts:[{text:user}]}]}:{model:m,messages:[{role:'system',content:sys},{role:'user',content:user}]})});
if(!res.ok)throw new Error(res.status===429?'Llegaste al límite de tu plan; espera o usa un texto más corto':'La API respondió '+res.status+' (revisa la clave y el modelo)');
const d=await res.json(),c=g?d.candidates?.[0]?.content?.parts?.map(x=>x.text||'').join(''):d.choices?.[0]?.message?.content;if(!c)throw new Error('La IA no respondió');
st.p=p;st.keys[p]=k;st.models[p]=m;A.write('.ia.json',JSON.stringify(st));show();return c}
el('button',o,{textContent:'Probar y guardar clave',onclick:async()=>{info.textContent='Probando…';try{await ask('Responde solo: hola','hola');info.textContent='✅ Funciona. Clave guardada.'}catch(e){info.textContent='❌ '+e.message}}});
const est=el('div',o),go=el('button',o,{textContent:'Generar'});el('button',o,{textContent:'Cerrar',onclick:()=>o.remove()});
go.onclick=async()=>{try{if(!txt.value.trim())throw new Error('Falta el texto');go.disabled=true;est.textContent='La IA está organizando tu texto…';
const path=dir+'palaces/'+casa.value+'.json',pal=J(path);
// muebles libres, habitación por habitación y girando en orden
const skip=/rug|curtain|door|window|light|lamp|plant|flower|vase|snake|cup|mug/i,spots=[];
for(const r of pal.rooms){const cx=r.rect?(r.rect[0]+r.rect[2])/2:0,cz=r.rect?(r.rect[1]+r.rect[3])/2:0;
 spots.push(...pal.items.filter(i=>i.room===r.id&&i.name&&i.pos&&!(i.pos[1]>0.3)&&!skip.test(i.type)&&!i.bindings).sort((a,c)=>Math.atan2(a.pos[2]-cz,a.pos[0]-cx)-Math.atan2(c.pos[2]-cz,c.pos[0]-cx)).map(i=>({i,hab:r.name})))}
const max=Math.min(spots.length,30);if(!max)throw new Error('Esta casa no tiene muebles libres');
const sys='Eres experto en el método de loci. Divide TODO el texto en ideas en orden lógico, como máximo '+max+', sin inventar ni omitir datos, cifras, fórmulas ni nombres. La idea número k va en el mueble k de la lista. Para cada una escribe una escena breve, exagerada y visual donde ese mueble participe. Responde en español solo con JSON: {"ideas":[{"titulo":"","contenido":"","escena":""}]}\nMuebles en orden:\n'+spots.slice(0,max).map((s,k)=>(k+1)+'. '+s.i.name+' ('+s.hab+')').join('\n');
const c=await ask(sys,txt.value),ideas=JSON.parse(c.slice(c.indexOf('{'),c.lastIndexOf('}')+1)).ideas;
if(!ideas||!ideas.length)throw new Error('La IA no devolvió ideas');if(ideas.length>max)throw new Error('El texto no cabe; divídelo en dos partes');
const clean=s=>String(s).replace(/[\\/:*?"<>|#^\[\]]/g,' ').trim().slice(0,50),name=clean(tema.value)||'Tema',stops=[];
ideas.forEach((d,k)=>{const it=spots[k].i;let n=name+' '+String(k+1).padStart(2,'0')+' '+clean(d.titulo),f=n+'.md',v=2;while(A.exists(f))f=n+' ('+v+++').md';
 if(!A.write(f,'# '+d.titulo+'\n\n'+d.contenido+'\n'))throw new Error('No se pudo guardar la nota');
 it.bindings={'':{blockId:f,title:f.slice(0,-3),boundAt:Date.now(),story:d.escena}};stops.push(it.id)});
pal.routes=[...(pal.routes||[]),{id:'route-'+Date.now().toString(36),name,stops}];pal.updatedAt=Date.now();
A.write(path,JSON.stringify(pal,null,1));
alert('Listo: '+ideas.length+' ideas colocadas. Entra a la casa y repasa la ruta "'+name+'".');location.reload();
}catch(e){est.textContent='Error: '+e.message;go.disabled=false}}}})();
