package com.contextbridge.backupprobe;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.*;
import org.json.*;

/** One reviewed batch. The same rows are used for preview and transfer, with no hidden rows. */
final class ReviewedBackupBatch {
    static final int MAX_BYTES=500000,MAX_REVIEW_CHARS=350000;
    final String payload,preview;
    final int chats,messages;
    private ReviewedBackupBatch(String payload,String preview,int chats,int messages){this.payload=payload;this.preview=preview;this.chats=chats;this.messages=messages;}
    // Never silently shorten a page; reject oversize selections and let the user retry.
    static ReviewedBackupBatch fit(List<BackupReader.Chat> targets,List<List<BackupReader.Message>> batches,Map<String,String> aliases,boolean refreshOnly)throws Exception{
        return create(targets,batches,aliases,refreshOnly);
    }
    static ReviewedBackupBatch create(List<BackupReader.Chat> targets,List<List<BackupReader.Message>> batches,Map<String,String> aliases,boolean refreshOnly)throws Exception{
        if(targets.size()!=batches.size()||targets.isEmpty()||targets.size()>50)throw new IOException("Choose one to fifty chats.");
        JSONArray chats=new JSONArray();StringBuilder text=new StringBuilder();int count=0;
        for(int i=0;i<targets.size();i++){
            BackupReader.Chat target=targets.get(i);JSONArray rows=new JSONArray();
            String label=aliases.getOrDefault(target.id,target.label);
            if(label==null||label.trim().isEmpty()||label.length()>80)throw new IOException("A conversation needs a valid name.");
            StringBuilder section=new StringBuilder(label+"\n");
            List<BackupReader.Message> sorted=new ArrayList<>(batches.get(i));Collections.reverse(sorted);
            for(BackupReader.Message row:sorted){
                if(row.text.trim().isEmpty())continue;
                if(row.text.length()>2000)throw new IOException("A message exceeds the supported text limit.");
                JSONObject item=new JSONObject().put("id",row.id).put("sender",row.sender).put("timestamp",row.timestamp).put("body",row.text);
                String line=row.sender+" · "+java.time.Instant.ofEpochMilli(row.timestamp)+"\n"+row.text+"\n\n";
                if(text.length()+section.length()+line.length()>MAX_REVIEW_CHARS)throw new IOException("This review page is too large. Select fewer chats and retry the same page.");
                rows.put(item);section.append(line);count++;
            }
            if(rows.length()==0)continue;
            chats.put(new JSONObject().put("id",target.id).put("label",label).put("kind",target.address.endsWith("@g.us")?"group":"individual").put("rows",rows));text.append(section);
        }
        if(count==0)throw new IOException("No eligible text messages on this history page. Try an earlier page or another chat.");
        JSONObject envelope=new JSONObject().put("type","bubbli-reviewed-backup").put("consent",true).put("refreshOnly",refreshOnly).put("batch",new JSONObject().put("version",1).put("chats",chats));
        String payload=envelope.toString();
        if(payload.getBytes(StandardCharsets.UTF_8).length>MAX_BYTES)throw new IOException("Selection exceeds safe transfer size. Select fewer conversations.");
        return new ReviewedBackupBatch(payload,text.toString(),chats.length(),count);
    }
}
