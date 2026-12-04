package com.contextbridge.companion;
import java.util.Locale;
final class ReplyRules {
 static boolean whatsApp(String p){return "com.whatsapp".equals(p)||"com.whatsapp.w4b".equals(p);}
 static String clean(String input){return input==null?"":input.trim().replaceAll("\\s+"," ").toLowerCase(Locale.ROOT);}
 static boolean replyLabel(String label){return clean(label).matches("reply|quick reply|respond");}
 static boolean greeting(String text){return clean(text).matches("(hi|hey|hello|good morning|good afternoon|good evening)[!.]?");}
 static boolean thanks(String text){return clean(text).matches("(thank you|thanks|thank you so much)[!.]?");}
 static String[] suggestions(String text){
  String t=clean(text);
  if(greeting(t))return new String[]{"Hey! How are you?","Hi! Thanks for reaching out."};
  if(thanks(t))return new String[]{"You're welcome!","No problem at all."};
  if(t.contains("meeting")||t.contains("available")||t.contains("tomorrow")||t.contains("time"))return new String[]{"Thanks for checking. I'll confirm my availability and get back to you.","Could you share a little more about the time and details?"};
  if(t.endsWith("?"))return new String[]{"Thanks for asking. Let me check and get back to you.","Could you clarify a little more?"};
  return new String[]{"Thanks for your message. I'll get back to you.","I appreciate the update. Let me check."};
 }
 static String automatic(String text,String owner){
  if(owner==null||owner.trim().isEmpty()||owner.length()>60)return null;
  if(!greeting(text)&&!thanks(text))return null;
  return "Hey! Bubbli here, replying on behalf of "+owner.trim()+". "+(thanks(text)?"Thanks for your message.":"They'll respond when they're available.");
 }
 static boolean fresh(long now,long posted){return posted>0&&now>=posted&&now-posted<=120000;}
}
