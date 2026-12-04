package com.contextbridge.companion;

import android.app.Activity;
import android.content.Intent;
import android.content.ClipData;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.graphics.Color;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.view.View;
import android.view.WindowInsets;
import android.widget.*;
import java.io.*;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Locale;
import javax.net.ssl.HttpsURLConnection;
import org.json.JSONObject;

/** Fail-closed version check; installation is always initiated and confirmed by the user. */
final class UpdateGate {
 private static final String API="https://ai-assistant-mu-lyart.vercel.app/api/android-update";
 private static final String PREFIX="https://github.com/terrietanathoms43-dev/AI-assistant-/releases/download/";
 private static final long MAX_APK=100L*1024*1024;
 private final Activity activity;
 private final FrameLayout host;
 private final Runnable onCurrent;
 private final Handler handler=new Handler(Looper.getMainLooper());
 private final LinearLayout overlay;
 private final TextView title,description,versions;
 private final Button action,retry;
 private boolean blocked=true,checking=false,downloading=false,active=false,disposed=false;
 private Offer latest,downloaded;
 private final Runnable periodic=()->check();
 private static final class Offer {
  final long code,bytes;final String name,signer,sha,url;
  Offer(JSONObject json)throws Exception{
   if(!json.getBoolean("available")||!"com.contextbridge.companion".equals(json.getString("packageName")))throw new IOException("Invalid update");
   code=json.getLong("versionCode");bytes=json.getLong("bytes");name=json.getString("versionName");signer=json.getString("signerSha256");sha=json.getString("apkSha256");url=json.getString("url");
   if(code<1||code>2100000000L||bytes<1||bytes>MAX_APK||!name.matches("[0-9]+\\.[0-9]+\\.[0-9]+")||name.length()>32||!signer.matches("[a-f0-9]{64}")||!sha.matches("[a-f0-9]{64}")||!url.startsWith(PREFIX)||!url.substring(PREFIX.length()).matches("android-preview-[0-9]+-[0-9]+/Bubbli-Android-preview\\.apk"))throw new IOException("Invalid release metadata");
  }
 }
 UpdateGate(Activity activity,FrameLayout host,Runnable onCurrent){
  this.activity=activity;this.host=host;this.onCurrent=onCurrent;
  overlay=new LinearLayout(activity);overlay.setOrientation(LinearLayout.VERTICAL);overlay.setGravity(android.view.Gravity.CENTER);overlay.setPadding(32,36,32,36);
  overlay.setBackgroundColor(activity.getColor(R.color.bubbli_background));overlay.setClickable(true);overlay.setFocusable(true);
  overlay.setOnApplyWindowInsetsListener((v,insets)->{if(android.os.Build.VERSION.SDK_INT>=30){android.graphics.Insets bars=insets.getInsets(WindowInsets.Type.systemBars());v.setPadding(32+bars.left,36+bars.top,32+bars.right,36+bars.bottom);}return insets;});
  ImageView mascot=new ImageView(activity);mascot.setImageResource(R.drawable.brand);overlay.addView(mascot,new LinearLayout.LayoutParams(dp(80),dp(80)));
  title=new TextView(activity);title.setTextSize(24);title.setTypeface(android.graphics.Typeface.DEFAULT,android.graphics.Typeface.BOLD);title.setGravity(android.view.Gravity.CENTER);title.setTextColor(activity.getColor(R.color.bubbli_primary));overlay.addView(title,new LinearLayout.LayoutParams(-1,-2));
  versions=new TextView(activity);versions.setGravity(android.view.Gravity.CENTER);versions.setTextSize(14);versions.setTextColor(activity.getColor(R.color.bubbli_ink));overlay.addView(versions,new LinearLayout.LayoutParams(-1,-2));
  description=new TextView(activity);description.setGravity(android.view.Gravity.CENTER);description.setTextSize(15);description.setPadding(0,dp(16),0,dp(16));description.setTextColor(activity.getColor(R.color.bubbli_ink));description.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);overlay.addView(description,new LinearLayout.LayoutParams(-1,-2));
  action=new Button(activity);action.setAllCaps(false);action.setMinHeight(dp(48));overlay.addView(action,new LinearLayout.LayoutParams(-1,-2));action.setOnClickListener(v->update());
  retry=new Button(activity);retry.setText("Check again");retry.setAllCaps(false);retry.setMinHeight(dp(48));overlay.addView(retry,new LinearLayout.LayoutParams(-1,-2));retry.setOnClickListener(v->check());
  host.addView(overlay,new FrameLayout.LayoutParams(-1,-1));
  show("Checking for updates…","Bubbli checks the published version before opening.",false,false);
 }
 private int dp(int n){return Math.round(n*activity.getResources().getDisplayMetrics().density);}
 boolean blocked(){return blocked;}
 void resume(){active=true;check();}
 void pause(){active=false;handler.removeCallbacks(periodic);}
 void destroy(){disposed=true;active=false;handler.removeCallbacksAndMessages(null);}
 private PackageInfo installed()throws Exception{return activity.getPackageManager().getPackageInfo(activity.getPackageName(),PackageManager.GET_SIGNING_CERTIFICATES);}
 private static String hex(byte[] bytes){StringBuilder out=new StringBuilder();for(byte value:bytes)out.append(String.format(Locale.ROOT,"%02x",value&255));return out.toString();}
 private static String signer(PackageInfo info)throws Exception{
  Signature[] certs=info.signingInfo==null?null:info.signingInfo.getApkContentsSigners();
  if(certs==null||certs.length!=1)throw new IOException("Unrecognized signing certificate");
  return hex(MessageDigest.getInstance("SHA-256").digest(certs[0].toByteArray()));
 }
 private void show(String heading,String detail,boolean offer,boolean canRetry){
  if(disposed)return;
  blocked=true;title.setText(heading);description.setText(detail);
  try{PackageInfo info=installed();versions.setText("Installed: "+info.versionName+(latest==null?"":"   ·   Available: "+latest.name));}catch(Exception e){versions.setText("");}
  action.setVisibility(offer?View.VISIBLE:View.GONE);action.setEnabled(!downloading);
  retry.setVisibility(canRetry?View.VISIBLE:View.GONE);retry.setEnabled(!checking&&!downloading);
  // The gate remains above the embedded workspace, and traps interaction until a successful check.
  overlay.bringToFront();overlay.setVisibility(View.VISIBLE);overlay.requestApplyInsets();
 }
 private void schedule(){handler.removeCallbacks(periodic);if(active&&!disposed)handler.postDelayed(periodic,120000);}
 void check(){
  if(disposed||!active||checking||downloading)return;
  checking=true;handler.removeCallbacks(periodic);
  show("Checking for updates…","Checking the latest published APK before Bubbli continues.",false,false);
  new Thread(()->{
   Offer offer=null;String error=null;
   try{
    HttpsURLConnection c=connect(API);
    try{if(c.getResponseCode()!=200)throw new IOException("Version check unavailable");
     try(InputStream in=c.getInputStream()){ByteArrayOutputStream b=new ByteArrayOutputStream();byte[] buf=new byte[4096];int n;while((n=in.read(buf))!=-1){if(n>16384-b.size())throw new IOException("Metadata too large");b.write(buf,0,n);}offer=new Offer(new JSONObject(b.toString("UTF-8")));}
    }finally{c.disconnect();}
   }catch(Exception e){error="Unable to verify the latest version. Connect to the internet and check again.";}
   Offer result=offer;String problem=error;
   handler.post(()->{
    if(disposed)return;checking=false;
    if(problem!=null){show("Update check unavailable",problem,false,true);schedule();return;}
    latest=result;
    try{
     PackageInfo info=installed();
     if(latest.code<=info.getLongVersionCode()){
      latest=null;downloaded=null;blocked=false;overlay.setVisibility(View.GONE);
      if(active)onCurrent.run();
     }else if(!signer(info).equals(latest.signer)){
      action.setText("View official APK");
      show("Update required","The new version uses a different signing certificate. Android cannot install it over this copy. A compatible signed build is needed for an in-place update. Do not bypass Android security checks.",true,true);
     }else{
      boolean ready=downloaded!=null&&downloaded.code==latest.code&&downloaded.sha.equals(latest.sha)&&new File(activity.getCacheDir(),UpdateApkProvider.FILE).isFile();
      action.setText(ready?"Install update":"Update now");
      show("Update required","A new version of Bubbli is available. Install it to continue. Your device will ask you to confirm installation.",true,true);
     }
    }catch(Exception e){show("Update check unavailable","The installed package could not be verified. Check again.",false,true);}
    schedule();
   });
  },"bubbli-version-check").start();
 }
 private static HttpsURLConnection connect(String url)throws Exception{
  HttpsURLConnection c=(HttpsURLConnection)new URL(url).openConnection();c.setInstanceFollowRedirects(false);c.setConnectTimeout(10000);c.setReadTimeout(15000);c.setUseCaches(false);return c;
 }
 private static boolean assetHost(String value){
  Uri uri=Uri.parse(value);String h=uri.getHost();
  return "https".equals(uri.getScheme())&&uri.getUserInfo()==null&&(uri.getPort()==-1||uri.getPort()==443)&&("github.com".equals(h)||"release-assets.githubusercontent.com".equals(h)||"objects.githubusercontent.com".equals(h)||"github-releases.githubusercontent.com".equals(h));
 }
 private void update(){
  if(disposed||checking||downloading||latest==null)return;
  final Offer target=latest;
  try{
   if(!signer(installed()).equals(target.signer)){
    activity.startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse(target.url)));return;
   }
   if(!activity.getPackageManager().canRequestPackageInstalls()){
    description.setText("Android requires permission to install an APK from Bubbli. Review the system setting, then return to install the update.");
    activity.startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,Uri.parse("package:"+activity.getPackageName())));return;
   }
   if(downloaded!=null&&downloaded.code==target.code&&downloaded.sha.equals(target.sha)&&new File(activity.getCacheDir(),UpdateApkProvider.FILE).isFile()){install();return;}
  }catch(Exception e){show("Update required","The Android installer could not open. Check again.",false,true);return;}
  downloading=true;handler.removeCallbacks(periodic);show("Downloading update…","Bubbli is downloading and verifying the APK.",false,false);
  new Thread(()->{
   File tmp=new File(activity.getCacheDir(),"bubbli-update.part");File apk=new File(activity.getCacheDir(),UpdateApkProvider.FILE);
   String problem=null;
   try{
    String next=target.url;boolean done=false;
    MessageDigest hash=MessageDigest.getInstance("SHA-256");
    for(int i=0;i<6;i++){
     if(!assetHost(next))throw new IOException("Untrusted download location");
     HttpsURLConnection c=connect(next);
     try{
      int response=c.getResponseCode();
      if(response>=300&&response<400){String redirect=c.getHeaderField("Location");if(redirect==null)throw new IOException("Invalid redirect");next=new URL(new URL(next),redirect).toString();continue;}
      if(response!=200)throw new IOException("Download unavailable");
      long total=0;byte[] buf=new byte[32768];int n;
      try(InputStream in=c.getInputStream();FileOutputStream out=new FileOutputStream(tmp)){
       while((n=in.read(buf))!=-1){total+=n;if(total>target.bytes||total>MAX_APK)throw new IOException("Size mismatch");hash.update(buf,0,n);out.write(buf,0,n);}
      }
      if(total!=target.bytes||!hex(hash.digest()).equals(target.sha))throw new IOException("Checksum mismatch");
      done=true;break;
     }finally{c.disconnect();}
    }
    if(!done)throw new IOException("Download incomplete");
    PackageInfo archive=activity.getPackageManager().getPackageArchiveInfo(tmp.getAbsolutePath(),PackageManager.GET_SIGNING_CERTIFICATES);
    if(archive==null||!activity.getPackageName().equals(archive.packageName)||archive.getLongVersionCode()!=target.code||!target.name.equals(archive.versionName)||!signer(archive).equals(target.signer)||!signer(installed()).equals(target.signer)||target.code<=installed().getLongVersionCode())throw new IOException("APK identity mismatch");
    if(apk.exists()&&!apk.delete())throw new IOException("Cannot replace old update");
    if(!tmp.renameTo(apk))throw new IOException("Cannot finalize update");
   }catch(Exception e){problem="The APK could not be downloaded or verified. No unverified file will be installed. Try again.";}
   finally{tmp.delete();}
   String error=problem;
   handler.post(()->{if(disposed)return;downloading=false;if(error!=null){downloaded=null;action.setText("Update now");show("Update required",error,true,true);schedule();return;}downloaded=target;action.setText("Install update");show("Ready to install","The APK has been verified. Confirm the Android installation prompt.",true,true);if(active)install();});
  },"bubbli-apk-download").start();
 }
 private void install(){
  try{
   Intent intent=new Intent(Intent.ACTION_VIEW);
   intent.setDataAndType(UpdateApkProvider.uri(activity),"application/vnd.android.package-archive");
   intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
   intent.setClipData(ClipData.newRawUri("Bubbli verified APK",UpdateApkProvider.uri(activity)));
   activity.startActivity(intent);
  }catch(Exception e){show("Update required","The APK is verified, but Android could not launch the installer. Try Install update again.",true,true);}
 }
}
