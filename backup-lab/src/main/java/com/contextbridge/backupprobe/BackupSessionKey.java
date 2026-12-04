package com.contextbridge.backupprobe;
import java.util.Arrays;

/** Short foreground session only. No serialization, no persistence, no background use. */
final class BackupSessionKey {
    static final long TTL_MS=120_000;
    private byte[] root;
    private long deadline;
    synchronized void keep(byte[] value,long now){
        clear();if(value==null||value.length!=32)return;
        root=value.clone();deadline=now+TTL_MS;
    }
    synchronized boolean available(long now){
        if(root!=null&&now>=deadline)clear();
        return root!=null;
    }
    synchronized byte[] copy(long now){return available(now)?root.clone():null;}
    synchronized void clear(){if(root!=null)Arrays.fill(root,(byte)0);root=null;deadline=0;}
}
