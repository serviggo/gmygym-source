// The dietitian's week on paper (afitapp): one recipe, or the whole week (the days as cards,
// training days marked, the habits, the shopping list with boxes to tick, every recipe as a card),
// as a printShell page (lib/print-doc.js) in the brand's colours. The browser's print dialog or the
// phone's print sheet turns it into a PDF ("Save as PDF"), so no PDF library rides in the bundle.
//
// Block layout only (tables and inline blocks, no flex or grid): WebKit, the iPhone's print path,
// does not split flex or grid containers across pages cleanly (print-doc.js says why).
import { t } from './i18n-core.js'
import { esc, printShell } from './print-doc.js'
import { recipeDays } from './nutrition.js'

const DAY = () => [null, t('Monday'), t('Tuesday'), t('Wednesday'), t('Thursday'), t('Friday'), t('Saturday'), t('Sunday')]
const SLOT = () => ({ breakfast: t('Breakfast'), snack1: t('Snack'), lunch: t('Lunch'), snack2: t('Snack'), dinner: t('Dinner'), snack3: t('Snack before bed') })

export const PRINT_WARNING = () => t('Written by AI and checked only for the allergies you named. It can be wrong and is not medical advice. If you have a health condition, are pregnant or feel unwell, ask a doctor or a registered dietitian first.')

const CSS = `
  .hero { background: var(--brand); color: #fff; border-radius: 10pt; padding: 13pt 15pt 12pt; margin: 0 0 12pt; }
  .hero .k { font-size: 7.5pt; letter-spacing: .12em; text-transform: uppercase; opacity: .8; font-weight: 700; }
  .hero h2 { font-size: 16pt; line-height: 1.15; margin: 2pt 0 5pt; letter-spacing: -.01em; }
  .hero p { margin: 0 0 8pt; font-size: 9pt; line-height: 1.45; opacity: .92; }
  .pill { display: inline-block; padding: 2.5pt 7pt; margin: 0 4pt 3pt 0; border-radius: 9pt; font-size: 8pt; font-weight: 650; white-space: nowrap; }
  .hero .pill { background: rgba(255,255,255,.16); color: #fff; }
  .pill.kcal { background: var(--active-soft); color: var(--active); }
  .pill.p { background: var(--brand-soft); color: var(--brand); }
  .pill.c { background: #FFF3D6; color: #9A6400; }
  .pill.f { background: #E3F6EE; color: #12875A; }
  .warn { border-left: 3pt solid var(--active); background: var(--active-soft); border-radius: 4pt; padding: 6pt 9pt; font-size: 8pt; line-height: 1.4; margin: 0 0 14pt; color: var(--ink-2); }
  .h2 { font-size: 7.5pt; letter-spacing: .12em; text-transform: uppercase; color: var(--brand); font-weight: 800; margin: 16pt 0 7pt; }

  table.days { width: 100%; border-collapse: separate; border-spacing: 0 0; }
  table.days td { width: 50%; vertical-align: top; padding: 0 4pt 8pt 0; border: 0; }
  table.days td + td { padding: 0 0 8pt 4pt; }
  .day { border: 1px solid var(--rule); border-radius: 8pt; padding: 8pt 9pt 6pt; }
  .day-h { font-weight: 750; font-size: 10pt; color: var(--ink-deep); margin-bottom: 4pt; }
  .day-h .tag { float: right; font-size: 7pt; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; color: var(--active); background: var(--active-soft); border-radius: 6pt; padding: 1.5pt 5pt; }
  .day-h .tag.rest { color: var(--muted); background: var(--tint); }
  .meal { padding: 3pt 0; border-top: 1px solid var(--rule-soft); font-size: 8.5pt; }
  .meal:first-of-type { border-top: 0; }
  .meal .s { display: block; font-size: 6.5pt; letter-spacing: .1em; text-transform: uppercase; color: var(--faint); font-weight: 700; }
  .meal .n { font-weight: 600; color: var(--ink); }
  .meal .e { float: right; color: var(--muted); font-size: 8pt; }
  .day-t { margin-top: 4pt; padding-top: 4pt; border-top: 1px solid var(--rule); font-size: 8pt; color: var(--muted); text-align: right; }
  .day-t b { color: var(--ink); }

  ol.habits { margin: 0; padding: 0; list-style: none; counter-reset: h; }
  ol.habits li { counter-increment: h; position: relative; padding: 0 0 6pt 20pt; font-size: 9pt; line-height: 1.4; }
  ol.habits li::before { content: counter(h); position: absolute; left: 0; top: 0; width: 13pt; height: 13pt; border-radius: 50%; background: var(--active); color: #fff; font-size: 7.5pt; font-weight: 800; text-align: center; line-height: 13pt; }
  ol.habits li b { color: var(--ink-deep); }

  ul.shop { columns: 3; column-gap: 14pt; margin: 0; padding: 0; list-style: none; font-size: 8.5pt; }
  ul.shop li { break-inside: avoid; padding: 2pt 0 2pt 13pt; position: relative; }
  ul.shop li::before, ul.ing li::before { content: ""; position: absolute; left: 0; top: 3.5pt; width: 7pt; height: 7pt; border: 1px solid var(--faint); border-radius: 2pt; }
  ul.shop .q, ul.ing .q { color: var(--muted); }

  .rc { border: 1px solid var(--rule); border-radius: 9pt; padding: 10pt 12pt 9pt; margin: 0 0 10pt; }
  .rc h3 { font-size: 12pt; margin: 0 0 2pt; color: var(--ink-deep); letter-spacing: -.005em; }
  .rc .m { color: var(--muted); font-size: 8pt; margin: 0 0 6pt; }
  .rc .cols { columns: 2; column-gap: 16pt; margin: 6pt 0 2pt; }
  ul.ing { margin: 0; padding: 0; list-style: none; font-size: 8.5pt; }
  ul.ing li { break-inside: avoid; padding: 1.5pt 0 1.5pt 13pt; position: relative; }
  ol.steps { margin: 6pt 0 0; padding: 0; list-style: none; counter-reset: s; }
  ol.steps li { counter-increment: s; position: relative; padding: 0 0 5pt 19pt; font-size: 8.5pt; line-height: 1.45; }
  ol.steps li::before { content: counter(s); position: absolute; left: 0; top: .5pt; width: 12pt; height: 12pt; border-radius: 50%; background: var(--brand-soft); color: var(--brand); font-size: 7pt; font-weight: 800; text-align: center; line-height: 12pt; }
`

