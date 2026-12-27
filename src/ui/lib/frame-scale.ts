import { createContext, useContext } from 'react'

export const FrameScaleContext = createContext(1)

/**
 * Échelle du cadre web (1 hors cadre). Un geste qui déplace un élément selon le pointeur divise son delta par elle :
 * `clientX`/`clientY` sont à l'échelle de l'écran, la mise en page à celle du cadre.
 */
export function useFrameScale() {
  return useContext(FrameScaleContext)
}
