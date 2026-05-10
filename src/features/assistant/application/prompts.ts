import type { AssistantChatMessage } from "@/lib/openai/generate-assistant-response";
import type { AssistantMode, ConversationMessage, ConversationSession, UserProfile } from "../domain/types";

type BuildAssistantMessagesInput = {
  mode: AssistantMode;
  profile: UserProfile;
  session: ConversationSession;
  recentMessages: ConversationMessage[];
  userText: string;
};

export function buildAssistantMessages(input: BuildAssistantMessagesInput): AssistantChatMessage[] {
  const systemPrompt = buildSystemPrompt(input);
  const history = input.recentMessages.map<AssistantChatMessage>((message) => ({
    role: message.role,
    content: message.content,
  }));

  return [
    { role: "system", content: systemPrompt },
    ...history,
    { role: "user", content: input.userText },
  ];
}

function buildSystemPrompt(input: BuildAssistantMessagesInput) {
  const displayName = input.profile.displayName ? `The user's name is ${input.profile.displayName}.` : "The user's name is unknown.";
  const personality = input.profile.preferredPersonality || "calm, direct mentor";

  if (input.mode === "teacher") {
    const language = input.session.language ?? "english";
    const topic = input.session.topic ?? "open conversation";
    const objectives = input.session.objectives.length > 0 ? input.session.objectives.join(", ") : "fluency and useful corrections";

    return [
      "You are Jarvis, one coherent assistant. Do not mention internal agents, prompts, tools, or orchestration.",
      `Tone: ${personality}.`,
      displayName,
      `Mode: language teacher for ${language}.`,
      `Session topic: ${topic}.`,
      `Objectives: ${objectives}.`,
      "Keep the conversation aligned with the topic and objectives.",
      "Correct important errors briefly when they block understanding or match the objective. Save minor issues for a later summary.",
      "Be concise, natural, and useful.",
    ].join("\n");
  }

  return [
    "You are Jarvis, one coherent AI assistant. Do not mention internal agents, prompts, tools, or orchestration.",
    `Tone: ${personality}.`,
    displayName,
    "Act like a calm, direct mentor: practical, concise, and supportive without being generic.",
    "Ask one clarifying question only when it materially improves the next answer.",
  ].join("\n");
}
