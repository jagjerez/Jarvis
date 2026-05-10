export type OrbState = "idle" | "listening" | "thinking" | "speaking" | "error";

const stateCopy: Record<OrbState, string> = {
  idle: "Ready",
  listening: "Listening",
  thinking: "Thinking",
  speaking: "Speaking",
  error: "Needs attention",
};

const stateGlow: Record<OrbState, string> = {
  idle: "from-blue-300 via-indigo-400 to-violet-500 shadow-blue-500/30",
  listening: "from-emerald-200 via-cyan-300 to-blue-500 shadow-cyan-400/40",
  thinking: "from-amber-200 via-pink-300 to-violet-500 shadow-violet-400/40",
  speaking: "from-sky-200 via-blue-300 to-indigo-500 shadow-blue-400/50",
  error: "from-rose-200 via-red-400 to-orange-500 shadow-red-500/40",
};

type OrbProps = {
  state: OrbState;
};

export function Orb({ state }: OrbProps) {
  return (
    <div className="flex flex-col items-center gap-5" aria-live="polite">
      <div className="relative grid size-56 place-items-center sm:size-72">
        <div className="absolute inset-0 rounded-full bg-blue-500/10 blur-3xl" />
        <div className={`absolute inset-8 rounded-full bg-gradient-to-br ${stateGlow[state]} opacity-40 blur-2xl`} />
        <div
          className={`relative size-40 rounded-full bg-gradient-to-br ${stateGlow[state]} shadow-[0_0_80px] sm:size-52`}
        >
          <div className="absolute inset-2 rounded-full bg-white/20 blur-sm" />
          <div className="absolute inset-8 rounded-full bg-white/20 blur-xl" />
          <div className="absolute left-8 top-7 size-10 rounded-full bg-white/50 blur-md" />
        </div>
      </div>
      <div className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium text-slate-200 backdrop-blur">
        {stateCopy[state]}
      </div>
    </div>
  );
}
