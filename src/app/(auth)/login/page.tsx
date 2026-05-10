import Link from "next/link";
import { LoginForm } from "./LoginForm";

type LoginPageProps = {
  searchParams: Promise<{ message?: string }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { message } = await searchParams;

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-6 py-12">
      <Link href="/" className="mb-8 text-sm font-medium text-slate-400 transition hover:text-white">
        Jarvis
      </Link>
      <section className="rounded-[2rem] border border-white/10 bg-white/[0.06] p-8 shadow-2xl shadow-black/40 backdrop-blur-xl">
        <div>
          <p className="text-sm font-medium text-blue-200">Private assistant</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-white">Sign in to continue</h1>
          <p className="mt-3 text-sm leading-6 text-slate-300">
            Persistent conversations and memory require a PostgreSQL-backed account session. The MVP uses magic-link auth to keep onboarding low-friction.
          </p>
        </div>

        <LoginForm initialMessage={message} />
      </section>
    </main>
  );
}
