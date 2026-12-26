// The coach agent's tables (afitapp). Unlike the documents (store.js), these are real tables:
// they grow without bound (every message, every embedding, every cost line), are read in pieces
// (the last messages, one user's memories), and a dashboard wants to sum them. Postgres only:
// the agent is off on a server without DATABASE_URL.
//
//   agent_profiles       one row per account: photo, channels, preferred channel, permissions
//   agent_link_codes     one-time codes that tie a Telegram chat or a WhatsApp number to an account
//   agent_conversations  ONE per account, whatever the channel: persona, running summary
//   agent_messages       every turn, with the channel it came through; compacted ones stay
//   agent_attachments    images sent by the person (bytes, type)
//   agent_memories       an embedding per message, for recall beyond the context window
//   agent_usage          every model call: tokens in, cached, out, what it cost, how long it took,
//                        and (for a while) the prompt and the answer
//   agent_reminders      what the coach promised to remind about, and when it was sent
//   agent_wa_users       numbers that wrote on WhatsApp (Twilio): last message, STOP (twilio.js)
//   agent_wa_messages    WhatsApp messages either way, their delivery status; text kept 30 days
import pg from 'pg';
import { makeSchema } from '../pg-schema.js';
import { SCHEMA as WHATSAPP_SCHEMA } from './twilio.js';

export const SCHEMA = `
create table if not exists agent_profiles (
  uid text primary key,
  display_name text,
  photo bytea, photo_type text,
  telegram_chat_id text unique, telegram_username text,
  whatsapp_number text unique, whatsapp_verified_at timestamptz,
  preferred_channel text not null default 'app',
  permissions jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists agent_link_codes (
  code text primary key, uid text not null, kind text not null, expires_at timestamptz not null
);
create table if not exists agent_conversations (
  id bigserial primary key, uid text not null unique,
  summary text not null default '', summary_upto bigint not null default 0,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists agent_messages (
  id bigserial primary key,
  conversation_id bigint not null references agent_conversations(id) on delete cascade,
  uid text not null, role text not null, channel text not null default 'app',
  content text not null default '', attachments bigint[] not null default '{}',
  tool_calls jsonb, tool_call_id text, tokens integer not null default 0,
  compacted boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists agent_messages_conv on agent_messages (conversation_id, id);
create table if not exists agent_attachments (
  id bigserial primary key, uid text not null, mime text not null, bytes bytea not null,
  created_at timestamptz not null default now()
);
create table if not exists agent_memories (
  id bigserial primary key, uid text not null, message_id bigint, role text not null,
  text text not null, embedding real[] not null, created_at timestamptz not null default now()
);
create index if not exists agent_memories_uid on agent_memories (uid, id);
create table if not exists agent_usage (
  id bigserial primary key, uid text, kind text not null, model text not null, channel text,
  input_tokens integer not null default 0, cached_tokens integer not null default 0, output_tokens integer not null default 0,
  cost_usd numeric(12,6) not null default 0, created_at timestamptz not null default now()
);
create index if not exists agent_usage_uid on agent_usage (uid, created_at);
create table if not exists agent_reminders (
  id bigserial primary key, uid text not null, text text not null, due_at timestamptz not null,
  repeat text, channel text, sent_at timestamptz, cancelled boolean not null default false,
  created_at timestamptz not null default now()
);
alter table agent_profiles add column if not exists tz text;
-- The steps the coach took to reach an answer, shown under it in the app.
alter table agent_messages add column if not exists steps jsonb;
-- Documents a coach made in this message (PDFs, agent/documents.js).
alter table agent_messages add column if not exists files jsonb;
-- What the person might ask next, offered under the coach's newest answer.
alter table agent_messages add column if not exists suggestions jsonb;
-- Plan changes made in this message, each with the version that takes it back.
alter table agent_messages add column if not exists plan_changes jsonb;
-- One conversation per coach. The one from before is claimed by the coach the person had picked.
alter table agent_conversations add column if not exists coach text;
alter table agent_conversations drop constraint if exists agent_conversations_uid_key;
create unique index if not exists agent_conversations_uid_coach on agent_conversations (uid, coach);
-- The shared training plan's history, like git (agent/plan-versions.js).
create table if not exists agent_plan_versions (
  id bigserial primary key, uid text not null, seq integer not null,
  coach text not null, action text not null, summary text not null default '',
  hash text not null, plan jsonb not null, restored_from integer,
  created_at timestamptz not null default now()
);
alter table agent_plan_versions add column if not exists domain text not null default 'training';
alter table agent_plan_versions drop constraint if exists agent_plan_versions_uid_seq_key;
create unique index if not exists agent_plan_versions_key on agent_plan_versions (uid, domain, seq);
-- A coach's action on a plan, shown as a card in its chat (agent/cards.js).
create table if not exists agent_cards (
  id bigserial primary key, uid text not null, coach text not null, conversation_id bigint,
  message_id bigint, area text not null, kind text not null, summary text not null default '',
  details jsonb not null default '[]', payload jsonb not null default '{}', status text not null,
  version_before integer, version_after integer,
  created_at timestamptz not null default now(), decided_at timestamptz
);
create index if not exists agent_cards_uid on agent_cards (uid, id);
create index if not exists agent_cards_message on agent_cards (message_id);
-- Everything a coach looked at or did: what and when, never the data itself. The person can flag a look as unnecessary.
create table if not exists agent_actions (
  id bigserial primary key, uid text not null, coach text not null, tool text not null,
  area text not null, verb text not null, said text not null default '', ok boolean not null default true,
  reported_at timestamptz, report_reason text, created_at timestamptz not null default now()
);
create index if not exists agent_actions_uid on agent_actions (uid, id);
alter table agent_profiles add column if not exists access jsonb;
-- The local day of the last surprise from a coach: at most one a day (coach/core/life.js).
alter table agent_profiles add column if not exists last_surprise date;
-- Daily totals from Apple Health, only while the person's switch is on (agent/health.js).
create table if not exists agent_health_days (
  uid text not null, day date not null, metrics jsonb not null, updated_at timestamptz not null default now(),
  primary key (uid, day)
);
-- The cockpit's request log (billing/cockpit.js): how long each call took, whether it worked, and
-- what was asked and answered (kept for a while, then cleared; the cost line stays).
alter table agent_usage add column if not exists duration_ms integer;
alter table agent_usage add column if not exists ok boolean not null default true;
alter table agent_usage add column if not exists error text;
alter table agent_usage add column if not exists prompt text;
alter table agent_usage add column if not exists response text;
alter table agent_usage add column if not exists ref text;
create index if not exists agent_usage_created on agent_usage (created_at desc, id desc);
create index if not exists agent_reminders_due on agent_reminders (due_at) where sent_at is null and not cancelled;
`;

