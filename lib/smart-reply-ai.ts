const safeAcks=["Hello! Thanks for reaching out.","Hi! Thanks for your message.","Thanks for reaching out!","You're welcome!","No problem at all."];
function rec(x:unknown):x is Record<string,unknown>{return !!x&&typeof x==="object"&&!Array.isArray(x);}
export function validateSmartInput(x:unknown){
 if(!rec(x)||x.action!=="suggest"||x.consent!==true||typeof x.message!=="string"||!x.message.trim()||x.message.length>2000||!Array.isArray(x.context)||x.context.length>250)return null;
 if(JSON.stringify(x.context).length>500000)return null;
 if(!x.context.every(v=>rec(v)&&typeof v.text==="string"&&v.text.length<=2000&&(v.role==="incoming"||v.role==="outgoing"||v.role==="unknown")))return null;
 return {message:x.message,context:x.context.map(v=>({role:v.role,text:v.text}))};
}
export function parseSmartReply(x:unknown){
 if(!rec(x)||!Array.isArray(x.suggestions)||x.suggestions.length!==2||!x.suggestions.every(v=>typeof v==="string"&&v.trim().length>0&&v.length<=1000))return null;
 const suggestions=x.suggestions.map(v=>v.trim());if(suggestions[0]===suggestions[1])return null;
 return {suggestions,acknowledgement:typeof x.acknowledgement==="string"&&safeAcks.includes(x.acknowledgement)?x.acknowledgement:null};
}
