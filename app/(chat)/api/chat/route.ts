import {
  streamText,
  UIMessage,
  convertToModelMessages,
  generateText,
} from "ai";

import { google } from "@ai-sdk/google";
import { fetchMutation, fetchQuery } from "convex/nextjs";
import { api } from "@/convex/_generated/api";
import { auth } from "@clerk/nextjs/server";
import { Id } from "@/convex/_generated/dataModel";
import { revalidatePath } from "next/cache";

// Allow streaming responses up to 30 seconds
export const maxDuration = 30;

export async function POST(req: Request) {
  const { getToken } = await auth();
  const token = await getToken({ template: "convex" });

  const {
    messages,
    conversationId,
  }: {
    isWelcome?: boolean;
    messages: UIMessage[];
    conversationId: Id<"conversations">;
  } = await req.json();

  if (!conversationId || !token) {
    return new Response("Invalid request", { status: 400 });
  }

  const lastTextInput = messages[messages.length - 1].parts.find(
    (part) => part.type === "text",
  );

  const attachments = [];
  const attachmentIds: Id<"_storage">[] = [];

  const lastFileInput = messages[messages.length - 1]?.parts.find(
    (part) => part.type === "file",
  );

  if (lastFileInput) {
    const postUrl = await fetchMutation(
      api.messages.generateUploadUrl,
      {},
      { token },
    );
    const [meta, base64Data] = lastFileInput.url.split(",");
    const mimeMatch = meta.match(/data:(.*);base64/);
    const mimeType = mimeMatch ? mimeMatch[1] : "application/octet-stream";

    const binary = Buffer.from(base64Data, "base64");
    const file = new Blob([binary], { type: mimeType });

    const result = await fetch(postUrl, {
      method: "POST",
      headers: { "Content-Type": file.type },
      body: file,
    });

    const { storageId } = await result.json();

    const getUploadUrl = await fetchQuery(
      api.messages.getUploadUrl,
      { storageId: storageId as Id<"_storage"> },
      { token },
    );

    attachments.push({
      type: "file" as const,
      name: lastFileInput.filename || "",
      url: getUploadUrl || "",
      mediaType: lastFileInput?.mediaType,
    });
    attachmentIds.push(storageId as Id<"_storage">);
  }

  await fetchMutation(
    api.messages.createMessage,
    {
      content: [
        ...attachments,
        { type: "text", text: lastTextInput?.text || "" },
      ],
      conversationId: conversationId,
      attachments: attachmentIds,
      role: "user",
    },
    { token },
  );
  const result = streamText({
    model: google("gemini-2.5-flash-lite"),
    messages: convertToModelMessages(messages),
    tools: {
      // @ts-ignore
      google_search: google.tools.googleSearch({}),
    },
    onFinish: async (message) => {
      await fetchMutation(
        api.messages.createMessage,
        {
          content: [
            { type: "text", text: message.text },
            ...(message.sources
              ? message.sources
                  .filter((source) => source.sourceType === "url")
                  .map((source) => ({
                    type: "source-url" as const,
                    url: source.url,
                    title: source.title!,
                    sourceId: source.id,
                  }))
              : []),
          ],
          conversationId: conversationId,
          role: "assistant",
        },
        { token },
      );

      const conversation = await fetchQuery(
        api.conversations.getConversationById,
        { id: conversationId },
        { token },
      );
      if (conversation?.title.toLowerCase() !== "untitled") return;
      conversationTitleGenerator(messages, conversationId, token);
    },
  });

  revalidatePath(`/chat/${conversationId}`);
  return result.toUIMessageStreamResponse({
    sendSources: true,
    sendReasoning: true,
  });
}

const conversationTitleGenerator = async (
  messages: UIMessage[],
  conversationId: Id<"conversations">,
  token: string,
) => {
  const { text: data } = await generateText({
    model: google("gemini-2.5-flash-lite"),
    messages: convertToModelMessages(messages),
    system:
      "Your task is to generate a concise and descriptive title for a conversation based on the messages exchanged. The title should capture the main topic or theme of the conversation in a few words.",
    maxOutputTokens: 10,
    onStepFinish: (step) => {
      fetchMutation(
        api.conversations.upsertConversation,
        { title: step.text, conversationId: conversationId },
        { token },
      );
    },
  });
  return data;
};
