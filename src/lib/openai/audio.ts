import OpenAI from "openai";
import { getOpenAIEnv } from "@/lib/env";

export async function transcribeAudio(input: { audio: File }) {
  const { apiKey, transcriptionModel } = getOpenAIEnv();

  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is required for audio transcription.");
  }

  const client = new OpenAI({ apiKey });
  const transcription = await client.audio.transcriptions.create({
    file: input.audio,
    model: transcriptionModel,
  });

  const text = transcription.text?.trim();

  if (!text) {
    throw new Error("Could not transcribe audio. Try again or use text input.");
  }

  return text;
}

export async function generateSpeech(input: { text: string }) {
  const { apiKey, speechModel, speechVoice } = getOpenAIEnv();

  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is required for speech generation.");
  }

  const client = new OpenAI({ apiKey });
  const response = await client.audio.speech.create({
    model: speechModel,
    voice: speechVoice,
    input: input.text,
    response_format: "mp3",
  });

  return response.arrayBuffer();
}
