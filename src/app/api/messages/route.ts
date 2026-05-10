import { NextResponse } from "next/server";
import { z } from "zod";
import { sendUserTurn } from "@/features/assistant/application/send-user-turn";
import { getAuthenticatedUser } from "@/lib/auth/server";

const sendMessageSchema = z.object({
  sessionId: z.string().uuid(),
  text: z.string().trim().min(1).max(5000),
});

export async function POST(request: Request) {
  try {
    const { user } = await getAuthenticatedUser();

    if (!user) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }

    const body = sendMessageSchema.parse(await request.json());
    const result = await sendUserTurn({ user, sessionId: body.sessionId, text: body.text });

    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to send message.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
