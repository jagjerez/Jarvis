import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import type { AuthenticatedUser } from "@/lib/auth/user";

export async function getAuthenticatedUser() {
  const session = await getServerSession(authOptions);
  const user = session?.user?.id
    ? {
        id: session.user.id,
        email: session.user.email ?? null,
        name: session.user.name ?? null,
      }
    : null;

  return { user };
}

export async function requireAuthenticatedUser(): Promise<{ user: AuthenticatedUser }> {
  const { user } = await getAuthenticatedUser();

  if (!user) {
    redirect("/login");
  }

  return { user };
}