/** A connection pool on DATABASE_URL with the tables made, or null without one. */
/** Everything the coach still keeps about one person when their account is deleted (server.js removeAccount), beside
 *  what forgetWhatsApp, forgetHealth and forgetPlan already take: the chat (its messages go with the conversation), the
 *  pictures sent in it, the memories, reminders, link codes and the coach profile. The AI log keeps its rows for the
 *  cost books, without the person and without what was said. A new agent_* table with a `uid` column belongs here or
 *  in one of those three: test/account-forget.test.js compares them with SCHEMA. */
export const FORGET_DELETES = ['agent_conversations', 'agent_messages', 'agent_attachments', 'agent_memories', 'agent_reminders', 'agent_link_codes', 'agent_profiles'];
export async function forgetPerson(db, uid) {
  for (const t of FORGET_DELETES) await db.query(`delete from ${t} where uid = $1`, [uid]);
  await db.query('update agent_usage set uid = null, prompt = null, response = null, error = null where uid = $1', [uid]);
}

export async function openAgentDb(url = process.env.DATABASE_URL) {
  if (!url) return null;
  const pool = new pg.Pool({ connectionString: url, max: 5, application_name: 'afitapp-agent' });
  pool.on('error', e => console.error('agent db:', e.message));
  await makeSchema(pool, SCHEMA + WHATSAPP_SCHEMA);
  return pool;
}
