// Bounded local text import. No network, account credentials, storage or device permissions.
export const MAX_EXPORT_BYTES=128*1024;
export const MAX_EXPORT_MESSAGES=100;
export type ExportMessage={sender:string;time:string;body:string};
export type ExportPreview={messages:ExportMessage[];skipped:number;limited:boolean};
const stamp=String.raw`\d{1,4}[\/.-]\d{1,2}[\/.-]\d{1,4},?\s+\d{1,2}:\d{2}(?::\d{2})?(?:\s*[AP]M)?`;
const android=new RegExp("^("+stamp+")\\s+-\\s+(.*)$","i");
const ios=new RegExp("^\\[("+stamp+")\\]\\s+(.*)$","i");
export function parseWhatsAppExport(raw:string):ExportPreview{
 const messages:ExportMessage[]=[];let skipped=0,limited=false;let current:ExportMessage|null=null;
 const flush=()=>{if(current){if(current.body.trim()&&current.body.length<=2000&&messages.length<MAX_EXPORT_MESSAGES)messages.push({...current,body:current.body.trim()});else{skipped++;if(messages.length>=MAX_EXPORT_MESSAGES)limited=true;}current=null;}};
 if(new TextEncoder().encode(raw).length>MAX_EXPORT_BYTES)return {messages:[],skipped:0,limited:true};
 for(const original of raw.split(/\r?\n/)){
  const line=original.replace(/^[\uFEFF\u200E\u200F]+/,"").replace(/\u202F/g," ");
  const match=android.exec(line)??ios.exec(line);
  if(match){flush();const split=match[2].indexOf(": ");if(split<=0||split>80){skipped++;continue;}const sender=match[2].slice(0,split).trim();const body=match[2].slice(split+2);if(!sender||/^(?:<media omitted>|image omitted|video omitted|audio omitted|sticker omitted|this message was deleted)$/i.test(body.trim())){skipped++;continue;}current={sender,time:match[1],body};}
  else if(/^\[?\d{1,4}[\/.-]\d{1,2}[\/.-]\d{1,4}/.test(line)){flush();skipped++;}
  else if(current)current.body+="\n"+line;
  else if(line.trim())skipped++;
 }
 flush();return {messages,skipped,limited};
}
export function suggestedChatLabel(fileName:string):string{
 return fileName.replace(/\.txt$/i,"").replace(/^WhatsApp Chat with\s+/i,"").trim().slice(0,80);
}
