package com.contextbridge.backupprobe;

import java.io.*;
import java.util.Arrays;

/** Spool only encrypted data, enforce a device-specific heap budget, then allocate exactly once. */
final class BackupInput {
    private BackupInput(){}
    static int memoryLimit(long available){
        return (int)Math.max(0,Math.min(Crypt15Probe.MAX_BYTES,available/6));
    }
    static byte[] read(InputStream source,File encrypted,int limit)throws IOException{
        if(limit<64)throw new IOException("Not enough available memory");
        byte[] chunk=new byte[32768];
        int count=0;
        try{
            try(OutputStream out=new FileOutputStream(encrypted)){
                int n;while((n=source.read(chunk))!=-1){
                    if(Thread.currentThread().isInterrupted())throw new IOException("Cancelled");
                    if(n>limit-count)throw new IOException("Encrypted backup exceeds device memory limit");
                    out.write(chunk,0,n);count+=n;
                }
            }
            if(count<64)throw new IOException("Incomplete backup");
            byte[] data=new byte[count];
            try(InputStream in=new FileInputStream(encrypted)){
                int pos=0;while(pos<count){if(Thread.currentThread().isInterrupted())throw new IOException("Cancelled");int n=in.read(data,pos,count-pos);if(n<0)throw new EOFException();pos+=n;}
                if(in.read()!=-1)throw new IOException("Encrypted snapshot changed");
                return data;
            }catch(IOException|RuntimeException e){Arrays.fill(data,(byte)0);throw e;}
        }finally{Arrays.fill(chunk,(byte)0);}
    }
}
