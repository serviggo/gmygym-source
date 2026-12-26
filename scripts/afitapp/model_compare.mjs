#!/usr/bin/env node
// Has several models author the same few exercises, so they can be compared side by side in the
// interactive 3D viewer (compare_server.mjs). Each model works through its exercises one at a time;
// the models run at the same time.
//
//   node scripts/afitapp/model_compare.mjs --ids 0233,1718,1410 [--models deepseek,haiku,sonnet] [--tag compare]
//   node scripts/afitapp/model_compare.mjs --page-only        # rebuild the page from the results so far
//
// Results land in <generator>/out/<tag>/<model>/<name>.json (+ review sheets and the model's log),
// a summary per run in out/<tag>/results.json, and the page in out/<tag>/index.html.
import fs from 'node:fs'
import path from 'node:path'
import { spawn, execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const APP = path.resolve(HERE, '..', '..')
const GEN = path.resolve(process.env.ANIM_GENERATOR || path.join(APP, '..', '3dAnimationGenerator'))
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d }
const TAG = arg('tag', 'compare')
const OUT = path.join(GEN, 'out', TAG); fs.mkdirSync(OUT, { recursive: true })
const RESULTS = path.join(OUT, 'results.json')

const MODELS = {
  deepseek: { label: 'DeepSeek Flash', script: 'llm_author.mjs', env: { LLM_MODEL: 'deepseek-flash' }, prices: { input: 0.15, cached: 0.003, output: 0.6 } },
  haiku: { label: 'Claude Haiku 5.5', script: 'anthropic_author.mjs', env: { CLAUDE_MODEL: 'claude-haiku-5-5' } },
  haiku_legacy: { label: 'Claude Haiku 5.5 (old prompt layout)', script: 'anthropic_author.mjs', env: { CLAUDE_MODEL: 'claude-haiku-5-5', CLAUDE_CACHE: 'legacy' } },
  sonnet_legacy: { label: 'Claude Sonnet 5.5 (old prompt layout)', script: 'anthropic_author.mjs', env: { CLAUDE_MODEL: 'claude-sonnet-5-5', CLAUDE_CACHE: 'legacy' } },
  sonnet: { label: 'Claude Sonnet 5.5', script: 'anthropic_author.mjs', env: { CLAUDE_MODEL: 'claude-sonnet-5-5' } },
}

const manifest = JSON.parse(fs.readFileSync(path.join(GEN, 'catalogue', 'manifest.json'), 'utf8'))
const slug = s => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 48)
const jobOf = id => {
  const e = manifest.exercises.find(x => x.id === id)
  if (!e) throw new Error(`no exercise ${id} in the manifest`)
  return { id, exercise: e.name, name: `${slug(e.name)}_${id}`, title: `${e.name} (equipment: ${e.equipment}; body part: ${e.bodyPart}; target: ${e.target})` }
}
const readResults = () => (fs.existsSync(RESULTS) ? JSON.parse(fs.readFileSync(RESULTS, 'utf8')) : [])
const say = s => console.log(`${new Date().toISOString().slice(11, 19)} ${s}`)

function validate(file) {
  const one = body => {
    let o
    try { o = execFileSync('node', ['bin/anim.js', 'validate', file, ...(body ? ['--body', body] : [])], { cwd: GEN, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }) }
    catch (e) { o = (e.stdout || '') + (e.stderr || '') }
    const lines = o.trim().split('\n'); return (lines.find(l => /^(valid|invalid)/i.test(l.trim())) || lines[0]).trim().slice(0, 120)
  }
  return { male: one(null), female: one('{"sex":"female"}') }
}

