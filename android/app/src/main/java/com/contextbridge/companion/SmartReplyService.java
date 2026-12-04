package com.contextbridge.companion;
import android.app.*;
import android.content.*;
import android.os.*;
import android.service.notification.*;
import java.util.*;
import java.security.MessageDigest;
import java.nio.charset.StandardCharsets;

public final class SmartReplyService extends NotificationListenerService {
 static final String PREF="bubbli.smart.replies.ai.v1",CHANNEL="bubbli_reply_suggestions";
 static SmartReplyService instance;
 static String lastStatus="Waiting for a compatible WhatsApp notification.";
 static String sendError="";
 static final Map<String,Item> inbox=new LinkedHashMap<>();
 static final Map<String,String> seen=new LinkedHashMap<>();
 static final Map<String,Long> lastAuto=new HashMap<>();
 static final Map<String,TreeMap<Long,LinkedHashMap<String,org.json.JSONObject>>> recentChats=new LinkedHashMap<>();
 static long backgroundEpoch=0;
 static String linked(Context c,String contact){String owner=SmartReplyAI.owner();return owner==null?null:prefs(c).getString("archive."+owner+"."+contact,null);}
 static void link(Context c,String contact,String chat){String owner=SmartReplyAI.owner();if(owner==null||!allowed(c,contact))return;stopAuto();backgroundEpoch++;android.content.SharedPreferences.Editor edit=prefs(c).edit();String key="archive."+owner+"."+contact;if(chat==null)edit.remove(key);else edit.putString(key,chat);edit.apply();for(Item i:inbox.values())if(contact.equals(i.contact)){i.drafts=null;i.acknowledgement=null;i.error=null;}}

