import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getCurrentUser, getCurrentUserOrThrow } from "./users";
import { Doc } from "./_generated/dataModel";
import { partSchema } from "./schema";
import { get } from "http";

export const send = mutation({
  args: { body: v.string() },
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrThrow(ctx);
    console.log("Sending message from user:", user);
  },
});

export const generateUploadUrl = mutation({
  handler: async (ctx) => {
    await getCurrentUserOrThrow(ctx);
    return await ctx.storage.generateUploadUrl();
  },
});

export const getUploadUrl = query({
  args: { storageId: v.id("_storage") },
  handler: async (ctx, args) => {
    await getCurrentUserOrThrow(ctx);
    const url = await ctx.storage.getUrl(args.storageId);
    return url;
  },
});

export const createConversation = mutation({
  args: {
    title: v.string(),
  },
  handler: async (ctx, args) => {
    try {
      const user = await getCurrentUserOrThrow(ctx);
      const conversationId = await ctx.db.insert("conversations", {
        user: user._id,
        title: args.title,
      });

      return conversationId;
    } catch (error) {
      // If we can't get the current user, don't create a conversation
      console.warn("Not creating conversation because no user found:", error);
      return null;
    }
  },
});

export const createMessage = mutation({
  args: {
    conversationId: v.id("conversations"),
    content: v.array(partSchema),
    role: v.union(v.literal("user"), v.literal("assistant")),
    attachments: v.optional(v.array(v.id("_storage"))),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrThrow(ctx);
    const messageId = await ctx.db.insert("massages", {
      user: user._id,
      ...args,
    });
    return messageId;
  },
});

export const getMessagesByConversationId = query({
  args: {
    conversationId: v.optional(v.id("conversations")),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);

    if (!user || !args.conversationId) {
      return null;
    }

    // const conversation = await ctx.db
    //   .query("conversations")
    //   .withIndex("by_id", (q) => q.eq("_id", args.conversationId!))
    //   .unique();

    // if (!conversation) {
    //   return [];
    // }

    // Then, get all messages for that conversation
    const messages = await ctx.db
      .query("massages") // Note: This is spelled "massages" in the schema
      .withIndex("byConversationId", (q) =>
        q.eq("conversationId", args.conversationId!),
      )
      .collect();

    // console.log("messages", messages[0].attachments);

    if (messages.length) {
      return messages.map((msg) => ({
        id: msg._id.toString(),
        role: msg.role,
        parts: msg.content,
      }));
    }

    return [];
  },
});

export const getConversationsByUserId = query({
  args: {},
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) {
      return null;
    }
    const conversations = await ctx.db
      .query("conversations")
      .withIndex("byUser", (q) => q.eq("user", user._id))
      .order("desc")
      .collect();

    return conversations;
  },
});
