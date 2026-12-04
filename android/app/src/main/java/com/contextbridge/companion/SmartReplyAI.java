package com.contextbridge.companion;
import android.os.*;
import org.json.*;
import java.net.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.*;
final class SmartReplyAI {
 static final String ENDPOINT="https://ai-assistant-mu-lyart.vercel.app/api/assistant/smart-replies";
 private static String token="";private static long expires=0;private static long generation=0;
 private static final ThreadPoolExecutor pool=new ThreadPoolExecutor(2,2,30,TimeUnit.SECONDS,new ArrayBlockingQueue<>(8),new ThreadPoolExecutor.AbortPolicy());
 private static final Handler main=new Handler(Looper.getMainLooper());
 static String owner(){return connected()?token.split("\\.")[0]:null;}
 static boolean connected(){return !token.isEmpty()&&System.currentTimeMillis()/1000<expires;}
 static void connect(String value,long expiry){if(value==null||value.length()>512||!value.matches("[A-Za-z0-9_.-]+")||expiry<=System.currentTimeMillis()/1000||expiry>System.currentTimeMillis()/1000+3700)return;token=value;expires=expiry;generation++;}
 static void disconnect(){token="";expires=0;generation++;}
 interface Callback{void done(String[] drafts,String acknowledgement,String error,int total,int included);}
 static void generate(String message,JSONArray context,JSONArray archive,int archiveTotal,Callback cb){
  if(!connected()){cb.done(null,null,"Connect AI from Bubbli Settings.",0,0);return;}
  final String credential=token;final long epoch=generation;
  try{pool.execute(()->{
   String[] drafts=null;String ack=null,error=null;int total=0,included=0;
   java.net.HttpURLConnection connection=null;
   try{
    JSONObject payload=new JSONObject().put("action","suggest").put("consent",true).put("message",message).put("context",context).put("archive",archive).put("archiveTotal",archiveTotal);
    byte[] bytes=payload.toString().getBytes(StandardCharsets.UTF_8);
    connection=(HttpURLConnection)new URL(ENDPOINT).openConnection();connection.setInstanceFollowRedirects(false);connection.setConnectTimeout(10000);connection.setReadTimeout(45000);connection.setRequestMethod("POST");connection.setDoOutput(true);connection.setRequestProperty("Content-Type","application/json");connection.setRequestProperty("Authorization","Bearer "+credential);connection.setFixedLengthStreamingMode(bytes.length);
    try(OutputStream out=connection.getOutputStream()){out.write(bytes);}
    int status=connection.getResponseCode();if(status!=200)throw new IOException(status==401?"Connect AI again from Settings.":"AI is unavailable. Try again.");
    ByteArrayOutputStream out=new ByteArrayOutputStream();try(InputStream in=connection.getInputStream()){byte[] buf=new byte[2048];int count;while((count=in.read(buf))!=-1){if(out.size()+count>16000)throw new IOException();out.write(buf,0,count);}}
    JSONObject result=new JSONObject(out.toString("UTF-8"));JSONArray list=result.getJSONArray("suggestions");if(list.length()!=2)throw new IOException();drafts=new String[]{list.getString(0),list.getString(1)};for(String d:drafts)if(d.trim().isEmpty()||d.length()>1000)throw new IOException();total=result.optInt("archiveTotal");included=result.optInt("archiveIncluded");ack=result.isNull("acknowledgement")?null:result.getString("acknowledgement");
   }catch(Exception e){drafts=null;ack=null;error="Connect AI again from Settings.".equals(e.getMessage())?e.getMessage():"AI could not generate replies. Try again.";}finally{if(connection!=null)connection.disconnect();}
   final String[] d=drafts;final String a=ack,err=error;final int all=total,used=included;main.post(()->{if(epoch==generation&&connected())cb.done(d,a,err,all,used);else cb.done(null,null,"AI connection expired or disconnected.",0,0);});
  });}catch(RejectedExecutionException e){cb.done(null,null,"Too many pending messages. Retry shortly.",0,0);}
 }
}
