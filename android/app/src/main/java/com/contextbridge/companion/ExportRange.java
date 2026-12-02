package com.contextbridge.companion;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.regex.Pattern;
import java.util.regex.Matcher;
import java.util.ArrayList;
import java.util.List;
final class ExportRange {
 static final int MAX=100;
 private static final java.time.format.DateTimeFormatter HANDOFF_TIME=java.time.format.DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ss",java.util.Locale.ROOT);
 // Validate the required chat name without inventing or truncating a label.
 static String importLabel(String name){String label=name==null?"":name.trim();return label.isEmpty()||label.length()>80?null:label;}
 private static final String STAMP="(\\d{1,4})[/.-](\\d{1,2})[/.-](\\d{1,4}),?\\s+(\\d{1,2}):(\\d{2})(?::(\\d{2}))?(?:\\s*([AP]M))?";
 private static final Pattern TIME=Pattern.compile("^"+STAMP+"$",Pattern.CASE_INSENSITIVE);
 private static final Pattern ANDROID=Pattern.compile("^("+STAMP+")\\s+[-–—]\\s+(.+)$",Pattern.CASE_INSENSITIVE);
 private static final Pattern IOS=Pattern.compile("^\\[("+STAMP+")\\]\\s+(.+)$",Pattern.CASE_INSENSITIVE);
 static LocalDateTime timestamp(String stamp,String order){
  Matcher m=TIME.matcher(stamp);if(!m.matches())return null;
  try{
   int a=Integer.parseInt(m.group(1)),b=Integer.parseInt(m.group(2)),c=Integer.parseInt(m.group(3));
   int y=order.equals("YMD")?a:c,month=order.equals("MDY")?a:b,day=order.equals("DMY")?a:order.equals("YMD")?c:b;
   if((order.equals("YMD")?m.group(1):m.group(3)).length()==2)y+=2000;
   if(y<2000||y>2099)return null;
   int hour=Integer.parseInt(m.group(4)),minute=Integer.parseInt(m.group(5)),second=m.group(6)==null?0:Integer.parseInt(m.group(6));
   if(m.group(7)!=null){if(hour<1||hour>12)return null;hour=hour%12+(m.group(7).equalsIgnoreCase("PM")?12:0);}
   return LocalDate.of(y,month,day).atTime(hour,minute,second);
  }catch(RuntimeException e){return null;}
 }
 static final class Message {
  final String sender,time,body;
  Message(String sender,String time,String body){this.sender=sender;this.time=time;this.body=body;}
 }
 static final class Result {
  final List<String> rows=new ArrayList<>(); final List<Message> messages=new ArrayList<>(); int outside=0,skipped=0; boolean limited=false;
 }
 static final class ReviewedImport {
  final String label;
  final List<String> rows;
  final List<Message> messages;
  ReviewedImport(String label,Result ready){
   this.label=label;
   this.rows=java.util.Collections.unmodifiableList(new ArrayList<>(ready.rows));
   this.messages=java.util.Collections.unmodifiableList(new ArrayList<>(ready.messages));
  }
 }
 static ReviewedImport prepareImport(String name,Result ready,boolean consent){
  String label=importLabel(name);
  if(!consent||label==null||ready==null||ready.messages.isEmpty()||ready.messages.size()>MAX||ready.messages.size()!=ready.rows.size())return null;
  for(Message m:ready.messages){
   if(m.sender.trim().isEmpty()||m.sender.length()>80||m.body.trim().isEmpty()||m.body.length()>2000||!m.time.matches("20\\d{2}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}"))return null;
   try{if(!LocalDateTime.parse(m.time).format(HANDOFF_TIME).equals(m.time))return null;}catch(RuntimeException invalid){return null;}
  }
  return new ReviewedImport(label,ready);
 }
 static void finish(Result r,String stamp,String body,String order,LocalDateTime start,LocalDateTime end){
  if(stamp==null)return;
  LocalDateTime t=timestamp(stamp,order);if(t==null){r.skipped++;return;}
  LocalDateTime minute=t.withSecond(0).withNano(0);
  if(minute.isBefore(start)||minute.isAfter(end)){r.outside++;return;}
  if(body==null||body.length()>2082){r.skipped++;return;}
  int split=body.indexOf(": ");
  if(split<=0||split>80){r.skipped++;return;}
  String sender=body.substring(0,split).trim(),message=body.substring(split+2).trim();
  if(sender.isEmpty()||message.isEmpty()||message.length()>2000){r.skipped++;return;}
  if(r.rows.size()>=MAX){r.limited=true;return;}
  r.rows.add(stamp+" - "+body.trim());
  r.messages.add(new Message(sender,t.format(HANDOFF_TIME),message));
 }
 static Result filter(String raw,String order,LocalDateTime start,LocalDateTime end){
  Result r=new Result();if(start.isAfter(end))return r;
  String stamp=null,body=null;
  for(String original:raw.split("\\r?\\n")){
   String line=original.replaceFirst("^[\\uFEFF\\u200E\\u200F]+","").replace('\u202F',' ').replace('\u00A0',' ');
   line=line.replaceFirst("(?i)^(\\[?\\d{1,4}[/.-]\\d{1,2}[/.-]\\d{1,4},?\\s+\\d{1,2}:\\d{2}(?::\\d{2})?\\s*)([ap])\\.m\\.?(?=\\s|\\])","$1$2M");
   Matcher m=ANDROID.matcher(line);if(!m.matches())m=IOS.matcher(line);
   if(m.matches()){
    finish(r,stamp,body,order,start,end);stamp=null;body=null;
    String value=m.group(9);int split=value.indexOf(": ");
    if(split<=0||split>80||value.substring(split+2).matches("(?i)^(<media omitted>|image omitted|video omitted|audio omitted|sticker omitted|this message was deleted)$")){r.skipped++;continue;}
    stamp=m.group(1);body=value;
   }else if(line.matches("^\\[?\\d{1,4}[/.-]\\d{1,2}[/.-]\\d{1,4}.*")){finish(r,stamp,body,order,start,end);stamp=null;body=null;r.skipped++;}
   else if(stamp!=null&&body.length()<=2082){body+="\n"+line;if(body.length()>2082)body=body.substring(0,2083);}
  }
  finish(r,stamp,body,order,start,end);return r;
 }
}
