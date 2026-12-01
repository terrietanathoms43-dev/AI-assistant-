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
