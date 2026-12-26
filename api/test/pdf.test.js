/* The branded PDF writer (pdf.js), read back from the bytes it produces: the file's structure, the
 * embedded subset fonts, text that copies out correctly, the layout's bounds and what it refuses. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import zlib from 'node:zlib';
import { renderDocument, unsupportedText } from '../pdf.js';

const PAGE_W = 595.28, MARGIN = 48;
const base = {
  title: 'Günün Menüsü',
  subtitle: 'Yüksek proteinli, dengeli',
  author: 'Max, AI coach',
  kind: 'ai',
  disclosure: 'Bu belge yapay zekâ tarafından hazırlandı; tıbbi tavsiye değildir.',
  labels: { page: 'Sayfa {0} / {1}', ai: 'Yapay zekâ ile üretildi' },
  date: '23 Kasım 2026',
  blocks: [{ type: 'text', text: 'Şişli’de ılık çorba, ığdır kayısısı, çiğ köfte ve İzmir böreği.' }],
};
const doc = over => ({ ...base, ...over });

// ---- a small PDF reader, enough to check what the writer wrote
function parse(pdf) {
  const latin = pdf.toString('latin1');
  const objects = new Map();
  const start = Number(latin.match(/startxref\n(\d+)\n%%EOF\n$/)[1]);
  const lines = latin.slice(start).split('\n');
  assert.equal(lines[0], 'xref');
  const count = Number(lines[1].split(' ')[1]);
  for (let i = 1; i < count; i++) {
    const at = Number(lines[2 + i].slice(0, 10));
    assert.ok(latin.startsWith(`${i} 0 obj\n`, at), `xref entry ${i} points at its object`);
    const end = latin.indexOf('\nendobj\n', at);
    const open = at + `${i} 0 obj\n`.length;
    const body = latin.slice(open, end);
    const s = body.indexOf('stream\n');
    let data = null;
    if (s >= 0) {
      const length = Number(body.match(/\/Length (\d+)/)[1]);
      data = zlib.inflateSync(pdf.subarray(open + s + 7, open + s + 7 + length));
    }
    objects.set(i, { dict: s >= 0 ? body.slice(0, s) : body, data });
  }
  const ref = (dict, key) => Number(dict.match(new RegExp(`/${key} (\\d+) 0 R`))[1]);
  const pages = [...objects.values()].filter(o => /\/Type \/Page\b/.test(o.dict));
  const fontObjs = [...objects.values()].filter(o => /\/Subtype \/Type0/.test(o.dict));
  const fonts = fontObjs.map(o => {
    const cid = objects.get(Number(o.dict.match(/\/DescendantFonts \[(\d+) 0 R\]/)[1]));
    const widths = cid.dict.match(/\/W \[0 \[([^\]]*)\]\]/)[1].split(' ').map(Number);
    const file = objects.get(ref(objects.get(ref(cid.dict, 'FontDescriptor')).dict, 'FontFile2')).data;
    const map = new Map();
    for (const [, c, u] of objects.get(ref(o.dict, 'ToUnicode')).data.toString().matchAll(/<([0-9A-F]{4})> <([0-9A-F]+)>/g)) {
      map.set(parseInt(c, 16), String.fromCharCode(...u.match(/.{4}/g).map(h => parseInt(h, 16))));
    }
    return { widths, file, map };
  });
  const runs = pages.map(p => {
    const content = objects.get(ref(p.dict, 'Contents')).data.toString('latin1');
    return [...content.matchAll(/BT \/F(\d) ([\d.]+) Tf [\d. ]+rg (-?[\d.]+) (-?[\d.]+) Td <([0-9a-f]*)> Tj ET/g)].map(m => {
      const font = fonts[Number(m[1])], size = Number(m[2]), cids = m[5].match(/.{4}/g).map(h => parseInt(h, 16));
      return {
        size, x: Number(m[3]), y: Number(m[4]),
        text: cids.map(c => font.map.get(c)).join(''),
        width: cids.reduce((w, c) => w + font.widths[c], 0) * size / 1000,
      };
    });
  });
  return { latin, objects, pages, fonts, runs, text: runs.map(r => r.map(x => x.text).join('\n')) };
}

function sfntTables(file) {
  const t = {};
  for (let i = 0; i < file.readUInt16BE(4); i++) {
    const p = 12 + i * 16, at = file.readUInt32BE(p + 8);
    t[file.toString('latin1', p, p + 4)] = file.subarray(at, at + file.readUInt32BE(p + 12));
  }
  return t;
}

test('a one-page document is a well-formed, small PDF with its metadata', () => {
  const pdf = renderDocument(doc());
  assert.ok(Buffer.isBuffer(pdf));
  assert.equal(pdf.toString('latin1', 0, 8), '%PDF-1.7');
  assert.ok(pdf.length < 120 * 1024, `${pdf.length} bytes`);
  const { pages, latin, objects } = parse(pdf);
  assert.equal(pages.length, 1);
  assert.match(pages[0].dict, /\/MediaBox \[0 0 595\.28 841\.89\]/);
  const info = objects.get(3).dict;
  const utf16 = s => 'FEFF' + Buffer.from(s, 'utf16le').swap16().toString('hex').toUpperCase();
  for (const key of ['Title', 'Author', 'Creator', 'Producer']) assert.match(info, new RegExp(`/${key} <`));
  assert.ok(info.includes(utf16('Günün Menüsü')));
  assert.ok(info.includes(utf16('Max, AI coach')));
  assert.equal(info.split(utf16('gmygym')).length, 3, 'Creator and Producer');
  for (const banned of ['/JavaScript', '/JS', '/OpenAction', '/AA', '/URI', '/Launch', '/XObject', '/Image']) {
    assert.ok(!latin.includes(banned), banned);
  }
});

test('Turkish, European, Greek and Cyrillic text copies out exactly', () => {
  const samples = ['şŞğĞİıçÇöÖüÜ', 'àéîõüßøåæœ łńźżąęčřžůő', 'Καλημέρα Ελλάδα ώ', 'Доброе утро, Ёжик щи'];
  const { text } = parse(renderDocument(doc({ blocks: samples.map(s => ({ type: 'text', text: s })) })));
  for (const s of samples) assert.ok(text[0].includes(s), s);
});

test('decomposed accents are composed, and invisible or bidi controls are dropped', () => {
  const { text } = parse(renderDocument(doc({ blocks: [{ type: 'text', text: 'S\u0327is\u0327li \u202eabc\u202c so\u00adft zero\u200bwidth' }] })));
  assert.ok(text[0].includes('Şişli abc soft zerowidth'));
});

test('the subset fonts are valid: closed composites, matching widths, only what is used', () => {
  // ş İ ö and friends are composites in DejaVu: their pieces must come along
  const { fonts } = parse(renderDocument(doc({ blocks: [{ type: 'text', text: 'şŞİğĞöÖüÜçÇéàÅ Ёё ώ' }] })));
  for (const font of fonts) {
    const t = sfntTables(font.file);
    for (const need of ['glyf', 'head', 'hhea', 'hmtx', 'loca', 'maxp']) assert.ok(t[need], need);
    const n = t.maxp.readUInt16BE(4);
    assert.ok(n < 200, `${n} glyphs`);
    assert.equal(t.hhea.readUInt16BE(34), n);
    assert.equal(t.hmtx.length, n * 4);
    assert.equal(t.loca.length, (n + 1) * 4);
    assert.equal(font.widths.length, n, '/W covers every glyph');
    const upem = t.head.readUInt16BE(18);
    let composites = 0;
    for (let g = 0; g < n; g++) {
      assert.equal(font.widths[g], Math.round(t.hmtx.readUInt16BE(g * 4) * 1000 / upem), `width of glyph ${g}`);
      const a = t.loca.readUInt32BE(g * 4), b = t.loca.readUInt32BE((g + 1) * 4);
      if (b <= a || t.glyf.readInt16BE(a) >= 0) continue;
      composites++;
      let p = a + 10, flags;
      do {
        flags = t.glyf.readUInt16BE(p);
        assert.ok(t.glyf.readUInt16BE(p + 2) < n, 'a component is in the subset');
        assert.equal(flags & 0x100, 0, 'no instructions left');
        p += 4 + (flags & 1 ? 4 : 2) + (flags & 8 ? 2 : flags & 0x40 ? 4 : flags & 0x80 ? 8 : 0);
      } while (flags & 0x20);
    }
    if (font === fonts[0]) assert.ok(composites > 0, 'the sample does exercise composites');
  }
});

test('every page carries the brand, the disclosure, the company line and its number', () => {
  const rows = Array.from({ length: 120 }, (_, i) => [`Gün ${i + 1}`, 'Squat', '4 × 8', '90 sn']);
  const { runs, text, latin } = parse(renderDocument(doc({ blocks: [{ type: 'table', columns: ['Gün', 'Hareket', 'Set', 'Dinlenme'], rows }] })));
  assert.ok(runs.length >= 3);
  runs.forEach((page, i) => {
    assert.ok(text[i].includes('gmygym\n') || text[i].startsWith('gmygym'), 'the word');
    assert.ok(text[i].includes(base.disclosure), 'the disclosure');
    assert.ok(text[i].includes('gmygym is a serviggo product'));
    assert.ok(text[i].includes(`Sayfa ${i + 1} / ${runs.length}`));
  });
  assert.equal(parse(renderDocument(doc())).pages.length, 1);
  assert.ok(latin.length > 0);
});

test('the mark is the brand file\'s geometry, in cobalt and coral', () => {
  const { objects, pages } = parse(renderDocument(doc()));
  const content = objects.get(Number(pages[0].dict.match(/\/Contents (\d+) 0 R/)[1])).data.toString('latin1');
  assert.ok(content.includes('31 45 m 25 33 26 19 42 19 c 54 19 l 70 19 71 33 65 45 c'), 'the handle');
  assert.ok(content.includes('-26 0 m 12.4 0 l -23.07 -12 l h'), 'the lower wedge');
  assert.ok(content.includes('26 0 m -12.4 0 l 23.07 12 l h'), 'the upper wedge');
  assert.ok(content.includes('0.184 0.294 1 rg'), 'cobalt #2f4bff');
  assert.ok(content.includes('1 0.416 0.322 RG'), 'coral #ff6a52');
});

test('an AI document says so near the title; a person\'s does not', () => {
  const ai = parse(renderDocument(doc({ labels: {} })));
  assert.ok(ai.text[0].includes('AI-generated'));
  const titleY = ai.runs[0].find(r => r.text === base.title).y;
  const badgeY = ai.runs[0].find(r => r.text === 'AI-generated').y;
  assert.ok(badgeY > titleY && badgeY - titleY < 50, 'just above the title');
  assert.ok(parse(renderDocument(doc())).text[0].includes('Yapay zekâ ile üretildi'), 'a translated badge');
  const human = parse(renderDocument(doc({ kind: 'human', author: 'Jane Doe, Dietitian', labels: { ai: 'AI-generated' } })));
  assert.ok(!human.text[0].includes('AI-generated'));
  assert.ok(human.text[0].includes('Jane Doe, Dietitian'));
});

test('long text wraps and breaks across pages, and nothing leaves the margins', () => {
  const long = 'Antrenman sonrası protein alımı kas onarımını destekler ve toparlanmayı hızlandırır. '.repeat(90);
  const noSpaces = 'Çok'.repeat(400);
  const pdf = renderDocument(doc({
    blocks: [
      { type: 'heading', text: 'Uzun bölüm ' + 'başlık '.repeat(30) },
      { type: 'text', text: long },
      { type: 'note', text: long },
      { type: 'list', items: [long.slice(0, 900), noSpaces] },
      { type: 'table', columns: ['A', 'B', 'C'], rows: [[noSpaces, long.slice(0, 500), 'x'], ['1', '2', '3']] },
    ],
  }));
  const { runs, text } = parse(pdf);
  assert.ok(runs.length > 2);
  for (const page of runs) {
    for (const r of page) {
      assert.ok(r.x >= MARGIN - 0.01, `left edge of "${r.text.slice(0, 20)}"`);
      assert.ok(r.x + r.width <= PAGE_W - MARGIN + 0.05, `right edge of "${r.text.slice(0, 20)}": ${r.x + r.width}`);
      assert.ok(r.y > 20 && r.y < 842, 'on the page');
    }
  }
  const body = runs.flat().map(r => r.text).join('');
  assert.ok(body.includes('Çok'.repeat(10)), 'a long word is cut, not lost');
  assert.ok(text.length > 2);
});

test('table rows stay whole, the header repeats, and a very tall row is split', () => {
  const rows = Array.from({ length: 150 }, (_, i) => [`S${i + 1}`, 'Bench press with a controlled tempo and a long description '.repeat(2), '4 × 10']);
  const { runs } = parse(renderDocument(doc({ blocks: [{ type: 'table', columns: ['Set', 'Exercise detail', 'Volume'], rows }] })));
  assert.ok(runs.length > 2);
  for (const page of runs) assert.ok(page.some(r => r.text === 'Exercise detail'), 'the header row is on every page');
  const seen = runs.flat().filter(r => /^S\d+$/.test(r.text)).map(r => r.text);
  assert.equal(seen.length, 150, 'each row appears once');
  assert.equal(new Set(seen).size, 150);

  const tall = 'A very tall cell keeps going and going. '.repeat(600);
  const split = parse(renderDocument(doc({ blocks: [{ type: 'table', columns: ['Note', 'Other'], rows: [[tall, 'x'], ['next', 'y']] }] })));
  assert.ok(split.runs.length >= 2, 'a row taller than a page continues');
  for (const page of split.runs) assert.ok(page.some(r => r.text === 'Note'));
  assert.ok(split.runs.flat().some(r => r.text === 'next'));
});

test('a heading is not stranded at the bottom of a page', () => {
  const filler = Array.from({ length: 49 }, (_, i) => ({ type: 'text', text: `Satır ${i}` }));
  for (let extra = 0; extra < 8; extra++) {
    const blocks = [...filler, ...Array.from({ length: extra }, () => ({ type: 'text', text: 'ek' })),
      { type: 'heading', text: 'Başlık' }, { type: 'table', columns: ['A'], rows: [['1']] }];
    const { runs } = parse(renderDocument(doc({ blocks })));
    const page = runs.find(p => p.some(r => r.text === 'Başlık'));
    assert.ok(page.some(r => r.text === 'A'), 'the heading and the table it heads share a page');
  }
});

test('unsupportedText flags what would print wrong, and passes what prints right', () => {
  const flags = (text, expected) => assert.deepEqual(unsupportedText(doc({ blocks: [{ type: 'text', text }] })), expected, text);
  flags('şğİıçöü Καλημέρα Привет ÀÉß 12:30 – “ok” • 90 kg', []);
  // these have glyphs in DejaVu, and still can't be set correctly without shaping or RTL
  flags('م', ['م']);
  flags('ש', ['ש']);
  flags('\u07ca', ['\u07ca']);
  flags('ກ', ['ກ']);
  flags('٣', ['٣']);
  flags('\ufefb', ['\ufefb']);
  for (const c of ['ह', 'ব', 'ก', '漢', 'あ', 'カ', '한']) flags(c, [c]);
  flags('💪', ['💪']);
  flags('a\u0304x\u0323', ['\u0323']);   // ā composes; x with a dot below can't
  flags('\uD83D', ['\ufffd']);
  flags('\ufffd', ['\ufffd']);
  flags('\ue000', ['\ue000']);
  assert.deepEqual(unsupportedText(doc({ blocks: [{ type: 'text', text: 'شش ش' }] })), ['ش'], 'distinct');
  assert.deepEqual(unsupportedText(doc({ blocks: [{ type: 'table', columns: ['ע'], rows: [['ก']] }] })).sort(), ['ก', 'ע'].sort());
  assert.deepEqual(unsupportedText(doc({ title: '東京', blocks: [] })).sort(), ['京', '東'].sort());
  assert.deepEqual(unsupportedText(doc({ kind: 'human', labels: { ai: '東' } })), [], 'a badge that is not printed');
  assert.deepEqual(unsupportedText(null), []);
});

test('renderDocument refuses text it can\'t print, with a clear code', () => {
  for (const text of ['مرحبا', 'שלום', 'नमस्ते', 'বাংলা', 'สวัสดี', '你好', '안녕']) {
    assert.throws(() => renderDocument(doc({ blocks: [{ type: 'list', items: [text] }] })), e => {
      assert.equal(e.code, 'unsupported-text');
      assert.ok(e.chars.length > 0);
      assert.match(e.message, /U\+[0-9A-F]{4}/);
      return true;
    }, text);
  }
});

test('content cannot act as PDF syntax', () => {
  const evil = ') Tj ET /JavaScript << /S /JavaScript /JS (app.alert(1)) >> <FEFF> \\ ( endobj %%EOF stream';
  const pdf = renderDocument(doc({
    title: evil, author: evil, subtitle: evil,
    blocks: [{ type: 'text', text: evil }, { type: 'table', columns: [evil.slice(0, 100)], rows: [[evil]] }],
  }));
  const { latin, text, objects } = parse(pdf);
  assert.ok(!latin.includes('JavaScript'));
  assert.ok(!latin.includes('app.alert'));
  assert.ok(text.join(' ').replace(/\n/g, ' ').includes('/JavaScript'), 'it is still there as text');
  assert.equal(objects.get(1).dict.includes('OpenAction'), false);
});

test('sizes are bounded, and a bad document is refused clearly', () => {
  const code = (over, expected) => assert.throws(() => renderDocument(doc(over)), e => e.code === expected, expected);
  code({ blocks: Array.from({ length: 201 }, () => ({ type: 'text', text: 'x' })) }, 'document-too-large');
  code({ blocks: [{ type: 'text', text: 'x'.repeat(200_001) }] }, 'document-too-large');
  code({ title: 'x'.repeat(201) }, 'document-too-large');
  code({ blocks: [{ type: 'table', columns: Array(13).fill('c'), rows: [] }] }, 'document-too-large');
  code({ blocks: [{ type: 'table', columns: ['c'], rows: Array(1001).fill(['x']) }] }, 'document-too-large');
  const words = 'kelime '.repeat(25_000);
  code({ blocks: [{ type: 'text', text: words }] }, 'document-too-large');   // more than 40 pages

  code({ kind: 'robot' }, 'invalid-document');
  code({ title: '  ' }, 'invalid-document');
  code({ disclosure: '' }, 'invalid-document');
  code({ blocks: 'nope' }, 'invalid-document');
  code({ blocks: [{ type: 'image', text: 'x' }] }, 'invalid-document');
  code({ blocks: [{ type: 'text', text: { toString: () => 'x' } }] }, 'invalid-document');
  code({ blocks: [{ type: 'table', columns: ['a'], rows: [['1', '2']] }] }, 'invalid-document');
  assert.throws(() => renderDocument(null), e => e.code === 'invalid-document');
});

test('hostile sizes stay fast and inside the margins', () => {
  const started = Date.now();
  const spaces = 'a' + ' '.repeat(190_000) + 'b';
  assert.ok(parse(renderDocument(doc({ blocks: [{ type: 'text', text: spaces }] }))).pages.length >= 1);
  assert.ok(Date.now() - started < 5000, 'a long run of spaces is not quadratic');

  const wide = 'W'.repeat(60);
  const { runs } = parse(renderDocument(doc({ labels: { ai: wide, page: wide } })));
  const badge = runs[0].find(r => r.text === wide && r.y > 400);
  const number = runs[0].find(r => r.text === wide && r.y < 400);
  const company = runs[0].find(r => r.text === 'gmygym is a serviggo product');
  assert.ok(badge.x + badge.width <= PAGE_W - MARGIN + 0.05, 'the badge');
  assert.ok(number.x + number.width <= PAGE_W - MARGIN + 0.05, 'the page label');
  assert.ok(number.x >= company.x + company.width, 'the page label clears the company line');
});

test('short rows, numbers and an empty document still render', () => {
  const { text } = parse(renderDocument(doc({ blocks: [{ type: 'table', columns: ['A', 'B'], rows: [['1'], [2, 3.5]] }] })));
  assert.ok(text[0].includes('3.5'));
  assert.equal(parse(renderDocument(doc({ blocks: [] }))).pages.length, 1);
  assert.equal(parse(renderDocument(doc({ blocks: undefined, author: undefined, date: undefined, subtitle: undefined }))).pages.length, 1);
});
