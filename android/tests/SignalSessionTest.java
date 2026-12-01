package com.contextbridge.companion;
public final class SignalSessionTest {
    public static void main(String[] args){
        SignalSession s=new SignalSession();
        s.observe("a","Example",1,1);assert s.snapshot(1).isEmpty();
        s.start(10);s.observe("a","Same label",1,11);s.observe("b","Same label",1,11);
        assert s.snapshot(11).size()==2;
        s.select("a",true,12);s.observe("a","Same label",2,13);s.observe("a","Same label",2,14);s.observe("b","Same label",2,14);
        assert s.snapshot(14).get(0).count==1;assert s.snapshot(14).get(1).count==0;
        s.select("a",false,15);assert s.snapshot(15).get(0).count==0;
        s.clear();assert s.snapshot(16).isEmpty();
        s.start(20);s.observe("c","Example",3,21);assert !s.active(20+SignalSession.DURATION);assert s.snapshot(20+SignalSession.DURATION).isEmpty();
        System.out.println("Signal session checks passed.");
    }
}