function runOne(key, job) {
  const m = MODELS[key], tag = `${TAG}/${key}`, t0 = Date.now()
  return new Promise(resolve => {
    const child = spawn('node', [path.join(HERE, m.script), '--id', job.id, '--name', job.name, '--title', job.title, '--tag', tag, '--max-steps', '80'],
      { cwd: APP, env: { ...process.env, ANIM_GENERATOR: GEN, ...m.env }, stdio: ['ignore', 'pipe', 'pipe'] })
    let out = '', err = ''
    child.stdout.on('data', d => { out += d }); child.stderr.on('data', d => { err = (err + d).slice(-20000) })
    child.on('close', code => {
      let s = null; try { s = JSON.parse(out.split('\n')[0]) } catch { /* died before its summary */ }
      if (s && s.cost_usd == null && m.prices) s.cost_usd = +(((s.prompt_tokens - s.cache_hit) * m.prices.input + s.cache_hit * m.prices.cached + s.completion_tokens * m.prices.output) / 1e6).toFixed(5)
      const file = `out/${tag}/${job.name}.json`
      const row = { ...(s || { error: err.trim().split('\n').slice(-15).join('\n') || 'no output' }), served_model: s?.model,
        model: key, label: m.label, ...job, file, minutes: +((Date.now() - t0) / 60000).toFixed(1), exit: code,
        report: (out.split('--- model report ---\n')[1] || '').trim().slice(0, 4000),
        valid: fs.existsSync(path.join(GEN, file)) ? validate(file) : null, at: new Date().toISOString() }
      const all = readResults().filter(r => !(r.model === key && r.id === job.id)); all.push(row)
      fs.writeFileSync(RESULTS, JSON.stringify(all, null, 1))
      resolve(row)
    })
  })
}

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
function buildPage() {
  const rows = readResults(), ids = [...new Set(rows.map(r => r.id))], keys = Object.keys(MODELS).filter(k => rows.some(r => r.model === k))
  const total = k => rows.filter(r => r.model === k).reduce((a, r) => a + (r.cost_usd || 0), 0)
  const cell = r => {
    if (!r) return '<td class="none">not run</td>'
    const ok = r.valid && /no warnings/.test(r.valid.male) && /no warnings/.test(r.valid.female)
    const view = r.valid ? `<iframe loading="lazy" data-src="/viewer/?src=${encodeURIComponent('/compare/' + r.file.replace(`out/${TAG}/`, ''))}&view=clothed"></iframe><button class="load">Load 3D</button>` : '<div class="nofile">no animation file</div>'
    return `<td><div class="v">${view}</div>
      <div class="st"><b class="${ok ? 'ok' : 'bad'}">${ok ? 'valid, no warnings' : r.valid ? 'warnings' : 'failed'}</b> · $${(r.cost_usd ?? 0).toFixed(3)} · ${r.minutes} min · ${r.check_rounds ?? '?'} checks · ${r.calls ?? '?'} calls</div>
      ${r.valid ? `<div class="sm">male: ${esc(r.valid.male)}<br>female: ${esc(r.valid.female)}</div>` : ''}
      ${r.error ? `<pre class="err">${esc(r.error)}</pre>` : ''}
      <details><summary>Model's report</summary><pre>${esc(r.report || '(none)')}</pre></details></td>`
  }
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Model comparison</title><style>
body{margin:0;padding:16px;background:#14161b;color:#e8e8ea;font:14px/1.4 system-ui,sans-serif}h1{font-size:20px;margin:0 0 4px}
table{border-collapse:collapse;width:100%;table-layout:fixed}th,td{border:1px solid #2a2e37;padding:8px;vertical-align:top}th{background:#1c1f26;text-align:left}
.v{position:relative;aspect-ratio:4/5;background:#22252c;border-radius:6px;overflow:hidden}.v iframe{width:100%;height:100%;border:0;display:none}
.load{position:absolute;inset:0;margin:auto;width:110px;height:40px;background:#ff8a4c;border:0;border-radius:6px;font-weight:600;cursor:pointer}
.ok{color:#5fd38d}.bad{color:#ff6b6b}.st{margin-top:6px}.sm{color:#8b8f99;font-size:12px}.nofile{padding:40px;text-align:center;color:#8b8f99}
pre{white-space:pre-wrap;font-size:12px;background:#1c1f26;padding:8px;border-radius:6px;max-height:300px;overflow:auto}.err{color:#ff6b6b}td.none{color:#8b8f99}
</style></head><body><h1>Same exercises, three models</h1>
<p>Each cell is the live 3D viewer: drag to orbit, scroll to zoom. Press "Load 3D" (a few at a time keeps the browser light). Cost is an estimate from token counts.</p>
<table><tr><th style="width:150px">Exercise</th>${keys.map(k => `<th>${esc(MODELS[k].label)}<br><span class="sm">total $${total(k).toFixed(3)}</span></th>`).join('')}</tr>
${ids.map(id => { const any = rows.find(r => r.id === id); return `<tr><td><b>${esc(any.exercise)}</b><br><span class="sm">#${id}</span></td>${keys.map(k => cell(rows.find(r => r.id === id && r.model === k))).join('')}</tr>` }).join('\n')}
</table><script>document.querySelectorAll('.load').forEach(b=>b.onclick=()=>{const f=b.previousElementSibling;f.src=f.dataset.src;f.style.display='block';b.remove()})</script></body></html>`
  fs.writeFileSync(path.join(OUT, 'index.html'), html)
}

if (process.argv.includes('--page-only')) { buildPage(); say(`page: ${path.join(OUT, 'index.html')}`); process.exit(0) }
const ids = String(arg('ids', '')).split(',').filter(Boolean), keys = String(arg('models', 'deepseek,haiku,sonnet')).split(',').filter(Boolean)
if (!ids.length || keys.some(k => !MODELS[k])) { console.error(`usage: model_compare.mjs --ids 0233,1718 [--models ${Object.keys(MODELS).join(',')}]`); process.exit(2) }
const jobs = ids.map(jobOf)
say(`${jobs.length} exercises x ${keys.length} models`)
await Promise.all(keys.map(async k => {
  for (const j of jobs) {
    say(`${k}: ${j.name} started`)
    const r = await runOne(k, j); buildPage()
    say(`${k}: ${j.name} ${r.error ? 'FAILED ' + String(r.error).split('\n').pop().slice(0, 100) : `done, ${r.check_rounds} checks, $${(r.cost_usd ?? 0).toFixed(3)}, male "${r.valid?.male}"`}`)
  }
}))
buildPage()
say(`all done: ${path.join(OUT, 'index.html')}`)
