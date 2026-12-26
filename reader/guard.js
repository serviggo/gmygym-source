// Which addresses the reader's browser may load from: public ones only. The same rules as the
// API's net-guard.js isPrivateAddr, kept here because this image has none of the API's code.
import dns from 'node:dns/promises';
import net from 'node:net';

function groups6(v) {
  if (!net.isIPv6(v)) return null;
  let s = v.replace(/%.*$/, '');
  const m4 = /:(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})$/.exec(s);
  if (m4) { const [a, b, c, d] = m4[1].split('.').map(Number); s = s.slice(0, -m4[1].length) + ((a << 8) | b).toString(16) + ':' + ((c << 8) | d).toString(16); }
  const [head, tail = ''] = s.split('::');
  const g = head ? head.split(':') : [], rest = tail ? tail.split(':') : [];
  if (s.includes('::')) while (g.length + rest.length < 8) g.push('0');
  return g.concat(rest).map(x => parseInt(x, 16));
}
export function isPrivateAddr(ip) {
  const v = String(ip || '').replace(/^\[|\]$/g, '');
  const m4 = /^(\d+)\.(\d+)\.(\d+)\.(\d+)$/.exec(v);
  if (m4) {
    const a = +m4[1], b = +m4[2];
    return a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168)
      || (a === 192 && b === 0) || (a === 100 && b >= 64 && b <= 127) || (a === 198 && (b === 18 || b === 19)) || a >= 224;
  }
  const g = groups6(v);
  if (!g) return true;
  if (g.slice(0, 5).every(x => x === 0) && g[5] === 0xffff) return isPrivateAddr(`${g[6] >> 8}.${g[6] & 255}.${g[7] >> 8}.${g[7] & 255}`);
  if (g.slice(0, 7).every(x => x === 0) && g[7] <= 1) return true;
  if ((g[0] & 0xffc0) === 0xfe80 || (g[0] & 0xffc0) === 0xfec0 || (g[0] & 0xfe00) === 0xfc00 || (g[0] & 0xff00) === 0xff00) return true;
  if (g.slice(0, 6).every(x => x === 0)) return isPrivateAddr(`${g[6] >> 8}.${g[6] & 255}.${g[7] >> 8}.${g[7] & 255}`);
  if (g[0] === 0x64 && g[1] === 0xff9b) return true;
  if (g[0] === 0x2002) return isPrivateAddr(`${g[1] >> 8}.${g[1] & 255}.${g[2] >> 8}.${g[2] & 255}`);
  return false;
}
const cache = new Map();
/** Whether `host` is, or resolves to, any private address (or does not resolve at all). */
export async function privateHost(host, lookup = dns.lookup) {
  const h = String(host || '').toLowerCase().replace(/^\[|\]$/g, '');
  if (!h || h === 'localhost' || h.endsWith('.localhost') || h.endsWith('.internal') || h.endsWith('.local')) return true;
  if (net.isIP(h)) return isPrivateAddr(h);
  const hit = cache.get(h);
  if (hit && hit.at > Date.now() - 60000) return hit.bad;
  let bad = true;
  try { const all = await lookup(h, { all: true }); bad = !all.length || all.some(a => isPrivateAddr(a.address)); } catch { bad = true; }
  cache.set(h, { bad, at: Date.now() });
  if (cache.size > 500) cache.delete(cache.keys().next().value);
  return bad;
}
