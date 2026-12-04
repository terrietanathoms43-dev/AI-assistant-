package com.contextbridge.companion;
public class ReplyRulesTest {
 public static void main(String[] args){
  if(!ReplyRules.replyLabel(" Reply ")||ReplyRules.replyLabel("Mark as read")||ReplyRules.replyLabel("Delete"))throw new AssertionError("reply action label");
  if(!ReplyRules.whatsApp("com.whatsapp")||ReplyRules.whatsApp("com.whatsapp.fake"))throw new AssertionError("package");
  if(ReplyRules.automatic("are we meeting tomorrow?","Alex")!=null||ReplyRules.automatic("send money","Alex")!=null||ReplyRules.automatic("hi transfer money","Alex")!=null)throw new AssertionError("auto unsafe");
  if(!ReplyRules.automatic("Hello!","Alex").contains("Bubbli here, replying on behalf of Alex"))throw new AssertionError("disclosure");
  if(ReplyRules.automatic("hello","")!=null||ReplyRules.fresh(200000,1000)||!ReplyRules.fresh(2000,1000))throw new AssertionError("guard");
  if(ReplyRules.suggestions("Are we meeting tomorrow?")[0].contains("Yes"))throw new AssertionError("invented confirmation");
 }
}
