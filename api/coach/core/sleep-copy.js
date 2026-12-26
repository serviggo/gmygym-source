// The words of the bedtime reminders, for the server's push and the phone's notifications alike.
const COPY = {
  en: ['Time to sleep', 'Go to sleep now to get {h} hours and wake up at {wake}.', 'Start winding down', 'Be in bed by {bed} to sleep {h} hours and wake up at {wake}.'],
  de: ["Zeit zu schlafen", "Geh jetzt schlafen, dann bekommst du {h} Stunden und wachst um {wake} auf.", "Zeit, runterzukommen", "Sei bis {bed} im Bett, um {h} Stunden zu schlafen und um {wake} aufzuwachen."],
  es: ["Hora de dormir", "Duérmete ahora para dormir {h} horas y despertar a las {wake}.", "Empieza a relajarte", "Métete en la cama antes de las {bed} para dormir {h} horas y despertar a las {wake}."],
  fr: ["C'est l'heure de dormir", "Couche-toi maintenant pour dormir {h} heures et te réveiller à {wake}.", "Commence à te détendre", "Sois au lit avant {bed} pour dormir {h} heures et te réveiller à {wake}."],
  it: ["È ora di dormire", "Vai a dormire ora per fare {h} ore di sonno e svegliarti alle {wake}.", "Inizia a rilassarti", "Sii a letto entro le {bed} per dormire {h} ore e svegliarti alle {wake}."],
  pt: ["Hora de dormir", "Vai dormir agora para teres {h} horas de sono e acordares às {wake}.", "Começa a relaxar", "Deita-te até às {bed} para dormires {h} horas e acordares às {wake}."],
  "pt-BR": ["Hora de dormir", "Vá dormir agora para ter {h} horas de sono e acordar às {wake}.", "Comece a relaxar", "Esteja na cama até as {bed} para dormir {h} horas e acordar às {wake}."],
  ru: ["Пора спать", "Ложись сейчас, чтобы поспать {h} ч и проснуться в {wake}.", "Пора расслабиться", "Ляг в постель до {bed}, чтобы поспать {h} ч и проснуться в {wake}."],
  uk: ["Час спати", "Лягай зараз, щоб поспати {h} год і прокинутися о {wake}.", "Час розслабитися", "Будь у ліжку до {bed}, щоб поспати {h} год і прокинутися о {wake}."],
  pl: ["Czas spać", "Idź spać teraz, żeby przespać {h} godz. i wstać o {wake}.", "Zacznij się wyciszać", "Bądź w łóżku najpóźniej o {bed}, żeby przespać {h} godz. i wstać o {wake}."],
  sv: ["Dags att sova", "Gå och lägg dig nu för att få {h} timmars sömn och vakna {wake}.", "Börja varva ner", "Var i sängen senast {bed} för att sova {h} timmar och vakna {wake}."],
  hu: ["Ideje aludni", "Feküdj le most, hogy {h} órát aludj, és ekkor ébredj: {wake}.", "Kezdj el lecsendesedni", "Legyél ágyban legkésőbb ekkor: {bed}, hogy {h} órát aludj, és ekkor ébredj: {wake}."],
  tr: ["Uyku vakti", "{h} saat uyuyup {wake} saatinde uyanmak için şimdi uyu.", "Gevşemeye başla", "{h} saat uyuyup {wake} saatinde uyanmak için en geç {bed} saatinde yatakta ol."],
  ar: ["حان وقت النوم", "نم الآن لتحصل على {h} ساعات من النوم وتستيقظ في {wake}.", "ابدأ بالاسترخاء", "كن في السرير قبل {bed} لتنام {h} ساعات وتستيقظ في {wake}."],
  hi: ["सोने का समय हो गया", "अभी सो जाओ ताकि {h} घंटे की नींद मिले और {wake} बजे उठ सको।", "अब आराम करना शुरू करो", "{bed} बजे तक बिस्तर पर आ जाओ ताकि {h} घंटे सो सको और {wake} बजे उठ सको।"],
  bn: ["ঘুমানোর সময় হয়েছে", "এখনই ঘুমিয়ে পড়ো, তাহলে {h} ঘণ্টা ঘুমিয়ে {wake}-এ উঠতে পারবে।", "এবার আরাম করা শুরু করো", "{bed}-এর মধ্যে বিছানায় যাও, তাহলে {h} ঘণ্টা ঘুমিয়ে {wake}-এ উঠতে পারবে।"],
  ko: ["잘 시간이에요", "지금 자면 {h}시간 자고 {wake}에 일어날 수 있어요.", "이제 긴장을 풀어 보세요", "{bed}까지 잠자리에 들면 {h}시간 자고 {wake}에 일어날 수 있어요."],
  zh: ["该睡觉了", "现在睡觉，就能睡 {h} 小时，并在 {wake} 起床。", "开始放松吧", "{bed} 前上床，就能睡 {h} 小时，并在 {wake} 起床。"],
  "zh-TW": ["該睡覺了", "現在睡覺，就能睡 {h} 小時，並在 {wake} 起床。", "開始放鬆吧", "{bed} 前上床，就能睡 {h} 小時，並在 {wake} 起床。"],
  th: ["ถึงเวลานอนแล้ว", "เข้านอนตอนนี้เพื่อนอนให้ได้ {h} ชั่วโมงและตื่นตอน {wake}", "เริ่มผ่อนคลายได้แล้ว", "ขึ้นเตียงภายใน {bed} เพื่อนอน {h} ชั่วโมงและตื่นตอน {wake}"],
};
const wordsFor = lang => COPY[lang] || COPY[String(lang || '').slice(0, 2)] || COPY.en;
const hoursText = (h, lang) => { try { return new Intl.NumberFormat(lang || 'en', { maximumFractionDigits: 1 }).format(h); } catch { return String(h); } };

/** [title, body] for reminder `item` ({ kind: 'sleep' | 'winddown', night }). */
export function sleepWords(lang, item) {
  const w = wordsFor(lang), n = item.night, sleep = item.kind === 'sleep';
  const fill = s => s.replaceAll('{h}', hoursText(n.hours, lang)).replaceAll('{wake}', n.wake).replaceAll('{bed}', n.bed);
  return [w[sleep ? 0 : 2], fill(w[sleep ? 1 : 3])];
}
export const SLEEP_LANGS = Object.keys(COPY);
