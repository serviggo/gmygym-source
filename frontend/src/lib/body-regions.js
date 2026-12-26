// The six body regions and the colour each has everywhere in the app (--rg-<region> in index.css):
// the muscles on a body map, and the chips that name a region, a muscle or a catalogue body part.
export const REGION_MUSCLES = {
  chest: ['chest', 'serratus'],
  back: ['upper-back', 'lower-back', 'trapezius'],
  legs: ['quadriceps', 'hamstring', 'gluteal', 'adductors', 'hip-flexors', 'calves', 'tibialis'],
  shoulders: ['deltoids'],
  arms: ['biceps', 'triceps', 'forearm'],
  core: ['abs', 'obliques'],
}
const OF_MUSCLE = Object.fromEntries(Object.entries(REGION_MUSCLES).flatMap(([r, ms]) => ms.map(m => [m, r])))
const OF_BODYPART = { chest: 'chest', back: 'back', 'upper legs': 'legs', 'lower legs': 'legs', shoulders: 'shoulders', 'upper arms': 'arms', 'lower arms': 'arms', waist: 'core' }

export const regionOfMuscle = slug => OF_MUSCLE[slug] || null
/** The classes that colour a chip: nothing for what is no region (cardio, neck, full body). */
export const regionChip = r => (r ? ` rg rg-${r}` : '')
export const muscleChip = slug => regionChip(regionOfMuscle(slug))
export const bodyPartChip = bp => regionChip(OF_BODYPART[bp])
