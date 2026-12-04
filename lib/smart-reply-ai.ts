const safeAcks=["Hello! Thanks for reaching out.","Hi! Thanks for your message.","Thanks for reaching out!","You're welcome!","No problem at all."];
function rec(x:unknown):x is Record<string,unknown>{return !!x&&typeof x==="object"&&!Array.isArray(x);}
export function validateSmartInput(x:unknown){
 if(!rec(x)||x.action!=="suggest"||x.consent!==true||typeof x.message!=="string"||!x.message.trim()||x.message.length>2000||!Array.isArray(x.context)||x.context.length>250)return null;
 if(JSON.stringify(x.context).length>500000)return null;
 if(!x.context.every(v=>rec(v)&&typeof v.text==="string"&&v.text.length<=2000&&(v.role==="incoming"||v.role==="outgoing"||v.role==="unknown")))return null;
 const archive=x.archive??[];
 if(!Array.isArray(archive)||archive.length>30000||JSON.stringify(archive).length>2100000||!archive.every(v=>rec(v)&&v.role==="unknown"&&typeof v.text==="string"&&v.text.length<=2000&&typeof v.sender==="string"&&v.sender.length<=80&&typeof v.time==="string"&&v.time.length<=80))return null;
 const archiveTotal=x.archiveTotal??archive.length;if(typeof archiveTotal!=="number"||!Number.isSafeInteger(archiveTotal)||archiveTotal<archive.length||archiveTotal>1000000)return null;
 return {message:x.message,context:x.context.map(v=>({role:v.role,text:v.text})),archiveTotal,archive:archive.map(v=>({role:v.role,text:v.text,sender:v.sender,time:v.time}))};
}
export function parseSmartReply(x:unknown){
 if(!rec(x)||!Array.isArray(x.suggestions)||x.suggestions.length!==2||!x.suggestions.every(v=>typeof v==="string"&&v.trim().length>0&&v.length<=1000))return null;
 const suggestions=x.suggestions.map(v=>v.trim());if(suggestions[0]===suggestions[1])return null;
 return {suggestions,acknowledgement:typeof x.acknowledgement==="string"&&safeAcks.includes(x.acknowledgement)?x.acknowledgement:null};
}

// Inspect the whole archive. Small histories go straight to the model; large ones
// preserve recent continuity, time-spread evidence and relevance across all dates.
export function selectArchive<T extends {text:string;sender:string;time:string}>(rows:readonly T[],message:string,budget=120000){
 const sorted=rows.map((row,index)=>({row,index,t:Date.parse(row.time)})).sort((a,b)=>(Number.isFinite(a.t)?a.t:0)-(Number.isFinite(b.t)?b.t:0)||a.index-b.index);
 const cost=(row:T)=>JSON.stringify(row).length+1;
 if(sorted.reduce((n,r)=>n+cost(r.row),0)<=budget)return {rows:sorted.map(r=>r.row),total:rows.length,complete:true};
 const tokens=(s:string)=>new Set(s.toLowerCase().match(/[\p{L}\p{N}]{2,}/gu)??[]);
 const q=tokens(message),selected=new Map<number,T>();let used=0;
 const add=(r:typeof sorted[number])=>{if(selected.has(r.index))return;if(used+cost(r.row)>budget)return;selected.set(r.index,r.row);used+=cost(r.row);};
 for(const r of sorted.slice(-200).reverse()){if(used>budget*.38)break;add(r);}
 const ranked=sorted.map(r=>({r,score:[...tokens(r.row.text)].filter(t=>q.has(t)).length})).sort((a,b)=>b.score-a.score||b.r.index-a.r.index);
 for(const {r,score} of ranked){if(!score||used>budget*.78)break;add(r);}
 const step=Math.max(1,Math.floor(sorted.length/200));for(let i=0;i<sorted.length;i+=step)add(sorted[i]);
 for(const {r} of ranked)add(r);
 return {rows:sorted.filter(r=>selected.has(r.index)).map(r=>r.row),total:rows.length,complete:false};
}
