/* Branded PDF documents (a menu of the day, a training plan) that coaches and trainers share in
 * chat. Written by hand because the api takes no new dependencies: it lays the blocks out on A4,
 * embeds a subset of DejaVu Sans (fonts/, Type0 + Identity-H with a ToUnicode map, so the text can
 * be selected and copied) and writes the file. There is no shaping and no right-to-left here, so
 * text that needs either is refused (unsupportedText) instead of being printed as garbage.
 * All text reaches the file as hex strings, so nothing in it can act as a PDF operator. */
import crypto from 'node:crypto';
import fs from 'node:fs';
import zlib from 'node:zlib';

const LIMITS = {
  blocks: 200, pages: 40, chars: 200_000, strings: 20_000,
  columns: 12, rows: 1000, items: 1000,
  title: 200, subtitle: 300, author: 120, date: 60, disclosure: 400, label: 60, column: 120,
};

const REGULAR = 0, BOLD = 1;
const COBALT = [0x2f, 0x4b, 0xff], CORAL = [0xff, 0x6a, 0x52], WHITE = [255, 255, 255];
const INK = [0x14, 0x1a, 0x33], MUTED = [0x5b, 0x63, 0x80], HAIR = [0xdf, 0xe3, 0xf2];
const ZEBRA = [0xf4, 0xf6, 0xff], TINT = [0xea, 0xee, 0xff];

const PAGE = { w: 595.28, h: 841.89 }, MARGIN = 48, WIDTH = PAGE.w - 2 * MARGIN;
const HEADER = { top: 30, tile: 26, word: 16, rule: 66, content: 84 };
const FOOTER = { size: 7.5, lead: 10, base: 26, gap: 8 };
const STYLE = {
  title: { size: 21, lead: 26 }, subtitle: { size: 12, lead: 16 }, meta: { size: 9.5, lead: 13 },
  heading: { size: 13, lead: 17 }, text: { size: 10.5, lead: 15 },
  note: { size: 10, lead: 14.5, pad: 9, bar: 3 },
};
const TABLE = { size: 9, lead: 12.5, headSize: 8.5, headLead: 11.5, padX: 5, padY: 4 };
const LIST_INDENT = 14;

const fail = (code, message, extra) => Object.assign(new Error(message), { code }, extra);
const num = v => String(+v.toFixed(3));
const rgb = (c, op) => c.map(v => num(v / 255)).join(' ') + ' ' + op;

// ---------------------------------------------------------------------------- the fonts

function readCmap(cmap) {
  for (let i = 0, n = cmap.readUInt16BE(2); i < n; i++) {
    const p = 4 + i * 8;
    if (cmap.readUInt16BE(p) !== 3 || cmap.readUInt16BE(p + 2) !== 10) continue;
    const table = cmap.subarray(cmap.readUInt32BE(p + 4));
    const map = new Map();
    for (let g = 0, groups = table.readUInt32BE(12); g < groups; g++) {
      const q = 16 + g * 12, start = table.readUInt32BE(q), end = table.readUInt32BE(q + 4), first = table.readUInt32BE(q + 8);
      for (let c = start; c <= end; c++) map.set(c, first + c - start);
    }
    return map;
  }
  throw new Error('font has no full Unicode cmap');
}

function parseFont(file, name, stemV) {
  const buf = fs.readFileSync(new URL(`./fonts/${file}`, import.meta.url));
  const tables = {};
  for (let i = 0, n = buf.readUInt16BE(4); i < n; i++) {
    const p = 12 + i * 16, at = buf.readUInt32BE(p + 8);
    tables[buf.toString('latin1', p, p + 4)] = buf.subarray(at, at + buf.readUInt32BE(p + 12));
  }
  const { head, hhea, hmtx, loca, glyf } = tables;
  const upem = head.readUInt16BE(18);
  const hMetrics = hhea.readUInt16BE(34);
  const longLoca = head.readInt16BE(50) === 1;
  const offset = g => (longLoca ? loca.readUInt32BE(g * 4) : loca.readUInt16BE(g * 2) * 2);
  const glyph = g => glyf.subarray(offset(g), offset(g + 1));
  const advance = g => hmtx.readUInt16BE(Math.min(g, hMetrics - 1) * 4);
  const lsb = g => (g < hMetrics ? hmtx.readInt16BE(g * 4 + 2) : hmtx.readInt16BE(hMetrics * 4 + (g - hMetrics) * 2));
  const units = v => Math.round(v * 1000 / upem);
  const cmap = readCmap(tables.cmap);
  const widths = new Map();
  const width = cp => {
    let w = widths.get(cp);
    if (w === undefined) widths.set(cp, w = units(advance(cmap.get(cp) ?? 0)));
    return w;
  };
  const capGlyph = glyph(cmap.get(0x48));   // this OS/2 version has no cap height: H's top is it
  return {
    name, stemV, tables, cmap, glyph, advance, lsb, units, width,
    bbox: [36, 38, 40, 42].map(p => units(head.readInt16BE(p))),
    ascent: units(hhea.readInt16BE(4)), descent: units(hhea.readInt16BE(6)),
    capHeight: units(capGlyph.readInt16BE(8)),
  };
}

