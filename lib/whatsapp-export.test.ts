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
