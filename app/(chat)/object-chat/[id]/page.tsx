import { Id } from "@/convex/_generated/dataModel";
import { Suspense } from "react";
import ChatContainer from "@/components/chat/chat-container";

type Props = {
  params: Promise<{ id: Id<"conversations"> }>;
};

export default async function ChatPage({ params }: Props) {
  const { id } = await params;

  return (
    <div className="flex flex-col h-full rounded-b-xl overflow-hidden">
      <Suspense
        fallback={<div className="mx-auto max-w-2xl w-full">Loading...</div>}
      >
        <ChatContainer
          conversationId={id as Id<"conversations">}
          isWelcome={false}
        />
      </Suspense>
    </div>
  );
}
