import { google } from "@ai-sdk/google";
import { type Config } from "@convex-dev/agent";

export const defaultConfig = {
  languageModel: google("gemini-2.5-flash-lite"),
  // rawRequestResponseHandler,
  // usageHandler,
  callSettings: {
    temperature: 1.0,
  },
  // If you want to use vector search, you need to set this.
  // textEmbeddingModel,
} satisfies Config;
