package com.contextbridge.backupprobe;

import java.io.*;
import java.nio.charset.StandardCharsets;
import java.security.*;
import java.util.Arrays;
import java.util.zip.InflaterInputStream;
import javax.crypto.*;
import javax.crypto.spec.*;

/** Narrow, full single-file CRYPT15 compatibility probe. No output files or message extraction. */
public final class Crypt15Probe {
    public static final int MAX_BYTES=64*1024*1024;
    public static final int MAX_EXPANDED_BYTES=256*1024*1024;
    private static final byte[] SQLITE="SQLite format 3\0".getBytes(StandardCharsets.US_ASCII);
    private Crypt15Probe(){}
    public static byte[] parseKey(CharSequence input) throws IOException {
        byte[] key=new byte[32]; int n=0, high=0;
        try {
            for(int i=0;i<input.length();i++){
                char c=input.charAt(i);
                if(Character.isWhitespace(c))continue;
                int x=c>='0'&&c<='9'?c-'0':c>='a'&&c<='f'?c-'a'+10:c>='A'&&c<='F'?c-'A'+10:-1;
                if(x<0||n>=64)throw new IOException("Enter the 64-character key using letters A–F and digits 0–9.");
                if((n&1)==0)high=x;else key[n/2]=(byte)(high*16+x);
                n++;
            }
            if(n!=64)throw new IOException("Enter the 64-character key using letters A–F and digits 0–9.");
            return key;
        }catch(IOException e){Arrays.fill(key,(byte)0);throw e;}
    }
    static byte[] derive(byte[] root) throws GeneralSecurityException {
        if(root.length!=32)throw new GeneralSecurityException("Invalid key size");
        Mac mac=Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(new byte[32],"HmacSHA256"));
        byte[] intermediate=mac.doFinal(root);
        try{
            mac.init(new SecretKeySpec(intermediate,"HmacSHA256"));
            mac.update("backup encryption".getBytes(StandardCharsets.US_ASCII));mac.update((byte)1);
            return mac.doFinal();
        }finally{Arrays.fill(intermediate,(byte)0);}
    }
    private static final class Reader {
        final byte[] b; int p; final int end;
        Reader(byte[] b,int p,int end){this.b=b;this.p=p;this.end=end;}
        long varint() throws IOException {
            long v=0;
            for(int shift=0;shift<63;shift+=7){if(p>=end)throw new IOException("Truncated header");int x=b[p++]&255;v|=(long)(x&127)<<shift;if((x&128)==0)return v;}
            throw new IOException("Unsupported header");
        }
        int size() throws IOException {long n=varint();if(n<0||n>end-p)throw new IOException("Invalid header length");return (int)n;}
        void skip(int wire) throws IOException {
            if(wire==0){varint();return;}
            int n=wire==2?size():wire==1?8:wire==5?4:-1;
            if(n<0||n>end-p)throw new IOException("Unsupported header field");
            p+=n;
        }
    }
    private static byte[] iv(Reader header) throws IOException {
        byte[] iv=null;
        while(header.p<header.end){
            long tag=header.varint();int field=(int)(tag>>>3),wire=(int)(tag&7);
            if(field==2||field==5)throw new IOException("Unsupported backup key format");
            if(field==6&&wire==0){if(header.varint()!=3)throw new IOException("Use a raw backup key format");continue;}
            if(field==3&&wire==2){
                if(iv!=null)throw new IOException("Duplicate backup header");
                int len=header.size();Reader nested=new Reader(header.b,header.p,header.p+len);header.p+=len;
                while(nested.p<nested.end){
                    long t=nested.varint();
                    if(t==10){int n=nested.size();if(n!=16||iv!=null)throw new IOException("Invalid IV");iv=Arrays.copyOfRange(nested.b,nested.p,nested.p+n);nested.p+=n;}
                    else nested.skip((int)(t&7));
                }
            }else header.skip(wire);
        }
        if(iv==null)throw new IOException("Not a supported CRYPT15 header");
        return iv;
    }
    public static void verify(byte[] file,byte[] root) throws IOException,GeneralSecurityException {
        verify(file,root,null);
    }
    // Output is permitted only to a private short-lived file after GCM authentication, or a sanitized CI fixture.
    static void verify(byte[] file,byte[] root,OutputStream fixtureOutput) throws IOException,GeneralSecurityException {
        if(file.length>MAX_BYTES||file.length<64)throw new IOException("Backup size unsupported");
        Reader prefix=new Reader(file,0,file.length);int len=prefix.size();
        if(len>65536||len<18)throw new IOException("Unsupported header length");
        int start=prefix.p+len;
        if(file.length-start<33)throw new IOException("Incomplete backup");
        byte[] nonce=iv(new Reader(file,prefix.p,start));
        // The full database format includes a trailing MD5 framing checksum. GCM is the authentication check.
        MessageDigest md=MessageDigest.getInstance("MD5");md.update(file,0,file.length-16);
        if(!MessageDigest.isEqual(md.digest(),Arrays.copyOfRange(file,file.length-16,file.length)))throw new IOException("Unsupported or damaged full backup");
        byte[] key=derive(root),plain=null;
        try {
            Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.DECRYPT_MODE,new SecretKeySpec(key,"AES"),new GCMParameterSpec(128,nonce));
            plain=cipher.doFinal(file,start,file.length-start-16);
            try(InflaterInputStream in=new InflaterInputStream(new ByteArrayInputStream(plain))){
                byte[] chunk=new byte[8192];int used=0,total=0;
                try{
                    int n;
                    while((n=in.read(chunk))!=-1){
                        if(Thread.currentThread().isInterrupted())throw new IOException("Cancelled");
                        if(total+n>MAX_EXPANDED_BYTES)throw new IOException("Expanded backup exceeds lab limit");
                        for(int j=0;j<n&&used<SQLITE.length;j++,used++)if(chunk[j]!=SQLITE[used])throw new IOException("Authenticated backup is not a SQLite chat database");
                        if(fixtureOutput!=null)fixtureOutput.write(chunk,0,n);
                        total+=n;
                    }
                    if(used!=SQLITE.length||total<100)throw new IOException("Incomplete SQLite payload");
                }finally{Arrays.fill(chunk,(byte)0);}
            }
        }finally{Arrays.fill(key,(byte)0);if(plain!=null)Arrays.fill(plain,(byte)0);}
    }
}