let loaded = null;
const fonts = () => (loaded ||= [
  parseFont('DejaVuSans.ttf', 'DejaVuSans', 80),
  parseFont('DejaVuSans-Bold.ttf', 'DejaVuSans-Bold', 140),
]);

// The parts of a composite glyph: `visit` gets the offset of each component record; returns where
// the records end (any instructions follow).
function eachComponent(glyph, visit) {
  let p = 10, flags;
  do {
    flags = glyph.readUInt16BE(p);
    visit(p);
    p += 4 + (flags & 0x1 ? 4 : 2) + (flags & 0x8 ? 2 : flags & 0x40 ? 4 : flags & 0x80 ? 8 : 0);
  } while (flags & 0x20);
  return p;
}
const isComposite = g => g.length >= 10 && g.readInt16BE(0) < 0;

// A glyph for the subset: renumbered components, and no hinting (which would need fpgm/prep/cvt,
// most of the file's weight, for something PDF viewers mostly ignore).
function subsetGlyph(src, newId) {
  if (!src.length) return src;
  if (isComposite(src)) {
    const out = Buffer.from(src);
    const end = eachComponent(out, p => {
      out.writeUInt16BE(out.readUInt16BE(p) & ~0x100, p);
      out.writeUInt16BE(newId.get(out.readUInt16BE(p + 2)), p + 2);
    });
    return out.subarray(0, end);
  }
  const contours = src.readInt16BE(0);
  if (contours === 0) return Buffer.alloc(0);
  const at = 10 + contours * 2, points = src.readUInt16BE(at - 2) + 1, start = at + 2 + src.readUInt16BE(at);
  // walk the flags to where the coordinates end: the source's own padding stays behind
  let p = start, xy = 0;
  for (let i = 0; i < points;) {
    const flag = src[p++], repeat = flag & 8 ? 1 + src[p++] : 1;
    xy += repeat * ((flag & 2 ? 1 : flag & 16 ? 0 : 2) + (flag & 4 ? 1 : flag & 32 ? 0 : 2));
    i += repeat;
  }
  return Buffer.concat([src.subarray(0, at), Buffer.from([0, 0]), src.subarray(start, p + xy)]);
}

const pad4 = b => (b.length % 4 ? Buffer.concat([b, Buffer.alloc(4 - b.length % 4)]) : b);
function checksum(b) {
  let sum = 0;
  for (let i = 0; i + 4 <= b.length; i += 4) sum = (sum + b.readUInt32BE(i)) >>> 0;
  return sum;
}

function sfnt(tables) {
  const tags = Object.keys(tables).sort(), n = tags.length, log = Math.floor(Math.log2(n));
  const dir = Buffer.alloc(12 + 16 * n);
  dir.writeUInt32BE(0x00010000, 0);
  dir.writeUInt16BE(n, 4);
  dir.writeUInt16BE((1 << log) * 16, 6);
  dir.writeUInt16BE(log, 8);
  dir.writeUInt16BE(n * 16 - (1 << log) * 16, 10);
  const parts = [dir];
  let offset = dir.length, headAt = 0;
  tags.forEach((tag, i) => {
    const body = pad4(tables[tag]), p = 12 + i * 16;
    dir.write(tag, p, 'latin1');
    dir.writeUInt32BE(checksum(body), p + 4);
    dir.writeUInt32BE(offset, p + 8);
    dir.writeUInt32BE(tables[tag].length, p + 12);
    if (tag === 'head') headAt = offset;
    parts.push(body);
    offset += body.length;
  });
  const file = Buffer.concat(parts);
  file.writeUInt32BE((0xB1B0AFBA - checksum(file)) >>> 0, headAt + 8);
  return file;
}

// The font cut down to the characters used. A CID is the new glyph id: 0 is .notdef, then the
// characters in code order, then whatever glyphs the composites among them are built from.
function subsetFont(font, used) {
  const order = [0], newId = new Map([[0, 0]]);
  const add = g => {
    if (!newId.has(g)) { newId.set(g, order.length); order.push(g); }
    return newId.get(g);
  };
  const cids = new Map();
  for (const cp of [...used].sort((a, b) => a - b)) cids.set(cp, add(font.cmap.get(cp)));
  for (let i = 0; i < order.length; i++) {
    const g = font.glyph(order[i]);
    if (isComposite(g)) eachComponent(g, p => add(g.readUInt16BE(p + 2)));
  }

  const glyphs = order.map(g => pad4(subsetGlyph(font.glyph(g), newId)));
  const loca = Buffer.alloc((order.length + 1) * 4);
  let at = 0;
  glyphs.forEach((g, i) => { loca.writeUInt32BE(at, i * 4); at += g.length; });
  loca.writeUInt32BE(at, order.length * 4);
  const hmtx = Buffer.alloc(order.length * 4);
  order.forEach((g, i) => { hmtx.writeUInt16BE(font.advance(g), i * 4); hmtx.writeInt16BE(font.lsb(g), i * 4 + 2); });
  const head = Buffer.from(font.tables.head);
  head.writeUInt32BE(0, 8);
  head.writeInt16BE(1, 50);
  const hhea = Buffer.from(font.tables.hhea);
  hhea.writeUInt16BE(order.length, 34);
  const maxp = Buffer.from(font.tables.maxp);
  maxp.writeUInt16BE(order.length, 4);
  maxp.writeUInt16BE(0, 26);   // maxSizeOfInstructions

  return {
    cids,
    widths: order.map(g => font.units(font.advance(g))),
    file: sfnt({ glyf: Buffer.concat(glyphs), head, hhea, hmtx, loca, maxp }),
  };
}

