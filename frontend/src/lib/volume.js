// Volumes the way the person reads them (afitapp): litres or US fluid ounces, by S.volUnit
// ('ml' | 'oz', set on the profile). Everything is kept in millilitres; only the screen converts.
// A glass is 250 ml, or 8 fl oz for someone counting in ounces.
import { t } from './i18n-core.js'
import { fmtNum } from './format.js'

export const OZ_ML = 29.5735
export const volUnitOf = S => (S?.volUnit === 'oz' ? 'oz' : 'ml')
/** One glass of water, the + button's step. */
export const glassMlOf = S => (volUnitOf(S) === 'oz' ? Math.round(8 * OZ_ML) : 250)
/** A number in the person's unit: litres to one decimal, or whole fluid ounces. */
export const volNumber = (ml, S) => (volUnitOf(S) === 'oz' ? Math.round((Number(ml) || 0) / OZ_ML) : Math.round((Number(ml) || 0) / 100) / 10)
/** "2.5 l" or "85 fl oz". */
export const volText = (ml, S) => (volUnitOf(S) === 'oz' ? t('{0} fl oz', fmtNum(volNumber(ml, S))) : t('{0} l', fmtNum(volNumber(ml, S))))
/** The unit's label: "l" or "fl oz". */
export const volLabel = S => (volUnitOf(S) === 'oz' ? 'fl oz' : 'l')
/** Back to millilitres from a number in the person's unit (litres or fluid ounces). */
export const mlFrom = (v, S) => Math.round((Number(v) || 0) * (volUnitOf(S) === 'oz' ? OZ_ML : 1000))
/** A small amount (caffeine's extra water): "250 ml" or "8 fl oz". */
export const smallVolText = (ml, S) => (volUnitOf(S) === 'oz' ? t('{0} fl oz', fmtNum(Math.round(ml / OZ_ML))) : t('{0} ml', fmtNum(Math.round(ml))))
