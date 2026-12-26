// The name the server goes by in what people see from it: a push without a title of its own, the
// passkey dialog (RP_NAME falls back to it), its messages about addresses. gmygym is built on
// openGym (AGPL v3), and some generated copy (wrapped-copy.js, from the frontend packs) still says
// "openGym": brandText swaps the word on the way out, the same rule as frontend/src/lib/brand.js.
export const APP_NAME = process.env.APP_NAME || 'gmygym';

// The rule is frontend/src/lib/brand.js renameIn, kept the same by hand: a word in running text
// is renamed, an address, a folder or an identifier is left alone.
const UPSTREAM_WORD = /(^|[^\w/.-])openGym(?![A-Z0-9_/])/g;
export const brandText = (s, name = APP_NAME) => (typeof s === 'string' ? s.replace(UPSTREAM_WORD, (m, pre) => pre + name) : s);
