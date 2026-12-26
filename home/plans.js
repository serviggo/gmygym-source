// The plans on sale, from the database (GET /api/billing/plans, api/billing/routes.js), between the
// feature grid and the closing call to action. Nothing shows unless the server answers with at
// least two plans: a server without billing answers 404, one without Stripe only has Free. The
// plan names are the cockpit's own; every other word is below, in the home page's 20 languages.
// Runs after home.js, which has set <html lang>.
(function () {
  var W = {
    en: { pTitle: 'Plans', pSub: 'Start free and upgrade when you want more. Cancel any time.', pMonth: '{0} a month', pYear: '{0} a year', pOrYear: 'or {0} a year', pTrial: '{0} days free', pAll: 'Workouts, progress and the 3D body', pGyms: 'Gyms: up to {0}', pGymsAll: 'Unlimited gyms', pAi: 'AI coach', pAiCredits: 'AI coach, {0} credits a month', pGo: 'Choose {0}' },
    de: { pTitle: 'Tarife', pSub: 'Starte kostenlos und wechsle, wenn du mehr willst. Jederzeit kündbar.', pMonth: '{0} im Monat', pYear: '{0} im Jahr', pOrYear: 'oder {0} im Jahr', pTrial: 'Gratis testen: {0} Tage', pAll: 'Workouts, Fortschritt und der 3D-Körper', pGyms: 'Gyms: bis zu {0}', pGymsAll: 'Unbegrenzt viele Gyms', pAi: 'KI-Coach', pAiCredits: 'KI-Coach, {0} Credits im Monat', pGo: '{0} wählen' },
    es: { pTitle: 'Planes', pSub: 'Empieza gratis y cambia cuando quieras más. Cancela cuando quieras.', pMonth: '{0} al mes', pYear: '{0} al año', pOrYear: 'o {0} al año', pTrial: 'Prueba gratis: {0} días', pAll: 'Entrenamientos, progreso y el cuerpo en 3D', pGyms: 'Gimnasios: hasta {0}', pGymsAll: 'Gimnasios sin límite', pAi: 'Coach con IA', pAiCredits: 'Coach con IA, {0} créditos al mes', pGo: 'Elegir {0}' },
    fr: { pTitle: 'Formules', pSub: 'Commence gratuitement et passe à plus quand tu veux. Sans engagement.', pMonth: '{0} par mois', pYear: '{0} par an', pOrYear: 'ou {0} par an', pTrial: 'Essai gratuit : {0} jours', pAll: 'Séances, progrès et le corps en 3D', pGyms: 'Salles : jusqu’à {0}', pGymsAll: 'Salles illimitées', pAi: 'Coach IA', pAiCredits: 'Coach IA, {0} crédits par mois', pGo: 'Choisir {0}' },
    it: { pTitle: 'Piani', pSub: 'Inizia gratis e passa a di più quando vuoi. Disdici quando vuoi.', pMonth: '{0} al mese', pYear: '{0} all’anno', pOrYear: 'oppure {0} all’anno', pTrial: 'Prova gratuita: {0} giorni', pAll: 'Allenamenti, progressi e il corpo in 3D', pGyms: 'Palestre: fino a {0}', pGymsAll: 'Palestre illimitate', pAi: 'Coach IA', pAiCredits: 'Coach IA, {0} crediti al mese', pGo: 'Scegli {0}' },
    pt: { pTitle: 'Planos', pSub: 'Começa grátis e muda quando quiseres mais. Cancela quando quiseres.', pMonth: '{0} por mês', pYear: '{0} por ano', pOrYear: 'ou {0} por ano', pTrial: 'Teste grátis: {0} dias', pAll: 'Treinos, progresso e o corpo em 3D', pGyms: 'Ginásios: até {0}', pGymsAll: 'Ginásios ilimitados', pAi: 'Coach de IA', pAiCredits: 'Coach de IA, {0} créditos por mês', pGo: 'Escolher {0}' },
    'pt-BR': { pTitle: 'Planos', pSub: 'Comece grátis e mude quando quiser mais. Cancele quando quiser.', pMonth: '{0} por mês', pYear: '{0} por ano', pOrYear: 'ou {0} por ano', pTrial: 'Teste grátis: {0} dias', pAll: 'Treinos, progresso e o corpo em 3D', pGyms: 'Academias: até {0}', pGymsAll: 'Academias ilimitadas', pAi: 'Coach de IA', pAiCredits: 'Coach de IA, {0} créditos por mês', pGo: 'Escolher {0}' },
    pl: { pTitle: 'Plany', pSub: 'Zacznij za darmo i przejdź wyżej, kiedy chcesz więcej. Zrezygnujesz w każdej chwili.', pMonth: '{0} miesięcznie', pYear: '{0} rocznie', pOrYear: 'albo {0} rocznie', pTrial: 'Okres próbny: {0} dni', pAll: 'Treningi, postępy i ciało w 3D', pGyms: 'Siłownie: do {0}', pGymsAll: 'Siłownie bez limitu', pAi: 'Trener AI', pAiCredits: 'Trener AI, kredyty na miesiąc: {0}', pGo: 'Wybierz {0}' },
    tr: { pTitle: 'Planlar', pSub: 'Ücretsiz başla, daha fazlasını istediğinde yükselt. İstediğin zaman iptal et.', pMonth: 'Aylık {0}', pYear: 'Yıllık {0}', pOrYear: 'ya da yıllık {0}', pTrial: 'Ücretsiz deneme: {0} gün', pAll: 'Antrenmanlar, gelişim ve 3D vücut', pGyms: 'Spor salonu: en fazla {0}', pGymsAll: 'Sınırsız spor salonu', pAi: 'Yapay zekâ koçu', pAiCredits: 'Yapay zekâ koçu, ayda {0} kredi', pGo: '{0} planını seç' },
    ru: { pTitle: 'Тарифы', pSub: 'Начните бесплатно и переходите на большее, когда захотите. Отменить можно в любой момент.', pMonth: '{0} в месяц', pYear: '{0} в год', pOrYear: 'или {0} в год', pTrial: 'Бесплатный период: {0} дн.', pAll: 'Тренировки, прогресс и тело в 3D', pGyms: 'Залы: до {0}', pGymsAll: 'Залы без ограничений', pAi: 'ИИ-тренер', pAiCredits: 'ИИ-тренер, кредитов в месяц: {0}', pGo: 'Выбрать {0}' },
    uk: { pTitle: 'Тарифи', pSub: 'Почніть безкоштовно й переходьте на більше, коли захочете. Скасувати можна будь-коли.', pMonth: '{0} на місяць', pYear: '{0} на рік', pOrYear: 'або {0} на рік', pTrial: 'Безкоштовний період: {0} дн.', pAll: 'Тренування, прогрес і тіло в 3D', pGyms: 'Зали: до {0}', pGymsAll: 'Зали без обмежень', pAi: 'ШІ-тренер', pAiCredits: 'ШІ-тренер, кредитів на місяць: {0}', pGo: 'Обрати {0}' },
    zh: { pTitle: '方案', pSub: '免费开始，想要更多时再升级。随时可以取消。', pMonth: '每月 {0}', pYear: '每年 {0}', pOrYear: '或每年 {0}', pTrial: '免费试用 {0} 天', pAll: '训练、进度和 3D 人体', pGyms: '健身房：最多 {0} 个', pGymsAll: '健身房数量不限', pAi: 'AI 教练', pAiCredits: 'AI 教练，每月 {0} 点额度', pGo: '选择 {0}' },
    'zh-TW': { pTitle: '方案', pSub: '免費開始，想要更多時再升級。隨時可以取消。', pMonth: '每月 {0}', pYear: '每年 {0}', pOrYear: '或每年 {0}', pTrial: '免費試用 {0} 天', pAll: '訓練、進度和 3D 人體', pGyms: '健身房：最多 {0} 個', pGymsAll: '健身房數量不限', pAi: 'AI 教練', pAiCredits: 'AI 教練，每月 {0} 點額度', pGo: '選擇 {0}' },
    ko: { pTitle: '요금제', pSub: '무료로 시작하고, 더 필요할 때 업그레이드하세요. 언제든 해지할 수 있어요.', pMonth: '월 {0}', pYear: '연 {0}', pOrYear: '또는 연 {0}', pTrial: '{0}일 무료 체험', pAll: '운동, 진행 상황, 3D 인체', pGyms: '헬스장: 최대 {0}개', pGymsAll: '헬스장 무제한', pAi: 'AI 코치', pAiCredits: 'AI 코치, 매월 {0} 크레딧', pGo: '{0} 선택' },
    hi: { pTitle: 'प्लान', pSub: 'मुफ़्त शुरू करें और ज़्यादा चाहिए तो अपग्रेड करें। कभी भी रद्द करें।', pMonth: '{0} प्रति माह', pYear: '{0} प्रति वर्ष', pOrYear: 'या {0} प्रति वर्ष', pTrial: 'मुफ़्त ट्रायल: {0} दिन', pAll: 'वर्कआउट, प्रगति और 3D शरीर', pGyms: 'जिम: {0} तक', pGymsAll: 'असीमित जिम', pAi: 'AI कोच', pAiCredits: 'AI कोच, हर महीने {0} क्रेडिट', pGo: '{0} चुनें' },
    bn: { pTitle: 'প্ল্যান', pSub: 'বিনামূল্যে শুরু করুন, আরও চাইলে আপগ্রেড করুন। যেকোনো সময় বাতিল করুন।', pMonth: 'মাসে {0}', pYear: 'বছরে {0}', pOrYear: 'অথবা বছরে {0}', pTrial: 'বিনামূল্যে ট্রায়াল: {0} দিন', pAll: 'ওয়ার্কআউট, অগ্রগতি আর 3D শরীর', pGyms: 'জিম: সর্বোচ্চ {0}টি', pGymsAll: 'সীমাহীন জিম', pAi: 'AI কোচ', pAiCredits: 'AI কোচ, মাসে {0} ক্রেডিট', pGo: '{0} বেছে নিন' },
    th: { pTitle: 'แพ็กเกจ', pSub: 'เริ่มฟรี แล้วอัปเกรดเมื่ออยากได้มากขึ้น ยกเลิกได้ทุกเมื่อ', pMonth: '{0} ต่อเดือน', pYear: '{0} ต่อปี', pOrYear: 'หรือ {0} ต่อปี', pTrial: 'ทดลองใช้ฟรี {0} วัน', pAll: 'การฝึก ความก้าวหน้า และร่างกาย 3D', pGyms: 'ยิม: สูงสุด {0} แห่ง', pGymsAll: 'ยิมไม่จำกัด', pAi: 'โค้ช AI', pAiCredits: 'โค้ช AI, {0} เครดิตต่อเดือน', pGo: 'เลือก {0}' },
    hu: { pTitle: 'Csomagok', pSub: 'Kezdd ingyen, és válts nagyobbra, amikor többet szeretnél. Bármikor lemondhatod.', pMonth: '{0} havonta', pYear: '{0} évente', pOrYear: 'vagy {0} évente', pTrial: 'Ingyenes próba: {0} nap', pAll: 'Edzések, fejlődés és a 3D test', pGyms: 'Edzőtermek: legfeljebb {0}', pGymsAll: 'Korlátlan edzőterem', pAi: 'MI-edző', pAiCredits: 'MI-edző, havi {0} kredit', pGo: 'Ezt választom: {0}' },
    sv: { pTitle: 'Abonnemang', pSub: 'Börja gratis och uppgradera när du vill ha mer. Säg upp när du vill.', pMonth: '{0} i månaden', pYear: '{0} om året', pOrYear: 'eller {0} om året', pTrial: 'Gratis provperiod: {0} dagar', pAll: 'Pass, framsteg och 3D-kroppen', pGyms: 'Gym: upp till {0}', pGymsAll: 'Obegränsat antal gym', pAi: 'AI-coach', pAiCredits: 'AI-coach, {0} krediter i månaden', pGo: 'Välj {0}' },
    ar: { pTitle: 'الخطط', pSub: 'ابدأ مجانًا وانتقل إلى المزيد متى أردت. يمكنك الإلغاء في أي وقت.', pMonth: '{0} شهريًا', pYear: '{0} سنويًا', pOrYear: 'أو {0} سنويًا', pTrial: 'تجربة مجانية (بالأيام): {0}', pAll: 'التمارين والتقدم والجسم ثلاثي الأبعاد', pGyms: 'الصالات الرياضية: حتى {0}', pGymsAll: 'صالات رياضية بلا حد', pAi: 'مدرب بالذكاء الاصطناعي', pAiCredits: 'مدرب بالذكاء الاصطناعي، الرصيد الشهري: {0}', pGo: 'اختر {0}' },
  }
  var lang = document.documentElement.lang || 'en'
  var T = W[lang] || W.en
  var tr = function (k) { return T[k] != null ? T[k] : W.en[k] }
  var home = (window.HOME_I18N && (window.HOME_I18N[lang] || window.HOME_I18N.en)) || {}
  var cta = document.querySelector('.after__cta')
  if (!cta || !window.fetch) return

  function money(minor, currency) {
    var v = (Number(minor) || 0) / 100
    try {
      return new Intl.NumberFormat(lang, { style: 'currency', currency: String(currency || 'USD').toUpperCase(), minimumFractionDigits: v % 1 ? 2 : 0 }).format(v)
    } catch (e) { return v.toFixed(2) + ' ' + currency }
  }
  function count(n) { try { return new Intl.NumberFormat(lang).format(n) } catch (e) { return String(n) } }
  function el(tag, cls, text) {
    var n = document.createElement(tag)
    if (cls) n.className = cls
    if (text != null) n.textContent = text
    return n
  }
  // "{0} a month" with the amount in bold. Built from text nodes: nothing from the server is HTML.
  function phrase(tag, cls, key, value) {
    var n = el(tag, cls), parts = tr(key).split('{0}')
    n.appendChild(document.createTextNode(parts[0]))
    n.appendChild(el('b', null, value))
    n.appendChild(document.createTextNode(parts.slice(1).join('{0}')))
    return n
  }

  function card(p, currency) {
    var paid = p.prices.length > 0
    var month = p.prices.filter(function (x) { return x.interval === 'month' })[0]
    var year = p.prices.filter(function (x) { return x.interval === 'year' })[0]
    var li = el('li', 'plan' + (paid ? ' plan--paid' : ''))
    li.appendChild(el('h3', 'plan__name', p.name))
    if (month) li.appendChild(phrase('p', 'plan__price', 'pMonth', money(month.amount, month.currency)))
    else if (year) li.appendChild(phrase('p', 'plan__price', 'pYear', money(year.amount, year.currency)))
    else li.appendChild(phrase('p', 'plan__price', 'pMonth', money(0, currency)))
    if (month && year) li.appendChild(el('p', 'plan__alt', tr('pOrYear').replace('{0}', money(year.amount, year.currency))))
    var trial = (month || year || {}).trialDays
    if (trial > 0) li.appendChild(el('p', 'plan__trial', tr('pTrial').replace('{0}', count(trial))))
    var has = el('ul', 'plan__has')
    var line = function (t) { has.appendChild(el('li', null, t)) }
    line(tr('pAll'))
    line(p.gyms == null ? tr('pGymsAll') : tr('pGyms').replace('{0}', count(p.gyms)))
    if (p.ai) line(p.credits > 0 ? tr('pAiCredits').replace('{0}', count(p.credits)) : tr('pAi'))
    li.appendChild(has)
    // Paying needs an account: sign in, then the app's Membership page.
    var go = el('a', 'btn ' + (paid ? 'btn--primary' : 'btn--ghost'), paid ? tr('pGo').replace('{0}', p.name) : (home.start || 'Get started free'))
    go.href = paid ? '/?app#/membership' : '/?signin'
    li.appendChild(go)
    return li
  }

  function render(plans) {
    var currency = (plans.filter(function (p) { return p.prices.length })[0] || { prices: [{ currency: 'USD' }] }).prices[0].currency
    var box = el('section', 'plans')
    box.id = 'plans'
    box.setAttribute('aria-labelledby', 'plans-title')
    var h = el('h2', 'after__title', tr('pTitle')); h.id = 'plans-title'
    box.appendChild(h)
    box.appendChild(el('p', 'after__sub', tr('pSub')))
    var list = el('ul', 'plans__list')
    plans.forEach(function (p) { list.appendChild(card(p, currency)) })
    box.appendChild(list)
    cta.parentNode.insertBefore(box, cta)
  }

  fetch('/api/billing/plans', { credentials: 'same-origin', headers: { accept: 'application/json' } })
    .then(function (r) { return r.ok ? r.json() : null })
    .then(function (d) { if (d && d.plans && d.plans.length > 1) render(d.plans) })
    .catch(function () {})
})()
