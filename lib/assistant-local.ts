import type {Message,AssistantThread} from "./types";
import {conversationKey,findContext} from "./intelligence.ts";
import {deriveContext,buildConversationIndex,type ConversationIndex} from "./conversation-context.ts";
export type LocalReply={text:string;sourceIds:string[];draft?:string;scope:string};
const recentIntent=/\b(?:last|latest|most recent|recently)\b/;
const conversationalIntent=/\b(?:discuss(?:ed|ion)?|talk(?:ed)?|conversation|chat|message|said|tell|thing|topic|happen(?:ed)?)\b/;
const filler=/^(?:ok(?:ay)?|k|yes|yeah|yep|no|nah|lol|lmao|thanks|thank you|good night|good morning|hi|hey|hello|sure|alright|alrighty|mm+h?mm?|hmm+)[\s.!?]*$/i;
const brief=(text:string,max=360)=>{const clean=text.replace(/\s+/g," ").trim();return clean.length>max?clean.slice(0,max-1)+"…":clean;};
function chronological(rows:readonly Message[]):Message[]{
 return rows.map((message,index)=>({message,index,time:Date.parse(message.time)})).sort((a,b)=>Number.isFinite(a.time)&&Number.isFinite(b.time)?a.time-b.time||a.index-b.index:a.index-b.index).map(x=>x.message);
}
function latestReply(rows:readonly Message[],scope:string,exactMessage:boolean):LocalReply{
 const ordered=chronological(rows.filter(m=>m.body.trim()));
 const latest=ordered.at(-1);
 if(!latest)return {text:"I don’t have any imported messages to answer that yet.",sourceIds:[],scope};
 const chosen=exactMessage?latest:ordered.slice(-12).reverse().find(m=>!filler.test(m.body.trim())&&/[\p{L}\p{N}]/u.test(m.body))??latest;
 const intro=exactMessage?"The latest imported message in "+chosen.conversation+" is:":"The most recent substantive message I have in "+chosen.conversation+" is:";
 return {text:intro+"\n\n"+chosen.sender+": “"+brief(chosen.body)+"”"+(chosen.id!==latest.id?"\n\nThere are newer short replies in the imported chat.":"")+"\n\nThis is based on imported messages, not a live WhatsApp feed.",sourceIds:[chosen.id,...(chosen.id!==latest.id?[latest.id]:[])],scope};
}
export function replyToQuestion(messages:readonly Message[],thread:AssistantThread,question:string,index?:ConversationIndex):LocalReply{
 const q=question.trim().toLowerCase();
 const labels=[...new Map(messages.map(m=>[conversationKey(m),m.conversation]))];
 const matched=labels.filter(([,label])=>q.includes(label.toLowerCase()));
 const prior=thread.scope==="all"&&labels.length===1?labels[0][0]:thread.scope;
 const scope=matched.length===1?matched[0][0]:prior;
 const empty=(text:string):LocalReply=>({text,sourceIds:[],scope});
 if(matched.length>1)return empty("More than one conversation matches that name. Please use the conversation picker to choose one.");
 if(/\bsend\b/.test(q)&&!/\b(draft|compose|write|create|prepare)\b/.test(q))return empty("I cannot send directly to a personal WhatsApp conversation. Use the share action on your reviewed draft, select WhatsApp and confirm the recipient and message there.");
 const contextIndex=index??buildConversationIndex(messages);
 const scoped=scope==="all"?messages:contextIndex.byKey.get(scope)??[];
 if(!messages.length)return empty("Your workspace is empty. Import a conversation first and I can help you explore its context.");
 if(scope!=="all"&&!scoped.length)return empty("There is no available evidence in this conversation. Import it or choose a different conversation.");
 const preceding=[...thread.turns].reverse().find(t=>t.role==="assistant"&&t.sourceIds?.length);
 const previous=scoped.filter(m=>preceding?.sourceIds?.includes(m.id));
 // Do not treat a contact's name alone as topical evidence for every message.
 const searchQuestion=matched.length===1?q.split(matched[0][1].toLowerCase()).join(" "):question;
 const found=findContext(scoped,searchQuestion);
 if(recentIntent.test(q)&&conversationalIntent.test(q)&&!/\b(draft|compose|write|create|prepare)\b/.test(q)){
  if(scope==="all"&&labels.length>1)return empty("Which conversation should I check? Choose its name in Context.");
  return latestReply(scoped,scope,/\b(last|latest|most recent)\s+(?:text\s+)?message\b/.test(q));
 }
 if(/\b(draft|compose|write|create|prepare)\b/.test(q)&&/\b(reply|response|message)\b/.test(q)){
  const evidence=found.length?found:previous.length?previous:scope!=="all"?scoped.slice(-5):[];
  if(!evidence.length)return empty("Which conversation should this response address? Name the chat or select it first.");
  // No promise of semantic synthesis. Generic draft does not invent personal facts.
  const context=deriveContext(evidence);const draft=context.tags.includes("Greetings")&&context.tags.length===1?"Hey! How are you?":context.tags.includes("Questions")?"Thanks for asking. Let me get back to you on that.":context.tags.includes("Appreciation")?"You’re welcome!": "Thanks for the message. I’ll get back to you.";
  return {text:"Here's an editable neutral draft based on your request. Review it and adjust the details to match the conversation. Use the share action to choose WhatsApp and confirm sending yourself. Nothing has been sent.",sourceIds:evidence.slice(0,5).map(m=>m.id),draft,scope};
 }
 if(/\b(summary|summari[sz]e|recap|catch me up)\b/.test(q)){
  const evidence=chronological(scope!=="all"?scoped:found.length?found:scoped);
  const keys=[...new Set(evidence.map(conversationKey))].slice(-5);
  const latest=keys.map(key=>evidence.filter(m=>conversationKey(m)===key).at(-1)!).filter(Boolean);
  const signals=buildConversationIndex(evidence).topics.slice(0,4).map(t=>t.name);
  return {text:"Here are the latest messages in your imported conversations:\n\n"+latest.map(m=>(keys.length>1?m.conversation+": ":"")+"“"+brief(m.body,250)+"”").join("\n\n")+(signals.length?"\n\nDetected topics: "+signals.join(", ")+".":"")+"\n\nBased on your saved messages.",sourceIds:latest.map(m=>m.id),scope};
 }
 const results=matched.length===1&&/\b(show|see)\b/.test(q)&&/\b(chat|conversation)\b/.test(q)?chronological(scoped).slice(-5):found.length?found:previous.length&&/\b(that|this|it|them|those)\b/.test(q)?previous:[];
 if(!results.length&&scope!=="all"&&scoped.length)return empty("I couldn’t find a direct answer in this imported conversation. Try a specific topic or ask for the latest message.");
 if(!results.length)return empty("I couldn’t find matching messages. Choose a saved conversation or a more specific topic.");
 const evidence=results.slice(0,3);
 return {text:(evidence.length===1?"This message may answer your question:":"These messages may be relevant:")+"\n\n"+evidence.map(m=>"“"+brief(m.body,300)+"”").join("\n\n")+"\n\nI can show the matching evidence, but cannot reliably infer more than it says.",sourceIds:evidence.map(m=>m.id),scope};
}
