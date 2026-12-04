import {workspacePages,restorePages} from "./workspace-pages";
import {readWorkspace} from "./workspace-storage";
// Revision and all changed pages commit atomically. Legacy single-row data remains readable.
type Row={raw:string;revision:string};
type Head={revision:string;raw?:string;pageCount?:number};
async function db(){return new Promise<IDBDatabase>((resolve,reject)=>{const req=indexedDB.open("bubbli.workspaces.v2",2);req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains("workspaces"))req.result.createObjectStore("workspaces");if(!req.result.objectStoreNames.contains("pages"))req.result.createObjectStore("pages");};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error("Workspace database blocked. Close other Bubbli tabs."));});}
export async function readStoredRevision(key:string):Promise<string|null>{const d=await db();try{return await new Promise<string|null>((resolve,reject)=>{const tx=d.transaction("workspaces","readonly"),r=tx.objectStore("workspaces").get(key);tx.oncomplete=()=>resolve(r.result?.revision??null);tx.onabort=tx.onerror=()=>reject(tx.error);});}finally{d.close();}}
export async function readStoredWorkspace(key:string):Promise<Row|null>{
 const d=await db();try{return await new Promise<Row|null>((resolve,reject)=>{
 const tx=d.transaction(["workspaces","pages"],"readonly"),r=tx.objectStore("workspaces").get(key);let result:Row|null=null;let head:Head|undefined;const pages:string[]=[];
 r.onsuccess=()=>{head=r.result;if(!head)return;if(typeof head.raw==="string"){result={revision:head.revision,raw:head.raw};return;}if(!Number.isSafeInteger(head.pageCount)||!head.pageCount||head.pageCount<1){tx.abort();return;}const store=tx.objectStore("pages");for(let i=0;i<head.pageCount;i++){const req=store.get([key,i]);req.onsuccess=()=>{if(typeof req.result!=="string"){tx.abort();return;}pages[i]=req.result;};}};
 tx.oncomplete=()=>{try{resolve(result??(head?{revision:head.revision,raw:JSON.stringify(restorePages(pages))}:null));}catch(e){reject(e);}};tx.onabort=tx.onerror=()=>reject(tx.error??Error("Workspace pages unavailable."));
 });}finally{d.close();}
}
export async function saveStoredWorkspace(key:string,raw:string,expected:string|null):Promise<Row>{
 const pages=workspacePages(readWorkspace(raw));const d=await db();try{return await new Promise<Row>((resolve,reject)=>{
 const tx=d.transaction(["workspaces","pages"],"readwrite"),store=tx.objectStore("workspaces"),ps=tx.objectStore("pages"),r=store.get(key);const next={revision:crypto.randomUUID(),pageCount:pages.length};let conflict=false;
 const abort=()=>{try{tx.abort();}catch{/* already aborted */}};
 r.onsuccess=()=>{const old:Head|undefined=r.result;if((old?.revision??null)!==expected){conflict=true;abort();return;}try{
 for(let i=0;i<pages.length;i++){const req=ps.get([key,i]);req.onsuccess=()=>{try{if(req.result!==pages[i])ps.put(pages[i],[key,i]);}catch{abort();}};}
 for(let i=pages.length;i<(old?.pageCount??0);i++)ps.delete([key,i]);store.put(next,key);
 }catch{abort();}};
 tx.oncomplete=()=>resolve({raw,revision:next.revision});tx.onabort=tx.onerror=()=>reject(Error(conflict?"Workspace changed elsewhere. Reopen Bubbli.":"Unable to save workspace."));
 });}finally{d.close();}
}
export async function loadStoredWorkspace(key:string):Promise<Row|null>{
 const found=await readStoredWorkspace(key);if(found)return found;const legacy=localStorage.getItem(key);if(legacy===null)return null;
 try{return await saveStoredWorkspace(key,legacy,null);}catch(e){const migrated=await readStoredWorkspace(key);if(migrated)return migrated;throw e;}
}