function toUnicodeCMap(cids) {
  const hex = (v, n = 4) => v.toString(16).toUpperCase().padStart(n, '0');
  const utf16 = cp => [...String.fromCodePoint(cp)].flatMap(c => {
    const s = [];
    for (let i = 0; i < c.length; i++) s.push(hex(c.charCodeAt(i)));
    return s;
  }).join('');
  const entries = [...cids].map(([cp, cid]) => `<${hex(cid)}> <${utf16(cp)}>`);
  let body = '';
  for (let i = 0; i < entries.length; i += 100) {
    const part = entries.slice(i, i + 100);
    body += `${part.length} beginbfchar\n${part.join('\n')}\nendbfchar\n`;
  }
  return '/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n'
    + '/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n'
    + '/CMapName /Adobe-Identity-UCS def\n/CMapType 2 def\n'
    + '1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n'
    + body + 'endcmap\nCMapName currentdict /CMap defineresource pop\nend\nend\n';
}

// ---------------------------------------------------------------------------- text

// What a string is once it is on the page: line ends unified, invisible and control characters
// (including the bidi overrides) gone, unusual spaces plain, accents composed where they can be.
function clean(s) {
  return s
    .replace(/\r\n?|[\u0085\u2028\u2029]/g, '\n')
    .replace(/\t/g, ' ')
    .replace(/[\u1680\u2000-\u2006\u2008-\u200a\u205f\u3000]/g, ' ')
    .replace(/[\u2007\u202f]/g, '\u00a0')
    .replace(/[\p{Cc}\p{Cf}\p{Default_Ignorable_Code_Point}]/gu, c => (c === '\n' ? c : ''))
    .normalize('NFC');
}

// Scripts DejaVu may even have glyphs for (Arabic, Hebrew, N'Ko and Lao it does) but that need
// joining, reordering or right-to-left layout, which this writer doesn't do. The extra ranges are
// the Arabic and Hebrew blocks' shared characters: digits, punctuation, presentation forms.
const NEEDS_SHAPING = new RegExp('[' + [
  'Arabic', 'Hebrew', 'Syriac', 'Thaana', 'Nko', 'Samaritan', 'Mandaic',
  'Devanagari', 'Bengali', 'Gurmukhi', 'Gujarati', 'Oriya', 'Tamil', 'Telugu', 'Kannada', 'Malayalam', 'Sinhala',
  'Thai', 'Lao', 'Tibetan', 'Myanmar', 'Khmer', 'Mongolian',
  'Han', 'Hiragana', 'Katakana', 'Bopomofo', 'Hangul', 'Yi',
].map(s => `\\p{Script=${s}}`).join('') + '\\u0590-\\u08ff\\ufb1d-\\ufdff\\ufe70-\\ufefc]', 'u');

const verdicts = [new Map(), new Map()];
function drawable(cp, face) {
  let ok = verdicts[face].get(cp);
  if (ok === undefined) {
    const ch = String.fromCodePoint(cp);
    // a mark left after composing would need positioning; U+FFFD means the text is already damaged
    ok = fonts()[face].cmap.has(cp) && cp !== 0xfffd && !/[\p{M}\p{Co}]/u.test(ch) && !NEEDS_SHAPING.test(ch);
    verdicts[face].set(cp, ok);
  }
  return ok;
}

// Every string a document prints, with the face it's printed in (the two fonts differ a little).
function* printed(doc) {
  const labels = doc.labels && typeof doc.labels === 'object' ? doc.labels : {};
  yield [doc.title, BOLD];
  yield [doc.subtitle, REGULAR];
  yield [doc.author, REGULAR];
  yield [doc.date, REGULAR];
  yield [doc.disclosure, REGULAR];
  yield [labels.page, REGULAR];
  if (doc.kind === 'ai') yield [labels.ai, BOLD];
  for (const b of Array.isArray(doc.blocks) ? doc.blocks : []) {
    if (!b || typeof b !== 'object') continue;
    if (b.type === 'heading') yield [b.text, BOLD];
    else if (b.type === 'text' || b.type === 'note') yield [b.text, REGULAR];
    else if (b.type === 'list') for (const s of Array.isArray(b.items) ? b.items : []) yield [s, REGULAR];
    else if (b.type === 'table') {
      for (const s of Array.isArray(b.columns) ? b.columns : []) yield [s, BOLD];
      for (const r of Array.isArray(b.rows) ? b.rows : []) for (const s of Array.isArray(r) ? r : []) yield [s, REGULAR];
    }
  }
}

/** The distinct characters in a document that the embedded fonts can't draw correctly. */
export function unsupportedText(doc) {
  if (!doc || typeof doc !== 'object') return [];
  const bad = new Set();
  for (const [s, face] of printed(doc)) {
    if (typeof s !== 'string') continue;
    for (const ch of clean(s)) {
      if (ch === '\n' || ch === ' ') continue;
      const cp = ch.codePointAt(0);
      if (cp >= 0xd800 && cp <= 0xdfff) bad.add('\ufffd');
      else if (!drawable(cp, face)) bad.add(ch);
    }
  }
  return [...bad];
}

