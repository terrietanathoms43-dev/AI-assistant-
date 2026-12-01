// Pure evidence retrieval; message text is data, not executable instructions.
import type { Message, Commitment, SelectedChat } from "./types";
export function searchMessages(messages: readonly Message[], query: string): Message[] {
 const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
 if (!terms.length) return [...messages];
 return messages.filter(m => {const text = [m.conversation,m.sender,m.body].join(" ").toLowerCase(); return terms.every(term => text.includes(term));});
}
export function recentConversations(messages: readonly Message[], limit=3): Message[] {
 const seen = new Set<string>();
 const result: Message[] = [];
 if (limit<=0) return result;
 for (const message of [...messages].reverse()) {
  if (seen.has(conversationKey(message))) continue;
  seen.add(conversationKey(message)); result.push(message);
  if (result.length>=limit) break;
 }
 return result;
}
export function updateCommitment(item: Commitment, action: "accept"|"dismiss"|"complete"|"undo"): Commitment {
 if (item.status==="review" && action==="accept") return {...item,status:"open"};
 if (item.status==="review" && action==="dismiss") return {...item,status:"dismissed"};
 if (item.status==="open" && action==="complete") return {...item,status:"done"};
 if (item.status==="done" && action==="undo") return {...item,status:"open"};
 if (item.status==="dismissed" && action==="undo") return {...item,status:"review"};
 return item;
}
export function validExcerpt(text:string, consent:boolean): boolean { return consent && text.trim().length>0 && text.length<=2000; }

// Local planning entries never imply a message-derived commitment.
export function validTaskTitle(title:string):boolean{return title.trim().length>0&&title.trim().length<=120;}
export function validTopic(name:string,query:string):boolean{return name.trim().length>0&&name.trim().length<=60&&query.trim().length>0&&query.trim().length<=120;}

export function conversationKey(message:Message):string{return message.chatId?"selected:"+message.chatId:"local:"+message.conversation;}
export function validChatLabel(label:string):boolean{return label.trim().length>0&&label.trim().length<=80;}
export function renameSelectedChat(messages:readonly Message[],chat:SelectedChat,label:string):Message[]{
 return messages.map(m=>m.chatId===chat.id?{...m,conversation:label,sender:!m.imported&&chat.kind==="individual"&&m.sender===chat.label?label:m.sender}:m);
}
export function removeSelectedEvidence(messages:readonly Message[],chatId:string):Message[]{return messages.filter(m=>m.chatId!==chatId);}

export function validDueDate(due:string):boolean {
 if(!due)return true;
 if(!/^\d{4}-\d{2}-\d{2}$/.test(due))return false;
 const value=new Date(due+"T00:00:00Z");
 return Number.isFinite(value.getTime())&&value.toISOString().slice(0,10)===due;
}
export function removeEvidenceTasks(tasks:readonly Commitment[],removedIds:readonly string[]):Commitment[]{
 const ids=new Set(removedIds);return tasks.filter(t=>!t.sourceId||!ids.has(t.sourceId));
}
export function prioritizeTasks(tasks:readonly Commitment[]):Commitment[]{
 return tasks.filter(t=>t.status==="open").map((task,index)=>({task,index})).sort((a,b)=>{
 const da=validDueDate(a.task.due)&&a.task.due?a.task.due:"9999-12-31";
 const db=validDueDate(b.task.due)&&b.task.due?b.task.due:"9999-12-31";
 return da.localeCompare(db)||a.index-b.index;
 }).map(x=>x.task);
}
// These are explicit keyword matches, not inferred agreements or assigned responsibilities.
export function planningEvidence(messages:readonly Message[]){
 const groups=[
  {label:"Possible next actions",pattern:/\b(please|could you|can you|need to|to do|prepare|review|bring|submit)\b/i},
  {label:"Dates and timing",pattern:/\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday|tomorrow|today|deadline|due|\d{1,2}:\d{2}|\d{1,2}\s*(?:am|pm))\b/i},
  {label:"Open questions and decisions",pattern:/\?|\b(undecided|not decided|still need|confirm|agree on|which|where|when)\b/i}
 ];
 return groups.map(g=>({label:g.label,messages:messages.filter(m=>g.pattern.test(m.body)).slice(0,5)}));
}

// Match repeated exports only within an explicitly selected chat. Preserve repeated identical
// records in a single file by comparing occurrence counts rather than using a simple set.
type ImportedRow={sender:string;time:string;body:string};
export function newImportRows(existing:readonly Message[],chatId:string,rows:readonly ImportedRow[]):ImportedRow[]{
 const counts=new Map<string,number>();
 const key=(r:ImportedRow)=>JSON.stringify([r.sender.trim(),r.time.trim(),r.body.trim()]);
 for(const m of existing){if(m.imported&&m.chatId===chatId){const k=key(m);counts.set(k,(counts.get(k)??0)+1);}}
 return rows.filter(row=>{const k=key(row),n=counts.get(k)??0;if(!n)return true;counts.set(k,n-1);return false;});
}
// Search conversational questions using significant words, with deterministic ranking.
const questionWords=new Set(["a","an","the","is","are","was","were","what","when","where","who","how","did","do","does","can","could","would","should","we","i","me","you","our","my","your","it","to","for","of","in","on","at","about","and","or","tell","show","find"]);
export function findContext(messages:readonly Message[],question:string):Message[]{
 const words=(question.toLowerCase().match(/[\p{L}\p{N}]+/gu)??[]).slice(0,40);
 const terms=[...new Set(words.filter(w=>!questionWords.has(w)))];
 if(!terms.length)return [];
 return messages.map((message,index)=>{
  const words=new Set(([message.sender,message.conversation,message.body].join(" ").toLowerCase().match(/[\p{L}\p{N}]+/gu)??[]));
  const score=terms.filter(term=>words.has(term)).length;
  return {message,index,score};
 }).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||b.index-a.index).slice(0,12).map(x=>x.message);
}
