// Free and paid (afitapp). Until payments exist, a paid account is one whose e-mail address is
// named in PAID_EMAILS, or whose record carries `paid: true` (what a payment will set later).
//
//   PAID_EMAILS=someone@example.com,other@example.com
//
// With PAID_EMAILS unset and PLANS not on, there are no plans at all: every profile may do
// everything, as on a server from before this file. With plans on, a free profile
//   - has no AI Coach (its routes answer 402, and /api/config says the Coach is not for it);
//   - sets up and shares as many gyms as it likes (FREE_GYMS; a number there is a limit);
//   - joins and uses public gyms like anyone.
// Pure: the environment is handed in, a user record is all it reads.

export const FREE_GYMS = null; // no limit: the app is free, only the AI is paid (owner, 2026-12-29)

const on = v => /^(1|true|yes|on)$/i.test(v || '');
const fold = s => String(s || '').trim().toLowerCase();

export function createPlans(env = process.env) {
  const paid = new Set(String(env.PAID_EMAILS || '').split(',').map(fold).filter(e => e.includes('@')));
  const enabled = paid.size > 0 || on(env.PLANS);
  /** The addresses an account answers to: the one Google vouched for, and the one it set itself. */
  const emailsOf = user => [user?.google?.email, user?.email].map(fold).filter(Boolean);
  const isPaid = user => !enabled || (!!user && (user.paid === true || emailsOf(user).some(e => paid.has(e))));
  /** What the app is told about this account's plan, or null on a server without plans. */
  const planOf = user => (enabled ? { tier: isPaid(user) ? 'paid' : 'free', ai: isPaid(user), gyms: isPaid(user) ? null : FREE_GYMS } : null);
  return { enabled, isPaid, planOf };
}
