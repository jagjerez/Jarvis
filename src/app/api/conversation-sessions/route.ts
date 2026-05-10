import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUser } from "@/lib/auth/server";
import { createConversationSession } from "@/features/assistant/application/create-conversation-session";
import { ensureUserProfile } from "@/features/assistant/infrastructure/profile-repository";

const createSessionSchema = z.object({
  mode: z.enum(["general", "teacher"]).default("general"),
});

export async function POST(request: Request) {
  try {
    const { user } = await getAuthenticatedUser();

    if (!user) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }

    const body = createSessionSchema.parse(await request.json());
    await ensureUserProfile(user);
    const session = await createConversationSession({ userId: user.id, mode: body.mode });

    return NextResponse.json({ session });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to create session.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
