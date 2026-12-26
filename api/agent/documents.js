// A PDF a coach makes for the person: a menu of the day, a week of meals, a training plan. The
// layout, the branding and the AI notice are fixed here (pdf.js); the model only supplies content.
const TEXT = {
  en: ['Created by your AI coach. AI can be wrong and this is not medical advice.', 'AI-generated', 'Page {0} of {1}', 'AI coach'],
  tr: ['Yapay zekâ koçun tarafından hazırlandı. Yapay zekâ hata yapabilir, bu bir tıbbi tavsiye değildir.', 'Yapay zekâ üretimi', 'Sayfa {0} / {1}', 'yapay zekâ koçu'],
  de: ['Von deinem KI-Coach erstellt. KI kann sich irren, dies ist kein medizinischer Rat.', 'KI-generiert', 'Seite {0} von {1}', 'KI-Coach'],
  es: ['Creado por tu entrenador de IA. La IA puede equivocarse y esto no es consejo médico.', 'Generado por IA', 'Página {0} de {1}', 'entrenador de IA'],
  fr: ['Créé par votre coach IA. L’IA peut se tromper et ceci n’est pas un avis médical.', 'Généré par IA', 'Page {0} sur {1}', 'coach IA'],
  it: ['Creato dal tuo coach IA. L’IA può sbagliare e questo non è un parere medico.', 'Generato da IA', 'Pagina {0} di {1}', 'coach IA'],
  pt: ['Criado pelo teu treinador de IA. A IA pode errar e isto não é aconselhamento médico.', 'Gerado por IA', 'Página {0} de {1}', 'treinador de IA'],
  'pt-BR': ['Criado pelo seu treinador de IA. A IA pode errar e isto não é orientação médica.', 'Gerado por IA', 'Página {0} de {1}', 'treinador de IA'],
  pl: ['Utworzone przez Twojego trenera AI. AI może się mylić, to nie jest porada medyczna.', 'Wygenerowano przez AI', 'Strona {0} z {1}', 'trener AI'],
  ru: ['Создано вашим ИИ-тренером. ИИ может ошибаться, это не медицинская рекомендация.', 'Создано ИИ', 'Страница {0} из {1}', 'ИИ-тренер'],
  uk: ['Створено вашим ШІ-тренером. ШІ може помилятися, це не медична порада.', 'Створено ШІ', 'Сторінка {0} з {1}', 'ШІ-тренер'],
  sv: ['Skapat av din AI-coach. AI kan ha fel och detta är inte medicinsk rådgivning.', 'AI-genererat', 'Sida {0} av {1}', 'AI-coach'],
  hu: ['Az AI-edződ készítette. Az AI tévedhet, ez nem orvosi tanács.', 'AI által készítve', '{0}. oldal / {1}', 'AI-edző'],
};
const textFor = lang => TEXT[lang] || TEXT[String(lang || '').split('-')[0]] || TEXT.en;
// Emoji are common in a coach's words and the PDF fonts have none: they are left out, never a blank box.
const str = (v, max) => String(v ?? '').replace(/[\u0000\u200d\ufe0e\ufe0f]|\p{Extended_Pictographic}|\p{Emoji_Modifier}/gu, '').replace(/[ \t]{2,}/g, ' ').trim().slice(0, max);
const list = v => (Array.isArray(v) ? v : []);

export function cleanBlocks(blocks) {
  const out = [];
  for (const b of list(blocks).slice(0, 120)) {
    if (b?.type === 'heading' || b?.type === 'text' || b?.type === 'note') { const text = str(b.text, 2000); if (text) out.push({ type: b.type, text }); }
    else if (b?.type === 'list') { const items = list(b.items).slice(0, 40).map(x => str(x, 300)).filter(Boolean); if (items.length) out.push({ type: 'list', items }); }
    else if (b?.type === 'table') {
      const columns = list(b.columns).slice(0, 6).map(x => str(x, 40));
      const rows = list(b.rows).slice(0, 80).map(r => columns.map((_, i) => str(list(r)[i], 160)));
      if (columns.length && rows.length) out.push({ type: 'table', columns, rows });
    }
  }
  return out;
}

export async function makeCoachPdf({ title, subtitle, blocks, coachName, lang, tz, now = Date.now() }) {
  const { renderDocument, unsupportedText } = await import('../pdf.js');
  const [disclosure, ai, page, role] = textFor(lang);
  let date;
  try { date = new Intl.DateTimeFormat(lang || 'en', { dateStyle: 'long', timeZone: tz || 'UTC' }).format(new Date(now)); } catch { date = new Date(now).toISOString().slice(0, 10); }
  const doc = { title: str(title, 90) || 'gmygym', subtitle: str(subtitle, 140), author: `${coachName}, ${role}`, kind: 'ai', disclosure, labels: { page, ai }, date, blocks: cleanBlocks(blocks) };
  if (!doc.blocks.length) return { error: 'the document has no content' };
  if (unsupportedText(doc).length) return { error: 'PDFs cannot be made in this language yet. Tell them, and give the content in the chat instead.', code: 'unsupported-text' };
  const bytes = renderDocument(doc);
  const safe = doc.title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 50) || 'document';
  return { bytes, name: `gmygym-${safe}.pdf` };
}
