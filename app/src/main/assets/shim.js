// Sustituto mínimo de la API de Obsidian
const A = window.Android;
const E = HTMLElement.prototype;
E.createEl = function(tag, o = {}, cb){ const e = document.createElement(tag); if(typeof o==='string') o={cls:o};
  if(o.cls) e.className=[].concat(o.cls).join(' '); if(o.text!=null) e.textContent=o.text;
  for(const k in (o.attr||{})) e.setAttribute(k,o.attr[k]); for(const k of ['type','value','href','title','placeholder']) if(o[k]!=null) e[k]=o[k];
  this.appendChild(e); cb&&cb(e); return e; };
E.createDiv=function(o,c){return this.createEl('div',o,c)}; E.createSpan=function(o,c){return this.createEl('span',o,c)};
E.empty=function(){this.replaceChildren()}; E.addClass=function(...c){this.classList.add(...c)}; E.removeClass=function(...c){this.classList.remove(...c)};
E.toggleClass=function(c,v){this.classList.toggle(c,v)}; E.setText=function(t){this.textContent=t}; E.setAttr=function(k,v){this.setAttribute(k,v)};
E.show=function(){this.style.display=''}; E.hide=function(){this.style.display='none'}; E.isShown=function(){return !!this.offsetParent};
for(const [k,get] of [['doc',function(){return this.ownerDocument}],['win',function(){return window}]])
  Object.defineProperty(Node.prototype,k,{configurable:true,get,set(v){Object.defineProperty(this,k,{value:v,writable:true,configurable:true,enumerable:true})}});
Node.prototype.instanceOf=function(T){return this instanceof T};
window.activeDocument=document; window.activeWindow=window;

// ---------- archivos ----------
const norm=p=>p.replace(/\\/g,'/').replace(/\/+/g,'/').replace(/^\/|\/$/g,'')||'/';
const b64=buf=>{const u=new Uint8Array(buf);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)};
const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer;
class TAbstractFile{constructor(path,parent){this.path=path;this.name=path.split('/').pop()||'';this.parent=parent}}
class TFolder extends TAbstractFile{children=[]}
class TFile extends TAbstractFile{constructor(path,parent,mtime,size){super(path,parent);const i=this.name.lastIndexOf('.');
  this.basename=i<0?this.name:this.name.slice(0,i);this.extension=i<0?'':this.name.slice(i+1);this.stat={mtime,ctime:mtime,size}}}
function tree(){const root=new TFolder('/',null),map=new Map([['',root]]);
  for(const e of JSON.parse(A.list())){const i=e.p.lastIndexOf('/'),par=map.get(i<0?'':e.p.slice(0,i))||root;
    const n=e.d?new TFolder(e.p,par):new TFile(e.p,par,e.m,e.s);par.children.push(n);map.set(e.p,n)}
  return {root,map}}
