export type AssistantMode = "general" | "teacher";

export type MessageRole = "user" | "assistant";

export type ConversationSession = {
  id: string;
  userId: string;
  mode: AssistantMode;
  language: "english" | "german" | null;
  topic: string | null;
  objectives: string[];
  status: "active" | "ended";
  createdAt: string;
};

export type ConversationMessage = {
  id: string;
  sessionId: string;
  userId: string;
  role: MessageRole;
  content: string;
  createdAt: string;
};

export type UserProfile = {
  id: string;
  email: string | null;
  displayName: string | null;
  preferredPersonality: string;
  subtitlePreference: boolean;
};
