"use client";
import {createContext,useContext,useState,useEffect,useRef,useMemo,type ReactNode} from "react";
import {validExcerpt,validTopic,validChatLabel,renameSelectedChat,removeSelectedEvidence} from "@/lib/intelligence";
import {emptyWorkspace,readWorkspace,MAX_STORAGE_CHARS,type SavedWorkspace} from "@/lib/workspace-storage";
import {buildConversationIndex,type ConversationIndex} from "@/lib/conversation-context";
import {loadStoredWorkspace,readStoredWorkspace,saveStoredWorkspace} from "@/lib/workspace-idb";
import {planBackupImport} from "@/lib/backup-import";
import type {SelectedChat,AssistantThread,ChatCategory} from "@/lib/types";
type Workspace=SavedWorkspace&{accountScope:string|null;hasStoredWorkspace:boolean;readBackupSource:(device:boolean)=>Promise<SavedWorkspace|null>;restoreBackup:(state:SavedWorkspace)=>Promise<boolean>;backupImportsAvailable:boolean;conversationIndex:ConversationIndex;storageError:string;backupRefreshScope:()=>string[];importBackup:(batch:unknown,consent:boolean,refreshOnly?:boolean)=>Promise<{added:number;skipped:number}|null>;setAssistantName:(name:string)=>Promise<boolean>;setActiveThread:(id:string)=>void;newThread:()=>void;deleteThread:(id:string)=>void;updateThread:(thread:AssistantThread)=>void;addChat:(label:string,kind:SelectedChat["kind"],consent:boolean)=>Promise<string|null>;renameChat:(id:string,label:string)=>Promise<boolean>;setChatCategory:(id:string,category:ChatCategory)=>void;removeChat:(id:string)=>Promise<boolean>;addExcerpt:(text:string,consent:boolean,chatId?:string)=>Promise<boolean>;clearExcerpts:()=>Promise<boolean>;toggleTopic:(id:string)=>void;addTopic:(name:string,query:string)=>Promise<boolean>;removeTopic:(id:string)=>void};
const Context=createContext<Workspace|null>(null);
export function WorkspaceProvider({children,storageScope="device"}:{children:ReactNode;storageScope?:string}){
 const [saved,setSaved]=useState<SavedWorkspace>(emptyWorkspace);
 const current=useRef(saved);
 const conversationIndex=useMemo(()=>buildConversationIndex(saved.messages),[saved.messages]);
 const [readyKey,setReadyKey]=useState<string|null>(null);
 const [storageError,setStorageError]=useState("");
 const key="bubbli.workspace.v1."+storageScope;
 const revision=useRef<string|null>(null),busy=useRef(false);
 const [hasStoredWorkspace,setHasStoredWorkspace]=useState(false);
 useEffect(()=>{
  let cancelled=false;
  void (async()=>{try{
   const row=await loadStoredWorkspace(key);const value=readWorkspace(row?.raw??null);if(cancelled)return;
   revision.current=row?.revision??null;current.current=value;setSaved(value);setHasStoredWorkspace(!!row);setStorageError("");setReadyKey(key);
  }catch{if(!cancelled){setReadyKey(null);setStorageError("Bubbli could not read saved device data. Existing data has not been overwritten.");}}})();
  return ()=>{cancelled=true;};
 },[key]);
 async function commit(next:SavedWorkspace){
  if(readyKey!==key||busy.current){setStorageError("A save is in progress. Retry shortly.");return false;}
  busy.current=true;
  try{const raw=JSON.stringify(next);if(raw.length>MAX_STORAGE_CHARS)throw Error("Workspace full");readWorkspace(raw);
   const row=await saveStoredWorkspace(key,raw,revision.current);revision.current=row.revision;current.current=next;setSaved(next);setHasStoredWorkspace(true);setStorageError("");return true;
  }catch{setStorageError("Unable to save. Storage may be full or changed in another tab. Previously saved conversations remain intact.");return false;}finally{busy.current=false;}
 }
 function change(patch:Partial<SavedWorkspace>){return commit({...current.current,...patch});}
 function resetThreads(){return {threads:[{id:"initial",title:"New chat",turns:[],scope:"all"} as AssistantThread],activeThread:"initial"};}
 function newThread(){const id=crypto.randomUUID();change({threads:[...current.current.threads,{id,title:"New chat",turns:[],scope:"all"}],activeThread:id});}
 function deleteThread(id:string){const remaining=current.current.threads.filter(t=>t.id!==id);if(!remaining.length){change(resetThreads());return;}change({threads:remaining,activeThread:current.current.activeThread===id?remaining.at(-1)!.id:current.current.activeThread});}
 async function addChat(label:string,kind:SelectedChat["kind"],consent:boolean){if(!consent||!validChatLabel(label))return null;const id=crypto.randomUUID();return await change({selectedChats:[...current.current.selectedChats,{id,label:label.trim(),kind}]})?id:null;}
 function backupRefreshScope(){
  if(storageScope!=="device"||readyKey!==key)return [];
  return current.current.selectedChats.filter(c=>/^backup:[a-f0-9]{64}$/.test(c.id)).map(c=>c.id.slice(7)).slice(0,200);
 }
 async function importBackup(batch:unknown,consent:boolean,refreshOnly=false){
  // Until native account binding is reviewed, the experimental handoff is device-workspace only.
  if(storageScope!=="device"||readyKey!==key)return null;
  const outcome=planBackupImport(current.current,batch,consent,refreshOnly);
  if(!outcome||!await commit(outcome.state))return null;
  return {added:outcome.added,skipped:outcome.skipped};
 }
 function renameChat(id:string,label:string){const state=current.current,chat=state.selectedChats.find(c=>c.id===id);if(!chat||!validChatLabel(label))return false;const next=label.trim();return change({selectedChats:state.selectedChats.map(c=>c.id===id?{...c,label:next}:c),messages:renameSelectedChat(state.messages,chat,next)});}
 function removeChat(id:string){const state=current.current;return change({...resetThreads(),selectedChats:state.selectedChats.filter(c=>c.id!==id),messages:removeSelectedEvidence(state.messages,id),lastImportedId:state.lastImportedId===id?"":state.lastImportedId});}
 function addExcerpt(text:string,consent:boolean,chatId?:string){const state=current.current;if(!validExcerpt(text,consent))return false;const chat=state.selectedChats.find(c=>c.id===chatId);if(chatId&&!chat)return false;return change({messages:[...state.messages,{id:crypto.randomUUID(),conversation:chat?.label??"Local excerpts",sender:"Shared by you",body:text.trim(),time:"This session",source:"excerpt",chatId:chat?.id}]});}
 function addTopic(name:string,query:string){const state=current.current;if(!validTopic(name,query)||state.topics.some(t=>t.name.toLowerCase()===name.trim().toLowerCase()))return false;return change({topics:[...state.topics,{id:crypto.randomUUID(),name:name.trim(),query:query.trim(),following:true}]});}
 if(readyKey!==key)return <main className="grid min-h-dvh place-items-center p-6"><div className="max-w-sm text-center" role="status">{storageError||"Opening your Bubbli workspace…"}</div></main>;
 return <Context.Provider value={{...saved,accountScope:storageScope==='device'?null:storageScope,hasStoredWorkspace,readBackupSource:async device=>{if(storageScope==='device'||readyKey!==key)return null;if(!device){const row=await readStoredWorkspace(key);if((row?.revision??null)!==revision.current)throw Error('Workspace changed in another tab. Reopen Bubbli.');return current.current;}const row=await loadStoredWorkspace('bubbli.workspace.v1.device');return row?readWorkspace(row.raw):null;},restoreBackup:async state=>storageScope!=='device'&&commit(state),backupImportsAvailable:storageScope==='device',conversationIndex,storageError,setAssistantName:async name=>!!name.trim()&&name.trim().length<=40&&change({assistantName:name.trim()}),setActiveThread:id=>{if(current.current.threads.some(t=>t.id===id))change({activeThread:id});},newThread,deleteThread,updateThread:thread=>{change({threads:current.current.threads.map(t=>t.id===thread.id?thread:t)});},addChat,importBackup,backupRefreshScope,renameChat,setChatCategory:(id,category)=>{change({selectedChats:current.current.selectedChats.map(c=>c.id===id?{...c,category}:c)});},removeChat,addTopic,removeTopic:id=>{change({topics:current.current.topics.filter(t=>t.id!==id)});},addExcerpt,clearExcerpts:()=>change({...resetThreads(),selectedChats:[],messages:[],topics:[],lastImportedId:""}),toggleTopic:id=>{change({topics:current.current.topics.map(t=>t.id===id?{...t,following:!t.following}:t)});}}}>{storageError&&<p role="alert" className="mx-auto max-w-3xl p-3 text-sm text-red-600 dark:text-red-400">{storageError}</p>}{children}</Context.Provider>;
}
export function useWorkspace(){const context=useContext(Context);if(!context)throw new Error("WorkspaceProvider missing");return context;}
