import type {Message,AssistantThread} from "./types";
import {conversationKey,findContext} from "./intelligence.ts";
export const MAX_EVIDENCE_CHARS=100000;
export function prepareAIContext(messages:readonly Message[],thread:AssistantThread,question:string){
 const labels=[...new Map(messages.map(m=>[conversationKey(m),m.conversation]))];
 const q=question.toLowerCase();
 const named=labels.filter(([,label])=>label.trim().length>=2&&q.includes(label.toLowerCase()));
 const scope=named.length===1?named[0][0]:named.length>1?"all":thread.scope;
 const allowed=messages.filter(m=>scope==="all"||conversationKey(m)===scope);
 const prior=thread.turns.slice(-8).map(t=>({role:t.role,text:t.text.slice(0,2500)}));
 const latest=allowed.slice(-120);
 const ranked=findContext(allowed,question);
 const previous=new Set(thread.turns.slice(-4).flatMap(t=>t.sourceIds??[]));
 const candidates=[...new Map([...ranked,...allowed.filter(m=>previous.has(m.id)),...latest.slice().reverse(),...allowed.slice().reverse()].map(m=>[m.id,m])).values()];
 const evidence:{id:string;conversation:string;sender:string;time:string;body:string}[]=[];
 let used=0;
 for(const m of candidates){
  const row={id:m.id,conversation:m.conversation,sender:m.sender,time:m.time,body:m.body};
  const size=JSON.stringify(row).length;
  if(used+size>MAX_EVIDENCE_CHARS||evidence.length>=500)break;
  evidence.push(row);used+=size;
 }
 evidence.sort((a,b)=>a.time.localeCompare(b.time));
 return {scope,question,history:prior,evidence,total:allowed.length};
}
export function readAIReply(value:unknown,allowedIds:readonly string[]){
 if(!value||typeof value!=="object")return null;
 const v=value as Record<string,unknown>;
 if(typeof v.text!=="string"||!v.text.trim()||v.text.length>16000||!Array.isArray(v.sourceIds)||!v.sourceIds.every(id=>typeof id==="string")||(v.draft!==null&&v.draft!==undefined&&(typeof v.draft!=="string"||v.draft.length>2000)))return null;
 const valid=new Set(allowedIds);
 return {text:v.text,sourceIds:[...new Set(v.sourceIds as string[])].filter(id=>valid.has(id)).slice(0,20),draft:typeof v.draft==="string"&&v.draft.trim()?v.draft:undefined};
}
