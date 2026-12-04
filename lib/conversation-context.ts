import type {Message} from "./types";
import {conversationKey} from "./intelligence.ts";
const rules=[
 ["Greetings",/\b(?:hi|hey|hello|hiya|good morning|good afternoon|good evening|good night|wah gwaan|wagwan|morning|yo)\b/i],
 ["Appreciation",/\b(?:thank(?:s| you)?|appreciate|grateful|welcome)\b/i],
 ["Questions",/\?|\b(?:what|where|when|why|how|which|can you|could you|are you|did you)\b/i],
 ["Plans and timing",/\b(?:today|tomorrow|tonight|monday|tuesday|wednesday|thursday|friday|saturday|sunday|meet|meeting|later|deadline|due|appointment|\d{1,2}:\d{2})\b/i],
 ["Requests",/\b(?:please|could you|can you|need you to|would you|send me|help me)\b/i],
 ["Decisions mentioned",/\b(?:agreed|decided|confirmed|approved|settled)\b/i],
 ["Check-ins",/\b(?:how are you|how you doing|you okay|you good|how was your|are you okay)\b/i],
 ["Farewells",/\b(?:bye|goodbye|see you|take care|talk later|good night)\b/i]
] as const;
const brief=(s:string,n=140)=>{const flat=s.replace(/\s+/g," ").trim();return flat.length>n?flat.slice(0,n-1)+"…":flat;};
export function deriveContext(messages:readonly Message[]){
 const rows=messages.filter(m=>m.body.trim()).map((m,i)=>({m,i,t:Date.parse(m.time)})).sort((a,b)=>(Number.isFinite(a.t)?a.t:Number.MIN_SAFE_INTEGER)-(Number.isFinite(b.t)?b.t:Number.MIN_SAFE_INTEGER)||a.i-b.i).map(x=>x.m);
 const label=rows[0]?.conversation??"Conversation";
 const key=rows[0]?conversationKey(rows[0]):"all";
 if(!rows.length)return {key,label,count:0,tags:[] as string[],summary:"No messages have been imported yet.",sourceIds:[] as string[]};
 const matched=rules.map(([tag,regex])=>({tag,rows:rows.filter(m=>regex.test(m.body))})).filter(x=>x.rows.length);
 const tags=matched.length?matched.map(x=>x.tag):["Conversation exchange"];
 const latest=rows.at(-1)!;
 const representative=[...new Map([...matched.map(g=>g.rows.at(-1)!),...rows.slice(-3)].map(m=>[m.id,m])).values()].slice(-8);
 const people=[...new Set(rows.map(m=>m.sender))];
 const opening=rows.length+" "+(rows.length===1?"message":"messages")+" from "+people.slice(0,4).join(", ")+(people.length>4?" and others":"")+". ";
 const details=matched.length?"Includes "+tags.join(", ").toLowerCase()+". ":"";
 const examples=rows.length>1?representative.filter(m=>m.id!==latest.id).slice(-2).map(m=>m.sender+": “"+brief(m.body)+"”").join("; "):"";
 return {key,label,count:rows.length,tags,summary:opening+details+(examples?"Earlier: "+examples+". ":"")+"Latest: "+latest.sender+": “"+brief(latest.body)+"”",sourceIds:[...new Set([...representative.map(m=>m.id),latest.id])]};
}


// Derived locally from all saved messages, not a duplicate persisted private database.
const topicRules=[
 ["Projects and work",/\b(?:project|deployment|deploy|build|ticket|repo|meeting|client|task|deadline|sprint)\b/i],
 ["School and study",/\b(?:school|class|exam|study|homework|worksheet|assignment|lecture|lesson|teacher|revision)\b/i],
 ["Meetings and plans",/\b(?:meet|meeting|schedule|appointment|venue|location|tomorrow|today|tonight|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i],
 ["Money and payments",/\b(?:payment|pay|paid|price|cost|budget|fee|invoice|deposit|refund)\b/i],
 ["Questions and requests",/\?|\b(?:please|could you|can you|need you to|send me|help me)\b/i],
 ["Decisions mentioned",/\b(?:agreed|decided|confirmed|approved|settled)\b/i],
 ["Follow-up mentioned",/\b(?:follow up|follow-up|remind|check back|still need|waiting for|pending|not yet)\b/i]
] as const;
export type AutoTopic={name:string;count:number;sourceIds:string[];conversationKeys:string[]};
export type ConversationIndex={contexts:ReturnType<typeof deriveContext>[];topics:AutoTopic[];byKey:Map<string,Message[]>};
export function buildConversationIndex(messages:readonly Message[]):ConversationIndex{
 const byKey=new Map<string,Message[]>();
 for(const m of messages){if(!m.body.trim())continue;const key=conversationKey(m),rows=byKey.get(key);if(rows)rows.push(m);else byKey.set(key,[m]);}
 const contexts=[...byKey.values()].map(deriveContext);
 const topics=topicRules.flatMap(([name,pattern])=>{
  const matches=messages.filter(m=>pattern.test(m.body));
  return matches.length?[{name,count:matches.length,sourceIds:matches.slice(-8).map(m=>m.id),conversationKeys:[...new Set(matches.map(conversationKey))]}]:[];
 }).sort((a,b)=>b.count-a.count);
 return {contexts,topics,byKey};
}
