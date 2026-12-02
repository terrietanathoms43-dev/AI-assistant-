import {test} from "node:test";
import assert from "node:assert/strict";
import {parseAndroidHandoff,MAX_HANDOFF_CHARS} from "./android-handoff.ts";
const payload={type:"bubbli-reviewed-chat",version:1,label:"Sample",messages:[{sender:"Test",time:"2026-12-01T09:05:59",body:"Hello\nSecond line"}]};
test("reviewed chat payload round-trips",()=>assert.deepEqual(parseAndroidHandoff(JSON.stringify(payload)),{label:payload.label,messages:payload.messages}));
test("reject malformed, invalid or oversized payloads",()=>{
 for(const input of ["", "not JSON","x".repeat(MAX_HANDOFF_CHARS+1),JSON.stringify({...payload,version:2}),JSON.stringify({...payload,messages:[]}),JSON.stringify({...payload,messages:Array(101).fill(payload.messages[0])}),JSON.stringify({...payload,messages:[{...payload.messages[0],time:"2026-02-31T09:00:00"}]}),JSON.stringify({...payload,messages:[{...payload.messages[0],body:"x".repeat(2001)}]})])assert.equal(parseAndroidHandoff(input),null);
});
