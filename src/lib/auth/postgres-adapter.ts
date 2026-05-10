import type { Adapter, AdapterAccount, AdapterSession, AdapterUser, VerificationToken } from "next-auth/adapters";
import { query } from "@/lib/db/pool";

type UserRow = {
  id: string;
  name: string | null;
  email: string;
  emailVerified: Date | null;
  image: string | null;
};

type SessionRow = AdapterSession;
type VerificationTokenRow = VerificationToken;

export function PostgresAdapter(): Adapter {
  return {
    async createUser(user: Omit<AdapterUser, "id">) {
      const result = await query<UserRow>(
        'insert into users (name, email, "emailVerified", image) values ($1, $2, $3, $4) returning id, name, email, "emailVerified", image',
        [user.name ?? null, user.email, user.emailVerified ?? null, user.image ?? null],
      );

      return mapUser(result.rows[0]);
    },
    async getUser(id: string) {
      const result = await query<UserRow>('select id, name, email, "emailVerified", image from users where id = $1', [id]);
      return result.rows[0] ? mapUser(result.rows[0]) : null;
    },
    async getUserByEmail(email: string) {
      const result = await query<UserRow>('select id, name, email, "emailVerified", image from users where email = $1', [email]);
      return result.rows[0] ? mapUser(result.rows[0]) : null;
    },
    async getUserByAccount({ provider, providerAccountId }: Pick<AdapterAccount, "provider" | "providerAccountId">) {
      const result = await query<UserRow>(
        `select u.id, u.name, u.email, u."emailVerified", u.image
         from users u
         join accounts a on a."userId" = u.id
         where a.provider = $1 and a."providerAccountId" = $2`,
        [provider, providerAccountId],
      );
      return result.rows[0] ? mapUser(result.rows[0]) : null;
    },
    async updateUser(user: Partial<AdapterUser> & Pick<AdapterUser, "id">) {
      if (!user.id) {
        throw new Error("Cannot update a user without an id.");
      }

      const existing = await query<UserRow>('select id, name, email, "emailVerified", image from users where id = $1', [user.id]);
      const existingUser = existing.rows[0] ? mapUser(existing.rows[0]) : null;

      if (!existingUser) {
        throw new Error("User not found.");
      }

      const result = await query<UserRow>(
        'update users set name = $2, email = $3, "emailVerified" = $4, image = $5 where id = $1 returning id, name, email, "emailVerified", image',
        [
          user.id,
          user.name ?? existingUser.name ?? null,
          user.email ?? existingUser.email,
          user.emailVerified ?? existingUser.emailVerified ?? null,
          user.image ?? existingUser.image ?? null,
        ],
      );

      return mapUser(result.rows[0]);
    },
    async deleteUser(userId: string) {
      await query("delete from users where id = $1", [userId]);
    },
    async linkAccount(account: AdapterAccount) {
      await query(
        `insert into accounts (
          "userId", type, provider, "providerAccountId", refresh_token, access_token,
          expires_at, token_type, scope, id_token, session_state, oauth_token_secret, oauth_token
        ) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
        [
          account.userId,
          account.type,
          account.provider,
          account.providerAccountId,
          account.refresh_token ?? null,
          account.access_token ?? null,
          account.expires_at ?? null,
          account.token_type ?? null,
          account.scope ?? null,
          account.id_token ?? null,
          account.session_state ?? null,
          account.oauth_token_secret ?? null,
          account.oauth_token ?? null,
        ],
      );
    },
    async unlinkAccount({ provider, providerAccountId }: Pick<AdapterAccount, "provider" | "providerAccountId">) {
      await query('delete from accounts where provider = $1 and "providerAccountId" = $2', [provider, providerAccountId]);
    },
    async createSession(session: { sessionToken: string; userId: string; expires: Date }) {
      const result = await query<SessionRow>(
        'insert into sessions ("sessionToken", "userId", expires) values ($1, $2, $3) returning "sessionToken", "userId", expires',
        [session.sessionToken, session.userId, session.expires],
      );
      return result.rows[0];
    },
    async getSessionAndUser(sessionToken: string) {
      const result = await query<SessionRow & UserRow>(
        `select s."sessionToken", s."userId", s.expires, u.id, u.name, u.email, u."emailVerified", u.image
         from sessions s
         join users u on u.id = s."userId"
         where s."sessionToken" = $1`,
        [sessionToken],
      );

      const row = result.rows[0];
      if (!row) {
        return null;
      }

      return {
        session: {
          sessionToken: row.sessionToken,
          userId: row.userId,
          expires: row.expires,
        },
        user: mapUser(row),
      };
    },
    async updateSession(session: Partial<AdapterSession> & Pick<AdapterSession, "sessionToken">) {
      const result = await query<SessionRow>(
        'update sessions set expires = coalesce($2, expires) where "sessionToken" = $1 returning "sessionToken", "userId", expires',
        [session.sessionToken, session.expires ?? null],
      );
      return result.rows[0] ?? null;
    },
    async deleteSession(sessionToken: string) {
      await query('delete from sessions where "sessionToken" = $1', [sessionToken]);
    },
    async createVerificationToken(token: VerificationToken) {
      const result = await query<VerificationTokenRow>(
        "insert into verification_tokens (identifier, token, expires) values ($1, $2, $3) returning identifier, token, expires",
        [token.identifier, token.token, token.expires],
      );
      return result.rows[0];
    },
    async useVerificationToken({ identifier, token }: { identifier: string; token: string }) {
      const result = await query<VerificationTokenRow>(
        "delete from verification_tokens where identifier = $1 and token = $2 returning identifier, token, expires",
        [identifier, token],
      );
      return result.rows[0] ?? null;
    },
  };
}

function mapUser(row: UserRow): AdapterUser {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    emailVerified: row.emailVerified,
    image: row.image,
  };
}
