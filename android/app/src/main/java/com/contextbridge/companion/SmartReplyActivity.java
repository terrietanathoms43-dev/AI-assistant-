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
 @Override public void onCreate(Bundle b){super.onCreate(b);getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);selected=getIntent().getStringExtra("item");}
 @Override public void onResume(){super.onResume();render();}
 @Override public void onRequestPermissionsResult(int request,String[] permissions,int[] results){super.onRequestPermissionsResult(request,permissions,results);render();}
 void text(String s){TextView t=new TextView(this);t.setText(s);t.setTextSize(15);t.setPadding(0,10,0,10);root.addView(t);}
 void button(String s,Runnable r){Button b=new Button(this);b.setAllCaps(false);b.setText(s);b.setOnClickListener(v->r.run());root.addView(b);}
 void render(){
  ScrollView scroll=new ScrollView(this);root=new LinearLayout(this);root.setOrientation(LinearLayout.VERTICAL);int p=(int)(16*getResources().getDisplayMetrics().density);root.setPadding(p,p,p,p);
  root.setOnApplyWindowInsetsListener((v,i)->{if(Build.VERSION.SDK_INT>=30){android.graphics.Insets bars=i.getInsets(WindowInsets.Type.systemBars());v.setPadding(p+bars.left,p+bars.top,p+bars.right,p+bars.bottom);}return i;});scroll.addView(root);setContentView(scroll);
  text("Bubbli • Smart replies");text("Private, on-device suggestions for approved WhatsApp chats. Android notification access can see notifications from other apps; Bubbli ignores them. This preview uses local reply templates, not a connected AI model. Settings apply to this device, not your Bubbli account.");
  boolean on=SmartReplyService.enabled(this);
  text(on?"Smart suggestions: On":"Smart suggestions: Off");
  button(on?"Turn suggestions off":"Enable smart suggestions",()->{
   if(on){SmartReplyService.prefs(this).edit().putBoolean("suggestions",false).apply();SmartReplyService.clear(this);render();}
   else new AlertDialog.Builder(this).setTitle("Enable private reply suggestions?").setMessage("Bubbli will inspect new WhatsApp notifications locally and show chat names for approval. It never sends without your approval unless you separately authorize temporary auto-reply.").setNegativeButton("Cancel",null).setPositiveButton("Enable",(d,w)->{SmartReplyService.prefs(this).edit().putBoolean("suggestions",true).apply();if(Build.VERSION.SDK_INT>=33&&checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS)!=android.content.pm.PackageManager.PERMISSION_GRANTED)requestPermissions(new String[]{android.Manifest.permission.POST_NOTIFICATIONS},1);render();}).show();
  });
  text(SmartReplyService.instance==null?"Notification access: not connected":"Notification access: connected");
  button("Manage Android notification access",()->startActivity(new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)));
  if(!SmartReplyService.notificationsAllowed(this))button("Allow Bubbli notifications",()->{if(Build.VERSION.SDK_INT>=33)requestPermissions(new String[]{android.Manifest.permission.POST_NOTIFICATIONS},1);else startActivity(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE,getPackageName()));});
  if(SystemClock.elapsedRealtime()<SmartReplyService.autoUntil){text("Automatic replies: temporarily ON for one approved chat.");button("Stop automatic replies now",()->{SmartReplyService.stopAuto();render();});}else{text("Automatic replies: OFF");SmartReplyService.stopAuto();}
  if(!on){button("Back",this::finish);return;}
  button("Refresh recent chats",this::render);
  button("Forget approved chats and stop replies",()->new AlertDialog.Builder(this).setTitle("Reset reply permissions?").setMessage("This removes all approved WhatsApp chats on this device.").setNegativeButton("Cancel",null).setPositiveButton("Reset",(d,w)->{SmartReplyService.prefs(this).edit().clear().apply();SmartReplyService.clear(this);SmartReplyService.history.clear();render();}).show());
  SmartReplyService.Item item=SmartReplyService.inbox.get(selected);
  if(item!=null&&SmartReplyService.allowed(this,item.contact)&&!item.text.isEmpty()){review(item);}
  else if(selected!=null)text("This suggestion is no longer available. Check the current WhatsApp message.");
  text("Recent chats (new messages only)");
  if(SmartReplyService.inbox.isEmpty())text("No compatible new WhatsApp notifications yet. Keep notification access enabled and ask a contact to message you.");
  for(SmartReplyService.Item i:new ArrayList<>(SmartReplyService.inbox.values())){
   boolean approved=SmartReplyService.allowed(this,i.contact);text(i.title+(approved?" • Approved":" • Not approved"));
   if(!approved)button("Approve "+i.title,()->new AlertDialog.Builder(this).setTitle("Allow suggestions for "+i.title+"?").setMessage("Only future supported messages from this conversation will receive suggestions.").setNegativeButton("Cancel",null).setPositiveButton("Approve",(d,w)->{SmartReplyService.approve(this,i.contact,true);render();}).show());
   else{
    if(!i.text.isEmpty())button("Review reply",()->{selected=i.id;render();});
    button("Stop suggestions for this chat",()->{SmartReplyService.approve(this,i.contact,false);selected=null;render();});
    button("Enable temporary auto-reply for this chat",()->auto(i));
   }
  }
  text("Recent submitted replies (this app session only)");for(String line:SmartReplyService.history)text(line);
  button("Back",this::finish);
 }
 void review(SmartReplyService.Item i){
  text("Message from "+i.title+": "+i.text);EditText edit=new EditText(this);edit.setInputType(android.text.InputType.TYPE_CLASS_TEXT|android.text.InputType.TYPE_TEXT_FLAG_MULTI_LINE);edit.setText(ReplyRules.suggestions(i.text)[0]);root.addView(edit);
  for(String draft:ReplyRules.suggestions(i.text))button(draft,()->edit.setText(draft));
  button("Send approved reply",()->new AlertDialog.Builder(this).setTitle("Send to "+i.title+"?").setMessage(edit.getText().toString()).setNegativeButton("Cancel",null).setPositiveButton("Send",(d,w)->{boolean sent=SmartReplyService.send(i.id,edit.getText().toString(),false);Toast.makeText(this,sent?"Reply submitted to WhatsApp.":"Reply expired or unavailable. Open WhatsApp to respond.",Toast.LENGTH_LONG).show();selected=null;render();}).show());
  button("Dismiss suggestion",()->{SmartReplyService.inbox.remove(i.id);getSystemService(NotificationManager.class).cancel(i.id,i.id.hashCode());selected=null;render();});
 }
 void auto(SmartReplyService.Item i){
  EditText name=new EditText(this);name.setHint("Your display name");
  new AlertDialog.Builder(this).setTitle("Auto-reply to "+i.title+" for 30 minutes?").setMessage("Only simple greetings and thanks can receive a clearly identified Bubbli acknowledgement. All other messages still require approval. Automatic replies stop when notification access disconnects or the process closes.").setView(name).setNegativeButton("Cancel",null).setPositiveButton("Enable",(d,w)->{String n=name.getText().toString().trim();if(n.isEmpty()||n.length()>60||!SmartReplyService.allowed(this,i.contact)||!SmartReplyService.enabled(this)||SmartReplyService.instance==null){Toast.makeText(this,"Enter your name and connect notification access.",Toast.LENGTH_LONG).show();return;}SmartReplyService.ownerName=n;SmartReplyService.autoContact=i.contact;SmartReplyService.autoUntil=SystemClock.elapsedRealtime()+1800000;render();}).show();
 }
}
