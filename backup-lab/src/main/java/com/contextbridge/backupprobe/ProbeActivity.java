package com.contextbridge.backupprobe;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.provider.DocumentsContract;
import android.database.Cursor;
import java.util.ArrayList;
import java.util.List;
import android.text.InputType;
import android.view.WindowManager;
import android.widget.*;
import java.io.*;
import java.util.Arrays;
import java.util.UUID;
import android.app.AlertDialog;
import javax.crypto.AEADBadTagException;

public final class ProbeActivity extends Activity {
    private static final int PICK=901, PICK_FOLDER=902;
    private Uri chosen;
    private TextView status;
    private EditText key;
    private Button choose,folder,verify;
    private CheckBox consent;
    private boolean busy;
    private final String previewSource=UUID.randomUUID().toString();
    private List<BackupReader.Chat> discovered=new ArrayList<>();
    private String snapshotDigest="";
    private BackupReader.Chat selectedChat;
    private Button preview;
    private File privateDir;
    @Override public void onCreate(Bundle state){
        super.onCreate(state);
        privateDir=new File(getCacheDir(),"backup-preview");
        privateDir.mkdirs();
        File[] leftovers=privateDir.listFiles();if(leftovers!=null)for(File f:leftovers)if(f.isFile())f.delete();
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        ScrollView scroll=new ScrollView(this);LinearLayout body=new LinearLayout(this);
        body.setOrientation(LinearLayout.VERTICAL);int p=(int)(20*getResources().getDisplayMetrics().density);body.setPadding(p,p*2,p,p);
        scroll.addView(body);setContentView(scroll);
        TextView title=new TextView(this);title.setText("Bubbli Backup Lab");title.setTextSize(26);title.setTextColor(0xff7547a8);body.addView(title);
        TextView desc=new TextView(this);desc.setText("Private experiment. Select your own small full .crypt15 backup and enter its matching 64-character key. No key or chat content is uploaded. A temporary private database is removed after each operation. Choose a conversation before reading messages. Use fictional or consented redacted test data.");desc.setTextSize(16);body.addView(desc);
        choose=new Button(this);choose.setText("Choose backup file");body.addView(choose);
        choose.setOnClickListener(v->{Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT);i.addCategory(Intent.CATEGORY_OPENABLE);i.setType("*/*");try{startActivityForResult(i,PICK);}catch(Exception e){status.setText("File picker unavailable.");}});
        folder=new Button(this);folder.setText("Find backups in a folder");body.addView(folder);
        folder.setOnClickListener(v->{Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE);i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);try{startActivityForResult(i,PICK_FOLDER);}catch(Exception e){status.setText("Folder picker unavailable. Choose an individual file instead.");}});
        key=new EditText(this);key.setHint("Backup encryption key");key.setInputType(InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_VARIATION_PASSWORD|InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS);key.setSingleLine(true);key.setSaveEnabled(false);key.setImportantForAutofill(android.view.View.IMPORTANT_FOR_AUTOFILL_NO);key.setImeOptions(android.view.inputmethod.EditorInfo.IME_FLAG_NO_PERSONALIZED_LEARNING);body.addView(key);
        consent=new CheckBox(this);consent.setText("This is my backup, and I authorize local verification.");consent.setSaveEnabled(false);body.addView(consent);
        verify=new Button(this);verify.setText("Find chats privately");body.addView(verify);
        preview=new Button(this);preview.setText("Preview selected chat (re-enter key)");preview.setEnabled(false);body.addView(preview);
        preview.setOnClickListener(v->runProbe(true));
        status=new TextView(this);status.setTextSize(16);status.setText("No backup selected. Limit: 24 MB encrypted.");body.addView(status);
        verify.setOnClickListener(v->runProbe(false));
    }
    @Override protected void onActivityResult(int req,int result,Intent data){
        super.onActivityResult(req,result,data);
        if(result!=RESULT_OK||data==null)return;
        Uri uri=data.getData();if(uri==null||!"content".equals(uri.getScheme()))return;
        if(req==PICK){resetPreview();chosen=uri;status.setText("File selected. Enter the matching key.");}
        if(req==PICK_FOLDER)scanFolder(uri);
    }
    private void scanFolder(Uri tree){
        if(busy)return;
        busy=true;choose.setEnabled(false);folder.setEnabled(false);verify.setEnabled(false);resetPreview();chosen=null;
        status.setText("Looking for full CRYPT15 backups in your selected folder…");
        new Thread(()->{
            List<BackupCandidates.Entry> entries=new ArrayList<>();
            boolean failed=false;
            try{
                Uri children=DocumentsContract.buildChildDocumentsUriUsingTree(tree,DocumentsContract.getTreeDocumentId(tree));
                String[] cols={DocumentsContract.Document.COLUMN_DOCUMENT_ID,DocumentsContract.Document.COLUMN_DISPLAY_NAME,DocumentsContract.Document.COLUMN_MIME_TYPE,DocumentsContract.Document.COLUMN_LAST_MODIFIED,DocumentsContract.Document.COLUMN_SIZE};
                try(Cursor c=getContentResolver().query(children,cols,null,null,null)){
                    if(c==null)throw new IOException("No directory access");
                    int seen=0;
                    while(c.moveToNext()){
                        if(++seen>5000)throw new IOException("Directory too large");
                        if(DocumentsContract.Document.MIME_TYPE_DIR.equals(c.getString(2)))continue;
                        entries.add(new BackupCandidates.Entry(c.getString(0),c.getString(1),c.isNull(3)?0:c.getLong(3),c.isNull(4)?-1:c.getLong(4)));
                    }
                }
            }catch(Exception e){failed=true;}
            final boolean error=failed;
            final List<BackupCandidates.Entry> found=BackupCandidates.sorted(entries);
            runOnUiThread(()->{
                if(isDestroyed())return;
                busy=false;choose.setEnabled(true);folder.setEnabled(true);verify.setEnabled(true);
                if(error){status.setText("Folder unavailable. Select a backup file individually.");return;}
                if(found.isEmpty()){status.setText("No supported full .crypt15 files found here. Choose WhatsApp's Databases folder.");return;}
                String[] labels=new String[found.size()];
                for(int i=0;i<found.size();i++){BackupCandidates.Entry e=found.get(i);labels[i]=e.name+(e.size<0?"": " ("+e.size/1024+" KiB)");}
                new android.app.AlertDialog.Builder(this).setTitle("Choose a full backup").setItems(labels,(dialog,index)->{
                    resetPreview();chosen=DocumentsContract.buildDocumentUriUsingTree(tree,found.get(index).id);status.setText("Backup selected. Enter its matching key.");
                }).setNegativeButton("Cancel",null).show();
            });
        },"backup-folder").start();
    }
    private void resetPreview(){discovered.clear();snapshotDigest="";selectedChat=null;preview.setEnabled(false);}
    private void pickChat(){
        String[] labels=new String[discovered.size()];
        for(int i=0;i<labels.length;i++){BackupReader.Chat c=discovered.get(i);labels[i]=c.label+" ("+c.count+" text rows)";}
        new AlertDialog.Builder(this).setTitle("Choose one conversation to preview").setItems(labels,(dialog,i)->{selectedChat=discovered.get(i);preview.setEnabled(true);status.setText("Selected "+selectedChat.label+". Enter the key again to read up to 500 recent text messages.");}).setNegativeButton("Cancel",null).show();
    }
    private void runProbe(boolean readMessages){
        if(busy)return;
        if(chosen==null||!consent.isChecked()||(readMessages&&selectedChat==null)){status.setText("Select a backup and confirm authorization first.");return;}
        final byte[] root;
        try{root=Crypt15Probe.parseKey(key.getText());}catch(IOException e){status.setText(e.getMessage());return;}finally{key.getText().clear();}
        final Uri uri=chosen;final BackupReader.Chat target=selectedChat;final String expected=snapshotDigest;
        if(!readMessages)resetPreview();
        busy=true;choose.setEnabled(false);folder.setEnabled(false);verify.setEnabled(false);preview.setEnabled(false);status.setText("Processing locally…");
        new Thread(()->{
            String result;byte[] file=null;File temp=null;List<BackupReader.Chat> chats=null;List<BackupReader.Message> messages=null;String digest="";
            try(InputStream in=getContentResolver().openInputStream(uri)){
                if(in==null)throw new IOException("No file stream");
                ByteArrayOutputStream out=new ByteArrayOutputStream();byte[] buf=new byte[8192];int n;
                while((n=in.read(buf))!=-1){if(out.size()+n>Crypt15Probe.MAX_BYTES)throw new IOException("Too large");out.write(buf,0,n);}
                file=out.toByteArray();
                digest=java.util.Base64.getEncoder().encodeToString(java.security.MessageDigest.getInstance("SHA-256").digest(file));
                if(readMessages&&!expected.equals(digest))throw new IOException("Backup changed");
                temp=File.createTempFile("snapshot-",".db",privateDir);
                try(OutputStream dbout=new FileOutputStream(temp)){Crypt15Probe.verify(file,root,dbout);}
                try(BackupReader reader=new BackupReader(temp)){
                    if(readMessages){messages=reader.messages(target,previewSource);result="Selected conversation preview. No messages imported.";}
                    else{chats=reader.chats(previewSource);result=chats.isEmpty()?"No supported text conversations found.":"Authenticated backup. Choose a conversation to preview.";}
                }
            }catch(AEADBadTagException e){result="Authentication failed. Check the matching key and backup integrity.";}
            catch(Exception e){result="Could not read backup. It may have changed, exceeded limits, or use an unsupported schema. No messages imported.";}
            finally{Arrays.fill(root,(byte)0);if(file!=null)Arrays.fill(file,(byte)0);if(temp!=null){new File(temp.getPath()+"-journal").delete();new File(temp.getPath()+"-wal").delete();new File(temp.getPath()+"-shm").delete();if(!temp.delete()){result="Temporary database cleanup failed. Close the lab and reopen to retry cleanup.";chats=null;messages=null;}}}
            final String message=result,hash=digest;final List<BackupReader.Chat> found=chats;final List<BackupReader.Message> rows=messages;
            runOnUiThread(()->{if(isDestroyed())return;busy=false;choose.setEnabled(true);folder.setEnabled(true);verify.setEnabled(true);preview.setEnabled(selectedChat!=null);status.setText(message);
                if(found!=null&&!found.isEmpty()){discovered=new ArrayList<>(found);snapshotDigest=hash;pickChat();}
                if(rows!=null){StringBuilder text=new StringBuilder();for(BackupReader.Message row:rows){text.append(row.sender).append(" · ").append(java.time.Instant.ofEpochMilli(row.timestamp)).append("\n").append(row.text).append("\n\n");if(text.length()>100000){text.append("Preview display limit reached.");break;}}
                    new AlertDialog.Builder(this).setTitle("Local text preview").setMessage(text.length()==0?"No supported text messages.":text.toString()).setPositiveButton("Close",null).show();}
            });
        },"backup-probe").start();
    }
}
