import {PageHeader} from "@/components/page-header";
import {Conversations} from "@/components/workspace/conversations";
import {ChatNavigation} from "@/components/workspace/chat-navigation";
export default function Page(){return <><PageHeader title="Chats" description="Find the conversations and details that matter."/><ChatNavigation active="chats"/><Conversations/></>;}
