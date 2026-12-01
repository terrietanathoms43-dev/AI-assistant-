import type { Message, Commitment, Topic } from "./types";
export const messages: Message[] = [
 {id:"m1",conversation:"Product workshop",sender:"Alex",body:"Please prepare the onboarding outline for Thursday's workshop. We can review it together before the session.",time:"Mon, 9:20 AM",source:"demo"},
 {id:"m2",conversation:"Product workshop",sender:"Morgan",body:"Agreed. We'll use the staging environment for the demo, not production.",time:"Mon, 9:32 AM",source:"demo"},
 {id:"m3",conversation:"Product workshop",sender:"Alex",body:"The workshop starts Thursday at 2 PM. The venue is still undecided.",time:"Mon, 10:05 AM",source:"demo"},
 {id:"m4",conversation:"Study group",sender:"Sam",body:"Let's compare probability practice questions on Friday. I'll bring the worked examples.",time:"Mon, 11:15 AM",source:"demo"},
 {id:"m5",conversation:"Study group",sender:"Jordan",body:"Could you review the probability worksheet before Friday?",time:"Mon, 11:30 AM",source:"demo"},
 {id:"m6",conversation:"Volunteer planning",sender:"Riley",body:"Saturday morning works for the cleanup. We still need to agree on the meeting place.",time:"Mon, 12:10 PM",source:"demo"}
];
export const commitments: Commitment[] = [
 {id:"c1",title:"Prepare onboarding outline",detail:"Review the outline with the workshop group.",sourceId:"m1",due:"Thursday",status:"open"},
 {id:"c2",title:"Review probability worksheet",detail:"Confirm whether you can take this on.",sourceId:"m5",due:"Friday",status:"review"}
];
export const topics: Topic[] = [
 {id:"t1",name:"Workshop planning",query:"workshop",following:true},
 {id:"t2",name:"Probability practice",query:"probability",following:true},
 {id:"t3",name:"Venue decisions",query:"venue",following:false}
];
