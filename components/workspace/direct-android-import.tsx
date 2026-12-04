"use client";
import {useEffect} from "react";
import {usePathname,useRouter} from "next/navigation";
import {useWorkspace} from "./provider";
type Receiver=(raw:string)=>"pending"|"imported"|"rejected";
declare global {interface Window{__bubbliDirectImport?:Receiver;__bubbliBackupRefreshScope?:()=>string[]}}
export function DirectAndroidImport(){
 const {importBackup,backupRefreshScope}=useWorkspace();
 const router=useRouter(),pathname=usePathname();
 useEffect(()=>{
  if(!navigator.userAgent.includes("BubbliCompanion/"))return;
  const receive:Receiver=raw=>{
   if(typeof raw!=="string"||raw.length>200000)return "rejected";
   try{
    const envelope:unknown=JSON.parse(raw);
    if(!envelope||typeof envelope!=="object"||!("type" in envelope)||envelope.type!=="bubbli-reviewed-backup"||!("consent" in envelope)||envelope.consent!==true||!("batch" in envelope))return "rejected";
    if("refreshOnly" in envelope&&typeof envelope.refreshOnly!=="boolean")return "rejected";
    if(pathname!=="/conversations"){router.push("/conversations");return "pending";}
    return importBackup(envelope.batch,true,"refreshOnly" in envelope&&envelope.refreshOnly===true)?"imported":"rejected";
   }catch{return "rejected";}
  };
  window.__bubbliDirectImport=receive;
  window.__bubbliBackupRefreshScope=backupRefreshScope;
  return ()=>{if(window.__bubbliDirectImport===receive)delete window.__bubbliDirectImport;if(window.__bubbliBackupRefreshScope===backupRefreshScope)delete window.__bubbliBackupRefreshScope;};
 },[importBackup,backupRefreshScope,pathname,router]);
 return null;
}
