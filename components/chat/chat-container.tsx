import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { UIMessage } from "ai";
import React, { FC, Suspense } from "react";
import Chat from "./chat";
import { preloadQuery } from "convex/nextjs";
import { redirect } from "next/navigation";
import { getAuthToken } from "@/lib/token";

type Props = {
  isWelcome?: boolean;
  conversationId?: Id<"conversations">;
};

const ChatContainer: FC<Props> = async ({ conversationId, isWelcome }) => {
  const token = await getAuthToken();

  const data = await preloadQuery(
    api.messages.getMessagesByConversationId,
    { conversationId },
    { token },
  );

  if (conversationId && !data._valueJSON) {
    return redirect("/chat");
  }

  return (
    <>
      {/* {isWelcome && (
        <div>
          <p>Welcome to trade Lens</p>
        </div>
      )} */}

      <Chat
        isWelcome={isWelcome}
        initialMessages={
          data && data?._valueJSON && conversationId
            ? // @ts-ignore
              (data._valueJSON as UIMessage[])
            : undefined
        }
      />
    </>
  );
};

export default ChatContainer;
