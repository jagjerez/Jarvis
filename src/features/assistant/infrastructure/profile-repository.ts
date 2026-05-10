import { query } from "@/lib/db/pool";
import type { AuthenticatedUser } from "@/lib/auth/user";
import type { UserProfile } from "../domain/types";

type ProfileRow = {
  id: string;
  email: string | null;
  display_name: string | null;
  preferred_personality: string | null;
  subtitle_preference: boolean | null;
};

export async function ensureUserProfile(user: AuthenticatedUser): Promise<UserProfile> {
  const result = await query<ProfileRow>(
    `insert into user_profiles (id, email, display_name, preferred_personality, subtitle_preference)
     values ($1, $2, $3, 'calm, direct mentor', true)
     on conflict (id) do update set email = excluded.email
     returning id, email, display_name, preferred_personality, subtitle_preference`,
    [user.id, user.email, user.name],
  );

  return mapProfile(result.rows[0]);
}

export async function getUserProfile(user: AuthenticatedUser): Promise<UserProfile> {
  const result = await query<ProfileRow>(
    "select id, email, display_name, preferred_personality, subtitle_preference from user_profiles where id = $1",
    [user.id],
  );

  if (!result.rows[0]) {
    return ensureUserProfile(user);
  }

  return mapProfile(result.rows[0]);
}

function mapProfile(row: ProfileRow): UserProfile {
  return {
    id: row.id,
    email: row.email,
    displayName: row.display_name,
    preferredPersonality: row.preferred_personality ?? "calm, direct mentor",
    subtitlePreference: row.subtitle_preference ?? true,
  };
}
