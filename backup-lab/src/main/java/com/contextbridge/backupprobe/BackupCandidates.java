package com.contextbridge.backupprobe;
import java.util.*;
import java.util.regex.Pattern;

/** Only full WhatsApp message backups; no recursive crawl or private storage access. */
public final class BackupCandidates {
    private static final Pattern FULL=Pattern.compile("msgstore(?:-\\d{4}-\\d{2}-\\d{2}\\.\\d+)?\\.db\\.crypt15");
    public static final class Entry {
        public final String id,name; public final long modified,size;
        public Entry(String id,String name,long modified,long size){this.id=id;this.name=name;this.modified=modified;this.size=size;}
    }
    private BackupCandidates(){}
    public static List<Entry> sorted(List<Entry> entries){
        List<Entry> result=new ArrayList<>();
        Set<String> ids=new HashSet<>();
        for(Entry e:entries)if(e.id!=null&&e.name!=null&&FULL.matcher(e.name).matches()&&(e.size==-1||e.size>=64&&e.size<=Crypt15Probe.MAX_BYTES)&&ids.add(e.id))result.add(e);
        result.sort(Comparator.comparingLong((Entry e)->e.modified).reversed().thenComparingInt(e->e.name.equals("msgstore.db.crypt15")?0:1).thenComparing(e->e.name,Comparator.reverseOrder()).thenComparing(e->e.id));
        return result.size()>100?new ArrayList<>(result.subList(0,100)):result;
    }
}
