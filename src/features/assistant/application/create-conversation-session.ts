import type { AssistantMode } from "../domain/types";
import { insertConversationSession } from "../infrastructure/conversation-repository";

export async function createConversationSession(input: { userId: string; mode: AssistantMode }) {
  return insertConversationSession(input);
}
