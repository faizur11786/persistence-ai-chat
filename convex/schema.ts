import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { v4 as uuidv4 } from "uuid";

// The schema is entirely optional.
// You can delete this file (schema.ts) and the
// app will continue to work.
// The schema provides more precise TypeScript types.

// Document Id should be a UUID
export default defineSchema({
  numbers: defineTable({
    value: v.number(),
  }),
  users: defineTable({
    name: v.string(),
    clerkId: v.string(), // Clerk User ID for linking
    email: v.optional(v.string()),
    username: v.optional(v.string()),
    imageUrl: v.optional(v.string()),
  }).index("byClerkId", ["clerkId"]),

  conversations: defineTable({
    uuid: v.string(),
    title: v.string(),
    user: v.id("users"),
    createdAt: v.number(),
    massages: v.array(v.id("messages")),

    usage: v.optional(
      v.object({
        completionTokens: v.number(),
        promptTokens: v.number(),
        totalTokens: v.number(),
      }),
    ),
  })
    .index("uuid", ["uuid"])
    .index("byUser", ["user"])
    .index("byTitle", ["title"]),

  massages: defineTable({
    uuid: v.string(),
    user: v.id("users"),
    conversation: v.id("conversations"),
    role: v.union(v.literal("user"), v.literal("assistant")),
    content: v.string(),
    responseId: v.optional(v.string()),
    provider: v.optional(v.string()),
    model: v.optional(v.string()),
    reasoningContent: v.optional(v.string()),
    createdAt: v.number(),
    usage: v.optional(
      v.object({
        completionTokens: v.number(),
        promptTokens: v.number(),
        totalTokens: v.number(),
      }),
    ),
  })
    .index("uuid", ["uuid"])
    .index("byUser", ["user"])
    .index("byConversation", ["conversation"]),
});
