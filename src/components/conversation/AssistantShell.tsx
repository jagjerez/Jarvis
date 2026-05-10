"use client";

import { FormEvent, useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { Orb, type OrbState } from "@/components/orb/Orb";

type PublicProfile = {
  displayName: string | null;
  preferredPersonality: string;
  subtitlePreference: boolean;
};

type UiMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
};

type AssistantShellProps = {
  profile: PublicProfile;
};

export function AssistantShell({ profile }: AssistantShellProps) {
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<UiMessage[]>([]);
  const [input, setInput] = useState("");
  const [orbState, setOrbState] = useState<OrbState>("idle");
  const [error, setError] = useState<string | null>(null);
  const [voiceHint, setVoiceHint] = useState("Hold to speak");
  const [isPending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const playbackUrlRef = useRef<string | null>(null);
  const optimisticMessageIdRef = useRef(0);

  useEffect(() => {
    let active = true;

    async function createSession() {
      setOrbState("thinking");
      const response = await fetch("/api/conversation-sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "general" }),
      });
      const payload = await response.json();

      if (!active) {
        return;
      }

      if (!response.ok) {
        setError(payload.error ?? "Could not create a conversation session.");
        setOrbState("error");
        return;
      }

      setSessionId(payload.session.id);
      setOrbState("idle");
      inputRef.current?.focus();
    }

    createSession().catch((caughtError: unknown) => {
      if (!active) {
        return;
      }
      setError(caughtError instanceof Error ? caughtError.message : "Could not create a conversation session.");
      setOrbState("error");
    });

    return () => {
      active = false;
    };
  }, []);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const text = input.trim();
    if (!sessionId || !text || isPending || orbState === "listening") {
      return;
    }

    void sendTextTurn(text, { speakResponse: false });
  }

  async function sendTextTurn(text: string, options: { speakResponse: boolean }) {
    if (!sessionId) {
      return;
    }

    optimisticMessageIdRef.current += 1;
    const optimisticMessage: UiMessage = {
      id: `local-${optimisticMessageIdRef.current}`,
      role: "user",
      content: text,
    };

    setMessages((current) => [...current, optimisticMessage]);
    setInput("");
    setError(null);
    setOrbState("thinking");

    try {
      const response = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, text }),
      });
      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload.error ?? "Assistant turn failed.");
      }

      const assistantText = payload.assistantMessage.content as string;
      setMessages((current) => [
        ...current,
        {
          id: payload.assistantMessage.id,
          role: "assistant",
          content: assistantText,
        },
      ]);

      if (options.speakResponse) {
        await playAssistantSpeech(assistantText);
        return;
      }

      setOrbState("speaking");
      window.setTimeout(() => setOrbState("idle"), 700);
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Assistant turn failed.");
      setOrbState("error");
    }
  }

  function handleVoiceStart() {
    if (!sessionId || isPending || orbState === "thinking" || orbState === "speaking" || orbState === "listening") {
      return;
    }

    startTransition(async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error("Your browser does not support microphone recording.");
        }

        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const mimeType = getSupportedAudioMimeType();
        const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);

        audioChunksRef.current = [];
        mediaRecorderRef.current = recorder;
        recorder.ondataavailable = (event) => {
          if (event.data.size > 0) {
            audioChunksRef.current.push(event.data);
          }
        };
        recorder.onstop = () => {
          stream.getTracks().forEach((track) => track.stop());
          void handleRecordedAudio(new Blob(audioChunksRef.current, { type: recorder.mimeType || "audio/webm" }));
        };

        recorder.start();
        setError(null);
        setVoiceHint("Release to send");
        setOrbState("listening");
      } catch (caughtError) {
        setError(caughtError instanceof Error ? caughtError.message : "Could not access microphone.");
        setVoiceHint("Hold to speak");
        setOrbState("error");
      }
    });
  }

  function handleVoiceStop() {
    const recorder = mediaRecorderRef.current;

    if (!recorder || recorder.state !== "recording") {
      return;
    }

    setVoiceHint("Transcribing...");
    setOrbState("thinking");
    recorder.stop();
  }

  async function handleRecordedAudio(audio: Blob) {
    mediaRecorderRef.current = null;

    if (!sessionId) {
      return;
    }

    if (audio.size < 1024) {
      setError("Recording was too short. Hold the button while speaking.");
      setVoiceHint("Hold to speak");
      setOrbState("error");
      return;
    }

    try {
      const formData = new FormData();
      formData.append("audio", audio, `recording.${getAudioExtension(audio.type)}`);

      const response = await fetch("/api/transcribe", {
        method: "POST",
        body: formData,
      });
      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload.error ?? "Transcription failed.");
      }

      const text = String(payload.text ?? "").trim();
      if (!text) {
        throw new Error("Could not transcribe audio. Try again or type your message.");
      }

      setVoiceHint("Thinking...");
      await sendTextTurn(text, { speakResponse: true });
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Voice message failed.");
      setOrbState("error");
    } finally {
      setVoiceHint("Hold to speak");
    }
  }

  async function playAssistantSpeech(text: string) {
    const response = await fetch("/api/speech", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });

    if (!response.ok) {
      const payload = await response.json().catch(() => null);
      throw new Error(payload?.error ?? "Speech generation failed.");
    }

    const audio = await response.blob();
    const url = URL.createObjectURL(audio);

    if (playbackUrlRef.current) {
      URL.revokeObjectURL(playbackUrlRef.current);
    }

    playbackUrlRef.current = url;
    setVoiceHint("Speaking...");
    setOrbState("speaking");

    await new Promise<void>((resolve, reject) => {
      const player = new Audio(url);
      player.onended = () => resolve();
      player.onerror = () => reject(new Error("Audio playback failed."));
      void player.play().catch(reject);
    });

    setOrbState("idle");
  }

  const latestAssistantMessage = [...messages].reverse().find((message) => message.role === "assistant");

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-4 py-5 sm:px-6 lg:px-8">
      <header className="flex items-center justify-between gap-4 py-2">
        <div>
          <p className="text-sm font-semibold text-white">Jarvis</p>
          <p className="text-xs text-slate-400">General assistant · {profile.preferredPersonality}</p>
        </div>
        <Link href="/api/auth/signout" className="rounded-full border border-white/10 px-4 py-2 text-sm text-slate-200 transition hover:bg-white/10">
          Sign out
        </Link>
      </header>

      <main className="grid flex-1 items-center gap-8 py-8 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <section className="flex min-h-[34rem] flex-col items-center justify-center rounded-[2.5rem] border border-white/10 bg-white/[0.045] p-6 text-center shadow-2xl shadow-black/30 backdrop-blur-xl sm:p-10">
          <Orb state={orbState} />
          <div className="mt-8 min-h-20 max-w-2xl">
            <p className="text-sm uppercase tracking-[0.3em] text-blue-200/80">Current response</p>
            <p className="mt-3 text-balance text-xl leading-8 text-white sm:text-2xl">
              {latestAssistantMessage?.content ?? "Use push-to-talk or type a message to start."}
            </p>
          </div>
          {error ? <p className="mt-5 rounded-2xl border border-red-400/30 bg-red-950/40 px-4 py-3 text-sm text-red-100">{error}</p> : null}
          <button
            type="button"
            disabled={!sessionId || isPending || orbState === "thinking" || orbState === "speaking"}
            onPointerDown={handleVoiceStart}
            onPointerUp={handleVoiceStop}
            onPointerCancel={handleVoiceStop}
            onPointerLeave={orbState === "listening" ? handleVoiceStop : undefined}
            className="mt-7 rounded-full border border-cyan-200/20 bg-cyan-300/10 px-7 py-4 text-sm font-semibold text-cyan-50 shadow-2xl shadow-cyan-950/30 transition hover:bg-cyan-300/15 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {voiceHint}
          </button>
          <p className="mt-3 text-xs leading-5 text-slate-400">Push-to-talk uses your microphone, then falls back to text if transcription or speech fails.</p>
          <form onSubmit={handleSubmit} className="mt-8 flex w-full max-w-2xl flex-col gap-3 sm:flex-row">
            <input
              ref={inputRef}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder={sessionId ? "Type your first message..." : "Preparing your private session..."}
              disabled={!sessionId || isPending}
              className="min-h-12 flex-1 rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 text-white placeholder:text-slate-500 disabled:cursor-not-allowed disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={!sessionId || isPending || !input.trim()}
              className="rounded-2xl bg-white px-6 py-3 text-sm font-semibold text-slate-950 transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Send
            </button>
          </form>
        </section>

        <aside className="rounded-[2rem] border border-white/10 bg-slate-950/40 p-5 backdrop-blur-xl">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-white">History</h2>
              <p className="mt-1 text-xs text-slate-400">Secondary by design. The orb stays primary.</p>
            </div>
          </div>
          <div className="mt-5 max-h-[32rem] space-y-3 overflow-y-auto pr-1">
            {messages.length === 0 ? (
              <p className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm leading-6 text-slate-400">
                Your persisted session starts when you send the first message.
              </p>
            ) : (
              messages.map((message) => (
                <article
                  key={message.id}
                  className={
                    message.role === "assistant"
                      ? "rounded-2xl border border-blue-300/15 bg-blue-400/10 p-4 text-sm leading-6 text-blue-50"
                      : "rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-sm leading-6 text-slate-100"
                  }
                >
                  <p className="mb-1 text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">{message.role}</p>
                  {message.content}
                </article>
              ))
            )}
          </div>
        </aside>
      </main>
    </div>
  );
}

function getSupportedAudioMimeType() {
  const candidates = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
  return candidates.find((candidate) => MediaRecorder.isTypeSupported(candidate));
}

function getAudioExtension(mimeType: string) {
  if (mimeType.includes("mp4")) {
    return "mp4";
  }

  if (mimeType.includes("ogg")) {
    return "ogg";
  }

  return "webm";
}
