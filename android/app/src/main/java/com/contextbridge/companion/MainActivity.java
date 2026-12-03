package com.contextbridge.companion;

import android.app.Activity;
import android.content.Context;
import android.content.res.Configuration;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Intent;
import android.net.Uri;
import android.widget.CheckBox;
import android.widget.Spinner;
import android.widget.ArrayAdapter;
import android.app.DatePickerDialog;
import android.app.TimePickerDialog;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Bundle;
import android.os.PersistableBundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.provider.Settings;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

public final class MainActivity extends Activity {
    private final Handler handler=new Handler(Looper.getMainLooper());
    private LinearLayout root, signals, share, history;
    private TextView status, preview;
    private String pending="";
    private Uri historyUri;
    private String sharedText;
    private ScrollView scroll;
    private android.widget.FrameLayout host;
    private WebWorkspace webWorkspace;
    private UpdateGate updateGate;
    private Intent deferredIntent;
    private String importedTransferId="";
    private String importedKind="individual";
    private int historyGeneration;
    private LocalDateTime plannedStart=LocalDateTime.now().minusDays(7).withSecond(0).withNano(0);
    private LocalDateTime plannedEnd=LocalDateTime.now().withSecond(0).withNano(0);
    private String plannedOrder="DMY";
    private final java.util.List<String> importedRows=new java.util.ArrayList<>();
    private String importedLabel="";
    private final java.util.List<ExportRange.Message> importedMessages=new java.util.ArrayList<>();
    private Thread reviewWorker;
    private final ReviewQueue reviewQueue=new ReviewQueue();
    private TextView currentReviewStatus;
    private TextView webTransferStatus;
    private LinearLayout importedPanel;
    private boolean awaitingShare=false;
    private boolean receivingReview=false;
    private static final String IMPORT_PREFS="bubbli_pending_import";
    private static final int PICK_EXPORT=1401,PICK_BACKUP=1402;
    private TextView backupStatus;
    private String reviewedBackupBatch;
    private TextView importStatus;
    private final DateTimeFormatter dateFormat=DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");
    private String rendered="";
    private int PURPLE, INK, MUTED, BG, CARD, BORDER, SOFT, HERO_END, MINT, MINT_INK, PRIMARY_TEXT;
    private boolean darkMode;
    private final Runnable ticker=new Runnable() {
        @Override public void run(){refresh();handler.postDelayed(this,1000);}
    };
    private static final String THEME_PREFS="bubbli_appearance", THEME_KEY="theme";
    private String appliedTheme="system";
    private static String savedTheme(Context context){
        String theme=context.getSharedPreferences(THEME_PREFS,MODE_PRIVATE).getString(THEME_KEY,"system");
        return "light".equals(theme)||"dark".equals(theme)?theme:"system";
    }
    @Override protected void attachBaseContext(Context base){
        appliedTheme=savedTheme(base);
        if("system".equals(appliedTheme)){super.attachBaseContext(base);return;}
        Configuration config=new Configuration(base.getResources().getConfiguration());
        config.uiMode=(config.uiMode&~Configuration.UI_MODE_NIGHT_MASK)|("dark".equals(appliedTheme)?Configuration.UI_MODE_NIGHT_YES:Configuration.UI_MODE_NIGHT_NO);
        super.attachBaseContext(base.createConfigurationContext(config));
    }
    private static boolean importLink(Intent intent){
        if(intent==null||!Intent.ACTION_VIEW.equals(intent.getAction()))return false;
        Uri link=intent.getData();
        if(link==null||!"contextbridge".equals(link.getScheme())||!"import".equals(link.getHost())||!"/".equals(link.getPath())||link.getFragment()!=null||link.getUserInfo()!=null||link.getPort()!=-1)return false;
        String q=link.getEncodedQuery();
        return q==null||"theme=light".equals(q)||"theme=dark".equals(q)||"theme=system".equals(q);
    }
    private boolean applyLaunchTheme(Intent intent){
        if(!importLink(intent))return false;
        String theme=intent.getData().getQueryParameter("theme");
        if(theme==null||theme.equals(appliedTheme))return false;
        // Only an appearance preference is persisted. No conversation data is added to links or preferences.
        getSharedPreferences(THEME_PREFS,MODE_PRIVATE).edit().putString(THEME_KEY,theme).apply();
        recreate();
        return true;
    }
    private static final class RetainedImport {
        final java.util.List<String> rows;
        final String label,transferId,kind;
        final java.util.List<ExportRange.Message> messages;
        RetainedImport(java.util.List<String> rows,String label,java.util.List<ExportRange.Message> messages,String transferId,String kind){this.rows=new java.util.ArrayList<>(rows);this.label=label;this.messages=new java.util.ArrayList<>(messages);this.transferId=transferId;this.kind=kind;}
    }
    @Override public Object onRetainNonConfigurationInstance(){return new RetainedImport(importedRows,importedLabel,importedMessages,importedTransferId,importedKind);}
    private boolean rememberPlan(){
        long now=System.currentTimeMillis();
        if(ImportPlan.restore(plannedStart.toString(),plannedEnd.toString(),plannedOrder,now,now)==null)return false;
        // Commit before leaving the app so the range survives process eviction.
        awaitingShare=getSharedPreferences(IMPORT_PREFS,MODE_PRIVATE).edit()
            .putString("start",plannedStart.toString()).putString("end",plannedEnd.toString())
            .putString("order",plannedOrder).putLong("created",now).commit();
        return awaitingShare;
    }
    private boolean restorePlan(){
        android.content.SharedPreferences p=getSharedPreferences(IMPORT_PREFS,MODE_PRIVATE);
        ImportPlan plan=ImportPlan.restore(p.getString("start",null),p.getString("end",null),p.getString("order",null),p.getLong("created",0),System.currentTimeMillis());
        if(plan==null){clearPlan();return false;}
        plannedStart=plan.start;plannedEnd=plan.end;plannedOrder=plan.order;awaitingShare=true;return true;
    }
    private void clearPlan(){awaitingShare=false;getSharedPreferences(IMPORT_PREFS,MODE_PRIVATE).edit().clear().commit();}
    private void importError(String message){
        showImportStart();
        if(importStatus!=null)importStatus.setText(message);
        scroll.post(()->scroll.smoothScrollTo(0,history.getTop()));
    }
    private void pickExport(){
        Intent picker=new Intent(Intent.ACTION_OPEN_DOCUMENT);picker.addCategory(Intent.CATEGORY_OPENABLE);
        picker.setType("*/*");picker.putExtra(Intent.EXTRA_MIME_TYPES,new String[]{"text/plain","application/zip","application/x-zip-compressed","application/octet-stream","application/x-zip","application/x-compressed"});
        try{startActivityForResult(picker,PICK_EXPORT);}catch(android.content.ActivityNotFoundException e){importError("Document picker unavailable. Share one text-only chat from WhatsApp.");}
    }
    @Override protected void onActivityResult(int request,int result,Intent data){
        super.onActivityResult(request,result,data);
        if(request==PICK_BACKUP){
            if(result==RESULT_OK&&data!=null&&backupStatus!=null){
                String batch=data.getStringExtra("bubbli_backup_batch");
                if(batch!=null&&batch.length()<=200000){reviewedBackupBatch=batch;openBackupInWeb();}
                else backupStatus.setText("No valid reviewed backup batch received.");
            }
            return;
        }
        if(request!=PICK_EXPORT)return;
        if(result!=RESULT_OK){if(importStatus!=null)importStatus.setText("No file selected. You can return to WhatsApp to share the export.");return;}
        Uri uri=data==null?null:data.getData();
        if(uri==null||!"content".equals(uri.getScheme())){importError("No supported document received. Select one text-only chat export.");return;}
        showHistory(uri,null);
    }
    private int dp(int v){return Math.round(v*getResources().getDisplayMetrics().density);}
    @Override public void onCreate(Bundle state){
        super.onCreate(state);
        Object retained=getLastNonConfigurationInstance();
        if(retained instanceof RetainedImport){RetainedImport previous=(RetainedImport)retained;importedRows.addAll(previous.rows);importedLabel=previous.label;importedMessages.addAll(previous.messages);importedTransferId=previous.transferId;importedKind=previous.kind;}
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        if(applyLaunchTheme(getIntent()))return;
        PURPLE=getColor(R.color.bubbli_primary);INK=getColor(R.color.bubbli_ink);MUTED=getColor(R.color.bubbli_muted);BG=getColor(R.color.bubbli_background);CARD=getColor(R.color.bubbli_card);BORDER=getColor(R.color.bubbli_border);
        darkMode=(getResources().getConfiguration().uiMode&Configuration.UI_MODE_NIGHT_MASK)==Configuration.UI_MODE_NIGHT_YES;
        SOFT=darkMode?0xff39284e:0xffeee2fd; HERO_END=darkMode?0xff3c2a58:0xffe5d2fa;
        MINT=darkMode?0xff243e35:0xffdff5e8; MINT_INK=darkMode?0xffa8e6c0:0xff17653d; PRIMARY_TEXT=darkMode?0xff28183b:0xffffffff;
        scroll=new ScrollView(this);scroll.setFillViewport(true);scroll.setBackground(new BubbliPaper(getResources().getDisplayMetrics().density,BG,getColor(R.color.bubbli_doodle)));
        root=new LinearLayout(this);root.setOrientation(LinearLayout.VERTICAL);root.setPadding(dp(16),dp(16),dp(16),dp(24));
        scroll.addView(root);host=new android.widget.FrameLayout(this);host.addView(scroll,new android.widget.FrameLayout.LayoutParams(-1,-1));setContentView(host);
        getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);
        root.setOnApplyWindowInsetsListener((v,insets)->{
            if(android.os.Build.VERSION.SDK_INT>=30){
                android.graphics.Insets bars=insets.getInsets(WindowInsets.Type.systemBars());
                v.setPadding(dp(16)+bars.left,dp(16)+bars.top,dp(16)+bars.right,dp(24)+bars.bottom);
            }
            return insets;
        });
        LinearLayout brand=new LinearLayout(this);brand.setOrientation(LinearLayout.HORIZONTAL);brand.setGravity(android.view.Gravity.CENTER_VERTICAL);
        android.widget.ImageView mascot=new android.widget.ImageView(this);mascot.setImageResource(R.drawable.brand);mascot.setImportantForAccessibility(android.view.View.IMPORTANT_FOR_ACCESSIBILITY_NO);brand.addView(mascot,new LinearLayout.LayoutParams(dp(52),dp(52)));
        LinearLayout words=new LinearLayout(this);words.setOrientation(LinearLayout.VERTICAL);words.setPadding(dp(12),0,0,0);brand.addView(words,new LinearLayout.LayoutParams(0,-2,1));
        heading(words,"Bubbli",24);text(words,"Your little conversation companion",14,MUTED);root.addView(brand);
        welcomeHero();
        button(root,"Open Bubbli workspace",this::openSavedWorkspace);
        button(root,"Import from encrypted backup (test)",()->startActivityForResult(new Intent(this,com.contextbridge.backupprobe.ProbeActivity.class),PICK_BACKUP));
        backupStatus=text(root,"Backup import is experimental. Only approved text is transferred.",14,MUTED);
        button(root,"Retry reviewed backup transfer",this::openBackupInWeb);
        button(root,"Discard reviewed backup",()->{reviewedBackupBatch=null;if(webWorkspace!=null)webWorkspace.cancelTransfer();backupStatus.setText("Reviewed backup cleared.");});
        if(state!=null){
            try{plannedStart=LocalDateTime.parse(state.getString("start"));plannedEnd=LocalDateTime.parse(state.getString("end"));plannedOrder=state.getString("order","DMY");awaitingShare=state.getBoolean("awaiting");}catch(RuntimeException ignored){awaitingShare=false;}
        }
        restorePlan();
        history=panel();showImportStart();
        importedPanel=panel();showImported();
        LinearLayout access=panel();
        heading(access,"Optional chat signals",18);
        LinearLayout signalDetails=new LinearLayout(this);signalDetails.setOrientation(LinearLayout.VERTICAL);signalDetails.setVisibility(android.view.View.GONE);
        button(access,"Show optional signal controls",()->{boolean open=signalDetails.getVisibility()!=android.view.View.VISIBLE;signalDetails.setVisibility(open?android.view.View.VISIBLE:android.view.View.GONE);});
        access.addView(signalDetails);
        text(signalDetails,"Optional notification access is broad Android permission. Bubbli ignores other apps and does not read message bodies. Only conversations you select are counted during a 15-minute session. A signal is not a message or full synchronization.",14,MUTED);
        status=text(signalDetails,"Checking connection…",14,INK);
        button(signalDetails,"Open Android notification settings",()->{
            try{startActivity(new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS));}
            catch(Exception e){status.setText("Notification settings are unavailable on this device.");}
        });
        button(signalDetails,"Start 15-minute session",()->{
            if(!ChatSignals.connected){status.setText("Android notification access is not connected.");return;}
            ChatSignals.SESSION.start(SystemClock.elapsedRealtime());rendered="";refresh();
        });
        button(signalDetails,"Stop and clear session",()->{ChatSignals.SESSION.clear();rendered="";refresh();});
        signals=new LinearLayout(this);signals.setOrientation(LinearLayout.VERTICAL);signalDetails.addView(signals);
        share=panel();heading(share,"Share an excerpt",20);
        text(share,"Share a fictional or redacted, permission-based text excerpt through Android's Share menu. Review before copying it into Chats. No text is sent automatically.",14,MUTED);
        preview=note(share,"No text shared.",false);preview.setTextIsSelectable(true);
        button(share,"Copy reviewed excerpt",()->{
            if(pending.isEmpty())return;
            ClipboardManager clipboard=(ClipboardManager)getSystemService(CLIPBOARD_SERVICE);
            ClipData data=ClipData.newPlainText("Bubbli excerpt",pending);
            if(android.os.Build.VERSION.SDK_INT>=33){PersistableBundle extra=new PersistableBundle();extra.putBoolean("android.content.extra.IS_SENSITIVE",true);data.getDescription().setExtras(extra);}
            clipboard.setPrimaryClip(data);pending="";preview.setText("Copied. Paste only into your chosen destination.");
        });
        button(share,"Discard excerpt",()->{pending="";preview.setText("No text shared.");});
        deferredIntent=getIntent();
        updateGate=new UpdateGate(this,host,()->{Intent next=deferredIntent;deferredIntent=null;if(next!=null)receiveCurrentIntent(next);});
        if(state!=null&&state.getBoolean("reviewing")&&!receivingReview&&importStatus!=null)importStatus.setText("Previous preview was not retained. Share the chat again to review it locally.");
        refresh();
    }
    @Override protected void onNewIntent(Intent intent){super.onNewIntent(intent);setIntent(intent);deferredIntent=intent;if(updateGate!=null)updateGate.check();}
    private void receiveCurrentIntent(Intent intent){if(Intent.ACTION_MAIN.equals(intent.getAction())&&!awaitingShare&&!receivingReview){openSavedWorkspace();return;}if(webWorkspace!=null&&webWorkspace.visible()&&(importLink(intent)||Intent.ACTION_SEND.equals(intent.getAction())||Intent.ACTION_SEND_MULTIPLE.equals(intent.getAction())))webWorkspace.hide();if(receivingReview&&importLink(intent))return;if(!applyLaunchTheme(intent))receive(intent);}
    @Override public void onBackPressed(){if(updateGate!=null&&updateGate.blocked()){finish();return;}if(webWorkspace!=null&&webWorkspace.visible()){webWorkspace.hide();return;}super.onBackPressed();}
    private void receive(Intent intent){
        if(intent==null)return;
        if(Intent.ACTION_VIEW.equals(intent.getAction())){
            if(importLink(intent)){
                if(!receivingReview){restorePlan();showImportStart();}
                // A browser link opens the import form only; it cannot grant access or trigger retrieval.
            }
            return;
        }
        boolean single=Intent.ACTION_SEND.equals(intent.getAction());
        boolean multiple=Intent.ACTION_SEND_MULTIPLE.equals(intent.getAction());
        String mime=intent.getType();
        if(!single&&!multiple)return;
        if(mime==null||!(mime.startsWith("text/")||"application/zip".equals(mime)||"application/x-zip-compressed".equals(mime)||"application/octet-stream".equals(mime)||"application/x-zip".equals(mime)||"application/x-compressed".equals(mime))){
            setIntent(new Intent(this,MainActivity.class));importError("Unsupported export format. Choose one chat without media.");return;
        }
        // Accept exactly one content URI from the share intent. Duplicate representations of
        // the same URI are normal; conflicting URIs are not. Never inspect other apps' storage.
        java.util.LinkedHashSet<Uri> documents=new java.util.LinkedHashSet<>();
        CharSequence inline=null;
        try{
            Object stream=intent.getExtras()==null?null:intent.getExtras().get(Intent.EXTRA_STREAM);
            if(stream instanceof Uri)documents.add((Uri)stream);
            else if(stream instanceof java.util.ArrayList){
                java.util.ArrayList<?> files=(java.util.ArrayList<?>)stream;
                if(files.size()!=1||!(files.get(0) instanceof Uri))throw new IllegalArgumentException();
                documents.add((Uri)files.get(0));
            }else if(stream!=null)throw new IllegalArgumentException();
            ClipData clip=intent.getClipData();
            if(clip!=null){
                if(clip.getItemCount()!=1)throw new IllegalArgumentException();
                ClipData.Item item=clip.getItemAt(0);
                if(item.getUri()!=null)documents.add(item.getUri());
                inline=item.getText();
            }
            CharSequence extra=intent.getCharSequenceExtra(Intent.EXTRA_TEXT);
            if(extra!=null)inline=extra;
            if(documents.size()>1)throw new IllegalArgumentException();
        }catch(RuntimeException invalid){
            setIntent(new Intent(this,MainActivity.class));
            importError("Export received, but multiple or unsupported items were attached. Share one chat without media.");return;
        }
        // Do not retain incoming content in the Activity intent or reprocess it after recreation.
        setIntent(new Intent(this,MainActivity.class));
        if(!documents.isEmpty()){
            Uri shared=documents.iterator().next();
            if("content".equals(shared.getScheme())){showHistory(shared,null);return;}
            importError("Unsupported document reference. Share one text-only conversation through Android's share menu.");return;
        }
        if(inline!=null&&inline.length()>0&&inline.length()<=SharedExport.LIMIT&&mime.startsWith("text/")&&(restorePlan()||inline.toString().matches("(?s).*\\d{1,4}[/.-]\\d{1,2}[/.-]\\d{1,4}.*"))){showHistory(null,inline.toString());return;}
        if(inline==null||inline.length()==0||inline.length()>2000){pending="";importError("Export received without a supported text document. Choose Without media, then Bubbli in the share menu.");return;}
        pending=inline.toString();preview.setText(pending);scroll.post(()->scroll.smoothScrollTo(0,share.getTop()));
    }
    @Override protected void onResume(){super.onResume();if(updateGate!=null)updateGate.resume();if(awaitingShare&&!receivingReview&&importStatus!=null&&!restorePlan()){showImportStart();importStatus.setText("Import request expired. Choose your dates and start again.");}refresh();handler.removeCallbacks(ticker);handler.post(ticker);}
    @Override protected void onPause(){if(updateGate!=null)updateGate.pause();handler.removeCallbacks(ticker);super.onPause();}
    @Override protected void onDestroy(){deferredIntent=null;reviewedBackupBatch=null;if(updateGate!=null){updateGate.destroy();updateGate=null;}if(webWorkspace!=null){webWorkspace.destroy();webWorkspace=null;}handler.removeCallbacks(ticker);pending="";historyGeneration++;reviewQueue.cancelPending();currentReviewStatus=null;historyUri=null;sharedText=null;importedRows.clear();importedMessages.clear();importedLabel="";if(reviewWorker!=null)reviewWorker.interrupt();super.onDestroy();}
    @Override protected void onSaveInstanceState(Bundle state){
        super.onSaveInstanceState(state);
        // Only the requested range, never conversation content or identifiers.
        state.putString("start",plannedStart.toString());state.putString("end",plannedEnd.toString());
        state.putString("order",plannedOrder);state.putBoolean("awaiting",awaitingShare);state.putBoolean("reviewing",receivingReview);
    }
    private void showImportStart(){
        historyGeneration++;reviewQueue.cancelPending();currentReviewStatus=null;historyUri=null;sharedText=null;receivingReview=false;history.removeAllViews();
        stage(history,"1 of 3","Choose your dates",false);
        heading(history,"Import from WhatsApp",20);
        button(history,"Import from encrypted backup (test)",()->startActivityForResult(new Intent(this,com.contextbridge.backupprobe.ProbeActivity.class),PICK_BACKUP));
        text(history,"Choose the dates first. WhatsApp must explicitly share the intended conversation before Bubbli can read it. No file saving or browsing is required.",14,MUTED);
        note(history,"1. Select the chat in WhatsApp.\n2. Tap More options, More, Export chat.\n3. Choose Without media.\n4. In the Android share menu choose Bubbli (look under More apps if necessary).",false);
        if(awaitingShare&&restorePlan()){
            stage(history,"Waiting","Export not received yet",false);
            note(history,"Saved period: "+dateFormat.format(plannedStart)+" to "+dateFormat.format(plannedEnd)+" ("+plannedOrder+").",true);
            importStatus=note(history,"Return to WhatsApp, export without media, then select Bubbli in Android's share menu. No messages have been received.",false);
            button(history,"Continue to WhatsApp",()->{
                if(!restorePlan()){showImportStart();importStatus.setText("Import request expired. Choose your dates again.");return;}
                Intent launch=getPackageManager().getLaunchIntentForPackage("com.whatsapp");
                if(launch==null){importStatus.setText("WhatsApp is not available on this device.");return;}
                try{startActivity(launch);}catch(Exception failure){importStatus.setText("Unable to open WhatsApp.");}
            });
            button(history,"Choose exported file instead",()->pickExport());
            text(history,"Only use the file picker for a text export you already have. No storage permission is needed.",13,MUTED);
            button(history,"Cancel or change dates",()->{clearPlan();showImportStart();});
            return;
        }
        TextView from=note(history,"From: "+dateFormat.format(plannedStart),false);
        button(history,"Start date and time",()->pickTime(plannedStart,d->{plannedStart=d;from.setText("From: "+dateFormat.format(d));}));
        TextView to=note(history,"To: "+dateFormat.format(plannedEnd),false);
        button(history,"End date and time",()->pickTime(plannedEnd,d->{plannedEnd=d;to.setText("To: "+dateFormat.format(d));}));
        text(history,"Export date format",13,MUTED);
        Spinner order=new Spinner(this);String[] formats={"DMY","MDY","YMD"};
        order.setAdapter(new ArrayAdapter<>(this,android.R.layout.simple_spinner_dropdown_item,formats));order.setMinimumHeight(dp(48));history.addView(order);
        order.setSelection(plannedOrder.equals("MDY")?1:plannedOrder.equals("YMD")?2:0);
        CheckBox consent=new CheckBox(this);consent.setText("I have permission to share the conversation and will use fictional or redacted text.");styleConsent(history,consent);
        TextView feedback=note(history,awaitingShare?"Waiting for export. Your dates are remembered for 30 minutes. No conversation received yet.":"Ready to start. No conversation received yet.",false);
        importStatus=feedback;
        button(history,"Continue to WhatsApp",()->{
            if(!consent.isChecked()){feedback.setText("Confirm permission first.");return;}
            if(plannedStart.isAfter(plannedEnd)){feedback.setText("Choose an end time on or after the start.");return;}
            plannedOrder=order.getSelectedItem().toString();
            Intent launch=getPackageManager().getLaunchIntentForPackage("com.whatsapp");
            if(launch==null){feedback.setText("WhatsApp is not available on this device.");return;}
            new android.app.AlertDialog.Builder(this)
                .setTitle("Share the selected conversation")
                .setMessage("After WhatsApp opens, select the intended chat, then ⋮ → More → Export chat → Without media → Bubbli. Your chosen date range will be applied after sharing. Simply opening a chat does not grant access.")
                .setNegativeButton("Cancel",null)
                .setPositiveButton("Open WhatsApp",(dialog,which)->{
                    if(!rememberPlan()){feedback.setText("Unable to save a valid import range. Check your dates and try again.");return;}
                    feedback.setText("Waiting for export. Select your chat, export without media, and choose Bubbli. Your dates are saved for 30 minutes.");
                    try{showImportStart();startActivity(launch);}catch(Exception e){clearPlan();showImportStart();importStatus.setText("Unable to open WhatsApp.");}
                }).show();
        });
        button(history,"Choose exported file instead",()->{
            if(!consent.isChecked()){feedback.setText("Confirm permission first.");return;}
            plannedOrder=order.getSelectedItem().toString();
            if(!rememberPlan()){feedback.setText("Choose a valid date range first.");return;}
            showImportStart();pickExport();
        });
        text(history,"If Bubbli is missing from the share menu, this optional picker can open an export you already have. It does not access WhatsApp storage.",13,MUTED);
        button(history,"Cancel import",()->{clearPlan();showImportStart();});
    }
    private void showHistory(Uri uri,String inline){
        final boolean requested=restorePlan();clearPlan();
        historyUri=uri;sharedText=inline;historyGeneration++;reviewQueue.cancelPending();history.removeAllViews();receivingReview=true;importStatus=null;
        stage(history,"2 of 3","Review the conversation",false);
        heading(history,"Conversation received",20);
        scroll.post(()->scroll.smoothScrollTo(0,history.getTop()));
        note(history,"Export received. "+(requested?"Your saved date range has been restored.":"Check the displayed date range.")+" Confirm the intended chat below and Bubbli will automatically preview only matching messages.",true);
        if(!requested)text(history,"No pending import request; review the selected dates before reading.",13,MUTED);
        TextView dates=note(history,"From: "+dateFormat.format(plannedStart)+"\nTo: "+dateFormat.format(plannedEnd),false);
        Spinner formatPicker=new Spinner(this);formatPicker.setAdapter(new ArrayAdapter<>(this,android.R.layout.simple_spinner_dropdown_item,new String[]{"DMY","MDY","YMD"}));formatPicker.setMinimumHeight(dp(48));history.addView(formatPicker);formatPicker.setSelection(plannedOrder.equals("MDY")?1:plannedOrder.equals("YMD")?2:0);
        CheckBox consent=new CheckBox(this);consent.setText("This is the intended fictional or permission-based redacted conversation.");styleConsent(history,consent);
        android.widget.EditText name=new android.widget.EditText(this);name.setSingleLine(true);name.setHint("Chat name (required)");name.setFilters(new android.text.InputFilter[]{new android.text.InputFilter.LengthFilter(80)});styleInput(history,name);
        text(history,"Chat type",13,MUTED);
        Spinner kindPicker=new Spinner(this);kindPicker.setAdapter(new ArrayAdapter<>(this,android.R.layout.simple_spinner_dropdown_item,new String[]{"Individual","Group"}));kindPicker.setMinimumHeight(dp(48));history.addView(kindPicker);
        final ExportRange.Result[] snapshot={null};
        final Runnable[] reviewAction={null};
        final int[] activeGeneration={-1},consentEpoch={0};
        TextView result=note(history,"Waiting for permission to preview.",false);
        result.setAccessibilityLiveRegion(android.view.View.ACCESSIBILITY_LIVE_REGION_POLITE);
        currentReviewStatus=result;
        TextView messagePreview=new TextView(this);
        messagePreview.setTextSize(14);messagePreview.setTextColor(INK);messagePreview.setTextIsSelectable(true);
        messagePreview.setPadding(dp(12),dp(12),dp(12),dp(12));messagePreview.setBackground(rounded(SOFT,16,0));
        messagePreview.setVisibility(android.view.View.GONE);
        Runnable revealStatus=()->scroll.post(()->scroll.smoothScrollTo(0,history.getTop()+result.getTop()-dp(12)));
        Runnable invalidate=()->{historyGeneration++;reviewQueue.cancelPending();snapshot[0]=null;messagePreview.setText("");messagePreview.setVisibility(android.view.View.GONE);result.setText("Date range changed. Preview again.");};
        Runnable review=reviewAction[0]=()->{
            revealStatus.run();
            if(!consent.isChecked()){result.setText("Confirm permission first, using a fictional or permission-based redacted chat.");return;}
            if(plannedStart.isAfter(plannedEnd)){result.setText("Start time must be before or equal to end time.");return;}
            Uri selected=historyUri;String inlineText=sharedText;
            if(selected==null&&inlineText==null){result.setText("No shared content. Discard and share the export again.");return;}
            if(snapshot[0]!=null&&!snapshot[0].messages.isEmpty()){result.setText(snapshot[0].messages.size()+" messages ready. Enter the required chat name and import below.");return;}
            if(reviewQueue.busy()&&activeGeneration[0]==historyGeneration){result.setText("Review in progress. The current range is already being processed.");return;}
            if(!reviewQueue.request(reviewAction[0])){result.setText("Review in progress. Your latest date range is queued automatically.");return;}
            final int generation=++historyGeneration;
            activeGeneration[0]=generation;
            final int permission=consentEpoch[0];
            final String format=String.valueOf(formatPicker.getSelectedItem());
            final LocalDateTime start=plannedStart,end=plannedEnd;
            snapshot[0]=null;messagePreview.setText("");messagePreview.setVisibility(android.view.View.GONE);
            result.setText("Reading the shared export locally…");
            final Runnable timeout=()->{
                if(isFinishing()||isDestroyed()||!reviewQueue.busy())return;
                historyGeneration++;reviewQueue.cancelPending();
                if(currentReviewStatus!=null)currentReviewStatus.setText("Review timed out (R01). The shared file provider has not responded. Retry after the read stops, or reopen Bubbli and choose the saved export file.");
                if(reviewWorker!=null)reviewWorker.interrupt();
            };
            reviewWorker=new Thread(()->{
                try{
                    final String raw;
                    if(inlineText!=null){try(InputStream input=new java.io.ByteArrayInputStream(inlineText.getBytes(StandardCharsets.UTF_8))){raw=SharedExport.read(input);}}
                    else{try(InputStream input=getContentResolver().openInputStream(selected)){raw=SharedExport.read(input);}}
                    runOnUiThread(()->{if(generation==historyGeneration&&!isFinishing()&&!isDestroyed()&&consent.isChecked())result.setText("Export read. Filtering the selected period…");});
                    ExportRange.Result filtered=ExportRange.filter(raw,format,start,end);
                    String alternative="";
                    if(filtered.rows.isEmpty()){
                        for(String candidate:new String[]{"DMY","MDY","YMD"}){
                            if(candidate.equals(format))continue;
                            ExportRange.Result other=ExportRange.filter(raw,candidate,start,end);
                            if(!other.rows.isEmpty()){alternative=" Try "+candidate+" date format ("+other.rows.size()+" matching messages).";break;}
                        }
                    }
                    final String hint=alternative;
                    runOnUiThread(()->{
                        if(isFinishing()||isDestroyed()||currentReviewStatus!=result||!consent.isChecked()||permission!=consentEpoch[0])return;
                        // Keep the explicitly shared export in memory even if only its filter became stale.
                        sharedText=raw;
                        if(generation!=historyGeneration)return;
                        snapshot[0]=filtered;
                        String explanation=filtered.rows.isEmpty()?(filtered.outside>0?" No messages match these dates. Check start/end times.":" No supported message lines were recognized. Check the export and date format."):" Review the messages below, enter a chat name, then import.";
                        result.setText(filtered.rows.size()+" matching messages · "+filtered.outside+" outside range · "+filtered.skipped+" skipped"+(filtered.limited?" · first 100 shown":"")+explanation+hint);
                        messagePreview.setText(String.join("\n\n",filtered.rows));
                        messagePreview.setVisibility(filtered.rows.isEmpty()?android.view.View.GONE:android.view.View.VISIBLE);
                    });
                }catch(SecurityException e){
                    runOnUiThread(()->{if(generation==historyGeneration&&!isFinishing()&&!isDestroyed())result.setText("Android did not grant access to the export. Share it again or select a saved text file.");});
                }catch(Exception e){
                    final String message=e instanceof java.io.IOException&&e.getMessage()!=null&&e.getMessage().startsWith("Shared export exceeds")?"Export exceeds the 2 MB preview limit. Use a smaller text-only export.":"Unable to read the shared export. Choose one supported UTF-8 text or ZIP file without media.";
                    runOnUiThread(()->{if(generation==historyGeneration&&!isFinishing()&&!isDestroyed())result.setText(message);});
                }finally{
                    runOnUiThread(()->{handler.removeCallbacks(timeout);reviewWorker=null;Runnable next=reviewQueue.finish();if(next!=null&&!isFinishing()&&!isDestroyed())next.run();});
                }
            },"bubbli-local-review");
            handler.postDelayed(timeout,20000);reviewWorker.start();
        };
        consent.setOnCheckedChangeListener((v,checked)->{consentEpoch[0]++;invalidate.run();if(checked)review.run();else{if(historyUri!=null)sharedText=null;result.setText("Permission withdrawn. Preview cleared.");}});
        final String[] previousOrder={plannedOrder};
        formatPicker.setOnItemSelectedListener(new android.widget.AdapterView.OnItemSelectedListener(){public void onItemSelected(android.widget.AdapterView<?> p,android.view.View v,int pos,long id){String selected=p.getItemAtPosition(pos).toString();if(!selected.equals(previousOrder[0])){previousOrder[0]=selected;invalidate.run();if(consent.isChecked())review.run();}}public void onNothingSelected(android.widget.AdapterView<?> p){/* No date-format change to apply. */}});
        button(history,"Adjust start",()->pickTime(plannedStart,d->{plannedStart=d;dates.setText("From: "+dateFormat.format(plannedStart)+"\nTo: "+dateFormat.format(plannedEnd));invalidate.run();if(consent.isChecked())review.run();}));
        button(history,"Adjust end",()->pickTime(plannedEnd,d->{plannedEnd=d;dates.setText("From: "+dateFormat.format(plannedStart)+"\nTo: "+dateFormat.format(plannedEnd));invalidate.run();if(consent.isChecked())review.run();}));
        button(history,"Review selected period",review);
        history.addView(messagePreview,new LinearLayout.LayoutParams(-1,-2));
        TextView importFeedback=note(history,"Import requires a completed review and chat name.",false);
        importFeedback.setAccessibilityLiveRegion(android.view.View.ACCESSIBILITY_LIVE_REGION_POLITE);
        final boolean[] committed={false};
        Runnable accept=()->{
            if(committed[0])return;
            if(!consent.isChecked()){importFeedback.setText("Confirm permission above before importing.");return;}
            ExportRange.Result ready=snapshot[0];
            if(ready==null&&reviewQueue.busy()){importFeedback.setText("Review is still processing (I01). Import once the latest range is ready.");return;}
            if(ready==null||ready.messages.isEmpty()||ready.messages.size()!=ready.rows.size()){
                importFeedback.setText("No valid reviewed messages (I02). Tap Review selected period and check the matching count.");return;
            }
            String label=ExportRange.importLabel(name.getText().toString());
            if(label==null){name.setError("Chat name is required.");importFeedback.setText("Chat name is required. Enter a name before importing.");return;}
            name.setError(null);
            ExportRange.ReviewedImport accepted=ExportRange.prepareImport(label,ready,consent.isChecked());
            if(accepted==null){importFeedback.setText("Reviewed messages could not pass import validation (I03). Review the selected period again.");return;}
            importFeedback.setText("Saving reviewed conversation locally…");
            // Commit the already-reviewed snapshot, before changing the screen or opening another app.
            importedRows.clear();importedRows.addAll(accepted.rows);
            importedMessages.clear();importedMessages.addAll(accepted.messages);
            importedLabel=accepted.label;importedKind=kindPicker.getSelectedItemPosition()==1?"group":"individual";importedTransferId=java.util.UUID.randomUUID().toString();committed[0]=true;
            snapshot[0]=null;historyGeneration++;reviewQueue.cancelPending();currentReviewStatus=null;historyUri=null;sharedText=null;receivingReview=false;
            history.removeAllViews();
            stage(history,"3 of 3","Import successful",true);
            note(history,importedLabel+" · "+importedMessages.size()+" messages imported into Bubbli for this Android session.",true);
            button(history,"Import another conversation",()->{clearPlan();showImportStart();});
            showImported();
            TextView handoffStatus=note(history,"Local import successful. Opening Bubbli Chats directly…",true);
            webTransferStatus=handoffStatus;
            button(history,"Open in Bubbli web",()->openReviewedInWeb(handoffStatus));
            scroll.post(()->scroll.smoothScrollTo(0,history.getTop()));
        };
        button(history,"Import conversation",()->{
            if(committed[0])return;
            accept.run();
            if(committed[0]&&webTransferStatus!=null)openReviewedInWeb(webTransferStatus);
        });
        button(history,"Discard shared chat",()->{snapshot[0]=null;clearPlan();showImportStart();});
    }
    private WebWorkspace workspace(){
        if(webWorkspace==null)webWorkspace=new WebWorkspace(this,host,scroll,()->{if(!receivingReview){clearPlan();showImportStart();}scroll.post(()->scroll.smoothScrollTo(0,history.getTop()));},ids->{
            if(updateGate!=null&&updateGate.blocked())return;
            Intent refresh=new Intent(this,com.contextbridge.backupprobe.ProbeActivity.class);refresh.putExtra("approved_backup_ids",ids);startActivityForResult(refresh,PICK_BACKUP);
        });
        return webWorkspace;
    }
    private void openBackupInWeb(){
        if(backupStatus==null)return;
        if(reviewedBackupBatch==null){backupStatus.setText("No reviewed backup to transfer.");return;}
        try{workspace().open(reviewedBackupBatch,backupStatus,()->reviewedBackupBatch=null);}
        catch(Exception e){backupStatus.setText("Unable to open Bubbli. Retry the reviewed backup transfer.");}
    }
    private void openSavedWorkspace(){
        try{workspace().openSaved();}
        catch(Exception e){android.widget.Toast.makeText(this,"Could not open Bubbli. Please try again.",android.widget.Toast.LENGTH_LONG).show();}
    }
    private void openReviewedInWeb(TextView feedback){
        if(importedMessages.isEmpty()){feedback.setText("No reviewed messages to transfer.");return;}
        try{
            org.json.JSONArray messages=new org.json.JSONArray();
            for(ExportRange.Message message:importedMessages)messages.put(new org.json.JSONObject().put("sender",message.sender).put("time",message.time).put("body",message.body));
            if(importedTransferId.isEmpty())importedTransferId=java.util.UUID.randomUUID().toString();
            String payload=new org.json.JSONObject().put("type","bubbli-reviewed-chat").put("version",2).put("transferId",importedTransferId).put("kind",importedKind).put("consent",true).put("label",importedLabel).put("messages",messages).toString();
            workspace().open(payload,feedback);
        }catch(Exception e){feedback.setText("Local import successful, but Bubbli web could not open. Your reviewed conversation remains available here. Tap Open in Bubbli web to retry.");}
    }
    private void showImported(){
        importedPanel.removeAllViews();webTransferStatus=null;heading(importedPanel,"Imported conversation",20);
        if(importedRows.isEmpty()){text(importedPanel,"No local conversation imported.",14,MUTED);return;}
        stage(importedPanel,"3 of 3","Import successful",true);
        text(importedPanel,importedLabel+", "+importedRows.size()+" messages. Local session only.",14,INK);
        webTransferStatus=note(importedPanel,"Your reviewed chat is available here. Open Bubbli to save it directly into Chats. Remove saved conversations in Bubbli’s Settings.",false);
        if(!importedMessages.isEmpty())button(importedPanel,"Open in Bubbli web",()->openReviewedInWeb(webTransferStatus));
        android.widget.EditText query=new android.widget.EditText(this);query.setSingleLine(true);query.setHint("Search imported conversation");styleInput(importedPanel,query);
        TextView rows=note(importedPanel,String.join("\n\n",importedRows),false);rows.setTextIsSelectable(true);
        button(importedPanel,"Find context",()->{
            String q=query.getText().toString().trim().toLowerCase(java.util.Locale.ROOT);
            java.util.List<String> matches=new java.util.ArrayList<>();
            for(String row:importedRows)if(q.isEmpty()||row.toLowerCase(java.util.Locale.ROOT).contains(q))matches.add(row);
            rows.setText(matches.isEmpty()?"No matching messages.":String.join("\n\n",matches));
        });
        button(importedPanel,"Remove companion copy",()->{importedRows.clear();importedMessages.clear();importedLabel="";importedTransferId="";if(webWorkspace!=null)webWorkspace.cancelTransfer();if(!receivingReview)showImportStart();showImported();});
    }
    private void pickTime(LocalDateTime current,java.util.function.Consumer<LocalDateTime> done){
        new DatePickerDialog(this,(v,y,m,d)->new TimePickerDialog(this,(t,h,min)->done.accept(LocalDateTime.of(y,m+1,d,h,min)),current.getHour(),current.getMinute(),false).show(),current.getYear(),current.getMonthValue()-1,current.getDayOfMonth()).show();
    }
    private void refresh(){
        if(status==null)return;
        long now=SystemClock.elapsedRealtime();
        boolean active=ChatSignals.SESSION.active(now);
        status.setText(!ChatSignals.connected?"Not connected":active?"Session active, expires automatically":"Connected, session off");
        java.util.List<SignalSession.Chat> chats=ChatSignals.SESSION.snapshot(now);
        StringBuilder key=new StringBuilder().append(active);
        for(SignalSession.Chat c:chats)key.append('|').append(c.id).append(':').append(c.label).append(':').append(c.count).append(':').append(c.selected);
        if(rendered.equals(key.toString()))return;rendered=key.toString();signals.removeAllViews();
        if(chats.isEmpty()){text(signals,active?"No supported conversation signals yet.":"Start a session to see supported conversation labels.",13,MUTED);return;}
        text(signals,"Choose only conversations you have permission to process.",13,MUTED);
        for(SignalSession.Chat c:chats){
            text(signals,c.label+" · "+(c.selected?c.count+" notification events":"Not selected"),14,INK);
            button(signals,c.selected?"Remove selection":"Select chat",()->{ChatSignals.SESSION.select(c.id,!c.selected,SystemClock.elapsedRealtime());rendered="";refresh();});
        }
    }
    private GradientDrawable rounded(int color,int radius,int stroke){
        GradientDrawable shape=new GradientDrawable();shape.setColor(color);shape.setCornerRadius(dp(radius));
        if(stroke!=0)shape.setStroke(dp(1),stroke);return shape;
    }
    private void welcomeHero(){
        LinearLayout hero=new LinearLayout(this);hero.setOrientation(LinearLayout.HORIZONTAL);hero.setGravity(android.view.Gravity.CENTER_VERTICAL);hero.setPadding(dp(14),dp(12),dp(6),dp(12));
        GradientDrawable gradient=new GradientDrawable(GradientDrawable.Orientation.TL_BR,new int[]{SOFT,HERO_END});gradient.setCornerRadius(dp(26));gradient.setStroke(dp(1),BORDER);hero.setBackground(gradient);
        LinearLayout.LayoutParams outer=new LinearLayout.LayoutParams(-1,-2);outer.topMargin=dp(8);root.addView(hero,outer);
        LinearLayout copy=new LinearLayout(this);copy.setOrientation(LinearLayout.VERTICAL);hero.addView(copy,new LinearLayout.LayoutParams(0,-2,1));
        heading(copy,"Stay in the loop",21);
        text(copy,"Choose a conversation period, review what you share and find your context.",14,INK);
        TextView badge=text(copy,"Local preview 0.1.14",12,PURPLE);badge.setBackground(rounded(CARD,18,0));badge.setPadding(dp(10),dp(5),dp(10),dp(5));
        android.widget.ImageView art=new android.widget.ImageView(this);art.setImageResource(R.drawable.hero_girl);art.setScaleType(android.widget.ImageView.ScaleType.FIT_CENTER);art.setImportantForAccessibility(android.view.View.IMPORTANT_FOR_ACCESSIBILITY_NO);
        hero.addView(art,new LinearLayout.LayoutParams(dp(116),dp(134)));
    }
    private void stage(LinearLayout parent,String number,String value,boolean success){
        TextView pill=text(parent,number+"  •  "+value,14,success?MINT_INK:PURPLE);
        pill.setTypeface(Typeface.DEFAULT,Typeface.BOLD);pill.setBackground(rounded(success?MINT:SOFT,20,0));pill.setPadding(dp(12),dp(8),dp(12),dp(8));
    }
    private TextView note(LinearLayout parent,String value,boolean success){
        TextView t=text(parent,value,14,success?MINT_INK:INK);
        t.setBackground(rounded(success?MINT:SOFT,16,0));t.setPadding(dp(12),dp(12),dp(12),dp(12));
        LinearLayout.LayoutParams lp=(LinearLayout.LayoutParams)t.getLayoutParams();lp.topMargin=dp(4);lp.bottomMargin=dp(8);t.setLayoutParams(lp);return t;
    }
    private void styleConsent(LinearLayout parent,CheckBox box){
        box.setTextColor(INK);box.setTextSize(14);box.setMinimumHeight(dp(48));box.setPadding(dp(4),dp(8),dp(4),dp(8));parent.addView(box,new LinearLayout.LayoutParams(-1,-2));
    }
    private void styleInput(LinearLayout parent,android.widget.EditText field){
        field.setTextColor(INK);field.setHintTextColor(MUTED);field.setTextSize(14);field.setMinHeight(dp(48));field.setPadding(dp(12),dp(10),dp(12),dp(10));
        field.setBackground(rounded(BG,14,BORDER));LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(-1,-2);lp.topMargin=dp(8);lp.bottomMargin=dp(8);parent.addView(field,lp);
    }
    private LinearLayout panel(){
        LinearLayout p=new LinearLayout(this);p.setOrientation(LinearLayout.VERTICAL);p.setPadding(dp(16),dp(16),dp(16),dp(16));p.setBackground(rounded(CARD,24,BORDER));
        LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(-1,-2);lp.topMargin=dp(14);root.addView(p,lp);return p;
    }
    private TextView text(LinearLayout parent,String value,int size,int color){
        TextView t=new TextView(this);t.setText(value);t.setTextSize(size);t.setTextColor(color);t.setPadding(0,dp(4),0,dp(8));t.setLineSpacing(dp(2),1f);parent.addView(t,new LinearLayout.LayoutParams(-1,-2));return t;
    }
    private void heading(LinearLayout parent,String value,int size){TextView h=text(parent,value,size,PURPLE);h.setTypeface(Typeface.DEFAULT,Typeface.BOLD);h.setAccessibilityHeading(true);}
    private Button button(LinearLayout parent,String label,Runnable action){
        Button b=new Button(this);b.setText(label);b.setTextSize(14);b.setAllCaps(false);b.setMinHeight(dp(48));b.setMinimumHeight(dp(48));b.setPadding(dp(14),dp(10),dp(14),dp(10));b.setTypeface(Typeface.DEFAULT,Typeface.BOLD);
        boolean green=label.equals("Continue to WhatsApp"),primary=label.equals("Review selected period")||label.equals("Import conversation")||label.equals("Find context");
        int fill=green?(darkMode?0xffa8e6c0:0xff117b47):primary?PURPLE:SOFT;
        b.setTextColor(green?(darkMode?0xff143524:0xffffffff):primary?PRIMARY_TEXT:PURPLE);
        b.setBackgroundTintList(null);
        GradientDrawable base=rounded(fill,24,green||primary?0:BORDER);
        b.setBackground(new android.graphics.drawable.RippleDrawable(android.content.res.ColorStateList.valueOf(0x22888888),base,null));
        b.setOnClickListener(v->action.run());LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(-1,-2);lp.topMargin=dp(6);parent.addView(b,lp);return b;
    }
}
