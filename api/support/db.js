// Support requests (afitapp): the tables. Postgres only, in the same database as billing and the
// coach agent; a server without DATABASE_URL has no requests and the app offers the support
// email instead (docs/dev/SUPPORT.md).
//
//   support_tickets      one request: who, what about, its state, and who has news to read
//   support_messages     the conversation: the person's messages, the team's replies, internal notes
//   support_attachments  the screenshots, as bytes, each tied to its request
import pg from 'pg';
import { makeSchema } from '../pg-schema.js';

export const SCHEMA = `
create table if not exists support_tickets (
  id bigserial primary key, uid text not null, name text, email text,
  category text not null, subject text not null,
  status text not null default 'open', priority text not null default 'normal',
  context jsonb not null default '{}'::jsonb,
  user_unread boolean not null default false, staff_unread boolean not null default true,
  rating smallint, rating_note text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  last_user_at timestamptz not null default now(), last_staff_at timestamptz, resolved_at timestamptz
);
create index if not exists support_tickets_uid on support_tickets (uid, updated_at desc);
create index if not exists support_tickets_status on support_tickets (status, updated_at desc);
create table if not exists support_messages (
  id bigserial primary key, ticket_id bigint not null references support_tickets(id) on delete cascade,
  author text not null, staff_uid text, staff_name text, body text not null default '',
  internal boolean not null default false, attachments bigint[] not null default '{}',
  created_at timestamptz not null default now()
);
create index if not exists support_messages_ticket on support_messages (ticket_id, id);
create table if not exists support_attachments (
  id bigserial primary key, ticket_id bigint references support_tickets(id) on delete cascade,
  uid text not null, mime text not null, bytes bytea not null,
  created_at timestamptz not null default now()
);
`;

/** A pool on DATABASE_URL with the support tables made, or null without one. */
/** A deleted account's support requests (server.js removeAccount): the tickets, with their messages and files (they
 *  go with the ticket), and any file uploaded but never attached. */
export async function forgetPerson(db, uid) {
  await db.query('delete from support_attachments where uid = $1', [uid]);
  await db.query('delete from support_tickets where uid = $1', [uid]);
}

export async function openSupportDb(url = process.env.DATABASE_URL) {
  if (!url) return null;
  const pool = new pg.Pool({ connectionString: url, max: 3, application_name: 'afitapp-support' });
  pool.on('error', e => console.error('support db:', e.message));
  await makeSchema(pool, SCHEMA);
  return pool;
}
