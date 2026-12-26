// Serviggo's Google Cloud (Vertex AI): the only AI gmygym uses (owner, 2026-11-30: "only through our Google
// Cloud console. NO side ways"). A service-account key file of the app's own Google project
// (gmygym live: afitapp-online, dev: gmygym-dev) is turned into a 1-hour access token here, with node's
// own crypto (an RS256 JWT swapped at Google's token endpoint), cached and renewed 15 minutes early.
// Nothing else leaves this module: callers get { base, token, ... }, never the key.
//
//   VERTEX_KEY_FILE   the key file (mounted read-only into the API container)
//   VERTEX_LOCATION   'eu' (default: EU data residency), 'global', or a region
//   VERTEX_PROJECT    optional; the key file's own project_id otherwise
import crypto from 'node:crypto';
import fs from 'node:fs';

const TOKEN_URI = 'https://oauth2.googleapis.com/token';
const SCOPE = 'https://www.googleapis.com/auth/cloud-platform';
const RENEW_MS = 15 * 60000;

/** Vertex's host for a location: global, the eu / us multi-regions, or one region. */
export function hostFor(location) {
  if (location === 'global') return 'aiplatform.googleapis.com';
  if (location === 'eu' || location === 'us') return `aiplatform.${location}.rep.googleapis.com`;
  return `${location}-aiplatform.googleapis.com`;
}

const b64url = buf => Buffer.from(buf).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');

/** The key file's fields this module needs, checked. Throws a message that never quotes the key. */
export function readKey(file) {
  let info;
  try { info = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { throw new Error(`Google Cloud key file not readable (${e.code || 'bad JSON'})`); }
  if (info?.type !== 'service_account' || !info.client_email || !info.private_key || !info.project_id) throw new Error('Google Cloud key file is not a service-account key');
  if (info.token_uri && info.token_uri !== TOKEN_URI) throw new Error('Google Cloud key file names another token address');
  return info;
}

/** The signed JWT Google swaps for an access token. */
export function assertion(info, nowSec = Math.floor(Date.now() / 1000)) {
  const head = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT', kid: info.private_key_id }));
  const claims = b64url(JSON.stringify({ iss: info.client_email, sub: info.client_email, scope: SCOPE, aud: TOKEN_URI, iat: nowSec, exp: nowSec + 3600 }));
  const sig = crypto.sign('RSA-SHA256', Buffer.from(head + '.' + claims), info.private_key);
  return head + '.' + claims + '.' + b64url(sig);
}

/**
 * One Vertex connection from the environment, or null when VERTEX_KEY_FILE is not set.
 * `.connection()` → { kind: 'vertex', token, project, location, host, base, openai } where `base` is the
 * location root (…/v1/projects/<p>/locations/<l>) and `openai` its OpenAI-compatible endpoint.
 */
export function vertexFromEnv(env = process.env, { fetchImpl = fetch, now = () => Date.now() } = {}) {
  const file = env.VERTEX_KEY_FILE;
  if (!file) return null;
  const location = env.VERTEX_LOCATION || 'eu';
  let cached = null, pending = null;
  async function mint() {
    const info = readKey(file);
    const r = await fetchImpl(TOKEN_URI, {
      method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: assertion(info, Math.floor(now() / 1000)) }).toString(),
    });
    let j = {};
    try { j = await r.json(); } catch { /* not json */ }
    if (!r.ok || !j.access_token) throw new Error(`Google refused the key (${r.status} ${String(j.error_description || j.error || '').slice(0, 120)})`);
    const project = env.VERTEX_PROJECT || info.project_id;
    const host = hostFor(location);
    const base = `https://${host}/v1/projects/${project}/locations/${location}`;
    cached = { kind: 'vertex', token: j.access_token, project, location, host, base, openai: base + '/endpoints/openapi', account: info.client_email, until: now() + (Number(j.expires_in) || 3600) * 1000 };
    return cached;
  }
  return {
    location,
    file,
    async connection() {
      if (cached && cached.until - now() > RENEW_MS) return cached;
      if (!pending) pending = mint().finally(() => { pending = null; });
      return pending;
    },
    forget() { cached = null; },
  };
}
