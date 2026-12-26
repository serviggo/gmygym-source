// Water and meal reminders for the web (afitapp's health coach): which one is owed now, and the
// push that goes out. The times themselves are coach/core/habits.js, shared with the phone app.
import { habitSchedule, plannedMeal, slotsFor, DEFAULT_MEAL_TIMES, mealSettled } from './coach/core/habits.js';
import { sleepWords } from './coach/core/sleep-copy.js';
import { mealReminderText } from './coach/core/day-menu.js';
export { habitSchedule, plannedMeal, slotsFor, DEFAULT_MEAL_TIMES, mealSettled };

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const mins = t => (TIME.test(t) ? Number(t.slice(0, 2)) * 60 + Number(t.slice(3)) : NaN);

/**
 * The reminder owed now, or null: the latest time at or before `now.hhmm`, no more than
 * `windowMin` minutes ago (a restart or a stalled tick still sends it), and later than `last`
 * (the "YYYY-MM-DD HH:MM" of the one sent before), so nothing goes out twice.
 */
export function dueHabit(schedule, now, last = '', windowMin = 20) {
  if (!schedule || !now || !TIME.test(now.hhmm)) return null;
  const at = mins(now.hhmm);
  let due = null;
  for (const item of schedule.times) {
    const m = mins(item.at);
    if (m <= at && at - m <= windowMin && `${now.date} ${item.at}` > String(last || '')) due = item;
  }
  return due;
}

