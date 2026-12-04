export type CloudManifest={revision:string;updated_at:string;chunk_count:number|null;envelope_chars:number|null;envelope_sha256:string|null};
export class SyncConflict extends Error{}
export const CHUNK_SIZE=1_000_000;
export const MAX_CHUNKS=80;
export async function envelopeHash(value:string){return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value))),b=>b.toString(16).padStart(2,"0")).join("");}
export function splitEnvelope(value:string){if(value.length<100||value.length>CHUNK_SIZE*MAX_CHUNKS)throw Error("Encrypted workspace exceeds cloud capacity.");const chunks:string[]=[];for(let i=0;i<value.length;i+=CHUNK_SIZE)chunks.push(value.slice(i,i+CHUNK_SIZE));return chunks;}
async function call(owner:string,method:string,suffix="",payload?:unknown,revision?:string){
 const r=await fetch("/api/account-sync"+suffix,{method,cache:"no-store",credentials:"same-origin",headers:{"x-bubbli-owner":owner,"Content-Type":"application/json",...(revision?{"x-bubbli-revision":revision}:{})},...(payload===undefined?{}:{body:JSON.stringify(payload)})});
 const data=await r.json();if(r.status===409)throw new SyncConflict("Cloud workspace changed on another device.");if(!r.ok)throw Error(data.error||"Cloud sync unavailable.");return data;
}
export async function cloudMeta(owner:string):Promise<CloudManifest|null>{return (await call(owner,"GET")).backup??null;}
export async function downloadCloud(owner:string,m:CloudManifest):Promise<string>{
 const suffix="?revision="+encodeURIComponent(m.revision);
 if(m.chunk_count===null){const x=await call(owner,"GET",suffix+"&legacy=1");if(typeof x.envelope!=="string")throw Error("Invalid cloud backup.");return x.envelope;}
 if(!Number.isInteger(m.chunk_count)||m.chunk_count<1||m.chunk_count>MAX_CHUNKS||typeof m.envelope_chars!=="number"||m.envelope_chars<100||m.envelope_chars>CHUNK_SIZE*MAX_CHUNKS||!m.envelope_sha256)throw Error("Invalid cloud manifest.");
 const chunks:string[]=[];
 for(let i=0;i<m.chunk_count;i+=3){const batch=await Promise.all(Array.from({length:Math.min(3,m.chunk_count-i)},(_,j)=>call(owner,"GET",suffix+"&part="+(i+j))));for(const x of batch){if(typeof x.ciphertext!=="string"||!x.ciphertext.length||x.ciphertext.length>CHUNK_SIZE)throw Error("Invalid encrypted part.");chunks.push(x.ciphertext);}}
 const envelope=chunks.join("");if(envelope.length!==m.envelope_chars||await envelopeHash(envelope)!==m.envelope_sha256)throw Error("Cloud integrity check failed.");
 return envelope;
}
export async function uploadCloud(owner:string,envelope:string,expected:string|null):Promise<CloudManifest>{
 const chunks=splitEnvelope(envelope),revision=crypto.randomUUID(),sha=await envelopeHash(envelope);
 for(let i=0;i<chunks.length;i+=3)await Promise.all(chunks.slice(i,i+3).map((ciphertext,j)=>call(owner,"POST","",{action:"part",revision,part:i+j,ciphertext})));
 const result=await call(owner,"POST","",{action:"commit",revision,expected,count:chunks.length,chars:envelope.length,sha});if(!result.backup||result.backup.revision!==revision)throw Error("Cloud commit not confirmed.");return result.backup;
}
export async function deleteCloud(owner:string,revision:string){await call(owner,"DELETE","",undefined,revision);}
