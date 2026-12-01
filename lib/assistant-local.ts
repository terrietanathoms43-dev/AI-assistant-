import type {Message,AssistantThread} from "./types";
import {conversationKey,findContext,planningEvidence} from "./intelligence.ts";
export type LocalReply={text:string;sourceIds:string[];draft?:string;scope:string};
export function replyToQuestion(messages:readonly Message[],thread:AssistantThread,question:string):LocalReply{
 const q=question.trim().toLowerCase();
 const labels=[...new Map(messages.map(m=>[conversationKey(m),m.conversation]))];
 const matched=labels.filter(([,label])=>q.includes(label.toLowerCase()));
 const prior=thread.scope;
 const scope=matched.length===1?matched[0][0]:prior;
 const empty=(text:string):LocalReply=>({text,sourceIds:[],scope});
 if(matched.length>1)return empty("More than one conversation matches that name. Please use the conversation picker to choose one.");
 if(/\bsend\b/.test(q)&&!/\b(draft|compose|write|create|prepare)\b/.test(q))return empty("I cannot send directly to a personal WhatsApp conversation. Use the share action on your reviewed draft, select WhatsApp and confirm the recipient and message there.");
 const scoped=messages.filter(m=>scope==="all"||conversationKey(m)===scope);
 if(scope!=="all"&&!scoped.length)return empty("There is no available evidence in this conversation. Import it or choose a different conversation.");
 const preceding=[...thread.turns].reverse().find(t=>t.role==="assistant"&&t.sourceIds?.length);
 const previous=scoped.filter(m=>preceding?.sourceIds?.includes(m.id));
 const found=findContext(scoped,question);
 if(/\b(draft|compose|write|create|prepare)\b/.test(q)&&/\b(reply|response|message)\b/.test(q)){
  const evidence=found.length?found:previous;
  if(!evidence.length)return empty("Which conversation should this response address? Name the chat or select it first.");
  // No promise of semantic synthesis. Generic draft does not invent personal facts.
  const draft="Thanks for the update. I'll review what we've discussed and get back to you.";
  return {text:"Here's an editable neutral draft based on your request. Review it and adjust the details to match the conversation. Use the share action to choose WhatsApp and confirm sending yourself. Nothing has been sent.",sourceIds:evidence.slice(0,5).map(m=>m.id),draft,scope};
 }
 if(/\b(summary|summari[sz]e|recap|catch me up)\b/.test(q)){
  const evidence=scope!=="all"?scoped:found.length?found:scoped;
  const groups=planningEvidence(evidence);
  const ids=[...new Set(groups.flatMap(g=>g.messages.map(m=>m.id)))].slice(0,12);
  return {text:"Here is a local evidence recap: "+groups.map(g=>g.label+": "+g.messages.length+" matching excerpts").join("; ")+". These are keyword matches, not verified decisions or an AI-generated summary.",sourceIds:ids.length?ids:evidence.slice(-5).map(m=>m.id),scope};
 }
 const results=matched.length===1&&/\b(chat|conversation|show|see|discuss)\b/.test(q)?scoped.slice(-12):found.length?found:previous.length&&/\b(that|this|it|them|those)\b/.test(q)?previous:[];
 if(!results.length)return empty("I couldn't find matching messages in the available context. Try a specific saved chat name, topic or keyword.");
 return {text:"I found "+results.length+" matching "+(results.length===1?"message":"messages")+". Here is the original evidence. Local retrieval does not infer an answer beyond these messages.",sourceIds:results.map(m=>m.id),scope};
}
