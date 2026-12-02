package com.contextbridge.companion;
import java.time.LocalDateTime;
public class ExportRangeTest {
 public static void main(String[] args){
  assert ExportRange.timestamp("01/12/2026, 12:00 AM","DMY").equals(LocalDateTime.of(2026,12,1,0,0));
  assert ExportRange.timestamp("01/12/2026, 12:00 PM","MDY").equals(LocalDateTime.of(2026,1,12,12,0));
  assert ExportRange.timestamp("31/02/2026, 09:00","DMY")==null;
  StringBuilder raw=new StringBuilder();for(int i=0;i<120;i++)raw.append("30/11/2026, 09:00 - Sample: outside\n");
  raw.append("01/12/2026, 09:00 - Sample: start\n[01/12/2026, 09:05:59] Sample: end\n01/12/2026, 09:06 - Sample: outside");
  ExportRange.Result r=ExportRange.filter(raw.toString(),"DMY",LocalDateTime.of(2026,12,1,9,0),LocalDateTime.of(2026,12,1,9,5));
  assert r.rows.size()==2:r.rows;assert r.outside==121;assert !r.limited;
  assert r.messages.size()==2;assert r.messages.get(1).time.equals("2026-12-01T09:05:59");assert r.messages.get(0).body.equals("start");
  ExportRange.Result longBody=ExportRange.filter("01/12/2026, 09:00 - Sample: "+ "x".repeat(3000),"DMY",LocalDateTime.of(2026,12,1,9,0),LocalDateTime.of(2026,12,1,9,5));
  assert longBody.rows.isEmpty()&&longBody.messages.isEmpty();
  ExportRange.Result locale=ExportRange.filter("01/12/2026, 9:00 a.m. – Sample: hello\n01/12/2026, 9:01 AM - Sample: next", "DMY", LocalDateTime.of(2026,12,1,9,0),LocalDateTime.of(2026,12,1,9,2));
  assert locale.rows.size()==2:locale.rows;
  assert ExportRange.importLabel("")==null;
  assert ExportRange.importLabel("  ")==null;
  assert ExportRange.importLabel(null)==null;
  assert ExportRange.importLabel("  Study group  ").equals("Study group");
  assert ExportRange.importLabel("x".repeat(81))==null;
  assert ExportRange.importLabel("x".repeat(80)).length()==80;
  // Complete short synthetic conversation: review -> required name -> validated, detached import.
  java.util.Locale prior=java.util.Locale.getDefault();
  try{
   java.util.Locale.setDefault(java.util.Locale.forLanguageTag("ar-EG"));
   ExportRange.Result sameDay=ExportRange.filter("02/12/2026, 09:00 - Test: hello\n02/12/2026, 09:01 - Test: reply","DMY",LocalDateTime.of(2026,12,2,9,0),LocalDateTime.of(2026,12,2,9,1));
   assert sameDay.messages.size()==2;
   assert sameDay.messages.get(0).time.equals("2026-12-02T09:00:00");
   assert ExportRange.prepareImport("Named test",sameDay,false)==null;
   assert ExportRange.prepareImport(" ",sameDay,true)==null;
   ExportRange.ReviewedImport imported=ExportRange.prepareImport("Named test",sameDay,true);
   assert imported!=null&&imported.label.equals("Named test")&&imported.messages.size()==2;
   sameDay.rows.clear();sameDay.messages.clear();
   assert imported.messages.size()==2&&imported.rows.size()==2;
   assert ExportRange.prepareImport("Named test",sameDay,true)==null;
  }finally{java.util.Locale.setDefault(prior);}
  System.out.println("Export range and named import regression checks passed.");
 }
}
