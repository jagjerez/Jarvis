import Link from "next/link";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col items-center justify-center px-6 py-12 text-center">
      <div className="mb-8 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-300 shadow-2xl shadow-blue-950/40 backdrop-blur">
        Text-first MVP foundation
      </div>
      <section className="max-w-3xl">
        <h1 className="text-balance text-5xl font-semibold tracking-tight text-white sm:text-7xl">
          One calm AI mentor for conversation, memory, and language practice.
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-slate-300">
          Jarvis starts with a reliable text loop and an orb-led product shell, then evolves into push-to-talk voice once the assistant behavior is proven.
        </p>
      </section>
      <div className="mt-10 flex flex-col gap-3 sm:flex-row">
        <Link
          href="/assistant"
          className="rounded-full bg-white px-6 py-3 text-sm font-semibold text-slate-950 transition hover:bg-blue-100"
        >
          Open assistant
        </Link>
        <Link
          href="/login"
          className="rounded-full border border-white/15 px-6 py-3 text-sm font-semibold text-white transition hover:border-white/30 hover:bg-white/10"
        >
          Sign in
        </Link>
      </div>
    </main>
  );
}
