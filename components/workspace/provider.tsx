"use client";
import {createContext,useContext,useState,type ReactNode} from "react";
import {messages as initialMessages, topics as initialTopics} from "@/lib/demo";
import {validExcerpt,validTopic,validChatLabel,renameSelectedChat,removeSelectedEvidence,newImportRows} from "@/lib/intelligence";
import {MAX_EXPORT_MESSAGES,type ExportMessage} from "@/lib/whatsapp-export";
import type { Message, Topic, SelectedChat, AssistantThread, ChatCategory } from "@/lib/types";
type Workspace={assistantName:string;setAssistantName:(name:string)=>boolean;threads:AssistantThread[];activeThread:string;setActiveThread:(id:string)=>void;newThread:()=>void;deleteThread:(id:string)=>void;updateThread:(thread:AssistantThread)=>void;messages:Message[];topics:Topic[];selectedChats:SelectedChat[];importChat:(label:string,kind:SelectedChat["kind"],rows:ExportMessage[],consent:boolean,targetId?:string)=>{id:string;added:number;skipped:number}|null;addChat:(label:string,kind:SelectedChat["kind"],consent:boolean)=>string|null;renameChat:(id:string,label:string)=>boolean;setChatCategory:(id:string,category:ChatCategory)=>void;removeChat:(id:string)=>void;addExcerpt:(text:string,consent:boolean,chatId?:string)=>boolean;clearExcerpts:()=>void;toggleTopic:(id:string)=>void;addTopic:(name:string,query:string)=>boolean;removeTopic:(id:string)=>void};
const Context=createContext<Workspace|null>(null);
export function WorkspaceProvider({children}:{children:ReactNode}) {
 const [assistantName,setName]=useState("Bubbli");
 const [threads,setThreads]=useState<AssistantThread[]>([{id:"initial",title:"New chat",turns:[],scope:"all"}]);
 const [activeThread,setActiveThread]=useState("initial");
 function newThread(){const id=crypto.randomUUID();setThreads(old=>[...old,{id,title:"New chat",turns:[],scope:"all"}]);setActiveThread(id);}
 function deleteThread(id:string){const remaining=threads.filter(t=>t.id!==id);if(!remaining.length){const next=crypto.randomUUID();setThreads([{id:next,title:"New chat",turns:[],scope:"all"}]);setActiveThread(next);}else{setThreads(remaining);if(activeThread===id)setActiveThread(remaining[remaining.length-1].id);}}
 function resetThreads(){const id=crypto.randomUUID();setThreads([{id,title:"New chat",turns:[],scope:"all"}]);setActiveThread(id);}
 const [messages,setMessages]=useState(initialMessages);
 const [topics,setTopics]=useState(initialTopics);
 const [selectedChats,setSelectedChats]=useState<SelectedChat[]>([]);
 function addChat(label:string,kind:SelectedChat["kind"],consent:boolean){if(!consent||!validChatLabel(label))return null;const id=crypto.randomUUID();setSelectedChats(old=>[...old,{id,label:label.trim(),kind}]);return id;}
 function importChat(label:string,kind:SelectedChat["kind"],rows:ExportMessage[],consent:boolean,targetId?:string){
  if(!consent||(!targetId&&!validChatLabel(label))||rows.length===0||rows.length>MAX_EXPORT_MESSAGES||rows.some(r=>!validExcerpt(r.body,true)||!validChatLabel(r.sender)||r.time.length>80))return null;
  const target=selectedChats.find(c=>c.id===targetId);if(targetId&&!target)return null;
  const id=target?.id??crypto.randomUUID();const name=target?.label??label.trim();
  const fresh=target?newImportRows(messages,id,rows):rows;
  if(!target)setSelectedChats(old=>[...old,{id,label:name,kind}]);
  const additions=fresh.map(r=>({id:crypto.randomUUID(),chatId:id,conversation:name,sender:r.sender,time:r.time,body:r.body,source:"excerpt" as const,imported:true}));
  setMessages(old=>[...old,...additions]);return {id,added:additions.length,skipped:rows.length-additions.length};
 }
 function renameChat(id:string,label:string){const chat=selectedChats.find(c=>c.id===id);if(!chat||!validChatLabel(label))return false;const next=label.trim();setSelectedChats(old=>old.map(c=>c.id===id?{...c,label:next}:c));setMessages(old=>renameSelectedChat(old,chat,next));return true;}
 function setChatCategory(id:string,category:ChatCategory){setSelectedChats(old=>old.map(c=>c.id===id?{...c,category}:c));}
 function removeChat(id:string){resetThreads();setSelectedChats(old=>old.filter(c=>c.id!==id));setMessages(old=>removeSelectedEvidence(old,id));}
 function addExcerpt(text:string,consent:boolean,chatId?:string) {
  if(!validExcerpt(text,consent)) return false;
  const chat=selectedChats.find(c=>c.id===chatId);if(chatId&&!chat)return false;
  setMessages(old=>[...old,{id:crypto.randomUUID(),conversation:chat?.label??"Local excerpts",sender:"Shared by you",body:text.trim(),time:"This session",source:"excerpt",chatId:chat?.id}]);return true;
 }
 function addTopic(name:string,query:string){
  if(!validTopic(name,query)||topics.some(t=>t.name.toLowerCase()===name.trim().toLowerCase()))return false;
  setTopics(old=>[...old,{id:crypto.randomUUID(),name:name.trim(),query:query.trim(),following:true}]);return true;
 }
 return <Context.Provider value={{assistantName,setAssistantName:name=>{if(!name.trim()||name.trim().length>40)return false;setName(name.trim());return true;},threads,activeThread,setActiveThread,newThread,deleteThread,updateThread:thread=>setThreads(old=>old.map(t=>t.id===thread.id?thread:t)),messages,topics,selectedChats,addChat,importChat,renameChat,setChatCategory,removeChat,addTopic,removeTopic:id=>setTopics(old=>old.filter(t=>t.id!==id)),addExcerpt,clearExcerpts:()=>{resetThreads();setSelectedChats([]);setMessages(old=>old.filter(m=>m.source==="demo"));},toggleTopic:id=>setTopics(old=>old.map(t=>t.id===id?{...t,following:!t.following}:t))}}>{children}</Context.Provider>;
}
export function useWorkspace(){const context=useContext(Context);if(!context)throw new Error("WorkspaceProvider missing");return context;}
