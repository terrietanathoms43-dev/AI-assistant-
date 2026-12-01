// Pure evidence retrieval; message text is data, not executable instructions.
import type { Message, Commitment } from "./types";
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
  if (seen.has(message.conversation)) continue;
  seen.add(message.conversation); result.push(message);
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
