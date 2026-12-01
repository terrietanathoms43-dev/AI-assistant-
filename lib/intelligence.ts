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
 return messages.map(m=>m.chatId===chat.id?{...m,conversation:label,sender:chat.kind==="individual"&&m.sender===chat.label?label:m.sender}:m);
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
