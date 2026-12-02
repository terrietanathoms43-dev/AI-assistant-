"use client";
import {useEffect,useRef} from "react";
import {usePathname,useRouter} from "next/navigation";
import {parseDirectAndroidImport} from "@/lib/android-handoff";
import {useWorkspace} from "./provider";
type Receipt={chatId:string;count:number};
type Receiver=(raw:string)=>"pending"|"imported"|"rejected";
declare global {interface Window{__bubbliDirectImport?:Receiver}}
/** In-memory, idempotent receiver for the Android companion's already-reviewed import. */
export function DirectAndroidImport(){
 const {importChat,selectedChats,messages}=useWorkspace();
 const receipts=useRef(new Map<string,Receipt>());
 const router=useRouter(),pathname=usePathname();
 useEffect(()=>{
  if(!navigator.userAgent.includes("BubbliCompanion/"))return;
  const receive:Receiver=raw=>{
   const chat=parseDirectAndroidImport(raw);
   if(!chat)return "rejected";
   const prior=receipts.current.get(chat.transferId);
   if(prior){
    const committed=selectedChats.some(c=>c.id===prior.chatId)&&messages.filter(m=>m.chatId===prior.chatId&&m.imported).length>=prior.count;
    if(!committed)return selectedChats.some(c=>c.id===prior.chatId)?"pending":"rejected";
    if(pathname!=="/conversations"){router.push("/conversations");return "pending";}
    return "imported";
   }
   if(receipts.current.size>=100)return "rejected";
   try{
    const result=importChat(chat.label,chat.kind,chat.messages,true,undefined,chat.transferId);
    if(!result||result.added+result.skipped!==chat.messages.length)return "rejected";
    receipts.current.set(chat.transferId,{chatId:result.id,count:chat.messages.length});
    if(pathname!=="/conversations")router.push("/conversations");
    return "pending";
   }catch{return "rejected";}
  };
  window.__bubbliDirectImport=receive;
  return ()=>{if(window.__bubbliDirectImport===receive)delete window.__bubbliDirectImport;};
 },[importChat,selectedChats,messages,pathname,router]);
 return null;
}
