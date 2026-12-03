package com.contextbridge.backupprobe;

import android.content.Context;
import android.app.job.JobInfo;
import android.app.job.JobScheduler;
import android.content.ComponentName;
import android.database.Cursor;
import android.net.Uri;
import android.provider.DocumentsContract;
import java.io.*;
import java.util.*;
import java.util.function.BooleanSupplier;

/** Metadata-only opt-in periodic detection; neither key retrieval nor chat reading. */
final class BackupWatch {
    static final int JOB_ID=83152;
    private static final String PREFS="backup-watch-v1";
    private BackupWatch(){}
    static android.content.SharedPreferences prefs(Context c){return c.getSharedPreferences(PREFS,Context.MODE_PRIVATE);}
    static boolean enabled(Context c){return prefs(c).getBoolean("enabled",false)&&BackupFolderGrant.saved(c)!=null;}
    static synchronized boolean enable(Context c){
        if(BackupFolderGrant.saved(c)==null)return false;
        JobScheduler scheduler=c.getSystemService(JobScheduler.class);if(scheduler==null)return false;
        try{
            if(scheduler.schedule(new JobInfo.Builder(JOB_ID,new ComponentName(c,BackupWatchJob.class)).setPeriodic(6*60*60*1000L).setPersisted(true).setRequiresBatteryNotLow(true).build())!=JobScheduler.RESULT_SUCCESS)return false;
            if(!prefs(c).edit().putBoolean("enabled",true).putString("status","Periodic backup checks enabled.").commit()){scheduler.cancel(JOB_ID);return false;}
            return true;
        }catch(RuntimeException e){return false;}
    }
    static synchronized void disable(Context c){prefs(c).edit().clear().commit();BackupNotice.clear(c);JobScheduler scheduler=c.getSystemService(JobScheduler.class);if(scheduler!=null)scheduler.cancel(JOB_ID);}
    static synchronized void setNotices(Context c,boolean on){
        if(on&&enabled(c)&&BackupNotice.allowed(c))prefs(c).edit().putBoolean("notices",true).commit();
        else{prefs(c).edit().remove("notices").commit();BackupNotice.clear(c);}
    }
    static boolean notices(Context c){return enabled(c)&&prefs(c).getBoolean("notices",false);}
    static synchronized void acknowledge(Context c){if(!enabled(c))return;prefs(c).edit().putBoolean("reviewPending",false).putString("status","Backup change notice dismissed. Import status is unchanged.").commit();BackupNotice.clear(c);}
    static String status(Context c){return prefs(c).getString("status","No periodic check yet.");}
    static List<BackupCandidates.Entry> list(Context c,Uri tree)throws IOException{
        List<BackupCandidates.Entry> entries=new ArrayList<>();
        Uri children=DocumentsContract.buildChildDocumentsUriUsingTree(tree,DocumentsContract.getTreeDocumentId(tree));
        String[] cols={DocumentsContract.Document.COLUMN_DOCUMENT_ID,DocumentsContract.Document.COLUMN_DISPLAY_NAME,DocumentsContract.Document.COLUMN_MIME_TYPE,DocumentsContract.Document.COLUMN_LAST_MODIFIED,DocumentsContract.Document.COLUMN_SIZE};
        try(Cursor cur=c.getContentResolver().query(children,cols,null,null,null)){
            if(cur==null)throw new IOException("No directory access");
            int seen=0;while(cur.moveToNext()){
                if(Thread.currentThread().isInterrupted()||++seen>5000)throw new IOException("Cancelled or directory too large");
                if(DocumentsContract.Document.MIME_TYPE_DIR.equals(cur.getString(2)))continue;
                entries.add(new BackupCandidates.Entry(cur.getString(0),cur.getString(1),cur.isNull(3)?0:cur.getLong(3),cur.isNull(4)?-1:cur.getLong(4)));
            }
        }
        return BackupCandidates.sorted(entries);
    }
    static void check(Context c,BooleanSupplier cancelled){
        if(!enabled(c)||cancelled.getAsBoolean())return;
        Uri tree=BackupFolderGrant.saved(c);if(tree==null)return;
        String summary, fingerprint=null;
        try{
            List<BackupCandidates.Entry> entries=list(c,tree);
            if(entries.isEmpty())summary="No supported full backup found in the remembered folder.";
            else{
                BackupCandidates.Entry e=entries.get(0);
                // Do not open any backup file here. Metadata can indicate a change, not authenticate it.
                fingerprint=BackupIdentity.stable("backup-watch-v1",tree.toString(),e.id,e.name,Long.toString(e.modified),Long.toString(e.size));
                String old=prefs(c).getString("fingerprint","");
                boolean changed=!fingerprint.equals(old)||prefs(c).getBoolean("reviewPending",false);
                summary=changed?"A backup is available or may have changed. Open Bubbli to verify and review.":"No metadata change detected. No messages imported.";
            }
        }catch(Exception e){summary="Backup folder unavailable. Open Bubbli to check access.";}
        synchronized(BackupWatch.class){
        if(cancelled.getAsBoolean()||!enabled(c)||!tree.equals(BackupFolderGrant.saved(c)))return;
        android.content.SharedPreferences.Editor edit=prefs(c).edit().putString("status",summary).putLong("checked",System.currentTimeMillis());
        boolean newlyChanged=fingerprint!=null&&!fingerprint.equals(prefs(c).getString("fingerprint",""));
        if(fingerprint!=null){boolean pending=newlyChanged||prefs(c).getBoolean("reviewPending",false);edit.putString("fingerprint",fingerprint).putBoolean("reviewPending",pending);}
        if(edit.commit()&&newlyChanged&&notices(c))BackupNotice.show(c);
        }
    }
}
