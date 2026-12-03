package com.contextbridge.backupprobe;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import java.io.*;
import java.util.*;

/** Bounded read-only snapshot; no SQL from input and no message body until chat selection. */
public final class BackupReader implements AutoCloseable {
    public static final int MAX_CHATS=200,MAX_MESSAGES=500;
    private final SQLiteDatabase db;
    public static final class Chat {
        public final long rowId,count; public final String address,id,label;
        Chat(long rowId,String address,long count,String source){
            this.rowId=rowId;this.address=address;this.count=count;this.id=BackupIdentity.stable("wa-backup-chat-v1",source,address);
            this.label=address.endsWith("@g.us")?"Group "+id.substring(0,8):"Individual "+id.substring(0,8);
        }
    }
    public static final class Message {
        public final String id,sender,text; public final long timestamp; public final boolean outgoing;
        Message(String id,String sender,String text,long timestamp,boolean outgoing){this.id=id;this.sender=sender;this.text=text;this.timestamp=timestamp;this.outgoing=outgoing;}
    }
    public BackupReader(File file){
        db=SQLiteDatabase.openDatabase(file.getAbsolutePath(),null,SQLiteDatabase.OPEN_READONLY|SQLiteDatabase.NO_LOCALIZED_COLLATORS);
        try{
            db.execSQL("PRAGMA trusted_schema=OFF");
            try(Cursor c=db.rawQuery("PRAGMA quick_check(1)",null)){
                if(!c.moveToFirst()||!"ok".equals(c.getString(0)))throw new IllegalArgumentException("Database integrity check failed");
            }
            require("chat","_id","jid_row_id");require("jid","_id","raw_string");require("message","_id","chat_row_id","key_id","from_me","timestamp","text_data","message_type","sender_jid_row_id");
        }catch(RuntimeException e){db.close();throw e;}
    }
    private void require(String table,String... columns){
        try(Cursor c=db.rawQuery("SELECT type FROM sqlite_master WHERE name=?",new String[]{table})){if(!c.moveToFirst()||!"table".equals(c.getString(0)))throw new IllegalArgumentException("Unsupported schema");}
        Set<String> names=new HashSet<>();
        try(Cursor c=db.rawQuery("PRAGMA table_info("+table+")",null)){while(c.moveToNext())names.add(c.getString(1));}
        if(!names.containsAll(Arrays.asList(columns)))throw new IllegalArgumentException("Unsupported schema");
    }
    public List<Chat> chats(String source){
        List<Chat> result=new ArrayList<>();
        try(Cursor c=db.rawQuery(BackupSchema.CHATS,null)){
            while(c.moveToNext()){if(result.size()==MAX_CHATS)throw new IllegalArgumentException("Too many chats for this preview");result.add(new Chat(c.getLong(0),c.getString(1),c.getLong(2),source));}
        }
        return result;
    }
    public List<Message> messages(Chat chat,String source){
        List<Message> result=new ArrayList<>();BackupIdentity.Seen seen=new BackupIdentity.Seen();
        try(Cursor c=db.rawQuery(BackupSchema.MESSAGES,new String[]{Long.toString(chat.rowId)})){
            int rows=0;
            while(c.moveToNext()&&rows++<MAX_MESSAGES){
                String key=c.getString(0),sender=c.getString(4);boolean outgoing=c.getInt(1)==1;
                String id=BackupIdentity.message(source,chat.address,key,outgoing,sender);
                if(seen.accept(id)){String label=outgoing?"You":sender==null||sender.isEmpty()?"Unknown sender":"Sender "+BackupIdentity.stable("wa-backup-sender-v1",source,sender).substring(0,8);result.add(new Message(id,label,c.getString(3),c.getLong(2),outgoing));}
            }
        }
        return result;
    }
    @Override public void close(){db.close();}
}
