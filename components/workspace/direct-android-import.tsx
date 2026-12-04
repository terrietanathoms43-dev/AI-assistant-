"use client";
import {useEffect,useRef} from "react";
import {usePathname,useRouter} from "next/navigation";
import {useWorkspace} from "./provider";
import {selectArchive} from "@/lib/smart-reply-ai";
import {archiveCatalog,archiveForChat} from "@/lib/smart-reply-archive";
type Receiver=(raw:string)=>"pending"|"imported"|"rejected";
declare global {interface Window{__bubbliDirectImport?:Receiver;__bubbliBackupRefreshScope?:()=>string[];__bubbliReplyArchive?:(owner:string,chatId:string|null,message?:string)=>unknown}}
export function DirectAndroidImport(){
 const {importBackup,backupRefreshScope,accountScope,selectedChats,messages}=useWorkspace();
 const router=useRouter(),pathname=usePathname();const pendingRef=useRef(new Map<string,"pending"|"imported"|"rejected">());
 useEffect(()=>{
  if(!navigator.userAgent.includes("BubbliCompanion/"))return;
  const pending=pendingRef.current;
  const receive:Receiver=raw=>{
   if(typeof raw!=="string"||raw.length>500000)return "rejected";
   try{
    const envelope:unknown=JSON.parse(raw);
    if(!envelope||typeof envelope!=="object"||!("type" in envelope)||envelope.type!=="bubbli-reviewed-backup"||!("consent" in envelope)||envelope.consent!==true||!("batch" in envelope))return "rejected";
    if("refreshOnly" in envelope&&typeof envelope.refreshOnly!=="boolean")return "rejected";
    if(pathname!=="/conversations"){router.push("/conversations");return "pending";}
    const prior=pending.get(raw);if(prior){if(prior!=="pending")pending.delete(raw);return prior;}
    if(accountScope&&!("refreshOnly" in envelope&&envelope.refreshOnly===true)&&!window.confirm("Import the reviewed WhatsApp messages into the currently signed-in Bubbli account?"))return "rejected";
    pending.set(raw,"pending");void importBackup(envelope.batch,true,"refreshOnly" in envelope&&envelope.refreshOnly===true).then(result=>pending.set(raw,result?"imported":"rejected")).catch(()=>pending.set(raw,"rejected"));return "pending";
   }catch{return "rejected";}
  };
  const archive=(owner:string,chatId:string|null,message="")=>{
   if(!accountScope||owner!==accountScope)return null;
   if(chatId===null)return archiveCatalog(selectedChats,messages);const full=archiveForChat(selectedChats,messages,chatId);if(!full)return null;const selected=selectArchive(full.rows,message);return {id:full.id,rows:selected.rows,total:selected.total};
  };
  window.__bubbliReplyArchive=archive;
  window.__bubbliDirectImport=receive;
  window.__bubbliBackupRefreshScope=backupRefreshScope;
  return ()=>{if(window.__bubbliReplyArchive===archive)delete window.__bubbliReplyArchive;if(window.__bubbliDirectImport===receive)delete window.__bubbliDirectImport;if(window.__bubbliBackupRefreshScope===backupRefreshScope)delete window.__bubbliBackupRefreshScope;};
 },[importBackup,backupRefreshScope,accountScope,selectedChats,messages,pathname,router]);
 return null;
}
