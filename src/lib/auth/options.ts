import type { NextAuthOptions } from "next-auth";
import EmailProvider from "next-auth/providers/email";
import { PostgresAdapter } from "@/lib/auth/postgres-adapter";

export const authOptions: NextAuthOptions = {
  adapter: PostgresAdapter(),
  session: {
    strategy: "database",
  },
  providers: [
    EmailProvider({
      server: process.env.EMAIL_SERVER ?? "smtp://localhost:1025",
      from: process.env.EMAIL_FROM ?? "Jarvis <no-reply@example.com>",
    }),
  ],
  pages: {
    signIn: "/login",
    verifyRequest: "/login?message=Check your email for the sign-in link",
  },
  callbacks: {
    session({ session, user }) {
      if (session.user) {
        session.user.id = user.id;
      }

      return session;
    },
  },
};
