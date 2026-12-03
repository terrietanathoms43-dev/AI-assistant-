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
import javax.crypto.AEADBadTagException;

public final class ProbeActivity extends Activity {
    private static final int PICK=901, PICK_FOLDER=902;
    private Uri chosen;
    private TextView status;
    private EditText key;
    private Button choose,folder,verify;
    private CheckBox consent;
    private boolean busy;
    @Override public void onCreate(Bundle state){
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        ScrollView scroll=new ScrollView(this);LinearLayout body=new LinearLayout(this);
        body.setOrientation(LinearLayout.VERTICAL);int p=(int)(20*getResources().getDisplayMetrics().density);body.setPadding(p,p*2,p,p);
        scroll.addView(body);setContentView(scroll);
        TextView title=new TextView(this);title.setText("Bubbli Backup Lab");title.setTextSize(26);title.setTextColor(0xff7547a8);body.addView(title);
        TextView desc=new TextView(this);desc.setText("Private experiment. Select your own small full .crypt15 backup and enter its matching 64-character key. No chat content or key is uploaded, saved or displayed. This test only verifies decryption and a SQLite header.");desc.setTextSize(16);body.addView(desc);
        choose=new Button(this);choose.setText("Choose backup file");body.addView(choose);
        choose.setOnClickListener(v->{Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT);i.addCategory(Intent.CATEGORY_OPENABLE);i.setType("*/*");try{startActivityForResult(i,PICK);}catch(Exception e){status.setText("File picker unavailable.");}});
        folder=new Button(this);folder.setText("Find backups in a folder");body.addView(folder);
        folder.setOnClickListener(v->{Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE);i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);try{startActivityForResult(i,PICK_FOLDER);}catch(Exception e){status.setText("Folder picker unavailable. Choose an individual file instead.");}});
        key=new EditText(this);key.setHint("Backup encryption key");key.setInputType(InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_VARIATION_PASSWORD|InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS);key.setSingleLine(true);key.setSaveEnabled(false);key.setImportantForAutofill(android.view.View.IMPORTANT_FOR_AUTOFILL_NO);key.setImeOptions(android.view.inputmethod.EditorInfo.IME_FLAG_NO_PERSONALIZED_LEARNING);body.addView(key);
        consent=new CheckBox(this);consent.setText("This is my backup, and I authorize local verification.");consent.setSaveEnabled(false);body.addView(consent);
        verify=new Button(this);verify.setText("Verify privately");body.addView(verify);
        status=new TextView(this);status.setTextSize(16);status.setText("No backup selected. Limit: 24 MB encrypted.");body.addView(status);
        verify.setOnClickListener(v->runProbe());
    }
    @Override protected void onActivityResult(int req,int result,Intent data){
        super.onActivityResult(req,result,data);
        if(result!=RESULT_OK||data==null)return;
        Uri uri=data.getData();if(uri==null||!"content".equals(uri.getScheme()))return;
        if(req==PICK){chosen=uri;status.setText("File selected. Enter the matching key.");}
        if(req==PICK_FOLDER)scanFolder(uri);
    }
    private void scanFolder(Uri tree){
        if(busy)return;
        busy=true;choose.setEnabled(false);folder.setEnabled(false);verify.setEnabled(false);chosen=null;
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
                    chosen=DocumentsContract.buildDocumentUriUsingTree(tree,found.get(index).id);status.setText("Backup selected. Enter its matching key.");
                }).setNegativeButton("Cancel",null).show();
            });
        },"backup-folder").start();
    }
    private void runProbe(){
        if(busy)return;
        if(chosen==null||!consent.isChecked()){status.setText("Select a backup and confirm authorization first.");return;}
        final byte[] root;
        try{root=Crypt15Probe.parseKey(key.getText());}catch(IOException e){status.setText(e.getMessage());return;}finally{key.getText().clear();}
        final Uri uri=chosen;busy=true;choose.setEnabled(false);folder.setEnabled(false);verify.setEnabled(false);status.setText("Verifying locally…");
        new Thread(()->{
            String result;byte[] file=null;
            try(InputStream in=getContentResolver().openInputStream(uri)){
                if(in==null)throw new IOException("No file stream");
                ByteArrayOutputStream out=new ByteArrayOutputStream();byte[] buf=new byte[8192];int n;
                while((n=in.read(buf))!=-1){if(out.size()+n>Crypt15Probe.MAX_BYTES)throw new IOException("Too large");out.write(buf,0,n);}
                file=out.toByteArray();Crypt15Probe.verify(file,root);
                result="Success: authenticated decryption and SQLite header verified. No chats imported or stored.";
            }catch(AEADBadTagException e){result="Authentication failed. Check the matching key and backup integrity.";}
            catch(Exception e){result="Could not verify. The backup may be too large, unsupported or damaged. No chats imported.";}
            finally{Arrays.fill(root,(byte)0);if(file!=null)Arrays.fill(file,(byte)0);}
            final String message=result;runOnUiThread(()->{if(isDestroyed())return;busy=false;choose.setEnabled(true);folder.setEnabled(true);verify.setEnabled(true);status.setText(message);});
        },"backup-probe").start();
    }
}
