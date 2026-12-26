// What the coach says when the model gave no words at all, even when asked again. In the app's
// language: the model is what normally answers in theirs, and here it did not.
const LINES = {
  en: 'Sorry, I lost my words there. Could you say that again?',
  ar: 'عذرًا، لم أتمكن من الرد. هل يمكنك إعادة ما كتبته؟',
  bn: 'দুঃখিত, আমি উত্তর দিতে পারিনি। আবার লিখবেন?',
  de: 'Entschuldigung, mir fehlten gerade die Worte. Kannst du das noch einmal schreiben?',
  es: 'Perdona, me quedé sin palabras. ¿Puedes repetirlo?',
  fr: 'Désolé, je n’ai pas réussi à répondre. Tu peux répéter ?',
  hi: 'माफ़ कीजिए, मैं जवाब नहीं दे पाया। क्या आप फिर से लिखेंगे?',
  hu: 'Bocsánat, nem sikerült válaszolnom. Le tudnád írni még egyszer?',
  it: 'Scusa, non sono riuscito a rispondere. Puoi ripetere?',
  ko: '죄송해요, 답변을 하지 못했어요. 다시 한번 말씀해 주시겠어요?',
  pl: 'Przepraszam, nie udało mi się odpowiedzieć. Możesz napisać to jeszcze raz?',
  pt: 'Desculpa, não consegui responder. Podes repetir?',
  'pt-BR': 'Desculpe, não consegui responder. Você pode repetir?',
  ru: 'Извините, не получилось ответить. Напишите, пожалуйста, ещё раз.',
  sv: 'Förlåt, jag lyckades inte svara. Kan du skriva det igen?',
  th: 'ขอโทษนะ ฉันตอบไม่สำเร็จ ช่วยพิมพ์อีกครั้งได้ไหม',
  tr: 'Üzgünüm, cevap veremedim. Tekrar yazar mısın?',
  uk: 'Вибачте, не вдалося відповісти. Напишіть, будь ласка, ще раз.',
  zh: '抱歉，我刚才没能回答。可以再说一遍吗？',
  'zh-TW': '抱歉，我剛才沒能回答。可以再說一次嗎？'
};
export const lostWords = lang => {
  const l = String(lang || 'en');
  return Object.hasOwn(LINES, l) ? LINES[l] : Object.hasOwn(LINES, l.split('-')[0]) ? LINES[l.split('-')[0]] : LINES.en;
};
