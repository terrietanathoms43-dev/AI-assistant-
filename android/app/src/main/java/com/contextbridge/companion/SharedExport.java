package com.contextbridge.companion;
import java.io.*;
import java.nio.ByteBuffer;
import java.nio.charset.*;
import java.util.zip.*;
/** Read only one explicitly shared text export, with bounded compressed and decoded sizes. */
final class SharedExport {
 static final int LIMIT=2*1024*1024;
 static byte[] bounded(InputStream in) throws IOException {
  if(in==null)throw new IOException("No shared document was received.");
  ByteArrayOutputStream out=new ByteArrayOutputStream();byte[] buf=new byte[8192];int n;
  while(true){if(Thread.currentThread().isInterrupted())throw new InterruptedIOException("Read cancelled");n=in.read(buf);if(n==-1)break;if(Thread.currentThread().isInterrupted())throw new InterruptedIOException("Read cancelled");if(n>LIMIT-out.size())throw new IOException("Shared export exceeds 2 MB. Use a shorter text-only export.");out.write(buf,0,n);}
  return out.toByteArray();
 }
 static String read(InputStream in) throws IOException {
  byte[] data=bounded(in);
  if(data.length>=4&&data[0]==80&&data[1]==75&&data[2]==3&&data[3]==4){
   try(ZipInputStream zip=new ZipInputStream(new ByteArrayInputStream(data))){
    ZipEntry entry=zip.getNextEntry();
    if(entry==null||entry.isDirectory()||!entry.getName().toLowerCase(java.util.Locale.ROOT).endsWith(".txt"))throw new IOException("Share a text-only export, without media.");
    data=bounded(zip);
    if(zip.getNextEntry()!=null)throw new IOException("Only a single text document is supported. Export without media.");
   }
  }
  if(data.length==0)throw new IOException("The shared document is empty.");
  try{
   String value=StandardCharsets.UTF_8.newDecoder().onMalformedInput(CodingErrorAction.REPORT).onUnmappableCharacter(CodingErrorAction.REPORT).decode(ByteBuffer.wrap(data)).toString();
   if(value.indexOf('\0')>=0)throw new IOException("This is not a supported text export.");
   return value;
  }catch(CharacterCodingException e){throw new IOException("This file is not supported UTF-8 chat text.");}
 }
}
