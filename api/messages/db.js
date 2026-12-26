// The Message Center's tables (docs/dev/MESSAGES.md): conversations between people, a person and
// their real trainer or dietitian, and notices from gmygym. Postgres only.
import pg from 'pg';
import { makeSchema } from '../pg-schema.js';

export const SCHEMA = `
create table if not exists mc_threads (
  id bigserial primary key, kind text not null, pair text unique,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists mc_members (
  thread_id bigint not null references mc_threads(id) on delete cascade, uid text not null,
  last_read bigint not null default 0, muted boolean not null default false,
  primary key (thread_id, uid)
);
create index if not exists mc_members_uid on mc_members (uid);
create table if not exists mc_messages (
  id bigserial primary key, thread_id bigint not null references mc_threads(id) on delete cascade,
  sender text, kind text not null default 'text', title text, body text not null default '',
  files jsonb not null default '[]', card_id bigint,
  created_at timestamptz not null default now(), deleted_at timestamptz
);
create index if not exists mc_messages_thread on mc_messages (thread_id, id);
create table if not exists mc_files (
  id text primary key, uid text not null, thread_id bigint, name text not null, mime text not null,
  size integer not null, blob text not null, source text not null default 'upload',
  created_at timestamptz not null default now()
);
create index if not exists mc_files_uid on mc_files (uid);
create table if not exists mc_invites (
  code text primary key, uid text not null, kind text not null,
  expires_at timestamptz not null, used_by text, used_at timestamptz
);
create index if not exists mc_invites_uid on mc_invites (uid);
create table if not exists mc_blocks (
  uid text not null, blocked text not null, created_at timestamptz not null default now(),
  primary key (uid, blocked)
);
create table if not exists mc_reports (
  id bigserial primary key, reporter text not null, message_id bigint, thread_id bigint,
  reported_uid text, reason text not null default '', excerpt text not null default '',
  status text not null default 'open', created_at timestamptz not null default now(), resolved_at timestamptz
);
create table if not exists mc_pros (
  uid text primary key, role text not null, headline text not null default '', bio text not null default '',
  credentials text not null default '', status text not null default 'pending',
  created_at timestamptz not null default now(), reviewed_at timestamptz
);
create table if not exists mc_clients (
  pro_uid text not null, client_uid text not null, thread_id bigint, status text not null default 'active',
  access jsonb not null default '{}', created_at timestamptz not null default now(), ended_at timestamptz,
  primary key (pro_uid, client_uid)
);
create index if not exists mc_clients_client on mc_clients (client_uid);
`;

export async function openMessagesDb(url = process.env.DATABASE_URL) {
  if (!url) return null;
  const pool = new pg.Pool({ connectionString: url, max: 4, application_name: 'gmygym-messages' });
  pool.on('error', e => console.error('messages db:', e.message));
  await makeSchema(pool, SCHEMA);
  return pool;
}
