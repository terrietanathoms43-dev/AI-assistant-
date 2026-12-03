package com.contextbridge.backupprobe;

import android.content.Context;
import android.content.Intent;
import android.content.UriPermission;
import android.net.Uri;
import android.provider.DocumentsContract;

/** One explicitly remembered, read-only SAF directory; never requests broader storage access. */
final class BackupFolderGrant {
    private static final String PREFS="backup-folder-v1",KEY="tree";
    private BackupFolderGrant(){}
    static Uri saved(Context context){
        String raw=context.getSharedPreferences(PREFS,Context.MODE_PRIVATE).getString(KEY,null);
        if(raw==null)return null;
        Uri uri=Uri.parse(raw);
        for(UriPermission p:context.getContentResolver().getPersistedUriPermissions())if(p.isReadPermission()&&p.getUri().equals(uri))return uri;
        context.getSharedPreferences(PREFS,Context.MODE_PRIVATE).edit().remove(KEY).commit();
        BackupWatch.disable(context);
        return null;
    }
    static boolean remember(Context context,Uri uri,int flags){
        if(uri==null||!"content".equals(uri.getScheme())||!DocumentsContract.isTreeUri(uri)||(flags&Intent.FLAG_GRANT_READ_URI_PERMISSION)==0)return false;
        Uri prior=saved(context);
        // Explicitly revoke the existing grant before remembering a different tree.
        if(prior!=null&&!prior.equals(uri))return false;
        try{
            context.getContentResolver().takePersistableUriPermission(uri,Intent.FLAG_GRANT_READ_URI_PERMISSION);
            if(!context.getSharedPreferences(PREFS,Context.MODE_PRIVATE).edit().putString(KEY,uri.toString()).commit()){
                if(!uri.equals(prior))context.getContentResolver().releasePersistableUriPermission(uri,Intent.FLAG_GRANT_READ_URI_PERMISSION);
                return false;
            }
            return true;
        }catch(RuntimeException e){return false;}
    }
    static boolean forget(Context context){
        BackupWatch.disable(context);
        Uri prior=saved(context);
        if(prior!=null&&!release(context,prior))return false;
        return context.getSharedPreferences(PREFS,Context.MODE_PRIVATE).edit().remove(KEY).commit();
    }
    private static boolean release(Context context,Uri uri){
        try{context.getContentResolver().releasePersistableUriPermission(uri,Intent.FLAG_GRANT_READ_URI_PERMISSION);return true;}
        catch(SecurityException e){for(UriPermission p:context.getContentResolver().getPersistedUriPermissions())if(p.isReadPermission()&&p.getUri().equals(uri))return false;return true;}
    }
}
