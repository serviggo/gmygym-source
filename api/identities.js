/* Sign-in accounts from elsewhere, linked to a profile: Microsoft and Apple.

   Kept on the user record in db.json as `identities: [{ provider, providerUserId, email, linked }]`,
   one per provider. A Google account stays where it always was (`user.google`), so nothing about
   existing profiles changes. An outside account is found by the id its provider gives it, never by
   its address: someone who changes their address stays the same profile, and nobody inherits a
   profile by taking an address over.

   Addresses are only ever used to refuse. A new outside account whose address another profile
   already uses gets no profile of its own and is not joined to that one either: the owner signs in
   the way they usually do and links it themselves, from Settings. */

export const PROVIDERS = ['microsoft', 'apple'];

const fold = e => (typeof e === 'string' ? e.trim().toLowerCase() : '');

/** The profile an outside account is linked to, or null. */
export function findByIdentity(users, provider, providerUserId) {
  if (!providerUserId) return null;
  return users.find(u => Array.isArray(u.identities)
    && u.identities.some(i => i.provider === provider && i.providerUserId === providerUserId)) || null;
}

/** A profile's linked account for a provider, or null. */
export const identityOf = (user, provider) =>
  (Array.isArray(user?.identities) && user.identities.find(i => i.provider === provider)) || null;

/** Every address a profile is known by: Google's, the password one, its linked accounts'. */
export function accountEmails(user) {
  const out = [user?.google?.email, user?.email, ...(Array.isArray(user?.identities) ? user.identities.map(i => i.email) : [])]
    .map(fold).filter(Boolean);
  return [...new Set(out)];
}

/** The one address to show for a profile (support, billing, the admin), or null. */
export function accountEmail(user) {
  return user?.google?.email || user?.email || (Array.isArray(user?.identities) && user.identities.find(i => i.email)?.email) || null;
}

/** The profile that already uses this address, or null. */
export function emailOwner(users, email) {
  const e = fold(email);
  if (!e) return null;
  return users.find(u => accountEmails(u).includes(e)) || null;
}

/** Links an outside account to a profile; one per provider. Returns the stored row. */
export function addIdentity(user, { provider, providerUserId, email }, now = new Date()) {
  if (!PROVIDERS.includes(provider)) throw new Error('unknown provider');
  const row = { provider, providerUserId, email: fold(email) || null, linked: now.toISOString() };
  user.identities = [...(Array.isArray(user.identities) ? user.identities.filter(i => i.provider !== provider) : []), row];
  return row;
}

/** Unlinks the provider's account. Returns whether there was one. */
export function removeIdentity(user, provider) {
  if (!Array.isArray(user.identities)) return false;
  const kept = user.identities.filter(i => i.provider !== provider);
  const removed = kept.length !== user.identities.length;
  if (kept.length) user.identities = kept; else delete user.identities;
  return removed;
}

/** Keeps a linked account's address current (the provider says what it is now). */
export function noteIdentityEmail(user, provider, email) {
  const row = identityOf(user, provider);
  const e = fold(email);
  if (!row || !e || row.email === e) return false;
  row.email = e;
  return true;
}

/** What Settings shows: the linked accounts, never their ids. */
export function listIdentities(user) {
  const out = [];
  if (user?.google) out.push({ provider: 'google', email: user.google.email || null });
  for (const i of Array.isArray(user?.identities) ? user.identities : []) {
    out.push({ provider: i.provider, email: i.email || null, linked: i.linked || null });
  }
  return out;
}

/**
 * How many outside accounts sign in to this profile here, leaving out `except`. `on` says which
 * providers this server offers: an account for one it does not offer opens nothing.
 */
export function outsideWaysIn(user, on, except = null) {
  let n = user?.google && on.google ? 1 : 0;
  for (const i of Array.isArray(user?.identities) ? user.identities : []) {
    if (i.provider !== except && on[i.provider]) n++;
  }
  return n;
}
