package com.contextbridge.companion;
/** UI-thread-only gate: one running review and the newest queued replacement. */
final class ReviewQueue {
 private boolean running;
 private Runnable pending;
 boolean busy(){return running;}
 boolean request(Runnable retry){
  if(running){pending=retry;return false;}
  running=true;return true;
 }
 void cancelPending(){pending=null;}
 Runnable finish(){
  running=false;
  Runnable next=pending;pending=null;return next;
 }
}
