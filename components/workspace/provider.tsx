"use client";
import {createContext,useContext,useState,useEffect,useRef,type ReactNode} from "react";
import {validExcerpt,validTopic,validChatLabel,renameSelectedChat,removeSelectedEvidence,newImportRows} from "@/lib/intelligence";
import {MAX_EXPORT_MESSAGES,type ExportMessage} from "@/lib/whatsapp-export";
import {emptyWorkspace,readWorkspace,writeWorkspace,type SavedWorkspace} from "@/lib/workspace-storage";
import {planBackupImport} from "@/lib/backup-import";
import type {SelectedChat,AssistantThread,ChatCategory} from "@/lib/types";
type Workspace=SavedWorkspace&{storageError:string;backupRefreshScope:()=>string[];importBackup:(batch:unknown,consent:boolean,refreshOnly?:boolean)=>{added:number;skipped:number}|null;setAssistantName:(name:string)=>boolean;setActiveThread:(id:string)=>void;newThread:()=>void;deleteThread:(id:string)=>void;updateThread:(thread:AssistantThread)=>void;importChat:(label:string,kind:SelectedChat["kind"],rows:ExportMessage[],consent:boolean,targetId?:string,transferId?:string)=>{id:string;added:number;skipped:number}|null;addChat:(label:string,kind:SelectedChat["kind"],consent:boolean)=>string|null;renameChat:(id:string,label:string)=>boolean;setChatCategory:(id:string,category:ChatCategory)=>void;removeChat:(id:string)=>boolean;addExcerpt:(text:string,consent:boolean,chatId?:string)=>boolean;clearExcerpts:()=>boolean;toggleTopic:(id:string)=>void;addTopic:(name:string,query:string)=>boolean;removeTopic:(id:string)=>void};
const Context=createContext<Workspace|null>(null);
export function WorkspaceProvider({children,storageScope="device"}:{children:ReactNode;storageScope?:string}){
 const [saved,setSaved]=useState<SavedWorkspace>(emptyWorkspace);
 const current=useRef(saved);
 const [readyKey,setReadyKey]=useState<string|null>(null);
 const [storageError,setStorageError]=useState("");
 const key="bubbli.workspace.v1."+storageScope;
 const lastRaw=useRef<string|null>(null);
 useEffect(()=>{
  let cancelled=false;
  // Read browser-only storage after hydration; never show the preceding account scope.
  queueMicrotask(()=>{
   if(cancelled)return;
   try{const raw=window.localStorage.getItem(key);const value=readWorkspace(raw);lastRaw.current=raw;current.current=value;setSaved(value);setStorageError("");setReadyKey(key);}
   catch{setReadyKey(null);setStorageError("Bubbli could not read saved device data. No existing data has been overwritten. Reopen the app or check browser storage.");}
  });
  return ()=>{cancelled=true;};
 },[key]);
 function commit(next:SavedWorkspace){
  if(readyKey!==key)return false;
  try{if(window.localStorage.getItem(key)!==lastRaw.current)throw Error("Workspace changed in another tab");writeWorkspace(window.localStorage,key,next);lastRaw.current=window.localStorage.getItem(key);current.current=next;setSaved(next);setStorageError("");return true;}
  catch{setStorageError("Unable to save on this device. Storage may be full, disabled, or changed in another tab. Reopen Bubbli and retry. Your previously saved conversations have not been overwritten.");return false;}
 }
 function change(patch:Partial<SavedWorkspace>){return commit({...current.current,...patch});}
 function resetThreads(){return {threads:[{id:"initial",title:"New chat",turns:[],scope:"all"} as AssistantThread],activeThread:"initial"};}
 function newThread(){const id=crypto.randomUUID();change({threads:[...current.current.threads,{id,title:"New chat",turns:[],scope:"all"}],activeThread:id});}
 function deleteThread(id:string){const remaining=current.current.threads.filter(t=>t.id!==id);if(!remaining.length){change(resetThreads());return;}change({threads:remaining,activeThread:current.current.activeThread===id?remaining.at(-1)!.id:current.current.activeThread});}
 function addChat(label:string,kind:SelectedChat["kind"],consent:boolean){if(!consent||!validChatLabel(label))return null;const id=crypto.randomUUID();return change({selectedChats:[...current.current.selectedChats,{id,label:label.trim(),kind}]})?id:null;}
 function importChat(label:string,kind:SelectedChat["kind"],rows:ExportMessage[],consent:boolean,targetId?:string,transferId?:string){
  if(!consent||(!targetId&&!validChatLabel(label))||!rows.length||rows.length>MAX_EXPORT_MESSAGES||rows.some(r=>!validExcerpt(r.body,true)||!validChatLabel(r.sender)||r.time.length>80))return null;
  const state=current.current;
  if(transferId){const prior=state.selectedChats.find(c=>c.transferId===transferId);if(prior)return {id:prior.id,added:0,skipped:rows.length};}
  const target=state.selectedChats.find(c=>c.id===targetId);if(targetId&&!target)return null;
  const id=target?.id??crypto.randomUUID(),name=target?.label??label.trim();
  const fresh=target?newImportRows(state.messages,id,rows):rows;
  const additions=fresh.map(r=>({id:crypto.randomUUID(),chatId:id,conversation:name,sender:r.sender,time:r.time,body:r.body,source:"excerpt" as const,imported:true}));
  const selectedChats=target?state.selectedChats:[...state.selectedChats,{id,label:name,kind,...(transferId?{transferId}:{})}];
  if(!change({selectedChats,messages:[...state.messages,...additions],lastImportedId:id}))return null;
  return {id,added:additions.length,skipped:rows.length-additions.length};
 }
 function backupRefreshScope(){
  if(storageScope!=="device"||readyKey!==key)return [];
  try{if(window.localStorage.getItem(key)!==lastRaw.current)return [];}catch{return [];}
  return current.current.selectedChats.filter(c=>/^backup:[a-f0-9]{64}$/.test(c.id)).map(c=>c.id.slice(7)).slice(0,200);
 }
 function importBackup(batch:unknown,consent:boolean,refreshOnly=false){
  // Until native account binding is reviewed, the experimental handoff is device-workspace only.
  if(storageScope!=="device"||readyKey!==key)return null;
  const outcome=planBackupImport(current.current,batch,consent,refreshOnly);
  if(!outcome||!commit(outcome.state))return null;
  return {added:outcome.added,skipped:outcome.skipped};
 }
 function renameChat(id:string,label:string){const state=current.current,chat=state.selectedChats.find(c=>c.id===id);if(!chat||!validChatLabel(label))return false;const next=label.trim();return change({selectedChats:state.selectedChats.map(c=>c.id===id?{...c,label:next}:c),messages:renameSelectedChat(state.messages,chat,next)});}
 function removeChat(id:string){const state=current.current;return change({...resetThreads(),selectedChats:state.selectedChats.filter(c=>c.id!==id),messages:removeSelectedEvidence(state.messages,id),lastImportedId:state.lastImportedId===id?"":state.lastImportedId});}
 function addExcerpt(text:string,consent:boolean,chatId?:string){const state=current.current;if(!validExcerpt(text,consent))return false;const chat=state.selectedChats.find(c=>c.id===chatId);if(chatId&&!chat)return false;return change({messages:[...state.messages,{id:crypto.randomUUID(),conversation:chat?.label??"Local excerpts",sender:"Shared by you",body:text.trim(),time:"This session",source:"excerpt",chatId:chat?.id}]});}
 function addTopic(name:string,query:string){const state=current.current;if(!validTopic(name,query)||state.topics.some(t=>t.name.toLowerCase()===name.trim().toLowerCase()))return false;return change({topics:[...state.topics,{id:crypto.randomUUID(),name:name.trim(),query:query.trim(),following:true}]});}
 if(readyKey!==key)return <main className="grid min-h-dvh place-items-center p-6"><div className="max-w-sm text-center" role="status">{storageError||"Opening your Bubbli workspace…"}</div></main>;
 return <Context.Provider value={{...saved,storageError,setAssistantName:name=>!!name.trim()&&name.trim().length<=40&&change({assistantName:name.trim()}),setActiveThread:id=>{if(current.current.threads.some(t=>t.id===id))change({activeThread:id});},newThread,deleteThread,updateThread:thread=>{change({threads:current.current.threads.map(t=>t.id===thread.id?thread:t)});},addChat,importChat,importBackup,backupRefreshScope,renameChat,setChatCategory:(id,category)=>{change({selectedChats:current.current.selectedChats.map(c=>c.id===id?{...c,category}:c)});},removeChat,addTopic,removeTopic:id=>{change({topics:current.current.topics.filter(t=>t.id!==id)});},addExcerpt,clearExcerpts:()=>change({...resetThreads(),selectedChats:[],messages:[],topics:[],lastImportedId:""}),toggleTopic:id=>{change({topics:current.current.topics.map(t=>t.id===id?{...t,following:!t.following}:t)});}}}>{storageError&&<p role="alert" className="mx-auto max-w-3xl p-3 text-sm text-red-600 dark:text-red-400">{storageError}</p>}{children}</Context.Provider>;
}
export function useWorkspace(){const context=useContext(Context);if(!context)throw new Error("WorkspaceProvider missing");return context;}
