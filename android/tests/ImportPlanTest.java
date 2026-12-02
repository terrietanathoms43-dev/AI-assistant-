package com.contextbridge.companion;
public final class ImportPlanTest {
 public static void main(String[] args){
  long now=10000000L;
  String from="2026-12-01T08:00",to="2026-12-01T09:30";
  ImportPlan plan=ImportPlan.restore(from,to,"DMY",now,now+1000);
  assert plan!=null&&plan.start.toString().equals(from)&&plan.end.toString().equals(to)&&plan.order.equals("DMY");
  assert ImportPlan.restore(from,to,"DMY",now,now+ImportPlan.TTL)==null;
  assert ImportPlan.restore(from,to,"DMY",now,now-1)==null;
  assert ImportPlan.restore(to,from,"DMY",now,now)==null;
  assert ImportPlan.restore(from,to,"unknown",now,now)==null;
  assert ImportPlan.restore(null,to,"DMY",now,now)==null;
  assert ImportPlan.restore("2026-12-01T08:00:01",to,"DMY",now,now)==null;
  System.out.println("Import plan range and expiry checks passed.");
 }
}
