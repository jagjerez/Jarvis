import OpenAI from "openai";
import { getOpenAIEnv } from "@/lib/env";

export type AssistantChatMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

export async function generateAssistantResponse(messages: AssistantChatMessage[]) {
  const { apiKey, model } = getOpenAIEnv();
  const latestUserText = [...messages].reverse().find((message) => message.role === "user")?.content ?? "";

  if (!apiKey) {
    return {
      text: buildLocalFallbackResponse(latestUserText),
      provider: "local-fallback" as const,
    };
  }

  const client = new OpenAI({ apiKey });
  const completion = await client.chat.completions.create({
    model,
    messages,
  });

  const text = completion.choices[0]?.message?.content?.trim();

  if (!text) {
    throw new Error("OpenAI returned an empty assistant response.");
  }

  return {
    text,
    provider: "openai" as const,
  };
}

function buildLocalFallbackResponse(latestUserText: string) {
  if (!latestUserText.trim()) {
    return "I am ready. Tell me what you want to work on first.";
  }

  return `I heard you: "${latestUserText.trim()}". OpenAI is not configured yet, so this local fallback confirms the conversation loop and persistence are working.`;
}
