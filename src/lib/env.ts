export function getOpenAIEnv() {
  return {
    apiKey: process.env.OPENAI_API_KEY?.trim() || null,
    model: process.env.OPENAI_MODEL?.trim() || "gpt-4.1-mini",
    transcriptionModel: process.env.OPENAI_TRANSCRIPTION_MODEL?.trim() || "whisper-1",
    speechModel: process.env.OPENAI_SPEECH_MODEL?.trim() || "gpt-4o-mini-tts",
    speechVoice: process.env.OPENAI_SPEECH_VOICE?.trim() || "alloy",
  };
}
