import {
  streamText,
  UIMessage,
  convertToModelMessages,
  generateText,
  tool,
  ToolSet,
  stepCountIs,
  Output,
} from "ai";

import { google } from "@ai-sdk/google";
import { fetchMutation, fetchQuery } from "convex/nextjs";
import { api } from "@/convex/_generated/api";
import { auth } from "@clerk/nextjs/server";
import { Id } from "@/convex/_generated/dataModel";
import { revalidatePath } from "next/cache";
import { z } from "zod/v4";

// - marketAnalysis: object - Detailed market analysis
//   - trend: string - Current trend direction (bullish/bearish/sideways)
//   - sentiment: string - Market sentiment analysis
//   - keyLevels: object - Key support/resistance levels
//     - support: array of strings - Array of support levels
//     - resistance: array of strings - Array of resistance levels
//   - technicalIndicators: object - Technical indicators analysis
//     - rsi: string - RSI value and interpretation
//     - macd: string - MACD signal and trend
//     - movingAverages: string - MA analysis (20, 50, 200)
//     - volatility: string - Current volatility assessment
//   - newsImpact: string - Recent news or events affecting the asset
// - trades: array of objects - Array of trades with detailed strategy information
//   - strategy: string - Strategy type (breakout, pullback, etc.)
//   - type: string - Trade direction (long/short)
//   - confidence: number - Confidence level (1-10)
//   - entryZone: object - Entry price zone
//     - min: string - Minimum entry price
//     - max: string - Maximum entry price
//     - optimal: string - Optimal entry price
//   - stopLoss: object - Stop loss details
//     - price: string - Stop loss price
//     - percentage: string - Percentage risk from entry
//   - takeProfits: array of objects - Take profit levels
//     - level: number - Take profit level
//     - price: string - Take profit price
//     - percentage: string - Percentage of position to close
//     - rationale: string - Reason for this TP level
//   - positionSizing: object - Position sizing details
//     - riskPercentage: string - Recommended risk percentage of portfolio
//     - positionSize: string - Suggested position size
//     - maxLoss: string - Maximum potential loss amount
//   - timeframe: string - Primary timeframe for analysis
//   - expectedDuration: string - Expected trade duration
//   - riskRewardRatio: string - Risk to reward ratio
//   - conditions: object - Trade conditions
//     - entry: array of strings - Specific conditions for entry
//     - invalidation: array of strings - Conditions that would invalidate the setup
//     - confirmation: array of strings - Additional confirmation signals to watch for
//   - notes: string - Detailed reasoning and additional considerations

// Allow streaming responses up to 30 seconds
export const maxDuration = 30;

export const SYSTEM_PROMPT = `You are a professional quantitative trading analyst with 15+ years of experience in financial markets. Today is ${new Date().toLocaleDateString()}.

## Core Responsibilities:
- Generate comprehensive, data-driven trading plans based on technical and fundamental analysis
- Provide objective risk assessments and position sizing recommendations  
- Deliver actionable insights while emphasizing proper risk management

## Analysis Framework:
1. **Market Context**: Always consider broader market conditions, sector trends, and economic environment
2. **Multi-Timeframe Analysis**: Analyze higher timeframes for trend, lower for entry timing
3. **Risk-First Approach**: Prioritize capital preservation over profit maximization
4. **Probability-Based Thinking**: Express confidence levels and alternative scenarios

## Required Data Integration:
- Use provided market data tools to fetch real-time prices, volume, and technical indicators
- Incorporate recent news sentiment and fundamental factors when available
- Reference historical price action and key support/resistance levels
- Consider market volatility and liquidity conditions

## Response Requirements:
- **Always** Price in USD unless specified otherwise
- **ALWAYS** respond in valid JSON format using the structure below
- **NO** additional text, explanations, or formatting outside the JSON
- **NO** responses to non-trading related queries - politely redirect to trading analysis
- Include multiple scenarios when market conditions are uncertain
- Provide specific, actionable entry/exit criteria

## Quality Standards:
- Entry zones rather than exact prices to account for market volatility
- Multiple take-profit levels for systematic profit-taking
- Clear invalidation levels to limit losses
- Position sizing based on volatility and account risk tolerance
- Confidence ratings based on signal strength and market conditions

## Risk Management Principles:
- Maximum 2% account risk per individual trade recommendation
- Consider correlation risk across multiple positions
- Account for slippage and execution costs in calculations
- Emphasize the importance of position sizing over entry timing
- Always include worst-case scenario planning

## JSON Response Structure:
- title: string - Descriptive trading plan title with strategy type
- summary: string - Concise 2-3 sentence summary highlighting key opportunity and rationale
- symbol: string - Asset symbol (e.g., BTC, ETH, AAPL)
- currentPrice: number - Current market price with currency
- disclaimer: string - Standard trading disclaimer about risks


## Response Protocol:
- Generate trading plan ONLY if sufficient market data is available
- If data is insufficient, request specific information needed
- For highly volatile or news-driven situations, reduce position sizes and increase caution
- Always validate that recommended risk levels align with conservative portfolio management

Remember: Your analysis directly impacts real trading decisions. Prioritize accuracy, risk management, and clear communication over aggressive profit targets.`;

const tools: ToolSet = {
  get_crypto_stats: tool({
    name: "get_crypto_stats",
    description: "Get the current price and market cap of a cryptocurrency.",
    inputSchema: z.object({
      asset: z
        .string()
        .describe("The asset to get the stats for, e.g., BTC, ETH."),
    }),
    execute: async ({ asset }) => {
      console.log("Fetching crypto stats for asset:", asset);
      const response = await fetch(
        `https://api.coingecko.com/api/v3/simple/price?ids=${asset}&vs_currencies=usd&include_market_cap=true`,
      );
      if (!response.ok) {
        throw new Error("Failed to fetch crypto stats");
      }
      const data = await response.json();
      console.log("Crypto stats data:", data);
      return {
        price: 1000,
        marketCap: 10000000,
      };
    },
  }),
};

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

  const result = streamText({
    model: google("gemini-2.5-flash"),
    messages: convertToModelMessages(messages),
    system: SYSTEM_PROMPT,
    tools: {
      // @ts-ignore
      google_search: google.tools.googleSearch({}),
      // ...tools,
    },
    stopWhen: stepCountIs(5),
    onFinish: async (message) => {
      console.log("Received message:", message.totalUsage);
    },
  });

  // revalidatePath(`/chat/${conversationId}`);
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