const pills = r => `<span class="pill kcal">${esc(t('{0} kcal', r.kcal))}</span><span class="pill p">${esc(t('protein {0} g', r.protein))}</span><span class="pill c">${esc(t('carbs {0} g', r.carbs))}</span><span class="pill f">${esc(t('fat {0} g', r.fat))}</span>`

/** One recipe, as a card of a printout. */
export function recipeBlock(r, plan = null) {
  const days = plan ? recipeDays(plan, r.id) : []
  const when = days.length >= 7 ? t('On the menu every day') : days.length ? t('On the menu on {0}', days.map(d => DAY()[d]).join(', ')) : ''
  return `<section class="rc keep">
    <h3>${esc(r.name)}</h3>
    <p class="m">${esc([r.minutes ? t('{0} min', r.minutes) : '', when].filter(Boolean).join(' · '))}</p>
    <div>${pills(r)}</div>
    <div class="cols"><ul class="ing">${(r.ingredients || []).map(i => `<li>${esc(i.item)}${i.qty ? ` <span class="q">${esc(i.qty)}</span>` : ''}</li>`).join('')}</ul></div>
    <ol class="steps">${(r.steps || []).map(s => `<li>${esc(s)}</li>`).join('')}</ol>
  </section>`
}

/** One recipe on its own page. */
export function recipePrintHtml(r, { owner = '', date } = {}) {
  return printShell({ title: r.name, kicker: t('Recipe'), facts: [r.minutes ? t('{0} min', r.minutes) : '', t('{0} kcal', r.kcal)], owner, date, css: CSS,
    body: `<div class="warn keep">${esc(PRINT_WARNING())}</div>${recipeBlock(r)}` })
}

