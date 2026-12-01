package com.contextbridge.companion;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.zip.*;
public final class SharedExportTest {
 static byte[] zip(String name,byte[] data,boolean extra)throws IOException{
  ByteArrayOutputStream out=new ByteArrayOutputStream();
  try(ZipOutputStream z=new ZipOutputStream(out)){
   z.putNextEntry(new ZipEntry(name));z.write(data);z.closeEntry();
   if(extra){z.putNextEntry(new ZipEntry("other.txt"));z.write(1);z.closeEntry();}
  }
  return out.toByteArray();
 }
 static void reject(byte[] bytes)throws IOException{
  try{SharedExport.read(new ByteArrayInputStream(bytes));throw new AssertionError("Expected rejection");}catch(IOException expected){}
 }
 public static void main(String[] args)throws IOException{
  String sample="01/12/2026, 09:00 - Sample: Hello";
  byte[] data=sample.getBytes(StandardCharsets.UTF_8);
  assert SharedExport.read(new ByteArrayInputStream(data)).equals(sample);
  assert SharedExport.read(new ByteArrayInputStream(zip("WhatsApp Chat.txt",data,false))).equals(sample);
  reject(zip("chat.txt",data,true));reject(zip("picture.jpg",data,false));reject(new byte[]{0,1,2});
  reject(new byte[SharedExport.LIMIT+1]);
  reject(zip("chat.txt",new byte[SharedExport.LIMIT+1],false));
  System.out.println("Shared export checks passed.");
 }
}
