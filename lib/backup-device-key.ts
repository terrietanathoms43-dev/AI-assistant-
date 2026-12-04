// A non-extractable derived AES key is stored in this browser profile, never the passphrase.
export type BackupDeviceKey={key:CryptoKey;salt:Uint8Array<ArrayBuffer>;revision:string;digest:string;updatedAt:string};
async function database(){
 return new Promise<IDBDatabase>((resolve,reject)=>{
  const r=indexedDB.open("bubbli.account-backup.keys.v1",1);
  r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains("keys"))r.result.createObjectStore("keys");};
  r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error("Backup key storage is blocked."));
 });
}
async function transaction<T>(mode:IDBTransactionMode,action:(store:IDBObjectStore)=>IDBRequest<T>){
 const db=await database();
 try{return await new Promise<T>((resolve,reject)=>{
  const tx=db.transaction("keys",mode),req=action(tx.objectStore("keys"));
  tx.oncomplete=()=>resolve(req.result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);
 });}finally{db.close();}
}
export async function readBackupKey(owner:string):Promise<BackupDeviceKey|null>{return (await transaction("readonly",s=>s.get(owner)))??null;}
export async function storeBackupKey(owner:string,value:BackupDeviceKey){await transaction("readwrite",s=>s.put(value,owner));}
export async function removeBackupKey(owner:string){await transaction("readwrite",s=>s.delete(owner));}
