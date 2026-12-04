package com.contextbridge.backupprobe;
import java.util.Arrays;
public final class BackupSessionKeyTest {
 public static void main(String[] args){
    BackupSessionKey s=new BackupSessionKey();
    byte[] original=new byte[32];Arrays.fill(original,(byte)9);
    s.keep(original,100);
    Arrays.fill(original,(byte)0);
    byte[] copy=s.copy(101);if(copy==null||copy[0]!=9)throw new AssertionError("Key must be independently owned");
    copy[0]=0;if(s.copy(102)[0]!=9)throw new AssertionError("Caller must not modify session");
    if(s.copy(100+BackupSessionKey.TTL_MS)!=null||s.available(100+BackupSessionKey.TTL_MS))throw new AssertionError("Expired key retained");
    s.keep(new byte[32],200000);s.clear();if(s.copy(200001)!=null)throw new AssertionError("Cleared key retained");
    System.out.println("Foreground key ownership, expiry and clearing passed.");
 }
}