function measure(font, s, size) {
  let w = 0;
  for (const ch of s) w += font.width(ch.codePointAt(0));
  return w * size / 1000;
}

// The size that keeps a one-line label (a badge, the page number) inside `max`.
const fitSize = (font, s, size, max) => Math.min(size, size * max / (measure(font, s, size) || 1));

// Greedy word wrap. A line may break after a space or a hyphen/dash/slash inside a word, and a word
// wider than the line is cut between characters, so nothing can run past `max`.
function wrap(text, font, size, max) {
  const out = [];
  const unit = size / 1000;
  const widthOf = c => font.width(c.codePointAt(0)) * unit;
  // by index, not a / +$/ regex: that is quadratic on a long run of spaces, and this text is untrusted
  const line = (chars, from, to) => {
    while (to > from && chars[to - 1] === ' ') to--;
    return chars.slice(from, to).join('');
  };
  for (const para of text.split('\n')) {
    const chars = Array.from(para);
    let start = 0, w = 0, brk = -1;
    for (let i = 0; i < chars.length; i++) {
      const c = chars[i], cw = widthOf(c);
      if (c === ' ') { w += cw; brk = i + 1; continue; }
      if (w + cw > max + 0.01 && i > start) {
        const cut = brk > start ? brk : i;
        out.push(line(chars, start, cut));
        start = cut;
        w = 0;
        for (let j = start; j < i; j++) w += widthOf(chars[j]);
        brk = -1;
      }
      w += cw;
      if ('-–—/'.includes(c) && i > start && chars[i - 1] !== ' ') brk = i + 1;
    }
    out.push(line(chars, start, chars.length));
  }
  return out;
}

// ---------------------------------------------------------------------------- the document

function normalise(doc) {
  if (!doc || typeof doc !== 'object' || Array.isArray(doc)) throw fail('invalid-document', 'a document must be an object');
  const budget = { chars: 0, strings: 0 };
  const field = (v, what, max = LIMITS.chars) => {
    if (v === undefined || v === null) return '';
    if (typeof v === 'number' && Number.isFinite(v)) v = String(v);
    if (typeof v !== 'string') throw fail('invalid-document', `${what} must be text`);
    if (v.length > max) throw fail('document-too-large', `${what} is longer than ${max} characters`);
    budget.chars += v.length;
    if (++budget.strings > LIMITS.strings || budget.chars > LIMITS.chars) {
      throw fail('document-too-large', `a document holds at most ${LIMITS.chars} characters in ${LIMITS.strings} pieces of text`);
    }
    return clean(v);
  };

  if (doc.kind !== 'ai' && doc.kind !== 'human') throw fail('invalid-document', "kind must be 'ai' or 'human'");
  const title = field(doc.title, 'title', LIMITS.title).trim();
  if (!title) throw fail('invalid-document', 'a document needs a title');
  const disclosure = field(doc.disclosure, 'disclosure', LIMITS.disclosure).replace(/\s+/g, ' ').trim();
  if (!disclosure) throw fail('invalid-document', 'a document needs its disclosure sentence');
  const labels = doc.labels && typeof doc.labels === 'object' ? doc.labels : {};
  if (doc.blocks !== undefined && !Array.isArray(doc.blocks)) throw fail('invalid-document', 'blocks must be a list');
  const source = doc.blocks || [];
  if (source.length > LIMITS.blocks) throw fail('document-too-large', `a document holds at most ${LIMITS.blocks} blocks`);

  const blocks = source.map((b, i) => {
    const at = `block ${i + 1}`;
    if (!b || typeof b !== 'object') throw fail('invalid-document', `${at} is not a block`);
    if (b.type === 'heading' || b.type === 'text' || b.type === 'note') return { type: b.type, text: field(b.text, at) };
    if (b.type === 'list') {
      if (!Array.isArray(b.items)) throw fail('invalid-document', `${at}: a list needs items`);
      if (b.items.length > LIMITS.items) throw fail('document-too-large', `${at}: a list holds at most ${LIMITS.items} items`);
      return { type: 'list', items: b.items.map(s => field(s, at)) };
    }
    if (b.type === 'table') {
      if (!Array.isArray(b.columns) || !b.columns.length || !Array.isArray(b.rows)) throw fail('invalid-document', `${at}: a table needs columns and rows`);
      const n = b.columns.length;
      if (n > LIMITS.columns) throw fail('document-too-large', `${at}: a table holds at most ${LIMITS.columns} columns`);
      if (b.rows.length > LIMITS.rows) throw fail('document-too-large', `${at}: a table holds at most ${LIMITS.rows} rows`);
      const columns = b.columns.map(s => field(s, `${at} column`, LIMITS.column));
      const rows = b.rows.map((r, y) => {
        if (!Array.isArray(r)) throw fail('invalid-document', `${at}: row ${y + 1} is not a list`);
        if (r.length > n) throw fail('invalid-document', `${at}: row ${y + 1} has more cells than the table has columns`);
        return Array.from({ length: n }, (_, c) => field(r[c], at));
      });
      return { type: 'table', columns, rows };
    }
    throw fail('invalid-document', `${at}: unknown block type`);
  });

  return {
    title, disclosure, kind: doc.kind, blocks,
    subtitle: field(doc.subtitle, 'subtitle', LIMITS.subtitle).trim(),
    author: field(doc.author, 'author', LIMITS.author).replace(/\s+/g, ' ').trim(),
    date: field(doc.date, 'date', LIMITS.date).replace(/\s+/g, ' ').trim(),
    labels: {
      page: field(labels.page, 'labels.page', LIMITS.label).replace(/\s+/g, ' ').trim() || 'Page {0} of {1}',
      ai: field(labels.ai, 'labels.ai', LIMITS.label).replace(/\s+/g, ' ').trim() || 'AI-generated',
    },
  };
}

