"use client";
import {createContext,useContext,useEffect,useRef,useState,type ReactNode} from "react";
import {useWorkspace} from "./provider";
import {backupDigest,deriveBackupKey,decryptBackup,encryptWithBackupKey,parseEnvelope} from "@/lib/account-backup";
import {readBackupKey,storeBackupKey,removeBackupKey,type BackupDeviceKey} from "@/lib/backup-device-key";
import {emptyWorkspace,readWorkspace} from "@/lib/workspace-storage";
type Remote={revision:string;updated_at:string;envelope?:string};
type Phase="loading"|"disabled"|"enabled"|"saving"|"conflict"|"error";
type BackupContext={phase:Phase;message:string;lastSaved:string;busy:boolean;enable:(password:string,copyDevice:boolean,allowReplace:boolean)=>Promise<void>;pause:()=>Promise<void>;deleteCloud:()=>Promise<void>};
const Context=createContext<BackupContext|null>(null);
class Conflict extends Error{}
async function request(owner:string,method:string,body?:unknown,revision?:string){
 const res=await fetch("/api/account-backup",{method,cache:"no-store",credentials:"same-origin",headers:{"x-bubbli-owner":owner,"Content-Type":"application/json",...(revision?{"x-bubbli-revision":revision}:{})},...(body?{body:JSON.stringify(body)}:{})});
 const data=await res.json();if(res.status===409)throw new Conflict("Cloud backup changed on another device. Unlock and restore it before backing up again.");
 if(!res.ok)throw Error(data.error||"Cloud backup unavailable.");
 return data.backup as Remote|null;
}
export function AutoBackupProvider({children}:{children:ReactNode}){
 const workspace=useWorkspace(),owner=workspace.accountScope;
 const raw=JSON.stringify({version:workspace.version,messages:workspace.messages,selectedChats:workspace.selectedChats,topics:workspace.topics,assistantName:workspace.assistantName,threads:workspace.threads,activeThread:workspace.activeThread,lastImportedId:workspace.lastImportedId});
 const [phase,setPhase]=useState<Phase>(owner?"loading":"disabled"),[message,setMessage]=useState(""),[lastSaved,setLastSaved]=useState(""),[busy,setBusy]=useState(false),[pulse,setPulse]=useState(0);
 const device=useRef<BackupDeviceKey|null>(null),locked=useRef(false),blocked=useRef(false);
 useEffect(()=>{
  if(!owner)return;
  let live=true;
  void readBackupKey(owner).then(record=>{if(!live)return;if(record&&localStorage.getItem("bubbli.workspace.v1."+owner)===null){blocked.current=true;setPhase("conflict");setMessage("Local workspace is missing. Unlock your cloud backup to restore it before saving.");setLastSaved(record.updatedAt);return;}device.current=record;setLastSaved(record?.updatedAt??"");setPhase(record?"enabled":"disabled");setPulse(p=>p+1);}).catch(()=>{if(live){setPhase("error");setMessage("This device cannot access its backup key. Local data is unchanged.");}});
  const refresh=()=>setPulse(p=>p+1);
  const interval=window.setInterval(refresh,15000);window.addEventListener("online",refresh);window.addEventListener("focus",refresh);
  return ()=>{live=false;window.clearInterval(interval);window.removeEventListener("online",refresh);window.removeEventListener("focus",refresh);};
 },[owner]);
 useEffect(()=>{
  if(!owner)return;
  const timer=window.setTimeout(()=>{
   const record=device.current;
   if(!record||locked.current||blocked.current||!navigator.onLine)return;
   locked.current=true;
   void (async()=>{
    try{
     const digest=await backupDigest(raw);
     if(digest===record.digest){setPhase("enabled");return;}
     setPhase("saving");
     const envelope=await encryptWithBackupKey(readWorkspace(raw),record.key,record.salt,owner);
     const remote=await request(owner,"POST",{envelope,expectedRevision:record.revision});
     if(!remote)throw Error("Backup not confirmed.");
     const updated={...record,revision:remote.revision,digest,updatedAt:remote.updated_at};
     device.current=updated;
     await storeBackupKey(owner,updated);
     setLastSaved(remote.updated_at);setMessage("");setPhase("enabled");
    }catch(e){
     if(e instanceof Conflict){blocked.current=true;setPhase("conflict");setMessage(e.message);}
     else{setPhase("error");setMessage("Automatic backup could not finish. Your local changes are safe; Bubbli will retry while open.");}
    }finally{locked.current=false;}
   })();
  },900);
  return ()=>window.clearTimeout(timer);
 },[owner,raw,pulse]);
 async function enable(password:string,copyDevice:boolean,allowReplace:boolean){
  if(!owner||locked.current)return;
  locked.current=true;setBusy(true);setMessage("");
  try{
   if(password.length<12||password.length>256)throw Error("Use a backup passphrase of 12–256 characters.");
   const local=workspace.readBackupSource(false);if(!local)throw Error("Workspace not available.");
   const remote=await request(owner,"GET");
   let salt:Uint8Array<ArrayBuffer>,state=local;
   if(remote?.envelope){
    salt=parseEnvelope(remote.envelope).salt;
    state=await decryptBackup(remote.envelope,password,owner).catch(()=>{throw Error("Could not unlock the backup. Check your passphrase.");});
    if(copyDevice)throw Error("A cloud backup already exists. Restore it first; the old device copy stays intact.");
   }else{
    salt=crypto.getRandomValues(new Uint8Array(16));
    if(copyDevice){const old=workspace.readBackupSource(true);if(!old)throw Error("No previous device workspace found.");state=old;}
   }
   if(JSON.stringify(local)!==JSON.stringify(state)||localStorage.getItem("bubbli.workspace.v1."+owner)===null){
    if(JSON.stringify(local)!==JSON.stringify(state)&&JSON.stringify(local)!==JSON.stringify(emptyWorkspace())&&!allowReplace)throw Error("Confirm replacement of this account's local workspace first. The old device workspace is not deleted.");
    // Re-read immediately before restore: do not clobber changes made while decrypting.
    if(JSON.stringify(workspace.readBackupSource(false))!==JSON.stringify(local))throw Error("Local workspace changed. Try again.");
    if(!workspace.restoreBackup(state))throw Error("Local restore failed. Existing data is unchanged.");
   }
   const key=await deriveBackupKey(password,salt);
   const digest=await backupDigest(JSON.stringify(state));
   const saved=remote??await request(owner,"POST",{envelope:await encryptWithBackupKey(state,key,salt,owner),expectedRevision:null});
   if(!saved)throw Error("Cloud backup not confirmed.");
   const record={key,salt,revision:saved.revision,digest,updatedAt:saved.updated_at};
   await storeBackupKey(owner,record);device.current=record;blocked.current=false;
   setLastSaved(record.updatedAt);setPhase("enabled");setMessage("Automatic backups are on for this device.");
  }catch(e){setMessage(e instanceof Error?e.message:"Could not enable backups.");}
  finally{locked.current=false;setBusy(false);setPulse(p=>p+1);}
 }
 async function pause(){
  if(!owner||locked.current)return;
  locked.current=true;setBusy(true);
  try{await removeBackupKey(owner);device.current=null;blocked.current=false;setPhase("disabled");setMessage("Automatic backups paused on this device. The existing cloud backup is kept.");}
  catch{setMessage("Unable to pause backups. Try again.");}
  finally{locked.current=false;setBusy(false);}
 }
 async function deleteCloud(){
  if(!owner||locked.current)return;
  locked.current=true;setBusy(true);
  try{const remote=await request(owner,"GET");if(remote)await request(owner,"DELETE",undefined,remote.revision);
   await removeBackupKey(owner);device.current=null;blocked.current=false;setLastSaved("");setPhase("disabled");setMessage("Cloud backup deleted. Local data remains on this device.");
  }catch{setMessage("Could not complete cloud deletion. Check again.");}
  finally{locked.current=false;setBusy(false);}
 }
 return <Context.Provider value={{phase,message,lastSaved,busy,enable,pause,deleteCloud}}>{children}</Context.Provider>;
}
export function useAutoBackup(){return useContext(Context);}
