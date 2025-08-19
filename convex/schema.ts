import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

// The schema is entirely optional.
// You can delete this file (schema.ts) and the
// app will continue to work.
// The schema provides more precise TypeScript types.

// Text part schema
const textPartSchema = v.object({
  type: v.literal("text"),
  text: v.string(),
});

// File part schema
const filePartSchema = v.object({
  type: v.literal("file"),
  mediaType: v.string(),
  name: v.string(),
  url: v.string(),
});

// Union schema for parts
export const partSchema = v.union(textPartSchema, filePartSchema);

export default defineSchema({
  numbers: defineTable({
    value: v.number(),
  }),
  users: defineTable({
    name: v.string(),
    clerkId: v.string(),
    email: v.optional(v.string()),
    imageUrl: v.optional(v.string()),
  }).index("byClerkId", ["clerkId"]),

  conversations: defineTable({
    user: v.optional(v.id("users")),
    title: v.string(),
    branchedFromConvoId: v.optional(v.id("conversations")),
    isPublic: v.optional(v.boolean()),
    isPinned: v.optional(v.boolean()),
    isGenerating: v.optional(v.boolean()),
    updatedAt: v.optional(v.number()),
    usage: v.optional(
      v.object({
        completionTokens: v.number(),
        promptTokens: v.number(),
        totalTokens: v.number(),
        costUSD: v.optional(v.number()),
      }),
    ),
  })
    .index("byUser", ["user"])
    .index("byTitle", ["title"]),

  // attachments: defineTable({
  //   user: v.optional(v.id("users")),
  //   filename: v.string(),
  //   size: v.number(),
  //   mediaType: v.optional(v.string()),
  //   url: v.optional(v.string()),
  //   storageId: v.id("_storage"),
  // })
  //   .index("byStorageId", ["storageId"])
  //   .index("byUser", ["user"]),

  massages: defineTable({
    user: v.optional(v.id("users")),
    conversationId: v.id("conversations"),
    role: v.union(v.literal("user"), v.literal("assistant")),
    parts: v.array(partSchema),
    attachments: v.optional(v.array(v.id("_storage"))),

    reasoning: v.optional(v.string()),
    provider: v.optional(v.string()),
    model: v.optional(v.string()),

    // reasoningContent: v.optional(v.string()),
    // responseId: v.optional(v.string()),
    // isWebSearch: v.optional(v.boolean()),
    // reasoningEffort: v.optional(
    //   v.union(v.literal("low"), v.literal("medium"), v.literal("high")),
    // ),

    usage: v.optional(
      v.object({
        completionTokens: v.number(),
        promptTokens: v.number(),
        totalTokens: v.number(),
        costUSD: v.optional(v.number()),
      }),
    ),
  })
    .index("byUser", ["user"])
    .index("byConversationId", ["conversationId"]),
});