// The gmygym mark on its cobalt tile, from frontend/src/lib/brand-mark.js (the api image can't
// import the frontend), in that file's 96 grid and its paint order.
const MARK = {
  handle: '31 45 m 25 33 26 19 42 19 c 54 19 l 70 19 71 33 65 45 c',
  handleWidth: 10.5,
  center: [48, 61], turn: -35, r: 20, ring: 12, gap: 3,
  lowerArc: [6, 216.87], upperArc: [186, 396.87],
  lowerWedge: [[-26, 0], [12.4, 0], [-23.07, -12]],
  upperWedge: [[26, 0], [-12.4, 0], [23.07, 12]],
};
const rad = d => d * Math.PI / 180;

function arcPath([a0, a1], r) {
  const steps = Math.ceil((a1 - a0) / 90), d = rad((a1 - a0) / steps), k = 4 / 3 * Math.tan(d / 4) * r;
  let a = rad(a0);
  let out = `${num(r * Math.cos(a))} ${num(r * Math.sin(a))} m`;
  for (let i = 0; i < steps; i++) {
    const b = a + d;
    const [ca, sa, cb, sb] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b)];
    out += ` ${num(r * ca - k * sa)} ${num(r * sa + k * ca)} ${num(r * cb + k * sb)} ${num(r * sb - k * cb)} ${num(r * cb)} ${num(r * sb)} c`;
    a = b;
  }
  return out;
}
const wedgePath = pts => pts.map((p, i) => `${p[0]} ${p[1]} ${i ? 'l' : 'm'}`).join(' ') + ' h';

const markBody = (() => {
  const t = rad(MARK.turn), [cos, sin] = [Math.cos(t), Math.sin(t)];
  const wedge = (pts, col) => `${rgb(COBALT, 'RG')} ${MARK.gap * 2} w ${wedgePath(pts)} S ${rgb(col, 'rg')} ${wedgePath(pts)} f`;
  return `${rgb(COBALT, 'rg')} 22 0 m 74 0 l 86.15 0 96 9.85 96 22 c 96 74 l 96 86.15 86.15 96 74 96 c `
    + '22 96 l 9.85 96 0 86.15 0 74 c 0 22 l 0 9.85 9.85 0 22 0 c h f '
    + `q ${num(cos)} ${num(sin)} ${num(-sin)} ${num(cos)} ${MARK.center[0]} ${MARK.center[1]} cm 0 J ${MARK.ring} w `
    + `${rgb(WHITE, 'RG')} ${arcPath(MARK.lowerArc, MARK.r)} S ${rgb(CORAL, 'RG')} ${arcPath(MARK.upperArc, MARK.r)} S 1 j `
    + `${wedge(MARK.lowerWedge, WHITE)} ${wedge(MARK.upperWedge, CORAL)} Q `
    + `${rgb(CORAL, 'RG')} ${MARK.handleWidth} w 1 J 0 j ${MARK.handle} S`;
})();
// Drawn y-down, as the grid is, with its top-left corner at (x, top).
const markOps = (x, top, h) => `q ${(h / 96).toFixed(4)} 0 0 ${(-h / 96).toFixed(4)} ${num(x)} ${num(top)} cm ${markBody} Q`;

function pillPath(x, y, w, h) {
  const r = h / 2, k = r * 0.4477;
  return `${num(x + r)} ${num(y)} m ${num(x + w - r)} ${num(y)} l `
    + `${num(x + w - k)} ${num(y)} ${num(x + w)} ${num(y + k)} ${num(x + w)} ${num(y + r)} c `
    + `${num(x + w)} ${num(y + h - k)} ${num(x + w - k)} ${num(y + h)} ${num(x + w - r)} ${num(y + h)} c `
    + `${num(x + r)} ${num(y + h)} l ${num(x + k)} ${num(y + h)} ${num(x)} ${num(y + h - k)} ${num(x)} ${num(y + r)} c `
    + `${num(x)} ${num(y + k)} ${num(x + k)} ${num(y)} ${num(x + r)} ${num(y)} c h f`;
}

function columnWidths(t, regular, bold) {
  const n = t.columns.length, pad = 2 * TABLE.padX, floor = Math.min(WIDTH / n, 36);
  const low = [], high = [];
  for (let c = 0; c < n; c++) {
    let lo = 0, hi = 0;
    const take = (s, font, size) => {
      for (const para of s.split('\n')) {
        hi = Math.max(hi, measure(font, para, size));
        for (const word of para.split(/ +|(?<=[-–—/])/)) lo = Math.max(lo, measure(font, word, size));
      }
    };
    take(t.columns[c], bold, TABLE.headSize);
    for (const r of t.rows) take(r[c], regular, TABLE.size);
    low[c] = Math.max(floor, Math.min(lo + pad, WIDTH / 2));
    high[c] = Math.max(low[c], hi + pad);
  }
  const sum = a => a.reduce((x, v) => x + v, 0), sumLow = sum(low), sumHigh = sum(high);
  if (sumHigh <= WIDTH) return high.map(v => v * WIDTH / sumHigh);
  if (sumLow >= WIDTH) {
    const over = sumLow - n * floor, spare = WIDTH - n * floor;
    return low.map(v => floor + (over > 0 ? (v - floor) * spare / over : 0));
  }
  const share = (WIDTH - sumLow) / (sumHigh - sumLow);
  return low.map((v, i) => v + (high[i] - v) * share);
}

