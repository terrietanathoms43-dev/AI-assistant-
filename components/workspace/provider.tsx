"use client";
import {createContext,useContext,useState,type ReactNode} from "react";
import {messages as initialMessages, commitments as initialCommitments,topics as initialTopics} from "@/lib/demo";
import {updateCommitment,validExcerpt,validTaskTitle,validTopic} from "@/lib/intelligence";
import type { Message, Commitment, Topic } from "@/lib/types";
type Workspace={messages:Message[];commitments:Commitment[];topics:Topic[];addExcerpt:(text:string,consent:boolean)=>boolean;clearExcerpts:()=>void;changeCommitment:(id:string,action:"accept"|"dismiss"|"complete"|"undo")=>void;toggleTopic:(id:string)=>void;addTask:(title:string,due:string)=>boolean;addTopic:(name:string,query:string)=>boolean;removeTopic:(id:string)=>void};
const Context=createContext<Workspace|null>(null);
export function WorkspaceProvider({children}:{children:ReactNode}) {
 const [messages,setMessages]=useState(initialMessages);
 const [commitments,setCommitments]=useState(initialCommitments);
 const [topics,setTopics]=useState(initialTopics);
 function addExcerpt(text:string,consent:boolean) {
  if(!validExcerpt(text,consent)) return false;
  setMessages(old=>[...old,{id:crypto.randomUUID(),conversation:"Local excerpts",sender:"You",body:text.trim(),time:"This session",source:"excerpt"}]);return true;
 }
 function addTask(title:string,due:string){
  if(!validTaskTitle(title)|| (due!==""&&!/^\d{4}-\d{2}-\d{2}$/.test(due)))return false;
  setCommitments(old=>[...old,{id:crypto.randomUUID(),title:title.trim(),detail:"Manually added for this session.",sourceId:"",due:due||"Not scheduled",status:"open"}]);return true;
 }
 function addTopic(name:string,query:string){
  if(!validTopic(name,query)||topics.some(t=>t.name.toLowerCase()===name.trim().toLowerCase()))return false;
  setTopics(old=>[...old,{id:crypto.randomUUID(),name:name.trim(),query:query.trim(),following:true}]);return true;
 }
 return <Context.Provider value={{messages,commitments,topics,addTask,addTopic,removeTopic:id=>setTopics(old=>old.filter(t=>t.id!==id)),addExcerpt,clearExcerpts:()=>setMessages(old=>old.filter(m=>m.source==="demo")),changeCommitment:(id,action)=>setCommitments(old=>old.map(c=>c.id===id?updateCommitment(c,action):c)),toggleTopic:id=>setTopics(old=>old.map(t=>t.id===id?{...t,following:!t.following}:t))}}>{children}</Context.Provider>;
}
export function useWorkspace(){const context=useContext(Context);if(!context)throw new Error("WorkspaceProvider missing");return context;}
