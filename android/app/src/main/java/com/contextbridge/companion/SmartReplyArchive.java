package com.contextbridge.companion;
import android.webkit.WebView;
import android.net.Uri;
import org.json.*;
final class SmartReplyArchive{
 private static final String HOST="ai-assistant-mu-lyart.vercel.app";
 private static WebView web;
 static void attach(WebView view){web=view;}
 static void detach(WebView view){if(web==view)web=null;}
 interface Callback{void done(JSONArray rows,int total,String error);}
 static void load(String chat,String message,Callback callback){
  if(chat==null){callback.done(new JSONArray(),0,null);return;}
  request(chat,message,(result,error)->{
   if(error!=null){callback.done(null,0,error);return;}
   try{JSONObject o=new JSONObject(result);if(!chat.equals(o.getString("id")))throw new Exception();JSONArray rows=o.getJSONArray("rows");if(rows.length()>30000||rows.toString().length()>2100000)throw new Exception();callback.done(rows,o.getInt("total"),null);}catch(Exception e){callback.done(null,0,"Linked history is missing or too large. Reopen the workspace and review the link.");}
  });
 }
 interface Result{void done(String value,String error);}
 static void request(String chat,Result callback){request(chat,"",callback);}
 static void request(String chat,String message,Result callback){
  final String owner=SmartReplyAI.owner();final WebView target=web;
  if(owner==null||target==null||!trusted(target)){callback.done(null,"Open your signed-in Bubbli workspace to access imported history.");return;}
  String js="(function(){if(location.origin!=='https://"+HOST+"'||window!==window.top||typeof window.__bubbliReplyArchive!=='function')return null;return window.__bubbliReplyArchive("+JSONObject.quote(owner)+","+(chat==null?"null":JSONObject.quote(chat))+","+JSONObject.quote(message)+");})()";
  try{target.evaluateJavascript(js,result->{if(web!=target||!owner.equals(SmartReplyAI.owner())||!trusted(target)||result==null||"null".equals(result)){callback.done(null,"Imported workspace is unavailable. Reopen Bubbli.");return;}callback.done(result,null);});}catch(Exception e){callback.done(null,"Unable to read imported workspace.");}
 }
 private static boolean trusted(WebView view){String url=view.getUrl();if(url==null)return false;Uri u=Uri.parse(url);return "https".equals(u.getScheme())&&HOST.equals(u.getHost())&&u.getUserInfo()==null&&(u.getPort()==-1||u.getPort()==443);}
}
