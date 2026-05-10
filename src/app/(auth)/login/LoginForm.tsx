"use client";

import { FormEvent, useState, useTransition } from "react";
import { signIn } from "next-auth/react";

type LoginFormProps = {
  initialMessage?: string;
};

export function LoginForm({ initialMessage }: LoginFormProps) {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState(initialMessage ?? null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail) {
      setMessage("Email is required");
      return;
    }

    startTransition(async () => {
      try {
        const result = await signIn("email", {
          email: normalizedEmail,
          callbackUrl: "/assistant",
          redirect: false,
        });

        if (result?.error) {
          setMessage(result.error);
          return;
        }

        setMessage("Check your email for the sign-in link.");
      } catch {
        setMessage("Sign-in failed. Check that PostgreSQL is running and DATABASE_URL points to the active port.");
      }
    });
  }

  return (
    <>
      <form onSubmit={handleSubmit} className="mt-8 space-y-4">
        <label className="block text-sm font-medium text-slate-200" htmlFor="email">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@example.com"
          className="w-full rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 text-white placeholder:text-slate-500"
        />
        <button
          type="submit"
          disabled={isPending}
          className="w-full rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending ? "Sending..." : "Send magic link"}
        </button>
      </form>

      {message ? <p className="mt-5 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-200">{message}</p> : null}
    </>
  );
}