const subs={};
const emit=(ev,...a)=>(subs[ev]||[]).forEach(r=>r.cb(...a));
const writeText=(p,t)=>{const nuevo=!A.exists(p);if(!A.write(p,t))throw new Error('No se pudo guardar '+p);setTimeout(()=>{const f=vault.getFileByPath(p);f&&emit(nuevo?'create':'modify',f)})};
const vault={
  adapter:{exists:async p=>A.exists(norm(p)),mkdir:async p=>{A.mkdir(norm(p))},read:async p=>A.read(norm(p)),
    readBinary:async p=>unb64(A.readB64(norm(p))),write:async(p,t)=>writeText(norm(p),t),
    writeBinary:async(p,b)=>{A.writeB64(norm(p),b64(b))},remove:async p=>{A.remove(norm(p))}},
  getName:()=>'Mi Palacio', getRoot:()=>tree().root,
  getFileByPath:p=>{const f=tree().map.get(p);return f instanceof TFile?f:null},
  getFolderByPath:p=>{const f=tree().map.get(p);return f instanceof TFolder?f:null},
  getAllFolders:(r)=>[...tree().map.values()].filter(f=>f instanceof TFolder&&(r||f.path!=='/')),
  getMarkdownFiles:()=>[...tree().map.values()].filter(f=>f instanceof TFile&&f.extension==='md'&&!f.path.startsWith('KMind Palace/')),
  cachedRead:async f=>A.read(f.path),
  process:async(f,fn)=>{const t=fn(A.read(f.path));writeText(f.path,t);return t},
  createBinary:async(p,b)=>{A.writeB64(p,b64(b));return vault.getFileByPath(p)},
  on:(ev,cb)=>{const r={ev,cb};(subs[ev]||=[]).push(r);return r},
  offref:r=>{subs[r.ev]=(subs[r.ev]||[]).filter(x=>x!==r)}
};
function cache(f){const L=A.read(f.path).split('\n'),headings=[],sections=[],listItems=[];
  const pos=(a,b)=>({start:{line:a},end:{line:b}}), id=t=>(t.match(/\s\^([\w-]+)\s*$/)||[])[1];
  for(let i=0;i<L.length;i++){const l=L[i];if(!l.trim())continue;let m;
    if(m=l.match(/^(#{1,6})\s+(.*)/)){headings.push({level:m[1].length,heading:m[2],position:pos(i,i)});sections.push({type:'heading',position:pos(i,i)})}
    else if(/^\s*([-*+]|\d+\.)\s/.test(l))listItems.push({id:id(l),position:pos(i,i)});
    else{let j=i;while(L[j+1]&&L[j+1].trim()&&!/^(#|\s*([-*+]|\d+\.)\s)/.test(L[j+1]))j++;sections.push({type:'paragraph',id:id(L[j]),position:pos(i,j)});i=j}}
  return {headings,sections,listItems}}

// ---------- interfaz ----------
class Component{constructor(){this._c=[]}load(){}onunload(){}register(f){this._c.push(f)}registerEvent(){}registerDomEvent(t,e,f){t.addEventListener(e,f)}registerInterval(i){return i}unload(){this._c.splice(0).forEach(f=>f());this.onunload()}}
class Notice{constructor(m,ms=4000){const d=document.body.createDiv({cls:'toast',text:String(m)});setTimeout(()=>d.remove(),ms||4000)}}
class SuggestModal{constructor(app){this.app=app;this.ph=''}setPlaceholder(p){this.ph=p}
  open(){const o=this.el=document.body.createDiv({cls:'ov'});o.createEl('button',{text:'✕ Cancelar'}).onclick=()=>this.close();
    const q=o.createEl('input',{placeholder:this.ph}),l=o.createDiv({cls:'l'});
    const draw=()=>{l.empty();for(const it of this.getSuggestions(q.value).slice(0,100)){const r=l.createDiv({cls:'i'});this.renderSuggestion(it,r);
      r.onclick=()=>{this.onChooseSuggestion(it);this.close()}}};q.oninput=draw;draw()}
  close(){this.el.remove();this.onClose()}onClose(){}}
class FuzzySuggestModal extends SuggestModal{getSuggestions(q){return this.getItems().filter(i=>this.getItemText(i).toLowerCase().includes(q.toLowerCase()))}
  renderSuggestion(i,el){el.setText(this.getItemText(i))}onChooseSuggestion(i){this.onChooseItem(i)}}
function editor(path){const o=document.body.createDiv({cls:'ov'}),t=o.createEl('textarea');t.value=A.read(path);
  const b=o.createEl('button',{text:'Guardar y cerrar'});b.onclick=()=>{writeText(path,t.value);o.remove()}}
document.getElementById('notes').onclick=()=>{const o=document.body.createDiv({cls:'ov'});
  o.createEl('button',{text:'✕ Cerrar'}).onclick=()=>o.remove();
  o.createEl('button',{text:'+ Nueva nota'}).onclick=()=>{const n=(prompt('Título de la nota')||'').replace(/[\\/:*?"<>|]/g,'').trim();if(!n)return;
    const p=n+'.md';if(!A.exists(p))writeText(p,'');o.remove();editor(p)};
  const l=o.createDiv({cls:'l'});for(const f of vault.getMarkdownFiles())l.createDiv({cls:'i',text:f.path.replace(/\.md$/,'')}).onclick=()=>{o.remove();editor(f.path)}};

class ItemView extends Component{constructor(leaf){super();this.leaf=leaf;this.app=leaf.app;this.contentEl=document.getElementById('root').createDiv({cls:'view'})}
  getState(){return{}}async setState(){}}
const views={},leaves=[];
const workspace={onLayoutReady:f=>setTimeout(f),getLeavesOfType:t=>leaves.filter(l=>l.type===t),revealLeaf:async()=>{},requestSaveLayout(){},trigger(){},
  openLinkText:async link=>{const n=link.split('#')[0];const p=A.exists(n)?n:n+'.md';A.exists(p)&&editor(p)},
  getLeaf:()=>({app,async setViewState(s){this.type=s.type;this.view=views[s.type](this);leaves.push(this);await this.view.onOpen();await this.view.setState(s.state||{},{})}})};
const app={vault,workspace,
  metadataCache:{getFileCache:cache,getFirstLinkpathDest:n=>[...tree().map.values()].find(f=>f.name===n)||null},
  fileManager:{getAvailablePathForAttachment:async n=>'adjuntos/'+n},
  loadLocalStorage:k=>localStorage.getItem(k),saveLocalStorage:(k,v)=>v==null?localStorage.removeItem(k):localStorage.setItem(k,v)};

class Plugin extends Component{constructor(){super();this.app=app;this.manifest={id:'kmind-palace'}}
  async loadData(){return A.exists('.data.json')?JSON.parse(A.read('.data.json')):null}
  async saveData(d){A.write('.data.json',JSON.stringify(d))}
  registerView(t,f){views[t]=f}addRibbonIcon(){}addCommand(){}addSettingTab(){}registerHoverLinkSource(){}}
class PluginSettingTab{constructor(a){this.app=a;this.containerEl=document.createElement('div')}}
const chain=()=>new Proxy(function(){},{get:(t,k,r)=>k==='then'?undefined:()=>r});
const Setting=function(){return chain()};

const obsidian={ItemView,Notice,Plugin,PluginSettingTab,Setting,SuggestModal,FuzzySuggestModal,Component,TFile,TFolder,
  Platform:{isMobile:true,isDesktop:false,isAndroidApp:true},addIcon(){},getLanguage:()=>'en',normalizePath:norm,
  MarkdownRenderer:{render:async(a,md,el)=>{el.createDiv({text:md}).style.whiteSpace='pre-wrap'}},
  debounce:(f,ms,reset)=>{let t;return(...a)=>{if(t&&!reset)return;clearTimeout(t);t=setTimeout(()=>{t=null;f(...a)},ms)}},
  requestUrl:async o=>{const r=await fetch(o.url,{method:o.method,headers:o.headers,body:o.body}),b=await r.arrayBuffer();return{status:r.status,arrayBuffer:b,text:new TextDecoder().decode(b)}}};

window.module={exports:{}};window.exports=module.exports;window.require=()=>obsidian;
const s=document.createElement('script');s.src='main.js';
s.onload=async()=>{try{const P=module.exports.default,p=new P();await p.onload();await p.open()}catch(e){document.body.createDiv({cls:'ov',text:'Error: '+(e.stack||e)})}};
document.body.appendChild(s);
