package com.contextbridge.backupprobe;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import java.io.*;
import java.util.*;

/** Bounded read-only snapshot; no SQL from input and no message body until chat selection. */
public final class BackupReader implements AutoCloseable {
    public static final int MAX_CHATS=200,MAX_MESSAGES=500;
    private final SQLiteDatabase db;
    private final boolean subject,sender,linkedNames,linkedNumbers;
    static final class ReaderFailure extends IllegalArgumentException {
        final String code;
        ReaderFailure(String code,Throwable cause){super(code,cause);this.code=code;}
    }
    public static final class Chat {
        public final long rowId,count; public final String address,id,label,phone;
        Chat(long rowId,String address,long count,String source,String subject){this(rowId,address,count,source,subject,null,null);}
        Chat(long rowId,String address,long count,String source,String subject,String linkedName,String mappedPhone){
            this.rowId=rowId;this.address=address;this.count=count;this.id=BackupIdentity.stable("wa-backup-chat-v1",source,address);
            this.phone=phoneFrom(address)!=null?phoneFrom(address):phoneFrom(mappedPhone);
            String name=address.endsWith("@g.us")?subject:linkedName!=null&&!linkedName.trim().isEmpty()?linkedName:subject;
            this.label=name!=null&&!name.trim().isEmpty()?name.trim().substring(0,Math.min(80,name.trim().length())):address.endsWith("@g.us")?"Unnamed group":phone!=null?"+"+phone:"Unnamed contact";
        }
    }
    public static final class Message {
        public final String id,sender,text; public final long timestamp; public final boolean outgoing;
        Message(String id,String sender,String text,long timestamp,boolean outgoing){this.id=id;this.sender=sender;this.text=text;this.timestamp=timestamp;this.outgoing=outgoing;}
    }
    public BackupReader(File file){
        try{db=SQLiteDatabase.openDatabase(file.getAbsolutePath(),null,SQLiteDatabase.OPEN_READONLY|SQLiteDatabase.NO_LOCALIZED_COLLATORS);}
        catch(RuntimeException e){throw new ReaderFailure("DB-02",e);}
        try{
            try{
                db.execSQL("PRAGMA trusted_schema=OFF");
                db.execSQL("PRAGMA query_only=ON");
            }catch(RuntimeException e){throw new ReaderFailure("DB-03",e);}
            Set<String> chat=columns("chat"),jid=columns("jid"),message=columns("message");
            require(chat,"chat","_id","jid_row_id");
            require(jid,"jid","_id","raw_string");
            require(message,"message","_id","chat_row_id","key_id","from_me","timestamp","text_data","message_type");
            subject=chat.contains("subject");sender=message.contains("sender_jid_row_id");
            linkedNames=optionalColumns("lid_display_name","lid_row_id","display_name");
            linkedNumbers=optionalColumns("jid_map","lid_row_id","jid_row_id");
            // Check the required tables, not unrelated WhatsApp feature tables.
            try{
                boolean partial=false;
                try(Cursor version=db.rawQuery("SELECT sqlite_version()",null)){
                    if(version.moveToFirst()){
                        String[] v=version.getString(0).split("\\.");
                        if(v.length>=2){int major=Integer.parseInt(v[0]),minor=Integer.parseInt(v[1]);partial=major>3||(major==3&&minor>=33);}
                    }
                }
                if(partial){check("PRAGMA quick_check(chat)");check("PRAGMA quick_check(jid)");check("PRAGMA quick_check(message)");}
                else check("PRAGMA quick_check(1)");
            }catch(RuntimeException e){throw new ReaderFailure("DB-04",e);}
        }catch(RuntimeException e){db.close();throw e;}
    }
    private void check(String sql){
        try(Cursor c=db.rawQuery(sql,null)){
            if(!c.moveToFirst()||!"ok".equals(c.getString(0))||c.moveToNext())throw new IllegalArgumentException("Required table integrity check failed");
        }
    }
    private Set<String> columns(String table){
        try{
            try(Cursor c=db.rawQuery("SELECT type,sql FROM sqlite_master WHERE name=?",new String[]{table})){
                if(!c.moveToFirst()||!"table".equals(c.getString(0))||c.isNull(1)||!c.getString(1).trim().toUpperCase(Locale.ROOT).startsWith("CREATE TABLE"))throw new ReaderFailure("DB-05-"+table,null);
            }
            Set<String> names=new HashSet<>();
            try(Cursor c=db.rawQuery("PRAGMA table_info("+table+")",null)){while(c.moveToNext())names.add(c.getString(1));}
            return names;
        }catch(ReaderFailure e){throw e;}catch(RuntimeException e){throw new ReaderFailure("DB-05-"+table,e);}
    }
    private void require(Set<String> names,String table,String... required){
        for(String column:required)if(!names.contains(column))throw new ReaderFailure("DB-06-"+table+"-"+column,null);
    }
    private static String phoneFrom(String address){return address!=null&&address.matches("[0-9]{7,15}@s\\.whatsapp\\.net")?address.substring(0,address.indexOf('@')):null;}
    private boolean optionalColumns(String table,String... required){try{return columns(table).containsAll(Arrays.asList(required));}catch(RuntimeException e){return false;}}
    private String linkedValue(String sql,long chatId){try(Cursor c=db.rawQuery(sql,new String[]{Long.toString(chatId)})){String value=null;while(c.moveToNext()){String next=c.getString(0);if(next==null||next.trim().isEmpty())continue;if(value!=null&&!value.equals(next))return null;value=next;}return value;}catch(RuntimeException e){return null;}}
    public List<Chat> chats(String source){return chats(source,null);}
    public List<Chat> chats(String source,Set<String> approved){
        List<Chat> result=new ArrayList<>();
        if(approved!=null&&approved.isEmpty())return result;
        String query=subject?BackupSchema.CHATS_WITH_SUBJECT:BackupSchema.CHATS;
        if(approved!=null)query=query.replace("LIMIT 201","LIMIT 10001");
        try(Cursor c=db.rawQuery(query,null)){
            int inspected=0;
            while(c.moveToNext()){
                if(Thread.currentThread().isInterrupted())throw new IllegalStateException("Cancelled");
                if(++inspected>10000)throw new IllegalArgumentException("Too many chat candidates; use individual import");
                if(result.size()==MAX_CHATS)break;
                long chatId=c.getLong(0);String address=c.getString(1),name=null,phone=null;
                if(address.endsWith("@lid")){
                    if(linkedNames)name=linkedValue("SELECT DISTINCT d.display_name FROM chat c JOIN lid_display_name d ON d.lid_row_id=c.jid_row_id WHERE c._id=? LIMIT 2",chatId);
                    if(linkedNumbers)phone=linkedValue("SELECT DISTINCT j.raw_string FROM chat c JOIN jid_map m ON m.lid_row_id=c.jid_row_id JOIN jid j ON j._id=m.jid_row_id WHERE c._id=? AND j.raw_string LIKE '%@s.whatsapp.net' LIMIT 2",chatId);
                }else if(linkedNames&&linkedNumbers&&address.endsWith("@s.whatsapp.net")){
                    name=linkedValue("SELECT DISTINCT d.display_name FROM chat c JOIN jid_map m ON m.jid_row_id=c.jid_row_id JOIN lid_display_name d ON d.lid_row_id=m.lid_row_id WHERE c._id=? LIMIT 2",chatId);
                }
                Chat chat=new Chat(chatId,address,c.getLong(2),source,c.getColumnCount()>3?c.getString(3):null,name,phone);
                if(approved==null||approved.contains(chat.id))result.add(chat);
                if(approved!=null&&result.size()==approved.size())break;
            }
        }catch(RuntimeException e){throw new ReaderFailure("DB-07",e);}
        return result;
    }
    public List<Message> messages(Chat chat,String source){return messages(chat,source,0,MAX_MESSAGES);}
    public List<Message> messages(Chat chat,String source,int offset,int limit){
        if(offset<0||offset>1_000_000||limit<1||limit>MAX_MESSAGES)throw new IllegalArgumentException("Invalid history page");
        List<Message> result=new ArrayList<>();BackupIdentity.Seen seen=new BackupIdentity.Seen();
        String sql=sender?BackupSchema.MESSAGE_PAGE:BackupSchema.MESSAGE_PAGE.replace("s.raw_string","NULL").replace(" LEFT JOIN jid s ON s._id=m.sender_jid_row_id","");
        try(Cursor c=db.rawQuery(sql,new String[]{Long.toString(chat.rowId),Integer.toString(limit),Integer.toString(offset)})){
            int rows=0;
            while(c.moveToNext()&&rows++<limit){
                if(Thread.currentThread().isInterrupted())throw new IllegalStateException("Cancelled");
                String body=c.getString(3);if(body==null||body.trim().isEmpty()||body.length()>2000)continue;
                String key=c.getString(0),sender=c.getString(4);boolean outgoing=c.getInt(1)==1;
                String id=BackupIdentity.message(source,chat.address,key,outgoing,sender);
                if(seen.accept(id)){String label=outgoing?"You":sender==null||sender.isEmpty()?"Unknown sender":"Sender "+BackupIdentity.stable("wa-backup-sender-v1",source,sender).substring(0,8);result.add(new Message(id,label,body,c.getLong(2),outgoing));}
            }
        }catch(RuntimeException e){throw new ReaderFailure("DB-08",e);}
        return result;
    }
    @Override public void close(){db.close();}
}
