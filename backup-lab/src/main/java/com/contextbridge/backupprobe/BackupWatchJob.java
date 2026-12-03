package com.contextbridge.backupprobe;

import android.app.job.JobService;
import android.app.job.JobParameters;
import java.util.concurrent.atomic.AtomicBoolean;

/** Runs only the explicitly opted-in metadata check, with no decrypted content or key access. */
public final class BackupWatchJob extends JobService {
    private AtomicBoolean cancel;
    private Thread worker;
    @Override public boolean onStartJob(JobParameters params){
        AtomicBoolean token=new AtomicBoolean(false);cancel=token;
        worker=new Thread(()->{
            try{BackupWatch.check(getApplicationContext(),token::get);}
            finally{if(!token.get())jobFinished(params,false);}
        },"bubbli-backup-watch");
        worker.start();return true;
    }
    @Override public boolean onStopJob(JobParameters params){if(cancel!=null)cancel.set(true);if(worker!=null)worker.interrupt();return false;}
}
