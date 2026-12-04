package com.contextbridge.companion;
import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.res.Configuration;
import android.net.Uri;
import android.os.Bundle;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.view.WindowManager;
import android.widget.*;

public final class MainActivity extends Activity {
    private static final int PICK_BACKUP=1402;
    private static final String THEME_PREFS="bubbli_appearance", THEME_KEY="theme";
    private LinearLayout root;
    private ScrollView scroll;
    private FrameLayout host;
    private WebWorkspace webWorkspace;
    private UpdateGate updateGate;
    private Intent deferredIntent;
    private String reviewedBackupBatch;
    private boolean autoTransfer;
    private String autoRefreshFingerprint;
    private boolean automaticAttempted;
    private TextView backupStatus;
    private Button retryTransfer,discardTransfer;
    private int PURPLE,INK,MUTED,BG,CARD,BORDER,SOFT,HERO_END,PRIMARY_TEXT;
    private String appliedTheme="system";
    @Override protected void attachBaseContext(Context base){
        String theme=base.getSharedPreferences(THEME_PREFS,MODE_PRIVATE).getString(THEME_KEY,"system");
        appliedTheme="light".equals(theme)||"dark".equals(theme)?theme:"system";
        if("system".equals(appliedTheme)){super.attachBaseContext(base);return;}
        Configuration config=new Configuration(base.getResources().getConfiguration());
        config.uiMode=(config.uiMode&~Configuration.UI_MODE_NIGHT_MASK)|("dark".equals(appliedTheme)?Configuration.UI_MODE_NIGHT_YES:Configuration.UI_MODE_NIGHT_NO);
        super.attachBaseContext(base.createConfigurationContext(config));
    }
    private static boolean backupLink(Intent intent){
        if(intent==null||!Intent.ACTION_VIEW.equals(intent.getAction()))return false;
        Uri uri=intent.getData();
        if(uri==null||!"contextbridge".equals(uri.getScheme())||!"backup-import".equals(uri.getHost())||!"/".equals(uri.getPath())||uri.getFragment()!=null||uri.getUserInfo()!=null||uri.getPort()!=-1)return false;
        String q=uri.getEncodedQuery();return q==null||"theme=light".equals(q)||"theme=dark".equals(q)||"theme=system".equals(q);
    }
    private boolean applyTheme(Intent intent){
        if(!backupLink(intent))return false;
        String theme=intent.getData().getQueryParameter("theme");
        if(theme==null||theme.equals(appliedTheme))return false;
        getSharedPreferences(THEME_PREFS,MODE_PRIVATE).edit().putString(THEME_KEY,theme).apply();recreate();return true;
    }
    private int dp(int v){return Math.round(v*getResources().getDisplayMetrics().density);}
    @Override public void onCreate(Bundle state){
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        if(applyTheme(getIntent()))return;
        PURPLE=getColor(R.color.bubbli_primary);INK=getColor(R.color.bubbli_ink);MUTED=getColor(R.color.bubbli_muted);BG=getColor(R.color.bubbli_background);CARD=getColor(R.color.bubbli_card);BORDER=getColor(R.color.bubbli_border);
        boolean dark=(getResources().getConfiguration().uiMode&Configuration.UI_MODE_NIGHT_MASK)==Configuration.UI_MODE_NIGHT_YES;
        SOFT=dark?0xff39284e:0xffeee2fd;HERO_END=dark?0xff3c2a58:0xffe5d2fa;PRIMARY_TEXT=dark?0xff28183b:0xffffffff;
        scroll=new ScrollView(this);scroll.setFillViewport(true);scroll.setBackground(new BubbliPaper(getResources().getDisplayMetrics().density,BG,getColor(R.color.bubbli_doodle)));
        root=new LinearLayout(this);root.setOrientation(LinearLayout.VERTICAL);root.setPadding(dp(16),dp(16),dp(16),dp(24));
        scroll.addView(root);host=new FrameLayout(this);host.addView(scroll,new FrameLayout.LayoutParams(-1,-1));setContentView(host);
        root.setOnApplyWindowInsetsListener((v,insets)->{if(android.os.Build.VERSION.SDK_INT>=30){android.graphics.Insets bars=insets.getInsets(android.view.WindowInsets.Type.systemBars());v.setPadding(dp(16)+bars.left,dp(16)+bars.top,dp(16)+bars.right,dp(24)+bars.bottom);}return insets;});
        heading(root,"Bubbli",26);welcomeHero();
        if(getPackageName().endsWith(".backuptrial8"))text(root,"Device test installation. Separate local workspace; not a production upgrade. Keep your existing Bubbli installed.",14,MUTED);
        button(root,"Import from WhatsApp backup",()->openReader(null));
        button(root,"Open Bubbli workspace",this::openSavedWorkspace);
        button(root,"WhatsApp smart replies",()->{if(!blocked())startActivity(new Intent(this,SmartReplyActivity.class));});
        backupStatus=text(root,"Select an encrypted backup and review permitted conversations. Your existing saved chats are unchanged.",14,MUTED);
        Button retry=button(root,"Retry import",this::openBackupInWeb);retry.setVisibility(android.view.View.GONE);
        Button discard=button(root,"Discard review",()->{reviewedBackupBatch=null;autoRefreshFingerprint=null;if(webWorkspace!=null)webWorkspace.cancelTransfer();backupStatus.setText("Reviewed backup cleared.");refreshTransferControls();});discard.setVisibility(android.view.View.GONE);retryTransfer=retry;discardTransfer=discard;
        deferredIntent=getIntent();
        updateGate=new UpdateGate(this,host,()->{Intent next=deferredIntent;deferredIntent=null;if(autoTransfer&&reviewedBackupBatch!=null){autoTransfer=false;openBackupInWeb();}else if(next!=null)receiveCurrentIntent(next);});
    }
    private void receiveCurrentIntent(Intent intent){
        if(backupLink(intent)){if(applyTheme(intent))return;openReader(null);}
        else if(Intent.ACTION_VIEW.equals(intent.getAction())&&intent.getData()!=null&&"contextbridge".equals(intent.getData().getScheme())&&"smart-replies".equals(intent.getData().getHost())&&"/".equals(intent.getData().getPath()))startActivity(new Intent(this,SmartReplyActivity.class));
        else if(Intent.ACTION_MAIN.equals(intent.getAction()))openSavedWorkspace();
    }
    @Override protected void onNewIntent(Intent intent){super.onNewIntent(intent);setIntent(intent);deferredIntent=intent;if(updateGate!=null)updateGate.check();}
    private boolean blocked(){return updateGate==null||updateGate.blocked();}
    private void openReader(String[] approved){openReader(approved,null,false);}
    private void openReader(String[] approved,String[] existing,boolean automatic){
        if(blocked())return;
        if(reviewedBackupBatch!=null){backupStatus.setText("Retry or discard your previous reviewed backup before starting another.");return;}
        Intent intent=new Intent(this,com.contextbridge.backupprobe.ProbeActivity.class);
        if(approved!=null)intent.putExtra("approved_backup_ids",approved);
        if(existing!=null)intent.putExtra("existing_backup_ids",existing);
        if(automatic)intent.putExtra("automatic_refresh",true);
        startActivityForResult(intent,PICK_BACKUP);
    }
    @Override protected void onActivityResult(int request,int result,Intent data){
        super.onActivityResult(request,result,data);
        if(request==WebWorkspace.PICK_PROFILE_PHOTO){if(result==RESULT_OK&&data!=null&&webWorkspace!=null)webWorkspace.receiveProfilePhoto(data.getData());return;}
        if(request!=PICK_BACKUP||result!=RESULT_OK||data==null||backupStatus==null)return;
        String batch=data.getStringExtra("bubbli_backup_batch");
        String filename=data.getStringExtra("bubbli_backup_file");
        if(filename!=null&&filename.matches("reviewed-import-[A-Za-z0-9_-]+\\.json")){
            java.io.File file=new java.io.File(getCacheDir(),filename);
            try{if(!file.getCanonicalFile().getParentFile().equals(getCacheDir().getCanonicalFile())||file.length()>500000||file.length()==0)throw new java.io.IOException();
                byte[] bytes=java.nio.file.Files.readAllBytes(file.toPath());if(bytes.length>500000)throw new java.io.IOException();batch=new String(bytes,java.nio.charset.StandardCharsets.UTF_8);
            }catch(Exception e){batch=null;}finally{file.delete();}
        }
        if(batch==null||batch.length()>500000){backupStatus.setText("No valid reviewed backup batch received.");return;}
        reviewedBackupBatch=batch;autoRefreshFingerprint=data.getStringExtra("auto_refresh_fingerprint");autoTransfer=true;backupStatus.setText("Review approved. Saving conversations in Bubbli…");refreshTransferControls();
    }
    private WebWorkspace workspace(){
        if(webWorkspace==null)webWorkspace=new WebWorkspace(this,host,scroll,()->openReader(null),ids->openReader(ids),ids->openReader(null,ids,false),ids->{if(!automaticAttempted&&!blocked()&&reviewedBackupBatch==null&&com.contextbridge.backupprobe.AutoRefresh.enabled(this)&&ids.length>0&&ids.length<=50){automaticAttempted=true;openReader(ids,null,true);}});
        return webWorkspace;
    }
    private void refreshTransferControls(){if(retryTransfer!=null)retryTransfer.setVisibility(reviewedBackupBatch==null?android.view.View.GONE:android.view.View.VISIBLE);if(discardTransfer!=null)discardTransfer.setVisibility(reviewedBackupBatch==null?android.view.View.GONE:android.view.View.VISIBLE);}
    private void openBackupInWeb(){
        if(blocked()){backupStatus.setText("Complete the update check, then retry the reviewed transfer.");return;}
        if(reviewedBackupBatch==null){backupStatus.setText("No reviewed backup to transfer.");return;}autoTransfer=false;
        try{workspace().open(reviewedBackupBatch,backupStatus,()->{com.contextbridge.backupprobe.AutoRefresh.acknowledge(this,autoRefreshFingerprint);autoRefreshFingerprint=null;reviewedBackupBatch=null;refreshTransferControls();Toast.makeText(this,"Import complete. Chats saved in Bubbli.",Toast.LENGTH_LONG).show();});}
        catch(Exception e){backupStatus.setText("Unable to open Bubbli. Retry the reviewed backup transfer.");}
    }
    private void openSavedWorkspace(){if(blocked())return;try{workspace().openSaved();}catch(Exception e){Toast.makeText(this,"Could not open Bubbli. Please try again.",Toast.LENGTH_LONG).show();}}
    @Override public void onBackPressed(){if(blocked()){finish();return;}if(webWorkspace!=null&&webWorkspace.visible()){webWorkspace.hide();return;}super.onBackPressed();}
    @Override protected void onResume(){super.onResume();if(updateGate!=null)updateGate.resume();}
    @Override protected void onPause(){if(updateGate!=null)updateGate.pause();super.onPause();}
    @Override protected void onDestroy(){reviewedBackupBatch=null;deferredIntent=null;if(updateGate!=null)updateGate.destroy();if(webWorkspace!=null)webWorkspace.destroy();super.onDestroy();}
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
        text(copy,"Bring your approved WhatsApp backup into Bubbli and find your context.",14,INK);
        TextView badge=text(copy,"Backup preview 0.1.29",12,PURPLE);badge.setBackground(rounded(CARD,18,0));badge.setPadding(dp(10),dp(5),dp(10),dp(5));
        android.widget.ImageView art=new android.widget.ImageView(this);art.setImageResource(R.drawable.hero_girl);art.setScaleType(android.widget.ImageView.ScaleType.FIT_CENTER);art.setImportantForAccessibility(android.view.View.IMPORTANT_FOR_ACCESSIBILITY_NO);
        hero.addView(art,new LinearLayout.LayoutParams(dp(116),dp(134)));
    }

    private TextView text(LinearLayout parent,String value,int size,int color){
        TextView t=new TextView(this);t.setText(value);t.setTextSize(size);t.setTextColor(color);t.setPadding(0,dp(4),0,dp(8));t.setLineSpacing(dp(2),1f);parent.addView(t,new LinearLayout.LayoutParams(-1,-2));return t;
    }
    private void heading(LinearLayout parent,String value,int size){TextView h=text(parent,value,size,PURPLE);h.setTypeface(Typeface.DEFAULT,Typeface.BOLD);h.setAccessibilityHeading(true);}
    private Button button(LinearLayout parent,String label,Runnable action){
        Button b=new Button(this);b.setText(label);b.setTextSize(14);b.setAllCaps(false);b.setMinHeight(dp(48));b.setMinimumHeight(dp(48));b.setPadding(dp(14),dp(10),dp(14),dp(10));b.setTypeface(Typeface.DEFAULT,Typeface.BOLD);
        boolean primary=label.equals("Import from WhatsApp backup");
        int fill=primary?PURPLE:SOFT;
        b.setTextColor(primary?PRIMARY_TEXT:PURPLE);
        b.setBackgroundTintList(null);
        GradientDrawable base=rounded(fill,24,primary?0:BORDER);
        b.setBackground(new android.graphics.drawable.RippleDrawable(android.content.res.ColorStateList.valueOf(0x22888888),base,null));
        b.setOnClickListener(v->action.run());LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(-1,-2);lp.topMargin=dp(6);parent.addView(b,lp);return b;
    }

}
