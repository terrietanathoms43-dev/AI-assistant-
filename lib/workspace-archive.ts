import {workspacePages,restorePages} from "./workspace-pages.ts";
import {deriveBackupKey} from "./account-backup.ts";
import {readWorkspace,type SavedWorkspace} from "./workspace-storage.ts";
import {cloudMeta,downloadCloud,SyncConflict} from "./account-sync.ts";
const enc=new TextEncoder(),dec=new TextDecoder("utf-8",{fatal:true});
type Ref={id:string;hash:string};
type Manifest={v:1;refs:Ref[]};
type Head={revision:string;updated_at:string;archive:boolean};
function b64(a:Uint8Array){let s="";for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode(...a.subarray(i,i+8192));return btoa(s);}
function from64(s:string){return Uint8Array.from(atob(s),c=>c.charCodeAt(0));}
async function hash(s:string){return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",enc.encode(s))),b=>b.toString(16).padStart(2,"0")).join("");}
async function seal(raw:string,key:CryptoKey,aad:string){
 const iv=crypto.getRandomValues(new Uint8Array(12));const compressed=await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer();
 const data=await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:enc.encode(aad)},key,compressed);
 return b64(iv)+"."+b64(new Uint8Array(data));
}
async function open(value:string,key:CryptoKey,aad:string,max:number){
 const [i,c,...rest]=value.split(".");if(rest.length||!i||!c)throw Error("Invalid encrypted archive.");const iv=from64(i);if(iv.length!==12)throw Error("Invalid archive nonce.");
 const data=await crypto.subtle.decrypt({name:"AES-GCM",iv,additionalData:enc.encode(aad)},key,from64(c));
 const reader=new Blob([data]).stream().pipeThrough(new DecompressionStream("gzip")).getReader();let raw="";
 try{for(;;){const {done,value}=await reader.read();if(done)break;raw+=dec.decode(value,{stream:true});if(raw.length>max){await reader.cancel();throw Error("Archive object exceeds size limit.");}}return raw+dec.decode();}finally{reader.releaseLock();}
}
async function call(owner:string,method:string,suffix="",payload?:unknown,revision?:string){
 const res=await fetch("/api/workspace-archive"+suffix,{method,credentials:"same-origin",cache:"no-store",headers:{"x-bubbli-owner":owner,"Content-Type":"application/json",...(revision?{"x-bubbli-revision":revision}:{})},...(payload===undefined?{}:{body:JSON.stringify(payload)})});
 const data=await res.json();if(res.status===409)throw new SyncConflict("Cloud workspace changed on another device.");if(!res.ok)throw Error(data.error||"Archive unavailable.");return data;
}
export async function archiveHead(owner:string):Promise<Head|null>{return (await call(owner,"GET")).head??null;}
async function manifestRaw(owner:string,head:Head){return (await call(owner,"GET","?revision="+encodeURIComponent(head.revision))).manifest as string;}
function parseManifest(raw:string){const v=JSON.parse(raw);if(v.v!==3||typeof v.salt!=="string"||typeof v.data!=="string")throw Error("Invalid archive manifest.");const salt=from64(v.salt);if(salt.length!==16)throw Error("Invalid archive salt.");return {salt,data:v.data as string};}
async function manifest(owner:string,head:Head,key:CryptoKey){const m=parseManifest(await manifestRaw(owner,head));const x=JSON.parse(await open(m.data,key,"Bubbli archive manifest:"+owner,20_000_000)) as Manifest;
 if(x.v!==1||!Array.isArray(x.refs)||!x.refs.length||x.refs.some(r=>!r||typeof r.id!=="string"||!(/^[0-9a-f-]{36}$/i).test(r.id)||typeof r.hash!=="string"||!(/^[a-f0-9]{64}$/).test(r.hash)))throw Error("Invalid archive index.");return {refs:x.refs,salt:m.salt};}
export async function archiveSalt(owner:string,head:Head){if(head.archive)return parseManifest(await manifestRaw(owner,head)).salt;const m=await cloudMeta(owner);if(!m||m.revision!==head.revision)throw new SyncConflict("Cloud changed.");const {parseEnvelope}=await import("./account-backup.ts");return parseEnvelope(await downloadCloud(owner,m)).salt;}
export async function readArchive(owner:string,head:Head,key:CryptoKey):Promise<SavedWorkspace>{
 if(!head.archive){const m=await cloudMeta(owner);if(!m||m.revision!==head.revision)throw new SyncConflict("Cloud changed.");const {decryptWithBackupKey}=await import("./account-backup.ts");return decryptWithBackupKey(await downloadCloud(owner,m),key,owner);}
 const {refs}=await manifest(owner,head,key),pages:string[]=[];
 for(let i=0;i<refs.length;i+=4){const group=await Promise.all(refs.slice(i,i+4).map(async ref=>{const r=await call(owner,"GET","?revision="+encodeURIComponent(head.revision)+"&object="+encodeURIComponent(ref.id));const raw=await open(r.ciphertext,key,"Bubbli archive object:"+owner+":"+ref.id,3_000_000);if(await hash(raw)!==ref.hash)throw Error("Archive integrity check failed.");return raw;}));pages.push(...group);}
 return readWorkspace(JSON.stringify(restorePages(pages)));
}
export async function unlockArchive(owner:string,head:Head,password:string){const salt=await archiveSalt(owner,head),key=await deriveBackupKey(password,salt);return {salt,key,state:await readArchive(owner,head,key)};}
export async function writeArchive(owner:string,state:SavedWorkspace,key:CryptoKey,salt:Uint8Array<ArrayBuffer>,expected:Head|null){
 const old=expected?.archive?await manifest(owner,expected,key):null;const reusable=new Map<string,Ref[]>();for(const ref of old?.refs??[]){const a=reusable.get(ref.hash)??[];a.push(ref);reusable.set(ref.hash,a);}
 const pages=workspacePages(state),refs:Ref[]=[];
 for(let i=0;i<pages.length;i+=4){const group=await Promise.all(pages.slice(i,i+4).map(async raw=>{const digest=await hash(raw),prior=reusable.get(digest)?.shift();if(prior)return prior;const id=crypto.randomUUID(),ciphertext=await seal(raw,key,"Bubbli archive object:"+owner+":"+id);if(ciphertext.length>1_000_000)throw Error("An archive page exceeds the transfer limit.");await call(owner,"POST","",{action:"object",id,ciphertext});return {id,hash:digest};}));refs.push(...group);}
 const data=await seal(JSON.stringify({v:1,refs}),key,"Bubbli archive manifest:"+owner);const revision=crypto.randomUUID(),raw=JSON.stringify({v:3,salt:b64(salt),data});
 const r=await call(owner,"POST","",{action:"commit",revision,expected:expected?.revision??null,manifest:raw,objects:refs.map(r=>r.id)});
 if(r.head?.revision!==revision)throw Error("Archive commit not confirmed.");return r.head as Head;
}
export async function removeArchive(owner:string,revision:string){await call(owner,"DELETE","",undefined,revision);}
