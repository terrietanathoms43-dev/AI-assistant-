package com.contextbridge.backupprobe;
import android.app.Application;
import java.io.File;

/** Retry crash-residual cleanup on every process start, before any backup activity is opened. */
public final class BackupApplication extends Application {
    @Override public void onCreate(){
        super.onCreate();
        synchronized(BackupCache.LOCK){
            try{BackupCache.clean(new File(getCacheDir(),"backup-preview"));}
            catch(java.io.IOException ignored){/* The reader fails closed on its own cleanup check. */}
        }
    }
}