 static boolean background(Context c){return prefs(c).getBoolean("background_ai",false);}
 static void setBackground(Context c,boolean enabled){prefs(c).edit().putBoolean("background_ai",enabled).apply();backgroundEpoch++;if(!enabled)stopAuto();}
 static final ArrayDeque<String> history=new ArrayDeque<>();
 static long autoUntil=0;static String autoContact=null,ownerName="";
 static class Item {
  final String id,key,contact,title,text,fingerprint;final Notification.Action action;final long created;String[] drafts;String acknowledgement,error;int archiveTotal,archiveIncluded;boolean generating;org.json.JSONArray context=new org.json.JSONArray();
  Item(String id,String key,String contact,String title,String text,String fingerprint,Notification.Action action){this.id=id;this.key=key;this.contact=contact;this.title=title;this.text=text;this.fingerprint=fingerprint;this.action=action;created=SystemClock.elapsedRealtime();}
 }
 static android.content.SharedPreferences prefs(Context c){return c.getSharedPreferences(PREF,Context.MODE_PRIVATE);}
 static boolean enabled(Context c){return prefs(c).getBoolean("suggestions",false);}
 static boolean allowed(Context c,String contact){String owner=SmartReplyAI.owner();return owner!=null&&contact!=null&&prefs(c).getBoolean("chat."+owner+"."+contact,false);}
 static void stopAuto(){autoUntil=0;autoContact=null;ownerName="";}
 static boolean notificationsAllowed(Context c){return c.getSystemService(NotificationManager.class).areNotificationsEnabled()&&(Build.VERSION.SDK_INT<33||c.checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS)==android.content.pm.PackageManager.PERMISSION_GRANTED);}
 static void clear(Context c){stopAuto();SmartReplyAI.disconnect();for(Item i:new ArrayList<>(inbox.values()))c.getSystemService(NotificationManager.class).cancel(i.id,i.id.hashCode());inbox.clear();seen.clear();history.clear();lastAuto.clear();recentChats.clear();backgroundEpoch++;}
 static void approve(Context c,String contact,boolean allow){String owner=SmartReplyAI.owner();if(contact==null||owner==null)return;android.content.SharedPreferences.Editor edit=prefs(c).edit().putBoolean("chat."+owner+"."+contact,allow);if(!allow)edit.remove("archive."+owner+"."+contact);edit.apply();if(!allow){recentChats.remove(owner+":"+contact);if(contact.equals(autoContact))stopAuto();for(Item i:new ArrayList<>(inbox.values()))if(contact.equals(i.contact)){inbox.remove(i.id);c.getSystemService(NotificationManager.class).cancel(i.id,i.id.hashCode());}}}
 static String hash(String value){try{byte[] data=MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8));StringBuilder out=new StringBuilder();for(byte b:data)out.append(String.format(java.util.Locale.ROOT,"%02x",b&255));return out.toString();}catch(Exception e){return null;}}
 static String contact(StatusBarNotification sbn){
  String shortcut=sbn.getNotification().getShortcutId();
  if(shortcut!=null&&!shortcut.isEmpty())return hash(sbn.getPackageName()+":"+shortcut);
  Notification.MessagingStyle.Message m=latest(sbn.getNotification());if(m==null)return null;
  Person p=m.getSenderPerson();String identity=p.getKey();if(identity==null||identity.isEmpty())identity=p.getUri();
  // Never approve a contact based on a display name or a reusable notification ID.
  return identity==null||identity.isEmpty()?null:hash(sbn.getPackageName()+":"+sbn.getUser().getIdentifier()+":person:"+identity);
 }
 static Notification.MessagingStyle.Message latest(Notification n){try{if(n.extras==null||!Notification.MessagingStyle.class.getName().equals(n.extras.getString(Notification.EXTRA_TEMPLATE))||n.extras.getBoolean(Notification.EXTRA_IS_GROUP_CONVERSATION,false)||(!n.extras.containsKey(Notification.EXTRA_IS_GROUP_CONVERSATION)&&n.extras.getCharSequence(Notification.EXTRA_CONVERSATION_TITLE)!=null))return null;Parcelable[] messages=n.extras.getParcelableArray(Notification.EXTRA_MESSAGES);if(messages==null||messages.length==0||!(messages[messages.length-1] instanceof Bundle))return null;Bundle latest=(Bundle)messages[messages.length-1];Person sender=latest.getParcelable("sender_person");CharSequence body=latest.getCharSequence("text");if(sender==null||sender.getName()==null||body==null||latest.getString("type")!=null)return null;Person self=n.extras.getParcelable(Notification.EXTRA_MESSAGING_PERSON);if(self!=null&&samePerson(sender,self))return null;Notification.MessagingStyle.Message m=new Notification.MessagingStyle.Message(body,latest.getLong("time"),sender);if(m.getSenderPerson()==null||m.getText()==null||m.getText().length()==0||m.getText().length()>2000||m.getDataUri()!=null)return null;return m;}catch(Exception e){return null;}}
 static boolean samePerson(Person a,Person b){
  if(a.getKey()!=null&&!a.getKey().isEmpty()&&a.getKey().equals(b.getKey()))return true;
  if(a.getUri()!=null&&!a.getUri().isEmpty()&&a.getUri().equals(b.getUri()))return true;
  return false;
 }
 static String fingerprint(StatusBarNotification sbn){Notification.MessagingStyle.Message m=latest(sbn.getNotification());if(m==null)return null;return hash(sbn.getKey()+":"+m.getTimestamp()+":"+m.getSenderPerson().getName()+":"+m.getText());}
 static Notification.Action replyAction(StatusBarNotification sbn,boolean strict){
  if(sbn.getNotification().actions==null)return null;
  ArrayList<Notification.Action> exact=new ArrayList<>(),fallback=new ArrayList<>();
  for(Notification.Action a:sbn.getNotification().actions){
   if(a.actionIntent==null||!sbn.getPackageName().equals(a.actionIntent.getCreatorPackage())||a.getRemoteInputs()==null||(Build.VERSION.SDK_INT>=31&&a.actionIntent.isImmutable()))continue;
   if(Build.VERSION.SDK_INT>=31&&a.isAuthenticationRequired())continue;
   int free=0;for(RemoteInput input:a.getRemoteInputs())if(input.getAllowFreeFormInput())free++;
   if(free!=1)continue;
   if(a.getSemanticAction()==Notification.Action.SEMANTIC_ACTION_REPLY)exact.add(a);
   else if(!strict&&a.getSemanticAction()==Notification.Action.SEMANTIC_ACTION_NONE&&ReplyRules.replyLabel(String.valueOf(a.title)))fallback.add(a);
  }
  if(exact.size()==1)return exact.get(0);if(!exact.isEmpty())return null;
  return fallback.size()==1?fallback.get(0):null;
 }
 static void scan(){
  SmartReplyService svc=instance;if(svc==null)return;
  try{StatusBarNotification[] all=svc.getActiveNotifications();if(all!=null)for(StatusBarNotification sbn:all)if(ReplyRules.whatsApp(sbn.getPackageName()))svc.onNotificationPosted(sbn);}catch(Exception ignored){}
 }
 static void approveCurrent(Context c,Item item){
  approve(c,item.contact,true);seen.remove(item.key);scan();
 }
 @Override public void onListenerConnected(){instance=this;stopAuto();scan();}
 @Override public void onListenerDisconnected(){if(instance==this)instance=null;clear(this);}
 @Override public void onDestroy(){if(instance==this)instance=null;clear(this);super.onDestroy();}
 @Override public void onNotificationPosted(StatusBarNotification sbn){
  if(!enabled(this)||!SmartReplyAI.connected()||!notificationsAllowed(this)||!ReplyRules.whatsApp(sbn.getPackageName()))return;
  if((sbn.getNotification().flags&Notification.FLAG_GROUP_SUMMARY)!=0)return;
  Notification.MessagingStyle.Message m=latest(sbn.getNotification());if(m==null){lastStatus="WhatsApp notification is not a supported private text message.";return;}if(!ReplyRules.fresh(System.currentTimeMillis(),m.getTimestamp())){lastStatus="Waiting for a fresh incoming WhatsApp message.";return;}
  String fp=fingerprint(sbn),contact=contact(sbn);if(fp==null||contact==null){lastStatus="WhatsApp did not provide a stable private conversation identity.";return;}if(fp.equals(seen.get(sbn.getKey())))return;
  Notification.Action action=replyAction(sbn,false);lastStatus=action==null?"Message available; direct reply not exposed by WhatsApp. Use the reviewed WhatsApp handoff.":"Compatible WhatsApp message available.";
  seen.put(sbn.getKey(),fp);while(seen.size()>128)seen.remove(seen.keySet().iterator().next());
  String title=String.valueOf(m.getSenderPerson().getName());if(title.length()>100)title=title.substring(0,100);
  for(Item old:new ArrayList<>(inbox.values()))if(old.key.equals(sbn.getKey())){inbox.remove(old.id);getSystemService(NotificationManager.class).cancel(old.id,old.id.hashCode());}
  Item item=new Item(UUID.randomUUID().toString(),sbn.getKey(),contact,title,allowed(this,contact)?m.getText().toString():"",fp,action);
  inbox.put(item.id,item);
  while(inbox.size()>30){Item old=inbox.remove(inbox.keySet().iterator().next());getSystemService(NotificationManager.class).cancel(old.id,old.id.hashCode());}
  if(!allowed(this,contact)){lastStatus="Approve this contact in Smart Replies to continue.";return;}
  item.context=context(sbn.getNotification(),contact);if(background(this))generate(item,true);else notifyItem(item);
 }
 static org.json.JSONArray context(Notification n,String contact){
  org.json.JSONArray out=new org.json.JSONArray();String owner=SmartReplyAI.owner();if(owner==null||!allowed(instance,contact))return out;
  String key=owner+":"+contact;
  TreeMap<Long,LinkedHashMap<String,org.json.JSONObject>> chat=recentChats.remove(key);if(chat==null)chat=new TreeMap<>();recentChats.put(key,chat);
  while(recentChats.size()>20)recentChats.remove(recentChats.keySet().iterator().next());
  try{
   Parcelable[] rows=n.extras.getParcelableArray(Notification.EXTRA_MESSAGES);if(rows==null)return out;
   long latestTime=0;String latestKey=null;
   for(int j=0;j<rows.length;j++){if(!(rows[j] instanceof Bundle))continue;Bundle b=(Bundle)rows[j];CharSequence text=b.getCharSequence("text");long time=b.getLong("time");if(text==null||text.length()==0||text.length()>2000||b.getString("type")!=null||time<=0)continue;
    String role=b.getParcelable("sender_person")==null?"unknown":"incoming";String fingerprint=hash(role+":"+text);if(fingerprint==null)continue;
    chat.computeIfAbsent(time,t->new LinkedHashMap<>()).put(fingerprint,new org.json.JSONObject().put("role",role).put("text",text.toString()));if(j==rows.length-1){latestTime=time;latestKey=fingerprint;}
   }
   int count=0;for(Map<String,org.json.JSONObject> bucket:chat.values())count+=bucket.size();
   while(count>251&&!chat.isEmpty()){Map<String,org.json.JSONObject> first=chat.firstEntry().getValue();first.remove(first.keySet().iterator().next());count--;if(first.isEmpty())chat.pollFirstEntry();}
   ArrayList<org.json.JSONObject> selected=new ArrayList<>();int chars=0;
   outer:for(Map.Entry<Long,LinkedHashMap<String,org.json.JSONObject>> entry:chat.descendingMap().entrySet()){
    ArrayList<Map.Entry<String,org.json.JSONObject>> bucket=new ArrayList<>(entry.getValue().entrySet());Collections.reverse(bucket);
    for(Map.Entry<String,org.json.JSONObject> row:bucket){if(entry.getKey()>latestTime||(entry.getKey()==latestTime&&row.getKey().equals(latestKey)))continue;
     int length=row.getValue().toString().length()+1;if(selected.size()>=250||chars+length>499000)break outer;selected.add(row.getValue());chars+=length;}
   }
   Collections.reverse(selected);for(org.json.JSONObject row:selected)out.put(row);
  }catch(Exception ignored){}return out;
 }
 static void retry(String id){Item item=inbox.get(id);if(instance!=null&&item!=null)instance.generate(item,false);}
 void generate(Item item,boolean inBackground){
  if(!enabled(this)||!allowed(this,item.contact)||item.generating||item.text.isEmpty()||(inBackground&&!background(this)))return;
  final long epoch=backgroundEpoch;
  item.generating=true;item.error=null;notifyItem(item);
  String linkedId=linked(this,item.contact);
  SmartReplyArchive.load(linkedId,item.text,(archive,archiveTotal,archiveError)->{
   if(instance!=this||inbox.get(item.id)!=item||!enabled(this)||!allowed(this,item.contact)||!Objects.equals(linkedId,linked(this,item.contact))){item.generating=false;return;}
   if(inBackground&&(epoch!=backgroundEpoch||!background(this))){item.generating=false;return;}
   if(archiveError!=null){item.generating=false;item.error=archiveError;notifyItem(item);return;}
   SmartReplyAI.generate(item.text,item.context,archive,archiveTotal,(drafts,ack,error,total,included)->{
   if(instance!=this||inbox.get(item.id)!=item||!enabled(this)||!allowed(this,item.contact))return;
   item.generating=false;
   if(inBackground&&(epoch!=backgroundEpoch||!background(this))){item.error=null;notifyItem(item);return;}
   if(!Objects.equals(linkedId,linked(this,item.contact)))return;
   item.drafts=drafts;item.acknowledgement=ack;item.error=error;item.archiveTotal=total;item.archiveIncluded=included;
   long now=SystemClock.elapsedRealtime();
   String reply=autoText(item);
   if(inBackground&&background(this)&&reply!=null&&now<autoUntil&&item.contact.equals(autoContact)&&now-lastAuto.getOrDefault(item.contact,-600000L)>300000&&send(item.id,reply,true)){lastAuto.put(item.contact,now);return;}
   notifyItem(item);
   });
  });
 }
 static String autoText(Item item){
  if(item.drafts==null||ReplyRules.automatic(item.text,ownerName)==null||item.acknowledgement==null)return null;
  String a=item.acknowledgement;
  if(!Arrays.asList("Hello! Thanks for reaching out.","Hi! Thanks for your message.","Thanks for reaching out!","You're welcome!","No problem at all.").contains(a))return null;
  return "Hey! Bubbli here, replying on behalf of "+ownerName.trim()+". "+a;
 }
 @Override public void onNotificationRemoved(StatusBarNotification sbn){for(Item i:new ArrayList<>(inbox.values()))if(i.key.equals(sbn.getKey())){inbox.remove(i.id);getSystemService(NotificationManager.class).cancel(i.id,i.id.hashCode());}}
 void notifyItem(Item item){
  NotificationManager manager=getSystemService(NotificationManager.class);
  manager.createNotificationChannel(new NotificationChannel(CHANNEL,"WhatsApp reply suggestions",NotificationManager.IMPORTANCE_DEFAULT));
  Intent open=new Intent(this,SmartReplyActivity.class).putExtra("item",item.id).setData(android.net.Uri.parse("bubbli-reply://review/"+item.id));
  PendingIntent pi=PendingIntent.getActivity(this,item.id.hashCode(),open,PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
  String draft=item.drafts!=null?item.drafts[0]:item.generating?"Bubbli is preparing AI suggestions…":item.error!=null?item.error:"Tap to generate AI replies.";
  Notification publicVersion=new Notification.Builder(this,CHANNEL).setSmallIcon(R.drawable.brand).setContentTitle("Bubbli").setContentText("New private reply suggestion").build();
  Notification n=new Notification.Builder(this,CHANNEL).setSmallIcon(R.drawable.brand).setContentTitle("New WhatsApp message from "+item.title).setContentText(item.text).setStyle(new Notification.BigTextStyle().bigText(item.text+"\n\nSuggested reply: "+draft)).setVisibility(Notification.VISIBILITY_PRIVATE).setPublicVersion(publicVersion).setContentIntent(pi).addAction(new Notification.Action.Builder(null,"Review / edit reply",pi).build()).setAutoCancel(true).build();
  manager.notify(item.id,item.id.hashCode(),n);
 }
 static boolean send(String id,String text,boolean automatic){
  sendError="Reply unavailable. Open WhatsApp to confirm and send your draft.";
  SmartReplyService svc=instance;Item item=inbox.get(id);
  if(svc==null||item==null||!enabled(svc)||!notificationsAllowed(svc)||!allowed(svc,item.contact)||item.text.isEmpty()||text==null||text.trim().isEmpty()||text.length()>1000||SystemClock.elapsedRealtime()-item.created>600000)return false;
  if(automatic&&(!background(svc)||SystemClock.elapsedRealtime()>=autoUntil||!item.contact.equals(autoContact)||!text.equals(autoText(item))))return false;
  try{
   StatusBarNotification[] active=svc.getActiveNotifications(new String[]{item.key});
   if(active==null||active.length!=1||!ReplyRules.whatsApp(active[0].getPackageName())||!item.fingerprint.equals(fingerprint(active[0]))||!item.contact.equals(contact(active[0])))return false;
   if(automatic&&(!active[0].getNotification().extras.containsKey(Notification.EXTRA_IS_GROUP_CONVERSATION)||active[0].getNotification().extras.getBoolean(Notification.EXTRA_IS_GROUP_CONVERSATION)||active[0].getNotification().getShortcutId()==null))return false;
   Notification.Action action=replyAction(active[0],automatic);if(action==null){sendError="WhatsApp has not exposed a usable direct-reply action. Use Open WhatsApp with draft.";return false;}
   RemoteInput selected=null;for(RemoteInput input:action.getRemoteInputs())if(input.getAllowFreeFormInput()){selected=input;break;}if(selected==null)return false;
   Intent intent=new Intent();Bundle results=new Bundle();results.putCharSequence(selected.getResultKey(),text.trim());RemoteInput.addResultsToIntent(new RemoteInput[]{selected},intent,results);RemoteInput.setResultsSource(intent,RemoteInput.SOURCE_FREE_FORM_INPUT);
   action.actionIntent.send(svc,0,intent);
   inbox.remove(id);svc.getSystemService(NotificationManager.class).cancel(item.id,item.id.hashCode());sendError="";
   history.addFirst((automatic?"Automatic: ":"Approved: ")+item.title+" — "+text.trim()+" (submitted to WhatsApp; delivery not confirmed)");while(history.size()>30)history.removeLast();
   return true;
  }catch(Exception e){sendError="Android did not accept the reply request. Your draft is preserved.";return false;}
 }
}
