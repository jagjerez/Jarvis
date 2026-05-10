create extension if not exists pgcrypto;

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  name text,
  email text not null unique,
  "emailVerified" timestamptz,
  image text
);

create table if not exists accounts (
  "userId" uuid not null references users(id) on delete cascade,
  type text not null,
  provider text not null,
  "providerAccountId" text not null,
  refresh_token text,
  access_token text,
  expires_at bigint,
  token_type text,
  scope text,
  id_token text,
  session_state text,
  oauth_token_secret text,
  oauth_token text,
  primary key (provider, "providerAccountId")
);

create table if not exists sessions (
  "sessionToken" text primary key,
  "userId" uuid not null references users(id) on delete cascade,
  expires timestamptz not null
);

create table if not exists verification_tokens (
  identifier text not null,
  token text not null,
  expires timestamptz not null,
  primary key (identifier, token)
);

create table if not exists user_profiles (
  id uuid primary key references users(id) on delete cascade,
  email text,
  display_name text,
  preferred_personality text not null default 'calm, direct mentor',
  subtitle_preference boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists conversation_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  mode text not null check (mode in ('general', 'teacher')),
  language text check (language in ('english', 'german')),
  topic text,
  objectives text[] not null default '{}',
  status text not null default 'active' check (status in ('active', 'ended')),
  created_at timestamptz not null default now(),
  ended_at timestamptz
);

create table if not exists messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  session_id uuid not null references conversation_sessions(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists memory_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  session_id uuid references conversation_sessions(id) on delete set null,
  source_message_id uuid references messages(id) on delete set null,
  category text not null check (category in ('personal_preference', 'learning_goal', 'language_level', 'repeated_language_error', 'interest_topic_preference', 'interaction_preference')),
  content text not null,
  confidence numeric not null check (confidence >= 0 and confidence <= 1),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists learning_signals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  session_id uuid not null references conversation_sessions(id) on delete cascade,
  language text not null check (language in ('english', 'german')),
  signal_type text not null,
  content text not null,
  created_at timestamptz not null default now()
);

create table if not exists session_summaries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  session_id uuid not null unique references conversation_sessions(id) on delete cascade,
  key_corrections text[] not null default '{}',
  vocabulary text[] not null default '{}',
  progress_notes text not null default '',
  next_topic text,
  next_objectives text[] not null default '{}',
  created_at timestamptz not null default now()
);

create index if not exists accounts_user_idx on accounts("userId");
create index if not exists sessions_user_idx on sessions("userId");
create index if not exists conversation_sessions_user_created_idx on conversation_sessions(user_id, created_at desc);
create index if not exists messages_session_created_idx on messages(session_id, created_at asc);
create index if not exists messages_user_session_idx on messages(user_id, session_id);
create index if not exists memory_items_user_active_idx on memory_items(user_id, active, created_at desc);