const COPY = {
  en: ['Time for a glass of water', 'A few sips now keep you on track for today.', 'Time to eat', 'Breakfast', 'Snack', 'Lunch', 'Dinner', 'Good morning', 'Start your day with a glass of water.'],
  tr: ['Bir bardak su zamanı', 'Şimdi birkaç yudum, bugünkü hedefe yaklaştırır.', 'Yemek zamanı', 'Kahvaltı', 'Ara öğün', 'Öğle yemeği', 'Akşam yemeği', 'Günaydın', 'Güne bir bardak suyla başla.'],
  de: ['Zeit für ein Glas Wasser', 'Ein paar Schlucke jetzt halten dich heute auf Kurs.', 'Zeit zu essen', 'Frühstück', 'Snack', 'Mittagessen', 'Abendessen', 'Guten Morgen', 'Starte deinen Tag mit einem Glas Wasser.'],
  fr: ['C’est l’heure d’un verre d’eau', 'Quelques gorgées maintenant pour rester sur la bonne voie.', 'C’est l’heure de manger', 'Petit-déjeuner', 'Collation', 'Déjeuner', 'Dîner', 'Bonjour', 'Commence ta journée par un verre d’eau.'],
  es: ['Hora de un vaso de agua', 'Unos sorbos ahora te mantienen en camino hoy.', 'Hora de comer', 'Desayuno', 'Tentempié', 'Comida', 'Cena', 'Buenos días', 'Empieza el día con un vaso de agua.'],
  it: ['È ora di un bicchiere d’acqua', 'Qualche sorso adesso ti tiene in linea per oggi.', 'È ora di mangiare', 'Colazione', 'Spuntino', 'Pranzo', 'Cena', 'Buongiorno', 'Inizia la giornata con un bicchiere d’acqua.'],
  pt: ['Hora de um copo de água', 'Uns goles agora mantêm-te no caminho certo hoje.', 'Hora de comer', 'Pequeno-almoço', 'Lanche', 'Almoço', 'Jantar', 'Bom dia', 'Começa o dia com um copo de água.'],
  'pt-BR': ['Hora de um copo de água', 'Uns goles agora mantêm você no ritmo hoje.', 'Hora de comer', 'Café da manhã', 'Lanche', 'Almoço', 'Jantar', 'Bom dia', 'Comece o dia com um copo de água.'],
  sv: ['Dags för ett glas vatten', 'Några klunkar nu håller dig på rätt spår i dag.', 'Dags att äta', 'Frukost', 'Mellanmål', 'Lunch', 'Middag', 'God morgon', 'Börja dagen med ett glas vatten.'],
  pl: ['Czas na szklankę wody', 'Kilka łyków teraz utrzyma cię dziś na dobrej drodze.', 'Czas coś zjeść', 'Śniadanie', 'Przekąska', 'Obiad', 'Kolacja', 'Dzień dobry', 'Zacznij dzień od szklanki wody.'],
  ru: ['Время выпить стакан воды', 'Несколько глотков сейчас помогут не сбиться сегодня.', 'Время поесть', 'Завтрак', 'Перекус', 'Обед', 'Ужин', 'Доброе утро', 'Начни день со стакана воды.'],
  uk: ['Час для склянки води', 'Кілька ковтків зараз допоможуть сьогодні не збитися.', 'Час поїсти', 'Сніданок', 'Перекус', 'Обід', 'Вечеря', 'Доброго ранку', 'Почни день зі склянки води.'],
  hu: ['Itt az ideje egy pohár víznek', 'Néhány korty most segít, hogy ma is tartsd a célt.', 'Ideje enni', 'Reggeli', 'Nasi', 'Ebéd', 'Vacsora', 'Jó reggelt', 'Kezdd a napot egy pohár vízzel.'],
  ko: ['물 한 잔 마실 시간이에요', '지금 몇 모금 마시면 오늘 목표에 가까워져요.', '식사할 시간이에요', '아침', '간식', '점심', '저녁', '좋은 아침이에요', '물 한 잔으로 하루를 시작하세요.'],
  zh: ['该喝杯水了', '现在喝几口，今天的目标更轻松。', '该吃饭了', '早餐', '加餐', '午餐', '晚餐', '早上好', '用一杯水开启新的一天。'],
  'zh-TW': ['該喝杯水了', '現在喝幾口，今天的目標更輕鬆。', '該吃飯了', '早餐', '點心', '午餐', '晚餐', '早安', '用一杯水開始新的一天。'],
  ar: ['حان وقت كوب ماء', 'بضع رشفات الآن تبقيك على المسار اليوم.', 'حان وقت الطعام', 'الفطور', 'وجبة خفيفة', 'الغداء', 'العشاء', 'صباح الخير', 'ابدأ يومك بكوب من الماء.'],
  hi: ['एक गिलास पानी का समय', 'अभी कुछ घूंट, आज के लक्ष्य के करीब रखेंगे।', 'खाने का समय', 'नाश्ता', 'स्नैक', 'दोपहर का खाना', 'रात का खाना', 'सुप्रभात', 'अपने दिन की शुरुआत एक गिलास पानी से करें।'],
  bn: ['এক গ্লাস পানির সময়', 'এখন কয়েক চুমুক, আজকের লক্ষ্যের পথে রাখবে।', 'খাওয়ার সময়', 'নাস্তা', 'হালকা খাবার', 'দুপুরের খাবার', 'রাতের খাবার', 'সুপ্রভাত', 'এক গ্লাস পানি দিয়ে দিন শুরু করুন।'],
  th: ['ได้เวลาดื่มน้ำสักแก้ว', 'จิบสักหน่อยตอนนี้ ช่วยให้วันนี้ไปถึงเป้า', 'ได้เวลากินแล้ว', 'มื้อเช้า', 'ของว่าง', 'มื้อกลางวัน', 'มื้อเย็น', 'อรุณสวัสดิ์', 'เริ่มต้นวันด้วยน้ำเปล่า 1 แก้ว'],
};
const copyFor = lang => COPY[lang] || COPY[String(lang || '').slice(0, 2)] || COPY.en;
const SLOT_WORD = { breakfast: 3, snack1: 4, lunch: 5, snack2: 4, dinner: 6, snack3: 4 };

/**
 * A meal's dish for its reminder as the day was replanned ("Pilaf ×1.25 + Chicken or turkey breast"),
 * or null when the meal was cancelled for today and no reminder should go.
 */
export function mealLabel(S, date, slot, dish, now = null) {
  if (!dish) return dish;
  return mealReminderText(S, date, slot, dish, now);
}

/** The push for a bedtime reminder (coach/core/sleep.js). */
export function sleepPush(lang, item) {
  const [title, body] = sleepWords(lang, item);
  return { title, body, tag: 'sleep-reminder', url: '/sleep' };
}

/** The push for reminder `item`; `meal` is the planned dish of that slot today, if there is one. */
export function habitPush(lang, item, meal = '') {
  const c = copyFor(lang);
  if (item.kind === 'water' && item.wake) return { title: '💧 ' + (c[7] || COPY.en[7]), body: c[8] || COPY.en[8], tag: 'water-reminder', url: '#/nutrition' };
  if (item.kind === 'water') return { title: '💧 ' + c[0], body: c[1], tag: 'water-reminder', url: '#/nutrition' };
  const word = c[SLOT_WORD[item.slot] ?? 2];
  return { title: '🍽️ ' + c[2], body: meal ? `${word}: ${String(meal).slice(0, 80)}` : word, tag: 'meal-reminder', url: '#/nutrition' };
}
