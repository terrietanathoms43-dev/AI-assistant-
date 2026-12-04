package com.contextbridge.companion;
import android.app.*;
import android.content.*;
import android.os.*;
import android.provider.Settings;
import android.view.*;
import android.widget.*;
import java.util.*;
public final class SmartReplyActivity extends Activity{
 LinearLayout root;String selected;
 @Override public void onCreate(Bundle b){super.onCreate(b);selected=getIntent().getStringExtra("item");}
 @Override public void onResume(){super.onResume();SmartReplyService.scan();render();}
 @Override public void onRequestPermissionsResult(int request,String[] permissions,int[] results){super.onRequestPermissionsResult(request,permissions,results);render();}
 void text(String s){TextView t=new TextView(this);t.setText(s);t.setTextSize(15);t.setPadding(0,10,0,10);root.addView(t);}
 void button(String s,Runnable r){Button b=new Button(this);b.setAllCaps(false);b.setText(s);b.setOnClickListener(v->r.run());root.addView(b);}
 void render(){
  ScrollView scroll=new ScrollView(this);root=new LinearLayout(this);root.setOrientation(LinearLayout.VERTICAL);int p=(int)(16*getResources().getDisplayMetrics().density);root.setPadding(p,p,p,p);
  root.setOnApplyWindowInsetsListener((v,i)->{if(Build.VERSION.SDK_INT>=30){android.graphics.Insets bars=i.getInsets(WindowInsets.Type.systemBars());v.setPadding(p+bars.left,p+bars.top,p+bars.right,p+bars.bottom);}return i;});scroll.addView(root);setContentView(scroll);
  text("Bubbli • Smart replies");text("AI-generated suggestions for approved WhatsApp chats. Approved incoming messages and recent available notification context are sent to Bubbli’s OpenAI service. Other notifications are ignored. Settings apply to this device.");
  text(SmartReplyAI.connected()?"AI connected (temporary session)":"AI disconnected. Sign in, then open Smart Replies from Bubbli Settings to connect.");
  if(SmartReplyAI.connected())button("Disconnect AI",()->{SmartReplyService.clear(this);render();});
  boolean on=SmartReplyService.enabled(this);
  text(on?"Smart suggestions: On":"Smart suggestions: Off");
  button(on?"Turn suggestions off":"Enable smart suggestions",()->{
   if(on){SmartReplyService.prefs(this).edit().putBoolean("suggestions",false).apply();SmartReplyService.clear(this);render();}
   else new AlertDialog.Builder(this).setTitle("Enable private reply suggestions?").setMessage("Bubbli will inspect new WhatsApp notifications locally and show chat names for approval. For approved chats, message text and recent notification context are sent to OpenAI to generate replies. It never sends without your approval unless you separately authorize temporary auto-reply.").setNegativeButton("Cancel",null).setPositiveButton("Enable",(d,w)->{SmartReplyService.prefs(this).edit().putBoolean("suggestions",true).apply();if(Build.VERSION.SDK_INT>=33&&checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS)!=android.content.pm.PackageManager.PERMISSION_GRANTED)requestPermissions(new String[]{android.Manifest.permission.POST_NOTIFICATIONS},1);render();}).show();
  });
  text(SmartReplyService.instance==null?"Notification access: not connected":"Notification access: connected");
  button("Manage Android notification access",()->startActivity(new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)));
  if(!SmartReplyService.notificationsAllowed(this))button("Allow Bubbli notifications",()->{if(Build.VERSION.SDK_INT>=33)requestPermissions(new String[]{android.Manifest.permission.POST_NOTIFICATIONS},1);else startActivity(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE,getPackageName()));});
  boolean background=SmartReplyService.background(this);
  text(background?"Background AI: On — generate suggestions as messages arrive.":"Background AI: Off — receive message alerts and generate suggestions when you choose.");
  button(background?"Turn background AI off":"Enable background AI",()->{if(background){SmartReplyService.setBackground(this,false);render();}else new AlertDialog.Builder(this).setTitle("Enable background AI?").setMessage("Bubbli will send approved incoming messages and available recent chat context to OpenAI even while you are using another app. Automatic sending remains off unless separately authorized.").setNegativeButton("Cancel",null).setPositiveButton("Enable",(d,w)->{SmartReplyService.setBackground(this,true);render();}).show();});
  if(SystemClock.elapsedRealtime()<SmartReplyService.autoUntil){text("Automatic replies: temporarily ON for one approved chat.");button("Stop automatic replies now",()->{SmartReplyService.stopAuto();render();});}else{text("Automatic replies: OFF");SmartReplyService.stopAuto();}
  if(!on||!SmartReplyAI.connected()){button("Back",this::finish);return;}
  button("Refresh recent chats",this::render);
  button("Forget approved chats and stop replies",()->new AlertDialog.Builder(this).setTitle("Reset reply permissions?").setMessage("This removes all approved WhatsApp chats on this device.").setNegativeButton("Cancel",null).setPositiveButton("Reset",(d,w)->{SmartReplyService.prefs(this).edit().clear().apply();SmartReplyService.clear(this);SmartReplyService.history.clear();render();}).show());
  SmartReplyService.Item item=SmartReplyService.inbox.get(selected);
  if(item!=null&&SmartReplyService.allowed(this,item.contact)&&!item.text.isEmpty()){review(item);}
  else if(selected!=null)text("This suggestion is no longer available. Check the current WhatsApp message.");
  text("Recent chats (new messages only)");
  text(SmartReplyService.lastStatus);button("Check current WhatsApp notifications",()->{SmartReplyService.scan();render();});
  if(SmartReplyService.inbox.isEmpty())text("No compatible new WhatsApp notifications yet. Keep notification access enabled and ask a contact to message you.");
  for(SmartReplyService.Item i:new ArrayList<>(SmartReplyService.inbox.values())){
   boolean approved=SmartReplyService.allowed(this,i.contact);text(i.title+(approved?" • Approved":" • Not approved"));
   if(!approved)button("Approve "+i.title,()->new AlertDialog.Builder(this).setTitle("Allow suggestions for "+i.title+"?").setMessage("Current and future supported messages from this conversation will receive suggestions. Their text and recent notification context may be sent to OpenAI for generating replies.").setNegativeButton("Cancel",null).setPositiveButton("Approve",(d,w)->{SmartReplyService.approveCurrent(this,i);render();}).show());
   else{
    text(SmartReplyService.linked(this,i.contact)==null?"Imported history: not linked":"Imported history: linked");
    button("Link imported conversation",()->link(i));
    if(SmartReplyService.linked(this,i.contact)!=null)button("Unlink imported conversation",()->{SmartReplyService.link(this,i.contact,null);render();});
    if(!i.text.isEmpty())button("Review reply",()->{selected=i.id;render();});
    button("Stop suggestions for this chat",()->{SmartReplyService.approve(this,i.contact,false);selected=null;render();});
    if(background)button("Enable temporary auto-reply for this chat",()->auto(i));
   }
  }
  text("Recent submitted replies (this app session only)");for(String line:SmartReplyService.history)text(line);
  button("Back",this::finish);
 }
 void review(SmartReplyService.Item i){
  text("Message from "+i.title+": "+i.text);text(i.context.length()+" recent notification messages. "+(SmartReplyService.linked(this,i.contact)==null?"Link imported history for older context.":i.drafts==null?"Linked imported history will be read for this request.":"Imported history: "+i.archiveIncluded+" of "+i.archiveTotal+" messages included, selected across the whole archive."));EditText edit=new EditText(this);edit.setInputType(android.text.InputType.TYPE_CLASS_TEXT|android.text.InputType.TYPE_TEXT_FLAG_MULTI_LINE);edit.setText(i.drafts==null?"":i.drafts[0]);root.addView(edit);
  if(i.drafts!=null)for(String draft:i.drafts)button(draft,()->edit.setText(draft));else{text(i.generating?"Generating AI replies…":i.error==null?"Tap Generate to create AI suggestions.":i.error);button("Generate / retry AI suggestions",()->{SmartReplyService.retry(i.id);render();});}
  button("Refresh suggestions",this::render);
  button("Send approved reply",()->{String draft=edit.getText().toString().trim();if(draft.isEmpty()){Toast.makeText(this,"Generate or enter a reply first.",Toast.LENGTH_SHORT).show();return;}new AlertDialog.Builder(this).setTitle("Send to "+i.title+"?").setMessage(draft).setNegativeButton("Cancel",null).setPositiveButton("Send",(d,w)->{boolean sent=SmartReplyService.send(i.id,draft,false);if(sent){Toast.makeText(this,"Reply submitted to WhatsApp; delivery not confirmed.",Toast.LENGTH_LONG).show();selected=null;render();}else{new AlertDialog.Builder(this).setTitle("Direct reply unavailable").setMessage(SmartReplyService.sendError).setNegativeButton("Keep draft",null).setPositiveButton("Open WhatsApp",(dd,ww)->shareDraft(draft)).show();}}).show();});
  button("Open WhatsApp with draft",()->{String draft=edit.getText().toString().trim();if(!draft.isEmpty())shareDraft(draft);else Toast.makeText(this,"Generate or enter a reply first.",Toast.LENGTH_SHORT).show();});
  button("Dismiss suggestion",()->{SmartReplyService.inbox.remove(i.id);getSystemService(NotificationManager.class).cancel(i.id,i.id.hashCode());selected=null;render();});
 }
 void shareDraft(String draft){
  new AlertDialog.Builder(this).setTitle("Continue in WhatsApp?").setMessage("Select the intended recipient and confirm sending in WhatsApp. Bubbli will not send to a guessed contact.").setNegativeButton("Cancel",null).setPositiveButton("Continue",(d,w)->{
   Intent intent=new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT,draft);
   try{startActivity(new Intent(intent).setPackage("com.whatsapp"));}catch(ActivityNotFoundException e){try{startActivity(new Intent(intent).setPackage("com.whatsapp.w4b"));}catch(ActivityNotFoundException ignored){Toast.makeText(this,"WhatsApp is not available.",Toast.LENGTH_LONG).show();}}
  }).show();
 }
 void link(SmartReplyService.Item i){
  SmartReplyArchive.request(null,(raw,error)->{
   if(isFinishing()||isDestroyed())return;
   if(error!=null){Toast.makeText(this,error,Toast.LENGTH_LONG).show();return;}
   try{org.json.JSONArray list=new org.json.JSONArray(raw);if(list.length()==0){Toast.makeText(this,"No individual imported chats in this signed-in workspace. Restore or import your chats first.",Toast.LENGTH_LONG).show();return;}
    String[] labels=new String[list.length()],ids=new String[list.length()];for(int j=0;j<list.length();j++){org.json.JSONObject row=list.getJSONObject(j);ids[j]=row.getString("id");labels[j]=row.getString("label")+" ("+row.getInt("count")+" messages, "+ids[j].substring(Math.max(0,ids[j].length()-6))+")";}
    new AlertDialog.Builder(this).setTitle("Link the exact conversation for "+i.title).setItems(labels,(d,w)->new AlertDialog.Builder(this).setTitle("Confirm chat link").setMessage("You are linking "+labels[w]+" to WhatsApp chat "+i.title+". Its imported history may be sent to OpenAI when generating replies. Verify the contact before continuing.").setNegativeButton("Cancel",null).setPositiveButton("Link",(dialog,which)->{SmartReplyService.link(this,i.contact,ids[w]);render();}).show()).setNegativeButton("Cancel",null).show();
   }catch(Exception e){Toast.makeText(this,"Could not read imported chats.",Toast.LENGTH_LONG).show();}
  });
 }
 void auto(SmartReplyService.Item i){
  EditText name=new EditText(this);name.setHint("Your display name");
  new AlertDialog.Builder(this).setTitle("Auto-reply to "+i.title+" for 30 minutes?").setMessage("Only simple greetings and thanks can receive an AI-selected, safety-checked Bubbli acknowledgement. All other messages still require approval. Automatic replies stop when notification access disconnects or the process closes.").setView(name).setNegativeButton("Cancel",null).setPositiveButton("Enable",(d,w)->{String n=name.getText().toString().trim();if(n.isEmpty()||n.length()>60||!SmartReplyService.background(this)||!SmartReplyService.allowed(this,i.contact)||!SmartReplyService.enabled(this)||SmartReplyService.instance==null){Toast.makeText(this,"Enter your name and connect notification access.",Toast.LENGTH_LONG).show();return;}SmartReplyService.ownerName=n;SmartReplyService.autoContact=i.contact;SmartReplyService.autoUntil=SystemClock.elapsedRealtime()+1800000;render();}).show();
 }
}
