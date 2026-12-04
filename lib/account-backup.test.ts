import {test} from "node:test";
import assert from "node:assert/strict";
import {encryptBackup,decryptBackup} from "./account-backup.ts";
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
