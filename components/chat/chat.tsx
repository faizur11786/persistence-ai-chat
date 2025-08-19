"use client";

import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import { Message, MessageContent } from "@/components/ai-elements/message";
import {
  PromptInput,
  PromptInputButton,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
  PromptInputTools,
} from "@/components/ai-elements/prompt-input";
import { useEffect, useRef, useState } from "react";
import { useChat } from "@ai-sdk/react";
import { Response } from "@/components/ai-elements/response";
import {
  Source,
  Sources,
  SourcesContent,
  SourcesTrigger,
} from "@/components/ai-elements/source";
import {
  Reasoning,
  ReasoningContent,
  ReasoningTrigger,
} from "@/components/ai-elements/reasoning";
import { Loader } from "@/components/ai-elements/loader";
import { Paperclip, X } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useParams, useRouter } from "next/navigation";
import { api } from "@/convex/_generated/api";
import { useMutation } from "convex/react";
import Image from "next/image";
import { useConversationStore } from "@/stores/conversationStore";
import { Id } from "@/convex/_generated/dataModel";
import { UIMessage } from "ai";

export default function Chat({
  isWelcome,
  initialMessages,
}: {
  isWelcome?: boolean;
  initialMessages?: UIMessage[];
}) {
  const router = useRouter();
  const params = useParams();
  const [input, setInput] = useState("");
  const conversationId = params.id as Id<"conversations"> | null;

  const upsertConversation = useMutation(api.conversations.upsertConversation);

  const { messages, sendMessage, status, error } = useChat({
    messages: initialMessages,
  });

  const { setMessage, message, clearMessage } = useConversationStore();

  const [files, setFiles] = useState<FileList | undefined>(undefined);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isWelcome) {
      const conversationData = await upsertConversation({
        title: "Untitled",
      });
      if (conversationData) {
        setMessage({
          text: input,
          files: files,
          isWelcome: true,
          conversationId: conversationData,
        });
        router.replace(`/chat/${conversationData}`);
      }
    } else {
      if ((input.trim() || (files && files.length)) && conversationId) {
        sendMessage({ text: input, files }, { body: { conversationId } });
        setInput("");
        if (files && files.length > 0) {
          fileInputRef.current!.value = "";
          setFiles(undefined);
        }
      }
    }
  };

  useEffect(() => {
    if (!isWelcome && message && message.isWelcome) {
      sendMessage(
        { text: message.text, files: message.files },
        {
          body: { conversationId: message.conversationId },
        },
      );
      clearMessage();
    }
  }, [message, isWelcome, clearMessage, sendMessage]);

  return (
    <>
      {conversationId ? (
        <Conversation className="h-full">
          <ConversationContent className="mx-auto max-w-2xl w-full">
            {error && (
              <div className="text-red-500 mb-4">
                An error occurred: {error.message}
              </div>
            )}
            {messages.map((message) => (
              <div key={message.id}>
                {message.role === "assistant" &&
                  (() => {
                    const sources = message.parts.filter(
                      (part) => part.type === "source-url",
                    );
                    if (sources.length === 0) return null;
                    return (
                      <Sources key={`${message.id}-sources`}>
                        <SourcesTrigger count={sources.length} />
                        {message.parts.map((part, i) => {
                          switch (part.type) {
                            case "source-url":
                              return (
                                <>
                                  <SourcesContent
                                    key={`${message.id}-sources-${i}`}
                                  >
                                    <Source
                                      key={`${message.id}-${i}`}
                                      href={part.url}
                                      title={part.url}
                                    />
                                  </SourcesContent>
                                </>
                              );
                          }
                        })}
                      </Sources>
                    );
                  })()}
                <Message from={message.role} key={message.id}>
                  <MessageContent>
                    {message.parts.map((part, i) => {
                      switch (part.type) {
                        case "text":
                          return (
                            <Response key={`${message.id}-${i}`}>
                              {part.text}
                            </Response>
                          );
                        case "file":
                          if (part.mediaType?.startsWith("image/")) {
                            return (
                              <Image
                                key={`${message.id}-${i}`}
                                src={part.url}
                                alt={part.filename ?? `attachment-${i}`}
                                width={250}
                                height={250}
                                className="mb-3 rounded-lg"
                              />
                            );
                          }
                          return;
                        case "reasoning":
                          return (
                            <Reasoning
                              key={`${message.id}-${i}`}
                              className="w-full"
                              isStreaming={status === "streaming"}
                            >
                              <ReasoningTrigger />
                              <ReasoningContent>{part.text}</ReasoningContent>
                            </Reasoning>
                          );
                        default:
                          return null;
                      }
                    })}
                  </MessageContent>
                </Message>
              </div>
            ))}
            {status === "submitted" && <Loader />}
          </ConversationContent>
          <ConversationScrollButton />
        </Conversation>
      ) : null}

      <div className="mx-auto max-w-2xl w-full">
        <PromptInput onSubmit={handleSubmit}>
          <PromptInputTextarea
            onChange={(e) => setInput(e.target.value)}
            value={input}
          />
          {files && files.length > 0 && files[0] && (
            <Label className="text-sm text-gray-500">
              {files[0].name}{" "}
              <Button
                size={"sm"}
                variant={"destructive"}
                onClick={() => {
                  console.log("Removing file");
                  setFiles(undefined);
                  if (fileInputRef.current) {
                    fileInputRef.current.value = "";
                  }
                }}
              >
                <X size={16} />
              </Button>
            </Label>
          )}
          <PromptInputToolbar>
            <PromptInputTools>
              <PromptInputButton onClick={() => fileInputRef.current?.click()}>
                <Paperclip />
                <span>Add Image</span>
                <input
                  id="file-upload"
                  type="file"
                  className="hidden"
                  onChange={(event) => {
                    if (event.target.files) {
                      setFiles(event.target.files);
                    }
                  }}
                  accept="image/*"
                  multiple={false}
                  ref={fileInputRef}
                />
              </PromptInputButton>
            </PromptInputTools>
            <PromptInputSubmit disabled={!files && !input} status={status} />
          </PromptInputToolbar>
        </PromptInput>
      </div>
    </>
  );
}
