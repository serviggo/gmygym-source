/* A small S3 client (AWS Signature V4, path-style), for user files: no SDK, as the API keeps few
 * dependencies. Works with MinIO and AWS S3. Named by the environment: S3_ENDPOINT, S3_BUCKET,
 * S3_REGION, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY. Bodies are streamed: uploads can be videos and
 * the API runs with little memory, so they are sent unsigned (UNSIGNED-PAYLOAD). */
import crypto from 'node:crypto';
import fs from 'node:fs';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

const hmac = (k, s) => crypto.createHmac('sha256', k).update(s).digest();
const sha = s => crypto.createHash('sha256').update(s).digest('hex');
const enc = s => encodeURIComponent(s).replace(/[!'()*]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase());
const unxml = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');

export function createS3({ endpoint, bucket, region = 'us-east-1', accessKey, secretKey, fetchImpl = fetch, now = () => new Date() }) {
  const base = new URL(endpoint);
  const origin = base.origin;

  function signed(method, key, query = {}, extra = {}) {
    const stamp = now().toISOString().replace(/[-:]|\.\d{3}/g, ''), day = stamp.slice(0, 8);
    const path = '/' + enc(bucket) + (key ? '/' + key.split('/').map(enc).join('/') : '');
    const qs = Object.keys(query).sort().map(k => `${enc(k)}=${enc(String(query[k]))}`).join('&');
    const headers = { host: base.host, 'x-amz-content-sha256': 'UNSIGNED-PAYLOAD', 'x-amz-date': stamp, ...extra };
    const names = Object.keys(headers).map(h => h.toLowerCase()).sort();
    const lower = Object.fromEntries(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), String(v).trim()]));
    const canon = [method, path, qs, names.map(n => `${n}:${lower[n]}\n`).join(''), names.join(';'), 'UNSIGNED-PAYLOAD'].join('\n');
    const scope = `${day}/${region}/s3/aws4_request`;
    const key4 = hmac(hmac(hmac(hmac('AWS4' + secretKey, day), region), 's3'), 'aws4_request');
    const sig = hmac(key4, ['AWS4-HMAC-SHA256', stamp, scope, sha(canon)].join('\n')).toString('hex');
    const { host: _host, ...send } = headers;
    return { url: origin + path + (qs ? '?' + qs : ''), headers: { ...send, authorization: `AWS4-HMAC-SHA256 Credential=${accessKey}/${scope}, SignedHeaders=${names.join(';')}, Signature=${sig}` } };
  }
  const fail = async (what, r) => { const body = await r.text().catch(() => ''); throw new Error(`s3 ${what}: ${r.status} ${(/<Code>([^<]+)/.exec(body) || [])[1] || ''}`.trim()); };

  const api = {
    async putBuffer(key, bytes, type = 'application/octet-stream') {
      const { url, headers } = signed('PUT', key, {}, { 'content-type': type, 'content-length': bytes.length });
      const r = await fetchImpl(url, { method: 'PUT', headers, body: bytes });
      if (!r.ok) await fail('put', r);
    },
    async putFile(key, file, type = 'application/octet-stream') {
      const size = fs.statSync(file).size;
      const { url, headers } = signed('PUT', key, {}, { 'content-type': type, 'content-length': size });
      const r = await fetchImpl(url, { method: 'PUT', headers, body: fs.createReadStream(file), duplex: 'half' });
      if (!r.ok) await fail('put', r);
    },
    /** The object's bytes, or null when there is none. */
    async getBuffer(key) {
      const { url, headers } = signed('GET', key);
      const r = await fetchImpl(url, { headers });
      if (r.status === 404) { await r.body?.cancel(); return null; }
      if (!r.ok) await fail('get', r);
      return Buffer.from(await r.arrayBuffer());
    },
    /** Writes the object to `file`. → false when there is none. */
    async getToFile(key, file) {
      const { url, headers } = signed('GET', key);
      const r = await fetchImpl(url, { headers });
      if (r.status === 404) { await r.body?.cancel(); return false; }
      if (!r.ok) await fail('get', r);
      await pipeline(Readable.fromWeb(r.body), fs.createWriteStream(file, { mode: 0o600 }));
      return true;
    },
    async has(key) {
      const { url, headers } = signed('HEAD', key);
      const r = await fetchImpl(url, { method: 'HEAD', headers });
      if (r.status === 404) return false;
      if (!r.ok) throw new Error(`s3 head: ${r.status}`);
      return true;
    },
    async del(key) {
      const { url, headers } = signed('DELETE', key);
      const r = await fetchImpl(url, { method: 'DELETE', headers });
      if (!r.ok && r.status !== 404) await fail('delete', r);
    },
    /** Every key under `prefix`. */
    async list(prefix) {
      const out = [];
      let token = null;
      do {
        const q = { 'list-type': '2', prefix, ...(token ? { 'continuation-token': token } : {}) };
        const { url, headers } = signed('GET', '', q);
        const r = await fetchImpl(url, { headers });
        if (!r.ok) await fail('list', r);
        const xml = await r.text();
        for (const m of xml.matchAll(/<Key>([^<]+)<\/Key>/g)) out.push(unxml(m[1]));
        token = /<IsTruncated>true/.test(xml) ? unxml((/<NextContinuationToken>([^<]+)/.exec(xml) || [])[1] || '') : null;
      } while (token);
      return out;
    },
    async delPrefix(prefix) {
      if (!prefix || !prefix.endsWith('/')) throw new Error('s3: a folder prefix is required');
      for (const k of await api.list(prefix)) await api.del(k);
    },
  };
  return api;
}

/** The client the environment names, or null on a server without S3. */
export function s3FromEnv(env = process.env) {
  const { S3_ENDPOINT: endpoint, S3_BUCKET: bucket, S3_ACCESS_KEY_ID: accessKey, S3_SECRET_ACCESS_KEY: secretKey, S3_REGION: region } = env;
  return endpoint && bucket && accessKey && secretKey ? createS3({ endpoint, bucket, accessKey, secretKey, region: region || 'us-east-1' }) : null;
}
