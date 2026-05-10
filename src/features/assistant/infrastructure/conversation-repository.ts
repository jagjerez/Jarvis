import { query } from "@/lib/db/pool";
import type { AssistantMode, ConversationMessage, ConversationSession, MessageRole } from "../domain/types";

type SessionRow = {
  id: string;
  user_id: string;
  mode: AssistantMode;
  language: "english" | "german" | null;
  topic: string | null;
  objectives: string[] | null;
  status: "active" | "ended";
  created_at: string;
};

type MessageRow = {
  id: string;
  session_id: string;
  user_id: string;
  role: MessageRole;
  content: string;
  created_at: string;
};

export async function insertConversationSession(input: { userId: string; mode: AssistantMode }) {
  const result = await query<SessionRow>(
    `insert into conversation_sessions (user_id, mode, status, objectives)
     values ($1, $2, 'active', '{}')
     returning id, user_id, mode, language, topic, objectives, status, created_at`,
    [input.userId, input.mode],
  );

  return mapSession(result.rows[0]);
}

export async function getConversationSession(input: { userId: string; sessionId: string }) {
  const result = await query<SessionRow>(
    `select id, user_id, mode, language, topic, objectives, status, created_at
     from conversation_sessions
     where id = $1 and user_id = $2`,
    [input.sessionId, input.userId],
  );

  if (!result.rows[0]) {
    throw new Error("Conversation session not found.");
  }

  return mapSession(result.rows[0]);
}

export async function listRecentMessages(input: { userId: string; sessionId: string; limit?: number }) {
  const result = await query<MessageRow>(
    `select id, session_id, user_id, role, content, created_at
     from messages
     where user_id = $1 and session_id = $2
     order by created_at desc
     limit $3`,
    [input.userId, input.sessionId, input.limit ?? 12],
  );

  return [...result.rows].reverse().map(mapMessage);
}

export async function insertMessage(
  input: { userId: string; sessionId: string; role: MessageRole; content: string; provider?: string },
) {
  const result = await query<MessageRow>(
    `insert into messages (user_id, session_id, role, content, metadata)
     values ($1, $2, $3, $4, $5)
     returning id, session_id, user_id, role, content, created_at`,
    [input.userId, input.sessionId, input.role, input.content, input.provider ? { provider: input.provider } : {}],
  );

  return mapMessage(result.rows[0]);
}

function mapSession(row: SessionRow): ConversationSession {
  return {
    id: row.id,
    userId: row.user_id,
    mode: row.mode,
    language: row.language,
    topic: row.topic,
    objectives: row.objectives ?? [],
    status: row.status,
    createdAt: row.created_at,
  };
}

function mapMessage(row: MessageRow): ConversationMessage {
  return {
    id: row.id,
    sessionId: row.session_id,
    userId: row.user_id,
    role: row.role,
    content: row.content,
    createdAt: row.created_at,
  };
}
