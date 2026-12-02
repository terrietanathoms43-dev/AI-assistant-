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
    private int historyGeneration;
    private LocalDateTime plannedStart=LocalDateTime.now().minusDays(7).withSecond(0).withNano(0);
    private LocalDateTime plannedEnd=LocalDateTime.now().withSecond(0).withNano(0);
    private String plannedOrder="DMY";
    private final java.util.List<String> importedRows=new java.util.ArrayList<>();
    private String importedLabel="";
    private LinearLayout importedPanel;
    private boolean awaitingShare=false;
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
        final String label;
        RetainedImport(java.util.List<String> rows,String label){this.rows=new java.util.ArrayList<>(rows);this.label=label;}
    }
    @Override public Object onRetainNonConfigurationInstance(){return new RetainedImport(importedRows,importedLabel);}
    private int dp(int v){return Math.round(v*getResources().getDisplayMetrics().density);}
    @Override public void onCreate(Bundle state){
        super.onCreate(state);
        Object retained=getLastNonConfigurationInstance();
        if(retained instanceof RetainedImport){RetainedImport previous=(RetainedImport)retained;importedRows.addAll(previous.rows);importedLabel=previous.label;}
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        if(applyLaunchTheme(getIntent()))return;
        PURPLE=getColor(R.color.bubbli_primary);INK=getColor(R.color.bubbli_ink);MUTED=getColor(R.color.bubbli_muted);BG=getColor(R.color.bubbli_background);CARD=getColor(R.color.bubbli_card);BORDER=getColor(R.color.bubbli_border);
        darkMode=(getResources().getConfiguration().uiMode&Configuration.UI_MODE_NIGHT_MASK)==Configuration.UI_MODE_NIGHT_YES;
        SOFT=darkMode?0xff39284e:0xffeee2fd; HERO_END=darkMode?0xff3c2a58:0xffe5d2fa;
        MINT=darkMode?0xff243e35:0xffdff5e8; MINT_INK=darkMode?0xffa8e6c0:0xff17653d; PRIMARY_TEXT=darkMode?0xff28183b:0xffffffff;
        scroll=new ScrollView(this);scroll.setFillViewport(true);scroll.setBackground(new BubbliPaper(getResources().getDisplayMetrics().density,BG,getColor(R.color.bubbli_doodle)));
        root=new LinearLayout(this);root.setOrientation(LinearLayout.VERTICAL);root.setPadding(dp(16),dp(16),dp(16),dp(24));
        scroll.addView(root);setContentView(scroll);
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
        if(state!=null){
            try{plannedStart=LocalDateTime.parse(state.getString("start"));plannedEnd=LocalDateTime.parse(state.getString("end"));plannedOrder=state.getString("order","DMY");awaitingShare=state.getBoolean("awaiting");}catch(RuntimeException ignored){awaitingShare=false;}
        }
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
        receive(getIntent());refresh();
    }
    @Override protected void onNewIntent(Intent intent){super.onNewIntent(intent);setIntent(intent);if(!applyLaunchTheme(intent))receive(intent);}
    private void receive(Intent intent){
        if(intent==null)return;
        if(Intent.ACTION_VIEW.equals(intent.getAction())){
            if(importLink(intent)){
                awaitingShare=false;showImportStart();
                // A browser link opens the import form only; it cannot grant access or trigger retrieval.
            }
            return;
        }
        boolean single=Intent.ACTION_SEND.equals(intent.getAction());
        boolean multiple=Intent.ACTION_SEND_MULTIPLE.equals(intent.getAction());
        String mime=intent.getType();
        if(!single&&!multiple)return;
        if(mime==null||!(mime.startsWith("text/")||"application/zip".equals(mime)||"application/x-zip-compressed".equals(mime)||"application/octet-stream".equals(mime)||"application/x-zip".equals(mime)||"application/x-compressed".equals(mime))){
            showImportStart();text(history,"Unsupported shared document type. Share one text conversation without media.",14,MUTED);return;
        }
        // Accept only one explicitly shared text document. Never open other apps' storage.
        Uri shared=null;
        try{
            if(single){
                Object value=intent.getExtras()==null?null:intent.getExtras().get(Intent.EXTRA_STREAM);
                if(value instanceof Uri)shared=(Uri)value;
                else if(value instanceof java.util.ArrayList){java.util.ArrayList<?> files=(java.util.ArrayList<?>)value;if(files.size()==1&&files.get(0) instanceof Uri)shared=(Uri)files.get(0);else{showImportStart();text(history,"Share one conversation without media.",14,MUTED);return;}}
            }else{
                java.util.ArrayList<Uri> files=intent.getParcelableArrayListExtra(Intent.EXTRA_STREAM);
                if(files!=null&&files.size()==1)shared=files.get(0);
                else if(files!=null&&!files.isEmpty()){showImportStart();text(history,"Share one conversation without media.",14,MUTED);return;}
            }
            if(intent.getClipData()!=null&&intent.getClipData().getItemCount()>1){showImportStart();text(history,"Share one conversation without media.",14,MUTED);return;}
            if(shared==null&&intent.getClipData()!=null&&intent.getClipData().getItemCount()==1)shared=intent.getClipData().getItemAt(0).getUri();
        }catch(RuntimeException invalid){showImportStart();text(history,"Unable to receive this shared text. Try sharing one conversation without media.",14,MUTED);return;}
        intent.removeExtra(Intent.EXTRA_STREAM);

        if(shared!=null){
            if("content".equals(shared.getScheme())){showHistory(shared,null);return;}
            showImportStart();text(history,"This shared document is not supported.",14,MUTED);return;
        }
        CharSequence value=intent.getCharSequenceExtra(Intent.EXTRA_TEXT);
        if(value==null&&intent.getClipData()!=null&&intent.getClipData().getItemCount()==1)value=intent.getClipData().getItemAt(0).getText();
        intent.removeExtra(Intent.EXTRA_TEXT);
        if(value!=null&&value.length()>0&&value.length()<=SharedExport.LIMIT&&mime.startsWith("text/")&&(awaitingShare||value.toString().matches("(?s).*\\d{1,4}[/.-]\\d{1,2}[/.-]\\d{1,4}.*"))){showHistory(null,value.toString());return;}
        if(value==null||value.length()==0||value.length()>2000){pending="";showImportStart();text(history,"No supported chat text received. Share a text-only conversation.",14,MUTED);return;}
        pending=value.toString();preview.setText(pending);scroll.post(()->scroll.smoothScrollTo(0,share.getTop()));
    }
    @Override protected void onResume(){super.onResume();refresh();handler.removeCallbacks(ticker);handler.post(ticker);}
    @Override protected void onPause(){handler.removeCallbacks(ticker);super.onPause();}
    @Override protected void onDestroy(){handler.removeCallbacks(ticker);pending="";historyGeneration++;historyUri=null;sharedText=null;importedRows.clear();importedLabel="";super.onDestroy();}
    @Override protected void onSaveInstanceState(Bundle state){
        super.onSaveInstanceState(state);
        // Only the requested range, never conversation content or identifiers.
        state.putString("start",plannedStart.toString());state.putString("end",plannedEnd.toString());
        state.putString("order",plannedOrder);state.putBoolean("awaiting",awaitingShare);
    }
    private void showImportStart(){
        historyGeneration++;historyUri=null;sharedText=null;history.removeAllViews();
        stage(history,"1 of 3","Choose your dates",false);
        heading(history,"Import from WhatsApp",20);
        text(history,"Choose the dates first. WhatsApp must explicitly share the intended conversation before Bubbli can read it. No file saving or browsing is required.",14,MUTED);
        note(history,"In WhatsApp: open the intended chat → More options → More → Export chat → Without media → Bubbli. Opening a chat alone does not share its history.",false);
        TextView from=note(history,"From: "+dateFormat.format(plannedStart),false);
        button(history,"Start date and time",()->pickTime(plannedStart,d->{plannedStart=d;from.setText("From: "+dateFormat.format(d));}));
        TextView to=note(history,"To: "+dateFormat.format(plannedEnd),false);
        button(history,"End date and time",()->pickTime(plannedEnd,d->{plannedEnd=d;to.setText("To: "+dateFormat.format(d));}));
        text(history,"Export date format",13,MUTED);
        Spinner order=new Spinner(this);String[] formats={"DMY","MDY","YMD"};
        order.setAdapter(new ArrayAdapter<>(this,android.R.layout.simple_spinner_dropdown_item,formats));order.setMinimumHeight(dp(48));history.addView(order);
        order.setSelection(plannedOrder.equals("MDY")?1:plannedOrder.equals("YMD")?2:0);
        CheckBox consent=new CheckBox(this);consent.setText("I have permission to share the conversation and will use fictional or redacted text.");styleConsent(history,consent);
        TextView feedback=text(history,awaitingShare?"Waiting for WhatsApp to share a conversation. No history has been received.":"",13,MUTED);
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
                    awaitingShare=true;
                    feedback.setText("Waiting for the shared conversation. No history has been received.");
                    try{startActivity(launch);}catch(Exception e){awaitingShare=false;feedback.setText("Unable to open WhatsApp.");}
                }).show();
        });
        button(history,"Cancel import",()->{awaitingShare=false;showImportStart();});
    }
    private void showHistory(Uri uri,String inline){
        historyUri=uri;sharedText=inline;historyGeneration++;history.removeAllViews();
        final boolean requested=awaitingShare;awaitingShare=false;
        stage(history,"2 of 3","Review the conversation",false);
        heading(history,"Conversation received",20);
        scroll.post(()->scroll.smoothScrollTo(0,history.getTop()));
        text(history,"Bubbli received the shared document. Confirm permission, review the messages, then import the selected period. Nothing is uploaded.",14,MUTED);
        if(!requested)text(history,"No pending import request; review the selected dates before reading.",13,MUTED);
        TextView dates=note(history,"From: "+dateFormat.format(plannedStart)+"\nTo: "+dateFormat.format(plannedEnd),false);
        Spinner formatPicker=new Spinner(this);formatPicker.setAdapter(new ArrayAdapter<>(this,android.R.layout.simple_spinner_dropdown_item,new String[]{"DMY","MDY","YMD"}));formatPicker.setMinimumHeight(dp(48));history.addView(formatPicker);formatPicker.setSelection(plannedOrder.equals("MDY")?1:plannedOrder.equals("YMD")?2:0);
        CheckBox consent=new CheckBox(this);consent.setText("This is the intended fictional or permission-based redacted conversation.");styleConsent(history,consent);
        android.widget.EditText name=new android.widget.EditText(this);name.setSingleLine(true);name.setHint("Saved contact or group name");name.setFilters(new android.text.InputFilter[]{new android.text.InputFilter.LengthFilter(80)});styleInput(history,name);
        final java.util.List<String> reviewed=new java.util.ArrayList<>();
        TextView result=note(history,"Ready for local preview.",false);result.setTextIsSelectable(true);
        Runnable invalidate=()->{historyGeneration++;reviewed.clear();result.setText("Review the selected range again.");};
        consent.setOnCheckedChangeListener((v,checked)->{invalidate.run();if(!checked&&historyUri!=null)sharedText=null;});
        formatPicker.setOnItemSelectedListener(new android.widget.AdapterView.OnItemSelectedListener(){public void onItemSelected(android.widget.AdapterView<?> p,android.view.View v,int pos,long id){invalidate.run();}public void onNothingSelected(android.widget.AdapterView<?> p){invalidate.run();}});
        button(history,"Adjust start",()->pickTime(plannedStart,d->{plannedStart=d;dates.setText("From: "+dateFormat.format(plannedStart)+"\nTo: "+dateFormat.format(plannedEnd));invalidate.run();}));
        button(history,"Adjust end",()->pickTime(plannedEnd,d->{plannedEnd=d;dates.setText("From: "+dateFormat.format(plannedStart)+"\nTo: "+dateFormat.format(plannedEnd));invalidate.run();}));
        button(history,"Review selected period",()->{
            if(!consent.isChecked()){result.setText("Confirm permission first.");return;}
            if(plannedStart.isAfter(plannedEnd)){result.setText("The selected range is invalid. Start a new import.");return;}
            Uri selected=historyUri;String inlineText=sharedText;if(selected==null&&inlineText==null){result.setText("No shared content. Start another import.");return;}
            final int generation=++historyGeneration;final String format=formatPicker.getSelectedItem().toString();final LocalDateTime start=plannedStart,end=plannedEnd;
            reviewed.clear();result.setText("Reading locally…");
            new Thread(()->{
                try{
                    String raw;
                    if(inlineText!=null){try(InputStream input=new java.io.ByteArrayInputStream(inlineText.getBytes(StandardCharsets.UTF_8))){raw=SharedExport.read(input);}}
                    else{try(InputStream input=getContentResolver().openInputStream(selected)){raw=SharedExport.read(input);}}
                    String suggestion="";
                    if(selected!=null){
                        try(android.database.Cursor cursor=getContentResolver().query(selected,new String[]{android.provider.OpenableColumns.DISPLAY_NAME},null,null,null)){
                            if(cursor!=null&&cursor.moveToFirst()){
                                String display=cursor.getString(0);
                                if(display!=null)suggestion=display.replaceFirst("(?i)\\.(txt|zip)$","").replaceFirst("(?i)^WhatsApp Chat(?: with)?\\s*","").trim();
                            }
                        }catch(RuntimeException ignored){}
                    }
                    final String suggestedLabel=suggestion.substring(0,Math.min(80,suggestion.length()));
                    ExportRange.Result filtered=ExportRange.filter(raw,format,start,end);
                    runOnUiThread(()->{if(generation!=historyGeneration||isFinishing()||isDestroyed()||!consent.isChecked())return;sharedText=raw;if(name.getText().toString().trim().isEmpty()&&!suggestedLabel.isEmpty())name.setText(suggestedLabel);reviewed.addAll(filtered.rows);String hint=filtered.rows.isEmpty()?(filtered.outside>0?"\nNo messages in this date range. Adjust dates.":"\nNo recognized messages. Check the date format and export type."):"";result.setText(filtered.rows.size()+" matching messages · "+filtered.outside+" outside range · "+filtered.skipped+" skipped"+(filtered.limited?" · first 100 shown":"")+hint+"\n\n"+String.join("\n\n",filtered.rows));});
                }catch(SecurityException e){runOnUiThread(()->{if(generation==historyGeneration&&!isFinishing()&&!isDestroyed())result.setText("Android did not grant access to this shared document. Share it again directly from WhatsApp.");});}
                catch(Exception e){final String message=e instanceof java.io.IOException&&e.getMessage()!=null&&e.getMessage().startsWith("Shared export exceeds")?"Shared export exceeds 2 MB.":"Unable to read shared text. Use one UTF-8 text export without media.";runOnUiThread(()->{if(generation==historyGeneration&&!isFinishing()&&!isDestroyed())result.setText(message);});}
            }).start();
        });
        button(history,"Import reviewed messages",()->{
            String label=name.getText().toString().trim();
            if(!consent.isChecked()||reviewed.isEmpty()||label.isEmpty()){result.setText("Review the intended range and enter the saved chat name first.");return;}
            importedRows.clear();importedRows.addAll(reviewed);importedLabel=label;
            reviewed.clear();historyGeneration++;historyUri=null;sharedText=null;
            showImportStart();showImported();scroll.post(()->scroll.smoothScrollTo(0,importedPanel.getTop()));
        });
        button(history,"Discard shared chat",()->{reviewed.clear();awaitingShare=false;showImportStart();});
    }
    private void showImported(){
        importedPanel.removeAllViews();heading(importedPanel,"Imported conversation",20);
        if(importedRows.isEmpty()){text(importedPanel,"No local conversation imported.",14,MUTED);return;}
        stage(importedPanel,"3 of 3","Import successful",true);
        text(importedPanel,importedLabel+", "+importedRows.size()+" messages. Local session only.",14,INK);
        android.widget.EditText query=new android.widget.EditText(this);query.setSingleLine(true);query.setHint("Search imported conversation");styleInput(importedPanel,query);
        TextView rows=note(importedPanel,String.join("\n\n",importedRows),false);rows.setTextIsSelectable(true);
        button(importedPanel,"Find context",()->{
            String q=query.getText().toString().trim().toLowerCase(java.util.Locale.ROOT);
            java.util.List<String> matches=new java.util.ArrayList<>();
            for(String row:importedRows)if(q.isEmpty()||row.toLowerCase(java.util.Locale.ROOT).contains(q))matches.add(row);
            rows.setText(matches.isEmpty()?"No matching messages.":String.join("\n\n",matches));
        });
        button(importedPanel,"Remove imported conversation",()->{importedRows.clear();importedLabel="";showImported();});
        text(importedPanel,"This history stays in this Android session. It is not sent to the web dashboard or an external agent.",13,MUTED);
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
        TextView badge=text(copy,"Local preview 0.1.5",12,PURPLE);badge.setBackground(rounded(CARD,18,0));badge.setPadding(dp(10),dp(5),dp(10),dp(5));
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
    private void button(LinearLayout parent,String label,Runnable action){
        Button b=new Button(this);b.setText(label);b.setTextSize(14);b.setAllCaps(false);b.setMinHeight(dp(48));b.setMinimumHeight(dp(48));b.setPadding(dp(14),dp(10),dp(14),dp(10));b.setTypeface(Typeface.DEFAULT,Typeface.BOLD);
        boolean green=label.equals("Continue to WhatsApp"),primary=label.equals("Review selected period")||label.equals("Import reviewed messages")||label.equals("Find context");
        int fill=green?(darkMode?0xffa8e6c0:0xff117b47):primary?PURPLE:SOFT;
        b.setTextColor(green?(darkMode?0xff143524:0xffffffff):primary?PRIMARY_TEXT:PURPLE);
        b.setBackgroundTintList(null);
        GradientDrawable base=rounded(fill,24,green||primary?0:BORDER);
        b.setBackground(new android.graphics.drawable.RippleDrawable(android.content.res.ColorStateList.valueOf(0x22888888),base,null));
        b.setOnClickListener(v->action.run());LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(-1,-2);lp.topMargin=dp(6);parent.addView(b,lp);
    }
}
