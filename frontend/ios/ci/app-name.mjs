// The name in the iPhone, watch and widget strings. afitapp ships as gmygym (src/lib/brand.js);
// the generators keep openGym's own sentences and swap the name on the way out, as
// lib/i18n-core.js does in the web app. It swaps keys too, so it must match the name in the
// Swift sources' string literals (Text("Open gmygym once…")).
export const APP_NAME = 'gmygym'
export const branded = s => s.replace(/openGym/g, APP_NAME)
