import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth/server";
import { transcribeAudio } from "@/lib/openai/audio";

export async function POST(request: Request) {
  try {
    const { user } = await getAuthenticatedUser();

    if (!user) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }

    const formData = await request.formData();
    const audio = formData.get("audio");

    if (!(audio instanceof File)) {
      return NextResponse.json({ error: "Audio file is required." }, { status: 400 });
    }

    if (audio.size > 20 * 1024 * 1024) {
      return NextResponse.json({ error: "Audio file is too large. Keep recordings under 20MB." }, { status: 413 });
    }

    const text = await transcribeAudio({ audio });

    return NextResponse.json({ text });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Transcription failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
