package com.contextbridge.companion;
import java.time.LocalDateTime;
/** Non-sensitive, short-lived import parameters. Never contains chat names, URIs or messages. */
final class ImportPlan {
 static final long TTL=30*60*1000L;
 final LocalDateTime start,end;
 final String order;
 final long created;
 private ImportPlan(LocalDateTime start,LocalDateTime end,String order,long created){this.start=start;this.end=end;this.order=order;this.created=created;}
 static ImportPlan restore(String start,String end,String order,long created,long now){
  if(created<=0||now<created||now-created>=TTL||!("DMY".equals(order)||"MDY".equals(order)||"YMD".equals(order)))return null;
  try{
   LocalDateTime from=LocalDateTime.parse(start),to=LocalDateTime.parse(end);
   if(from.isAfter(to)||from.getYear()<2000||to.getYear()>2099||from.getSecond()!=0||to.getSecond()!=0||from.getNano()!=0||to.getNano()!=0)return null;
   return new ImportPlan(from,to,order,created);
  }catch(RuntimeException invalid){return null;}
 }
}
