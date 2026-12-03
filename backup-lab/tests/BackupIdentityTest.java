package com.contextbridge.backupprobe;
public final class BackupIdentityTest{
    public static void main(String[] args){
        String a=BackupIdentity.message("source-a","chat-a","key-a",false,"sender-a");
        if(!a.equals(BackupIdentity.message("source-a","chat-a","key-a",false,"sender-a")))throw new AssertionError();
        if(a.equals(BackupIdentity.message("source-b","chat-a","key-a",false,"sender-a")))throw new AssertionError();
        if(a.equals(BackupIdentity.message("source-a","chat-b","key-a",false,"sender-a")))throw new AssertionError();
        if(a.equals(BackupIdentity.message("source-a","chat-a","key-a",true,"sender-a")))throw new AssertionError();
        if(BackupIdentity.stable("a","bc").equals(BackupIdentity.stable("ab","c")))throw new AssertionError();
        BackupIdentity.Seen seen=new BackupIdentity.Seen();if(!seen.accept(a)||seen.accept(a))throw new AssertionError();
        System.out.println("Stable identifiers, source isolation and duplicate rejection passed.");
    }
}