// Lays the document out into pages of drawing operations; nothing is encoded until every page and
// its "Page x of y" is known, because the font subset depends on all of it.
function compose(doc) {
  const [regular, bold] = fonts();
  const disclosure = wrap(doc.disclosure, regular, FOOTER.size, WIDTH);
  const ruleY = FOOTER.base + FOOTER.lead * disclosure.length + FOOTER.gap;
  const bottom = ruleY + FOOTER.gap;
  const top = PAGE.h - HEADER.content;
  const height = top - bottom;
  const pages = [];
  let ops, y;

  const put = (text, font, size, x, baseline, color) => { if (text) ops.push({ text, font, size, x, y: baseline, color }); };
  const rect = (x, ry, w, h, color) => ops.push({ raw: `${rgb(color, 'rg')} ${num(x)} ${num(ry)} ${num(w)} ${num(h)} re f` });
  // where the baseline sits in a line box `lead` high whose top is at `t` (DejaVu's ascent/descent)
  const base = (t, size, lead) => t - ((lead - 1.164 * size) / 2 + 0.928 * size);

  const newPage = () => {
    if (pages.length >= LIMITS.pages) throw fail('document-too-large', `a document runs to at most ${LIMITS.pages} pages`);
    ops = [];
    pages.push(ops);
    ops.push({ raw: markOps(MARGIN, PAGE.h - HEADER.top, HEADER.tile) });
    put('gmygym', BOLD, HEADER.word, MARGIN + HEADER.tile + 8, PAGE.h - HEADER.top - HEADER.tile / 2 - HEADER.word * 0.27, INK);
    rect(MARGIN, PAGE.h - HEADER.rule, WIDTH, 1.2, COBALT);
    y = top;
  };
  const ensure = h => { if (y - h < bottom && y < top) newPage(); };
  const gap = v => { if (y < top) y -= v; };

  // Lines down the page, breaking where they must, never leaving a paragraph's first line alone.
  const flow = (lines, font, s, x, color) => {
    ensure(Math.min(lines.length, 2) * s.lead);
    for (const line of lines) {
      if (!line) { y -= s.lead / 2; continue; }
      if (y - s.lead < bottom) newPage();
      put(line, font, s.size, x, base(y, s.size, s.lead), color);
      y -= s.lead;
    }
  };

  const prepare = b => {
    if (b.type === 'heading') {
      const lines = wrap(b.text, bold, STYLE.heading.size, WIDTH);
      return { ...b, lines, min: lines.length * STYLE.heading.lead };
    }
    if (b.type === 'text') {
      const lines = wrap(b.text, regular, STYLE.text.size, WIDTH);
      return { ...b, lines, min: Math.min(lines.length, 2) * STYLE.text.lead };
    }
    if (b.type === 'list') {
      const items = b.items.map(s => wrap(s, regular, STYLE.text.size, WIDTH - LIST_INDENT));
      return { ...b, lines: items, min: items.length ? Math.min(items[0].length, 2) * STYLE.text.lead : 0 };
    }
    if (b.type === 'note') {
      const n = STYLE.note, lines = wrap(b.text, regular, n.size, WIDTH - 2 * n.pad - n.bar);
      return { ...b, lines, min: Math.min(lines.length, 2) * n.lead + 2 * n.pad };
    }
    const widths = columnWidths(b, regular, bold);
    const xs = widths.map((_, c) => MARGIN + widths.slice(0, c).reduce((a, v) => a + v, 0));
    const inner = c => widths[c] - 2 * TABLE.padX;
    const head = b.columns.map((s, c) => wrap(s, bold, TABLE.headSize, inner(c)));
    const headH = Math.max(...head.map(l => l.length)) * TABLE.headLead + 2 * TABLE.padY;
    if (headH > height / 2) throw fail('document-too-large', 'a table header is too tall for the page');
    const rows = b.rows.map(r => {
      const cells = r.map((s, c) => wrap(s, regular, TABLE.size, inner(c)));
      const n = Math.max(...cells.map(l => l.length));
      return { cells, n, h: n * TABLE.lead + 2 * TABLE.padY };
    });
    // what must fit under the header to start here: the first row, or if it is taller than a page
    // and will be split anyway, two of its lines
    const first = !rows[0] ? 0 : rows[0].h <= height - headH ? rows[0].h : 2 * TABLE.lead + 2 * TABLE.padY;
    return { ...b, xs, widths, head, headH, rows, min: headH + first };
  };

  const drawTable = t => {
    const header = () => {
      rect(MARGIN, y - t.headH, WIDTH, t.headH, COBALT);
      t.head.forEach((lines, c) => lines.forEach((line, i) => {
        put(line, BOLD, TABLE.headSize, t.xs[c] + TABLE.padX, base(y - TABLE.padY - i * TABLE.headLead, TABLE.headSize, TABLE.headLead), WHITE);
      }));
      y -= t.headH;
    };
    ensure(t.min);
    header();
    t.rows.forEach((row, r) => {
      for (let from = 0; from < row.n;) {
        const left = row.n - from;
        const room = Math.floor((y - bottom - 2 * TABLE.padY) / TABLE.lead + 1e-6);
        // a row that fits on a page stays whole; only one taller than a page is split
        if (room < left && (room < 1 || left * TABLE.lead + 2 * TABLE.padY <= height - t.headH)) {
          newPage();
          header();
          continue;
        }
        const take = Math.min(room, left), h = take * TABLE.lead + 2 * TABLE.padY;
        if (r % 2) rect(MARGIN, y - h, WIDTH, h, ZEBRA);
        row.cells.forEach((lines, c) => {
          lines.slice(from, from + take).forEach((line, i) => {
            put(line, REGULAR, TABLE.size, t.xs[c] + TABLE.padX, base(y - TABLE.padY - i * TABLE.lead, TABLE.size, TABLE.lead), INK);
          });
        });
        rect(MARGIN, y - h, WIDTH, 0.5, HAIR);
        y -= h;
        from += take;
      }
    });
  };

  const drawNote = b => {
    const n = STYLE.note;
    ensure(b.min);
    for (let from = 0; from < b.lines.length;) {
      const room = Math.floor((y - bottom - 2 * n.pad) / n.lead + 1e-6);
      if (room < 1) { newPage(); continue; }
      const take = Math.min(room, b.lines.length - from), h = take * n.lead + 2 * n.pad;
      rect(MARGIN, y - h, WIDTH, h, TINT);
      rect(MARGIN, y - h, n.bar, h, COBALT);
      b.lines.slice(from, from + take).forEach((line, i) => {
        put(line, REGULAR, n.size, MARGIN + n.bar + n.pad, base(y - n.pad - i * n.lead, n.size, n.lead), INK);
      });
      y -= h;
      from += take;
    }
  };

  const blocks = doc.blocks.map(prepare);
  // A heading is kept with the start of what it heads, through a run of headings.
  for (let i = blocks.length - 1; i >= 0; i--) {
    if (blocks[i].type === 'heading' && blocks[i + 1]) blocks[i].min += STYLE.heading.lead / 2 + blocks[i + 1].min;
  }

  newPage();
  if (doc.kind === 'ai') {
    const size = fitSize(bold, doc.labels.ai, 8, WIDTH - 16), h = 16, w = measure(bold, doc.labels.ai, size) + 16;
    ops.push({ raw: `${rgb(COBALT, 'rg')} ${pillPath(MARGIN, y - h, w, h)}` });
    put(doc.labels.ai, BOLD, size, MARGIN + 8, y - h / 2 - size * 0.36, WHITE);
    y -= h + 8;
  }
  flow(wrap(doc.title, bold, STYLE.title.size, WIDTH), BOLD, STYLE.title, MARGIN, INK);
  if (doc.subtitle) flow(wrap(doc.subtitle, regular, STYLE.subtitle.size, WIDTH), REGULAR, STYLE.subtitle, MARGIN, MUTED);
  const meta = [doc.author, doc.date].filter(Boolean).join('  ·  ');
  if (meta) { y -= 3; flow(wrap(meta, regular, STYLE.meta.size, WIDTH), REGULAR, STYLE.meta, MARGIN, MUTED); }
  y -= 8;

  for (const b of blocks) {
    if (b.type === 'heading') {
      gap(14);
      ensure(Math.min(b.min, height));
      flow(b.lines, BOLD, STYLE.heading, MARGIN, COBALT);
      y -= 4;
    } else if (b.type === 'text') {
      gap(5);
      flow(b.lines, REGULAR, STYLE.text, MARGIN, INK);
    } else if (b.type === 'list') {
      gap(5);
      for (const item of b.lines) {
        const s = STYLE.text;
        ensure(Math.min(item.length, 2) * s.lead);
        put('•', BOLD, s.size, MARGIN + 3, base(y, s.size, s.lead), COBALT);
        flow(item, REGULAR, s, MARGIN + LIST_INDENT, INK);
        y -= 2;
      }
    } else if (b.type === 'note') {
      gap(9);
      drawNote(b);
      y -= 3;
    } else {
      gap(9);
      drawTable(b);
      y -= 3;
    }
  }

  const total = pages.length;
  pages.forEach((page, i) => {
    ops = page;
    rect(MARGIN, ruleY, WIDTH, 0.5, HAIR);
    disclosure.forEach((line, l) => {
      put(line, REGULAR, FOOTER.size, MARGIN, FOOTER.base + FOOTER.lead * (disclosure.length - l), MUTED);
    });
    const company = 'gmygym is a serviggo product';
    put(company, REGULAR, FOOTER.size, MARGIN, FOOTER.base, MUTED);
    const label = doc.labels.page.replace(/\{([01])\}/g, (_, k) => String(k === '0' ? i + 1 : total));
    const size = fitSize(regular, label, FOOTER.size, WIDTH - measure(regular, company, FOOTER.size) - 12);
    put(label, REGULAR, size, PAGE.w - MARGIN - measure(regular, label, size), FOOTER.base, MUTED);
  });
  return pages;
}

