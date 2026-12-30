// The home-screen icons a phone can switch to (Settings → Look & Home → App icon). Plain data, no
// imports: scripts/app-icons.mjs draws every icon file from this list and the settings row lists
// the same ids, so the picker can never offer an icon the native projects do not have.
//
// `name` is the English key the row passes to t(). `ios` is the AppIcon set in the asset catalog
// (null: the primary icon) and `android` the activity-alias in AndroidManifest.xml. `art` is a
// hand-made SVG around the kettlebell. `bg` is the tile, `top` the kettlebell's handle and upper G,
// `bottom` its lower G; the original is the brand's own three (lib/brand.js, checked by the test).
export const APP_ICON_VARIANTS = [
  { id: 'default', name: 'Original', bg: '#2f4bff', top: '#ff6a52', bottom: '#ffffff', ios: null, android: 'IconDefault' },
  { id: 'light', name: 'Light', bg: '#ffffff', top: '#ff6a52', bottom: '#2f4bff', ios: 'AppIcon-Light', android: 'IconLight' },
  { id: 'mono', name: 'Mono', bg: '#0c0e12', top: '#f2f2f7', bottom: '#8e8e93', ios: 'AppIcon-Mono', android: 'IconMono' },
  { id: 'neon', name: 'Green', bg: '#a3e635', top: '#0c0e12', bottom: '#3f7d0e', ios: 'AppIcon-Neon', android: 'IconNeon' },
  { id: 'sky', name: 'Blue', bg: '#0a84ff', top: '#ffffff', bottom: '#062b5c', ios: 'AppIcon-Sky', android: 'IconSky' },
  { id: 'orange', name: 'Orange', bg: '#ff9f0a', top: '#0c0e12', bottom: '#ffffff', ios: 'AppIcon-Orange', android: 'IconOrange' },
  { id: 'pink', name: 'Pink', bg: '#ff375f', top: '#ffffff', bottom: '#6b0a26', ios: 'AppIcon-Pink', android: 'IconPink' },
  { id: 'violet', name: 'Purple', bg: '#bf5af2', top: '#ffffff', bottom: '#40106b', ios: 'AppIcon-Violet', android: 'IconViolet' },
  // All year, Halloween theme or not: some people are spooky in March.
  { id: 'halloween', name: 'Halloween', bg: '#0d0517', top: '#ff7a1a', bottom: '#e4570a', art: 'resources/icons/halloween.svg', ios: 'AppIcon-Halloween', android: 'IconHalloween' },
  // The same for Christmas: a Santa hat in July is nobody's business but yours.
  { id: 'christmas', name: 'Christmas', bg: '#070b16', top: '#2fb866', bottom: '#ffffff', art: 'resources/icons/christmas.svg', ios: 'AppIcon-Christmas', android: 'IconChristmas' },
]

export const APP_ICON_IDS = APP_ICON_VARIANTS.map(v => v.id)
