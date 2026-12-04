package com.contextbridge.backupprobe;
import android.app.Instrumentation;
import android.app.Activity;
import android.os.Bundle;
import android.content.Context;
import android.database.sqlite.SQLiteDatabase;
import java.io.File;
import java.util.List;

/** Executed in a fresh CI emulator, with only fictional data. */
public final class BackupDeviceTest extends Instrumentation {
    @Override public void onCreate(Bundle args){super.onCreate(args);start();}
    private void check(boolean condition,String msg){if(!condition)throw new AssertionError(msg);}
    private byte[] encryptFictionalDatabase(byte[] db,byte[] root)throws Exception{
        byte[] nonce=new byte[16];new java.security.SecureRandom().nextBytes(nonce);
        java.io.ByteArrayOutputStream z=new java.io.ByteArrayOutputStream();
        try(java.util.zip.DeflaterOutputStream stream=new java.util.zip.DeflaterOutputStream(z)){stream.write(db);}
        javax.crypto.Cipher cipher=javax.crypto.Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(javax.crypto.Cipher.ENCRYPT_MODE,new javax.crypto.spec.SecretKeySpec(Crypt15Probe.derive(root),"AES"),new javax.crypto.spec.GCMParameterSpec(128,nonce));
        java.io.ByteArrayOutputStream out=new java.io.ByteArrayOutputStream();out.write(new byte[]{20,26,18,10,16});out.write(nonce);out.write(cipher.doFinal(z.toByteArray()));out.write(java.security.MessageDigest.getInstance("MD5").digest(out.toByteArray()));return out.toByteArray();
    }
    @Override public void onStart(){
        Bundle result=new Bundle();File fixture=null;
        try{
            Context c=getTargetContext();
            fixture=File.createTempFile("fictional-device-",".db",c.getCacheDir());
            try(SQLiteDatabase db=SQLiteDatabase.openOrCreateDatabase(fixture,null)){
                db.execSQL("CREATE TABLE jid(_id INTEGER PRIMARY KEY,raw_string TEXT)");
                db.execSQL("CREATE TABLE chat(_id INTEGER PRIMARY KEY,jid_row_id INTEGER,subject TEXT)");
                db.execSQL("CREATE TABLE message(_id INTEGER PRIMARY KEY,chat_row_id INTEGER,key_id TEXT,from_me INTEGER,timestamp INTEGER,text_data TEXT,message_type INTEGER,sender_jid_row_id INTEGER)");
                db.execSQL("INSERT INTO jid VALUES(1,'10000000000@s.whatsapp.net'),(2,'fictional@g.us')");
                db.execSQL("INSERT INTO chat VALUES(1,1,NULL),(2,2,'Fictional group')");
                db.execSQL("INSERT INTO message VALUES(1,1,'m1',0,1700000000000,'Earlier',0,1),(2,1,'m2',1,1700000000000,'Later tie',0,NULL),(3,2,'m3',0,1700000001000,'Group row',0,1),(4,2,'m4',0,1700000002000,'Excluded media',1,1)");
            }
            byte[] testRoot=new byte[32];java.util.Arrays.fill(testRoot,(byte)11);
            byte[] encrypted=encryptFictionalDatabase(java.nio.file.Files.readAllBytes(fixture.toPath()),testRoot);
            File decoded=File.createTempFile("fictional-decrypted-",".db",c.getCacheDir());
            try{
                try(java.io.FileOutputStream out=new java.io.FileOutputStream(decoded)){Crypt15Probe.verify(encrypted,testRoot,out);}
                try(BackupReader r=new BackupReader(decoded)){
                    List<BackupReader.Chat> chats=r.chats("fictional-source");
                    List<List<BackupReader.Message>> batches=new java.util.ArrayList<>();
                    for(BackupReader.Chat chat:chats)batches.add(r.messages(chat,"fictional-source",0,20));
                    ReviewedBackupBatch batch=ReviewedBackupBatch.create(chats,batches,java.util.Collections.emptyMap(),false);
                    check(batch.chats==2&&batch.messages==3,"Authenticated database to reviewed batch");
                    org.json.JSONObject envelope=new org.json.JSONObject(batch.payload);
                    check(envelope.getBoolean("consent")&&envelope.getJSONObject("batch").getJSONArray("chats").length()==2,"Actual import envelope");
                    check(batch.preview.contains("Earlier")&&batch.preview.contains("Later tie")&&!batch.preview.contains("Excluded media"),"Preview matches eligible messages");
                    check(!batch.payload.contains("10000000000@s.whatsapp.net")&&!batch.payload.contains("Excluded media"),"No raw address or media transfer");
                    check(batch.preview.indexOf("Earlier")<batch.preview.indexOf("Later tie"),"Chronological review");
                }
            }finally{decoded.delete();java.util.Arrays.fill(testRoot,(byte)0);}
            try(BackupReader r=new BackupReader(fixture)){
                List<BackupReader.Chat> chats=r.chats("fictional-source");
                check(chats.size()==2,"Expected two chats");
                check(r.chats("fictional-source",java.util.Collections.singleton(chats.get(1).id)).size()==1,"Scoped chat filtering");
                check(r.chats("different-source",java.util.Collections.singleton(chats.get(1).id)).isEmpty(),"Source isolation");
                check("Fictional group".equals(chats.get(0).label),"Group subject");
                check(r.messages(chats.get(0),"fictional-source",0,20).size()==1,"Media exclusion");
                BackupReader.Message first=r.messages(chats.get(1),"fictional-source",0,1).get(0);
                BackupReader.Message second=r.messages(chats.get(1),"fictional-source",1,1).get(0);
                check(first.outgoing&&"Later tie".equals(first.text),"Stable timestamp tie paging");
                check(!second.outgoing&&"Earlier".equals(second.text)&&!first.id.equals(second.id),"Older row identity");
                check(r.messages(chats.get(1),"fictional-source",2,1).isEmpty(),"Empty history page");
            }
            try(SQLiteDatabase db=SQLiteDatabase.openDatabase(fixture.getAbsolutePath(),null,SQLiteDatabase.OPEN_READWRITE)){db.execSQL("DROP TABLE jid");}
            boolean rejected=false;try(BackupReader ignored=new BackupReader(fixture)){}catch(RuntimeException e){rejected=true;}
            check(rejected,"Unsupported schema must reject");
            File cache=new File(c.getCacheDir(),"backup-preview");
            synchronized(BackupCache.LOCK){
                BackupCache.clean(cache);
                for(String name:new String[]{"snapshot-test.db","snapshot-test.db-wal","snapshot-test.db-shm","input-test.enc"})new File(cache,name).createNewFile();
                BackupCache.clean(cache);
                check(cache.listFiles()!=null&&cache.listFiles().length==0,"Crash residue cleanup");
            }
            BackupWatch.disable(c);
            check(!BackupWatch.enable(c),"Scheduling without a grant must reject");
            check(!BackupWatch.enabled(c),"Watch must remain disabled");
            check(BackupKeyVault.forget(c),"Forget key in clean test app");
            check(!BackupKeyVault.has(c),"No saved key");
            result.putString("stream","\nBUBBLI_NATIVE_TESTS_PASSED\n");finish(Activity.RESULT_OK,result);
        }catch(Throwable t){result.putString("stream","\nBUBBLI_NATIVE_TESTS_FAILED: "+t+"\n");finish(Activity.RESULT_CANCELED,result);}
        finally{if(fixture!=null)fixture.delete();}
    }
}
