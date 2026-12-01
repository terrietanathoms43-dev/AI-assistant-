package com.contextbridge.companion;

import android.app.Notification;
import android.os.SystemClock;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;

/** Optional, time-limited signal counts only. Never reads EXTRA_TEXT or message arrays. */
public final class ChatSignals extends NotificationListenerService {
    static final SignalSession SESSION = new SignalSession();
    static volatile boolean connected = false;
    @Override public void onListenerConnected() { connected=true; }
    @Override public void onListenerDisconnected() { connected=false; SESSION.clear(); }
    @Override public void onNotificationPosted(StatusBarNotification event) {
        long now=SystemClock.elapsedRealtime();
        if (!SESSION.active(now) || event==null || !"com.whatsapp".equals(event.getPackageName())) return;
        Notification n=event.getNotification();
        if (n==null || (n.flags & Notification.FLAG_GROUP_SUMMARY)!=0 || !Notification.CATEGORY_MESSAGE.equals(n.category)) return;
        // Only use a provider-supplied conversation identity. No matching by name.
        String shortcut=n.getShortcutId();
        if (shortcut==null || shortcut.trim().isEmpty()) return;
        CharSequence title=n.extras==null?null:n.extras.getCharSequence(Notification.EXTRA_TITLE);
        if (title==null || title.length()==0) return;
        // The title is an unverified notification label, not a confirmed address-book name.
        SESSION.observe(shortcut,title.toString().substring(0,Math.min(title.length(),80)),event.getPostTime(),now);
    }
}