/**
 * The whole week. `training` (optional) maps a day number (1 = Monday) to the names of the
 * routines trained that day, so the menu shows which days are training days.
 */
export function weekPrintHtml(plan, { owner = '', date, targets = null, training = null, water = null } = {}) {
  const waterText = targets ? t('water {0}', water || t('{0} l', (targets.waterMl / 1000).toFixed(1))) : ''
  const byId = new Map((plan.recipes || []).map(r => [r.id, r]))
  const dayCard = d => {
    const names = training ? (training[d.day] || []) : null
    const tag = names == null ? '' : names.length ? `<span class="tag">${esc(t('Training day'))}</span>` : `<span class="tag rest">${esc(t('Rest day'))}</span>`
    const meals = (d.meals || []).map(m => {
      const r = byId.get(m.recipe)
      if (!r) return ''
      const kcal = Math.round(r.kcal * (m.servings || 1))
      return `<div class="meal"><span class="s">${esc(SLOT()[m.slot] || m.slot)}</span><span class="e">${esc(t('{0} kcal', kcal))}</span><span class="n">${esc(r.name)}${m.servings && m.servings !== 1 ? ' ×' + esc(m.servings) : ''}</span></div>`
    }).join('')
    const total = targets ? `${esc(t('{0} kcal', d.kcal))} <span>/ ${esc(t('{0} kcal', targets.kcal))}</span>` : esc(t('{0} kcal', d.kcal))
    return `<div class="day keep"><div class="day-h">${tag}${esc(DAY()[d.day])}</div>${meals}<div class="day-t"><b>${total}</b></div></div>`
  }
  const days = plan.days || []
  const rows = []
  for (let i = 0; i < days.length; i += 2) rows.push(`<tr><td>${dayCard(days[i])}</td><td>${days[i + 1] ? dayCard(days[i + 1]) : ''}</td></tr>`)
  const hero = `<div class="hero keep">
    <div class="k">${esc(t('Week of meals'))}</div>
    <h2>${esc(plan.name || t('Your week of meals'))}</h2>
    ${plan.summary ? `<p>${esc(plan.summary)}</p>` : ''}
    ${targets ? `<span class="pill">${esc(t('{0} kcal a day', targets.kcal))}</span><span class="pill">${esc(t('protein {0} g', targets.protein))}</span><span class="pill">${esc(waterText)}</span>` : ''}
  </div>`
  const habits = (plan.habits || []).length ? `<div class="keep"><div class="h2">${esc(t('Daily habits'))}</div><ol class="habits">${plan.habits.map(h => `<li><b>${esc(h.title)}</b>${h.why ? ' ' + esc(h.why) : ''}</li>`).join('')}</ol></div>` : ''
  const shop = (plan.shopping || []).length ? `<div class="h2">${esc(t('Shopping list'))}</div><ul class="shop">${plan.shopping.map(i => `<li>${esc(i.item)}${i.qty ? ` <span class="q">${esc(i.qty)}</span>` : ''}</li>`).join('')}</ul>` : ''
  return printShell({
    title: plan.name || t('Your week of meals'), kicker: t('Week of meals'), owner, date, css: CSS,
    facts: targets ? [t('{0} kcal a day', targets.kcal), t('protein {0} g', targets.protein), waterText] : [],
    body: `${hero}<div class="warn keep">${esc(PRINT_WARNING())}</div>
      <div class="h2">${esc(t('The week'))}</div>
      <table class="days"><tbody>${rows.join('')}</tbody></table>
      ${habits}${shop}
      <div class="h2">${esc(t('Recipes'))}</div>
      ${(plan.recipes || []).map(r => recipeBlock(r, plan)).join('')}`
  })
}
