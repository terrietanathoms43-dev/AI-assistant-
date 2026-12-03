package com.contextbridge.backupprobe;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HashSet;
import java.util.Set;

/** Source identifiers are scoped to a user-chosen source ID, never a display name. */
public final class BackupIdentity {
    private BackupIdentity(){}
    public static String stable(String... parts){
        try{
            MessageDigest md=MessageDigest.getInstance("SHA-256");
            for(String part:parts){
                if(part==null||part.isEmpty())throw new IllegalArgumentException("Missing identity");
                byte[] b=part.getBytes(StandardCharsets.UTF_8);
                md.update(new byte[]{(byte)(b.length>>>24),(byte)(b.length>>>16),(byte)(b.length>>>8),(byte)b.length});
                md.update(b);
            }
            StringBuilder hex=new StringBuilder(64);
            for(byte b:md.digest())hex.append(Character.forDigit((b>>>4)&15,16)).append(Character.forDigit(b&15,16));
            return hex.toString();
        }catch(java.security.NoSuchAlgorithmException e){throw new IllegalStateException(e);}
    }
    public static String message(String source,String chat,String key,boolean outgoing,String sender){
        return stable("wa-backup-message-v1",source,chat,key,outgoing?"out":"in",sender==null||sender.isEmpty()?"unknown":sender);
    }
    public static final class Seen {
        private final Set<String> ids=new HashSet<>();
        public boolean accept(String id){return ids.add(id);}
    }
}
