package com.contextbridge.backupprobe;
import java.util.*;
public class BackupCandidatesTest {
 public static void main(String[] args){
  var entries=List.of(new BackupCandidates.Entry("1","msgstore.db.crypt15",100,100),new BackupCandidates.Entry("2","msgstore-2026-12-02.1.db.crypt15",90,100),new BackupCandidates.Entry("3","msgstore-increment-2.26.crypt15",200,100),new BackupCandidates.Entry("4","msgstore.db.crypt14",200,100),new BackupCandidates.Entry("5","msgstore-2026-12-01.1.db.crypt15",500,100_000_000),new BackupCandidates.Entry("1","msgstore.db.crypt15",100,100));
  var found=BackupCandidates.sorted(entries);
  if(found.size()!=2||!found.get(0).id.equals("1")||!found.get(1).id.equals("2"))throw new AssertionError("Unexpected full backup selection");
  var noDates=BackupCandidates.sorted(List.of(new BackupCandidates.Entry("old","msgstore-2026-12-01.1.db.crypt15",0,100),new BackupCandidates.Entry("new","msgstore-2026-12-02.1.db.crypt15",0,100),new BackupCandidates.Entry("current","msgstore.db.crypt15",0,100)));
  if(!noDates.get(0).id.equals("current")||!noDates.get(1).id.equals("new"))throw new AssertionError("Missing timestamps must prefer current then newest dated backup");
  System.out.println("Folder candidate filtering and sort passed.");
 }
}
