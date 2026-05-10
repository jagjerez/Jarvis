import { describe, expect, it } from "vitest";
import { buildAssistantMessages } from "./prompts";
import type { ConversationSession, UserProfile } from "../domain/types";

const profile: UserProfile = {
  id: "user-1",
  email: "ana@example.com",
  displayName: "Ana",
  preferredPersonality: "calm, direct mentor",
  subtitlePreference: true,
};

const baseSession: ConversationSession = {
  id: "session-1",
  userId: "user-1",
  mode: "general",
  language: null,
  topic: null,
  objectives: [],
  status: "active",
  createdAt: new Date(0).toISOString(),
};

describe("buildAssistantMessages", () => {
  it("uses the general assistant path without exposing orchestration", () => {
    const messages = buildAssistantMessages({
      mode: "general",
      profile,
      session: baseSession,
      recentMessages: [],
      userText: "Help me plan tomorrow.",
    });

    expect(messages[0]?.content).toContain("calm, direct mentor");
    expect(messages[0]?.content).toContain("Do not mention internal agents");
    expect(messages.at(-1)).toEqual({ role: "user", content: "Help me plan tomorrow." });
  });

  it("uses teacher session constraints when the session is in teacher mode", () => {
    const messages = buildAssistantMessages({
      mode: "teacher",
      profile,
      session: {
        ...baseSession,
        mode: "teacher",
        language: "english",
        topic: "job interview",
        objectives: ["past tense", "professional vocabulary"],
      },
      recentMessages: [],
      userText: "Let's practice.",
    });

    expect(messages[0]?.content).toContain("Mode: language teacher for english");
    expect(messages[0]?.content).toContain("Session topic: job interview");
    expect(messages[0]?.content).toContain("past tense, professional vocabulary");
  });
});
