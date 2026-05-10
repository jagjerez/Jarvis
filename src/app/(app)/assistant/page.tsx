import { AssistantShell } from "@/components/conversation/AssistantShell";
import { requireAuthenticatedUser } from "@/lib/auth/server";
import { ensureUserProfile } from "@/features/assistant/infrastructure/profile-repository";

export const dynamic = "force-dynamic";

export default async function AssistantPage() {
  const { user } = await requireAuthenticatedUser();
  const profile = await ensureUserProfile(user);

  return (
    <AssistantShell
      profile={{
        displayName: profile.displayName,
        preferredPersonality: profile.preferredPersonality,
        subtitlePreference: profile.subtitlePreference,
      }}
    />
  );
}
