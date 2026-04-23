"use client";
import { useChat, experimental_useObject as useObject } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";

export default function ChatPage({}) {
  const { messages, sendMessage, status, error } = useChat({
    transport: new DefaultChatTransport({
      api: "/api/trades",
    }),
  });
  console.log("messages", messages);
  return (
    <div className="flex flex-col h-full rounded-b-xl overflow-hidden">
      <button
        onClick={() =>
          sendMessage({
            text: "Give a trade idea in BTC, I'm a intraday conservative trader",
          })
        }
      >
        Generate
      </button>
      {messages.map((message, index) => (
        <div key={index} className="text-blue-500">
          <strong>{message.role}:</strong>{" "}
          {message.parts.map((part, partIndex) => {
            switch (part.type) {
              case "text":
                if (part.text.startsWith("```") && part.text.endsWith("```")) {
                  const cleaned = part.text.replace(/```json|```/g, "").trim();
                  return (
                    <div className="overflow-auto" key={partIndex}>
                      <pre key={partIndex} className="bg-gray-100 p-2 rounded">
                        <code>
                          {JSON.stringify(JSON.parse(cleaned), null, 2)}
                        </code>
                      </pre>
                    </div>
                  );
                }
                return <p key={partIndex}>{part.text}</p>;
            }
          })}
        </div>
      ))}
    </div>
  );
}
