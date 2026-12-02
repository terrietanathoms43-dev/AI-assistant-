export type ReviewedChat={label:string;messages:{sender:string;time:string;body:string}[]};
export const MAX_HANDOFF_CHARS=1_300_000;
export function parseAndroidHandoff(raw:string):ReviewedChat|null{
 if(!raw||raw.length>MAX_HANDOFF_CHARS)return null;
 try{
  const data=JSON.parse(raw);
  if(!data||typeof data!=="object"||data.type!=="bubbli-reviewed-chat"||data.version!==1||typeof data.label!=="string"||!data.label.trim()||data.label.length>80||!Array.isArray(data.messages)||data.messages.length<1||data.messages.length>100)return null;
  const messages:ReviewedChat["messages"]=[];
  for(const m of data.messages){
   if(!m||typeof m.sender!=="string"||!m.sender.trim()||m.sender.length>80||typeof m.body!=="string"||!m.body.trim()||m.body.length>2000||typeof m.time!=="string"||!/^20\d{2}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(m.time))return null;
   const d=new Date(m.time+"Z");
   if(!Number.isFinite(d.getTime())||d.toISOString().slice(0,19)!==m.time)return null;
   messages.push({sender:m.sender.trim(),time:m.time,body:m.body.trim()});
  }
  return {label:data.label.trim(),messages};
 }catch{return null;}
}

export type DirectReviewedChat=ReviewedChat&{transferId:string;kind:"individual"|"group"};
export function parseDirectAndroidImport(raw:string):DirectReviewedChat|null{
 if(!raw||raw.length>MAX_HANDOFF_CHARS)return null;
 try{
  const value=JSON.parse(raw);
  if(!value||value.type!=="bubbli-reviewed-chat"||value.version!==2||value.consent!==true||typeof value.transferId!=="string"||!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(value.transferId)||!(value.kind==="individual"||value.kind==="group"))return null;
  const chat=parseAndroidHandoff(JSON.stringify({type:value.type,version:1,label:value.label,messages:value.messages}));
  return chat?{...chat,transferId:value.transferId,kind:value.kind}:null;
 }catch{return null;}
}
