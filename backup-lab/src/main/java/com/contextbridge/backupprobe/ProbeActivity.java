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
    private Button choose,folder,verify,savedFolder,forgetFolder,olderBackups;
    private Uri pendingTree,listedTree;
    private List<BackupCandidates.Entry> availableBackups=new ArrayList<>();
    private boolean initialScan=true;
    private LinearLayout unlockPanel,advancedPanel;
    private TextView stepLabel,keyHelp;
    private CheckBox showKey;
    private Button advancedToggle;
    private CheckBox rememberFolder,rememberKey,useSavedKey,refreshOnly;
    private Button forgetKey,watchToggle,contactName,noticeToggle,dismissNotice;
    private static final int NOTICE_PERMISSION=905,CONTACT_PERMISSION=906;
    private Button matchNames;
    private EditText historyPage;
    private final java.util.Map<String,String> aliases=new java.util.HashMap<>();
    private static final int PAGE_SIZE=100;
    private static final int MAX_PAGE=10000;
    private boolean authPending,authRead,authUseSaved,authRemember,authAccepted;

    private Thread worker;
    private final BackupSessionKey sessionKey=new BackupSessionKey();
    private final android.os.Handler sessionHandler=new android.os.Handler(android.os.Looper.getMainLooper());
    private final Runnable expireSession=()->{sessionKey.clear();if(this.preview!=null){this.preview.setText("Import selected chats");refreshLayout();}};
    private volatile boolean foreground,cancelRequested;
    private File unlockedSnapshot;
    private static final int MAX_SELECTED=50;
    private Button reselect,cancelWork;
    private CheckBox consent;
    private boolean busy;
    private String previewSource="";
    private boolean integrated=false,scopedRefresh=false,automatic=false,addOnly=false;
    private final java.util.Set<String> existingIds=new java.util.HashSet<>();
    private CheckBox autoRefresh;
    private String autoFingerprint="";
    private final java.util.Set<String> approvedIds=new java.util.HashSet<>();
    private final List<BackupReader.Chat> selectedChats=new ArrayList<>();
    private List<BackupReader.Chat> discovered=new ArrayList<>();
    private String snapshotDigest="";
    
    private Button preview;
    private File privateDir;
    @Override public void onCreate(Bundle state){
        super.onCreate(state);
        integrated=getCallingActivity()!=null&&(getPackageName().equals("com.contextbridge.companion")||getPackageName().equals("com.contextbridge.companion.backuptrial")||getPackageName().equals("com.contextbridge.companion.backuptrial2")||getPackageName().equals("com.contextbridge.companion.backuptrial3")||getPackageName().equals("com.contextbridge.companion.backuptrial4")||getPackageName().equals("com.contextbridge.companion.backuptrial5")||getPackageName().equals("com.contextbridge.companion.backuptrial6")||getPackageName().equals("com.contextbridge.companion.backuptrial7")||getPackageName().equals("com.contextbridge.companion.backuptrial8"))&&getCallingActivity().getPackageName().equals(getPackageName());
        if(integrated&&getIntent().hasExtra("approved_backup_ids")){
            scopedRefresh=true;String[] ids=getIntent().getStringArrayExtra("approved_backup_ids");
            if(ids!=null&&ids.length<=200)for(String id:ids)if(id!=null&&id.matches("[a-f0-9]{64}"))approvedIds.add(id);
        }
        automatic=integrated&&scopedRefresh&&getIntent().getBooleanExtra("automatic_refresh",false)&&AutoRefresh.enabled(this);
        addOnly=integrated&&!scopedRefresh&&getIntent().hasExtra("existing_backup_ids");
        if(addOnly){String[] ids=getIntent().getStringArrayExtra("existing_backup_ids");if(ids!=null&&ids.length<=200)for(String id:ids)if(id!=null&&id.matches("[a-f0-9]{64}"))existingIds.add(id);}
        privateDir=new File(getCacheDir(),"backup-preview");
        privateDir.mkdirs();
        // Cleanup runs under the same lock as decryption, not while another reader is active.
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        ScrollView scroll=new ScrollView(this);LinearLayout body=new LinearLayout(this);
        body.setOrientation(LinearLayout.VERTICAL);int p=(int)(20*getResources().getDisplayMetrics().density);body.setPadding(p,p*2,p,p);
        scroll.addView(body);setContentView(scroll);
        TextView title=new TextView(this);title.setText(automatic?"Updating your chats":scopedRefresh?"Refresh chats":integrated?"Add WhatsApp chats":"Bubbli Backup Lab");title.setTextSize(26);title.setTextColor(0xff7547a8);body.addView(title);
        TextView desc=new TextView(this);desc.setText(automatic?"Checking the latest backup for your previously approved conversations.":scopedRefresh?"Refresh your existing chats from the latest backup.":"Choose contacts and groups to add. Everything is processed on your phone.");desc.setTextSize(16);body.addView(desc);
        rememberFolder=new CheckBox(this);rememberFolder.setText("Remember this folder for future imports");rememberFolder.setChecked(true);rememberFolder.setSaveEnabled(false);body.addView(rememberFolder);
        folder=new Button(this);folder.setText("Connect WhatsApp backup folder");body.addView(folder);
        folder.setOnClickListener(v->requestFolder());
        savedFolder=new Button(this);savedFolder.setText("Find latest backup again");body.addView(savedFolder);savedFolder.setOnClickListener(v->{Uri uri=BackupFolderGrant.saved(this);if(uri==null){status.setText("Folder access is unavailable. Choose the folder again.");updateFolderButtons();}else scanFolder(uri);});
        status=new TextView(this);status.setTextSize(18);status.setTypeface(null,android.graphics.Typeface.BOLD);status.setPadding(0,18,0,18);status.setAccessibilityLiveRegion(android.view.View.ACCESSIBILITY_LIVE_REGION_POLITE);status.setText("Connect your WhatsApp Databases folder to begin.");body.addView(status);
        olderBackups=new Button(this);olderBackups.setText("Choose another available backup");olderBackups.setEnabled(false);body.addView(olderBackups);olderBackups.setOnClickListener(v->showBackupChoices());
        forgetFolder=new Button(this);forgetFolder.setText("Forget backup folder access");body.addView(forgetFolder);forgetFolder.setOnClickListener(v->{if(busy||authPending)return;AutoRefresh.disable(this);BackupWatch.disable(this);if(!BackupFolderGrant.forget(this)){status.setText("Could not revoke folder access. Retry.");return;}chosen=null;listedTree=null;availableBackups.clear();resetPreview();key.getText().clear();clearSession();consent.setChecked(false);rememberFolder.setChecked(true);updateFolderButtons();updateKeyButtons();status.setText("Remembered folder access revoked. Previously imported chats are unchanged.");});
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
        key=new EditText(this);key.setHint("Enter your backup key");key.setInputType(InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_VARIATION_PASSWORD|InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS);key.setSingleLine(true);key.setTransformationMethod(android.text.method.PasswordTransformationMethod.getInstance());key.setSaveEnabled(false);key.setImportantForAutofill(android.view.View.IMPORTANT_FOR_AUTOFILL_NO);key.setImeOptions(android.view.inputmethod.EditorInfo.IME_FLAG_NO_PERSONALIZED_LEARNING);body.addView(key);
        useSavedKey=new CheckBox(this);useSavedKey.setText("Use saved key");useSavedKey.setSaveEnabled(false);body.addView(useSavedKey);
        useSavedKey.setOnCheckedChangeListener((v,on)->{if(on){key.getText().clear();rememberKey.setChecked(false);}key.setEnabled(!on&&!busy&&!authPending);rememberKey.setEnabled(!on&&!busy&&!authPending);refreshLayout();});
        rememberKey=new CheckBox(this);rememberKey.setText("Save key for next time (optional)");rememberKey.setSaveEnabled(false);body.addView(rememberKey);
        forgetKey=new Button(this);forgetKey.setText("Forget saved encryption key");body.addView(forgetKey);forgetKey.setOnClickListener(v->{if(busy||authPending)return;useSavedKey.setChecked(false);rememberKey.setChecked(false);key.getText().clear();clearSession();AutoRefresh.disable(this);status.setText(BackupKeyVault.forget(this)?"Saved encryption key removed.":"Could not remove saved key. Retry.");updateKeyButtons();});
        consent=new CheckBox(this);consent.setText("I authorize Bubbli to read my backup.");consent.setSaveEnabled(false);body.addView(consent);consent.setOnCheckedChangeListener((v,on)->{if(!on){clearSession();if(worker!=null){cancelRequested=true;worker.interrupt();}else if(snapshotAvailable()){resetPreview();updateKeyButtons();}}});
        refreshOnly=new CheckBox(this);refreshOnly.setText("Refresh previously imported chats only (do not create new chats)");refreshOnly.setSaveEnabled(false);refreshOnly.setChecked(scopedRefresh);body.addView(refreshOnly);
        historyPage=new EditText(this);historyPage.setHint("History page (1 = newest, 2 = older)");historyPage.setInputType(InputType.TYPE_CLASS_NUMBER);historyPage.setText("1");historyPage.setSaveEnabled(false);body.addView(historyPage);
        contactName=new Button(this);contactName.setText("Name selected individual from Contacts");contactName.setEnabled(false);body.addView(contactName);
        contactName.setOnClickListener(v->{if(busy||authPending||selectedChats.size()!=1)return;
            BackupReader.Chat c=selectedChats.get(0);if(!c.address.matches("[0-9]{7,15}@s\\.whatsapp\\.net")){status.setText("This address cannot be matched to a phone number. Rename the imported chat in Bubbli instead.");return;}
            Intent pick=new Intent(Intent.ACTION_PICK);pick.setType(android.provider.ContactsContract.CommonDataKinds.Phone.CONTENT_TYPE);
            try{startActivityForResult(pick,PICK_CONTACT);}catch(RuntimeException e){status.setText("Contact picker unavailable. Rename the imported chat in Bubbli instead.");}
        });
        verify=new Button(this);verify.setText("Continue");body.addView(verify);
        preview=new Button(this);preview.setText("Preview selected chats");preview.setEnabled(false);body.addView(preview);
        preview.setOnClickListener(v->runProbe(true));
        reselect=new Button(this);reselect.setText("Change selected conversations");reselect.setEnabled(false);body.addView(reselect);reselect.setOnClickListener(v->{if(!busy&&!authPending&&!discovered.isEmpty())pickChat();});
        cancelWork=new Button(this);cancelWork.setText("Cancel current operation");cancelWork.setEnabled(false);body.addView(cancelWork);cancelWork.setOnClickListener(v->{if(worker!=null){cancelRequested=true;clearSession();worker.interrupt();status.setText("Cancelling…");}});
        choose=new Button(this);choose.setText("Advanced: select an individual backup file");body.addView(choose);
        choose.setOnClickListener(v->{if(busy||authPending)return;Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT);i.addCategory(Intent.CATEGORY_OPENABLE);i.setType("*/*");i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);i.putExtra(DocumentsContract.EXTRA_INITIAL_URI,initialFolder());try{startActivityForResult(i,PICK);}catch(Exception e){status.setText("File picker unavailable.");}});
        verify.setOnClickListener(v->runProbe(false));
        autoRefresh=new CheckBox(this);autoRefresh.setSaveEnabled(false);autoRefresh.setText("Automatically refresh my saved chats when I open Bubbli");autoRefresh.setChecked(AutoRefresh.enabled(this));body.addView(autoRefresh);
        autoRefresh.setOnCheckedChangeListener((v,on)->{if(!on)AutoRefresh.disable(this);});
        buildGuidedLayout(body,title,desc);
        updateFolderButtons();updateKeyButtons();
        if(automatic){autoRefresh.setVisibility(android.view.View.GONE);consent.setChecked(true);}
        if(scopedRefresh&&approvedIds.isEmpty()){status.setText("No approved backup chats. Return to Bubbli.");verify.setEnabled(false);}
    }
    private void move(LinearLayout target,android.view.View v){
        if(v.getParent() instanceof android.view.ViewGroup)((android.view.ViewGroup)v.getParent()).removeView(v);
        target.addView(v,new LinearLayout.LayoutParams(-1,-2));
    }
    private void buildGuidedLayout(LinearLayout body,TextView title,TextView desc){
        body.removeAllViews();
        move(body,title);move(body,desc);
        stepLabel=new TextView(this);stepLabel.setTextSize(15);stepLabel.setTypeface(null,android.graphics.Typeface.BOLD);body.addView(stepLabel);
        move(body,status);move(body,folder);move(body,savedFolder);
        unlockPanel=new LinearLayout(this);unlockPanel.setOrientation(LinearLayout.VERTICAL);body.addView(unlockPanel);
        move(unlockPanel,useSavedKey);
        keyHelp=new TextView(this);keyHelp.setTextSize(14);keyHelp.setText("Use the 64-character encryption key: letters A–F and digits 0–9. Spaces are fine. A WhatsApp backup password or passkey is not the same key.");unlockPanel.addView(keyHelp);
        move(unlockPanel,key);
        showKey=new CheckBox(this);showKey.setText("Show key");showKey.setSaveEnabled(false);unlockPanel.addView(showKey);
        showKey.setChecked(false);setKeyVisibility(false);showKey.setOnCheckedChangeListener((v,on)->setKeyVisibility(on));
        matchNames=new Button(this);matchNames.setAllCaps(false);matchNames.setText("Use phone contact names");matchNames.setOnClickListener(v->requestContactNames());move(unlockPanel,matchNames);
        move(unlockPanel,rememberKey);move(unlockPanel,consent);move(unlockPanel,verify);
        move(body,reselect);move(body,preview);move(body,cancelWork);move(body,autoRefresh);
        advancedToggle=new Button(this);advancedToggle.setText("More options");advancedToggle.setAllCaps(false);body.addView(advancedToggle);
        advancedPanel=new LinearLayout(this);advancedPanel.setOrientation(LinearLayout.VERTICAL);advancedPanel.setVisibility(android.view.View.GONE);body.addView(advancedPanel);
        advancedToggle.setOnClickListener(v->{boolean open=advancedPanel.getVisibility()!=android.view.View.VISIBLE;advancedPanel.setVisibility(open?android.view.View.VISIBLE:android.view.View.GONE);advancedToggle.setText(open?"Hide options":"More options");});
        Button rescan=new Button(this);rescan.setAllCaps(false);rescan.setText("Find latest backup again");rescan.setOnClickListener(v->{Uri tree=BackupFolderGrant.saved(this);if(tree!=null)scanFolder(tree);else requestFolder();});advancedPanel.addView(rescan);
        for(android.view.View v:new android.view.View[]{rememberFolder,olderBackups,forgetFolder,forgetKey,historyPage,contactName,refreshOnly,watchToggle,noticeToggle,dismissNotice,choose})move(advancedPanel,v);
        for(Button b:new Button[]{folder,savedFolder,verify,preview,reselect,cancelWork,choose,olderBackups,forgetFolder,forgetKey,contactName,watchToggle,noticeToggle,dismissNotice})b.setAllCaps(false);
    }
    private void setKeyVisibility(boolean visible){
        int pos=key.getSelectionEnd();key.setInputType(InputType.TYPE_CLASS_TEXT|(visible?InputType.TYPE_TEXT_VARIATION_VISIBLE_PASSWORD:InputType.TYPE_TEXT_VARIATION_PASSWORD)|InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS);
        key.setSingleLine(true);key.setTransformationMethod(visible?null:android.text.method.PasswordTransformationMethod.getInstance());key.setSelection(Math.max(0,Math.min(pos,key.length())));
        if(showKey!=null)showKey.setText(visible?"Hide key":"Show key");
    }
    private boolean hasContacts(){return checkSelfPermission(android.Manifest.permission.READ_CONTACTS)==android.content.pm.PackageManager.PERMISSION_GRANTED;}
    private void requestContactNames(){
        if(busy||authPending)return;
        if(hasContacts()){status.setText("Contact names enabled. Unlock your backup to continue.");return;}
        new AlertDialog.Builder(this).setTitle("Match your contacts?").setMessage("Allow Bubbli to match phone numbers from this backup with saved phone contacts. Lookup is local; only approved chat names are imported. You can decline and still import.").setNegativeButton("Not now",null).setPositiveButton("Allow",(d,w)->requestPermissions(new String[]{android.Manifest.permission.READ_CONTACTS},CONTACT_PERMISSION)).show();
    }
    private boolean matchesPhone(String expected,String raw){
        if(expected.equals(raw.replaceAll("[^0-9]","")))return true;
        java.util.Set<String> regions=new java.util.HashSet<>();
        try{android.telephony.TelephonyManager tm=getSystemService(android.telephony.TelephonyManager.class);if(tm!=null){regions.add(tm.getSimCountryIso());regions.add(tm.getNetworkCountryIso());}}catch(RuntimeException ignored){}
        regions.add(java.util.Locale.getDefault().getCountry());
        for(String region:regions){if(region==null||region.length()!=2)continue;try{String normalized=android.telephony.PhoneNumberUtils.formatNumberToE164(raw,region.toUpperCase(java.util.Locale.ROOT));if(("+"+expected).equals(normalized))return true;}catch(RuntimeException ignored){}}
        return false;
    }
    private String contactLabel(BackupReader.Chat chat){
        if(chat.phone==null||!hasContacts())return null;
        Uri uri=Uri.withAppendedPath(android.provider.ContactsContract.PhoneLookup.CONTENT_FILTER_URI,Uri.encode("+"+chat.phone));
        try(Cursor c=getContentResolver().query(uri,new String[]{android.provider.ContactsContract.PhoneLookup.DISPLAY_NAME,android.provider.ContactsContract.PhoneLookup.NORMALIZED_NUMBER,android.provider.ContactsContract.PhoneLookup.NUMBER},null,null,null)){
            String match=null;if(c==null)return null;
            while(c.moveToNext()){String name=c.getString(0),number=c.getString(1);if(number==null)number=c.getString(2);if(number==null||name==null||!matchesPhone(chat.phone,number)||name.trim().isEmpty())continue;
                name=name.trim();if(match!=null&&!match.equals(name))return null;match=name;
            }
            return match==null?null:match.substring(0,Math.min(80,match.length()));
        }catch(RuntimeException e){return null;}
    }
    private void refreshLayout(){
        if(unlockPanel==null)return;
        boolean ready=chosen!=null, selected=!selectedChats.isEmpty(), found=!discovered.isEmpty(), cached=snapshotAvailable(), saved=BackupKeyVault.has(this), locked=!useSavedKey.isChecked()&&!cached;
        stepLabel.setText(busy?"Working securely…":!ready?"1 of 3 · Connect backup":!found?"2 of 3 · Unlock backup":"3 of 3 · Choose chats");
        folder.setVisibility(!ready&&!busy?android.view.View.VISIBLE:android.view.View.GONE);
        savedFolder.setVisibility(!ready&&!busy&&BackupFolderGrant.saved(this)!=null?android.view.View.VISIBLE:android.view.View.GONE);
        unlockPanel.setVisibility(ready&&!busy&&!authPending&&(!found||!cached)?android.view.View.VISIBLE:android.view.View.GONE);
        useSavedKey.setVisibility(saved&&!cached?android.view.View.VISIBLE:android.view.View.GONE);
        keyHelp.setVisibility(locked?android.view.View.VISIBLE:android.view.View.GONE);
        key.setVisibility(locked?android.view.View.VISIBLE:android.view.View.GONE);
        showKey.setVisibility(locked?android.view.View.VISIBLE:android.view.View.GONE);
        matchNames.setVisibility(!hasContacts()&&!found?android.view.View.VISIBLE:android.view.View.GONE);
        rememberKey.setVisibility(locked&&BackupKeyVault.secure(this)?android.view.View.VISIBLE:android.view.View.GONE);
        verify.setVisibility(!found?android.view.View.VISIBLE:android.view.View.GONE);
        verify.setText(useSavedKey.isChecked()?"Unlock saved key":"Unlock backup");
        reselect.setVisibility(found&&!busy?android.view.View.VISIBLE:android.view.View.GONE);
        preview.setVisibility(selected&&!busy?android.view.View.VISIBLE:android.view.View.GONE);
        cancelWork.setVisibility(busy?android.view.View.VISIBLE:android.view.View.GONE);
        advancedToggle.setEnabled(!busy&&!authPending);
        if(busy&&advancedPanel.getVisibility()==android.view.View.VISIBLE){advancedPanel.setVisibility(android.view.View.GONE);advancedToggle.setText("More options");}
    }
    private Uri initialFolder(){
        return DocumentsContract.buildDocumentUri("com.android.externalstorage.documents","primary:Android/media/com.whatsapp/WhatsApp/Databases");
    }
    private void requestFolder(){
        if(busy||authPending)return;
        new AlertDialog.Builder(this).setTitle("Connect WhatsApp Databases")
            .setMessage("Android requires a one-time read-only folder permission. Bubbli will open near WhatsApp's Databases folder. Tap Use this folder, then Allow. If Android starts elsewhere, navigate to Internal storage → Android → media → com.whatsapp → WhatsApp → Databases. WhatsApp Business may use com.whatsapp.w4b instead. Do not select a broad storage folder.")
            .setNegativeButton("Cancel",null).setPositiveButton("Connect",(d,w)->{
                Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE);i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION|Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);i.putExtra(DocumentsContract.EXTRA_INITIAL_URI,initialFolder());
                try{startActivityForResult(i,PICK_FOLDER);}catch(Exception e){status.setText("Folder picker unavailable. Use the advanced file option if needed.");}
            }).show();
    }
    @Override protected void onActivityResult(int req,int result,Intent data){
        super.onActivityResult(req,result,data);
        if(req==AUTH_KEY){
            if(!authPending)return;
            authPending=false;updateKeyButtons();updateFolderButtons();
            if(result!=RESULT_OK){key.getText().clear();if(automatic){finish();return;}status.setText("Device unlock cancelled. Nothing imported.");return;}
            authAccepted=true;if(foreground){authAccepted=false;startProbe(authRead,authUseSaved,authRemember);}return;
        }
        if(result!=RESULT_OK||data==null)return;
        Uri uri=data.getData();if(uri==null||!"content".equals(uri.getScheme()))return;
        if(req==PICK_CONTACT){resolveContact(uri);return;}
        if(req==PICK){resetPreview();chosen=uri;updateKeyButtons();status.setText("Backup file selected. Confirm permission and enter the matching key.");}
        if(req==PICK_FOLDER){
            String id;try{id=DocumentsContract.getTreeDocumentId(uri);}catch(RuntimeException e){status.setText("Invalid folder selection.");return;}
            if(!id.toLowerCase(java.util.Locale.ROOT).endsWith("/databases")&&!id.toLowerCase(java.util.Locale.ROOT).endsWith(":databases")){status.setText("Please select the WhatsApp Databases folder itself, not a parent storage folder.");return;}
            if(rememberFolder.isChecked()&&!BackupFolderGrant.remember(this,uri,data.getFlags()))status.setText("This folder is available for this session only. Forget a different remembered folder before reconnecting.");
            pendingTree=uri;initialScan=false;if(foreground){pendingTree=null;scanFolder(uri);}
        }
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
        if(request==CONTACT_PERMISSION){refreshLayout();if(hasContacts())status.setText("Contact names enabled. Unlock your backup to continue.");return;}
        if(request==NOTICE_PERMISSION){BackupWatch.setNotices(this,BackupNotice.allowed(this));updateFolderButtons();}
    }
    private void updateFolderButtons(){boolean saved=BackupFolderGrant.saved(this)!=null;olderBackups.setEnabled(!busy&&!authPending&&availableBackups.size()>1);folder.setText(saved?"Reconnect backup folder":"Connect WhatsApp");savedFolder.setEnabled(saved&&!busy&&!authPending);forgetFolder.setEnabled(saved&&!busy&&!authPending);watchToggle.setEnabled(saved&&!busy&&!authPending);watchToggle.setText(BackupWatch.enabled(this)?"Disable periodic backup checks":"Enable periodic backup checks");noticeToggle.setEnabled(BackupWatch.enabled(this)&&!busy&&!authPending);noticeToggle.setText(BackupWatch.notices(this)?"Disable backup notifications":"Enable backup notifications");dismissNotice.setEnabled(BackupWatch.enabled(this)&&!busy&&!authPending);refreshLayout();}
    private void clearSession(){sessionHandler.removeCallbacks(expireSession);sessionKey.clear();if(preview!=null)preview.setText("Preview selected chats");}
    private void updateKeyButtons(){verify.setEnabled(!busy&&!authPending&&chosen!=null&&(!scopedRefresh||!approvedIds.isEmpty()));reselect.setEnabled(!busy&&!authPending&&!discovered.isEmpty());cancelWork.setEnabled(busy);consent.setEnabled(!busy&&!authPending);historyPage.setEnabled(!busy&&!authPending);contactName.setEnabled(!busy&&!authPending&&selectedChats.size()==1);refreshOnly.setEnabled(!scopedRefresh&&!busy&&!authPending);boolean has=BackupKeyVault.has(this);useSavedKey.setEnabled(has&&!busy&&!authPending);if(!has)useSavedKey.setChecked(false);forgetKey.setEnabled(has&&!busy&&!authPending);key.setEnabled(!useSavedKey.isChecked()&&!busy&&!authPending);rememberKey.setEnabled(!useSavedKey.isChecked()&&!busy&&!authPending);refreshLayout();}
    private void selectBackup(Uri tree,BackupCandidates.Entry entry){
        resetPreview();chosen=DocumentsContract.buildDocumentUriUsingTree(tree,entry.id);
        if(BackupKeyVault.has(this))useSavedKey.setChecked(true);
        updateKeyButtons();updateFolderButtons();
        String date=entry.modified>0?java.text.DateFormat.getDateTimeInstance().format(new java.util.Date(entry.modified)):"Date unavailable";
        if(automatic){if(!AutoRefresh.enabled(this)||approvedIds.isEmpty()||approvedIds.size()>MAX_SELECTED){finish();return;}autoFingerprint=AutoRefresh.fingerprint(tree,entry,approvedIds.toArray(new String[0]));if(AutoRefresh.completed(this,autoFingerprint)){finish();return;}useSavedKey.setChecked(true);consent.setChecked(true);runProbe(false);return;}
        status.setText("Backup found ✓\n"+entry.name+" · "+(entry.size<0?"Size unknown":String.format(java.util.Locale.ROOT,"%.1f MB",entry.size/1048576.0))+"\n"+date+"\nNot imported yet. Enter the matching key and tap Unlock backup.");
    }
    private void showBackupChoices(){
        if(busy||authPending||listedTree==null||availableBackups.isEmpty())return;
        String[] labels=new String[availableBackups.size()];
        for(int i=0;i<labels.length;i++){BackupCandidates.Entry e=availableBackups.get(i);labels[i]=(i==0?"Latest · ":"")+e.name+(e.modified>0?" · "+java.text.DateFormat.getDateInstance().format(new java.util.Date(e.modified)):"");}
        new AlertDialog.Builder(this).setTitle("Available backups").setItems(labels,(d,index)->selectBackup(listedTree,availableBackups.get(index))).setNegativeButton("Cancel",null).show();
    }
    private void scanFolder(Uri tree){
        if(busy||authPending)return;
        busy=true;cancelRequested=false;resetPreview();chosen=null;listedTree=null;availableBackups.clear();updateFolderButtons();updateKeyButtons();choose.setEnabled(false);folder.setEnabled(false);
        status.setText("Finding your latest WhatsApp backup…");
        worker=new Thread(()->{
            List<BackupCandidates.Entry> result=null;
            try{result=BackupWatch.list(this,tree);}catch(Exception ignored){}
            final List<BackupCandidates.Entry> found=result;
            runOnUiThread(()->{
                if(isDestroyed()||isFinishing())return;
                busy=false;worker=null;choose.setEnabled(true);folder.setEnabled(true);updateFolderButtons();updateKeyButtons();
                if(cancelRequested||!foreground){status.setText("Backup check cancelled. Tap Find latest backup again.");return;}
                if(automatic&&(found==null||found.isEmpty())){finish();return;}
                if(found==null){showProblem("Folder access unavailable","FOLDER-01: Reconnect the WhatsApp Databases folder.");return;}
                if(found.isEmpty()){showProblem("No compatible backup found","FILE-01: No supported full CRYPT15 backup (up to 64 MiB) was found in this folder. Check that WhatsApp has finished creating a new local backup and that you selected its Databases folder.");return;}
                availableBackups=new ArrayList<>(found);listedTree=tree;selectBackup(tree,availableBackups.get(0));
            });
        },"backup-folder");worker.start();
    }
    private void resetPreview(){discardSnapshot();clearSession();discovered.clear();reselect.setEnabled(false);snapshotDigest="";previewSource="";selectedChats.clear();aliases.clear();historyPage.setText("1");contactName.setEnabled(false);preview.setEnabled(false);}
    private String sourceScope(byte[] root)throws java.security.GeneralSecurityException {
        // A random installation salt prevents sharing source identity across installations.
        android.content.SharedPreferences prefs=getSharedPreferences("backup-source-v1",MODE_PRIVATE);
        String salt=prefs.getString("salt",null);
        if(salt==null){salt=UUID.randomUUID().toString();if(!prefs.edit().putString("salt",salt).commit())throw new java.security.GeneralSecurityException("Unable to save local source scope");}
        javax.crypto.Mac mac=javax.crypto.Mac.getInstance("HmacSHA256");
        mac.init(new javax.crypto.spec.SecretKeySpec(root,"HmacSHA256"));
        return java.util.Base64.getEncoder().encodeToString(mac.doFinal(("bubbli-source-v1:"+salt).getBytes(java.nio.charset.StandardCharsets.UTF_8)));
    }
    private boolean snapshotAvailable(){return unlockedSnapshot!=null&&unlockedSnapshot.isFile();}
    private void discardSnapshot(){
        File old=unlockedSnapshot;unlockedSnapshot=null;
        if(old!=null){old.delete();new File(old.getPath()+"-wal").delete();new File(old.getPath()+"-shm").delete();new File(old.getPath()+"-journal").delete();}
    }
    private void pickChat(){
        if(scopedRefresh&&selectedChats.isEmpty()&&discovered.size()<=MAX_SELECTED&&!discovered.isEmpty()){selectedChats.clear();selectedChats.addAll(discovered);preview.setEnabled(true);updateKeyButtons();status.setText("Selected "+selectedChats.size()+" previously imported chats.");runProbe(true);return;}
        // Search filters the displayed candidates without resetting earlier choices.
        final java.util.Set<String> chosenIds=new java.util.LinkedHashSet<>();
        for(BackupReader.Chat c:selectedChats)chosenIds.add(c.id);
        LinearLayout panel=new LinearLayout(this);panel.setOrientation(LinearLayout.VERTICAL);int pad=(int)(12*getResources().getDisplayMetrics().density);panel.setPadding(pad,0,pad,0);
        EditText search=new EditText(this);search.setSingleLine(true);search.setHint("Search contacts and groups");panel.addView(search);
        TextView count=new TextView(this);panel.addView(count);
        android.widget.ListView list=new android.widget.ListView(this);list.setChoiceMode(android.widget.ListView.CHOICE_MODE_MULTIPLE);
        panel.addView(list,new LinearLayout.LayoutParams(-1,(int)(320*getResources().getDisplayMetrics().density)));
        final List<BackupReader.Chat> visible=new ArrayList<>();
        final android.widget.ArrayAdapter<String> adapter=new android.widget.ArrayAdapter<>(this,android.R.layout.simple_list_item_multiple_choice,new ArrayList<String>());list.setAdapter(adapter);
        Runnable render=()->{String q=search.getText().toString().trim().toLowerCase(java.util.Locale.ROOT);visible.clear();adapter.clear();list.clearChoices();int idx=0;
            for(BackupReader.Chat c:discovered){String label=aliases.getOrDefault(c.id,c.label);if(label.equals("Unnamed contact")||label.equals("Unnamed group"))label+=" "+(discovered.indexOf(c)+1);if(!label.toLowerCase(java.util.Locale.ROOT).contains(q))continue;visible.add(c);adapter.add(label+"\n"+java.text.NumberFormat.getIntegerInstance().format(c.count)+" text messages");list.setItemChecked(idx++,chosenIds.contains(c.id));}
            count.setText(chosenIds.size()+" selected · up to 50");adapter.notifyDataSetChanged();};
        list.setOnItemClickListener((parent,view,i,id)->{BackupReader.Chat c=visible.get(i);if(chosenIds.contains(c.id))chosenIds.remove(c.id);else if(chosenIds.size()<MAX_SELECTED)chosenIds.add(c.id);else list.setItemChecked(i,false);count.setText(chosenIds.size()+" selected · up to 50");});
        search.addTextChangedListener(new android.text.TextWatcher(){public void beforeTextChanged(CharSequence x,int a,int n,int f){}public void onTextChanged(CharSequence x,int a,int b,int c){render.run();}public void afterTextChanged(android.text.Editable e){}});
        render.run();
        AlertDialog dialog=new AlertDialog.Builder(this).setTitle(addOnly?"Add new chats":"Choose chats").setView(panel).setNegativeButton("Cancel",null).setPositiveButton("Add selected",null).create();
        dialog.setOnShowListener(d->dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(v->{if(chosenIds.isEmpty()){count.setText("Choose at least one conversation.");return;}selectedChats.clear();for(BackupReader.Chat c:discovered)if(chosenIds.contains(c.id))selectedChats.add(c);dialog.dismiss();preview.setEnabled(true);updateKeyButtons();runProbe(true);}));
        dialog.show();
        return;
    }

    private void reviewBatch(List<BackupReader.Chat> targets,List<List<BackupReader.Message>> batches){
        try{
            ReviewedBackupBatch batch=ReviewedBackupBatch.fit(targets,batches,aliases,scopedRefresh||refreshOnly.isChecked());
            if(automatic&&scopedRefresh&&AutoRefresh.enabled(this)&&consent.isChecked()){completeImport(batch);return;}
            AlertDialog.Builder dialog=new AlertDialog.Builder(this).setTitle("Import "+batch.chats+" chats?").setMessage(batch.messages+" text messages are ready. Your key is already accepted. This imports the selected page of up to 100 messages per chat. Older pages can be imported separately.\n\n"+batch.preview).setNegativeButton("Discard",null);
            if(integrated)dialog.setPositiveButton("Approve and import",(d,w)->{if(!consent.isChecked()){status.setText("Confirm permission first.");return;}if(autoRefresh.isChecked()){if(!AutoRefresh.enabled(this)&&!AutoRefresh.setEnabled(this,true)){showProblem("Save your key first","Automatic refresh requires a remembered backup folder and a saved encryption key.");return;}}else AutoRefresh.disable(this);completeImport(batch);});
            else dialog.setPositiveButton("Close",null);
            dialog.show();
        }catch(IOException e){status.setText(e.getMessage()+" Nothing imported.");}
        catch(Exception e){status.setText("Unable to prepare reviewed selection. Nothing imported.");}
    }
    private void completeImport(ReviewedBackupBatch batch){
        Intent result=new Intent();
        try{
            java.io.File out=java.io.File.createTempFile("reviewed-import-",".json",getCacheDir());
            try(java.io.FileOutputStream stream=new java.io.FileOutputStream(out)){stream.write(batch.payload.getBytes(java.nio.charset.StandardCharsets.UTF_8));}
            result.putExtra("bubbli_backup_file",out.getName());
        }catch(java.io.IOException e){showProblem("Import not saved","Unable to prepare the reviewed import. Retry without clearing your backup.");return;}
        discardSnapshot();clearSession();
        if(automatic&&scopedRefresh&&!autoFingerprint.isEmpty())result.putExtra("auto_refresh_fingerprint",autoFingerprint);
        setResult(RESULT_OK,result);finish();
    }
    private void showProblem(String title,String detail){
        status.setText(detail);
        if(isFinishing()||isDestroyed()||!foreground)return;
        new AlertDialog.Builder(this).setTitle(title).setMessage(detail).setPositiveButton("OK",null).show();
    }
    // Only show fixed, non-sensitive diagnostic strings. Never expose exceptions containing paths or chat content.
    private static String diagnostic(String stage,Exception error){
        String reason=error.getMessage();
        if("Encrypted backup exceeds device memory limit".equals(reason)||"Not enough available memory".equals(reason))return "SIZE-01: This backup is too large for the current device memory limit.";
        if("Not enough private storage".equals(reason))return "SPACE-01: Not enough free phone storage to open this backup safely.";
        if("Backup or key changed".equals(reason))return "FILE-02: The selected backup changed. Find the latest backup again before reviewing.";
        if("DECRYPT".equals(stage)){
            if("Unsupported backup key format".equals(reason)||"Use a raw backup key format".equals(reason))return "FORMAT-01: This file uses a different backup protection format. Check whether WhatsApp has finished a new backup using your generated encryption key.";
            if("Expanded backup exceeds lab limit".equals(reason))return "SIZE-02: The decrypted backup exceeds the supported database size.";
            if("Unsupported or damaged full backup".equals(reason))return "FILE-03: The encrypted file is incomplete, damaged or uses an unsupported backup format.";
            return "FORMAT-02: The encrypted backup format could not be read. No messages were imported.";
        }
        if("DATABASE".equals(stage)){
            if(error instanceof BackupReader.ReaderFailure){
                String code=((BackupReader.ReaderFailure)error).code;
                if(code.equals("DB-02"))return code+": Key accepted. SQLite could not open the authenticated database.";
                if(code.equals("DB-03"))return code+": Key accepted. SQLite could not configure a safe read-only connection.";
                if(code.equals("DB-04"))return code+": Key accepted. A required conversation table did not pass integrity verification.";
                if(code.startsWith("DB-05-"))return code+": Key accepted. A required conversation table is missing or unreadable.";
                if(code.startsWith("DB-06-"))return code+": Key accepted. A required database field is missing.";
                if(code.equals("DB-07"))return code+": Key accepted. Conversation listing failed.";
                if(code.equals("DB-08"))return code+": Key accepted. Selected message reading failed.";
            }
            return "DB-01: Key accepted, but database processing could not be completed.";
        }
        return "READ-01: Bubbli could not read the selected backup. Reconnect the folder and check available storage.";
    }
    private void runProbe(boolean readMessages){
        if(busy||authPending)return;
        if((scopedRefresh&&approvedIds.isEmpty())||chosen==null||(readMessages&&selectedChats.isEmpty())){showProblem("Backup not selected","Connect your WhatsApp backup and select chats first.");return;}
        if(!consent.isChecked()){new AlertDialog.Builder(this).setTitle("Allow backup import?").setMessage("Bubbli will read your selected backup locally. Only messages you review and approve will be imported.").setNegativeButton("Cancel",null).setPositiveButton("Allow and continue",(d,w)->{consent.setChecked(true);runProbe(readMessages);}).show();return;}
        if(readMessages){if(snapshotAvailable())readUnlockedSelection();else{resetPreview();updateKeyButtons();showProblem("Backup session closed","Unlock the backup again only if you left the app or cancelled the import.");}return;}
        boolean saved=useSavedKey.isChecked(),remember=rememberKey.isChecked();
        if(!saved){byte[] validated=null;try{validated=Crypt15Probe.parseKey(key.getText());}catch(IOException e){showProblem("Check your encryption key","Enter all 64 characters (0–9 and A–F). Spaces and lowercase letters are accepted.");return;}finally{if(validated!=null)Arrays.fill(validated,(byte)0);}}
        if(automatic&&saved&&!remember){try{byte[] existing=BackupKeyVault.load(this);Arrays.fill(existing,(byte)0);startProbe(false,true,false);return;}catch(Exception ignored){/* device credential required */}}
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
    // Reuse the authenticated private snapshot only while this activity is foreground.
    // No second encrypted backup allocation, key entry, or decryption.
    private void readUnlockedSelection(){
        if(busy||!foreground||!snapshotAvailable()||!consent.isChecked()||selectedChats.isEmpty())return;
        final File snapshot=unlockedSnapshot;final String source=previewSource;final List<BackupReader.Chat> targets=new ArrayList<>(selectedChats);
        final int offset;try{int page=Integer.parseInt(historyPage.getText().toString().trim());if(page<1||page>MAX_PAGE)throw new NumberFormatException();offset=(page-1)*PAGE_SIZE;}catch(NumberFormatException e){showProblem("Invalid history page","Choose a valid history page.");return;}
        busy=true;cancelRequested=false;updateFolderButtons();updateKeyButtons();status.setText("Preparing selected conversations…");
        worker=new Thread(()->{
            List<List<BackupReader.Message>> rows=null;String problem=null;
            synchronized(BackupCache.LOCK){
                try(BackupReader reader=new BackupReader(snapshot)){
                    rows=new ArrayList<>();
                    for(BackupReader.Chat chat:targets){
                        if(!foreground||cancelRequested||Thread.currentThread().isInterrupted())throw new IOException("Cancelled");
                        if(scopedRefresh&&!approvedIds.contains(chat.id))throw new IOException("Unapproved conversation");
                        rows.add(reader.messages(chat,source,offset,PAGE_SIZE));
                    }
                }catch(Exception e){rows=null;problem=diagnostic("DATABASE",e);}
                catch(OutOfMemoryError e){rows=null;problem="SIZE-03: The selected message page is too large. Try fewer conversations.";}
                finally{if(!foreground||cancelRequested){snapshot.delete();new File(snapshot.getPath()+"-wal").delete();new File(snapshot.getPath()+"-shm").delete();}}
            }
            final List<List<BackupReader.Message>> result=rows;final String failure=problem;
            runOnUiThread(()->{
                if(isDestroyed()||isFinishing())return;
                busy=false;worker=null;
                if(!foreground||cancelRequested||!consent.isChecked()){resetPreview();updateFolderButtons();updateKeyButtons();status.setText("Import cancelled. Nothing imported.");return;}
                updateFolderButtons();updateKeyButtons();
                if(result==null){showProblem("Could not prepare selected chats",failure);return;}
                reviewBatch(targets,result);
            });
        },"backup-selection");worker.start();
    }
    private void startProbe(boolean readMessages,boolean saved,boolean remember){
        if(busy||(scopedRefresh&&approvedIds.isEmpty())||chosen==null||!consent.isChecked()||(readMessages&&selectedChats.isEmpty()))return;
        final byte[] root;
        try{byte[] cached=readMessages&&!saved?sessionKey.copy(android.os.SystemClock.elapsedRealtime()):null;root=cached!=null?cached:saved?BackupKeyVault.load(this):Crypt15Probe.parseKey(key.getText());}
        catch(Exception e){showProblem("Unable to unlock",saved?"Saved key unavailable. Switch to manual entry and enter the matching key.":"Enter the complete 64-character encryption key (A–F and 0–9).");return;}
        key.getText().clear();if(showKey!=null)showKey.setChecked(false);
        final int offset;
        try{int page=Integer.parseInt(historyPage.getText().toString().trim());if(page<1||page>MAX_PAGE)throw new NumberFormatException();offset=(page-1)*PAGE_SIZE;}catch(NumberFormatException e){Arrays.fill(root,(byte)0);status.setText("Enter a history page from 1 to "+MAX_PAGE+".");return;}
        final Uri uri=chosen;final List<BackupReader.Chat> targets=new ArrayList<>(selectedChats);final String expected=snapshotDigest,expectedSource=previewSource;
        resetPreview();
        busy=true;cancelRequested=false;updateFolderButtons();updateKeyButtons();choose.setEnabled(false);folder.setEnabled(false);verify.setEnabled(false);preview.setEnabled(false);status.setText("Reading encrypted backup…");
        worker=new Thread(()->{
            String result="Backup processing failed.";String stage="READ";boolean authenticated=false;byte[] file=null;File temp=null,encrypted=null;List<BackupReader.Chat> chats=null;List<List<BackupReader.Message>> messages=null;String digest="",source="";File retained=null;
            synchronized(BackupCache.LOCK){
            try(InputStream in=getContentResolver().openInputStream(uri)){
                if(in==null||Thread.currentThread().isInterrupted())throw new IOException("No file stream or cancelled");
                BackupCache.clean(privateDir);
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
                stage="DECRYPT";temp=File.createTempFile("snapshot-",".db",privateDir);
                runOnUiThread(()->{if(busy&&!cancelRequested)status.setText("Checking your encryption key…");});
                try(OutputStream dbout=new FileOutputStream(temp)){Crypt15Probe.verify(file,root,dbout);}
                authenticated=true;stage="DATABASE";runOnUiThread(()->{if(busy&&!cancelRequested)status.setText("Key accepted ✓ Finding conversations…");});
                try(BackupReader reader=new BackupReader(temp)){
                    if(readMessages){messages=new ArrayList<>();for(BackupReader.Chat target:targets){if(scopedRefresh&&!approvedIds.contains(target.id))throw new IOException("Unapproved chat");messages.add(reader.messages(target,source,offset,PAGE_SIZE));}result="Review selected text messages. Nothing imported yet.";}
                    else{chats=reader.chats(source,scopedRefresh?approvedIds:null);if(addOnly)chats.removeIf(chat->existingIds.contains(chat.id));result=chats.isEmpty()?"Backup unlocked, but no supported text conversations were found.":"Backup unlocked ✓ "+chats.size()+" conversations found. Choose chats to import.";}
                }
                if(!readMessages&&chats!=null&&!chats.isEmpty()&&foreground&&!cancelRequested&&!Thread.currentThread().isInterrupted())retained=temp;
                if(remember&&!Thread.currentThread().isInterrupted()){
                    try{BackupKeyVault.save(this,root);result+=" Key saved with device credential protection.";}
                    catch(Exception e){result+=" Key was not saved. Retry device unlock if needed.";}
                }
            }catch(AEADBadTagException e){result="KEY-01: The key did not authenticate this backup. Check that the key matches the latest file. If you recently changed protection, confirm WhatsApp finished creating a new backup.";messages=null;chats=null;}
            catch(SecurityException e){result="Backup access was denied or revoked. Select the file or folder again. No messages imported.";messages=null;chats=null;}
            catch(Exception e){result=Thread.currentThread().isInterrupted()?"Operation cancelled. Nothing imported.":diagnostic(stage,e);messages=null;chats=null;}
            catch(OutOfMemoryError e){result="Not enough memory for this backup. Try a smaller file. Nothing imported.";messages=null;chats=null;}
            finally{Arrays.fill(root,(byte)0);if(file!=null)Arrays.fill(file,(byte)0);try{if(retained==null||!foreground||cancelRequested){retained=null;BackupCache.clean(privateDir);}}catch(IOException e){result="Temporary backup cleanup failed. Close and reopen to retry cleanup.";chats=null;messages=null;retained=null;}}
            }
            final java.util.Map<String,String> resolved=new java.util.HashMap<>();if(chats!=null&&hasContacts()&&!Thread.currentThread().isInterrupted())for(BackupReader.Chat chat:chats){if(Thread.currentThread().isInterrupted())break;String name=contactLabel(chat);if(name!=null)resolved.put(chat.id,name);}
            final boolean keyAccepted=authenticated;final String message=result,hash=digest,scope=source;final List<BackupReader.Chat> found=chats;final List<List<BackupReader.Message>> rows=messages;final File readySnapshot=retained;
            runOnUiThread(()->{
                if(isDestroyed()||isFinishing()){if(readySnapshot!=null)readySnapshot.delete();return;}
                busy=false;worker=null;choose.setEnabled(true);folder.setEnabled(true);
                if(cancelRequested||!foreground||!consent.isChecked()){if(readySnapshot!=null)readySnapshot.delete();resetPreview();updateFolderButtons();updateKeyButtons();status.setText("Operation cancelled. Nothing imported.");return;}
                unlockedSnapshot=readySnapshot;updateFolderButtons();updateKeyButtons();status.setText(message);
                if(automatic&&(found==null||found.isEmpty())){discardSnapshot();finish();return;}
                if(addOnly&&found!=null&&found.isEmpty()){showProblem("No new chats","No additional conversations were found in this backup.");return;}
                if(found!=null&&!found.isEmpty()&&snapshotAvailable()){discovered=new ArrayList<>(found);aliases.putAll(resolved);snapshotDigest=hash;previewSource=scope;updateKeyButtons();pickChat();}
                if(rows!=null)reviewBatch(targets,rows);
                else if(found==null||found.isEmpty())showProblem(keyAccepted?"Backup unlocked, but import not completed":"Backup could not be unlocked",message+"\nNo conversations were imported.");
            });
        },"backup-probe");worker.start();
    }
    @Override protected void onResume(){super.onResume();foreground=true;if(authPending)return;if(authAccepted){authAccepted=false;startProbe(authRead,authUseSaved,authRemember);return;}if(pendingTree!=null){Uri tree=pendingTree;pendingTree=null;scanFolder(tree);}else if(initialScan){initialScan=false;Uri tree=BackupFolderGrant.saved(this);if(tree!=null&&(!scopedRefresh||!approvedIds.isEmpty()))scanFolder(tree);}}
    @Override protected void onStop(){foreground=false;clearSession();if(!authPending&&!authAccepted&&key!=null)key.getText().clear();if(showKey!=null){showKey.setChecked(false);setKeyVisibility(false);}if(busy&&worker!=null){cancelRequested=true;worker.interrupt();}else if(snapshotAvailable()){resetPreview();updateFolderButtons();updateKeyButtons();}super.onStop();}
    @Override protected void onDestroy(){clearSession();if(worker!=null){cancelRequested=true;worker.interrupt();}else discardSnapshot();if(key!=null)key.getText().clear();super.onDestroy();}
}
