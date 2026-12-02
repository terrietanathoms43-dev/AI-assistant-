package com.contextbridge.companion;
public final class ReviewQueueTest {
 public static void main(String[] args){
  ReviewQueue q=new ReviewQueue();int[] calls={0};
  Runnable first=()->calls[0]+=1,latest=()->calls[0]+=10;
  assert q.request(first);assert q.busy();
  assert !q.request(first);assert !q.request(latest);
  Runnable next=q.finish();assert next==latest;assert !q.busy();
  next.run();assert calls[0]==10;
  assert q.request(first);assert !q.request(latest);
  q.cancelPending();assert q.finish()==null;assert !q.busy();
  assert q.request(latest);assert q.finish()==null;
  assert !q.busy();
  System.out.println("Review queue regression checks passed.");
 }
}
