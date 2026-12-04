"use client";
import {createContext,useContext,useEffect,useRef,useState,type ReactNode} from "react";
import {useWorkspace} from "./provider";
import {backupDigest,deriveBackupKey,decryptBackup,decryptWithBackupKey,encryptWithBackupKey,parseEnvelope} from "@/lib/account-backup";
import {readBackupKey,storeBackupKey,removeBackupKey,type BackupDeviceKey} from "@/lib/backup-device-key";
import {emptyWorkspace} from "@/lib/workspace-storage";
import {cloudMeta,downloadCloud,uploadCloud,deleteCloud as removeCloud,SyncConflict} from "@/lib/account-sync";
type Phase="loading"|"disabled"|"enabled"|"saving"|"conflict"|"error";
type BackupContext={phase:Phase;message:string;lastSaved:string;busy:boolean;enable:(password:string,copyDevice:boolean,allowReplace:boolean)=>Promise<void>;pause:()=>Promise<void>;deleteCloud:()=>Promise<void>};
const Context=createContext<BackupContext|null>(null);
function sameSalt(a:Uint8Array,b:Uint8Array){return a.length===b.length&&a.every((v,i)=>v===b[i]);}
export function AutoBackupProvider({children}:{children:ReactNode}){
 const workspace=useWorkspace(),owner=workspace.accountScope;
 const raw=JSON.stringify({version:workspace.version,messages:workspace.messages,selectedChats:workspace.selectedChats,topics:workspace.topics,assistantName:workspace.assistantName,threads:workspace.threads,activeThread:workspace.activeThread,lastImportedId:workspace.lastImportedId});
 const [phase,setPhase]=useState<Phase>(owner?"loading":"disabled"),[message,setMessage]=useState(""),[lastSaved,setLastSaved]=useState(""),[busy,setBusy]=useState(false),[pulse,setPulse]=useState(0);
 const device=useRef<BackupDeviceKey|null>(null),locked=useRef(false),blocked=useRef(false);
 const latest=useRef(workspace);
 useEffect(()=>{latest.current=workspace;},[workspace]);
 useEffect(()=>{
  if(!owner)return;
  let live=true;
  void readBackupKey(owner).then(record=>{if(!live)return;if(record&&!latest.current.hasStoredWorkspace){blocked.current=true;setPhase("conflict");setMessage("Local workspace is missing. Unlock your cloud backup to restore it before saving.");setLastSaved(record.updatedAt);return;}device.current=record;setLastSaved(record?.updatedAt??"");setPhase(record?"enabled":"disabled");setPulse(p=>p+1);}).catch(()=>{if(live){setPhase("error");setMessage("This device cannot access its backup key. Local data is unchanged.");}});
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
     const local=await latest.current.readBackupSource(false);if(!local)throw Error("Local workspace unavailable.");
     const localRaw=JSON.stringify(local),digest=await backupDigest(localRaw);
     const remote=await cloudMeta(owner);
     if(!remote){blocked.current=true;setPhase("conflict");setMessage("Cloud copy was removed. Local data remains safe. Unlock to explicitly resume sync.");return;}
     if(remote.revision!==record.revision){
      const envelope=await downloadCloud(owner,remote);
      const info=parseEnvelope(envelope);
      if(!sameSalt(info.salt,record.salt))throw new SyncConflict("Cloud recovery key changed. Unlock before continuing.");
      const state=await decryptWithBackupKey(envelope,record.key,owner);
      const incomingDigest=await backupDigest(JSON.stringify(state));
      // An upload whose confirmation was lost can be reconciled without uploading again.
      if(incomingDigest!==digest){
       if(digest!==record.digest)throw new SyncConflict("Both devices have unsynced changes. Local data is preserved; review before restoring.");
       if(JSON.stringify(await latest.current.readBackupSource(false))!==localRaw)throw new SyncConflict("Local workspace changed during download.");
       if(!await latest.current.restoreBackup(state))throw new SyncConflict("Local workspace changed during restore.");
      }
      const updated={...record,revision:remote.revision,digest:incomingDigest,updatedAt:remote.updated_at};
      await storeBackupKey(owner,updated);device.current=updated;setLastSaved(remote.updated_at);setMessage("");setPhase("enabled");return;
     }
     if(digest===record.digest){setMessage("");setPhase("enabled");return;}
     setPhase("saving");
     const envelope=await encryptWithBackupKey(local,record.key,record.salt,owner);
     const saved=await uploadCloud(owner,envelope,record.revision);
     const updated={...record,revision:saved.revision,digest,updatedAt:saved.updated_at};
     await storeBackupKey(owner,updated);device.current=updated;
     setLastSaved(saved.updated_at);setMessage("");setPhase("enabled");
    }catch(e){
     if(e instanceof SyncConflict){blocked.current=true;setPhase("conflict");setMessage(e.message);}
     else{setPhase("error");setMessage("Automatic sync could not finish. Your local changes are safe; Bubbli will retry while open.");}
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
   const local=await latest.current.readBackupSource(false);if(!local)throw Error("Workspace not available.");
   const remote=await cloudMeta(owner);
   let salt:Uint8Array<ArrayBuffer>,state=local;
   if(remote){
    const envelope=await downloadCloud(owner,remote);
    salt=parseEnvelope(envelope).salt;
    state=await decryptBackup(envelope,password,owner).catch(()=>{throw Error("Could not unlock the backup. Check your passphrase.");});
    if(copyDevice)throw Error("A cloud backup already exists. Restore it first; the old device copy stays intact.");
   }else{
    salt=crypto.getRandomValues(new Uint8Array(16));
    if(copyDevice){const old=await latest.current.readBackupSource(true);if(!old)throw Error("No previous device workspace found.");state=old;}
   }
   if(JSON.stringify(local)!==JSON.stringify(state)||!latest.current.hasStoredWorkspace){
    if(JSON.stringify(local)!==JSON.stringify(state)&&JSON.stringify(local)!==JSON.stringify(emptyWorkspace())&&!allowReplace)throw Error("Confirm replacement of this account's local workspace first. The old device workspace is not deleted.");
    // Re-read immediately before restore: do not clobber changes made while decrypting.
    if(JSON.stringify(await workspace.readBackupSource(false))!==JSON.stringify(local))throw Error("Local workspace changed. Try again.");
    if(!await latest.current.restoreBackup(state))throw Error("Local restore failed. Existing data is unchanged.");
   }
   const key=await deriveBackupKey(password,salt);
   const digest=await backupDigest(JSON.stringify(state));
   const saved=remote??await uploadCloud(owner,await encryptWithBackupKey(state,key,salt,owner),null);
   if(!saved)throw Error("Cloud backup not confirmed.");
   const record={key,salt,revision:saved.revision,digest,updatedAt:saved.updated_at};
   await storeBackupKey(owner,record);device.current=record;blocked.current=false;
   setLastSaved(record.updatedAt);setPhase("enabled");setMessage("Automatic encrypted cloud sync is on for this device.");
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
  try{const remote=await cloudMeta(owner);if(remote)await removeCloud(owner,remote.revision);
   await removeBackupKey(owner);device.current=null;blocked.current=false;setLastSaved("");setPhase("disabled");setMessage("Cloud backup deleted. Local data remains on this device.");
  }catch{setMessage("Could not complete cloud deletion. Check again.");}
  finally{locked.current=false;setBusy(false);}
 }
 return <Context.Provider value={{phase,message,lastSaved,busy,enable,pause,deleteCloud}}>{children}</Context.Provider>;
}
export function useAutoBackup(){return useContext(Context);}
