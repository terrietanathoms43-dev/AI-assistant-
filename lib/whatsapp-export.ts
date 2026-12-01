// Bounded local text import. No network, account credentials, storage or device permissions.
export const MAX_EXPORT_BYTES=2*1024*1024;
export const MAX_EXPORT_MESSAGES=100;
export type ExportMessage={sender:string;time:string;body:string};
export type ExportPreview={messages:ExportMessage[];skipped:number;limited:boolean;outsideRange:number};
export type DateOrder="DMY"|"MDY"|"YMD";
export type ExportRange={order:DateOrder;start:string;end:string};
const stamp=String.raw`\d{1,4}[\/.-]\d{1,2}[\/.-]\d{1,4},?\s+\d{1,2}:\d{2}(?::\d{2})?(?:\s*[AP]M)?`;
const android=new RegExp("^("+stamp+")\\s+[-–—]\\s+(.*)$","i");
const ios=new RegExp("^\\[("+stamp+")\\]\\s+(.*)$","i");
// Compare wall-clock timestamps; never invent a time zone or guess ambiguous date order.
export function exportTimestamp(stamp:string,order:DateOrder):string|null{
 const match=/^(\d{1,4})[\/.-](\d{1,2})[\/.-](\d{1,4}),?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\s*([AP]M))?$/i.exec(stamp);
 if(!match)return null;
 const a=Number(match[1]),b=Number(match[2]),c=Number(match[3]);
 let year=order==="YMD"?a:c;
 const month=order==="MDY"?a:b;
 const day=order==="YMD"?c:order==="DMY"?a:b;
 const ytext=order==="YMD"?match[1]:match[3];
 if(ytext.length===2)year+=2000;
 if(year<2000||year>2099||month<1||month>12||day<1||day>new Date(Date.UTC(year,month,0)).getUTCDate())return null;
 let hour=Number(match[4]);const minute=Number(match[5]),second=Number(match[6]??0);
 if(match[7]){if(hour<1||hour>12)return null;hour=hour%12+(match[7].toUpperCase()==="PM"?12:0);}
 if(hour>23||minute>59||second>59)return null;
 const pad=(n:number)=>String(n).padStart(2,"0");
 return `${year}-${pad(month)}-${pad(day)}T${pad(hour)}:${pad(minute)}:${pad(second)}`;
}
export function validExportRange(range:ExportRange):boolean{
 return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(range.start)&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(range.end)&&range.start<=range.end;
}
export function parseWhatsAppExport(raw:string,range?:ExportRange):ExportPreview{
 const messages:ExportMessage[]=[];let skipped=0,limited=false,outsideRange=0;let current:ExportMessage|null=null;
 const flush=()=>{if(current){if(range){const time=exportTimestamp(current.time,range.order);if(!time){skipped++;current=null;return;}if(time.slice(0,16)<range.start||time.slice(0,16)>range.end){outsideRange++;current=null;return;}}if(current.body.trim()&&current.body.length<=2000&&messages.length<MAX_EXPORT_MESSAGES)messages.push({...current,body:current.body.trim()});else{skipped++;if(messages.length>=MAX_EXPORT_MESSAGES)limited=true;}current=null;}};
 if(new TextEncoder().encode(raw).length>MAX_EXPORT_BYTES)return {messages:[],skipped:0,limited:true,outsideRange:0};
 if(range&&!validExportRange(range))return {messages:[],skipped:0,limited:false,outsideRange:0};
 for(const original of raw.split(/\r?\n/)){
  const line=original.replace(/^[\uFEFF\u200E\u200F]+/,"").replace(/[\u202F\u00A0]/g," ").replace(/^(\[?\d{1,4}[\/.-]\d{1,2}[\/.-]\d{1,4},?\s+\d{1,2}:\d{2}(?::\d{2})?\s*)([ap])\.m\.?(?=\s|\])/i,"$1$2M");
  const match=android.exec(line)??ios.exec(line);
  if(match){flush();const split=match[2].indexOf(": ");if(split<=0||split>80){skipped++;continue;}const sender=match[2].slice(0,split).trim();const body=match[2].slice(split+2);if(!sender||/^(?:<media omitted>|image omitted|video omitted|audio omitted|sticker omitted|this message was deleted)$/i.test(body.trim())){skipped++;continue;}current={sender,time:match[1],body};}
  else if(/^\[?\d{1,4}[\/.-]\d{1,2}[\/.-]\d{1,4}/.test(line)){flush();skipped++;}
  else if(current)current.body+="\n"+line;
  else if(line.trim())skipped++;
 }
 flush();return {messages,skipped,limited,outsideRange};
}
export function suggestedChatLabel(fileName:string):string{
 return fileName.replace(/\.txt$/i,"").replace(/^WhatsApp Chat with\s+/i,"").trim().slice(0,80);
}
