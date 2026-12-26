import { APP_NAME } from '../lib/brand.js'
import { markTileInner } from '../lib/brand-mark.js'

/* The gmygym mark: the kettlebell of two G's on its cobalt tile (brand/logo/app-icon.svg). The
   drawing is lib/brand-mark.js, shared with the printouts and the share cards; it is a fixed
   string of our own, so it goes in as markup. */
const INNER = { __html: markTileInner() }
export default function BrandMark({ size = 64 }) {
  return <svg width={size} height={size} viewBox="0 0 96 96" role="img" aria-label={APP_NAME} dangerouslySetInnerHTML={INNER} />
}
