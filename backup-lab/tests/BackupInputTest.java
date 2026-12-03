package com.contextbridge.backupprobe;
import java.io.*;
import java.util.Arrays;
public final class BackupInputTest {
 public static void main(String[] args)throws Exception{
    File f=File.createTempFile("backup-input-test",".enc");
    try{
       byte[] data=new byte[25*1024*1024];Arrays.fill(data,(byte)41);
       byte[] copy=BackupInput.read(new ByteArrayInputStream(data),f,BackupInput.memoryLimit(512L*1024*1024));
       if(!Arrays.equals(data,copy))throw new AssertionError("Larger input mismatch");
       try{BackupInput.read(new ByteArrayInputStream(data),f,24*1024*1024);throw new AssertionError("Expected limit");}catch(IOException expected){}
       if(BackupInput.memoryLimit(60L*1024*1024)!=10*1024*1024)throw new AssertionError("Heap limit");
       Thread.currentThread().interrupt();
       try{BackupInput.read(new ByteArrayInputStream(data),f,data.length);throw new AssertionError("Expected cancellation");}catch(IOException expected){}finally{Thread.interrupted();}
       System.out.println("25 MiB encrypted-input staging, dynamic memory cap and cancellation passed.");
    }finally{f.delete();}
 }
}
