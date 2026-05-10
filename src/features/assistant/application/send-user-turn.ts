import type { AuthenticatedUser } from "@/lib/auth/user";
import { generateAssistantResponse } from "@/lib/openai/generate-assistant-response";
import { getConversationSession, insertMessage, listRecentMessages } from "../infrastructure/conversation-repository";
import { getUserProfile } from "../infrastructure/profile-repository";
import { buildAssistantMessages } from "./prompts";

export async function sendUserTurn(input: { user: AuthenticatedUser; sessionId: string; text: string }) {
  const session = await getConversationSession({ userId: input.user.id, sessionId: input.sessionId });

  if (session.status !== "active") {
    throw new Error("Conversation session is not active.");
  }

  const [profile, recentMessages] = await Promise.all([
    getUserProfile(input.user),
    listRecentMessages({ userId: input.user.id, sessionId: session.id }),
  ]);

  const userMessage = await insertMessage({
    userId: input.user.id,
    sessionId: session.id,
    role: "user",
    content: input.text,
  });

  const messages = buildAssistantMessages({
    mode: session.mode,
    profile,
    session,
    recentMessages,
    userText: input.text,
  });
  const response = await generateAssistantResponse(messages);

  const assistantMessage = await insertMessage({
    userId: input.user.id,
    sessionId: session.id,
    role: "assistant",
    content: response.text,
    provider: response.provider,
  });

  return {
    session,
    userMessage,
    assistantMessage,
    memoryNotice: null as string | null,
  };
}
