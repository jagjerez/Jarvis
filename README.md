# Jarvis

Jarvis is a Next.js MVP for a voice-first AI assistant and language mentor. The current implementation is the first vertical slice from `docs/superpowers/plans/2026-05-10-ai-language-assistant-plan.md`: authenticated text conversations, profile persistence, session/message storage, a server-only OpenAI boundary, and an orb-led product shell.

## Stack

- Next.js App Router + TypeScript
- Tailwind CSS
- NextAuth/Auth.js + PostgreSQL
- OpenAI server-side SDK
- Zod validation
- Vitest for application-level tests

## Local Setup

### Docker Setup

The fastest reliable local setup uses Docker Compose for PostgreSQL, schema migration, and Mailpit email capture. The app can run either on your host Node.js runtime or inside Docker when a Node base image is available locally.

1. Copy Docker environment variables:

```bash
cp .env.docker.example .env
```

2. Start the database and email environment:

```bash
docker compose up -d --force-recreate
```

3. Run the app on the host:

```bash
npm install
npm run dev
```

4. Open the app and email inbox:

```text
App: http://localhost:3000
Mailpit: http://localhost:8025
PostgreSQL host port: 5544 by default
```

To use a different PostgreSQL host port, change both `POSTGRES_PORT` and the port inside `DATABASE_URL` in `.env`. The app container still uses Docker's internal Postgres port through `postgres:5432`.

If Docker registry downloads are working and you want the app container too, run:

```bash
docker compose --profile app up --build
```

If Docker registry downloads are unreliable, set `POSTGRES_IMAGE` or `NODE_IMAGE` in `.env` to compatible images already available locally, for example `postgres:16`, `pgvector/pgvector:pg16`, or a cached Node image. Without a local Node image, Docker cannot build the app container offline.

### Manual Setup

1. Install dependencies:

```bash
npm install
```

2. Copy environment variables:

```bash
cp .env.example .env.local
```

3. Fill in `.env.local`:

```bash
DATABASE_URL=postgres://postgres:postgres@localhost:5432/jarvis
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=...
EMAIL_SERVER=smtp://localhost:1025
EMAIL_FROM="Jarvis <no-reply@example.com>"
OPENAI_API_KEY=...
OPENAI_MODEL=gpt-4.1-mini
OPENAI_TRANSCRIPTION_MODEL=whisper-1
OPENAI_SPEECH_MODEL=gpt-4o-mini-tts
OPENAI_SPEECH_VOICE=alloy
```

If you are connecting from the host to the Docker PostgreSQL service, use `localhost:${POSTGRES_PORT:-5544}` instead of `localhost:5432`.

`OPENAI_API_KEY` is optional for text-only local UI validation. If it is missing, the server returns a deterministic local fallback response so auth, persistence, and the UI loop can still be tested. Push-to-talk audio requires `OPENAI_API_KEY` because transcription and speech generation call OpenAI audio APIs.

4. Apply the PostgreSQL schema in `db/migrations/001_initial_schema.sql` to your database.

```bash
psql "$DATABASE_URL" -f db/migrations/001_initial_schema.sql
```

5. Configure email delivery for magic-link login. For local development, a local SMTP catcher such as Mailpit can listen on `localhost:1025`.

6. Run the app:

```bash
npm run dev
```

## Verification

```bash
npm run lint
npm run test
npm run build
```

## Current Scope

Implemented:

- Magic-link login with NextAuth/Auth.js.
- User profile seed on first authenticated access.
- User-scoped `conversation_sessions` and `messages` queries through PostgreSQL repositories.
- `createConversationSession` and `sendUserTurn` application use cases.
- Server-only OpenAI wrapper.
- Product-quality landing page and authenticated orb shell with text fallback.

Not implemented yet:

- Automatic memory extraction.
- Teacher session setup/editing UI.
- Push-to-talk voice.
- Experimental continuous mode.
- PWA manifest/offline shell.
