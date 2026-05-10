import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUser } from "@/lib/auth/server";
import { generateSpeech } from "@/lib/openai/audio";

const speechSchema = z.object({
  text: z.string().trim().min(1).max(4000),
});

export async function POST(request: Request) {
  try {
    const { user } = await getAuthenticatedUser();

    if (!user) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }

    const body = speechSchema.parse(await request.json());
    const audio = await generateSpeech({ text: body.text });

    return new Response(audio, {
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Speech generation failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
