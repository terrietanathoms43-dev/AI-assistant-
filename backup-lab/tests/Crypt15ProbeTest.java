package com.contextbridge.backupprobe;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Arrays;
import java.util.zip.DeflaterOutputStream;
import javax.crypto.Cipher;
import javax.crypto.spec.*;

public class Crypt15ProbeTest {
    static byte[] fixture(byte[] root) throws Exception {
        byte[] nonce=new byte[16];Arrays.fill(nonce,(byte)7);
        byte[] fake=new byte[4096];System.arraycopy("SQLite format 3\0".getBytes(StandardCharsets.US_ASCII),0,fake,0,16);
        ByteArrayOutputStream z=new ByteArrayOutputStream();try(DeflaterOutputStream d=new DeflaterOutputStream(z)){d.write(fake);}
        Cipher c=Cipher.getInstance("AES/GCM/NoPadding");c.init(Cipher.ENCRYPT_MODE,new SecretKeySpec(Crypt15Probe.derive(root),"AES"),new GCMParameterSpec(128,nonce));
        ByteArrayOutputStream f=new ByteArrayOutputStream();f.write(new byte[]{20,26,18,10,16});f.write(nonce);f.write(c.doFinal(z.toByteArray()));f.write(MessageDigest.getInstance("MD5").digest(f.toByteArray()));return f.toByteArray();
    }
    static void reject(byte[] f,byte[] k) throws Exception {try{Crypt15Probe.verify(f,k);throw new AssertionError("Unexpected success");}catch(IOException|java.security.GeneralSecurityException expected){}}
    public static void main(String[] args)throws Exception{
        byte[] key=Crypt15Probe.parseKey("12".repeat(32));
        byte[] mixed=Crypt15Probe.parseKey("aB cd EF 01 ".repeat(8));
        if(mixed.length!=32||(mixed[0]&255)!=171||(mixed[1]&255)!=205||(mixed[2]&255)!=239||mixed[3]!=1)throw new AssertionError("Mixed case letters, digits and spaces must work");
        try{Crypt15Probe.parseKey("g".repeat(64));throw new AssertionError("Non-hex key accepted");}catch(IOException expected){}
        byte[] f=fixture(key);Crypt15Probe.verify(f,key);
        reject(f,new byte[32]);
        byte[] tampered=f.clone();tampered[30]^=1;reject(tampered,key);
        byte[] forged=tampered.clone();byte[] hash=MessageDigest.getInstance("MD5").digest(Arrays.copyOf(forged,forged.length-16));System.arraycopy(hash,0,forged,forged.length-16,16);reject(forged,key);
        reject(Arrays.copyOf(f,30),key);
        try{Crypt15Probe.parseKey("wrong");throw new AssertionError();}catch(IOException expected){}
        System.out.println("Synthetic full-backup compatibility and rejection tests passed.");
        if(args.length==2){
            // Published test-only root key from the pinned upstream fixture, not a user credential.
            byte[] fixtureKey=Crypt15Probe.parseKey("6730a595a1484d0c39c101dc0ac82ec5e401bb6f0e1b8ee2dc104a6b3687f017");
            byte[] upstream=java.nio.file.Files.readAllBytes(java.nio.file.Path.of(args[0]));
            try(OutputStream out=java.nio.file.Files.newOutputStream(java.nio.file.Path.of(args[1]))){Crypt15Probe.verify(upstream,fixtureKey,out);}
            reject(upstream,new byte[32]);
            System.out.println("Independent sanitized CRYPT15 fixture authenticated and decompressed.");
        }
    }
}
