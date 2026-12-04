package com.contextbridge.backupprobe;

import android.content.Context;
import android.net.Uri;
import java.util.Arrays;

/** Opt-in foreground import; never retrieves a key or message in a background job. */
public final class AutoRefresh {
    private AutoRefresh(){}
    private static android.content.SharedPreferences prefs(Context c){return c.getSharedPreferences("backup-auto-refresh-v1",Context.MODE_PRIVATE);}
    public static boolean enabled(Context c){return prefs(c).getBoolean("enabled",false)&&BackupKeyVault.has(c)&&BackupFolderGrant.saved(c)!=null;}
    static boolean setEnabled(Context c,boolean on){
        if(on&&(BackupFolderGrant.saved(c)==null||!BackupKeyVault.has(c)))return false;
        return prefs(c).edit().putBoolean("enabled",on).remove("completed").commit();
    }
    public static void disable(Context c){prefs(c).edit().clear().commit();}
    static String fingerprint(Uri tree,BackupCandidates.Entry entry,String[] ids){
        String[] sorted=ids.clone();Arrays.sort(sorted);
        return BackupIdentity.stable("auto-refresh-v1",tree.toString(),entry.id,entry.name,Long.toString(entry.modified),Long.toString(entry.size),String.join(",",sorted));
    }
    static boolean completed(Context c,String fingerprint){return !fingerprint.isEmpty()&&fingerprint.equals(prefs(c).getString("completed",""));}
    public static void acknowledge(Context c,String fingerprint){
        if(enabled(c)&&fingerprint!=null&&fingerprint.matches("[a-f0-9]{64}"))prefs(c).edit().putString("completed",fingerprint).commit();
    }
}
