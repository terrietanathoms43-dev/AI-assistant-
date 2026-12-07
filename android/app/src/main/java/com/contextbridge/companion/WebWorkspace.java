package com.contextbridge.companion;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.*;
import android.widget.*;
import java.nio.charset.StandardCharsets;

/** First-party workspace. Approved chats are saved in its private WebView storage. */
final class WebWorkspace {
 static final int PICK_PROFILE_PHOTO=1403;
 private static final String HOST="ai-assistant-mu-lyart.vercel.app";
 private static final String ORIGIN="https://"+HOST;
 private static final String START=ORIGIN+"/conversations?from=android-direct";
 private final Activity activity;
 private final FrameLayout host;
 private final View nativeView;
 private final Runnable openImport;
 private final java.util.function.Consumer<String[]> openBackupRefresh,openAddChats,autoRefresh;
 private final Handler handler=new Handler(Looper.getMainLooper());
 private FrameLayout screen;
 private WebView web;
 private LinearLayout progress;
 private TextView status;
 private TextView feedback;
 private String payload;
 private Runnable onImported;
 private boolean loaded=false,showing=false,delivering=false,openingSaved=false,autoChecked=false;
 private int generation=0;
 private long deadline;
 private final Runnable poll=this::deliver;
 WebWorkspace(Activity activity,FrameLayout host,View nativeView,Runnable openImport,java.util.function.Consumer<String[]> openBackupRefresh,java.util.function.Consumer<String[]> openAddChats,java.util.function.Consumer<String[]> autoRefresh){
  this.activity=activity;this.host=host;this.nativeView=nativeView;this.openImport=openImport;this.openBackupRefresh=openBackupRefresh;this.openAddChats=openAddChats;this.autoRefresh=autoRefresh;
 }
 boolean visible(){return showing;}
 private static boolean trusted(Uri uri){
  return uri!=null&&"https".equals(uri.getScheme())&&HOST.equals(uri.getHost())&&uri.getUserInfo()==null&&(uri.getPort()==-1||uri.getPort()==443);
 }
 private static WebResourceResponse blocked(){return new WebResourceResponse("text/plain","UTF-8",403,"Blocked",java.util.Collections.emptyMap(),new java.io.ByteArrayInputStream(new byte[0]));}
 private void initialize(){
  screen=new FrameLayout(activity);screen.setBackgroundColor(activity.getColor(R.color.bubbli_background));
  screen.setOnApplyWindowInsetsListener((v,insets)->{
   if(android.os.Build.VERSION.SDK_INT>=30){android.graphics.Insets bars=insets.getInsets(WindowInsets.Type.systemBars());v.setPadding(bars.left,bars.top,bars.right,bars.bottom);}
   return insets;
  });
  web=new WebView(activity);web.setBackgroundColor(activity.getColor(R.color.bubbli_background));SmartReplyArchive.attach(web);
  WebView.setWebContentsDebuggingEnabled(false);
  WebSettings s=web.getSettings();
  s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);
  s.setAllowFileAccess(false);s.setAllowContentAccess(false);
  s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
  s.setJavaScriptCanOpenWindowsAutomatically(false);s.setSupportMultipleWindows(false);
  s.setSafeBrowsingEnabled(true);
  s.setUserAgentString(s.getUserAgentString()+" BubbliCompanion/0.1.33");
  CookieManager.getInstance().setAcceptThirdPartyCookies(web,false);
  web.setWebChromeClient(new WebChromeClient(){
   @Override public void onPermissionRequest(PermissionRequest request){request.deny();}
  });
  web.setWebViewClient(new WebViewClient(){
   @Override public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest request){
    Uri uri=request.getUrl();
    if(trusted(uri))return false;
    if(request.isForMainFrame()&&request.hasGesture()&&"intent".equals(uri.getScheme())&&"smart-replies".equals(uri.getHost())&&"/".equals(uri.getPath())&&web.getUrl()!=null&&trusted(Uri.parse(web.getUrl()))&&"/settings".equals(Uri.parse(web.getUrl()).getPath())){connectSmartReplies();return true;}
    if(request.isForMainFrame()&&request.hasGesture()&&"intent".equals(uri.getScheme())&&"profile-photo".equals(uri.getHost())&&"/".equals(uri.getPath())&&profileVisible()){
     try{Intent pick=new Intent(Intent.ACTION_OPEN_DOCUMENT);pick.addCategory(Intent.CATEGORY_OPENABLE);pick.setType("image/*");pick.putExtra(Intent.EXTRA_MIME_TYPES,new String[]{"image/jpeg","image/png","image/webp"});activity.startActivityForResult(pick,PICK_PROFILE_PHOTO);}catch(Exception e){Toast.makeText(activity,"Photo picker unavailable.",Toast.LENGTH_LONG).show();}return true;
    }
    if(request.isForMainFrame()&&request.hasGesture()&&"intent".equals(uri.getScheme())&&"backup-import".equals(uri.getHost())&&"/".equals(uri.getPath())){
     hide();openImport.run();return true;
    }
    if(request.isForMainFrame()&&request.hasGesture()&&"intent".equals(uri.getScheme())&&"backup-add".equals(uri.getHost())&&"/".equals(uri.getPath())){readScope(openAddChats,true,0);return true;}
    if(request.isForMainFrame()&&request.hasGesture()&&"intent".equals(uri.getScheme())&&"backup-refresh".equals(uri.getHost())&&"/".equals(uri.getPath())){
     refreshApproved();return true;
    }
    // Do not load other origins into the message-bearing WebView.
    return true;
   }
   @Override public WebResourceResponse shouldInterceptRequest(WebView view,WebResourceRequest request){return trusted(request.getUrl())?null:blocked();}
   @Override public void onPageStarted(WebView view,String url,android.graphics.Bitmap icon){
    loaded=false;
    if(trusted(Uri.parse(url))&&"/login".equals(Uri.parse(url).getPath()))SmartReplyService.clear(activity);
    if(!trusted(Uri.parse(url))){view.stopLoading();fail("Blocked unexpected web navigation. Retry from Bubbli.");}
   }
   @Override public void onPageFinished(WebView view,String url){
    loaded=trusted(Uri.parse(url));
    if(showing&&payload!=null)schedule(0);
    else if(showing&&openingSaved&&loaded){openingSaved=false;handler.removeCallbacks(poll);progress.setVisibility(View.GONE);checkAuto();}
   }
   @Override public void onReceivedSslError(WebView view,SslErrorHandler handler,android.net.http.SslError error){handler.cancel();fail("Bubbli web could not establish a secure connection. Return and retry.");}
   @Override public void onReceivedError(WebView view,WebResourceRequest request,WebResourceError error){if(request.isForMainFrame())fail("Bubbli web could not load. Your reviewed chat is still available. Return and retry.");}
   @Override public void onReceivedHttpError(WebView view,WebResourceRequest request,WebResourceResponse response){if(request.isForMainFrame())fail("Bubbli web is unavailable. Your reviewed chat is still available. Return and retry.");}
   @Override public boolean onRenderProcessGone(WebView view,RenderProcessGoneDetail detail){
    fail("Bubbli web stopped. Return to the reviewed chat and retry.");
    screen.removeView(view);view.destroy();web=null;loaded=false;return true;
   }
  });
  screen.addView(web,new FrameLayout.LayoutParams(-1,-1));
  progress=new LinearLayout(activity);progress.setOrientation(LinearLayout.VERTICAL);progress.setGravity(android.view.Gravity.CENTER);progress.setPadding(28,24,28,24);progress.setBackgroundColor(activity.getColor(R.color.bubbli_background));
  status=new TextView(activity);status.setTextColor(activity.getColor(R.color.bubbli_primary));status.setTextSize(16);status.setGravity(android.view.Gravity.CENTER);status.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);progress.addView(status,new LinearLayout.LayoutParams(-1,-2));
  Button back=new Button(activity);back.setText("Back to backup options");back.setAllCaps(false);back.setOnClickListener(v->hide());progress.addView(back,new LinearLayout.LayoutParams(-1,-2));
  screen.addView(progress,new FrameLayout.LayoutParams(-1,-1));screen.setVisibility(View.GONE);host.addView(screen,new FrameLayout.LayoutParams(-1,-1));
  web.loadUrl(START);
 }
 private void connectSmartReplies(){
  if(web==null||!loaded||!showing||!trusted(Uri.parse(web.getUrl()))||!"/settings".equals(Uri.parse(web.getUrl()).getPath()))return;
  if(SmartReplyAI.connected()){activity.startActivity(new Intent(activity,SmartReplyActivity.class));return;}
  new android.app.AlertDialog.Builder(activity).setTitle("Connect AI for smart replies?").setMessage("Approved WhatsApp message text and recent available notification context will be sent to OpenAI for reply drafting. Automatic replies remain off unless enabled separately. This connection expires after one hour.").setNegativeButton("Cancel",(d,w)->activity.startActivity(new Intent(activity,SmartReplyActivity.class))).setPositiveButton("Connect",(d,w)->{
   final WebView target=web;
   target.evaluateJavascript("(function(){if(location.origin!=='"+ORIGIN+"'||location.pathname!=='/settings'||window!==window.top)return;window.__bubbliSmartPair=null;fetch('/api/assistant/smart-replies',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'connect',consent:true})}).then(r=>r.json()).then(v=>window.__bubbliSmartPair=v).catch(()=>window.__bubbliSmartPair={error:'AI connection failed'});})()",null);
   pairPoll(target,0);
  }).show();
 }
 private void pairPoll(WebView target,int tries){
  if(web!=target||!showing||!loaded||web.getUrl()==null||!trusted(Uri.parse(web.getUrl()))||!"/settings".equals(Uri.parse(web.getUrl()).getPath()))return;
  target.evaluateJavascript("(function(){if(location.origin!=='"+ORIGIN+"'||location.pathname!=='/settings'||window!==window.top)return null;const v=window.__bubbliSmartPair;if(v)delete window.__bubbliSmartPair;return v||null;})()",value->{
   if(web!=target||!showing||!loaded||web.getUrl()==null||!trusted(Uri.parse(web.getUrl()))||!"/settings".equals(Uri.parse(web.getUrl()).getPath()))return;
   if("null".equals(value)&&tries<40){handler.postDelayed(()->pairPoll(target,tries+1),250);return;}
   try{org.json.JSONObject data=new org.json.JSONObject(value);SmartReplyAI.connect(data.optString("token"),data.optLong("expiresAt"));if(!SmartReplyAI.connected())Toast.makeText(activity,"Sign in to Bubbli first.",Toast.LENGTH_LONG).show();else SmartReplyService.scan();}catch(Exception e){Toast.makeText(activity,"AI connection unavailable.",Toast.LENGTH_LONG).show();}
   activity.startActivity(new Intent(activity,SmartReplyActivity.class));
  });
 }
 private void checkAuto(){if(autoChecked||!com.contextbridge.backupprobe.AutoRefresh.enabled(activity))return;autoChecked=true;readScope(autoRefresh,true,0);}
 private void readScope(java.util.function.Consumer<String[]> action,boolean allowEmpty,int tries){
  if(!showing||!loaded||web==null||payload!=null||!trusted(Uri.parse(web.getUrl()==null?"":web.getUrl())))return;
  int attempt=generation;
  web.evaluateJavascript("(function(){if(location.origin!==\'"+ORIGIN+"\'||window!==window.top||typeof window.__bubbliBackupRefreshScope!==\'function\')return null;return window.__bubbliBackupRefreshScope();})()",value->{
   if(attempt!=generation||!showing||!loaded||web==null||!trusted(Uri.parse(web.getUrl()==null?"":web.getUrl())))return;
   if("null".equals(value)&&tries<20){handler.postDelayed(()->readScope(action,allowEmpty,tries+1),250);return;}
   try{org.json.JSONArray arr=new org.json.JSONArray(value);if(arr.length()>200||(!allowEmpty&&arr.length()==0))throw new IllegalArgumentException();java.util.LinkedHashSet<String> ids=new java.util.LinkedHashSet<>();for(int i=0;i<arr.length();i++){String id=arr.getString(i);if(!id.matches("[a-f0-9]{64}"))throw new IllegalArgumentException();ids.add(id);}action.accept(ids.toArray(new String[0]));}catch(Exception ignored){}
  });
 }
 private void refreshApproved(){
  if(!showing||!loaded||web==null||payload!=null||!trusted(Uri.parse(web.getUrl()==null?"":web.getUrl())))return;
  int attempt=generation;
  web.evaluateJavascript("(function(){if(location.origin!=='"+ORIGIN+"'||location.pathname!=='/conversations'||window!==window.top||typeof window.__bubbliBackupRefreshScope!=='function')return [];return window.__bubbliBackupRefreshScope();})()",value->{
   if(attempt!=generation||!showing||web==null||!loaded||!trusted(Uri.parse(web.getUrl()==null?"":web.getUrl())))return;
   try{
    org.json.JSONArray arr=new org.json.JSONArray(value);
    if(arr.length()<1||arr.length()>200)throw new IllegalArgumentException();
    java.util.LinkedHashSet<String> ids=new java.util.LinkedHashSet<>();
    for(int i=0;i<arr.length();i++){String id=arr.getString(i);if(!id.matches("[a-f0-9]{64}"))throw new IllegalArgumentException();ids.add(id);}
    hide();openBackupRefresh.accept(ids.toArray(new String[0]));
   }catch(Exception e){Toast.makeText(activity,"No approved backup conversations available in this device workspace. Import a reviewed backup first.",Toast.LENGTH_LONG).show();}
  });
 }
 void openSaved(){
  cancelTransfer();feedback=null;
  if(web==null){if(screen!=null)host.removeView(screen);initialize();}
  showing=true;openingSaved=!loaded;deadline=android.os.SystemClock.elapsedRealtime()+90000;
  nativeView.setVisibility(View.GONE);screen.setVisibility(View.VISIBLE);screen.requestApplyInsets();
  progress.setVisibility(loaded?View.GONE:View.VISIBLE);status.setText("Opening your saved Bubbli workspace…");
  if(!loaded){if(web.getProgress()==100)web.loadUrl(START);schedule(400);}else checkAuto();
 }
 void open(String raw,TextView feedback){open(raw,feedback,null);}
 void open(String raw,TextView feedback,Runnable onImported){
  if(raw==null||raw.length()>500000){feedback.setText("Local import successful, but the reviewed copy exceeds the web transfer limit.");return;}
  this.feedback=feedback;this.onImported=onImported;
  if(web==null){if(screen!=null)host.removeView(screen);initialize();}
  generation++;openingSaved=false;payload=raw;showing=true;delivering=false;deadline=android.os.SystemClock.elapsedRealtime()+45000;
  nativeView.setVisibility(View.GONE);screen.setVisibility(View.VISIBLE);screen.requestApplyInsets();
  progress.setVisibility(View.VISIBLE);status.setText("Opening Bubbli Chats and importing your reviewed conversation…");
  if(!loaded&&web.getProgress()==100)web.loadUrl(START);
  schedule(0);
 }
 private void schedule(long delay){handler.removeCallbacks(poll);handler.postDelayed(poll,delay);}
 private void deliver(){
  if(!showing||web==null)return;
  if(openingSaved){if(android.os.SystemClock.elapsedRealtime()>=deadline)fail("Bubbli could not open your saved workspace. Return and retry.");else schedule(400);return;}
  if(payload==null)return;
  if(android.os.SystemClock.elapsedRealtime()>=deadline){fail("Bubbli web did not acknowledge the import. Return and retry. Your reviewed chat is still available.");return;}
  if(delivering||!loaded||!trusted(Uri.parse(web.getUrl()==null?"":web.getUrl()))){schedule(400);return;}
  final int attempt=generation;
  // Base64 characters cannot escape the JS string; verify origin in the page again.
  final String encoded=android.util.Base64.encodeToString(payload.getBytes(StandardCharsets.UTF_8),android.util.Base64.NO_WRAP);
  String js="(function(){if(location.origin!=='"+ORIGIN+"'||window!==window.top||typeof window.__bubbliDirectImport!=='function')return 'waiting';try{return window.__bubbliDirectImport(new TextDecoder().decode(Uint8Array.from(atob('"+encoded+"'),function(c){return c.charCodeAt(0)})));}catch(e){return 'rejected';}})()";
  delivering=true;
  web.evaluateJavascript(js,value->{
   if(attempt!=generation||!showing)return;
   delivering=false;
   if("\"imported\"".equals(value)){
    payload=null;handler.removeCallbacks(poll);progress.setVisibility(View.GONE);
    if(feedback!=null)feedback.setText("Reviewed conversation data saved directly into Bubbli Chats.");
    Runnable done=onImported;onImported=null;if(done!=null)done.run();
   }else if("\"rejected\"".equals(value)){
    fail("Bubbli web rejected the reviewed copy. Return and retry after checking the chat name and review.");
   }else schedule(400);
  });
  schedule(600);
 }
 private void fail(String message){
  generation++;openingSaved=false;payload=null;delivering=false;handler.removeCallbacks(poll);
  if(feedback!=null)feedback.setText(message);
  if(showing&&progress!=null){status.setText(message);progress.setVisibility(View.VISIBLE);}
 }

 private boolean profileVisible(){
  if(!showing||web==null||!loaded)return false;
  Uri current=Uri.parse(web.getUrl()==null?"":web.getUrl());
  return trusted(current)&&"/profile".equals(current.getPath());
 }
 void receiveProfilePhoto(Uri uri){
  if(uri==null||!"content".equals(uri.getScheme())||!profileVisible())return;
  final WebView target=web;
  final String mime=activity.getContentResolver().getType(uri);
  if(!"image/jpeg".equals(mime)&&!"image/png".equals(mime)&&!"image/webp".equals(mime)){
   Toast.makeText(activity,"Choose a JPG, PNG or WebP image.",Toast.LENGTH_LONG).show();return;
  }
  new Thread(()->{try{
   byte[] raw;
   try(java.io.InputStream in=activity.getContentResolver().openInputStream(uri);java.io.ByteArrayOutputStream bytes=new java.io.ByteArrayOutputStream()){
    if(in==null)throw new java.io.IOException();
    byte[] buffer=new byte[8192];int count;
    while((count=in.read(buffer))!=-1){if(bytes.size()+count>15*1024*1024)throw new java.io.IOException();bytes.write(buffer,0,count);}
    raw=bytes.toByteArray();
   }
   android.graphics.BitmapFactory.Options opts=new android.graphics.BitmapFactory.Options();
   opts.inJustDecodeBounds=true;android.graphics.BitmapFactory.decodeByteArray(raw,0,raw.length,opts);
   if(opts.outWidth<=0||opts.outHeight<=0||(long)opts.outWidth*opts.outHeight>40000000L)throw new java.io.IOException();
   opts.inJustDecodeBounds=false;opts.inSampleSize=1;
   while(Math.max(opts.outWidth,opts.outHeight)/opts.inSampleSize>1200)opts.inSampleSize*=2;
   android.graphics.Bitmap image=android.graphics.BitmapFactory.decodeByteArray(raw,0,raw.length,opts);
   if(image==null)throw new java.io.IOException();String encoded;
   try(java.io.ByteArrayOutputStream out=new java.io.ByteArrayOutputStream()){
    if(!image.compress(android.graphics.Bitmap.CompressFormat.JPEG,85,out)||out.size()>1100000)throw new java.io.IOException();
    encoded=android.util.Base64.encodeToString(out.toByteArray(),android.util.Base64.NO_WRAP);
   }finally{image.recycle();}
   activity.runOnUiThread(()->{if(web!=target||!profileVisible())return;target.evaluateJavascript("(function(){if(location.origin!=='"+ORIGIN+"'||location.pathname!=='/profile'||window!==window.top||typeof window.__bubbliProfilePhoto!=='function')return;window.__bubbliProfilePhoto('data:image/jpeg;base64,"+encoded+"');})()",null);});
  }catch(Exception e){activity.runOnUiThread(()->Toast.makeText(activity,"Could not read this photo. Try a smaller image.",Toast.LENGTH_LONG).show());}},"bubbli-profile-photo").start();
 }
 void cancelTransfer(){onImported=null;generation++;openingSaved=false;payload=null;delivering=false;handler.removeCallbacks(poll);}
 private boolean backPending=false;
 void goBack(){
  if(backPending)return;
  if(web==null||!loaded||!showing||payload!=null||progress.getVisibility()==View.VISIBLE||web.getUrl()==null||!trusted(Uri.parse(web.getUrl()))){hide();return;}
  final WebView target=web;
  backPending=true;
  target.evaluateJavascript("(function(){if(location.origin!=='"+ORIGIN+"'||window!==window.top)return false;return !window.dispatchEvent(new Event('bubbli:back',{cancelable:true}));})()",value->{
   backPending=false;
   if(web!=target||!showing)return;
   if(!"true".equals(value))hide();
  });
 }
 void hide(){cancelTransfer();showing=false;if(screen!=null)screen.setVisibility(View.GONE);nativeView.setVisibility(View.VISIBLE);}
 void destroy(){cancelTransfer();showing=false;if(web!=null){SmartReplyArchive.detach(web);screen.removeView(web);web.stopLoading();web.destroy();web=null;}if(screen!=null){host.removeView(screen);screen=null;}feedback=null;}
}
