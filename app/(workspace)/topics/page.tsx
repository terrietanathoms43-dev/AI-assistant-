import {PageHeader} from "@/components/page-header";
import {Topics} from "@/components/workspace/topics";
import {ChatNavigation} from "@/components/workspace/chat-navigation";
export default function Page(){return <><PageHeader title="Chats" description="Keep related discussions together."/><ChatNavigation active="topics"/><Topics/></>;}
