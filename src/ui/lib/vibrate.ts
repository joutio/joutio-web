import type { PullTick } from './pull-haptic-step'

/** `navigator.vibrate`, en ms : des durées croissantes rendent la montée ; absent d'iOS Safari et des ordinateurs. */
const VIBRATION: Record<PullTick, number> = { selection: 6, light: 10, medium: 16, armed: 35, disarm: 4 }

/** Joue un cran de `pullHapticStep`, tiré pour rafraîchir ou appui long. */
export function vibrate(tick: PullTick) {
  if (typeof navigator.vibrate === 'function') navigator.vibrate(VIBRATION[tick])
}
