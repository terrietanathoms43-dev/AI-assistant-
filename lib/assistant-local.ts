import type {Message,AssistantThread} from "./types";
import {conversationKey,findContext} from "./intelligence.ts";
import {deriveContext} from "./conversation-context.ts";
export type LocalReply={text:string;sourceIds:string[];draft?:string;scope:string};
export function replyToQuestion(messages:readonly Message[],thread:AssistantThread,question:string):LocalReply{
 const q=question.trim().toLowerCase();
 const labels=[...new Map(messages.map(m=>[conversationKey(m),m.conversation]))];
 const matched=labels.filter(([,label])=>q.includes(label.toLowerCase()));
 const prior=thread.scope==="all"&&labels.length===1?labels[0][0]:thread.scope;
 const scope=matched.length===1?matched[0][0]:prior;
 const empty=(text:string):LocalReply=>({text,sourceIds:[],scope});
 if(matched.length>1)return empty("More than one conversation matches that name. Please use the conversation picker to choose one.");
 if(/\bsend\b/.test(q)&&!/\b(draft|compose|write|create|prepare)\b/.test(q))return empty("I cannot send directly to a personal WhatsApp conversation. Use the share action on your reviewed draft, select WhatsApp and confirm the recipient and message there.");
 const scoped=messages.filter(m=>scope==="all"||conversationKey(m)===scope);
 if(!messages.length)return empty("Your workspace is empty. Import a conversation first and I can help you explore its context.");
 if(scope!=="all"&&!scoped.length)return empty("There is no available evidence in this conversation. Import it or choose a different conversation.");
 const preceding=[...thread.turns].reverse().find(t=>t.role==="assistant"&&t.sourceIds?.length);
 const previous=scoped.filter(m=>preceding?.sourceIds?.includes(m.id));
 const found=findContext(scoped,question);
 if(/\b(draft|compose|write|create|prepare)\b/.test(q)&&/\b(reply|response|message)\b/.test(q)){
  const evidence=found.length?found:previous.length?previous:scope!=="all"?scoped.slice(-5):[];
  if(!evidence.length)return empty("Which conversation should this response address? Name the chat or select it first.");
  // No promise of semantic synthesis. Generic draft does not invent personal facts.
  const context=deriveContext(evidence);const draft=context.tags.includes("Greetings")&&context.tags.length===1?"Hey! How are you?":context.tags.includes("Questions")?"Thanks for asking. Let me get back to you on that.":context.tags.includes("Appreciation")?"You’re welcome!": "Thanks for the message. I’ll get back to you.";
  return {text:"Here's an editable neutral draft based on your request. Review it and adjust the details to match the conversation. Use the share action to choose WhatsApp and confirm sending yourself. Nothing has been sent.",sourceIds:evidence.slice(0,5).map(m=>m.id),draft,scope};
 }
 if(/\b(summary|summari[sz]e|recap|catch me up)\b/.test(q)){
  const evidence=scope!=="all"?scoped:found.length?found:scoped;
  const contexts=[...new Set(evidence.map(conversationKey))].map(key=>deriveContext(evidence.filter(m=>conversationKey(m)===key)));
  return {text:"Here is a local evidence recap:\n"+contexts.map(c=>c.label+": "+c.summary).join("\n\n"),sourceIds:[...new Set(contexts.flatMap(c=>c.sourceIds))].slice(0,12),scope};
 }
 const results=matched.length===1&&/\b(chat|conversation|show|see|discuss)\b/.test(q)?scoped.slice(-12):found.length?found:previous.length&&/\b(that|this|it|them|those)\b/.test(q)?previous:[];
 if(!results.length&&scope!=="all"&&scoped.length){const context=deriveContext(scoped);return {text:"I do not have an exact answer to that question. Here is the available conversation context: "+context.summary,sourceIds:context.sourceIds,scope};}
 if(!results.length)return empty("I couldn’t find matching messages. Choose a saved conversation or a more specific topic.");
 const context=deriveContext(results);
 return {text:"I found "+results.length+" matching "+(results.length===1?"message":"messages")+". "+context.summary,sourceIds:results.map(m=>m.id),scope};
}
