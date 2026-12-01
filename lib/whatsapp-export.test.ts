import {test} from "node:test";
import assert from "node:assert/strict";
import {parseWhatsAppExport,suggestedChatLabel,MAX_EXPORT_BYTES,MAX_EXPORT_MESSAGES} from "./whatsapp-export.ts";
test("Android text export and multiline message",()=>{
 const p=parseWhatsAppExport("12/1/26, 9:15 AM - Sample: Workshop Friday\nBring notes\n12/1/26, 9:16 AM - Example: Agreed");
 assert.equal(p.messages.length,2);assert.equal(p.messages[0].body,"Workshop Friday\nBring notes");assert.equal(p.messages[1].sender,"Example");
});
test("iOS timestamps and system lines",()=>{
 const p=parseWhatsAppExport("[01/12/2026, 09:15:03] System notice\n[01/12/2026, 09:16:00] Sample: Hello\n[01/12/2026, 09:17:00] Sample: <Media omitted>");
 assert.equal(p.messages.length,1);assert.equal(p.skipped,2);
});
test("unknown records and limits are explicit",()=>{
 assert.deepEqual(parseWhatsAppExport("Unsupported content").messages,[]);
 assert.equal(parseWhatsAppExport("x".repeat(MAX_EXPORT_BYTES+1)).limited,true);
 const p=parseWhatsAppExport(Array.from({length:MAX_EXPORT_MESSAGES+1},()=> "12/1/26, 9:15 AM - Example: Hello").join("\n"));
 assert.equal(p.messages.length,MAX_EXPORT_MESSAGES);assert.equal(p.limited,true);
 assert.equal(suggestedChatLabel("WhatsApp Chat with Study Group.txt"),"Study Group");
});

import {exportTimestamp,validExportRange} from "./whatsapp-export.ts";
test("explicit date order and 12-hour conversion",()=>{
 assert.equal(exportTimestamp("01/12/2026, 12:00 AM","DMY"),"2026-12-01T00:00:00");
 assert.equal(exportTimestamp("01/12/2026, 12:00 PM","MDY"),"2026-01-12T12:00:00");
 assert.equal(exportTimestamp("2026-12-01, 09:05:15","YMD"),"2026-12-01T09:05:15");
 assert.equal(exportTimestamp("31/02/2026, 10:00","DMY"),null);
});
test("date range applies before message cap and includes the ending minute",()=>{
 const range={order:"DMY" as const,start:"2026-12-01T09:00",end:"2026-12-01T09:05"};
 const raw=Array.from({length:120},()=>"30/11/2026, 09:00 - Sample: Outside").concat(["01/12/2026, 09:00 - Sample: Start","01/12/2026, 09:05:59 - Sample: End","01/12/2026, 09:06 - Sample: Outside"]).join("\n");
 const result=parseWhatsAppExport(raw,range);
 assert.deepEqual(result.messages.map(m=>m.body),["Start","End"]);assert.equal(result.outsideRange,121);assert.equal(result.limited,false);
 assert.equal(validExportRange({...range,start:"2026-12-02T00:00"}),false);
});

test("locale punctuation and nonbreaking spaces in export timestamp",()=>{const result=parseWhatsAppExport("01/12/2026, 9:00 a.m. – Sample: Hello\n01/12/2026, 9:01\u00a0AM - Sample: Next",{order:"DMY",start:"2026-12-01T09:00",end:"2026-12-01T09:02"});assert.equal(result.messages.length,2);});
