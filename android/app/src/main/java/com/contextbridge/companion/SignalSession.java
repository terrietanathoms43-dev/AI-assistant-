package com.contextbridge.companion;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** Process-memory-only signals. Does not accept notification message bodies. */
final class SignalSession {
    static final long DURATION = 15 * 60 * 1000L;
    private static final int MAX_CHATS = 12;
    static final class Chat {
        final String id, label;
        final int count;
        final boolean selected;
        Chat(String id, String label, int count, boolean selected) {
            this.id=id; this.label=label; this.count=count; this.selected=selected;
        }
    }
    private final Map<String, Chat> chats = new LinkedHashMap<>();
    private final Map<String, Long> lastEvent = new LinkedHashMap<>();
    private long until = 0;

    synchronized void start(long now) { clear(); until=now+DURATION; }
    synchronized void clear() { until=0; chats.clear(); lastEvent.clear(); }
    synchronized boolean active(long now) {
        if (until==0 || now>=until) { clear(); return false; }
        return true;
    }
    synchronized void observe(String id, String label, long eventTime, long now) {
        if (!active(now) || id==null || id.trim().isEmpty() || label==null || label.trim().isEmpty()) return;
        Chat old=chats.get(id);
        if (old==null) {
            if (chats.size()>=MAX_CHATS) return;
            chats.put(id,new Chat(id,label,0,false));
            lastEvent.put(id,eventTime);
            return;
        }
        if (!old.selected || eventTime<=lastEvent.getOrDefault(id,0L)) return;
        lastEvent.put(id,eventTime);
        chats.put(id,new Chat(id,label,Math.min(old.count+1,9999),true));
    }
    synchronized void select(String id, boolean enabled, long now) {
        if (!active(now)) return;
        Chat chat=chats.get(id);
        if (chat!=null) chats.put(id,new Chat(id,chat.label,0,enabled));
    }
    synchronized List<Chat> snapshot(long now) {
        active(now);
        return new ArrayList<>(chats.values());
    }
}
