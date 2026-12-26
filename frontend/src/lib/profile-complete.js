// Is the profile complete? (afitapp) The Coach, the dietitian and the coach chat work from one
// profile filled in once on the profile page (views/Profile.jsx), not from questions in a chat.
// Until it holds what they need they send people there. Pure.
//
// Kept where each part has always lived, so every reader keeps working:
//   S.nutrition.profile   sex, birthYear, heightCm, activity, goal (weight), diet…, wake/sleep, weekend
//   S.coach.profile       goal (training), experience, daysPerWeek, preferredDays, sessionMin, limitations
//   S.coach.consent       the go-ahead to send this to the AI provider

export const NEEDED = ['sex', 'birthYear', 'heightCm', 'goal', 'experience', 'daysPerWeek', 'sessionMin', 'consent']
// What each screen needs of it: the Coach's training plans the training part, the dietitian the
// body part, the coach chat all of it. Every one needs the go-ahead.
export const NEEDED_FOR = {
  all: NEEDED,
  coach: ['goal', 'experience', 'daysPerWeek', 'sessionMin', 'consent'],
  nutrition: ['sex', 'birthYear', 'heightCm', 'consent'],
}

const isMap = v => !!v && typeof v === 'object' && !Array.isArray(v)

/** What is still missing, in NEEDED's order; [] when the profile is complete. `consentVersion` is the one the app asks for. */
export function profileGaps(S, consentVersion, scope = 'all') {
  const n = isMap(S?.nutrition?.profile) ? S.nutrition.profile : {}
  const c = isMap(S?.coach?.profile) ? S.coach.profile : {}
  const consent = S?.coach?.consent
  const has = {
    sex: ['female', 'male', 'other'].includes(n.sex),
    birthYear: Number.isInteger(Number(n.birthYear)) && Number(n.birthYear) > 1900,
    heightCm: Number(n.heightCm) >= 100 && Number(n.heightCm) <= 250,
    goal: typeof c.goal === 'string' && !!c.goal,
    experience: typeof c.experience === 'string' && !!c.experience,
    daysPerWeek: Number(c.daysPerWeek) >= 1 && Number(c.daysPerWeek) <= 7,
    sessionMin: Number(c.sessionMin) >= 10,
    consent: !!consent?.agreedAt && (consentVersion == null || consent.version === consentVersion),
  }
  return (NEEDED_FOR[scope] || NEEDED).filter(k => !has[k])
}
/** Whether this person has switched AI on (Settings → AI Settings). Nothing goes to an AI service without it. */
export const aiAllowed = (S, consentVersion) => { const c = S?.coach?.consent; return !!c?.agreedAt && (consentVersion == null || c.version === consentVersion) }
export const profileComplete = (S, consentVersion, scope = 'all') => profileGaps(S, consentVersion, scope).length === 0
