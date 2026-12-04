import {readWorkspace,type SavedWorkspace} from "./workspace-storage.ts";
export const MAX_ENVELOPE_CHARS=4_000_000;
const encoder=new TextEncoder();
const iterations=600_000;
function b64(bytes:Uint8Array){let value="";for(let i=0;i<bytes.length;i+=8192)value+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(value);}
function bytes(value:string){return Uint8Array.from(atob(value),c=>c.charCodeAt(0));}
function validPassword(password:string){return password.length>=12&&password.length<=256;}
export async function deriveBackupKey(password:string,salt:Uint8Array<ArrayBuffer>){
 if(!validPassword(password))throw Error("Use a backup passphrase of 12–256 characters.");
 const base=await crypto.subtle.importKey("raw",encoder.encode(password),"PBKDF2",false,["deriveKey"]);
 return crypto.subtle.deriveKey({name:"PBKDF2",hash:"SHA-256",salt,iterations},base,{name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
}
export function parseEnvelope(raw:string){
 if(raw.length>MAX_ENVELOPE_CHARS)throw Error("Backup exceeds the size limit.");
 const value=JSON.parse(raw) as {v?:unknown;salt?:unknown;iv?:unknown;ciphertext?:unknown};
 if(!value||value.v!==1||typeof value.salt!=="string"||typeof value.iv!=="string"||typeof value.ciphertext!=="string"||! /^[A-Za-z0-9+/]+={0,2}$/.test(value.ciphertext)||value.ciphertext.length%4!==0)throw Error("Invalid backup.");
 const salt=bytes(value.salt),iv=bytes(value.iv),ciphertext=bytes(value.ciphertext);
 if(salt.length!==16||iv.length!==12||ciphertext.length<17)throw Error("Invalid backup.");
 return {salt,iv,ciphertext};
}
export async function encryptBackup(state:SavedWorkspace,password:string,owner:string){
 const raw=JSON.stringify(state);readWorkspace(raw);
 const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
 const derived=await deriveBackupKey(password,salt);
 const ciphertext=await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:encoder.encode("Bubbli account backup v1:"+owner)},derived,encoder.encode(raw));
 const result=JSON.stringify({v:1,salt:b64(salt),iv:b64(iv),ciphertext:b64(new Uint8Array(ciphertext))});
 if(result.length>MAX_ENVELOPE_CHARS)throw Error("Workspace exceeds the encrypted cloud backup size limit. Local data remains intact.");
 return result;
}
export async function decryptBackup(raw:string,password:string,owner:string):Promise<SavedWorkspace>{
 const {salt,iv,ciphertext}=parseEnvelope(raw);
 const derived=await deriveBackupKey(password,salt);
 const plaintext=await crypto.subtle.decrypt({name:"AES-GCM",iv,additionalData:encoder.encode("Bubbli account backup v1:"+owner)},derived,ciphertext);
 return readWorkspace(new TextDecoder("utf-8",{fatal:true}).decode(plaintext));
}

export async function encryptWithBackupKey(state:SavedWorkspace,derived:CryptoKey,salt:Uint8Array<ArrayBuffer>,owner:string){
 const raw=JSON.stringify(state);readWorkspace(raw);
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const ciphertext=await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:encoder.encode("Bubbli account backup v1:"+owner)},derived,encoder.encode(raw));
 const result=JSON.stringify({v:1,salt:b64(salt),iv:b64(iv),ciphertext:b64(new Uint8Array(ciphertext))});
 if(result.length>MAX_ENVELOPE_CHARS)throw Error("Workspace exceeds the encrypted cloud backup size limit. Local data remains intact.");
 return result;
}
export async function backupDigest(raw:string){return b64(new Uint8Array(await crypto.subtle.digest("SHA-256",encoder.encode(raw))));}
