package com.contextbridge.backupprobe;
import android.app.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.os.Build;

/** Generic, opt-in notification; never includes a chat, key, path or message. */
final class BackupNotice {
    private static final String CHANNEL="backup-checks";
    private static final int ID=83153;
    private BackupNotice(){}
    static boolean allowed(Context c){
        return Build.VERSION.SDK_INT<33||c.checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS)==PackageManager.PERMISSION_GRANTED;
    }
    static void show(Context c){
        if(!allowed(c))return;
        try{
            NotificationManager nm=c.getSystemService(NotificationManager.class);if(nm==null||!nm.areNotificationsEnabled())return;
            nm.createNotificationChannel(new NotificationChannel(CHANNEL,"Backup availability",NotificationManager.IMPORTANCE_DEFAULT));
            Notification.Builder n=new Notification.Builder(c,CHANNEL).setSmallIcon(android.R.drawable.ic_popup_sync)
                .setContentTitle("Bubbli backup check").setContentText("A backup may have changed. Open Bubbli to review.")
                .setVisibility(Notification.VISIBILITY_PRIVATE).setAutoCancel(true);
            Intent launch=c.getPackageManager().getLaunchIntentForPackage(c.getPackageName());
            if(launch!=null)n.setContentIntent(PendingIntent.getActivity(c,ID,launch,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE));
            nm.notify(ID,n.build());
        }catch(RuntimeException ignored){/* in-app status remains available */}
    }
    static void clear(Context c){NotificationManager nm=c.getSystemService(NotificationManager.class);if(nm!=null)nm.cancel(ID);}
}
