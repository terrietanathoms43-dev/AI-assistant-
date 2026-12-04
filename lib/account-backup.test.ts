import {test} from "node:test";
import assert from "node:assert/strict";
import {encryptBackup,decryptBackup,deriveBackupKey,encryptWithBackupKey,parseEnvelope,backupDigest} from "./account-backup.ts";
import {emptyWorkspace} from "./workspace-storage.ts";
test("account backup round trips and rejects wrong passphrase and account",async()=>{
 const state={...emptyWorkspace(),assistantName:"Test assistant"};
 const owner="synthetic-account",password="fictional backup passphrase";
 const encrypted=await encryptBackup(state,password,owner);
 assert.ok(!encrypted.includes(state.assistantName));
 assert.deepEqual(await decryptBackup(encrypted,password,owner),state);
 await assert.rejects(decryptBackup(encrypted,"different password",owner));
 await assert.rejects(decryptBackup(encrypted,password,"other account"));
 assert.notEqual(await encryptBackup(state,password,owner),encrypted);
});

test("device-held nonextractable key supports automatic snapshots and recovery with same passphrase",async()=>{
 const owner="account",password="synthetic recovery passphrase",salt=crypto.getRandomValues(new Uint8Array(16));
 const key=await deriveBackupKey(password,salt);
 assert.equal(key.extractable,false);
 const state=emptyWorkspace(),next={...state,assistantName:"Updated"};
 const one=await encryptWithBackupKey(state,key,salt,owner),two=await encryptWithBackupKey(next,key,salt,owner);
 assert.deepEqual(parseEnvelope(one).salt,parseEnvelope(two).salt);
 assert.notDeepEqual(parseEnvelope(one).iv,parseEnvelope(two).iv);
 assert.deepEqual(await decryptBackup(two,password,owner),next);
 assert.notEqual(await backupDigest(JSON.stringify(state)),await backupDigest(JSON.stringify(next)));
});

test("large repetitive history compresses before encryption and round trips",async()=>{const s=emptyWorkspace();s.selectedChats=[{id:"a",label:"Alex",kind:"individual"}];s.messages=Array.from({length:5000},(_,i)=>({id:String(i),chatId:"a",conversation:"Alex",sender:"Alex",body:"example conversation ".repeat(30),time:"2025-01-01",source:"excerpt",imported:true}));assert.ok(JSON.stringify(s).length>2000000);const enc=await encryptBackup(s,"large test password","owner");assert.equal(parseEnvelope(enc).version,2);assert.ok(enc.length<1000000);assert.deepEqual(await decryptBackup(enc,"large test password","owner"),s);});