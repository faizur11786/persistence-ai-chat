import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getCurrentUserOrThrow } from "./users";

export const getConversationById = query({
  args: { id: v.id("conversations") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id);
  },
});

export const upsertConversation = mutation({
  args: {
    title: v.string(),
    conversationId: v.optional(v.id("conversations")),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrThrow(ctx);
    if (!args.conversationId) {
      const id = await ctx.db.insert("conversations", {
        user: user._id,
        title: args.title,
      });
      return id;
    } else {
      await ctx.db.patch(args.conversationId, {
        title: args.title,
      });
    }
  },
});
