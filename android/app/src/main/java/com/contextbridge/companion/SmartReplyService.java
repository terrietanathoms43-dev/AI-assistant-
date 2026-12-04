package com.contextbridge.companion;
import android.app.*;
import android.content.*;
import android.os.*;
import android.service.notification.*;
import java.util.*;
import java.security.MessageDigest;
import java.nio.charset.StandardCharsets;

public final class SmartReplyService extends NotificationListenerService {
 static final String PREF="bubbli.smart.replies",CHANNEL="bubbli_reply_suggestions";
 static SmartReplyService instance;
 static final Map<String,Item> inbox=new LinkedHashMap<>();
 static final Map<String,String> seen=new LinkedHashMap<>();
 static final Map<String,Long> lastAuto=new HashMap<>();
 static final ArrayDeque<String> history=new ArrayDeque<>();
 static long autoUntil=0;static String autoContact=null,ownerName="";
 static class Item {
  final String id,key,contact,title,text,fingerprint;final Notification.Action action;final long created;
  Item(String id,String key,String contact,String title,String text,String fingerprint,Notification.Action action){this.id=id;this.key=key;this.contact=contact;this.title=title;this.text=text;this.fingerprint=fingerprint;this.action=action;created=SystemClock.elapsedRealtime();}
 }
 static android.content.SharedPreferences prefs(Context c){return c.getSharedPreferences(PREF,Context.MODE_PRIVATE);}
 static boolean enabled(Context c){return prefs(c).getBoolean("suggestions",false);}
 static boolean allowed(Context c,String contact){return contact!=null&&prefs(c).getBoolean("chat."+contact,false);}
 static void stopAuto(){autoUntil=0;autoContact=null;ownerName="";}
 static boolean notificationsAllowed(Context c){return c.getSystemService(NotificationManager.class).areNotificationsEnabled()&&(Build.VERSION.SDK_INT<33||c.checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS)==android.content.pm.PackageManager.PERMISSION_GRANTED);}
 static void clear(Context c){stopAuto();for(Item i:new ArrayList<>(inbox.values()))c.getSystemService(NotificationManager.class).cancel(i.id,i.id.hashCode());inbox.clear();seen.clear();history.clear();lastAuto.clear();}
 static void approve(Context c,String contact,boolean allow){if(contact==null)return;prefs(c).edit().putBoolean("chat."+contact,allow).apply();if(!allow){if(contact.equals(autoContact))stopAuto();for(Item i:new ArrayList<>(inbox.values()))if(contact.equals(i.contact)){inbox.remove(i.id);c.getSystemService(NotificationManager.class).cancel(i.id,i.id.hashCode());}}}
 static String hash(String value){try{byte[] data=MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8));StringBuilder out=new StringBuilder();for(byte b:data)out.append(String.format(java.util.Locale.ROOT,"%02x",b&255));return out.toString();}catch(Exception e){return null;}}
 static String contact(StatusBarNotification sbn){String shortcut=sbn.getNotification().getShortcutId();return shortcut==null||shortcut.isEmpty()?null:hash(sbn.getPackageName()+":"+shortcut);}
 static Notification.MessagingStyle.Message latest(Notification n){try{if(n.extras==null||!Notification.MessagingStyle.class.getName().equals(n.extras.getString(Notification.EXTRA_TEMPLATE))||n.extras.getBoolean(Notification.EXTRA_IS_GROUP_CONVERSATION,false))return null;Parcelable[] messages=n.extras.getParcelableArray(Notification.EXTRA_MESSAGES);if(messages==null||messages.length==0||!(messages[messages.length-1] instanceof Bundle))return null;Bundle latest=(Bundle)messages[messages.length-1];Person sender=latest.getParcelable("sender_person");CharSequence body=latest.getCharSequence("text");if(sender==null||sender.getName()==null||body==null||latest.getString("type")!=null)return null;Notification.MessagingStyle.Message m=new Notification.MessagingStyle.Message(body,latest.getLong("time"),sender);if(m.getSenderPerson()==null||m.getText()==null||m.getText().length()==0||m.getText().length()>2000||m.getDataUri()!=null)return null;return m;}catch(Exception e){return null;}}
 static String fingerprint(StatusBarNotification sbn){Notification.MessagingStyle.Message m=latest(sbn.getNotification());if(m==null)return null;return hash(sbn.getKey()+":"+m.getTimestamp()+":"+m.getSenderPerson().getName()+":"+m.getText());}
 static Notification.Action replyAction(StatusBarNotification sbn){
  if(sbn.getNotification().actions==null)return null;
  for(Notification.Action a:sbn.getNotification().actions){
   if(a.actionIntent==null||!sbn.getPackageName().equals(a.actionIntent.getCreatorPackage())||a.getSemanticAction()!=Notification.Action.SEMANTIC_ACTION_REPLY||a.getRemoteInputs()==null)continue;
   for(RemoteInput input:a.getRemoteInputs())if(input.getAllowFreeFormInput())return a;
  }return null;
 }
 @Override public void onListenerConnected(){instance=this;stopAuto();}
 @Override public void onListenerDisconnected(){if(instance==this)instance=null;clear(this);}
 @Override public void onDestroy(){if(instance==this)instance=null;clear(this);super.onDestroy();}
 @Override public void onNotificationPosted(StatusBarNotification sbn){
  if(!enabled(this)||!notificationsAllowed(this)||!ReplyRules.whatsApp(sbn.getPackageName()))return;
  if((sbn.getNotification().flags&Notification.FLAG_GROUP_SUMMARY)!=0)return;
  Notification.MessagingStyle.Message m=latest(sbn.getNotification());if(m==null||!ReplyRules.fresh(System.currentTimeMillis(),m.getTimestamp()))return;
  String fp=fingerprint(sbn),contact=contact(sbn);if(fp==null||contact==null||fp.equals(seen.get(sbn.getKey())))return;
  Notification.Action action=replyAction(sbn);if(action==null)return;
  seen.put(sbn.getKey(),fp);while(seen.size()>128)seen.remove(seen.keySet().iterator().next());
  String title=String.valueOf(m.getSenderPerson().getName());if(title.length()>100)title=title.substring(0,100);
  for(Item old:new ArrayList<>(inbox.values()))if(old.key.equals(sbn.getKey())){inbox.remove(old.id);getSystemService(NotificationManager.class).cancel(old.id,old.id.hashCode());}
  Item item=new Item(UUID.randomUUID().toString(),sbn.getKey(),contact,title,allowed(this,contact)?m.getText().toString():"",fp,action);
  inbox.put(item.id,item);
  while(inbox.size()>30){Item old=inbox.remove(inbox.keySet().iterator().next());getSystemService(NotificationManager.class).cancel(old.id,old.id.hashCode());}
  if(!allowed(this,contact))return;
  long now=SystemClock.elapsedRealtime();
  if(now<autoUntil&&contact.equals(autoContact)&&now-lastAuto.getOrDefault(contact,-600000L)>300000){
   String reply=ReplyRules.automatic(item.text,ownerName);
   if(reply!=null&&send(item.id,reply,true)){lastAuto.put(contact,now);return;}
  }
  notifyItem(item);
 }
 @Override public void onNotificationRemoved(StatusBarNotification sbn){for(Item i:new ArrayList<>(inbox.values()))if(i.key.equals(sbn.getKey())){inbox.remove(i.id);getSystemService(NotificationManager.class).cancel(i.id,i.id.hashCode());}}
 void notifyItem(Item item){
  NotificationManager manager=getSystemService(NotificationManager.class);
  manager.createNotificationChannel(new NotificationChannel(CHANNEL,"WhatsApp reply suggestions",NotificationManager.IMPORTANCE_DEFAULT));
  Intent open=new Intent(this,SmartReplyActivity.class).putExtra("item",item.id).setData(android.net.Uri.parse("bubbli-reply://review/"+item.id));
  PendingIntent pi=PendingIntent.getActivity(this,item.id.hashCode(),open,PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
  String draft=ReplyRules.suggestions(item.text)[0];
  Notification publicVersion=new Notification.Builder(this,CHANNEL).setSmallIcon(R.drawable.brand).setContentTitle("Bubbli").setContentText("New private reply suggestion").build();
  Notification n=new Notification.Builder(this,CHANNEL).setSmallIcon(R.drawable.brand).setContentTitle("New WhatsApp message from "+item.title).setContentText(item.text).setStyle(new Notification.BigTextStyle().bigText(item.text+"\n\nSuggested reply: "+draft)).setVisibility(Notification.VISIBILITY_PRIVATE).setPublicVersion(publicVersion).setContentIntent(pi).addAction(new Notification.Action.Builder(null,"Review / edit reply",pi).build()).setAutoCancel(true).build();
  manager.notify(item.id,item.id.hashCode(),n);
 }
 static boolean send(String id,String text,boolean automatic){
  SmartReplyService svc=instance;Item item=inbox.get(id);
  if(svc==null||item==null||!enabled(svc)||!notificationsAllowed(svc)||!allowed(svc,item.contact)||item.text.isEmpty()||text==null||text.trim().isEmpty()||text.length()>1000||SystemClock.elapsedRealtime()-item.created>600000)return false;
  if(automatic&&(SystemClock.elapsedRealtime()>=autoUntil||!item.contact.equals(autoContact)||!text.equals(ReplyRules.automatic(item.text,ownerName))))return false;
  try{
   StatusBarNotification[] active=svc.getActiveNotifications(new String[]{item.key});
   if(active==null||active.length!=1||!ReplyRules.whatsApp(active[0].getPackageName())||!item.fingerprint.equals(fingerprint(active[0]))||!item.contact.equals(contact(active[0])))return false;
   Notification.Action action=replyAction(active[0]);if(action==null)return false;
   RemoteInput selected=null;for(RemoteInput input:action.getRemoteInputs())if(input.getAllowFreeFormInput()){selected=input;break;}if(selected==null)return false;
   Intent intent=new Intent();Bundle results=new Bundle();results.putCharSequence(selected.getResultKey(),text.trim());RemoteInput.addResultsToIntent(new RemoteInput[]{selected},intent,results);
   inbox.remove(id);svc.getSystemService(NotificationManager.class).cancel(item.id,item.id.hashCode());
   action.actionIntent.send(svc,0,intent);
   history.addFirst((automatic?"Automatic: ":"Approved: ")+item.title+" — "+text.trim()+" (submitted to WhatsApp; delivery not confirmed)");while(history.size()>30)history.removeLast();
   return true;
  }catch(Exception e){return false;}
 }
}