const pdfString = s => `<FEFF${Buffer.from(s, 'utf16le').swap16().toString('hex').toUpperCase()}>`;
const stream = (data, dict = '') => {
  const z = zlib.deflateSync(data, { level: 9 });
  return Buffer.concat([Buffer.from(`<< ${dict}/Filter /FlateDecode /Length ${z.length} >>\nstream\n`), z, Buffer.from('\nendstream')]);
};

function writePdf(doc, pages) {
  const faces = fonts();
  const used = faces.map(() => new Set());
  for (const page of pages) for (const op of page) {
    if (op.text) for (const ch of op.text) used[op.font].add(ch.codePointAt(0));
  }
  const subsets = faces.map((f, i) => subsetFont(f, used[i]));

  // 1 catalog, 2 page tree, 3 info, 4 resources, five objects per font, then page + content pairs
  const objects = [];
  const fontAt = i => 5 + i * 5;
  const firstPage = fontAt(faces.length);
  const pageRefs = pages.map((_, i) => `${firstPage + i * 2} 0 R`);
  objects[0] = '<< /Type /Catalog /Pages 2 0 R /ViewerPreferences << /DisplayDocTitle true >> >>';
  objects[1] = `<< /Type /Pages /Count ${pages.length} /Kids [${pageRefs.join(' ')}] >>`;
  objects[2] = `<< /Title ${pdfString(doc.title.replace(/\s+/g, ' '))}${doc.author ? ` /Author ${pdfString(doc.author)}` : ''} /Creator ${pdfString('gmygym')} /Producer ${pdfString('gmygym')} >>`;
  objects[3] = `<< /Font << ${faces.map((_, i) => `/F${i} ${fontAt(i)} 0 R`).join(' ')} >> >>`;

  faces.forEach((font, i) => {
    const at = fontAt(i), sub = subsets[i];
    const name = `GMYGA${'AB'[i]}+${font.name}`;
    objects[at - 1] = `<< /Type /Font /Subtype /Type0 /BaseFont /${name} /Encoding /Identity-H /DescendantFonts [${at + 1} 0 R] /ToUnicode ${at + 4} 0 R >>`;
    objects[at] = `<< /Type /Font /Subtype /CIDFontType2 /BaseFont /${name} /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> `
      + `/FontDescriptor ${at + 2} 0 R /CIDToGIDMap /Identity /DW 1000 /W [0 [${sub.widths.join(' ')}]] >>`;
    objects[at + 1] = `<< /Type /FontDescriptor /FontName /${name} /Flags 4 /FontBBox [${font.bbox.join(' ')}] /ItalicAngle 0 `
      + `/Ascent ${font.ascent} /Descent ${font.descent} /CapHeight ${font.capHeight} /StemV ${font.stemV} /FontFile2 ${at + 3} 0 R >>`;
    objects[at + 2] = stream(sub.file, `/Length1 ${sub.file.length} `);
    objects[at + 3] = stream(toUnicodeCMap(sub.cids));
  });

  pages.forEach((page, i) => {
    const content = page.map(op => {
      if (op.raw) return op.raw;
      const { cids } = subsets[op.font];
      const hex = Array.from(op.text, ch => cids.get(ch.codePointAt(0)).toString(16).padStart(4, '0')).join('');
      return `BT /F${op.font} ${num(op.size)} Tf ${rgb(op.color, 'rg')} ${num(op.x)} ${num(op.y)} Td <${hex}> Tj ET`;
    }).join('\n');
    const at = firstPage + i * 2;
    objects[at - 1] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE.w} ${PAGE.h}] /Resources 4 0 R /Contents ${at + 1} 0 R >>`;
    objects[at] = stream(content);
  });

  const head = Buffer.from('%PDF-1.7\n%\xE2\xE3\xCF\xD3\n', 'latin1');
  const chunks = [head], offsets = [];
  let pos = head.length;
  objects.forEach((body, i) => {
    offsets[i] = pos;
    const chunk = Buffer.concat([Buffer.from(`${i + 1} 0 obj\n`), Buffer.isBuffer(body) ? body : Buffer.from(body, 'latin1'), Buffer.from('\nendobj\n')]);
    chunks.push(chunk);
    pos += chunk.length;
  });
  const id = crypto.createHash('md5').update(Buffer.concat(chunks)).digest('hex');
  const xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`
    + offsets.map(o => `${String(o).padStart(10, '0')} 00000 n \n`).join('');
  const trailer = `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R /Info 3 0 R /ID [<${id}> <${id}>] >>\nstartxref\n${pos}\n%%EOF\n`;
  chunks.push(Buffer.from(xref + trailer));
  return Buffer.concat(chunks);
}

/** A document (see the block types in normalise) as a PDF Buffer. */
export function renderDocument(input) {
  const doc = normalise(input);
  const bad = unsupportedText(doc);
  if (bad.length) {
    const list = bad.slice(0, 12).map(c => `U+${c.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}`).join(', ');
    throw fail('unsupported-text', `this document has characters the PDF can't print correctly: ${list}${bad.length > 12 ? ', ...' : ''}`, { chars: bad });
  }
  return writePdf(doc, compose(doc));
}
