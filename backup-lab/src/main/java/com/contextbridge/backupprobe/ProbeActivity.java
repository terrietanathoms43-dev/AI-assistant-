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
    private static final int PICK=901, PICK_FOLDER=902, AUTH_KEY=903, PICK_CONTACT=904;
    private Uri chosen;
    private TextView status;
    private EditText key;
    private Button choose,folder,verify,savedFolder,forgetFolder;
    private CheckBox rememberFolder,rememberKey,useSavedKey,refreshOnly;
    private Button forgetKey,watchToggle,contactName,noticeToggle,dismissNotice;
    private static final int NOTICE_PERMISSION=905;
    private EditText historyPage;
    private final java.util.Map<String,String> aliases=new java.util.HashMap<>();
    private static final int PAGE_SIZE=20;
    private static final int MAX_PAGE=50000;
    private boolean authPending,authRead,authUseSaved,authRemember;
    private static final Object SNAPSHOT_LOCK=new Object();
    private Thread worker;
    private CheckBox consent;
    private boolean busy;
    private String previewSource="";
    private boolean integrated=false,scopedRefresh=false;
    private final java.util.Set<String> approvedIds=new java.util.HashSet<>();
    private final List<BackupReader.Chat> selectedChats=new ArrayList<>();
    private List<BackupReader.Chat> discovered=new ArrayList<>();
    private String snapshotDigest="";
    
    private Button preview;
    private File privateDir;
    @Override public void onCreate(Bundle state){
        super.onCreate(state);
        integrated=getCallingActivity()!=null&&getPackageName().equals("com.contextbridge.companion")&&getCallingActivity().getPackageName().equals(getPackageName());
        if(integrated&&getIntent().hasExtra("approved_backup_ids")){
            scopedRefresh=true;String[] ids=getIntent().getStringArrayExtra("approved_backup_ids");
            if(ids!=null&&ids.length<=200)for(String id:ids)if(id!=null&&id.matches("[a-f0-9]{64}"))approvedIds.add(id);
        }
        privateDir=new File(getCacheDir(),"backup-preview");
        privateDir.mkdirs();
        // Cleanup runs under the same lock as decryption, not while another reader is active.
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        ScrollView scroll=new ScrollView(this);LinearLayout body=new LinearLayout(this);
        body.setOrientation(LinearLayout.VERTICAL);int p=(int)(20*getResources().getDisplayMetrics().density);body.setPadding(p,p*2,p,p);
        scroll.addView(body);setContentView(scroll);
        TextView title=new TextView(this);title.setText(integrated?"Import WhatsApp backup":"Bubbli Backup Lab");title.setTextSize(26);title.setTextColor(0xff7547a8);body.addView(title);
        TextView desc=new TextView(this);desc.setText("Private experiment. Select your own compatible full .crypt15 backup and enter its matching 64-character key. No key or chat content is uploaded. A temporary private database is removed after each operation. Choose up to five conversations before reading messages. The integrated test build transfers only a reviewed, approved batch to your device workspace. Use fictional or consented redacted test data.");desc.setTextSize(16);body.addView(desc);
        choose=new Button(this);choose.setText("Choose backup file");body.addView(choose);
        choose.setOnClickListener(v->{Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT);i.addCategory(Intent.CATEGORY_OPENABLE);i.setType("*/*");try{startActivityForResult(i,PICK);}catch(Exception e){status.setText("File picker unavailable.");}});
        rememberFolder=new CheckBox(this);rememberFolder.setText("Remember this selected backup folder for future manual checks");rememberFolder.setSaveEnabled(false);body.addView(rememberFolder);
        folder=new Button(this);folder.setText("Find backups in a folder");body.addView(folder);
        folder.setOnClickListener(v->{Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE);i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION|Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);try{startActivityForResult(i,PICK_FOLDER);}catch(Exception e){status.setText("Folder picker unavailable. Choose an individual file instead.");}});
        savedFolder=new Button(this);savedFolder.setText("Check remembered folder for backups");body.addView(savedFolder);savedFolder.setOnClickListener(v->{Uri uri=BackupFolderGrant.saved(this);if(uri==null){status.setText("Folder access is unavailable. Choose the folder again.");updateFolderButtons();}else scanFolder(uri);});
        forgetFolder=new Button(this);forgetFolder.setText("Forget backup folder access");body.addView(forgetFolder);forgetFolder.setOnClickListener(v->{if(busy||authPending)return;BackupWatch.disable(this);if(!BackupFolderGrant.forget(this)){status.setText("Could not revoke folder access. Retry.");return;}chosen=null;resetPreview();key.getText().clear();consent.setChecked(false);rememberFolder.setChecked(false);updateFolderButtons();status.setText("Remembered folder access revoked. Previously imported chats are unchanged.");});
        watchToggle=new Button(this);body.addView(watchToggle);watchToggle.setOnClickListener(v->{
            if(busy||authPending)return;
            if(BackupWatch.enabled(this)){BackupWatch.disable(this);status.setText("Periodic checks disabled.");updateFolderButtons();return;}
            new AlertDialog.Builder(this).setTitle("Check remembered folder periodically?").setMessage("Android may check approximately every six hours, including after restart. Only backup file metadata is inspected. No key is unlocked and no messages are imported automatically. You can disable checks or forget the folder at any time.").setNegativeButton("Cancel",null).setPositiveButton("Enable",(d,w)->{status.setText(BackupWatch.enable(this)?"Periodic detection enabled.":"Remember a readable folder first.");updateFolderButtons();}).show();
        });
        noticeToggle=new Button(this);body.addView(noticeToggle);
        noticeToggle.setOnClickListener(v->{if(!BackupWatch.enabled(this)||busy||authPending)return;
            if(BackupWatch.notices(this)){BackupWatch.setNotices(this,false);updateFolderButtons();return;}
            if(android.os.Build.VERSION.SDK_INT>=33&&!BackupNotice.allowed(this))requestPermissions(new String[]{android.Manifest.permission.POST_NOTIFICATIONS},NOTICE_PERMISSION);
            else{BackupWatch.setNotices(this,true);updateFolderButtons();}
        });
        dismissNotice=new Button(this);dismissNotice.setText("Dismiss backup change notice");body.addView(dismissNotice);
        dismissNotice.setOnClickListener(v->{BackupWatch.acknowledge(this);status.setText(BackupWatch.status(this));});
        key=new EditText(this);key.setHint("Backup encryption key");key.setInputType(InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_VARIATION_PASSWORD|InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS);key.setSingleLine(true);key.setSaveEnabled(false);key.setImportantForAutofill(android.view.View.IMPORTANT_FOR_AUTOFILL_NO);key.setImeOptions(android.view.inputmethod.EditorInfo.IME_FLAG_NO_PERSONALIZED_LEARNING);body.addView(key);
        useSavedKey=new CheckBox(this);useSavedKey.setText("Use saved key with device unlock");useSavedKey.setSaveEnabled(false);body.addView(useSavedKey);
        useSavedKey.setOnCheckedChangeListener((v,on)->{if(on){key.getText().clear();rememberKey.setChecked(false);}key.setEnabled(!on&&!busy&&!authPending);rememberKey.setEnabled(!on&&!busy&&!authPending);});
        rememberKey=new CheckBox(this);rememberKey.setText("Remember key only after successful verification (requires device lock)");rememberKey.setSaveEnabled(false);body.addView(rememberKey);
        forgetKey=new Button(this);forgetKey.setText("Forget saved encryption key");body.addView(forgetKey);forgetKey.setOnClickListener(v->{if(busy||authPending)return;useSavedKey.setChecked(false);rememberKey.setChecked(false);key.getText().clear();status.setText(BackupKeyVault.forget(this)?"Saved encryption key removed.":"Could not remove saved key. Retry.");updateKeyButtons();});
        consent=new CheckBox(this);consent.setText("This is my backup, and I authorize local verification.");consent.setSaveEnabled(false);body.addView(consent);
        refreshOnly=new CheckBox(this);refreshOnly.setText("Refresh previously imported chats only (do not create new chats)");refreshOnly.setSaveEnabled(false);refreshOnly.setChecked(scopedRefresh);body.addView(refreshOnly);
        historyPage=new EditText(this);historyPage.setHint("History page (1 = newest, 2 = older)");historyPage.setInputType(InputType.TYPE_CLASS_NUMBER);historyPage.setText("1");historyPage.setSaveEnabled(false);body.addView(historyPage);
        contactName=new Button(this);contactName.setText("Name selected individual from Contacts");contactName.setEnabled(false);body.addView(contactName);
        contactName.setOnClickListener(v->{if(busy||authPending||selectedChats.size()!=1)return;
            BackupReader.Chat c=selectedChats.get(0);if(!c.address.matches("[0-9]{7,15}@s\\.whatsapp\\.net")){status.setText("This address cannot be matched to a phone number. Rename the imported chat in Bubbli instead.");return;}
            Intent pick=new Intent(Intent.ACTION_PICK);pick.setType(android.provider.ContactsContract.CommonDataKinds.Phone.CONTENT_TYPE);
            try{startActivityForResult(pick,PICK_CONTACT);}catch(RuntimeException e){status.setText("Contact picker unavailable. Rename the imported chat in Bubbli instead.");}
        });
        verify=new Button(this);verify.setText("Find chats privately");body.addView(verify);
        preview=new Button(this);preview.setText("Preview selected chats (re-enter key)");preview.setEnabled(false);body.addView(preview);
        preview.setOnClickListener(v->runProbe(true));
        status=new TextView(this);status.setTextSize(16);status.setText("No backup selected. Encrypted size limit up to 64 MiB depending on available memory.");body.addView(status);
        verify.setOnClickListener(v->runProbe(false));
        updateFolderButtons();updateKeyButtons();if(BackupWatch.enabled(this))status.setText(BackupWatch.status(this));
        if(scopedRefresh){Uri tree=BackupFolderGrant.saved(this);if(approvedIds.isEmpty()){status.setText("No approved backup chats. Return to Bubbli.");verify.setEnabled(false);}else if(tree==null)status.setText("Remember a folder first. Only approved chats will be eligible.");else scanFolder(tree);}
    }
    @Override protected void onActivityResult(int req,int result,Intent data){
        super.onActivityResult(req,result,data);
        if(req==AUTH_KEY){
            if(!authPending)return;
            authPending=false;updateKeyButtons();updateFolderButtons();
            if(result!=RESULT_OK){key.getText().clear();status.setText("Device unlock cancelled. Nothing imported.");return;}
            startProbe(authRead,authUseSaved,authRemember);return;
        }
        if(result!=RESULT_OK||data==null)return;
        Uri uri=data.getData();if(uri==null||!"content".equals(uri.getScheme()))return;
        if(req==PICK_CONTACT){resolveContact(uri);return;}
        if(req==PICK){resetPreview();chosen=uri;status.setText("File selected. Enter the matching key.");}
        if(req==PICK_FOLDER){if(rememberFolder.isChecked()&&!BackupFolderGrant.remember(this,uri,data.getFlags())){status.setText("Could not remember this folder. Forget the old saved folder first or continue with this selection.");}updateFolderButtons();scanFolder(uri);}
    }
    private void resolveContact(Uri uri){
        if(busy||authPending||selectedChats.size()!=1)return;
        BackupReader.Chat chat=selectedChats.get(0);
        String[] cols={android.provider.ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME,android.provider.ContactsContract.CommonDataKinds.Phone.NORMALIZED_NUMBER,android.provider.ContactsContract.CommonDataKinds.Phone.NUMBER};
        try(Cursor c=getContentResolver().query(uri,cols,null,null,null)){
            if(c==null||!c.moveToFirst())throw new IOException("No contact");
            String name=c.getString(0),number=c.getString(1);if(number==null||number.isEmpty())number=c.getString(2);
            if(number==null||name==null||name.trim().isEmpty()||!chat.address.matches("[0-9]{7,15}@s\\.whatsapp\\.net")||!chat.address.split("@")[0].equals(number.replaceAll("[^0-9]",""))){status.setText("Contact number did not exactly match this WhatsApp chat. No name was changed.");return;}
            String label=name.trim().substring(0,Math.min(80,name.trim().length()));aliases.put(chat.id,label);status.setText("Selected chat named "+label+". The number will not be transferred.");
        }catch(Exception e){status.setText("Contact name unavailable. Rename the chat after import.");}
    }
    @Override public void onRequestPermissionsResult(int request,String[] permissions,int[] grants){
        super.onRequestPermissionsResult(request,permissions,grants);
        if(request==NOTICE_PERMISSION){BackupWatch.setNotices(this,BackupNotice.allowed(this));updateFolderButtons();}
    }
    private void updateFolderButtons(){boolean saved=BackupFolderGrant.saved(this)!=null;savedFolder.setEnabled(saved&&!busy&&!authPending);forgetFolder.setEnabled(saved&&!busy&&!authPending);watchToggle.setEnabled(saved&&!busy&&!authPending);watchToggle.setText(BackupWatch.enabled(this)?"Disable periodic backup checks":"Enable periodic backup checks");noticeToggle.setEnabled(BackupWatch.enabled(this)&&!busy&&!authPending);noticeToggle.setText(BackupWatch.notices(this)?"Disable backup notifications":"Enable backup notifications");dismissNotice.setEnabled(BackupWatch.enabled(this)&&!busy&&!authPending);}
    private void updateKeyButtons(){historyPage.setEnabled(!busy&&!authPending);contactName.setEnabled(!busy&&!authPending&&selectedChats.size()==1);refreshOnly.setEnabled(!scopedRefresh&&!busy&&!authPending);boolean has=BackupKeyVault.has(this);useSavedKey.setEnabled(has&&!busy&&!authPending);if(!has)useSavedKey.setChecked(false);forgetKey.setEnabled(has&&!busy&&!authPending);key.setEnabled(!useSavedKey.isChecked()&&!busy&&!authPending);rememberKey.setEnabled(!useSavedKey.isChecked()&&!busy&&!authPending);}
    private void scanFolder(Uri tree){
        if(busy||authPending)return;
        busy=true;updateFolderButtons();updateKeyButtons();choose.setEnabled(false);folder.setEnabled(false);verify.setEnabled(false);resetPreview();chosen=null;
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
                if(isDestroyed()||isFinishing())return;
                busy=false;updateFolderButtons();updateKeyButtons();choose.setEnabled(true);folder.setEnabled(true);verify.setEnabled(true);
                if(error){status.setText("Folder unavailable. Select a backup file individually.");return;}
                if(found.isEmpty()){status.setText("No supported full .crypt15 files found here. Choose WhatsApp's Databases folder.");return;}
                if(scopedRefresh){BackupCandidates.Entry newest=found.get(0);chosen=DocumentsContract.buildDocumentUriUsingTree(tree,newest.id);if(BackupKeyVault.has(this))useSavedKey.setChecked(true);status.setText("Latest supported backup selected. Confirm permission and unlock or enter the key to find previously imported chats.");return;}
                String[] labels=new String[found.size()];
                for(int i=0;i<found.size();i++){BackupCandidates.Entry e=found.get(i);labels[i]=e.name+(e.size<0?"": " ("+e.size/1024+" KiB)");}
                new android.app.AlertDialog.Builder(this).setTitle("Choose a full backup").setItems(labels,(dialog,index)->{
                    resetPreview();chosen=DocumentsContract.buildDocumentUriUsingTree(tree,found.get(index).id);status.setText("Backup selected. Enter its matching key.");
                }).setNegativeButton("Cancel",null).show();
            });
        },"backup-folder").start();
    }
    private void resetPreview(){discovered.clear();snapshotDigest="";previewSource="";selectedChats.clear();aliases.clear();historyPage.setText("1");contactName.setEnabled(false);preview.setEnabled(false);}
    private String sourceScope(byte[] root)throws java.security.GeneralSecurityException {
        // A random installation salt prevents sharing source identity across installations.
        android.content.SharedPreferences prefs=getSharedPreferences("backup-source-v1",MODE_PRIVATE);
        String salt=prefs.getString("salt",null);
        if(salt==null){salt=UUID.randomUUID().toString();if(!prefs.edit().putString("salt",salt).commit())throw new java.security.GeneralSecurityException("Unable to save local source scope");}
        javax.crypto.Mac mac=javax.crypto.Mac.getInstance("HmacSHA256");
        mac.init(new javax.crypto.spec.SecretKeySpec(root,"HmacSHA256"));
        return java.util.Base64.getEncoder().encodeToString(mac.doFinal(("bubbli-source-v1:"+salt).getBytes(java.nio.charset.StandardCharsets.UTF_8)));
    }
    private void pickChat(){
        if(scopedRefresh&&discovered.size()<=5&&!discovered.isEmpty()){selectedChats.clear();selectedChats.addAll(discovered);preview.setEnabled(true);updateKeyButtons();status.setText("Selected "+selectedChats.size()+" previously imported chats. Unlock or enter the key and preview new text.");return;}
        String[] labels=new String[discovered.size()];boolean[] checks=new boolean[labels.length];
        for(int i=0;i<labels.length;i++){BackupReader.Chat c=discovered.get(i);labels[i]=c.label+" · "+c.address+" ("+c.count+" text rows)";}
        new AlertDialog.Builder(this).setTitle("Choose up to five conversations (latest 200 shown)").setMultiChoiceItems(labels,checks,(dialog,i,on)->checks[i]=on)
            .setPositiveButton("Review selection",(dialog,which)->{
                selectedChats.clear();for(int i=0;i<checks.length;i++)if(checks[i])selectedChats.add(discovered.get(i));
                if(selectedChats.isEmpty()||selectedChats.size()>5){selectedChats.clear();preview.setEnabled(false);status.setText("Select one to five conversations.");pickChat();return;}
                preview.setEnabled(true);updateKeyButtons();status.setText("Selected "+selectedChats.size()+" chats. Choose a history page and enter or unlock the matching key to review up to 20 eligible text rows per chat.");
            }).setNegativeButton("Cancel",null).show();
    }
    private void reviewBatch(List<BackupReader.Chat> targets,List<List<BackupReader.Message>> batches){
        try{
            org.json.JSONArray chats=new org.json.JSONArray();StringBuilder text=new StringBuilder();
            for(int i=0;i<targets.size();i++){
                BackupReader.Chat target=targets.get(i);org.json.JSONArray rows=new org.json.JSONArray();
                String label=aliases.getOrDefault(target.id,target.label);
                StringBuilder section=new StringBuilder(label+"\n");
                for(BackupReader.Message row:batches.get(i)){
                    if(rows.length()>=PAGE_SIZE)break;
                    if(row.text.trim().isEmpty())continue;
                    org.json.JSONObject item=new org.json.JSONObject();item.put("id",row.id);item.put("sender",row.sender);item.put("timestamp",row.timestamp);item.put("body",row.text);
                    String line=row.sender+" · "+java.time.Instant.ofEpochMilli(row.timestamp)+"\n"+row.text+"\n\n";
                    if(text.length()+section.length()+line.length()>80000){status.setText("This review page is too large. Select fewer chats and retry the same page; nothing was imported.");return;}
                    rows.put(item);section.append(line);
                }
                if(rows.length()==0)continue;
                org.json.JSONObject chat=new org.json.JSONObject();chat.put("id",target.id);chat.put("label",label);chat.put("kind",target.address.endsWith("@g.us")?"group":"individual");chat.put("rows",rows);chats.put(chat);text.append(section);
            }
            if(chats.length()==0){status.setText("No supported messages in selection.");return;}
            org.json.JSONObject batch=new org.json.JSONObject();batch.put("version",1);batch.put("chats",chats);
            org.json.JSONObject envelope=new org.json.JSONObject();envelope.put("type","bubbli-reviewed-backup");envelope.put("consent",true);envelope.put("refreshOnly",refreshOnly.isChecked());envelope.put("batch",batch);
            String payload=envelope.toString();
            if(payload.getBytes(java.nio.charset.StandardCharsets.UTF_8).length>200000){status.setText("Selection exceeds safe transfer size. Select fewer conversations.");return;}
            AlertDialog.Builder dialog=new AlertDialog.Builder(this).setTitle("Review exact messages ("+chats.length()+" chats)").setMessage("Only the text shown below will be transferred. This history page excludes oversized and unsupported messages. To import older eligible messages, select the next page on the same backup snapshot. A refresh will be rejected if any selected chat has not already been imported or has been removed.\n\n"+text).setNegativeButton("Discard",null);
            if(integrated)dialog.setPositiveButton("Approve and import",(d,w)->{if(!consent.isChecked()){status.setText("Confirm permission first.");return;}Intent result=new Intent();result.putExtra("bubbli_backup_batch",payload);setResult(RESULT_OK,result);finish();});
            else dialog.setPositiveButton("Close",null);
            dialog.show();
        }catch(Exception e){status.setText("Unable to prepare reviewed selection. Nothing imported.");}
    }
    private void runProbe(boolean readMessages){
        if(busy||authPending)return;
        if((scopedRefresh&&approvedIds.isEmpty())||chosen==null||!consent.isChecked()||(readMessages&&selectedChats.isEmpty())){status.setText("Select a backup and confirm authorization first.");return;}
        boolean saved=useSavedKey.isChecked(),remember=rememberKey.isChecked();
        if(saved||remember){
            if(!BackupKeyVault.secure(this)){status.setText("Set a secure device lock or enter the key without saving it.");return;}
            android.app.KeyguardManager km=getSystemService(android.app.KeyguardManager.class);
            Intent prompt=km.createConfirmDeviceCredentialIntent("Unlock backup key","Confirm your device credential for this local backup operation.");
            if(prompt==null){status.setText("Device unlock unavailable. Enter the key without saving it.");return;}
            authPending=true;authRead=readMessages;authUseSaved=saved;authRemember=remember;updateKeyButtons();updateFolderButtons();
            try{startActivityForResult(prompt,AUTH_KEY);}catch(RuntimeException e){authPending=false;updateKeyButtons();updateFolderButtons();status.setText("Unable to open device unlock.");}
            return;
        }
        startProbe(readMessages,false,false);
    }
    private void startProbe(boolean readMessages,boolean saved,boolean remember){
        if(busy||chosen==null||!consent.isChecked()||(readMessages&&selectedChats.isEmpty()))return;
        final byte[] root;
        try{root=saved?BackupKeyVault.load(this):Crypt15Probe.parseKey(key.getText());}
        catch(Exception e){status.setText(saved?"Saved key unavailable or locked. Forget it and enter the matching key manually.":"Enter the 64-character backup key.");return;}
        finally{key.getText().clear();}
        final int offset;
        try{int page=Integer.parseInt(historyPage.getText().toString().trim());if(page<1||page>MAX_PAGE)throw new NumberFormatException();offset=(page-1)*PAGE_SIZE;}catch(NumberFormatException e){Arrays.fill(root,(byte)0);status.setText("Enter a history page from 1 to "+MAX_PAGE+".");return;}
        final Uri uri=chosen;final List<BackupReader.Chat> targets=new ArrayList<>(selectedChats);final String expected=snapshotDigest,expectedSource=previewSource;
        if(!readMessages)resetPreview();
        busy=true;updateFolderButtons();updateKeyButtons();choose.setEnabled(false);folder.setEnabled(false);verify.setEnabled(false);preview.setEnabled(false);status.setText("Processing locally…");
        worker=new Thread(()->{
            String result="Backup processing failed.";byte[] file=null;File temp=null,encrypted=null;List<BackupReader.Chat> chats=null;List<List<BackupReader.Message>> messages=null;String digest="",source="";
            synchronized(SNAPSHOT_LOCK){
            try(InputStream in=getContentResolver().openInputStream(uri)){
                if(in==null||Thread.currentThread().isInterrupted())throw new IOException("No file stream or cancelled");
                File[] leftovers=privateDir.listFiles();if(leftovers==null)throw new IOException("Private cache unavailable");for(File leftover:leftovers)if(leftover.isFile()&&!leftover.delete())throw new IOException("Previous cache cleanup failed");
                source=sourceScope(root);
                Runtime runtime=Runtime.getRuntime();long available=runtime.maxMemory()-(runtime.totalMemory()-runtime.freeMemory());
                int limit=BackupInput.memoryLimit(available);
                if(privateDir.getUsableSpace()<Crypt15Probe.MAX_EXPANDED_BYTES+Crypt15Probe.MAX_BYTES+16L*1024*1024)throw new IOException("Not enough private storage");
                encrypted=File.createTempFile("input-",".enc",privateDir);
                file=BackupInput.read(in,encrypted,limit);
                if(!encrypted.delete())throw new IOException("Encrypted staging cleanup failed");
                encrypted=null;
                digest=java.util.Base64.getEncoder().encodeToString(java.security.MessageDigest.getInstance("SHA-256").digest(file));
                if(readMessages&&(!expected.equals(digest)||!expectedSource.equals(source)))throw new IOException("Backup or key changed");
                if(Thread.currentThread().isInterrupted())throw new IOException("Cancelled");
                temp=File.createTempFile("snapshot-",".db",privateDir);
                try(OutputStream dbout=new FileOutputStream(temp)){Crypt15Probe.verify(file,root,dbout);}
                try(BackupReader reader=new BackupReader(temp)){
                    if(readMessages){messages=new ArrayList<>();for(BackupReader.Chat target:targets){if(scopedRefresh&&!approvedIds.contains(target.id))throw new IOException("Unapproved chat");messages.add(reader.messages(target,source,offset,PAGE_SIZE));}result="Review selected text messages. Nothing imported yet.";}
                    else{chats=reader.chats(source);if(scopedRefresh)chats.removeIf(c->!approvedIds.contains(c.id));result=chats.isEmpty()?"No supported approved text conversations found.":"Authenticated backup. Choose conversations to review.";}
                }
                if(remember&&!Thread.currentThread().isInterrupted()){
                    try{BackupKeyVault.save(this,root);result+=" Key saved with device credential protection.";}
                    catch(Exception e){result+=" Key was not saved. Retry device unlock if needed.";}
                }
            }catch(AEADBadTagException e){result="Authentication failed. Check the matching key and backup integrity.";messages=null;chats=null;}
            catch(Exception e){result="Could not read backup. It may have changed, exceeded limits, or use an unsupported schema. No messages imported.";messages=null;chats=null;}
            finally{Arrays.fill(root,(byte)0);if(file!=null)Arrays.fill(file,(byte)0);if(encrypted!=null)encrypted.delete();if(temp!=null){new File(temp.getPath()+"-journal").delete();new File(temp.getPath()+"-wal").delete();new File(temp.getPath()+"-shm").delete();if(!temp.delete()){result="Temporary database cleanup failed. Close and reopen to retry cleanup.";chats=null;messages=null;}}}
            }
            final String message=result,hash=digest,scope=source;final List<BackupReader.Chat> found=chats;final List<List<BackupReader.Message>> rows=messages;
            runOnUiThread(()->{if(isDestroyed()||isFinishing())return;busy=false;updateFolderButtons();updateKeyButtons();choose.setEnabled(true);folder.setEnabled(true);verify.setEnabled(true);preview.setEnabled(!selectedChats.isEmpty());status.setText(message);
                if(found!=null&&!found.isEmpty()){discovered=new ArrayList<>(found);snapshotDigest=hash;previewSource=scope;pickChat();}
                if(rows!=null)reviewBatch(targets,rows);
            });
        },"backup-probe");worker.start();
    }
    @Override protected void onDestroy(){if(worker!=null)worker.interrupt();if(key!=null)key.getText().clear();super.onDestroy();}
}
