import {test} from "node:test";
import assert from "node:assert/strict";
import {parseUpdateMetadata} from "./android-update-metadata.ts";
const signer="a".repeat(64),sha="b".repeat(64);
const line="BUBBLI_ANDROID_UPDATE_V1 versionCode=14 versionName=0.1.13 signerSha256="+signer+" apkSha256="+sha;
test("accept exact verified release metadata",()=>assert.deepEqual(parseUpdateMetadata("Preview\n"+line,"sha256:"+sha),{versionCode:14,versionName:"0.1.13",signerSha256:signer,apkSha256:sha}));
test("reject missing, duplicate, invalid and digest-mismatched metadata",()=>{
 for(const value of ["",line+"\n"+line,line.replace("versionCode=14","versionCode=0"),line.replace("versionCode=14","versionCode=9999999999"),line.replace(signer,"oops")])assert.equal(parseUpdateMetadata(value,null),null);
 assert.equal(parseUpdateMetadata(line,"sha256:"+"c".repeat(64)),null);
});
