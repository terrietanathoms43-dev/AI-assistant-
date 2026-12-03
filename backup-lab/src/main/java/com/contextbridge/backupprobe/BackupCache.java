package com.contextbridge.backupprobe;
import java.io.File;
import java.io.IOException;

/** All snapshots are private, short-lived, and removed before another operation or process launch. */
final class BackupCache {
    static final Object LOCK=new Object();
    private BackupCache(){}
    static void clean(File dir)throws IOException{
        if(!dir.exists()&&!dir.mkdirs())throw new IOException("Private cache unavailable");
        File[] entries=dir.listFiles();if(entries==null)throw new IOException("Private cache unavailable");
        for(File f:entries){if(!f.isFile()||!f.delete())throw new IOException("Previous cache cleanup failed");}
    }
}
