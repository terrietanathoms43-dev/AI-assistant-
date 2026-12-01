package com.contextbridge.companion;

import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.widget.CheckBox;
import android.widget.Spinner;
import android.widget.ArrayAdapter;
import android.app.DatePickerDialog;
import android.app.TimePickerDialog;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.io.InputStream;
import java.io.ByteArrayOutputStream;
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
    private int historyGeneration;
    private static final int SAVE_HISTORY=41;
    private String reviewedHistory="";
    private String pendingSave="";
    private TextView saveStatus;
    private final DateTimeFormatter dateFormat=DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");
    private String rendered="";
    private static final int PURPLE=0xff7356b2, INK=0xff26223a, MUTED=0xff625b73, BG=0xfff6f3fb;
    private final Runnable ticker=new Runnable() {
        @Override public void run(){refresh();handler.postDelayed(this,1000);}
    };
    private int dp(int v){return Math.round(v*getResources().getDisplayMetrics().density);}
    @Override public void onCreate(Bundle state){
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        ScrollView scroll=new ScrollView(this);scroll.setFillViewport(true);scroll.setBackgroundColor(BG);
        root=new LinearLayout(this);root.setOrientation(LinearLayout.VERTICAL);root.setPadding(dp(20),dp(20),dp(20),dp(24));
        scroll.addView(root);setContentView(scroll);
        root.setOnApplyWindowInsetsListener((v,insets)->{
            if(android.os.Build.VERSION.SDK_INT>=30){
                android.graphics.Insets bars=insets.getInsets(WindowInsets.Type.systemBars());
                v.setPadding(dp(20)+bars.left,dp(20)+bars.top,dp(20)+bars.right,dp(24)+bars.bottom);
            }
            return insets;
        });
        heading(root,"ContextBridge",28);text(root,"Your chat companion · Local only",14,MUTED);
        LinearLayout access=panel();
        heading(access,"Live chat signals",20);
        text(access,"Optional notification access is broad Android permission. ContextBridge ignores other apps and does not read message bodies. Only conversations you select are counted during a 15-minute session. A signal is not a message or full synchronization.",14,MUTED);
        status=text(access,"Checking connection…",14,INK);
        button(access,"Open Android notification settings",()->{
            try{startActivity(new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS));}
            catch(Exception e){status.setText("Notification settings are unavailable on this device.");}
        });
        button(access,"Start 15-minute session",()->{
            if(!ChatSignals.connected){status.setText("Android notification access is not connected.");return;}
            ChatSignals.SESSION.start(SystemClock.elapsedRealtime());rendered="";refresh();
        });
        button(access,"Stop and clear session",()->{ChatSignals.SESSION.clear();rendered="";refresh();});
        signals=new LinearLayout(this);signals.setOrientation(LinearLayout.VERTICAL);access.addView(signals);
        share=panel();heading(share,"Share an excerpt",20);
        text(share,"Share a fictional or redacted, permission-based text excerpt through Android's Share menu. Review before copying it into Chats. No text is sent automatically.",14,MUTED);
        preview=text(share,"No text shared.",15,INK);preview.setTextIsSelectable(true);
        button(share,"Copy reviewed excerpt",()->{
            if(pending.isEmpty())return;
            ClipboardManager clipboard=(ClipboardManager)getSystemService(CLIPBOARD_SERVICE);
            ClipData data=ClipData.newPlainText("ContextBridge excerpt",pending);
            if(android.os.Build.VERSION.SDK_INT>=33){PersistableBundle extra=new PersistableBundle();extra.putBoolean("android.content.extra.IS_SENSITIVE",true);data.getDescription().setExtras(extra);}
            clipboard.setPrimaryClip(data);pending="";preview.setText("Copied. Paste only into your chosen destination.");
        });
        button(share,"Discard excerpt",()->{pending="";preview.setText("No text shared.");});
        history=panel();heading(history,"Import chat history",20);text(history,"Share a text export from WhatsApp to ContextBridge. Choose a date range and review the local result. No messages are uploaded.",14,MUTED);
        receive(getIntent());refresh();
    }
    @Override protected void onNewIntent(Intent intent){super.onNewIntent(intent);setIntent(intent);receive(intent);}
    private void receive(Intent intent){
        if(intent==null||!Intent.ACTION_SEND.equals(intent.getAction())||!"text/plain".equals(intent.getType()))return;
        Uri shared=intent.getParcelableExtra(Intent.EXTRA_STREAM);
        intent.removeExtra(Intent.EXTRA_STREAM);
        if(shared!=null&&"content".equals(shared.getScheme())){showHistory(shared);return;}
        CharSequence value=intent.getCharSequenceExtra(Intent.EXTRA_TEXT);
        intent.removeExtra(Intent.EXTRA_TEXT);
        if(value==null||value.length()==0||value.length()>2000){pending="";preview.setText("Choose a short text excerpt of up to 2,000 characters.");return;}
        pending=value.toString();preview.setText(pending);
    }
    @Override protected void onResume(){super.onResume();refresh();handler.removeCallbacks(ticker);handler.post(ticker);}
    @Override protected void onPause(){handler.removeCallbacks(ticker);super.onPause();}
    @Override protected void onDestroy(){handler.removeCallbacks(ticker);pending="";historyGeneration++;historyUri=null;reviewedHistory="";pendingSave="";super.onDestroy();}
    private void showHistory(Uri uri){
        historyUri=uri;historyGeneration++;reviewedHistory="";pendingSave="";saveStatus=null;history.removeAllViews();
        heading(history,"Review shared chat export",20);
        text(history,"Only use a fictional or permission-based, redacted chat. Choose the date format shown in the export, and the start and end times.",14,MUTED);
        CheckBox consent=new CheckBox(this);consent.setText("I have permission to process this shared text.");history.addView(consent);consent.setOnCheckedChangeListener((v,checked)->{historyGeneration++;reviewedHistory="";});
        text(history,"Export date order",13,MUTED);
        Spinner order=new Spinner(this);order.setAdapter(new ArrayAdapter<>(this,android.R.layout.simple_spinner_dropdown_item,new String[]{"DMY","MDY","YMD"}));history.addView(order);
        order.setOnItemSelectedListener(new android.widget.AdapterView.OnItemSelectedListener(){public void onItemSelected(android.widget.AdapterView<?> p,android.view.View v,int pos,long id){historyGeneration++;reviewedHistory="";}public void onNothingSelected(android.widget.AdapterView<?> p){historyGeneration++;reviewedHistory="";}});
        LocalDateTime[] range={LocalDateTime.now().minusDays(7).withSecond(0).withNano(0),LocalDateTime.now().withSecond(0).withNano(0)};
        TextView from=text(history,"From: "+dateFormat.format(range[0]),14,INK);button(history,"Choose start date and time",()->pickTime(range[0],d->{historyGeneration++;reviewedHistory="";range[0]=d;from.setText("From: "+dateFormat.format(d));}));
        TextView to=text(history,"To: "+dateFormat.format(range[1]),14,INK);button(history,"Choose end date and time",()->pickTime(range[1],d->{historyGeneration++;reviewedHistory="";range[1]=d;to.setText("To: "+dateFormat.format(d));}));
        TextView result=text(history,"No messages loaded.",14,INK);result.setTextIsSelectable(true);
        button(history,"Review selected date range",()->{
            if(!consent.isChecked()){result.setText("Confirm permission first.");return;}
            if(range[0].isAfter(range[1])){result.setText("Start must be before or equal to end.");return;}
            Uri selected=historyUri;if(selected==null){result.setText("Share an export again.");return;}
            final int generation=++historyGeneration;final String format=order.getSelectedItem().toString();final LocalDateTime start=range[0],end=range[1];
            reviewedHistory="";result.setText("Reading locally…");
            new Thread(()->{
                try(InputStream input=getContentResolver().openInputStream(selected);ByteArrayOutputStream bytes=new ByteArrayOutputStream()){
                    if(input==null)throw new java.io.IOException();
                    byte[] buffer=new byte[4096];int count;
                    while((count=input.read(buffer))!=-1){if(bytes.size()+count>ExportRange.LIMIT)throw new java.io.IOException();bytes.write(buffer,0,count);}
                    ExportRange.Result filtered=ExportRange.filter(new String(bytes.toByteArray(),StandardCharsets.UTF_8),format,start,end);
                    runOnUiThread(()->{if(generation!=historyGeneration||isFinishing()||isDestroyed())return;reviewedHistory=String.join("\n",filtered.rows);result.setText(filtered.rows.size()+" matching messages · "+filtered.outside+" outside range · "+filtered.skipped+" skipped"+(filtered.limited?" · first 100 shown":"")+"\n\n"+String.join("\n\n",filtered.rows));});
                }catch(Exception e){runOnUiThread(()->{if(generation==historyGeneration&&!isFinishing()&&!isDestroyed())result.setText("Unable to read the text export. Use a text file under 128 KB.");});}
            }).start();
        });
        saveStatus=text(history,"",13,MUTED);
        button(history,"Save reviewed text for web import",()->{
            if(!consent.isChecked()||reviewedHistory.isEmpty()){saveStatus.setText("Review a permitted date range first.");return;}
            if(reviewedHistory.getBytes(StandardCharsets.UTF_8).length>ExportRange.LIMIT){saveStatus.setText("Choose a smaller range.");return;}
            pendingSave=reviewedHistory;
            Intent create=new Intent(Intent.ACTION_CREATE_DOCUMENT);create.addCategory(Intent.CATEGORY_OPENABLE);create.setType("text/plain");
            create.putExtra(Intent.EXTRA_TITLE,"ContextBridge-reviewed.txt");
            try{startActivityForResult(create,SAVE_HISTORY);}catch(Exception e){pendingSave="";saveStatus.setText("File picker unavailable.");}
        });
        text(history,"Save only to a location you trust. The file is not encrypted by ContextBridge. Open Chats in the web app to import the saved text, then delete the temporary file when no longer needed.",13,MUTED);
        button(history,"Discard shared chat",()->{historyGeneration++;historyUri=null;reviewedHistory="";pendingSave="";saveStatus=null;history.removeAllViews();heading(history,"Import chat history",20);text(history,"Share another text export when ready.",14,MUTED);});
    }
    @Override protected void onActivityResult(int request,int result,Intent data){
        super.onActivityResult(request,result,data);
        if(request!=SAVE_HISTORY)return;
        String content=pendingSave;pendingSave="";
        if(result!=RESULT_OK||data==null||data.getData()==null||content.isEmpty())return;
        Uri destination=data.getData();if(!"content".equals(destination.getScheme()))return;
        try(java.io.OutputStream out=getContentResolver().openOutputStream(destination,"wt")){
            if(out==null)throw new java.io.IOException();
            out.write(content.getBytes(StandardCharsets.UTF_8));
            if(saveStatus!=null)saveStatus.setText("Saved. Import this file in ContextBridge Chats.");
        }catch(Exception e){if(saveStatus!=null)saveStatus.setText("Unable to save the file.");}
    }
    private void pickTime(LocalDateTime current,java.util.function.Consumer<LocalDateTime> done){
        new DatePickerDialog(this,(v,y,m,d)->new TimePickerDialog(this,(t,h,min)->done.accept(LocalDateTime.of(y,m+1,d,h,min)),current.getHour(),current.getMinute(),false).show(),current.getYear(),current.getMonthValue()-1,current.getDayOfMonth()).show();
    }
    private void refresh(){
        if(status==null)return;
        long now=SystemClock.elapsedRealtime();
        boolean active=ChatSignals.SESSION.active(now);
        status.setText(!ChatSignals.connected?"Not connected":active?"Session active · expires automatically":"Connected · session off");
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
    private LinearLayout panel(){LinearLayout p=new LinearLayout(this);p.setOrientation(LinearLayout.VERTICAL);p.setPadding(dp(16),dp(16),dp(16),dp(16));GradientDrawable shape=new GradientDrawable();shape.setColor(Color.WHITE);shape.setCornerRadius(dp(12));shape.setStroke(dp(1),0xffe2dced);p.setBackground(shape);LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(-1,-2);lp.topMargin=dp(16);root.addView(p,lp);return p;}
    private TextView text(LinearLayout parent,String value,int size,int color){TextView t=new TextView(this);t.setText(value);t.setTextSize(size);t.setTextColor(color);t.setPadding(0,dp(4),0,dp(8));parent.addView(t);return t;}
    private void heading(LinearLayout parent,String value,int size){text(parent,value,size,INK).setTypeface(Typeface.DEFAULT,Typeface.BOLD);}
    private void button(LinearLayout parent,String label,Runnable action){Button b=new Button(this);b.setText(label);b.setTextColor(PURPLE);b.setAllCaps(false);b.setMinHeight(dp(48));b.setOnClickListener(v->action.run());parent.addView(b,new LinearLayout.LayoutParams(-1,-2));}
}
