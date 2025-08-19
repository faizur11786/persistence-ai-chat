import ChatContainer from "@/components/chat/chat-container";
import { Suspense } from "react";

export default async function ChatPage({}) {
  return (
    <div className="flex flex-col h-full">
      <Suspense fallback={<div>Loading...</div>}>
        <ChatContainer isWelcome={true} />
      </Suspense>
    </div>
  );
}
