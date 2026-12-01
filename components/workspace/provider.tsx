"use client";
import {createContext,useContext,useState,type ReactNode} from "react";
import {messages as initialMessages, commitments as initialCommitments,topics as initialTopics} from "@/lib/demo";
import {updateCommitment,validExcerpt,validTaskTitle,validTopic,validChatLabel,renameSelectedChat,removeSelectedEvidence,validDueDate,removeEvidenceTasks,newImportRows} from "@/lib/intelligence";
import {MAX_EXPORT_MESSAGES,type ExportMessage} from "@/lib/whatsapp-export";
import type { Message, Commitment, Topic, SelectedChat } from "@/lib/types";
type Workspace={messages:Message[];commitments:Commitment[];topics:Topic[];selectedChats:SelectedChat[];importChat:(label:string,kind:SelectedChat["kind"],rows:ExportMessage[],consent:boolean,targetId?:string)=>{id:string;added:number;skipped:number}|null;addChat:(label:string,kind:SelectedChat["kind"],consent:boolean)=>string|null;renameChat:(id:string,label:string)=>boolean;removeChat:(id:string)=>void;addExcerpt:(text:string,consent:boolean,chatId?:string)=>boolean;clearExcerpts:()=>void;changeCommitment:(id:string,action:"accept"|"dismiss"|"complete"|"undo")=>void;toggleTopic:(id:string)=>void;addTask:(title:string,due:string,sourceId?:string)=>boolean;editTask:(id:string,title:string,due:string)=>boolean;removeTask:(id:string)=>void;addTopic:(name:string,query:string)=>boolean;removeTopic:(id:string)=>void};
const Context=createContext<Workspace|null>(null);
export function WorkspaceProvider({children}:{children:ReactNode}) {
 const [messages,setMessages]=useState(initialMessages);
 const [commitments,setCommitments]=useState(initialCommitments);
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
 function removeChat(id:string){const removed=messages.filter(m=>m.chatId===id).map(m=>m.id);setCommitments(old=>removeEvidenceTasks(old,removed));setSelectedChats(old=>old.filter(c=>c.id!==id));setMessages(old=>removeSelectedEvidence(old,id));}
 function addExcerpt(text:string,consent:boolean,chatId?:string) {
  if(!validExcerpt(text,consent)) return false;
  const chat=selectedChats.find(c=>c.id===chatId);if(chatId&&!chat)return false;
  setMessages(old=>[...old,{id:crypto.randomUUID(),conversation:chat?.label??"Local excerpts",sender:"Shared by you",body:text.trim(),time:"This session",source:"excerpt",chatId:chat?.id}]);return true;
 }
 function addTask(title:string,due:string,sourceId?:string){
  if(!validTaskTitle(title)||!validDueDate(due)||(sourceId&&!messages.some(m=>m.id===sourceId)))return false;
  setCommitments(old=>[...old,{id:crypto.randomUUID(),title:title.trim(),detail:sourceId?"Created from selected evidence; confirm responsibility.":"Manually added for this session.",sourceId:sourceId??"",due:due||"Not scheduled",status:sourceId?"review":"open"}]);return true;
 }
 function editTask(id:string,title:string,due:string){if(!validTaskTitle(title)||!validDueDate(due)||!commitments.some(t=>t.id===id))return false;setCommitments(old=>old.map(t=>t.id===id?{...t,title:title.trim(),due:due||"Not scheduled"}:t));return true;}
 function addTopic(name:string,query:string){
  if(!validTopic(name,query)||topics.some(t=>t.name.toLowerCase()===name.trim().toLowerCase()))return false;
  setTopics(old=>[...old,{id:crypto.randomUUID(),name:name.trim(),query:query.trim(),following:true}]);return true;
 }
 return <Context.Provider value={{messages,commitments,topics,selectedChats,addChat,importChat,renameChat,removeChat,addTask,editTask,removeTask:id=>setCommitments(old=>old.filter(t=>t.id!==id)),addTopic,removeTopic:id=>setTopics(old=>old.filter(t=>t.id!==id)),addExcerpt,clearExcerpts:()=>{const removed=messages.filter(m=>m.source==="excerpt").map(m=>m.id);setCommitments(old=>removeEvidenceTasks(old,removed));setSelectedChats([]);setMessages(old=>old.filter(m=>m.source==="demo"));},changeCommitment:(id,action)=>setCommitments(old=>old.map(c=>c.id===id?updateCommitment(c,action):c)),toggleTopic:id=>setTopics(old=>old.map(t=>t.id===id?{...t,following:!t.following}:t))}}>{children}</Context.Provider>;
}
export function useWorkspace(){const context=useContext(Context);if(!context)throw new Error("WorkspaceProvider missing");return context;}
