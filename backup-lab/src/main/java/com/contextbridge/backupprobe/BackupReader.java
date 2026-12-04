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
        Chat(long rowId,String address,long count,String source,String subject){
            this.rowId=rowId;this.address=address;this.count=count;this.id=BackupIdentity.stable("wa-backup-chat-v1",source,address);
            this.label=subject!=null&&!subject.trim().isEmpty()?subject.trim().substring(0,Math.min(80,subject.trim().length())):address.endsWith("@g.us")?"Group "+id.substring(0,8):"Individual "+id.substring(0,8);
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
    private boolean hasSubject(){try(Cursor c=db.rawQuery("PRAGMA table_info(chat)",null)){while(c.moveToNext())if("subject".equals(c.getString(1)))return true;return false;}}
    public List<Chat> chats(String source){return chats(source,null);}
    public List<Chat> chats(String source,Set<String> approved){
        List<Chat> result=new ArrayList<>();
        if(approved!=null&&approved.isEmpty())return result;
        String query=hasSubject()?BackupSchema.CHATS_WITH_SUBJECT:BackupSchema.CHATS;
        if(approved!=null)query=query.replace("LIMIT 201","LIMIT 10001");
        try(Cursor c=db.rawQuery(query,null)){
            int inspected=0;
            while(c.moveToNext()){
                if(Thread.currentThread().isInterrupted())throw new IllegalStateException("Cancelled");
                if(++inspected>10000)throw new IllegalArgumentException("Too many chat candidates; use individual import");
                if(result.size()==MAX_CHATS)break;
                Chat chat=new Chat(c.getLong(0),c.getString(1),c.getLong(2),source,c.getColumnCount()>3?c.getString(3):null);
                if(approved==null||approved.contains(chat.id))result.add(chat);
                if(approved!=null&&result.size()==approved.size())break;
            }
        }
        return result;
    }
    public List<Message> messages(Chat chat,String source){return messages(chat,source,0,MAX_MESSAGES);}
    public List<Message> messages(Chat chat,String source,int offset,int limit){
        if(offset<0||offset>1_000_000||limit<1||limit>MAX_MESSAGES)throw new IllegalArgumentException("Invalid history page");
        List<Message> result=new ArrayList<>();BackupIdentity.Seen seen=new BackupIdentity.Seen();
        try(Cursor c=db.rawQuery(BackupSchema.MESSAGE_PAGE,new String[]{Long.toString(chat.rowId),Integer.toString(limit),Integer.toString(offset)})){
            int rows=0;
            while(c.moveToNext()&&rows++<limit){
                if(Thread.currentThread().isInterrupted())throw new IllegalStateException("Cancelled");
                String body=c.getString(3);if(body==null||body.trim().isEmpty()||body.length()>2000)continue;
                String key=c.getString(0),sender=c.getString(4);boolean outgoing=c.getInt(1)==1;
                String id=BackupIdentity.message(source,chat.address,key,outgoing,sender);
                if(seen.accept(id)){String label=outgoing?"You":sender==null||sender.isEmpty()?"Unknown sender":"Sender "+BackupIdentity.stable("wa-backup-sender-v1",source,sender).substring(0,8);result.add(new Message(id,label,body,c.getLong(2),outgoing));}
            }
        }
        return result;
    }
    @Override public void close(){db.close();}
}
